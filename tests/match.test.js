import { describe, expect, it } from "vitest";
import { cleanAnswer, damerauLevenshtein, displayAnswer, judgeAnswer, maxEdits } from "../src/match.js";

const puzzle = (answer, accept = []) => ({ answer, accept });

describe("cleaning", () => {
  it("ignores capitals, spaces, punctuation, accents and a leading the", () => {
    expect(cleanAnswer("  The   Naáman! ")).toBe("naaman");
    expect(cleanAnswer("Naa man")).toBe("naaman");
    expect(cleanAnswer("the wilderness")).toBe("wilderness");
    expect(cleanAnswer("thessalonians")).toBe("thessalonians");
  });
});

describe("edit budget", () => {
  it("follows the length bands", () => {
    expect(maxEdits(1)).toBe(0);
    expect(maxEdits(4)).toBe(0);
    expect(maxEdits(5)).toBe(1);
    expect(maxEdits(7)).toBe(1);
    expect(maxEdits(8)).toBe(2);
    expect(maxEdits(12)).toBe(2);
    expect(maxEdits(13)).toBe(3);
  });

  it("counts a neighboring swap as one edit", () => {
    expect(damerauLevenshtein("namaan", "naaman")).toBe(1);
    expect(damerauLevenshtein("laodecia", "laodicea")).toBeLessThanOrEqual(2);
  });
});

describe("the plan's examples", () => {
  it("accepts naman for Naaman", () => {
    const result = judgeAnswer("naman", puzzle("Naaman"));
    expect(result.ok).toBe(true);
    expect(result.exact).toBe(false);
  });

  it("accepts phineas for Phinehas", () => {
    expect(judgeAnswer("phineas", puzzle("Phinehas")).ok).toBe(true);
  });

  it("accepts laodecia for Laodicea", () => {
    expect(judgeAnswer("laodecia", puzzle("Laodicea")).ok).toBe(true);
  });

  it("accepts pasover for Passover", () => {
    expect(judgeAnswer("pasover", puzzle("Passover")).ok).toBe(true);
  });

  it("rejects noa for Noah because short answers are exact", () => {
    expect(judgeAnswer("noa", puzzle("Noah")).ok).toBe(false);
  });

  it("rejects saul for Paul because the first letter differs", () => {
    expect(judgeAnswer("saul", puzzle("Paul")).ok).toBe(false);
  });
});

describe("other slips", () => {
  it("treats an exact cleaned answer as exact", () => {
    const result = judgeAnswer("The Naaman!", puzzle("naaman"));
    expect(result).toMatchObject({ ok: true, exact: true });
  });

  it("rejects an empty answer", () => {
    expect(judgeAnswer("   ", puzzle("aaron")).ok).toBe(false);
  });

  it("allows one edit on a 5 to 7 letter answer and not two", () => {
    expect(judgeAnswer("aron", puzzle("aaron")).ok).toBe(true);
    expect(judgeAnswer("axxon", puzzle("aaron")).ok).toBe(false);
  });

  it("rejects a neighboring swap on a 4 letter answer", () => {
    expect(judgeAnswer("noha", puzzle("noah")).ok).toBe(false);
  });

  it("uses the accept list, including a small slip against that spelling", () => {
    const item = puzzle("cephas", ["peter"]);
    expect(judgeAnswer("peter", item)).toMatchObject({ ok: true, exact: false });
    expect(judgeAnswer("petre", item).ok).toBe(true);
    expect(judgeAnswer("cephas", item).exact).toBe(true);
  });

  it("does not let an accept entry bypass the first letter of that entry", () => {
    expect(judgeAnswer("xaul", puzzle("paul", ["saul"])).ok).toBe(false);
  });
});

describe("display", () => {
  it("capitalizes lowercase answers and keeps names that already have capitals", () => {
    expect(displayAnswer("aaron")).toBe("Aaron");
    expect(displayAnswer("Laodicea")).toBe("Laodicea");
    expect(displayAnswer("Azariah")).toBe("Azariah");
  });
});
