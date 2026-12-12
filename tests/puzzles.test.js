import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { judgeAnswer } from "../src/match.js";
import { validatePuzzles } from "../src/validate.js";

const file = JSON.parse(readFileSync(new URL("../public/data/puzzles.json", import.meta.url), "utf8"));
const puzzles = file.puzzles;

describe("puzzles.json", () => {
  it("is the cleaned set of 63 puzzles", () => {
    expect(validatePuzzles(file)).toEqual([]);
    expect(puzzles).toHaveLength(63);
    const counts = puzzles.reduce((tally, puzzle) => {
      tally[puzzle.category] = (tally[puzzle.category] || 0) + 1;
      return tally;
    }, {});
    expect(counts).toEqual({ person: 44, place: 10, thing: 6, event: 3 });
  });

  it("has unique ids and accepts its own answers exactly", () => {
    const ids = puzzles.map((puzzle) => puzzle.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const puzzle of puzzles) {
      expect(judgeAnswer(puzzle.answer, puzzle)).toMatchObject({ ok: true, exact: true });
      expect(puzzle.words).toHaveLength(3);
      expect(puzzle.hints.length).toBeLessThanOrEqual(2);
      expect(Array.isArray(puzzle.accept)).toBe(true);
    }
  });

  it("keeps the decided puzzle fixes", () => {
    const byId = Object.fromEntries(puzzles.map((puzzle) => [puzzle.id, puzzle]));
    expect(byId.ararat.category).toBe("place");
    expect(byId.watchtower.hints).toEqual([]);
    expect(byId["aaron-alternate"].hints).toEqual([]);
    expect(byId.wilderness.hints).toHaveLength(1);
    expect(byId.pentecost.hints.join(" ")).toContain("33");
    expect(byId.passover.words.join(" ")).toContain("Pharaoh");
    expect(byId.passover.words.join(" ")).not.toContain("Pharoah");
    expect(puzzles.some((puzzle) => puzzle.hints.some((hint) => /^[#.\s]*$/.test(hint)))).toBe(false);
  });

  it("keeps an optional picture line that the game does not require", () => {
    const line = "A promised, perfect park... Paradise";
    expect(puzzles.filter((puzzle) => puzzle.picture === "").length).toBe(62);
    expect(puzzles.find((puzzle) => puzzle.id === "paradise").picture).toBe(line);
    for (const puzzle of puzzles) {
      expect(Object.keys(puzzle)).toEqual(["id", "category", "words", "answer", "picture", "accept", "hints"]);
      expect(typeof puzzle.picture).toBe("string");
    }
    const without = { ...puzzles[0] };
    delete without.picture;
    expect(validatePuzzles({ puzzles: [without] })).toEqual([]);
    expect(validatePuzzles({ puzzles: [{ ...puzzles[0], picture: "" }] })).toEqual([]);
    expect(validatePuzzles({ puzzles: [{ ...puzzles[0], picture: 1 }] }).some((error) => error.includes("picture"))).toBe(true);
  });
});

describe("validatePuzzles", () => {
  const good = puzzles[0];

  it("names the puzzle when a field is wrong", () => {
    const errors = validatePuzzles({
      puzzles: [
        { ...good },
        { ...good, id: "second", category: "animal", words: ["only"], hints: ["#."] },
      ],
    });
    expect(errors.some((error) => error.includes("animal"))).toBe(true);
    expect(errors.some((error) => error.includes("three clue words"))).toBe(true);
    expect(errors.some((error) => error.includes("hints"))).toBe(true);
  });

  it("rejects a duplicate id and an empty file", () => {
    expect(validatePuzzles({ puzzles: [] })[0]).toMatch(/no puzzles/i);
    const errors = validatePuzzles({ puzzles: [good, { ...good }] });
    expect(errors.some((error) => error.includes("already used"))).toBe(true);
  });

  it("rejects a file that is not the expected object", () => {
    expect(validatePuzzles(null).length).toBeGreaterThan(0);
    expect(validatePuzzles({ title: "3WORDS" })[0]).toMatch(/puzzles/);
  });
});
