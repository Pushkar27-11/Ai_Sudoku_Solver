import { useCallback, useState } from "react";

function readStoredValue(key, fallbackValue) {
  if (typeof window === "undefined") {
    return fallbackValue;
  }

  try {
    const storedValue = window.localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallbackValue;
  } catch {
    return fallbackValue;
  }
}

export function useLocalStorage(key, fallbackValue) {
  const [value, setValue] = useState(() => readStoredValue(key, fallbackValue));

  const setStoredValue = useCallback(
    (nextValue) => {
      setValue((currentValue) => {
        const resolvedValue =
          typeof nextValue === "function" ? nextValue(currentValue) : nextValue;

        try {
          window.localStorage.setItem(key, JSON.stringify(resolvedValue));
        } catch {
          // The app still works when storage is disabled by the browser.
        }

        return resolvedValue;
      });
    },
    [key],
  );

  return [value, setStoredValue];
}
