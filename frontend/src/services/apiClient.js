const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";
const DEFAULT_ALGORITHM = "greedy_constraint";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : data?.message ?? "The Sudoku service returned an error.";
    throw new Error(detail);
  }

  return data;
}

export async function solveBoard(board, algorithm = DEFAULT_ALGORITHM) {
  return request("/api/solve", {
    body: JSON.stringify({ algorithm, board }),
    method: "POST",
  });
}

export async function generatePuzzle({
  algorithm = DEFAULT_ALGORITHM,
  difficulty = "medium",
  requireUnique = true,
  seed,
} = {}) {
  return request("/api/generate", {
    body: JSON.stringify({
      algorithm,
      difficulty,
      require_unique: requireUnique,
      seed: seed || null,
    }),
    method: "POST",
  });
}

export async function validatePuzzle(
  board,
  algorithm = DEFAULT_ALGORITHM,
  checkSolvable = true,
) {
  return request("/api/validate", {
    body: JSON.stringify({
      algorithm,
      board,
      check_solvable: checkSolvable,
    }),
    method: "POST",
  });
}

export async function compareAlgorithms(
  board,
  algorithms = [
    "basic_backtracking",
    "mrv",
    "forward_checking",
    "greedy_constraint",
  ],
) {
  return request("/api/compare", {
    body: JSON.stringify({
      algorithms,
      board,
      max_search_nodes: 1000000,
    }),
    method: "POST",
  });
}

export async function fetchMetrics() {
  return request("/api/metrics", {
    headers: {
      "Content-Type": "application/json",
    },
    method: "GET",
  });
}

export { API_BASE_URL };
