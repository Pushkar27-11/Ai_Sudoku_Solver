import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  VISUAL_EVENT_TYPES,
  createSudokuVisualizationTrace,
} from "../utils/sudokuVisualizer";

const DEFAULT_SPEED = 32;
const MIN_SPEED = 4;
const MAX_SPEED = 180;

function clampSpeed(speed) {
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, Number(speed)));
}

function getEventLabel(event) {
  if (!event) {
    return "Ready";
  }

  if (event.type === VISUAL_EVENT_TYPES.HEURISTIC) {
    return `MRV ${event.candidateCount}`;
  }

  if (event.type === VISUAL_EVENT_TYPES.TRY) {
    return `Try ${event.candidateValue}`;
  }

  if (event.type === VISUAL_EVENT_TYPES.PLACE) {
    return `Place ${event.candidateValue}`;
  }

  if (event.type === VISUAL_EVENT_TYPES.BACKTRACK) {
    return "Backtrack";
  }

  if (event.type === VISUAL_EVENT_TYPES.DEAD_END) {
    return "Dead end";
  }

  if (event.type === VISUAL_EVENT_TYPES.SOLVED) {
    return "Solved";
  }

  if (event.type === VISUAL_EVENT_TYPES.INVALID) {
    return "Invalid";
  }

  return "Start";
}

export function useSudokuVisualization(sourceBoard) {
  const [trace, setTrace] = useState(null);
  const [eventIndex, setEventIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeedState] = useState(DEFAULT_SPEED);
  const animationRef = useRef(null);
  const lastFrameRef = useRef(0);
  const accumulatedMsRef = useRef(0);
  const sourceKey = useMemo(() => sourceBoard.flat().join(","), [sourceBoard]);

  const events = trace?.events ?? [];
  const activeEvent = events[eventIndex] ?? null;
  const board = activeEvent?.board ?? sourceBoard;
  const progress =
    events.length > 1 ? Math.round((eventIndex / (events.length - 1)) * 100) : 0;
  const canResume = Boolean(trace && events.length > 1 && eventIndex < events.length - 1);
  const isVisualizing = Boolean(trace);
  const isComplete = Boolean(trace && eventIndex >= events.length - 1);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setTrace(null);
    setEventIndex(0);
    lastFrameRef.current = 0;
    accumulatedMsRef.current = 0;
  }, []);

  useEffect(() => {
    reset();
  }, [reset, sourceKey]);

  const start = useCallback(() => {
    const nextTrace = createSudokuVisualizationTrace(sourceBoard);
    const startsInvalid = nextTrace.status === "invalid";

    setTrace(nextTrace);
    setEventIndex(startsInvalid ? Math.max(0, nextTrace.events.length - 1) : 0);
    setIsPlaying(nextTrace.events.length > 1 && !startsInvalid);
    lastFrameRef.current = 0;
    accumulatedMsRef.current = 0;

    return nextTrace;
  }, [sourceBoard]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const resume = useCallback(() => {
    setIsPlaying((current) => current || canResume);
  }, [canResume]);

  const stepForward = useCallback(() => {
    setIsPlaying(false);
    setEventIndex((current) => Math.min(current + 1, Math.max(0, events.length - 1)));
  }, [events.length]);

  const stepBack = useCallback(() => {
    setIsPlaying(false);
    setEventIndex((current) => Math.max(0, current - 1));
  }, []);

  const setSpeed = useCallback((nextSpeed) => {
    setSpeedState(clampSpeed(nextSpeed));
  }, []);

  useEffect(() => {
    if (!isPlaying || events.length <= 1) {
      return undefined;
    }

    const tick = (timestamp) => {
      if (!lastFrameRef.current) {
        lastFrameRef.current = timestamp;
      }

      const delta = timestamp - lastFrameRef.current;
      const msPerEvent = 1000 / speed;
      lastFrameRef.current = timestamp;
      accumulatedMsRef.current += delta;

      const steps = Math.max(0, Math.floor(accumulatedMsRef.current / msPerEvent));

      if (steps > 0) {
        accumulatedMsRef.current -= steps * msPerEvent;

        setEventIndex((current) => {
          const nextIndex = Math.min(current + steps, events.length - 1);

          if (nextIndex >= events.length - 1) {
            setIsPlaying(false);
          }

          return nextIndex;
        });
      }

      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [events.length, isPlaying, speed]);

  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = 0;
      accumulatedMsRef.current = 0;
    }
  }, [isPlaying]);

  const visualization = useMemo(() => {
    if (!activeEvent) {
      return null;
    }

    return {
      candidateValue: activeEvent.candidateValue,
      cell: activeEvent.cell,
      conflictCells: activeEvent.conflictCells ?? [],
      fixedCells: activeEvent.fixedCells ?? [...(trace?.fixedCells ?? [])],
      peerCells: activeEvent.peerCells ?? [],
      type: activeEvent.type,
    };
  }, [activeEvent, trace]);

  return {
    activeEvent,
    board,
    canResume,
    eventIndex,
    eventLabel: getEventLabel(activeEvent),
    events,
    isComplete,
    isPlaying,
    isVisualizing,
    maxSpeed: MAX_SPEED,
    message: trace?.message ?? "",
    minSpeed: MIN_SPEED,
    pause,
    progress,
    reset,
    resume,
    setSpeed,
    speed,
    start,
    stats: activeEvent?.stats ?? trace?.stats ?? null,
    status: trace?.status ?? "idle",
    stepBack,
    stepForward,
    totalEvents: events.length,
    visualization,
  };
}
