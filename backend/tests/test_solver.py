import pytest

from backend.solver.engine import (
    SolverAlgorithm,
    SolverStatus,
    solve_sudoku,
    solve_sudoku_with_stats,
)


SAMPLE_BOARD = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9],
]

EXPECTED_FIRST_ROW = [5, 3, 4, 6, 7, 8, 9, 1, 2]


@pytest.mark.parametrize("algorithm", list(SolverAlgorithm))
def test_solver_algorithms_complete_known_puzzle(algorithm):
    result = solve_sudoku_with_stats(SAMPLE_BOARD, algorithm=algorithm)

    assert result.status == SolverStatus.SOLVED
    assert result.solution is not None
    assert result.solution[0] == EXPECTED_FIRST_ROW
    assert result.stats.algorithm == algorithm.value
    assert result.stats.status == SolverStatus.SOLVED.value
    assert result.stats.nodes_explored == result.stats.recursive_calls
    assert result.stats.recursive_calls > 0
    assert result.stats.backtracking_count == result.stats.backtracks
    assert result.stats.solve_time_ms == result.stats.elapsed_ms
    assert result.stats.memory_usage_kb >= 0
    assert 0 <= result.stats.heuristic_efficiency <= 100


def test_solver_keeps_backward_compatible_return_value():
    solution = solve_sudoku(SAMPLE_BOARD)

    assert solution is not None
    assert solution[0] == EXPECTED_FIRST_ROW


def test_solver_rejects_conflicting_board():
    board = [
        [5, 5, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9],
    ]

    result = solve_sudoku_with_stats(board)

    assert solve_sudoku(board) is None
    assert result.status == SolverStatus.INVALID
    assert result.solution is None


def test_solver_detects_valid_but_unsolvable_puzzle():
    board = [row[:] for row in SAMPLE_BOARD]
    board[0][2] = 1

    result = solve_sudoku_with_stats(board)

    assert result.status == SolverStatus.UNSOLVABLE
    assert result.solution is None
    assert result.stats.dead_ends > 0


def test_solver_stops_when_search_limit_is_reached():
    result = solve_sudoku_with_stats(
        SAMPLE_BOARD,
        algorithm=SolverAlgorithm.BASIC_BACKTRACKING,
        max_search_nodes=1,
    )

    assert result.status == SolverStatus.SEARCH_LIMIT_REACHED
    assert result.solution is None
    assert result.stats.limit_reached is True
