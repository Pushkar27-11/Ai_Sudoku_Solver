from typing import Literal

from pydantic import Field, field_validator

from backend.models.common import ApiModel

Board = list[list[int]]
CellPosition = tuple[int, int]
SolverAlgorithmName = Literal[
    "basic_backtracking",
    "mrv",
    "forward_checking",
    "greedy_constraint",
]
SolverStatusName = Literal[
    "solved",
    "invalid",
    "unsolvable",
    "search_limit_reached",
]
DifficultyName = Literal["easy", "medium", "hard", "expert"]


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


def validate_board_shape(board: Board) -> Board:
    if len(board) != 9:
        raise ValueError("Board must contain exactly 9 rows.")

    for row in board:
        if len(row) != 9:
            raise ValueError("Each board row must contain exactly 9 values.")

        for value in row:
            if (
                isinstance(value, bool)
                or not isinstance(value, int)
                or value < 0
                or value > 9
            ):
                raise ValueError("Board values must be integers between 0 and 9.")

    return board


class SolveRequest(ApiModel):
    board: Board = Field(
        ...,
        description="A 9x9 Sudoku grid. Use 0 for empty cells.",
        examples=[SAMPLE_BOARD],
    )
    algorithm: SolverAlgorithmName = Field(
        "greedy_constraint",
        description="Solving strategy to use.",
    )

    @field_validator("board")
    @classmethod
    def validate_board(cls, board):
        return validate_board_shape(board)


class GenerateRequest(ApiModel):
    difficulty: DifficultyName = Field(
        "medium",
        description="Generated puzzle difficulty.",
    )
    algorithm: SolverAlgorithmName = Field(
        "greedy_constraint",
        description="Algorithm used to verify the generated puzzle.",
    )
    require_unique: bool = Field(
        True,
        description="When true, removed clues are kept only if the puzzle remains unique.",
    )
    seed: int | None = Field(
        None,
        description="Optional deterministic random seed for reproducible puzzles.",
        ge=0,
        le=2_147_483_647,
    )


class ValidateRequest(ApiModel):
    board: Board = Field(
        ...,
        description="A 9x9 Sudoku grid. Use 0 for empty cells.",
        examples=[SAMPLE_BOARD],
    )
    algorithm: SolverAlgorithmName = Field(
        "greedy_constraint",
        description="Algorithm used when solvability checks are requested.",
    )
    check_solvable: bool = Field(
        True,
        description="When true, validate also checks whether the puzzle can be solved.",
    )

    @field_validator("board")
    @classmethod
    def validate_board(cls, board):
        return validate_board_shape(board)


class SolveStats(ApiModel):
    algorithm: SolverAlgorithmName
    status: SolverStatusName
    nodes_explored: int = 0
    steps: int = 0
    assignments: int = 0
    backtracks: int = 0
    backtracking_count: int = 0
    recursive_calls: int = 0
    dead_ends: int = 0
    pruned_branches: int = 0
    forward_checks: int = 0
    propagations: int = 0
    max_depth: int = 0
    search_limit: int = 0
    limit_reached: bool = False
    elapsed_ms: float = 0.0
    solve_time_ms: float = 0.0
    memory_usage_kb: float = 0.0
    heuristic_efficiency: float = 0.0


class GenerationStats(ApiModel):
    difficulty: DifficultyName
    clues: int
    removed_clues: int
    difficulty_score: float = Field(0.0, ge=0.0, le=100.0)
    uniqueness_checks: int = 0
    uniqueness_rejections: int = 0
    attempts: int = 1
    elapsed_ms: float = 0.0
    solver_stats: SolveStats | None = None


class ValidationConflict(ApiModel):
    unit: Literal["row", "column", "box"]
    index: int = Field(..., ge=0, le=8)
    value: int = Field(..., ge=1, le=9)
    cells: list[CellPosition]


class SolveResult(ApiModel):
    solution: Board | None
    status: SolverStatusName
    message: str
    steps: int = 0
    nodes_explored: int = 0
    backtracking_count: int = 0
    solve_time_ms: float = 0.0
    memory_usage_kb: float = 0.0
    heuristic_efficiency: float = 0.0
    stats: SolveStats | None = None


class SolveResponse(ApiModel):
    solved: bool
    solution: Board | None = None
    message: str
    steps: int = 0
    nodes_explored: int = 0
    backtracking_count: int = 0
    solve_time_ms: float = 0.0
    memory_usage_kb: float = 0.0
    heuristic_efficiency: float = 0.0
    stats: SolveStats | None = None


class GenerateResult(ApiModel):
    puzzle: Board
    solution: Board
    difficulty: DifficultyName
    clues: int
    difficulty_score: float = Field(..., ge=0.0, le=100.0)
    unique: bool
    message: str
    stats: GenerationStats


class GenerateResponse(GenerateResult):
    pass


class ValidateResult(ApiModel):
    valid: bool
    complete: bool
    solvable: bool | None = None
    unique: bool | None = None
    conflicts: list[ValidationConflict] = Field(default_factory=list)
    message: str
    stats: SolveStats | None = None


class ValidateResponse(ValidateResult):
    pass


class CompareRequest(ApiModel):
    board: Board = Field(
        ...,
        description="A 9x9 Sudoku grid to solve with multiple algorithms.",
        examples=[SAMPLE_BOARD],
    )
    algorithms: list[SolverAlgorithmName] = Field(
        default_factory=lambda: [
            "basic_backtracking",
            "mrv",
            "forward_checking",
            "greedy_constraint",
        ],
        description="Algorithms to compare. Each algorithm may appear only once.",
        min_length=1,
        max_length=4,
    )
    max_search_nodes: int = Field(
        1_000_000,
        description="Safety limit that prevents runaway recursive searches.",
        ge=1_000,
        le=5_000_000,
    )

    @field_validator("board")
    @classmethod
    def validate_board(cls, board):
        return validate_board_shape(board)

    @field_validator("algorithms")
    @classmethod
    def validate_algorithms(cls, algorithms):
        if len(algorithms) != len(set(algorithms)):
            raise ValueError("Algorithms must be unique.")

        return algorithms


class AlgorithmComparison(ApiModel):
    algorithm: SolverAlgorithmName
    status: SolverStatusName
    solved: bool
    message: str
    time_taken_ms: float
    nodes_explored: int
    backtracking_count: int
    memory_usage_kb: float
    heuristic_efficiency: float
    efficiency_score: float = Field(..., ge=0.0, le=100.0)
    stats: SolveStats


class CompareResponse(ApiModel):
    best_algorithm: SolverAlgorithmName | None = None
    comparisons: list[AlgorithmComparison]
    message: str


class OperationMetrics(ApiModel):
    count: int = 0
    successes: int = 0
    failures: int = 0
    total_ms: float = 0.0
    average_ms: float = 0.0
    max_ms: float = 0.0
    last_ms: float = 0.0
    p95_ms: float = 0.0


class MetricsResponse(ApiModel):
    uptime_seconds: float
    totals: dict[str, int]
    endpoints: dict[str, OperationMetrics]
    algorithms: dict[str, OperationMetrics]
