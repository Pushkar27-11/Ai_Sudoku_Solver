from anyio import to_thread

from backend.core.exceptions import InvalidPuzzleError
from backend.models.sudoku import (
    AlgorithmComparison,
    Board,
    CompareResponse,
    DifficultyName,
    GenerateResult,
    GenerationStats,
    SolveResult,
    SolveStats,
    SolverAlgorithmName,
    ValidateResult,
    ValidationConflict,
)
from backend.solver.engine import SolverStatus, count_solutions, solve_sudoku_with_stats
from backend.solver.generator import generate_sudoku_puzzle
from backend.utils.validation import find_conflicts


class SudokuService:
    def solve(
        self,
        board: Board,
        algorithm: SolverAlgorithmName = "greedy_constraint",
    ) -> SolveResult:
        result = solve_sudoku_with_stats(board, algorithm=algorithm)

        if result.status == SolverStatus.INVALID:
            raise InvalidPuzzleError(result.message)

        stats = SolveStats(**result.stats.to_dict())
        return SolveResult(
            solution=result.solution,
            status=result.status.value,
            message=result.message,
            steps=result.stats.steps,
            nodes_explored=result.stats.nodes_explored,
            backtracking_count=result.stats.backtracking_count,
            solve_time_ms=result.stats.solve_time_ms,
            memory_usage_kb=result.stats.memory_usage_kb,
            heuristic_efficiency=result.stats.heuristic_efficiency,
            stats=stats,
        )

    def generate(
        self,
        difficulty: DifficultyName = "medium",
        algorithm: SolverAlgorithmName = "greedy_constraint",
        require_unique: bool = True,
        seed: int | None = None,
    ) -> GenerateResult:
        generated = generate_sudoku_puzzle(
            difficulty=difficulty,
            algorithm=algorithm,
            require_unique=require_unique,
            seed=seed,
        )
        solver_stats = SolveStats(**generated.solver_result.stats.to_dict())
        stats = GenerationStats(
            difficulty=difficulty,
            clues=generated.clues,
            removed_clues=generated.removed_clues,
            difficulty_score=generated.difficulty_score,
            uniqueness_checks=generated.uniqueness_checks,
            uniqueness_rejections=generated.uniqueness_rejections,
            attempts=generated.attempts,
            elapsed_ms=generated.elapsed_ms,
            solver_stats=solver_stats,
        )

        return GenerateResult(
            puzzle=generated.puzzle,
            solution=generated.solution,
            difficulty=difficulty,
            clues=generated.clues,
            difficulty_score=generated.difficulty_score,
            unique=generated.unique,
            message="Puzzle generated successfully.",
            stats=stats,
        )

    def compare(
        self,
        board: Board,
        algorithms: list[SolverAlgorithmName],
        max_search_nodes: int = 1_000_000,
    ) -> CompareResponse:
        comparisons: list[AlgorithmComparison] = []

        for algorithm in algorithms:
            result = solve_sudoku_with_stats(
                board,
                algorithm=algorithm,
                max_search_nodes=max_search_nodes,
            )

            if result.status == SolverStatus.INVALID:
                raise InvalidPuzzleError(result.message)

            stats = SolveStats(**result.stats.to_dict())
            comparisons.append(
                AlgorithmComparison(
                    algorithm=algorithm,
                    status=result.status.value,
                    solved=result.solved,
                    message=result.message,
                    time_taken_ms=result.stats.solve_time_ms,
                    nodes_explored=result.stats.nodes_explored,
                    backtracking_count=result.stats.backtracking_count,
                    memory_usage_kb=result.stats.memory_usage_kb,
                    heuristic_efficiency=result.stats.heuristic_efficiency,
                    efficiency_score=_efficiency_score(result.solved, result.stats),
                    stats=stats,
                ),
            )

        solved_comparisons = [comparison for comparison in comparisons if comparison.solved]
        winner = (
            max(solved_comparisons, key=lambda comparison: comparison.efficiency_score)
            if solved_comparisons
            else None
        )

        return CompareResponse(
            best_algorithm=winner.algorithm if winner else None,
            comparisons=comparisons,
            message=(
                f"{winner.algorithm} performed best for this board."
                if winner
                else "No compared algorithm solved this board."
            ),
        )

    def validate(
        self,
        board: Board,
        algorithm: SolverAlgorithmName = "greedy_constraint",
        check_solvable: bool = True,
    ) -> ValidateResult:
        conflicts = [
            ValidationConflict(**conflict)
            for conflict in find_conflicts(board)
        ]
        complete = all(value != 0 for row in board for value in row)

        if conflicts:
            return ValidateResult(
                valid=False,
                complete=complete,
                solvable=False if check_solvable else None,
                unique=False if check_solvable else None,
                conflicts=conflicts,
                message="Board contains conflicting values.",
            )

        if not check_solvable:
            return ValidateResult(
                valid=True,
                complete=complete,
                solvable=None,
                unique=None,
                conflicts=[],
                message="Board satisfies Sudoku constraints.",
            )

        result = solve_sudoku_with_stats(board, algorithm=algorithm)
        stats = SolveStats(**result.stats.to_dict())

        if result.status == SolverStatus.SOLVED:
            solution_count = count_solutions(board, max_solutions=2)
            return ValidateResult(
                valid=True,
                complete=complete,
                solvable=True,
                unique=solution_count == 1,
                conflicts=[],
                message="Board is valid and solvable.",
                stats=stats,
            )

        if result.status == SolverStatus.SEARCH_LIMIT_REACHED:
            return ValidateResult(
                valid=True,
                complete=complete,
                solvable=None,
                unique=None,
                conflicts=[],
                message=result.message,
                stats=stats,
            )

        return ValidateResult(
            valid=True,
            complete=complete,
            solvable=False,
            unique=False,
            conflicts=[],
            message="Board satisfies constraints but has no valid solution.",
            stats=stats,
        )

    async def solve_async(
        self,
        board: Board,
        algorithm: SolverAlgorithmName = "greedy_constraint",
    ) -> SolveResult:
        return await to_thread.run_sync(self.solve, board, algorithm)

    async def generate_async(
        self,
        difficulty: DifficultyName = "medium",
        algorithm: SolverAlgorithmName = "greedy_constraint",
        require_unique: bool = True,
        seed: int | None = None,
    ) -> GenerateResult:
        return await to_thread.run_sync(
            self.generate,
            difficulty,
            algorithm,
            require_unique,
            seed,
        )

    async def validate_async(
        self,
        board: Board,
        algorithm: SolverAlgorithmName = "greedy_constraint",
        check_solvable: bool = True,
    ) -> ValidateResult:
        return await to_thread.run_sync(
            self.validate,
            board,
            algorithm,
            check_solvable,
        )

    async def compare_async(
        self,
        board: Board,
        algorithms: list[SolverAlgorithmName],
        max_search_nodes: int = 1_000_000,
    ) -> CompareResponse:
        return await to_thread.run_sync(
            self.compare,
            board,
            algorithms,
            max_search_nodes,
        )


sudoku_service = SudokuService()


def _efficiency_score(solved: bool, stats) -> float:
    """Normalize mixed performance signals into a 0-100 comparison score."""

    base_score = 88.0 if solved else 30.0
    node_penalty = min(35.0, stats.nodes_explored / 250.0)
    time_penalty = min(30.0, stats.solve_time_ms / 5.0)
    memory_penalty = min(10.0, stats.memory_usage_kb / 512.0)
    heuristic_bonus = min(12.0, stats.heuristic_efficiency * 0.12)
    score = base_score + heuristic_bonus - node_penalty - time_penalty - memory_penalty
    return round(max(0.0, min(100.0, score)), 2)
