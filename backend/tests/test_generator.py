from backend.solver.engine import count_solutions
from backend.solver.generator import generate_sudoku_puzzle


def test_generator_returns_scored_unique_puzzle():
    generated = generate_sudoku_puzzle(
        difficulty="easy",
        require_unique=True,
        seed=21,
    )

    assert generated.clues >= 42
    assert generated.unique is True
    assert 0 <= generated.difficulty_score <= 100
    assert count_solutions(generated.puzzle, max_solutions=2) == 1
