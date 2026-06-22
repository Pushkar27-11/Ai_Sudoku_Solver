import { createContext, useContext, useMemo } from "react";
import {
  EMPTY_BOARD,
  SAMPLE_BOARD,
  cloneBoard,
  getBoardValidation,
  getCellKey,
  getFilledCellKeys,
  updateCell,
} from "../utils/board";
import { useLocalStorage } from "../hooks/useLocalStorage";

const SudokuContext = createContext(null);
const BOARD_STORAGE_KEY = "ai-sudoku-board";
const FIXED_CELLS_STORAGE_KEY = "ai-sudoku-fixed-cells";
const SAVED_PUZZLES_STORAGE_KEY = "ai-sudoku-saved-puzzles";
const SETTINGS_STORAGE_KEY = "ai-sudoku-settings";

const defaultSettings = {
  algorithm: "greedy_constraint",
  difficulty: "medium",
  soundEnabled: true,
};

function createSavedPuzzle(board) {
  const now = new Date();
  const filledCells = board.flat().filter(Boolean).length;

  return {
    board: cloneBoard(board),
    createdAt: now.toISOString(),
    id: `${now.getTime()}`,
    name: `Puzzle ${filledCells}/81`,
  };
}

export function SudokuProvider({ children }) {
  const [board, setBoard] = useLocalStorage(
    BOARD_STORAGE_KEY,
    cloneBoard(SAMPLE_BOARD),
  );
  const [fixedCells, setFixedCells] = useLocalStorage(
    FIXED_CELLS_STORAGE_KEY,
    getFilledCellKeys(SAMPLE_BOARD),
  );
  const [savedPuzzles, setSavedPuzzles] = useLocalStorage(
    SAVED_PUZZLES_STORAGE_KEY,
    [],
  );
  const [settings, setSettings] = useLocalStorage(
    SETTINGS_STORAGE_KEY,
    defaultSettings,
  );

  const resolvedSettings = useMemo(
    () => ({ ...defaultSettings, ...settings }),
    [settings],
  );
  const validation = useMemo(() => getBoardValidation(board), [board]);

  const value = useMemo(
    () => ({
      algorithm: resolvedSettings.algorithm,
      board,
      clearBoard: () => {
        setBoard(cloneBoard(EMPTY_BOARD));
        setFixedCells([]);
      },
      deleteSavedPuzzle: (puzzleId) => {
        setSavedPuzzles((currentPuzzles) =>
          currentPuzzles.filter((puzzle) => puzzle.id !== puzzleId),
        );
      },
      difficulty: resolvedSettings.difficulty,
      fixedCells,
      loadSampleBoard: () => {
        setBoard(cloneBoard(SAMPLE_BOARD));
        setFixedCells(getFilledCellKeys(SAMPLE_BOARD));
      },
      loadSavedPuzzle: (puzzleId) => {
        const puzzle = savedPuzzles.find((item) => item.id === puzzleId);

        if (puzzle) {
          setBoard(cloneBoard(puzzle.board));
          setFixedCells(puzzle.fixedCells ?? getFilledCellKeys(puzzle.board));
        }
      },
      saveCurrentPuzzle: () => {
        const savedPuzzle = {
          ...createSavedPuzzle(board),
          fixedCells,
        };
        setSavedPuzzles((currentPuzzles) => [savedPuzzle, ...currentPuzzles].slice(0, 12));
        return savedPuzzle;
      },
      savedPuzzles,
      setAlgorithm: (algorithm) =>
        setSettings((currentSettings) => ({ ...currentSettings, algorithm })),
      setBoard: (nextBoard, options = {}) => {
        setBoard(cloneBoard(nextBoard));

        if (options.updateFixedCells) {
          setFixedCells(getFilledCellKeys(nextBoard));
        }
      },
      setCell: (rowIndex, columnIndex, rawValue) => {
        if (fixedCells.includes(getCellKey(rowIndex, columnIndex))) {
          return;
        }

        setBoard((currentBoard) =>
          updateCell(currentBoard, rowIndex, columnIndex, rawValue),
        );
      },
      setDifficulty: (difficulty) =>
        setSettings((currentSettings) => ({ ...currentSettings, difficulty })),
      settings: resolvedSettings,
      soundEnabled: resolvedSettings.soundEnabled,
      toggleSound: () =>
        setSettings((currentSettings) => ({
          ...currentSettings,
          soundEnabled: !currentSettings.soundEnabled,
        })),
      validation,
    }),
    [
      board,
      resolvedSettings,
      fixedCells,
      savedPuzzles,
      setBoard,
      setFixedCells,
      setSavedPuzzles,
      setSettings,
      validation,
    ],
  );

  return (
    <SudokuContext.Provider value={value}>{children}</SudokuContext.Provider>
  );
}

export function useSudoku() {
  const context = useContext(SudokuContext);

  if (!context) {
    throw new Error("useSudoku must be used inside SudokuProvider.");
  }

  return context;
}
