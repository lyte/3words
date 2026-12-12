export function emptyProgress() {
  return {
    version: 1,
    outcomes: {},
    hints: {},
    hintTotal: 0,
    replaying: false,
    replayRemaining: [],
  };
}

export function normalizeProgress(raw) {
  const progress = emptyProgress();
  if (!raw || typeof raw !== "object") return progress;
  if (raw.outcomes && typeof raw.outcomes === "object") {
    for (const [id, value] of Object.entries(raw.outcomes)) {
      if (value === "correct" || value === "skipped" || value === "revealed") {
        progress.outcomes[id] = value;
      }
    }
  }
  if (raw.hints && typeof raw.hints === "object") {
    for (const [id, list] of Object.entries(raw.hints)) {
      if (!Array.isArray(list)) continue;
      const indexes = list.filter((n) => n === 0 || n === 1);
      if (indexes.length) progress.hints[id] = indexes;
    }
  }
  const counted = Object.values(progress.hints).reduce((sum, list) => sum + list.length, 0);
  progress.hintTotal = Number.isInteger(raw.hintTotal) && raw.hintTotal >= 0 ? raw.hintTotal : counted;
  progress.replaying = raw.replaying === true;
  if (Array.isArray(raw.replayRemaining)) {
    progress.replayRemaining = raw.replayRemaining.filter((id) => typeof id === "string");
  }
  return progress;
}

export function counts(progress) {
  const values = Object.values(progress.outcomes);
  return {
    correct: values.filter((value) => value === "correct").length,
    skipped: values.filter((value) => value === "skipped").length,
    revealed: values.filter((value) => value === "revealed").length,
    hints: progress.hintTotal,
  };
}

export function isComplete(puzzles, progress) {
  return puzzles.length > 0 && puzzles.every((puzzle) => progress.outcomes[puzzle.id]);
}

/** First outcome sticks. A correct answer is counted once per puzzle. */
export function recordOutcome(progress, id, outcome) {
  if (progress.outcomes[id]) return { progress, added: false };
  return {
    added: true,
    progress: {
      ...progress,
      outcomes: { ...progress.outcomes, [id]: outcome },
    },
  };
}

export function recordHint(progress, id, index) {
  const opened = progress.hints[id] || [];
  if (opened.includes(index)) return { progress, added: false };
  return {
    added: true,
    progress: {
      ...progress,
      hints: { ...progress.hints, [id]: [...opened, index] },
      hintTotal: progress.hintTotal + 1,
    },
  };
}

export function startReplay(progress, ids) {
  return {
    ...progress,
    replaying: true,
    replayRemaining: ids.slice(),
  };
}

export function leaveReplayItem(progress, id) {
  if (!progress.replaying) return progress;
  const replayRemaining = progress.replayRemaining.filter((item) => item !== id);
  return {
    ...progress,
    replayRemaining,
    replaying: replayRemaining.length > 0,
  };
}

export function knownProgress(progress, ids) {
  const known = new Set(ids);
  const outcomes = {};
  for (const [id, value] of Object.entries(progress.outcomes)) {
    if (known.has(id)) outcomes[id] = value;
  }
  const hints = {};
  for (const [id, list] of Object.entries(progress.hints)) {
    if (known.has(id)) hints[id] = list;
  }
  const replayRemaining = progress.replayRemaining.filter((id) => known.has(id));
  return {
    ...progress,
    outcomes,
    hints,
    replayRemaining,
    replaying: progress.replaying && replayRemaining.length > 0,
  };
}
