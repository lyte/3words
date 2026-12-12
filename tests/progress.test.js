import { describe, expect, it } from "vitest";
import {
  counts,
  emptyProgress,
  isComplete,
  leaveReplayItem,
  normalizeProgress,
  recordHint,
  recordOutcome,
  startReplay,
} from "../src/progress.js";
import { clearProgress, loadProgress, loadSettings, saveProgress, saveSettings } from "../src/storage.js";
import { shouldStartInGroupMode } from "../src/group.js";
import { resolveTheme } from "../src/theme.js";

function memory() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe("progress", () => {
  it("counts a correct answer once per puzzle", () => {
    let progress = emptyProgress();
    const first = recordOutcome(progress, "aaron", "correct");
    progress = first.progress;
    const second = recordOutcome(progress, "aaron", "correct");
    expect(first.added).toBe(true);
    expect(second.added).toBe(false);
    expect(counts(second.progress).correct).toBe(1);
  });

  it("keeps the first outcome, so a skip is not later correct or revealed", () => {
    let progress = recordOutcome(emptyProgress(), "eve", "skipped").progress;
    progress = recordOutcome(progress, "eve", "correct").progress;
    progress = recordOutcome(progress, "noah", "revealed").progress;
    expect(counts(progress)).toMatchObject({ correct: 0, skipped: 1, revealed: 1 });
  });

  it("counts each hint once", () => {
    let progress = emptyProgress();
    progress = recordHint(progress, "aaron", 0).progress;
    const again = recordHint(progress, "aaron", 0);
    progress = recordHint(again.progress, "aaron", 1).progress;
    expect(again.added).toBe(false);
    expect(counts(progress).hints).toBe(2);
  });

  it("knows when every puzzle has an outcome", () => {
    const puzzles = [{ id: "a" }, { id: "b" }];
    let progress = recordOutcome(emptyProgress(), "a", "correct").progress;
    expect(isComplete(puzzles, progress)).toBe(false);
    progress = recordOutcome(progress, "b", "skipped").progress;
    expect(isComplete(puzzles, progress)).toBe(true);
  });

  it("starts a replay without clearing counts and ends the replay on the last puzzle", () => {
    let progress = recordOutcome(emptyProgress(), "aaron", "correct").progress;
    progress = startReplay(progress, ["aaron", "eve"]);
    expect(counts(progress).correct).toBe(1);
    expect(progress.replaying).toBe(true);
    progress = leaveReplayItem(progress, "aaron");
    expect(progress.replaying).toBe(true);
    progress = leaveReplayItem(progress, "eve");
    expect(progress.replaying).toBe(false);
    expect(progress.replayRemaining).toEqual([]);
    expect(counts(progress).correct).toBe(1);
  });

  it("drops junk from saved progress", () => {
    const progress = normalizeProgress({
      outcomes: { aaron: "correct", eve: "nope", noah: "revealed" },
      hints: { aaron: [0, 9], missing: "x" },
      hintTotal: 4,
      replaying: true,
      replayRemaining: ["aaron", 3],
    });
    expect(progress.outcomes).toEqual({ aaron: "correct", noah: "revealed" });
    expect(progress.hints.aaron).toEqual([0]);
    expect(progress.hintTotal).toBe(4);
    expect(progress.replayRemaining).toEqual(["aaron"]);
  });
});

describe("storage", () => {
  it("saves and loads progress, and reset clears only that", () => {
    const store = memory();
    saveProgress(store, recordOutcome(emptyProgress(), "aaron", "correct").progress);
    saveSettings(store, { theme: "dark", groupMode: true });
    expect(loadProgress(store).outcomes.aaron).toBe("correct");
    clearProgress(store);
    expect(loadProgress(store).outcomes).toEqual({});
    expect(loadSettings(store)).toEqual({ theme: "dark", groupMode: true });
  });

  it("falls back when storage is unreadable", () => {
    const store = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() {} };
    expect(loadProgress(store).outcomes).toEqual({});
    expect(loadSettings(store).theme).toBe("system");
    expect(saveProgress(store, emptyProgress())).toBe(false);
  });
});

describe("group mode and theme", () => {
  it("turns group mode on for a touched tablet and off for phones and desktops", () => {
    expect(shouldStartInGroupMode({ coarsePointer: true, shortSide: 768 })).toBe(true);
    expect(shouldStartInGroupMode({ coarsePointer: true, shortSide: 820 })).toBe(true);
    expect(shouldStartInGroupMode({ coarsePointer: true, shortSide: 390 })).toBe(false);
    expect(shouldStartInGroupMode({ coarsePointer: false, shortSide: 1080 })).toBe(false);
    expect(shouldStartInGroupMode({ coarsePointer: true, shortSide: 599 })).toBe(false);
  });

  it("follows the system unless light or dark is chosen", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
