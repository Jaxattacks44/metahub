import { useCallback, useSyncExternalStore } from "react";

import {
  emptyLessonsProgress,
  markLessonCompleted,
  markLessonStarted,
  parseLessonsProgress,
  type LessonId,
  type LessonsProgress,
} from "@/lib/lessons";

const STORAGE_KEY = "metahub.lessons.progress";
const EMPTY = emptyLessonsProgress();

let cachedRaw: string | null | undefined;
let cached: LessonsProgress = EMPTY;
const listeners = new Set<() => void>();

function read(): LessonsProgress {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseLessonsProgress(raw);
  }
  return cached;
}

function write(next: LessonsProgress): boolean {
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    return false;
  }
  cachedRaw = raw;
  cached = next;
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const getServerSnapshot = (): LessonsProgress => EMPTY;

/** Lesson-track progress persisted in this device's localStorage. */
export function useLessons() {
  const progress = useSyncExternalStore(subscribe, read, getServerSnapshot);

  const startLesson = useCallback((id: LessonId) => {
    write(markLessonStarted(read(), id));
  }, []);

  const completeLesson = useCallback((id: LessonId) => {
    write(markLessonCompleted(read(), id));
  }, []);

  return { progress, startLesson, completeLesson };
}
