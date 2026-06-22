import { Award, BarChart3, CheckCircle2, Timer, XCircle } from "lucide-react";
import { ALGORITHMS, getAlgorithmLabel } from "../../utils/board";
import Button from "../ui/Button";
import GlassPanel from "../ui/GlassPanel";

function getMax(comparisons, key) {
  return Math.max(1, ...comparisons.map((comparison) => Number(comparison[key]) || 0));
}

export default function AlgorithmComparisonPanel({
  comparison,
  disabled,
  isComparing,
  onCompare,
}) {
  const comparisons = comparison?.comparisons ?? [];
  const maxTime = getMax(comparisons, "time_taken_ms");
  const maxNodes = getMax(comparisons, "nodes_explored");

  return (
    <section className="space-y-4" id="compare">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">
            Algorithm Lab
          </p>
          <h2 className="mt-1 text-2xl font-black text-foreground">
            Compare Solvers
          </h2>
        </div>
        <Button
          disabled={disabled}
          icon={BarChart3}
          loading={isComparing}
          onClick={onCompare}
          variant="secondary"
        >
          Compare Algorithms
        </Button>
      </div>

      <GlassPanel className="p-5">
        {comparisons.length ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-accent/30 bg-accent/10 p-3 text-sm font-semibold text-accent">
              <Award aria-hidden="true" className="size-5" />
              {comparison.message}
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {comparisons.map((item) => {
                const timeWidth = Math.max(4, (item.time_taken_ms / maxTime) * 100);
                const nodeWidth = Math.max(4, (item.nodes_explored / maxNodes) * 100);
                const isWinner = comparison.best_algorithm === item.algorithm;

                return (
                  <div
                    className="rounded-lg border border-border/70 bg-panel-strong/55 p-4"
                    key={item.algorithm}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-black text-foreground">
                          {getAlgorithmLabel(item.algorithm)}
                        </h3>
                        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {item.status}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-bold ${
                          item.solved
                            ? "bg-accent/10 text-accent"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {item.solved ? (
                          <CheckCircle2 aria-hidden="true" className="size-3.5" />
                        ) : (
                          <XCircle aria-hidden="true" className="size-3.5" />
                        )}
                        {isWinner ? "Best" : item.solved ? "Solved" : "Stopped"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                          <span>Time</span>
                          <span>{item.time_taken_ms.toFixed(2)} ms</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded bg-muted">
                          <div
                            className="h-full rounded bg-warning"
                            style={{ width: `${timeWidth}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex justify-between text-xs font-bold text-muted-foreground">
                          <span>Nodes</span>
                          <span>{item.nodes_explored}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded bg-muted">
                          <div
                            className="h-full rounded bg-primary"
                            style={{ width: `${nodeWidth}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                        <div className="rounded bg-background/60 p-2">
                          <p className="text-[0.65rem] font-bold uppercase text-muted-foreground">
                            Backtracks
                          </p>
                          <p className="mt-1 text-sm font-black text-foreground">
                            {item.backtracking_count}
                          </p>
                        </div>
                        <div className="rounded bg-background/60 p-2">
                          <p className="text-[0.65rem] font-bold uppercase text-muted-foreground">
                            Memory
                          </p>
                          <p className="mt-1 text-sm font-black text-foreground">
                            {item.memory_usage_kb.toFixed(1)}
                          </p>
                        </div>
                        <div className="rounded bg-background/60 p-2">
                          <p className="text-[0.65rem] font-bold uppercase text-muted-foreground">
                            Score
                          </p>
                          <p className="mt-1 text-sm font-black text-foreground">
                            {item.efficiency_score}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-4">
            {ALGORITHMS.map((algorithm) => (
              <div
                className="rounded-lg border border-border/70 bg-panel-strong/55 p-4"
                key={algorithm.id}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-black text-primary">
                  {algorithm.shortLabel}
                </span>
                <h3 className="mt-4 font-black text-foreground">{algorithm.label}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {algorithm.description}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 space-y-1 text-sm font-semibold text-muted-foreground">
          <p className="inline-flex items-center gap-2">
            <Timer aria-hidden="true" className="size-4 text-primary" />
            Each run is measured against the active board through the FastAPI service.
          </p>
        </div>
      </GlassPanel>
    </section>
  );
}
