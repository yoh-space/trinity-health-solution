import { useQuery, useConvexAuth, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { useState } from "react";
export function useBookmarks() {
  const { isAuthenticated } = useConvexAuth();
  const ids = useQuery(
    anyApi.education.bookmarks,
    isAuthenticated ? {} : "skip",
  ) as string[] | undefined;
  const save = useMutation(anyApi.education.bookmark);
  const [error, fail] = useState(false);
  async function saveLesson(lesson: string, saved: boolean) {
    fail(false);
    if (!ids) {
      fail(true);
      return;
    }
    try {
      await save({ lesson, saved });
    } catch {
      fail(true);
    }
  }
  const toggleSaved = (lesson: string) =>
    saveLesson(lesson, !ids?.includes(lesson));
  return {
    saveLesson,
    ready: !!ids,
    savedIds: ids ?? [],
    loading: isAuthenticated && !ids,
    toggleSaved,
    error,
  };
}
