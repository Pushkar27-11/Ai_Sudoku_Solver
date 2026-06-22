export const BOARD_SIZE = 9;
export const BOX_SIZE = 3;

export const ALGORITHMS = [
  {
    id: "basic_backtracking",
    label: "Backtracking",
    shortLabel: "BT",
    description: "Classic depth-first search with chronological backtracking.",
  },
  {
    id: "mrv",
    label: "MRV",
    shortLabel: "MRV",
    description: "Minimum Remaining Values chooses the tightest cell first.",
  },
  {
    id: "forward_checking",
    label: "Forward Checking",
    shortLabel: "FC",
    description: "Prunes impossible branches after every assignment.",
  },
  {
    id: "greedy_constraint",
    label: "Greedy Solver",
    shortLabel: "GC",
    description: "Balances constraint pressure and fast candidate ordering.",
  },
];

export const DIFFICULTIES = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
  { id: "expert", label: "Expert" },
];

export const EMPTY_BOARD = Array.from({ length: BOARD_SIZE }, () =>
  Array(BOARD_SIZE).fill(0),
);

export const SAMPLE_BOARD = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
];

export function cloneBoard(board) {
  return board.map((row) => [...row]);
}

export function isSameBoard(firstBoard, secondBoard) {
  return firstBoard.flat().join(",") === secondBoard.flat().join(",");
}

export function getCellKey(rowIndex, columnIndex) {
  return `${rowIndex}-${columnIndex}`;
}

export function getFilledCellKeys(board) {
  const cellKeys = [];

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      if (board[rowIndex]?.[columnIndex]) {
        cellKeys.push(getCellKey(rowIndex, columnIndex));
      }
    }
  }

  return cellKeys;
}

export function normalizeCellValue(rawValue) {
  const digits = String(rawValue ?? "").match(/[1-9]/g);
  return digits?.length ? Number(digits[digits.length - 1]) : 0;
}

export function updateCell(board, rowIndex, columnIndex, rawValue) {
  const nextBoard = cloneBoard(board);
  nextBoard[rowIndex][columnIndex] = normalizeCellValue(rawValue);
  return nextBoard;
}

function getBoxStart(index) {
  return Math.floor(index / BOX_SIZE) * BOX_SIZE;
}

function collectCellConflicts(board, rowIndex, columnIndex) {
  const value = board[rowIndex]?.[columnIndex];

  if (!value) {
    return [];
  }

  const conflicts = [];
  const boxRowStart = getBoxStart(rowIndex);
  const boxColumnStart = getBoxStart(columnIndex);

  for (let index = 0; index < BOARD_SIZE; index += 1) {
    if (index !== columnIndex && board[rowIndex][index] === value) {
      conflicts.push(getCellKey(rowIndex, index));
    }

    if (index !== rowIndex && board[index][columnIndex] === value) {
      conflicts.push(getCellKey(index, columnIndex));
    }
  }

  for (let row = boxRowStart; row < boxRowStart + BOX_SIZE; row += 1) {
    for (
      let column = boxColumnStart;
      column < boxColumnStart + BOX_SIZE;
      column += 1
    ) {
      if (
        (row !== rowIndex || column !== columnIndex) &&
        board[row][column] === value
      ) {
        conflicts.push(getCellKey(row, column));
      }
    }
  }

  return conflicts;
}

export function findConflictingCells(board) {
  const conflicts = new Set();

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      const cellConflicts = collectCellConflicts(board, rowIndex, columnIndex);

      if (cellConflicts.length) {
        conflicts.add(getCellKey(rowIndex, columnIndex));
        cellConflicts.forEach((cellKey) => conflicts.add(cellKey));
      }
    }
  }

  return conflicts;
}

export function isCellRelatedTo(rowIndex, columnIndex, targetCell) {
  if (!targetCell) {
    return false;
  }

  const sameRow = rowIndex === targetCell.rowIndex;
  const sameColumn = columnIndex === targetCell.columnIndex;
  const sameBox =
    getBoxStart(rowIndex) === getBoxStart(targetCell.rowIndex) &&
    getBoxStart(columnIndex) === getBoxStart(targetCell.columnIndex);

  return sameRow || sameColumn || sameBox;
}

export function getBoardValidation(board) {
  const conflicts = findConflictingCells(board);
  const filledCells = board.flat().filter(Boolean).length;

  return {
    conflicts,
    emptyCells: BOARD_SIZE * BOARD_SIZE - filledCells,
    filledCells,
    hasConflicts: conflicts.size > 0,
    isComplete: filledCells === BOARD_SIZE * BOARD_SIZE && conflicts.size === 0,
  };
}

function getAllowedValues(board, rowIndex, columnIndex) {
  if (board[rowIndex][columnIndex] !== 0) {
    return [];
  }

  const values = new Set(Array.from({ length: BOARD_SIZE }, (_, index) => index + 1));
  const boxRowStart = getBoxStart(rowIndex);
  const boxColumnStart = getBoxStart(columnIndex);

  for (let index = 0; index < BOARD_SIZE; index += 1) {
    values.delete(board[rowIndex][index]);
    values.delete(board[index][columnIndex]);
  }

  for (let row = boxRowStart; row < boxRowStart + BOX_SIZE; row += 1) {
    for (
      let column = boxColumnStart;
      column < boxColumnStart + BOX_SIZE;
      column += 1
    ) {
      values.delete(board[row][column]);
    }
  }

  return [...values];
}

function selectNextCell(board) {
  let selectedCell = null;
  let selectedValues = null;

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      if (board[rowIndex][columnIndex] !== 0) {
        continue;
      }

      const allowedValues = getAllowedValues(board, rowIndex, columnIndex);

      if (
        selectedValues === null ||
        allowedValues.length < selectedValues.length
      ) {
        selectedCell = { rowIndex, columnIndex };
        selectedValues = allowedValues;

        if (allowedValues.length <= 1) {
          return { cell: selectedCell, values: selectedValues };
        }
      }
    }
  }

  return selectedCell ? { cell: selectedCell, values: selectedValues } : null;
}

export function solveBoardLocally(board) {
  if (findConflictingCells(board).size > 0) {
    return null;
  }

  const nextBoard = cloneBoard(board);

  const solve = () => {
    const selection = selectNextCell(nextBoard);

    if (!selection) {
      return true;
    }

    const { cell, values } = selection;

    for (const value of values) {
      nextBoard[cell.rowIndex][cell.columnIndex] = value;

      if (solve()) {
        return true;
      }

      nextBoard[cell.rowIndex][cell.columnIndex] = 0;
    }

    return false;
  };

  return solve() ? nextBoard : null;
}

export function getAlgorithmLabel(algorithmId) {
  return (
    ALGORITHMS.find((algorithm) => algorithm.id === algorithmId)?.label ??
    algorithmId
  );
}
