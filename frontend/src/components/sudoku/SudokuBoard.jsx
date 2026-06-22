import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import {
  BOARD_SIZE,
  getBoardValidation,
  getCellKey,
  isCellRelatedTo,
  normalizeCellValue,
} from "../../utils/board";
import { cn } from "../../utils/cn";
import { VISUAL_EVENT_TYPES } from "../../utils/sudokuVisualizer";
import SudokuCell from "./SudokuCell";

const clampCellIndex = (index) =>
  Math.min(BOARD_SIZE - 1, Math.max(0, index));

const createCellMatrix = () =>
  Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));

export default function SudokuBoard({
  board,
  className,
  fixedCells = [],
  onCellChange,
  onValidationChange,
  readOnly = false,
  solutionBoard,
  visualization,
}) {
  const inputRefs = useRef(createCellMatrix());
  const [activeCell, setActiveCell] = useState({ rowIndex: 0, columnIndex: 0 });
  const [lastEditedCell, setLastEditedCell] = useState(null);

  const validation = useMemo(() => getBoardValidation(board), [board]);
  const fixedCellKeys = useMemo(() => new Set(fixedCells), [fixedCells]);
  const hasVisualization = Boolean(visualization);
  const activeValue = board[activeCell.rowIndex]?.[activeCell.columnIndex] ?? 0;
  const visualCellKey = visualization?.cell
    ? getCellKey(visualization.cell.rowIndex, visualization.cell.columnIndex)
    : "";
  const visualPeerCells = useMemo(
    () => new Set(visualization?.peerCells ?? []),
    [visualization?.peerCells],
  );
  const visualFixedCells = useMemo(
    () => new Set(visualization?.fixedCells ?? []),
    [visualization?.fixedCells],
  );
  const visualConflictCells = useMemo(
    () => new Set(visualization?.conflictCells ?? []),
    [visualization?.conflictCells],
  );

  const focusCell = (rowIndex, columnIndex) => {
    const nextCell = {
      rowIndex: clampCellIndex(rowIndex),
      columnIndex: clampCellIndex(columnIndex),
    };

    setActiveCell(nextCell);
    window.requestAnimationFrame(() => {
      inputRefs.current[nextCell.rowIndex]?.[nextCell.columnIndex]?.focus();
    });
  };

  const commitCellValue = (rowIndex, columnIndex, rawValue) => {
    if (readOnly || fixedCellKeys.has(getCellKey(rowIndex, columnIndex))) {
      return;
    }

    const value = normalizeCellValue(rawValue);
    setLastEditedCell({ rowIndex, columnIndex });
    onCellChange?.(rowIndex, columnIndex, value);
  };

  const handleKeyDown = (event, rowIndex, columnIndex) => {
    const movement = {
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
    }[event.key];

    if (movement) {
      event.preventDefault();
      focusCell(rowIndex + movement[0], columnIndex + movement[1]);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      focusCell(rowIndex, 0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      focusCell(rowIndex, BOARD_SIZE - 1);
      return;
    }

    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      commitCellValue(rowIndex, columnIndex, "");
      return;
    }

    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      commitCellValue(rowIndex, columnIndex, event.key);
      return;
    }

    if (/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  };

  const handleChange = (event, rowIndex, columnIndex) => {
    commitCellValue(rowIndex, columnIndex, event.target.value);
  };

  useEffect(() => {
    onValidationChange?.(validation);
  }, [onValidationChange, validation]);

  return (
    <LayoutGroup>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "relative w-full max-w-[min(92vw,38rem)] touch-manipulation",
          className,
        )}
        initial={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
      >
        <div
          aria-label="Sudoku puzzle"
          className={cn(
            "grid aspect-square grid-cols-9 overflow-hidden rounded-lg border-2 border-foreground/80",
            "bg-panel shadow-[0_28px_80px_-42px_rgb(15_23_42_/_0.7)] backdrop-blur",
            validation.hasConflicts && "border-danger/80 shadow-danger/10",
          )}
          role="grid"
        >
          {board.map((row, rowIndex) =>
            row.map((value, columnIndex) => {
              const cellKey = getCellKey(rowIndex, columnIndex);
              const isActive =
                !hasVisualization &&
                activeCell.rowIndex === rowIndex &&
                activeCell.columnIndex === columnIndex;
              const isInvalid = validation.conflicts.has(cellKey);
              const isFixed =
                fixedCellKeys.has(cellKey) || visualFixedCells.has(cellKey);
              const isVisualCell = cellKey === visualCellKey;
              const isBacktracking =
                isVisualCell && visualization?.type === VISUAL_EVENT_TYPES.BACKTRACK;
              const isDecision =
                isVisualCell &&
                visualization?.type === VISUAL_EVENT_TYPES.HEURISTIC;
              const isExplored =
                isVisualCell &&
                [
                  VISUAL_EVENT_TYPES.DEAD_END,
                  VISUAL_EVENT_TYPES.PLACE,
                  VISUAL_EVENT_TYPES.TRY,
                ].includes(visualization?.type);
              const isRelated =
                !hasVisualization &&
                !isActive &&
                isCellRelatedTo(rowIndex, columnIndex, activeCell);
              const isMatchingValue =
                Boolean(activeValue) &&
                !isActive &&
                value === activeValue &&
                !isRelated;
              const wasRecentlyEdited =
                lastEditedCell?.rowIndex === rowIndex &&
                lastEditedCell?.columnIndex === columnIndex;
              const expectedValue = solutionBoard?.[rowIndex]?.[columnIndex];
              const canCheckEntry =
                Boolean(expectedValue) &&
                Boolean(value) &&
                !isFixed &&
                !hasVisualization;
              const isEntryCorrect = canCheckEntry && value === expectedValue;
              const isEntryWrong = canCheckEntry && value !== expectedValue;

              return (
                <SudokuCell
                  candidateValue={
                    isVisualCell &&
                    visualization?.type === VISUAL_EVENT_TYPES.TRY
                      ? visualization.candidateValue
                      : null
                  }
                  columnIndex={columnIndex}
                  inputRef={(element) => {
                    inputRefs.current[rowIndex][columnIndex] = element;
                  }}
                  isActive={isActive}
                  isBacktracking={isBacktracking}
                  isDecision={isDecision}
                  isEntryCorrect={isEntryCorrect}
                  isEntryWrong={isEntryWrong}
                  isExplored={isExplored}
                  isFixed={isFixed}
                  isInvalid={
                    isInvalid || visualConflictCells.has(cellKey) || isEntryWrong
                  }
                  isMatchingValue={isMatchingValue || wasRecentlyEdited}
                  isPeer={visualPeerCells.has(cellKey)}
                  isReadOnly={readOnly || isFixed}
                  isRelated={isRelated}
                  key={cellKey}
                  onChange={(event) => handleChange(event, rowIndex, columnIndex)}
                  onFocus={() => setActiveCell({ rowIndex, columnIndex })}
                  onKeyDown={(event) =>
                    handleKeyDown(event, rowIndex, columnIndex)
                  }
                  rowIndex={rowIndex}
                  tabIndex={isActive ? 0 : -1}
                  value={value}
                />
              );
            }),
          )}
        </div>
      </motion.div>
    </LayoutGroup>
  );
}
