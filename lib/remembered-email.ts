import { useSyncExternalStore } from "react";
import { z } from "zod";

const STORAGE_KEY = "postboard:author";
const authorSchema = z.object({ email: z.email() });
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const result = raw ? authorSchema.safeParse(JSON.parse(raw)) : null;
    return result?.success ? result.data.email : null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function rememberEmail(email: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ email }));
  } finally {
    listeners.forEach((listener) => listener());
  }
}

export function useRememberedEmail(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
