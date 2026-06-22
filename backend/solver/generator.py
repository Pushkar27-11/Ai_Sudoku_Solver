from __future__ import annotations

from dataclasses import dataclass
from random import Random
from time import perf_counter

from backend.solver.engine import (
    BOARD_SIZE,
    BOX_SIZE,
    DIGITS,
    Board,
    SolverAlgorithm,
    SolverResult,
    count_solutions,
    solve_sudoku_with_stats,
)

DIFFICULTY_CLUES = {
    "easy": 42,
    "medium": 34,
    "hard": 28,
    "expert": 24,
}
DIFFICULTY_BASE_SCORES = {
    "easy": 20.0,
    "medium": 45.0,
    "hard": 68.0,
    "expert": 84.0,
}


@dataclass(slots=True)
class GeneratedPuzzle:
    puzzle: Board
    solution: Board
    difficulty: str
    clues: int
    difficulty_score: float
    unique: bool
    removed_clues: int
    uniqueness_checks: int
    uniqueness_rejections: int
    attempts: int
    elapsed_ms: float
    solver_result: SolverResult


def generate_sudoku_puzzle(
    difficulty: str = "medium",
    algorithm: SolverAlgorithm | str = SolverAlgorithm.GREEDY_CONSTRAINT,
    require_unique: bool = True,
    seed: int | None = None,
) -> GeneratedPuzzle:
    if difficulty not in DIFFICULTY_CLUES:
        choices = ", ".join(sorted(DIFFICULTY_CLUES))
        raise ValueError(f"Unknown difficulty {difficulty!r}. Use one of: {choices}.")

    started_at = perf_counter()
    rng = Random(seed)
    attempts = 0
    solution: Board | None = None

    while solution is None and attempts < 5:
        attempts += 1
        solution = _generate_complete_solution(rng)

    if solution is None:
        raise RuntimeError("Unable to generate a complete Sudoku solution.")

    puzzle = [row[:] for row in solution]
    target_clues = DIFFICULTY_CLUES[difficulty]
    current_clues = BOARD_SIZE * BOARD_SIZE
    removed_clues = 0
    uniqueness_checks = 0
    uniqueness_rejections = 0
    cells = [(row, column) for row in range(BOARD_SIZE) for column in range(BOARD_SIZE)]

    rng.shuffle(cells)

    for row_index, column_index in cells:
        if current_clues <= target_clues:
            break

        previous_value = puzzle[row_index][column_index]
        puzzle[row_index][column_index] = 0

        if require_unique:
            uniqueness_checks += 1

            if count_solutions(puzzle, max_solutions=2) != 1:
                puzzle[row_index][column_index] = previous_value
                uniqueness_rejections += 1
                continue

        current_clues -= 1
        removed_clues += 1

    solver_result = solve_sudoku_with_stats(puzzle, algorithm=algorithm)
    verified_solution = solver_result.solution if solver_result.solved else solution
    unique = require_unique

    if require_unique:
        uniqueness_checks += 1
        unique = count_solutions(puzzle, max_solutions=2) == 1
    difficulty_score = _score_difficulty(
        difficulty=difficulty,
        clues=current_clues,
        uniqueness_rejections=uniqueness_rejections,
        solver_result=solver_result,
    )

    return GeneratedPuzzle(
        puzzle=puzzle,
        solution=verified_solution,
        difficulty=difficulty,
        clues=current_clues,
        difficulty_score=difficulty_score,
        unique=unique,
        removed_clues=removed_clues,
        uniqueness_checks=uniqueness_checks,
        uniqueness_rejections=uniqueness_rejections,
        attempts=attempts,
        elapsed_ms=round((perf_counter() - started_at) * 1000, 3),
        solver_result=solver_result,
    )


def _generate_complete_solution(rng: Random) -> Board | None:
    board = [[0 for _ in range(BOARD_SIZE)] for _ in range(BOARD_SIZE)]
    row_masks = [0] * BOARD_SIZE
    column_masks = [0] * BOARD_SIZE
    box_masks = [0] * BOARD_SIZE

    if _fill_solution(board, row_masks, column_masks, box_masks, rng):
        return board

    return None


def _score_difficulty(
    difficulty: str,
    clues: int,
    uniqueness_rejections: int,
    solver_result: SolverResult,
) -> float:
    """Score generated puzzles on a human-friendly 0-100 difficulty scale.

    Fewer clues usually means a harder state space search, but clue count alone
    is imperfect. The score also considers solver depth and uniqueness pressure:
    many rejected removals means the puzzle is near the edge where alternate
    solutions would appear.
    """

    stats = solver_result.stats
    sparsity_bonus = max(0, 42 - clues) * 1.25
    search_bonus = min(12.0, (stats.max_depth + stats.backtracks) * 0.2)
    uniqueness_bonus = min(8.0, uniqueness_rejections * 0.25)
    score = (
        DIFFICULTY_BASE_SCORES[difficulty]
        + sparsity_bonus
        + search_bonus
        + uniqueness_bonus
    )
    return round(max(0.0, min(100.0, score)), 2)


def _fill_solution(
    board: Board,
    row_masks: list[int],
    column_masks: list[int],
    box_masks: list[int],
    rng: Random,
) -> bool:
    selection = _select_random_mrv_cell(board, row_masks, column_masks, box_masks, rng)

    if selection is None:
        return True

    row_index, column_index, candidates = selection
    rng.shuffle(candidates)

    for value in candidates:
        value_mask = _value_mask(value)
        box_index = _box_index(row_index, column_index)

        board[row_index][column_index] = value
        row_masks[row_index] |= value_mask
        column_masks[column_index] |= value_mask
        box_masks[box_index] |= value_mask

        if _fill_solution(board, row_masks, column_masks, box_masks, rng):
            return True

        board[row_index][column_index] = 0
        row_masks[row_index] &= ~value_mask
        column_masks[column_index] &= ~value_mask
        box_masks[box_index] &= ~value_mask

    return False


def _select_random_mrv_cell(
    board: Board,
    row_masks: list[int],
    column_masks: list[int],
    box_masks: list[int],
    rng: Random,
) -> tuple[int, int, list[int]] | None:
    best_options: list[tuple[int, int, list[int]]] = []
    best_count = BOARD_SIZE + 1

    for row_index in range(BOARD_SIZE):
        for column_index in range(BOARD_SIZE):
            if board[row_index][column_index] != 0:
                continue

            candidates = _candidate_values(
                row_index,
                column_index,
                row_masks,
                column_masks,
                box_masks,
            )
            candidate_count = len(candidates)

            if candidate_count < best_count:
                best_options = [(row_index, column_index, candidates)]
                best_count = candidate_count
            elif candidate_count == best_count:
                best_options.append((row_index, column_index, candidates))

    if not best_options:
        return None

    return rng.choice(best_options)


def _candidate_values(
    row_index: int,
    column_index: int,
    row_masks: list[int],
    column_masks: list[int],
    box_masks: list[int],
) -> list[int]:
    used_values = (
        row_masks[row_index]
        | column_masks[column_index]
        | box_masks[_box_index(row_index, column_index)]
    )
    return [value for value in DIGITS if not used_values & _value_mask(value)]


def _box_index(row_index: int, column_index: int) -> int:
    return (row_index // BOX_SIZE) * BOX_SIZE + (column_index // BOX_SIZE)


def _value_mask(value: int) -> int:
    return 1 << value
