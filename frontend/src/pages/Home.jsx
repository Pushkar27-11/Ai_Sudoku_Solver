import { useEffect, useMemo, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  Lightbulb,
  RotateCcw,
} from "lucide-react";
import AIControlPanel from "../components/dashboard/AIControlPanel";
import AlgorithmComparisonPanel from "../components/dashboard/AlgorithmComparisonPanel";
import PuzzleTools from "../components/dashboard/PuzzleTools";
import SudokuBoard from "../components/SudokuBoard";
import SudokuVisualizationControls from "../components/sudoku/SudokuVisualizationControls";
import Button from "../components/ui/Button";
import GlassPanel from "../components/ui/GlassPanel";
import { useSudoku } from "../context/SudokuContext";
import { useSound } from "../hooks/useSound";
import { useSudokuSolver } from "../hooks/useSudokuSolver";
import { useSudokuVisualization } from "../hooks/useSudokuVisualization";
import { exportBoardAsPng } from "../utils/exportPuzzle";
import { getCellKey, solveBoardLocally } from "../utils/board";

function StatusNotice({ error, solution, validation }) {
  if (error) {
    return (
      <GlassPanel className="border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-danger">
        <span className="inline-flex items-center gap-2">
          <AlertTriangle aria-hidden="true" className="size-4" />
          {error}
        </span>
      </GlassPanel>
    );
  }

  if (solution) {
    return (
      <GlassPanel className="border-accent/30 bg-accent/10 p-4 text-sm font-semibold text-accent">
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          Puzzle solved successfully.
        </span>
      </GlassPanel>
    );
  }

  if (validation.hasConflicts) {
    return (
      <GlassPanel className="border-warning/30 bg-warning/10 p-4 text-sm font-semibold text-warning">
        <span className="inline-flex items-center gap-2">
          <AlertTriangle aria-hidden="true" className="size-4" />
          Resolve highlighted duplicates before benchmarking the puzzle.
        </span>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="border-primary/20 bg-primary/10 p-4 text-sm font-semibold text-primary">
      <span className="inline-flex items-center gap-2">
        <Lightbulb aria-hidden="true" className="size-4" />
        Use arrow keys to move, 1-9 to enter values, and Delete to clear cells.
      </span>
    </GlassPanel>
  );
}

export default function Home() {
  const boardRef = useRef(null);
  const {
    algorithm,
    board,
    clearBoard,
    deleteSavedPuzzle,
    difficulty,
    fixedCells,
    loadSampleBoard,
    loadSavedPuzzle,
    saveCurrentPuzzle,
    savedPuzzles,
    setAlgorithm,
    setBoard,
    setCell,
    setDifficulty,
    soundEnabled,
    toggleSound,
    validation,
  } = useSudoku();
  const solver = useSudokuSolver();
  const visualization = useSudokuVisualization(board);
  const playSound = useSound(soundEnabled);

  const visibleBoard = useMemo(() => {
    if (visualization.isVisualizing) {
      return visualization.board;
    }

    return solver.solution ?? board;
  }, [board, solver.solution, visualization.board, visualization.isVisualizing]);
  const validationSolution = useMemo(() => {
    if (solver.generatedSolution) {
      return solver.generatedSolution;
    }

    if (!fixedCells.length) {
      return null;
    }

    const fixedCellKeys = new Set(fixedCells);
    const puzzleBoard = board.map((row, rowIndex) =>
      row.map((value, columnIndex) =>
        fixedCellKeys.has(getCellKey(rowIndex, columnIndex)) ? value : 0,
      ),
    );

    return solveBoardLocally(puzzleBoard);
  }, [board, fixedCells, solver.generatedSolution]);

  const isBoardReadOnly = Boolean(solver.solution) || visualization.isVisualizing;
  const isBusy = solver.isBusy;

  useEffect(() => {
    solver.refreshMetrics();
  }, [solver.refreshMetrics]);

  const resetDerivedState = () => {
    solver.reset();
    visualization.reset();
  };

  const handleCellChange = (rowIndex, columnIndex, value) => {
    resetDerivedState();
    setCell(rowIndex, columnIndex, value);
    playSound("step");
  };

  const handleResetBoard = () => {
    resetDerivedState();
    solver.clearGeneratedSolution();
    clearBoard();
    playSound("save");
  };

  const handleLoadSample = () => {
    resetDerivedState();
    solver.clearGeneratedSolution();
    loadSampleBoard();
    playSound("generate");
  };

  const handleSolve = async () => {
    visualization.reset();
    const solution = await solver.solve(board, algorithm);
    playSound(solution ? "solve" : "error");
  };

  const handleStepSolve = () => {
    solver.reset();
    visualization.start();
    playSound("step");
  };

  const handleGenerate = async () => {
    resetDerivedState();
    const generated = await solver.generate({ algorithm, difficulty });

    if (generated?.puzzle) {
      setBoard(generated.puzzle, { updateFixedCells: true });
      playSound("generate");
    } else {
      playSound("error");
    }
  };

  const handleCompare = async () => {
    const result = await solver.compare(board);
    playSound(result ? "compare" : "error");
  };

  const handleSave = () => {
    saveCurrentPuzzle();
    playSound("save");
  };

  const handleLoadSavedPuzzle = (puzzleId) => {
    resetDerivedState();
    solver.clearGeneratedSolution();
    loadSavedPuzzle(puzzleId);
    playSound("generate");
  };

  const handleExport = () => {
    exportBoardAsPng(visibleBoard);
    playSound("save");
  };

  return (
    <div className="space-y-7">
      <section
        className="grid scroll-mt-24 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]"
        id="board"
        ref={boardRef}
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-primary">
                BOARD
              </p>
              <h2 className="mt-1 text-2xl font-black text-foreground">
                Neural Sudoku Workspace
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={RotateCcw} onClick={handleLoadSample} variant="secondary">
                Sample
              </Button>
              <Button icon={Eraser} onClick={handleResetBoard} variant="danger">
                Reset Board
              </Button>
            </div>
          </div>

          <GlassPanel className="relative overflow-hidden p-3 sm:p-5">
            <div className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,rgb(var(--color-primary)),rgb(var(--color-accent)),rgb(var(--color-warning)),rgb(var(--color-danger)))]" />
            <div className="flex justify-center">
              <SudokuBoard
                board={visibleBoard}
                fixedCells={fixedCells}
                onCellChange={handleCellChange}
                readOnly={isBoardReadOnly}
                solutionBoard={validationSolution}
                visualization={visualization.visualization}
              />
            </div>
          </GlassPanel>
        </div>

        <aside className="space-y-4" id="status">
          <AIControlPanel
            algorithm={algorithm}
            canResume={visualization.canResume}
            difficulty={difficulty}
            disabled={isBusy || visualization.isPlaying}
            isComparing={solver.isComparing}
            isGenerating={solver.isGenerating}
            isPlaying={visualization.isPlaying}
            isSolving={solver.isSolving}
            isVisualizing={visualization.isVisualizing}
            onAlgorithmChange={setAlgorithm}
            onCompare={handleCompare}
            onDifficultyChange={setDifficulty}
            onExport={handleExport}
            onGenerate={handleGenerate}
            onPause={visualization.pause}
            onReset={handleResetBoard}
            onResume={visualization.resume}
            onSave={handleSave}
            onSolve={handleSolve}
            onStepSolve={handleStepSolve}
          />

          <GlassPanel className="p-5" id="visualization">
            <SudokuVisualizationControls
              canResume={visualization.canResume}
              disabled={isBusy}
              eventIndex={visualization.eventIndex}
              eventLabel={visualization.eventLabel}
              isPlaying={visualization.isPlaying}
              isVisualizing={visualization.isVisualizing}
              maxSpeed={visualization.maxSpeed}
              message={visualization.message}
              minSpeed={visualization.minSpeed}
              onPause={visualization.pause}
              onReset={visualization.reset}
              onResume={visualization.resume}
              onSpeedChange={visualization.setSpeed}
              onStart={handleStepSolve}
              onStepBack={visualization.stepBack}
              onStepForward={visualization.stepForward}
              progress={visualization.progress}
              speed={visualization.speed}
              stats={visualization.stats}
              status={visualization.status}
              totalEvents={visualization.totalEvents}
            />
          </GlassPanel>

          <PuzzleTools
            onDeleteSavedPuzzle={deleteSavedPuzzle}
            onLoadSample={handleLoadSample}
            onLoadSavedPuzzle={handleLoadSavedPuzzle}
            onToggleSound={toggleSound}
            savedPuzzles={savedPuzzles}
            soundEnabled={soundEnabled}
            validation={validation}
          />

          <StatusNotice
            error={solver.error}
            solution={solver.solution}
            validation={validation}
          />
        </aside>
      </section>

      <AlgorithmComparisonPanel
        comparison={solver.comparison}
        disabled={isBusy || visualization.isPlaying}
        isComparing={solver.isComparing}
        onCompare={handleCompare}
      />
    </div>
  );
}
