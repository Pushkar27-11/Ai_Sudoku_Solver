import {
  BarChart3,
  Bot,
  Download,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { ALGORITHMS, DIFFICULTIES } from "../../utils/board";
import Button from "../ui/Button";
import GlassPanel from "../ui/GlassPanel";
import IconButton from "../ui/IconButton";

export default function AIControlPanel({
  algorithm,
  canResume,
  difficulty,
  disabled,
  isComparing,
  isGenerating,
  isPlaying,
  isSolving,
  isVisualizing,
  onAlgorithmChange,
  onCompare,
  onDifficultyChange,
  onExport,
  onGenerate,
  onPause,
  onReset,
  onResume,
  onSave,
  onSolve,
  onStepSolve,
}) {
  return (
    <GlassPanel className="p-5" id="controls">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">
            Play Sudoku with AI Assistance
          </p>
          <h2 className="mt-1 text-xl font-black text-foreground">Command Deck</h2>
        </div>
        <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Bot aria-hidden="true" className="size-5" />
        </span>
      </div>

      <div className="mt-5 grid gap-3">
        <label className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Algorithm
          </span>
          <select
            className="focus-ring h-11 w-full rounded-lg border border-border/70 bg-panel/80 px-3 text-sm font-semibold text-foreground"
            onChange={(event) => onAlgorithmChange(event.target.value)}
            value={algorithm}
          >
            {ALGORITHMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Difficulty
          </span>
          <select
            className="focus-ring h-11 w-full rounded-lg border border-border/70 bg-panel/80 px-3 text-sm font-semibold text-foreground"
            onChange={(event) => onDifficultyChange(event.target.value)}
            value={difficulty}
          >
            {DIFFICULTIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5 grid gap-2">
        <Button
          className="w-full"
          disabled={disabled}
          icon={Sparkles}
          loading={isSolving}
          onClick={onSolve}
          size="lg"
        >
          Solve Instantly
        </Button>
        <Button
          className="w-full"
          disabled={disabled || isVisualizing}
          icon={WandSparkles}
          onClick={onStepSolve}
          size="lg"
          variant="secondary"
        >
          Solve Step-by-Step
        </Button>
        <Button
          className="w-full"
          disabled={disabled}
          icon={Bot}
          loading={isGenerating}
          onClick={onGenerate}
          variant="secondary"
        >
          Generate Puzzle
        </Button>
        <Button
          className="w-full"
          disabled={disabled}
          icon={BarChart3}
          loading={isComparing}
          onClick={onCompare}
          variant="secondary"
        >
          Compare Algorithms
        </Button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <IconButton
          disabled={!isPlaying}
          icon={Pause}
          label="Pause visualization"
          onClick={onPause}
        />
        <IconButton
          disabled={!canResume}
          icon={Play}
          label="Resume visualization"
          onClick={onResume}
        />
        <IconButton icon={Save} label="Save puzzle" onClick={onSave} />
        <IconButton icon={Download} label="Export puzzle as PNG" onClick={onExport} />
        <IconButton
          className="border-danger/30 text-danger hover:bg-danger/10 hover:text-danger"
          icon={RotateCcw}
          label="Reset board"
          onClick={onReset}
        />
      </div>
    </GlassPanel>
  );
}
