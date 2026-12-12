/**
 * Answer matching for 3WORDS.
 *
 * Clean both sides (capitals, spaces, punctuation, accents, a leading "the"),
 * require the first letter to match, then allow a few edits. One edit is a
 * missing, extra or wrong letter, or two neighboring letters swapped.
 * 1–4 letters must be exact, 5–7 allow 1, 8–12 allow 2, longer answers allow 3.
 */

export function cleanAnswer(value) {
  let text = String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  text = text.toLowerCase();
  text = text.replace(/[^a-z0-9\s]/g, "");
  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/^the\s+/, "");
  return text.replace(/\s+/g, "");
}

export function maxEdits(length) {
  if (length <= 4) return 0;
  if (length <= 7) return 1;
  if (length <= 12) return 2;
  return 3;
}

/** Damerau-Levenshtein: a swap of two neighboring letters counts as one edit. */
export function damerauLevenshtein(a, b) {
  const al = a.length;
  const bl = b.length;
  const dp = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
  for (let i = 0; i <= al; i += 1) dp[i][0] = i;
  for (let j = 0; j <= bl; j += 1) dp[0][j] = j;
  for (let i = 1; i <= al; i += 1) {
    for (let j = 1; j <= bl; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[al][bl];
}

export function matchesCandidate(input, candidate) {
  const typed = cleanAnswer(input);
  const target = cleanAnswer(candidate);
  if (!typed || !target) return false;
  if (typed[0] !== target[0]) return false;
  return damerauLevenshtein(typed, target) <= maxEdits(target.length);
}

/**
 * @returns {{ ok: boolean, exact: boolean, answer: string }}
 * exact is true only when the cleaned input is the cleaned canonical answer.
 */
export function judgeAnswer(input, puzzle) {
  const answer = puzzle?.answer ?? "";
  const accepted = [answer, ...(Array.isArray(puzzle?.accept) ? puzzle.accept : [])];
  const typed = cleanAnswer(input);
  if (!typed) return { ok: false, exact: false, answer };
  if (typed === cleanAnswer(answer)) return { ok: true, exact: true, answer };
  for (const candidate of accepted) {
    if (matchesCandidate(typed, candidate)) return { ok: true, exact: false, answer };
  }
  return { ok: false, exact: false, answer };
}

/** Show all-lowercase answers with a capital letter. Keep Laodicea and Azariah. */
export function displayAnswer(answer) {
  const text = String(answer ?? "").trim();
  if (/[A-Z]/.test(text)) return text;
  return text.replace(/[a-z]+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));
}
