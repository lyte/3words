import { describe, expect, it } from "vitest";
import { renderWordPicture, splitInitial } from "../src/picture.js";

describe("splitInitial", () => {
  it("highlights the first letter and keeps trailing punctuation", () => {
    expect(splitInitial("promised")).toEqual({ before: "", letter: "p", after: "romised" });
    expect(splitInitial("letter,")).toEqual({ before: "", letter: "l", after: "etter," });
    expect(splitInitial("Pharaoh’s")).toEqual({ before: "", letter: "P", after: "haraoh’s" });
  });

  it("keeps a word that has no letter", () => {
    expect(splitInitial("...")).toEqual({ before: "...", letter: "", after: "" });
  });
});

describe("renderWordPicture", () => {
  const paradise = {
    words: ["promised", "perfect", "park"],
    answer: "paradise",
    picture: "A promised, perfect park... Paradise",
  };

  it("stacks the clue words into the answer and keeps the picture line", () => {
    const html = renderWordPicture(paradise);
    expect(html).toContain('<span class="picture-letter">p</span>romised');
    expect(html).toContain('<span class="picture-letter">p</span>erfect');
    expect(html).toContain('<span class="picture-letter">p</span>ark');
    expect(html).toContain('<span class="picture-letter">P</span>aradise');
    expect(html).toContain("A promised, perfect park... Paradise");
    expect(html).toContain('id="next-btn"');
    expect(html).toContain("Correct!");
  });

  it("omits the breakdown when picture is empty or blank", () => {
    expect(renderWordPicture({ ...paradise, picture: "" })).not.toContain("word-picture-line");
    expect(renderWordPicture({ ...paradise, picture: "   " })).not.toContain("word-picture-line");
    expect(renderWordPicture({ words: paradise.words, answer: paradise.answer })).not.toContain("word-picture-line");
  });

  it("trims the picture line and escapes markup", () => {
    const html = renderWordPicture({
      words: ["<script>"],
      answer: "samson",
      picture: "  a <b>strong</b> line  ",
    });
    expect(html).toContain("a &lt;b&gt;strong&lt;/b&gt; line");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
  });

  it("shows the usual spelling of a capitalized answer", () => {
    const html = renderWordPicture({
      words: ["letter,", "lackadaisical", "lukewarmness"],
      answer: "Laodicea",
      picture: "written letter to congregation; Christ's lukewarm congregation.",
    });
    expect(html).toContain('<span class="picture-letter">L</span>aodicea');
    expect(html).toContain('<span class="picture-letter">l</span>etter,');
    expect(html).toContain("Christ&#39;s lukewarm congregation.");
  });
});
