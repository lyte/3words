const CATEGORIES = new Set(["person", "place", "event", "thing"]);
const PLACEHOLDER = /^[#.\s]*$/;

function where(puzzle, index) {
  const id = puzzle && typeof puzzle.id === "string" ? puzzle.id.trim() : "";
  return id ? `Puzzle ${index} (${id})` : `Puzzle ${index}`;
}

export function validatePuzzles(data) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    errors.push('The puzzle file must be a JSON object with a "puzzles" list.');
    return errors;
  }
  if (!Array.isArray(data.puzzles)) {
    errors.push('Missing the "puzzles" list.');
    return errors;
  }
  if (data.puzzles.length === 0) {
    errors.push("The puzzle file has no puzzles.");
    return errors;
  }

  const ids = new Set();
  data.puzzles.forEach((puzzle, index) => {
    const n = index + 1;
    const label = where(puzzle, n);
    if (!puzzle || typeof puzzle !== "object" || Array.isArray(puzzle)) {
      errors.push(`${label} is not an object.`);
      return;
    }
    if (typeof puzzle.id !== "string" || !puzzle.id.trim()) {
      errors.push(`${label}: "id" must be a name.`);
    } else if (ids.has(puzzle.id)) {
      errors.push(`${label}: the id "${puzzle.id}" is already used. Progress is saved by id, so each one must be unique.`);
    } else {
      ids.add(puzzle.id);
    }
    if (!CATEGORIES.has(puzzle.category)) {
      const shown = typeof puzzle.category === "string" ? puzzle.category : "";
      errors.push(`${label}: "category" is "${shown}", but it must be person, place, event or thing.`);
    }
    if (!Array.isArray(puzzle.words) || puzzle.words.length !== 3 || puzzle.words.some((word) => typeof word !== "string" || !word.trim())) {
      errors.push(`${label}: "words" must be a list of three clue words.`);
    }
    if (typeof puzzle.answer !== "string" || !puzzle.answer.trim()) {
      errors.push(`${label}: "answer" must be text.`);
    }
    if (puzzle.picture != null && typeof puzzle.picture !== "string") {
      errors.push(`${label}: "picture" must be a one-line breakdown, or "" if you have not written one yet.`);
    }
    if (puzzle.accept != null && (!Array.isArray(puzzle.accept) || puzzle.accept.some((item) => typeof item !== "string"))) {
      errors.push(`${label}: "accept" must be a list of other accepted spellings (use [] if there are none).`);
    }
    if (!Array.isArray(puzzle.hints) || puzzle.hints.length > 2 || puzzle.hints.some((hint) => typeof hint !== "string" || !hint.trim() || PLACEHOLDER.test(hint))) {
      errors.push(`${label}: "hints" must be 0, 1 or 2 real hints. A hint made only of # is not kept.`);
    }
    if (typeof puzzle.answer === "string" && puzzle.answer.trim() && Array.isArray(puzzle.words)) {
      const letter = puzzle.answer.trim()[0].toLowerCase();
      const mismatch = puzzle.words.some((word) => {
        const clue = String(word).trim().replace(/^[,.\s]+/, "");
        return !clue || clue[0].toLowerCase() !== letter;
      });
      if (mismatch) {
        errors.push(`${label}: each clue word should start with "${letter}", the same letter as the answer.`);
      }
    }
  });
  return errors;
}
