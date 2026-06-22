import { motion } from "framer-motion";
import {
  Gauge,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import { cn } from "../../utils/cn";

const statusClasses = {
  idle: "bg-muted text-muted-foreground",
  invalid: "bg-danger/10 text-danger",
  limited: "bg-warning/10 text-warning",
  solved: "bg-accent/10 text-accent",
  unsolvable: "bg-danger/10 text-danger",
};

export default function SudokuVisualizationControls({
  canResume,
  disabled = false,
  eventIndex,
  eventLabel,
  isPlaying,
  isVisualizing,
  maxSpeed,
  message,
  minSpeed,
  onPause,
  onReset,
  onResume,
  onSpeedChange,
  onStart,
  onStepBack,
  onStepForward,
  progress,
  speed,
  stats,
  status,
  totalEvents,
}) {
  const primaryAction = isPlaying ? onPause : isVisualizing && canResume ? onResume : onStart;
  const primaryIcon = isPlaying ? Pause : Play;
  const primaryLabel = isPlaying ? "Pause" : isVisualizing && canResume ? "Resume" : "Visualize";
  const hasEvents = totalEvents > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Visualization</h2>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {eventLabel}
          </p>
        </div>
        <span
          className={cn(
            "rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wide",
            statusClasses[status] ?? statusClasses.idle,
          )}
        >
          {status}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={disabled || (isVisualizing && !canResume && !isPlaying)}
          icon={primaryIcon}
          onClick={primaryAction}
          variant={isPlaying ? "secondary" : "primary"}
        >
          {primaryLabel}
        </Button>
        <IconButton
          disabled={disabled || !hasEvents || eventIndex <= 0}
          icon={SkipBack}
          label="Step back"
          onClick={onStepBack}
        />
        <IconButton
          disabled={disabled || !hasEvents || eventIndex >= totalEvents - 1}
          icon={SkipForward}
          label="Step forward"
          onClick={onStepForward}
        />
        <IconButton
          disabled={disabled || !isVisualizing}
          icon={RotateCcw}
          label="Reset visualization"
          onClick={onReset}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-foreground">
            <Gauge aria-hidden="true" className="size-4 text-primary" />
            Speed
          </span>
          <span className="font-bold text-muted-foreground">{speed}/s</span>
        </div>
        <input
          aria-label="Visualization speed"
          className="h-2 w-full cursor-pointer accent-primary"
          max={maxSpeed}
          min={minSpeed}
          onChange={(event) => onSpeedChange(event.target.value)}
          type="range"
          value={speed}
        />
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <span>Progress</span>
          <span>
            {eventIndex + (hasEvents ? 1 : 0)}/{Math.max(totalEvents, 1)}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-muted">
          <motion.div
            animate={{ width: `${progress}%` }}
            className="h-full rounded bg-primary"
            transition={{ duration: 0.18, ease: "easeOut" }}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="font-semibold text-muted-foreground">Explored</dt>
          <dd className="mt-1 text-2xl font-bold text-foreground">
            {stats?.explored ?? 0}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-muted-foreground">Backtracks</dt>
          <dd className="mt-1 text-2xl font-bold text-foreground">
            {stats?.backtracks ?? 0}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-muted-foreground">Assignments</dt>
          <dd className="mt-1 text-2xl font-bold text-foreground">
            {stats?.assignments ?? 0}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-muted-foreground">Depth</dt>
          <dd className="mt-1 text-2xl font-bold text-foreground">
            {stats?.maxDepth ?? 0}
          </dd>
        </div>
      </dl>

      {message ? (
        <p className="text-sm font-medium text-muted-foreground">{message}</p>
      ) : null}
    </div>
  );
}
