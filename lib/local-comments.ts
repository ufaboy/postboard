import { useSyncExternalStore } from "react";
import { z } from "zod";
import { commentSchema } from "./schemas";

const storedCommentSchema = commentSchema.extend({
  key: z.string(),
  createdAt: z.number(),
});

export type StoredComment = z.infer<typeof storedCommentSchema>;

const STORAGE_PREFIX = "postboard:comments:";
const EMPTY: StoredComment[] = [];
const listeners = new Set<() => void>();
const snapshots = new Map<number, { raw: string | null; value: StoredComment[] }>();
const unsaved = new Map<number, { comments: StoredComment[]; keys: Set<string> }>();

const storageKey = (postId: number) => `${STORAGE_PREFIX}${postId}`;

function parse(raw: string | null): StoredComment[] {
  if (!raw) return EMPTY;
  try {
    const result = z.array(storedCommentSchema).safeParse(JSON.parse(raw));
    return result.success ? result.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

function readRaw(postId: number): string | null {
  try {
    return window.localStorage.getItem(storageKey(postId));
  } catch {
    return null;
  }
}

function read(postId: number): StoredComment[] {
  const pending = unsaved.get(postId);
  if (pending) return pending.comments;
  const raw = readRaw(postId);
  const cached = snapshots.get(postId);
  if (cached?.raw === raw) return cached.value;
  const value = parse(raw);
  snapshots.set(postId, { raw, value });
  return value;
}

function persist(postId: number, comments: StoredComment[]): boolean {
  try {
    if (comments.length === 0) window.localStorage.removeItem(storageKey(postId));
    else window.localStorage.setItem(storageKey(postId), JSON.stringify(comments));
    unsaved.delete(postId);
    return true;
  } catch {
    return false;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveLocalComment(postId: number, comment: StoredComment): boolean {
  const comments = [...read(postId), comment];
  const persisted = persist(postId, comments);
  if (!persisted) {
    const keys = unsaved.get(postId)?.keys ?? new Set<string>();
    keys.add(comment.key);
    unsaved.set(postId, { comments, keys });
  }
  notify();
  return persisted;
}

export function removeLocalComment(postId: number, key: string): boolean {
  const remaining = read(postId).filter((comment) => comment.key !== key);
  const pending = unsaved.get(postId);
  if (pending?.keys.delete(key)) {
    if (pending.keys.size === 0) unsaved.delete(postId);
    else pending.comments = remaining;
  } else if (!persist(postId, remaining)) {
    return false;
  }
  notify();
  return true;
}

export function useLocalComments(postId: number): StoredComment[] {
  return useSyncExternalStore(
    subscribe,
    () => read(postId),
    () => EMPTY,
  );
}
