import {
  BOARD_SIZE,
  BOX_SIZE,
  cloneBoard,
  findConflictingCells,
  getCellKey,
} from "./board";

const DIGITS = Array.from({ length: BOARD_SIZE }, (_, index) => index + 1);
const DEFAULT_MAX_EVENTS = 20000;

export const VISUAL_EVENT_TYPES = {
  BACKTRACK: "backtrack",
  DEAD_END: "dead_end",
  HEURISTIC: "heuristic",
  INVALID: "invalid",
  PLACE: "place",
  SOLVED: "solved",
  START: "start",
  TRY: "try",
};

function createEvent(type, board, details = {}) {
  return {
    type,
    board: cloneBoard(board),
    ...details,
  };
}

function boxStart(index) {
  return Math.floor(index / BOX_SIZE) * BOX_SIZE;
}

function isMoveValid(board, rowIndex, columnIndex, value) {
  for (let index = 0; index < BOARD_SIZE; index += 1) {
    if (board[rowIndex][index] === value || board[index][columnIndex] === value) {
      return false;
    }
  }

  const rowStart = boxStart(rowIndex);
  const columnStart = boxStart(columnIndex);

  for (let row = rowStart; row < rowStart + BOX_SIZE; row += 1) {
    for (let column = columnStart; column < columnStart + BOX_SIZE; column += 1) {
      if (board[row][column] === value) {
        return false;
      }
    }
  }

  return true;
}

function getCandidates(board, rowIndex, columnIndex) {
  if (board[rowIndex][columnIndex] !== 0) {
    return [];
  }

  return DIGITS.filter((value) =>
    isMoveValid(board, rowIndex, columnIndex, value),
  );
}

function getPeerKeys(rowIndex, columnIndex) {
  const peers = new Set();
  const rowStart = boxStart(rowIndex);
  const columnStart = boxStart(columnIndex);

  for (let index = 0; index < BOARD_SIZE; index += 1) {
    peers.add(getCellKey(rowIndex, index));
    peers.add(getCellKey(index, columnIndex));
  }

  for (let row = rowStart; row < rowStart + BOX_SIZE; row += 1) {
    for (let column = columnStart; column < columnStart + BOX_SIZE; column += 1) {
      peers.add(getCellKey(row, column));
    }
  }

  peers.delete(getCellKey(rowIndex, columnIndex));
  return [...peers];
}

function selectMrvCell(board) {
  let bestCell = null;
  let bestCandidates = null;

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      if (board[rowIndex][columnIndex] !== 0) {
        continue;
      }

      const candidates = getCandidates(board, rowIndex, columnIndex);

      if (bestCandidates === null || candidates.length < bestCandidates.length) {
        bestCell = { rowIndex, columnIndex };
        bestCandidates = candidates;

        if (candidates.length <= 1) {
          return { cell: bestCell, candidates: bestCandidates };
        }
      }
    }
  }

  return bestCell ? { cell: bestCell, candidates: bestCandidates } : null;
}

function getFixedCells(board) {
  const fixedCells = new Set();

  for (let rowIndex = 0; rowIndex < BOARD_SIZE; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < BOARD_SIZE; columnIndex += 1) {
      if (board[rowIndex][columnIndex] !== 0) {
        fixedCells.add(getCellKey(rowIndex, columnIndex));
      }
    }
  }

  return fixedCells;
}

function createInitialStats() {
  return {
    assignments: 0,
    backtracks: 0,
    decisions: 0,
    explored: 0,
    maxDepth: 0,
  };
}

export function createSudokuVisualizationTrace(
  initialBoard,
  { maxEvents = DEFAULT_MAX_EVENTS } = {},
) {
  const board = cloneBoard(initialBoard);
  const events = [];
  const fixedCells = getFixedCells(board);
  const stats = createInitialStats();
  const conflictingCells = findConflictingCells(board);
  let eventLimitReached = false;

  const pushEvent = (type, details = {}) => {
    if (events.length >= maxEvents) {
      eventLimitReached = true;
      return false;
    }

    events.push(createEvent(type, board, details));
    return true;
  };

  pushEvent(VISUAL_EVENT_TYPES.START, {
    fixedCells: [...fixedCells],
    stats: { ...stats },
  });

  if (conflictingCells.size > 0) {
    pushEvent(VISUAL_EVENT_TYPES.INVALID, {
      conflictCells: [...conflictingCells],
      stats: { ...stats },
    });

    return {
      events,
      fixedCells,
      message: "Puzzle contains conflicting values.",
      solved: false,
      status: "invalid",
      stats,
    };
  }

  const solve = (depth = 0) => {
    if (eventLimitReached) {
      return false;
    }

    stats.maxDepth = Math.max(stats.maxDepth, depth);
    const selection = selectMrvCell(board);

    if (!selection) {
      pushEvent(VISUAL_EVENT_TYPES.SOLVED, {
        stats: { ...stats },
      });
      return true;
    }

    const { cell, candidates } = selection;
    stats.decisions += 1;
    stats.explored += 1;

    pushEvent(VISUAL_EVENT_TYPES.HEURISTIC, {
      candidateCount: candidates.length,
      candidates,
      cell,
      depth,
      peerCells: getPeerKeys(cell.rowIndex, cell.columnIndex),
      stats: { ...stats },
    });

    if (candidates.length === 0) {
      pushEvent(VISUAL_EVENT_TYPES.DEAD_END, {
        cell,
        depth,
        stats: { ...stats },
      });
      return false;
    }

    for (const value of candidates) {
      pushEvent(VISUAL_EVENT_TYPES.TRY, {
        candidateValue: value,
        cell,
        depth,
        stats: { ...stats },
      });

      board[cell.rowIndex][cell.columnIndex] = value;
      stats.assignments += 1;

      pushEvent(VISUAL_EVENT_TYPES.PLACE, {
        candidateValue: value,
        cell,
        depth,
        stats: { ...stats },
      });

      if (solve(depth + 1)) {
        return true;
      }

      board[cell.rowIndex][cell.columnIndex] = 0;
      stats.backtracks += 1;

      pushEvent(VISUAL_EVENT_TYPES.BACKTRACK, {
        candidateValue: value,
        cell,
        depth,
        stats: { ...stats },
      });
    }

    return false;
  };

  const solved = solve();
  const status = solved ? "solved" : eventLimitReached ? "limited" : "unsolvable";
  const message = solved
    ? "Visualization solved the puzzle."
    : eventLimitReached
      ? "Visualization event limit reached."
      : "Puzzle has no valid solution.";

  return {
    events,
    fixedCells,
    message,
    solved,
    status,
    stats,
  };
}
