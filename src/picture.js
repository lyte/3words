import { displayAnswer } from "./match.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

/** First letter or digit, so "letter," and "Pharaoh's" still highlight the initial. */
export function splitInitial(text) {
  const value = String(text ?? "");
  const index = value.search(/[A-Za-z0-9]/);
  if (index < 0) return { before: value, letter: "", after: "" };
  return {
    before: value.slice(0, index),
    letter: value[index],
    after: value.slice(index + 1),
  };
}

function letterHtml(text) {
  const parts = splitInitial(text);
  const before = parts.before ? escapeHtml(parts.before) : "";
  const letter = parts.letter ? `<span class="picture-letter">${escapeHtml(parts.letter)}</span>` : "";
  return `${before}${letter}${escapeHtml(parts.after)}`;
}

/**
 * Word-picture card shown after a correct guess.
 * An empty or blank picture string omits the breakdown line.
 */
export function renderWordPicture(puzzle) {
  const words = Array.isArray(puzzle?.words) ? puzzle.words : [];
  const answer = displayAnswer(puzzle?.answer ?? "");
  const picture = typeof puzzle?.picture === "string" ? puzzle.picture.trim() : "";
  const items = words.map((word) => `<li>${letterHtml(word)}</li>`).join("");
  const line = picture ? `<p class="word-picture-line">${escapeHtml(picture)}</p>` : "";
  return `<article class="word-picture" id="word-picture" data-testid="word-picture" aria-label="Word picture">
    <p class="word-picture-correct">Correct!</p>
    <ul class="word-picture-stack">${items}</ul>
    <p class="word-picture-answer">${letterHtml(answer)}</p>
    ${line}
    <button type="button" class="btn btn-purple word-picture-next" data-action="next" id="next-btn" data-testid="next">NEXT</button>
  </article>`;
}
