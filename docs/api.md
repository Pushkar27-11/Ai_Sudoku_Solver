# API Notes

Base URL during local development:

```text
http://localhost:8000
```

## Health Check

```http
GET /health
```

## Solve Puzzle

```http
POST /solve
POST /api/solve
POST /api/sudoku/solve
```

The root route is available for direct API use. The `/api/*` routes remain
available for the existing frontend and grouped API clients.

Request body:

```json
{
  "algorithm": "greedy_constraint",
  "board": [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9]
  ]
}
```

Response body:

```json
{
  "solved": true,
  "solution": [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9]
  ],
  "message": "Puzzle solved successfully.",
  "steps": 51,
  "stats": {
    "algorithm": "greedy_constraint",
    "status": "solved",
    "steps": 51,
    "assignments": 51,
    "backtracks": 0,
    "recursive_calls": 1,
    "dead_ends": 0,
    "pruned_branches": 0,
    "forward_checks": 1020,
    "propagations": 51,
    "max_depth": 0,
    "search_limit": 1000000,
    "limit_reached": false,
    "elapsed_ms": 3.42
  }
}
```

Supported algorithms:

```text
basic_backtracking, mrv, forward_checking, greedy_constraint
```

## Generate Puzzle

```http
POST /generate
POST /api/generate
POST /api/sudoku/generate
```

Request body:

```json
{
  "difficulty": "medium",
  "algorithm": "greedy_constraint",
  "require_unique": true,
  "seed": 1234
}
```

Difficulties:

```text
easy, medium, hard, expert
```

## Validate Puzzle

```http
POST /validate
POST /api/validate
POST /api/sudoku/validate
```

Request body:

```json
{
  "board": [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9]
  ],
  "algorithm": "greedy_constraint",
  "check_solvable": true
}
```

## Metrics

```http
GET /metrics
GET /api/metrics
GET /api/sudoku/metrics
```

Returns in-memory endpoint and algorithm timing counters, including counts,
success/failure totals, average latency, max latency, last latency, and p95.
