import { Database, Trash2, Volume2, VolumeX } from "lucide-react";
import Button from "../ui/Button";
import GlassPanel from "../ui/GlassPanel";
import IconButton from "../ui/IconButton";

export default function PuzzleTools({
  onDeleteSavedPuzzle,
  onLoadSample,
  onLoadSavedPuzzle,
  onToggleSound,
  savedPuzzles,
  soundEnabled,
  validation,
}) {
  const SoundIcon = soundEnabled ? Volume2 : VolumeX;

  return (
    <GlassPanel className="p-5" id="library">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">
            Puzzle Library
          </p>
          <h2 className="mt-1 text-xl font-black text-foreground">Save / Load</h2>
        </div>
        <IconButton
          icon={SoundIcon}
          label={soundEnabled ? "Disable sound effects" : "Enable sound effects"}
          onClick={onToggleSound}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-border/60 bg-panel-strong/60 p-3">
          <p className="text-xs font-bold uppercase text-muted-foreground">Filled</p>
          <p className="mt-1 text-xl font-black text-foreground">
            {validation.filledCells}
          </p>
        </div>
        <div className="rounded-lg border border-border/60 bg-panel-strong/60 p-3">
          <p className="text-xs font-bold uppercase text-muted-foreground">Empty</p>
          <p className="mt-1 text-xl font-black text-foreground">
            {validation.emptyCells}
          </p>
        </div>
        <div className="rounded-lg border border-border/60 bg-panel-strong/60 p-3">
          <p className="text-xs font-bold uppercase text-muted-foreground">Errors</p>
          <p className="mt-1 text-xl font-black text-foreground">
            {validation.conflicts.size}
          </p>
        </div>
      </div>

      <Button
        className="mt-4 w-full"
        icon={Database}
        onClick={onLoadSample}
        variant="secondary"
      >
        Load Sample
      </Button>

      <div className="mt-5 space-y-2">
        {savedPuzzles.length ? (
          savedPuzzles.map((puzzle) => (
            <div
              className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-panel-strong/55 p-3"
              key={puzzle.id}
            >
              <button
                className="min-w-0 text-left"
                onClick={() => onLoadSavedPuzzle(puzzle.id)}
                type="button"
              >
                <span className="block truncate text-sm font-black text-foreground">
                  {puzzle.name}
                </span>
                <span className="block text-xs font-semibold text-muted-foreground">
                  {new Date(puzzle.createdAt).toLocaleString()}
                </span>
              </button>
              <IconButton
                className="size-9 border-danger/30 text-danger hover:bg-danger/10 hover:text-danger"
                icon={Trash2}
                label={`Delete ${puzzle.name}`}
                onClick={() => onDeleteSavedPuzzle(puzzle.id)}
              />
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-dashed border-border/80 p-4 text-sm font-semibold text-muted-foreground">
            Saved boards will appear here for one-click loading.
          </p>
        )}
      </div>
    </GlassPanel>
  );
}
