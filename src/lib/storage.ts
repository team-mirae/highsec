"use client";

/**
 * All persistence goes through this file. Today it is localStorage; when accounts
 * arrive, a synced backend can replace it without touching the tools.
 * Never put ESI tokens here: see docs/esi.md.
 */
import { useCallback, useMemo, useSyncExternalStore } from "react";

const PREFIX = "highsec:v1:";
const listeners = new Set<() => void>();
/** Used when the browser blocks or fills up localStorage, so the tools still work for the visit. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(PREFIX + key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** `fallback` must be a stable reference. `isValid` guards against old or edited data. */
export function useStored<T>(key: string, fallback: T, isValid: (value: unknown) => value is T) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = useMemo(() => {
    if (raw === null) return fallback;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isValid(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }, [raw, fallback, isValid]);
  const setValue = useCallback((next: T) => write(key, JSON.stringify(next)), [key]);
  return [value, setValue] as const;
}

export const isString = (value: unknown): value is string => typeof value === "string";
export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);
