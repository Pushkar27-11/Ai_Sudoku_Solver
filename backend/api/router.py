from fastapi import APIRouter

from backend.api import routes as legacy_routes
from backend.api.routers import health, sudoku

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(sudoku.router, prefix="/sudoku", tags=["sudoku"])
api_router.include_router(legacy_routes.router, tags=["sudoku-legacy"])
