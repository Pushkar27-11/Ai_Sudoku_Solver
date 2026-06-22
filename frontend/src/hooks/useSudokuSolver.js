import { useCallback, useState } from "react";
import {
  compareAlgorithms,
  fetchMetrics,
  generatePuzzle,
  solveBoard,
  validatePuzzle,
} from "../services/apiClient";

export function useSudokuSolver() {
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState("");
  const [generatedSolution, setGeneratedSolution] = useState(null);
  const [isComparing, setIsComparing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [solution, setSolution] = useState(null);
  const [validationResult, setValidationResult] = useState(null);

  const reset = useCallback(() => {
    setComparison(null);
    setError("");
    setLastResult(null);
    setSolution(null);
    setValidationResult(null);
  }, []);

  const clearGeneratedSolution = useCallback(() => {
    setGeneratedSolution(null);
  }, []);

  const refreshMetrics = useCallback(async () => {
    try {
      const result = await fetchMetrics();
      setMetrics(result);
      return result;
    } catch {
      return null;
    }
  }, []);

  const solve = useCallback(async (board, algorithm) => {
    setError("");
    setIsSolving(true);
    setSolution(null);

    try {
      const result = await solveBoard(board, algorithm);

      if (!result.solved) {
        setError(result.message || "This puzzle could not be solved.");
        return null;
      }

      setLastResult(result);
      setSolution(result.solution);
      refreshMetrics();
      return result.solution;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsSolving(false);
    }
  }, [refreshMetrics]);

  const generate = useCallback(async (options) => {
    setError("");
    setIsGenerating(true);
    setSolution(null);

    try {
      const result = await generatePuzzle(options);
      setGeneratedSolution(result.solution);
      setLastResult({
        backtracking_count: result.stats?.solver_stats?.backtracking_count ?? 0,
        heuristic_efficiency:
          result.stats?.solver_stats?.heuristic_efficiency ??
          result.stats?.difficulty_score ??
          0,
        memory_usage_kb: result.stats?.solver_stats?.memory_usage_kb ?? 0,
        message: result.message,
        nodes_explored: result.stats?.solver_stats?.nodes_explored ?? 0,
        solve_time_ms: result.stats?.elapsed_ms ?? 0,
        stats: result.stats,
        steps: result.stats?.solver_stats?.steps ?? 0,
      });
      refreshMetrics();
      return result;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [refreshMetrics]);

  const compare = useCallback(async (board) => {
    setError("");
    setIsComparing(true);

    try {
      const result = await compareAlgorithms(board);
      setComparison(result);
      refreshMetrics();
      return result;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsComparing(false);
    }
  }, [refreshMetrics]);

  const validate = useCallback(async (board, algorithm, checkSolvable = false) => {
    setError("");
    setIsValidating(true);

    try {
      const result = await validatePuzzle(board, algorithm, checkSolvable);
      setValidationResult(result);
      return result;
    } catch (requestError) {
      setError(requestError.message);
      return null;
    } finally {
      setIsValidating(false);
    }
  }, []);

  return {
    comparison,
    clearGeneratedSolution,
    error,
    generate,
    generatedSolution,
    isBusy: isSolving || isGenerating || isComparing || isValidating,
    isComparing,
    isGenerating,
    isSolving,
    isValidating,
    lastResult,
    metrics,
    refreshMetrics,
    compare,
    reset,
    solve,
    solution,
    validate,
    validationResult,
  };
}
