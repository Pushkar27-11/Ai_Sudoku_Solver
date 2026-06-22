from time import perf_counter

from fastapi import APIRouter, status

from backend.models.sudoku import (
    CompareRequest,
    CompareResponse,
    GenerateRequest,
    GenerateResponse,
    MetricsResponse,
    SolveRequest,
    SolveResponse,
    ValidateRequest,
    ValidateResponse,
)
from backend.services.metrics import metrics_registry
from backend.services.sudoku_service import sudoku_service

router = APIRouter()
legacy_router = APIRouter()


async def solve_puzzle(payload: SolveRequest) -> SolveResponse:
    started_at = perf_counter()
    success = False

    try:
        result = await sudoku_service.solve_async(payload.board, payload.algorithm)
        success = True
        return SolveResponse(
            solved=result.solution is not None,
            solution=result.solution,
            message=result.message,
            steps=result.steps,
            nodes_explored=result.nodes_explored,
            backtracking_count=result.backtracking_count,
            solve_time_ms=result.solve_time_ms,
            memory_usage_kb=result.memory_usage_kb,
            heuristic_efficiency=result.heuristic_efficiency,
            stats=result.stats,
        )
    finally:
        _record_metric("solve", started_at, success, payload.algorithm)


async def generate_puzzle(payload: GenerateRequest) -> GenerateResponse:
    started_at = perf_counter()
    success = False

    try:
        result = await sudoku_service.generate_async(
            difficulty=payload.difficulty,
            algorithm=payload.algorithm,
            require_unique=payload.require_unique,
            seed=payload.seed,
        )
        success = True
        return GenerateResponse(**result.model_dump())
    finally:
        _record_metric("generate", started_at, success, payload.algorithm)


async def validate_puzzle(payload: ValidateRequest) -> ValidateResponse:
    started_at = perf_counter()
    success = False

    try:
        result = await sudoku_service.validate_async(
            payload.board,
            payload.algorithm,
            payload.check_solvable,
        )
        success = True
        return ValidateResponse(**result.model_dump())
    finally:
        _record_metric("validate", started_at, success, payload.algorithm)


async def compare_algorithms(payload: CompareRequest) -> CompareResponse:
    started_at = perf_counter()
    success = False

    try:
        result = await sudoku_service.compare_async(
            payload.board,
            payload.algorithms,
            payload.max_search_nodes,
        )
        success = True
        return result
    finally:
        _record_metric("compare", started_at, success)


async def get_metrics() -> MetricsResponse:
    started_at = perf_counter()
    success = False

    try:
        response = MetricsResponse(**metrics_registry.snapshot())
        success = True
        return response
    finally:
        _record_metric("metrics", started_at, success)


def _record_metric(
    endpoint: str,
    started_at: float,
    success: bool,
    algorithm: str | None = None,
) -> None:
    metrics_registry.record(
        endpoint=endpoint,
        duration_ms=(perf_counter() - started_at) * 1000,
        success=success,
        algorithm=algorithm,
    )


def _register_routes(target: APIRouter, deprecated: bool = False) -> None:
    target.add_api_route(
        "/solve",
        solve_puzzle,
        methods=["POST"],
        response_model=SolveResponse,
        status_code=status.HTTP_200_OK,
        summary="Solve a Sudoku puzzle",
        deprecated=deprecated,
    )
    target.add_api_route(
        "/generate",
        generate_puzzle,
        methods=["POST"],
        response_model=GenerateResponse,
        status_code=status.HTTP_200_OK,
        summary="Generate a Sudoku puzzle",
        deprecated=deprecated,
    )
    target.add_api_route(
        "/validate",
        validate_puzzle,
        methods=["POST"],
        response_model=ValidateResponse,
        status_code=status.HTTP_200_OK,
        summary="Validate a Sudoku puzzle",
        deprecated=deprecated,
    )
    target.add_api_route(
        "/compare",
        compare_algorithms,
        methods=["POST"],
        response_model=CompareResponse,
        status_code=status.HTTP_200_OK,
        summary="Compare Sudoku solver algorithms",
        deprecated=deprecated,
    )
    target.add_api_route(
        "/metrics",
        get_metrics,
        methods=["GET"],
        response_model=MetricsResponse,
        status_code=status.HTTP_200_OK,
        summary="Return Sudoku API performance metrics",
        deprecated=deprecated,
    )


_register_routes(router)
_register_routes(legacy_router, deprecated=True)
