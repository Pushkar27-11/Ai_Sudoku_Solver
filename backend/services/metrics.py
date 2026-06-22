from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field
from math import ceil
from threading import Lock
from time import perf_counter


@dataclass(slots=True)
class MetricBucket:
    count: int = 0
    successes: int = 0
    failures: int = 0
    total_ms: float = 0.0
    max_ms: float = 0.0
    last_ms: float = 0.0
    samples: deque[float] = field(default_factory=lambda: deque(maxlen=200))

    def record(self, duration_ms: float, success: bool) -> None:
        self.count += 1
        self.successes += int(success)
        self.failures += int(not success)
        self.total_ms += duration_ms
        self.max_ms = max(self.max_ms, duration_ms)
        self.last_ms = duration_ms
        self.samples.append(duration_ms)

    def snapshot(self) -> dict[str, float | int]:
        average_ms = self.total_ms / self.count if self.count else 0.0

        return {
            "count": self.count,
            "successes": self.successes,
            "failures": self.failures,
            "total_ms": round(self.total_ms, 3),
            "average_ms": round(average_ms, 3),
            "max_ms": round(self.max_ms, 3),
            "last_ms": round(self.last_ms, 3),
            "p95_ms": round(_percentile(self.samples, 0.95), 3),
        }


class MetricsRegistry:
    def __init__(self) -> None:
        self._started_at = perf_counter()
        self._lock = Lock()
        self._endpoints: dict[str, MetricBucket] = {}
        self._algorithms: dict[str, MetricBucket] = {}
        self._totals = {
            "requests": 0,
            "successes": 0,
            "failures": 0,
        }

    def record(
        self,
        endpoint: str,
        duration_ms: float,
        success: bool,
        algorithm: str | None = None,
    ) -> None:
        with self._lock:
            self._totals["requests"] += 1
            self._totals["successes"] += int(success)
            self._totals["failures"] += int(not success)
            self._endpoints.setdefault(endpoint, MetricBucket()).record(
                duration_ms,
                success,
            )

            if algorithm:
                self._algorithms.setdefault(algorithm, MetricBucket()).record(
                    duration_ms,
                    success,
                )

    def snapshot(self) -> dict:
        with self._lock:
            return {
                "uptime_seconds": round(perf_counter() - self._started_at, 3),
                "totals": dict(self._totals),
                "endpoints": {
                    name: bucket.snapshot()
                    for name, bucket in sorted(self._endpoints.items())
                },
                "algorithms": {
                    name: bucket.snapshot()
                    for name, bucket in sorted(self._algorithms.items())
                },
            }


def _percentile(samples: deque[float], percentile: float) -> float:
    if not samples:
        return 0.0

    ordered = sorted(samples)
    index = max(0, ceil(len(ordered) * percentile) - 1)
    return ordered[index]


metrics_registry = MetricsRegistry()
