from fastapi.testclient import TestClient

from backend.main import create_app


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


def test_root_solve_endpoint_returns_solution():
    client = TestClient(create_app())

    response = client.post(
        "/solve",
        json={"board": SAMPLE_BOARD, "algorithm": "greedy_constraint"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["solved"] is True
    assert payload["solution"][0] == [5, 3, 4, 6, 7, 8, 9, 1, 2]
    assert payload["nodes_explored"] > 0
    assert payload["memory_usage_kb"] >= 0
    assert payload["stats"]["algorithm"] == "greedy_constraint"


def test_validate_endpoint_reports_conflicts():
    client = TestClient(create_app())
    board = [row[:] for row in SAMPLE_BOARD]
    board[0][1] = 5

    response = client.post("/validate", json={"board": board})

    assert response.status_code == 200
    payload = response.json()
    assert payload["valid"] is False
    assert payload["conflicts"]


def test_generate_endpoint_returns_puzzle_and_solution():
    client = TestClient(create_app())

    response = client.post(
        "/generate",
        json={"difficulty": "easy", "require_unique": False, "seed": 7},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["difficulty"] == "easy"
    assert payload["clues"] == 42
    assert 0 <= payload["difficulty_score"] <= 100
    assert len(payload["puzzle"]) == 9
    assert len(payload["solution"]) == 9


def test_compare_endpoint_returns_algorithm_rankings():
    client = TestClient(create_app())

    response = client.post(
        "/compare",
        json={
            "board": SAMPLE_BOARD,
            "algorithms": ["mrv", "forward_checking", "greedy_constraint"],
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["best_algorithm"] in {"mrv", "forward_checking", "greedy_constraint"}
    assert len(payload["comparisons"]) == 3
    assert all("efficiency_score" in item for item in payload["comparisons"])


def test_solve_endpoint_reports_unsolvable_board():
    client = TestClient(create_app())
    board = [row[:] for row in SAMPLE_BOARD]
    board[0][2] = 1

    response = client.post("/solve", json={"board": board, "algorithm": "mrv"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["solved"] is False
    assert payload["solution"] is None
    assert payload["stats"]["status"] == "unsolvable"


def test_endpoint_rejects_invalid_board_shape():
    client = TestClient(create_app())

    response = client.post("/solve", json={"board": [[0]], "algorithm": "mrv"})

    assert response.status_code == 422


def test_metrics_endpoint_returns_endpoint_counters():
    client = TestClient(create_app())
    client.post("/validate", json={"board": SAMPLE_BOARD, "check_solvable": False})

    response = client.get("/metrics")

    assert response.status_code == 200
    payload = response.json()
    assert payload["totals"]["requests"] >= 1
    assert "validate" in payload["endpoints"]
