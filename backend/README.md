# Backend

Production-oriented FastAPI application for validating Sudoku boards, solving puzzles, generating unique puzzles, and comparing CSP search algorithms.

## Architecture

- `main.py` creates the FastAPI app through an app factory.
- `core/` contains environment settings, logging setup, and exception handlers.
- `api/router.py` composes versioned API routers.
- `api/routers/` contains focused route modules.
- `models/` contains Pydantic request, response, and shared API schemas.
- `services/` contains business logic and async-ready service boundaries.
- `solver/` contains the Sudoku solving engine.
- `utils/` contains reusable validation helpers.
- `middleware/` contains request/response middleware such as access logging.

## API

- `POST /solve` solves a board with `basic_backtracking`, `mrv`, `forward_checking`, or `greedy_constraint`.
- `POST /generate` creates an easy, medium, hard, or expert puzzle with optional uniqueness enforcement.
- `POST /validate` checks shape, conflicts, solvability, and uniqueness.
- `POST /compare` runs multiple algorithms and returns time, nodes, memory, and efficiency scores.
- `GET /metrics` returns in-memory endpoint and algorithm latency counters.

## Run

```powershell
uvicorn backend.main:app --reload
```

The default API root is `/api`.

## Deploy

Render uses the root `render.yaml`. Railway uses the root `railway.json`.
Set production variables from `.env.production.example`, especially `CORS_ORIGINS`.
