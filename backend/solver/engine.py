"""Production Sudoku solving algorithms.

Sudoku is a classic constraint satisfaction problem (CSP): each empty cell is
a variable, digits 1-9 are possible values, and row/column/box rules are the
constraints. Good solvers are fast because they reduce the search space before
they recurse. This module keeps that search modular so callers can compare a
plain backtracker with stronger CSP heuristics and pruning strategies.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from enum import Enum
from time import perf_counter
import tracemalloc

Board = list[list[int]]
Cell = tuple[int, int]
DomainMap = dict[Cell, int]

BOARD_SIZE = 9
BOX_SIZE = 3
DIGITS = tuple(range(1, BOARD_SIZE + 1))
ALL_VALUES_MASK = sum(1 << value for value in DIGITS)
DEFAULT_MAX_SEARCH_NODES = 1_000_000


class SolverAlgorithm(str, Enum):
    BASIC_BACKTRACKING = "basic_backtracking"
    MRV = "mrv"
    FORWARD_CHECKING = "forward_checking"
    GREEDY_CONSTRAINT = "greedy_constraint"


class SolverStatus(str, Enum):
    SOLVED = "solved"
    INVALID = "invalid"
    UNSOLVABLE = "unsolvable"
    SEARCH_LIMIT_REACHED = "search_limit_reached"


@dataclass(slots=True)
class SolverStats:
    algorithm: str
    status: str = SolverStatus.UNSOLVABLE.value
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
    search_limit: int = DEFAULT_MAX_SEARCH_NODES
    limit_reached: bool = False
    elapsed_ms: float = 0.0
    solve_time_ms: float = 0.0
    memory_usage_kb: float = 0.0
    heuristic_efficiency: float = 0.0

    def to_dict(self) -> dict[str, int | float | str | bool]:
        return asdict(self)


@dataclass(slots=True)
class SolverResult:
    solution: Board | None
    status: SolverStatus
    message: str
    stats: SolverStats

    @property
    def solved(self) -> bool:
        return self.status == SolverStatus.SOLVED

    @property
    def invalid(self) -> bool:
        return self.status == SolverStatus.INVALID

    @property
    def unsolvable(self) -> bool:
        return self.status == SolverStatus.UNSOLVABLE


class SearchLimitReached(RuntimeError):
    """Raised when the recursion guard stops an unexpectedly large search."""


def _build_cells() -> tuple[Cell, ...]:
    return tuple(
        (row_index, column_index)
        for row_index in range(BOARD_SIZE)
        for column_index in range(BOARD_SIZE)
    )


def _build_units() -> tuple[tuple[Cell, ...], ...]:
    rows = tuple(
        tuple((row_index, column_index) for column_index in range(BOARD_SIZE))
        for row_index in range(BOARD_SIZE)
    )
    columns = tuple(
        tuple((row_index, column_index) for row_index in range(BOARD_SIZE))
        for column_index in range(BOARD_SIZE)
    )
    boxes = []

    for box_row in range(0, BOARD_SIZE, BOX_SIZE):
        for box_column in range(0, BOARD_SIZE, BOX_SIZE):
            boxes.append(
                tuple(
                    (row_index, column_index)
                    for row_index in range(box_row, box_row + BOX_SIZE)
                    for column_index in range(box_column, box_column + BOX_SIZE)
                ),
            )

    return rows + columns + tuple(boxes)


def _build_peers() -> dict[Cell, frozenset[Cell]]:
    peers: dict[Cell, set[Cell]] = {cell: set() for cell in CELLS}

    for unit in UNITS:
        for cell in unit:
            peers[cell].update(other_cell for other_cell in unit if other_cell != cell)

    return {cell: frozenset(cell_peers) for cell, cell_peers in peers.items()}


CELLS = _build_cells()
UNITS = _build_units()
PEERS = _build_peers()


@dataclass(slots=True)
class SearchState:
    """Mutable board plus bitmasks for constant-time constraint checks."""

    board: Board
    row_masks: list[int]
    column_masks: list[int]
    box_masks: list[int]

    @classmethod
    def from_board(cls, board: Board) -> SearchState | None:
        row_masks = [0] * BOARD_SIZE
        column_masks = [0] * BOARD_SIZE
        box_masks = [0] * BOARD_SIZE
        working_board = [row[:] for row in board]

        for row_index, column_index in CELLS:
            value = working_board[row_index][column_index]

            if value == 0:
                continue

            value_mask = _value_mask(value)
            box_index = _box_index(row_index, column_index)

            if (
                row_masks[row_index] & value_mask
                or column_masks[column_index] & value_mask
                or box_masks[box_index] & value_mask
            ):
                return None

            row_masks[row_index] |= value_mask
            column_masks[column_index] |= value_mask
            box_masks[box_index] |= value_mask

        return cls(working_board, row_masks, column_masks, box_masks)

    def copy(self) -> SearchState:
        return SearchState(
            board=[row[:] for row in self.board],
            row_masks=self.row_masks[:],
            column_masks=self.column_masks[:],
            box_masks=self.box_masks[:],
        )

    def candidate_mask(self, row_index: int, column_index: int) -> int:
        used_values = (
            self.row_masks[row_index]
            | self.column_masks[column_index]
            | self.box_masks[_box_index(row_index, column_index)]
        )
        return ALL_VALUES_MASK & ~used_values

    def can_place(self, row_index: int, column_index: int, value: int) -> bool:
        return bool(self.candidate_mask(row_index, column_index) & _value_mask(value))

    def place(self, row_index: int, column_index: int, value: int) -> bool:
        if not self.can_place(row_index, column_index, value):
            return False

        value_mask = _value_mask(value)
        box_index = _box_index(row_index, column_index)

        self.board[row_index][column_index] = value
        self.row_masks[row_index] |= value_mask
        self.column_masks[column_index] |= value_mask
        self.box_masks[box_index] |= value_mask
        return True

    def remove(self, row_index: int, column_index: int, value: int) -> None:
        value_mask = _value_mask(value)
        box_index = _box_index(row_index, column_index)

        self.board[row_index][column_index] = 0
        self.row_masks[row_index] &= ~value_mask
        self.column_masks[column_index] &= ~value_mask
        self.box_masks[box_index] &= ~value_mask


def solve_sudoku(
    board: Board,
    algorithm: SolverAlgorithm | str = SolverAlgorithm.GREEDY_CONSTRAINT,
) -> Board | None:
    """Backward-compatible helper that returns only the solved grid."""

    result = solve_sudoku_with_stats(board, algorithm=algorithm)
    return result.solution if result.solved else None


def solve_sudoku_with_stats(
    board: Board,
    algorithm: SolverAlgorithm | str = SolverAlgorithm.GREEDY_CONSTRAINT,
    max_search_nodes: int = DEFAULT_MAX_SEARCH_NODES,
) -> SolverResult:
    """Solve a puzzle and return the solution, status, and execution stats."""

    owns_tracemalloc = not tracemalloc.is_tracing()

    if owns_tracemalloc:
        tracemalloc.start()

    memory_start_bytes, _ = tracemalloc.get_traced_memory()
    selected_algorithm = _coerce_algorithm(algorithm)
    stats = SolverStats(
        algorithm=selected_algorithm.value,
        search_limit=max_search_nodes,
    )
    started_at = perf_counter()

    try:
        is_valid, validation_message = validate_board(board)

        if not is_valid:
            return _finish_result(
                status=SolverStatus.INVALID,
                message=validation_message,
                solution=None,
                stats=stats,
                started_at=started_at,
                memory_start_bytes=memory_start_bytes,
                stop_tracemalloc=owns_tracemalloc,
            )

        state = SearchState.from_board(board)

        if state is None:
            return _finish_result(
                status=SolverStatus.INVALID,
                message="Board contains conflicting values.",
                solution=None,
                stats=stats,
                started_at=started_at,
                memory_start_bytes=memory_start_bytes,
                stop_tracemalloc=owns_tracemalloc,
            )

        if selected_algorithm == SolverAlgorithm.BASIC_BACKTRACKING:
            solved = _solve_basic_backtracking(state, stats, 0, max_search_nodes)
            solved_state = state if solved else None
        elif selected_algorithm == SolverAlgorithm.MRV:
            solved = _solve_mrv(state, stats, 0, max_search_nodes)
            solved_state = state if solved else None
        elif selected_algorithm == SolverAlgorithm.FORWARD_CHECKING:
            domains = _initial_domains(state)
            if domains is None:
                _record_dead_end(stats)
                solved_state = None
            else:
                solved_state = _solve_forward_checking(
                    state,
                    domains,
                    stats,
                    0,
                    max_search_nodes,
                )
        else:
            domains = _initial_domains(state)
            if domains is None:
                _record_dead_end(stats)
                solved_state = None
            else:
                solved_state = _solve_greedy_constraint(
                    state,
                    domains,
                    stats,
                    0,
                    max_search_nodes,
                )
    except SearchLimitReached:
        return _finish_result(
            status=SolverStatus.SEARCH_LIMIT_REACHED,
            message="Search limit reached before a solution was found.",
            solution=None,
            stats=stats,
            started_at=started_at,
            memory_start_bytes=memory_start_bytes,
            stop_tracemalloc=owns_tracemalloc,
        )

    if solved_state is None:
        return _finish_result(
            status=SolverStatus.UNSOLVABLE,
            message="Puzzle has no valid solution.",
            solution=None,
            stats=stats,
            started_at=started_at,
            memory_start_bytes=memory_start_bytes,
            stop_tracemalloc=owns_tracemalloc,
        )

    return _finish_result(
        status=SolverStatus.SOLVED,
        message="Puzzle solved successfully.",
        solution=[row[:] for row in solved_state.board],
        stats=stats,
        started_at=started_at,
        memory_start_bytes=memory_start_bytes,
        stop_tracemalloc=owns_tracemalloc,
    )


def count_solutions(
    board: Board,
    max_solutions: int = 2,
    max_search_nodes: int = 100_000,
) -> int:
    """Count solutions up to a caller-provided limit.

    Generation and validation only need to know whether a puzzle has zero, one,
    or multiple solutions. Stopping at ``max_solutions`` keeps uniqueness checks
    bounded even for sparse boards.
    """

    is_valid, _ = validate_board(board)

    if not is_valid:
        return 0

    state = SearchState.from_board(board)

    if state is None:
        return 0

    nodes = 0

    def search() -> int:
        nonlocal nodes
        nodes += 1

        if nodes > max_search_nodes:
            return max_solutions

        selection = _select_mrv_cell(state)

        if selection is None:
            return 1

        (row_index, column_index), candidates = selection

        if candidates == 0:
            return 0

        total = 0

        for value in _mask_values(candidates):
            if not state.place(row_index, column_index, value):
                continue

            total += search()
            state.remove(row_index, column_index, value)

            if total >= max_solutions:
                return total

        return total

    return min(search(), max_solutions)


def validate_board(board: Board) -> tuple[bool, str]:
    if not isinstance(board, list) or len(board) != BOARD_SIZE:
        return False, "Board must contain exactly 9 rows."

    for row in board:
        if not isinstance(row, list) or len(row) != BOARD_SIZE:
            return False, "Each board row must contain exactly 9 values."

        for value in row:
            if (
                isinstance(value, bool)
                or not isinstance(value, int)
                or value < 0
                or value > BOARD_SIZE
            ):
                return False, "Board values must be integers between 0 and 9."

    if SearchState.from_board(board) is None:
        return False, "Board contains conflicting values."

    return True, "Board is valid."


def _solve_basic_backtracking(
    state: SearchState,
    stats: SolverStats,
    depth: int,
    max_search_nodes: int,
) -> bool:
    # Basic backtracking is depth-first search. It tries the first empty cell
    # and recursively commits a legal digit. The bitmasks keep each legality
    # check O(1), avoiding repeated row/column/box scans.
    _enter_search_node(stats, depth, max_search_nodes)

    cell = _find_first_empty_cell(state)

    if cell is None:
        return True

    row_index, column_index = cell
    candidates = state.candidate_mask(row_index, column_index)

    if candidates == 0:
        _record_dead_end(stats)
        return False

    for value in _mask_values(candidates):
        if not _try_place(state, stats, row_index, column_index, value):
            continue

        if _solve_basic_backtracking(state, stats, depth + 1, max_search_nodes):
            return True

        state.remove(row_index, column_index, value)
        _record_backtrack(stats)

    return False


def _solve_mrv(
    state: SearchState,
    stats: SolverStats,
    depth: int,
    max_search_nodes: int,
) -> bool:
    # MRV means "minimum remaining values": choose the empty cell with the
    # fewest legal candidates. This heuristic finds contradictions earlier and
    # turns many huge search trees into shallow failures.
    _enter_search_node(stats, depth, max_search_nodes)

    selection = _select_mrv_cell(state)

    if selection is None:
        return True

    (row_index, column_index), candidates = selection

    if candidates == 0:
        _record_dead_end(stats)
        return False

    for value in _mask_values(candidates):
        if not _try_place(state, stats, row_index, column_index, value):
            continue

        if _solve_mrv(state, stats, depth + 1, max_search_nodes):
            return True

        state.remove(row_index, column_index, value)
        _record_backtrack(stats)

    return False


def _solve_forward_checking(
    state: SearchState,
    domains: DomainMap,
    stats: SolverStats,
    depth: int,
    max_search_nodes: int,
) -> SearchState | None:
    # Forward checking keeps a domain for every unassigned cell. When a value is
    # placed, that value is removed from peer domains immediately. If any peer
    # loses its last value, the branch is pruned before deeper recursion.
    _enter_search_node(stats, depth, max_search_nodes)

    if not domains:
        return state

    cell, candidates = _select_mrv_domain(domains)

    if candidates == 0:
        _record_dead_end(stats)
        return None

    row_index, column_index = cell

    for value in _mask_values(candidates):
        next_domains = _forward_checked_domains(domains, cell, value, stats)

        if next_domains is None:
            _record_dead_end(stats)
            continue

        if not _try_place(state, stats, row_index, column_index, value):
            _record_dead_end(stats)
            continue

        solved_state = _solve_forward_checking(
            state,
            next_domains,
            stats,
            depth + 1,
            max_search_nodes,
        )

        if solved_state is not None:
            return solved_state

        state.remove(row_index, column_index, value)
        _record_backtrack(stats)

    return None


def _solve_greedy_constraint(
    state: SearchState,
    domains: DomainMap,
    stats: SolverStats,
    depth: int,
    max_search_nodes: int,
) -> SearchState | None:
    # The greedy solver is a CSP hybrid. It repeatedly applies deterministic
    # constraint propagation first (naked singles and hidden singles), then uses
    # MRV plus a least-constraining-value order only when guessing is required.
    _enter_search_node(stats, depth, max_search_nodes)

    if not _propagate_constraints(state, domains, stats):
        return None

    if not domains:
        return state

    cell, candidates = _select_mrv_domain(domains)

    if candidates == 0:
        _record_dead_end(stats)
        return None

    for value in _least_constraining_values(cell, candidates, domains):
        branch_state = state.copy()
        branch_domains = domains.copy()

        if not _assign_with_domain_update(
            branch_state,
            branch_domains,
            cell,
            value,
            stats,
        ):
            continue

        solved_state = _solve_greedy_constraint(
            branch_state,
            branch_domains,
            stats,
            depth + 1,
            max_search_nodes,
        )

        if solved_state is not None:
            return solved_state

        _record_backtrack(stats)

    return None


def _propagate_constraints(
    state: SearchState,
    domains: DomainMap,
    stats: SolverStats,
) -> bool:
    while domains:
        naked_single = _find_naked_single(domains)

        if naked_single is not None:
            cell, value = naked_single
            stats.propagations += 1

            if not _assign_with_domain_update(state, domains, cell, value, stats):
                return False

            continue

        hidden_single = _find_hidden_single(domains)

        if hidden_single is not None:
            cell, value = hidden_single
            stats.propagations += 1

            if not _assign_with_domain_update(state, domains, cell, value, stats):
                return False

            continue

        return True

    return True


def _assign_with_domain_update(
    state: SearchState,
    domains: DomainMap,
    cell: Cell,
    value: int,
    stats: SolverStats,
) -> bool:
    row_index, column_index = cell
    value_mask = _value_mask(value)

    if cell not in domains or not domains[cell] & value_mask:
        stats.pruned_branches += 1
        return False

    if not state.place(row_index, column_index, value):
        _record_dead_end(stats)
        return False

    _record_assignment(stats)
    del domains[cell]

    for peer_cell in PEERS[cell]:
        peer_domain = domains.get(peer_cell)

        if peer_domain is None:
            continue

        stats.forward_checks += 1
        next_domain = peer_domain & ~value_mask

        if next_domain == 0:
            _record_dead_end(stats)
            return False

        if next_domain != peer_domain:
            domains[peer_cell] = next_domain

    return True


def _forward_checked_domains(
    domains: DomainMap,
    cell: Cell,
    value: int,
    stats: SolverStats,
) -> DomainMap | None:
    next_domains: DomainMap = {}
    value_mask = _value_mask(value)

    for domain_cell, domain in domains.items():
        if domain_cell == cell:
            continue

        next_domain = domain

        if domain_cell in PEERS[cell]:
            stats.forward_checks += 1
            next_domain = domain & ~value_mask

            if next_domain == 0:
                return None

        next_domains[domain_cell] = next_domain

    return next_domains


def _initial_domains(state: SearchState) -> DomainMap | None:
    domains: DomainMap = {}

    for row_index, column_index in CELLS:
        if state.board[row_index][column_index] != 0:
            continue

        candidates = state.candidate_mask(row_index, column_index)

        if candidates == 0:
            return None

        domains[(row_index, column_index)] = candidates

    return domains


def _select_mrv_cell(state: SearchState) -> tuple[Cell, int] | None:
    best_cell: Cell | None = None
    best_candidates = 0
    best_count = BOARD_SIZE + 1

    for row_index, column_index in CELLS:
        if state.board[row_index][column_index] != 0:
            continue

        candidates = state.candidate_mask(row_index, column_index)
        candidate_count = _mask_count(candidates)

        if candidate_count == 0:
            return (row_index, column_index), 0

        if candidate_count < best_count:
            best_cell = (row_index, column_index)
            best_candidates = candidates
            best_count = candidate_count

            if candidate_count == 1:
                break

    if best_cell is None:
        return None

    return best_cell, best_candidates


def _select_mrv_domain(domains: DomainMap) -> tuple[Cell, int]:
    return min(
        domains.items(),
        key=lambda item: (_mask_count(item[1]), item[0][0], item[0][1]),
    )


def _find_first_empty_cell(state: SearchState) -> Cell | None:
    for row_index, column_index in CELLS:
        if state.board[row_index][column_index] == 0:
            return row_index, column_index

    return None


def _find_naked_single(domains: DomainMap) -> tuple[Cell, int] | None:
    for cell, domain in domains.items():
        if _mask_count(domain) == 1:
            return cell, _single_value(domain)

    return None


def _find_hidden_single(domains: DomainMap) -> tuple[Cell, int] | None:
    for unit in UNITS:
        value_cells: dict[int, list[Cell]] = {value: [] for value in DIGITS}

        for cell in unit:
            domain = domains.get(cell)

            if domain is None:
                continue

            for value in _mask_values(domain):
                value_cells[value].append(cell)

        for value, cells in value_cells.items():
            if len(cells) == 1:
                return cells[0], value

    return None


def _least_constraining_values(
    cell: Cell,
    candidates: int,
    domains: DomainMap,
) -> list[int]:
    # Values that appear in fewer peer domains eliminate fewer future choices.
    # Trying those first keeps the greedy solver from overcommitting too early.
    scored_values = []

    for value in _mask_values(candidates):
        value_mask = _value_mask(value)
        peer_hits = sum(
            1
            for peer_cell in PEERS[cell]
            if peer_cell in domains and domains[peer_cell] & value_mask
        )
        scored_values.append((peer_hits, value))

    return [value for _, value in sorted(scored_values)]


def _try_place(
    state: SearchState,
    stats: SolverStats,
    row_index: int,
    column_index: int,
    value: int,
) -> bool:
    if not state.place(row_index, column_index, value):
        stats.pruned_branches += 1
        return False

    _record_assignment(stats)
    return True


def _record_assignment(stats: SolverStats) -> None:
    stats.steps += 1
    stats.assignments += 1


def _record_dead_end(stats: SolverStats) -> None:
    stats.dead_ends += 1
    stats.pruned_branches += 1


def _record_backtrack(stats: SolverStats) -> None:
    stats.backtracks += 1
    stats.backtracking_count = stats.backtracks


def _enter_search_node(
    stats: SolverStats,
    depth: int,
    max_search_nodes: int,
) -> None:
    stats.recursive_calls += 1
    stats.nodes_explored = stats.recursive_calls
    stats.max_depth = max(stats.max_depth, depth)

    if stats.recursive_calls > max_search_nodes:
        stats.limit_reached = True
        raise SearchLimitReached


def _finish_result(
    status: SolverStatus,
    message: str,
    solution: Board | None,
    stats: SolverStats,
    started_at: float,
    memory_start_bytes: int,
    stop_tracemalloc: bool,
) -> SolverResult:
    stats.status = status.value
    stats.elapsed_ms = round((perf_counter() - started_at) * 1000, 3)
    stats.solve_time_ms = stats.elapsed_ms
    stats.nodes_explored = stats.recursive_calls
    stats.backtracking_count = stats.backtracks
    stats.memory_usage_kb = _memory_usage_kb(memory_start_bytes)
    stats.heuristic_efficiency = _heuristic_efficiency(stats)

    if stop_tracemalloc:
        tracemalloc.stop()

    return SolverResult(
        solution=solution,
        status=status,
        message=message,
        stats=stats,
    )


def _memory_usage_kb(memory_start_bytes: int) -> float:
    _, peak_bytes = tracemalloc.get_traced_memory()
    return round(max(0, peak_bytes - memory_start_bytes) / 1024, 3)


def _heuristic_efficiency(stats: SolverStats) -> float:
    # This score is intentionally simple and explainable: it estimates how much
    # useful constraint work happened compared with raw recursive search.
    heuristic_work = (
        stats.pruned_branches
        + stats.forward_checks
        + stats.propagations
    )
    total_work = max(1, stats.nodes_explored + stats.assignments + heuristic_work)
    return round(min(100.0, (heuristic_work / total_work) * 100), 2)


def _coerce_algorithm(algorithm: SolverAlgorithm | str) -> SolverAlgorithm:
    if isinstance(algorithm, SolverAlgorithm):
        return algorithm

    try:
        return SolverAlgorithm(str(algorithm))
    except ValueError as exc:
        choices = ", ".join(item.value for item in SolverAlgorithm)
        raise ValueError(
            f"Unknown solver algorithm {algorithm!r}. Use one of: {choices}.",
        ) from exc


def _box_index(row_index: int, column_index: int) -> int:
    return (row_index // BOX_SIZE) * BOX_SIZE + (column_index // BOX_SIZE)


def _value_mask(value: int) -> int:
    return 1 << value


def _mask_values(mask: int) -> list[int]:
    return [value for value in DIGITS if mask & _value_mask(value)]


def _mask_count(mask: int) -> int:
    return mask.bit_count()


def _single_value(mask: int) -> int:
    return mask.bit_length() - 1
