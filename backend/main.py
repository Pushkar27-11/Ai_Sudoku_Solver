from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routers.health import router as health_router
from backend.api.routers.sudoku import router as sudoku_router
from backend.api.router import api_router
from backend.core.config import settings
from backend.core.exceptions import register_exception_handlers
from backend.core.logging import configure_logging
from backend.middleware.request_logging import RequestLoggingMiddleware


def create_app() -> FastAPI:
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        debug=settings.debug,
        description="FastAPI backend for validating and solving Sudoku puzzles.",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(health_router, tags=["health"])
    app.include_router(sudoku_router, tags=["sudoku"])
    app.include_router(api_router, prefix=settings.api_prefix)

    return app


app = create_app()
