import { useEffect, useState } from "react";

function formatNumber(value, options = {}) {
  const maximumFractionDigits = options.decimals ?? (value % 1 === 0 ? 0 : 1);

  return new Intl.NumberFormat("en", {
    maximumFractionDigits,
    minimumFractionDigits: options.minimumFractionDigits ?? 0,
  }).format(value);
}

export default function AnimatedNumber({
  decimals,
  duration = 600,
  suffix = "",
  value,
}) {
  const [displayValue, setDisplayValue] = useState(Number(value) || 0);

  useEffect(() => {
    const from = displayValue;
    const to = Number(value) || 0;
    const startedAt = performance.now();
    let frameId = null;

    const tick = (timestamp) => {
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const easedProgress = 1 - (1 - progress) ** 3;
      setDisplayValue(from + (to - from) * easedProgress);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // displayValue is intentionally omitted so each new value animates from the
    // visible number rather than restarting on every animation frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, value]);

  return (
    <span>
      {formatNumber(displayValue, { decimals })}
      {suffix}
    </span>
  );
}
