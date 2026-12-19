import "bootstrap/dist/css/bootstrap.min.css";
import "@fontsource/inter/latin-200.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./style.css";

import { displayAnswer, judgeAnswer } from "./match.js";
import {
  counts,
  emptyProgress,
  knownProgress,
  leaveReplayItem,
  recordHint,
  recordOutcome,
  startReplay,
} from "./progress.js";
import { clearProgress, loadProgress, loadSettings, saveProgress, saveSettings } from "./storage.js";
import { validatePuzzles } from "./validate.js";
import { shouldStartInGroupMode } from "./group.js";
import { resolveTheme } from "./theme.js";
import { shuffle } from "./shuffle.js";
import { CATEGORIES, CATEGORY_NAME, GUESS, categoryIcon } from "./icons.js";
import { renderWordPicture } from "./picture.js";

const main = document.querySelector("#main");
const live = document.querySelector("#live");
const confirmDialog = document.querySelector("#confirm-dialog");
const answerDialog = document.querySelector("#answer-dialog");
const resetDialog = document.querySelector("#reset-dialog");
const themeMeta = document.querySelector('meta[name="theme-color"]');

const state = {
  puzzles: [],
  progress: emptyProgress(),
  settings: { theme: "system", groupMode: null },
  queue: [],
  cursor: 0,
  feedback: null,
  draft: "",
  openHints: new Set(),
  sessionHints: 0,
  sessionOpened: new Set(),
  error: "",
  errors: [],
  persistError: false,
  renderedKey: "",
  revealArmed: false,
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function currentPuzzle() {
  return state.queue[state.cursor] || null;
}

function route() {
  const hash = (location.hash || "#/").replace(/^#/, "");
  const path = hash.split("?")[0];
  if (path === "/play" || path === "play") return "play";
  if (path === "/settings" || path === "settings") return "settings";
  return "instructions";
}

function screen() {
  if (state.error) return "error";
  const view = route();
  if (view !== "play") return view;
  if (!state.puzzles.length) return "error";
  if (state.cursor >= state.queue.length) return "done";
  return "play";
}

function positionLabel() {
  const total = state.puzzles.length;
  if (!total) return "";
  if (state.progress.replaying) {
    const left = state.progress.replayRemaining.length;
    return `${Math.min(total - left + 1, total)} of ${total}`;
  }
  let done = Object.keys(state.progress.outcomes).length;
  const current = currentPuzzle();
  if (current && state.progress.outcomes[current.id]) done -= 1;
  return `${Math.min(done + 1, total)} of ${total}`;
}

function persist() {
  state.persistError = !saveProgress(localStorage, state.progress);
}

function buildQueue() {
  let pool;
  if (state.progress.replaying) {
    const remain = new Set(state.progress.replayRemaining);
    pool = state.puzzles.filter((puzzle) => remain.has(puzzle.id));
  } else {
    pool = state.puzzles.filter((puzzle) => !state.progress.outcomes[puzzle.id]);
  }
  state.queue = shuffle(pool);
  state.cursor = 0;
  state.feedback = null;
  state.draft = "";
  state.openHints.clear();
}

function applyChrome() {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = resolveTheme(state.settings.theme, systemDark);
  document.documentElement.dataset.theme = theme;
  themeMeta?.setAttribute("content", theme === "dark" ? "#7E4A8C" : "#965BA5");

  const group = state.settings.groupMode === null ? detectGroup() : state.settings.groupMode;
  document.body.classList.toggle("group-mode", group);
}

function detectGroup() {
  return shouldStartInGroupMode({
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    shortSide: Math.min(window.screen.width, window.screen.height),
  });
}

function groupOn() {
  return document.body.classList.contains("group-mode");
}

function say(message) {
  if (live) live.textContent = message;
}

function render(options = {}) {
  applyChrome();
  const view = screen();
  const puzzle = currentPuzzle();
  const key = view === "play" && puzzle ? `play:${puzzle.id}` : view;
  const html = {
    instructions: renderInstructions,
    play: renderPlay,
    done: renderDone,
    settings: renderSettings,
    error: renderError,
  }[view]();
  main.innerHTML = html;
  main.classList.toggle("play-view", view === "play");
  markNav(view === "done" ? "play" : view);
  if (state.renderedKey && state.renderedKey !== key && !options.keepScroll) {
    window.scrollTo(0, 0);
  }
  state.renderedKey = key;
  if (options.scrollTo) {
    document.querySelector(options.scrollTo)?.scrollIntoView({ block: "start" });
  }
  if (options.focus) {
    const el = document.querySelector(options.focus);
    if (el) {
      el.focus({ preventScroll: Boolean(options.scrollTo) });
      if (options.select && el.select) el.select();
    }
  }
}

function markNav(view) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const on = link.dataset.nav === view;
    link.classList.toggle("active", on);
    if (on) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function categoryBar(activeCategory) {
  const items = CATEGORIES.map((category) => {
    const on = category === activeCategory;
    return `<li class="${on ? "active" : ""}">${categoryIcon(category, on)}<span>${CATEGORY_NAME[category]}</span></li>`;
  }).join("");
  const score = counts(state.progress);
  return `<ul class="type-list" aria-label="Category and score">
    ${items}
    <li class="stat-group">
      <span data-testid="position">${esc(positionLabel())}</span>
      <span class="dot" aria-hidden="true">·</span>
      <span data-testid="correct-count">Correct ${score.correct}</span>
      <span class="dot" aria-hidden="true">·</span>
      <span data-testid="skipped-count">Skipped ${score.skipped}</span>
    </li>
  </ul>`;
}

function renderInstructions() {
  const total = state.puzzles.length;
  const icons = CATEGORIES.map((category) => `<li class="active">${categoryIcon(category, true)}<span>${CATEGORY_NAME[category]}</span></li>`).join("");
  return `<h1>Instructions:</h1>
    <p>Guess the Bible character, place, event or thing described by three words. <strong>The first letter of your answer begins with the same first letters as your clues</strong>. The order of the words is often important. Try to use the hints only when you are stuck. Press SKIP at any time to try another one. This is best played with a group of friends. Scroll down for more game play details.</p>
    <p class="footnote">${total} questions</p>
    <div class="start-row"><a class="btn btn-purple" href="#/play">START THE GAME</a></div>
    <details class="rules" open>
      <summary>Game Play Details</summary>
      <div class="rules-body">
        <p>The subject is shown at the top of the screen with the following icons.</p>
        <ul class="type-list">${icons}</ul>
        <p>Sample question:</p>
        <h2 class="guess-heading">Guess Where:</h2>
        <p class="sample-clue">promised perfect park</p>
        <p>Break it down and give each word some thought: This place is a '<strong>p</strong>romise' likely by God because it is '<strong>p</strong>erfect'. To complete the word picture it's a <strong>p</strong>ark which we are all familiar with. So this place is... <strong>P</strong>aradise.</p>
        <h2>Hints:</h2>
        <p>The first hint is always the most basic but can sometimes give it away. Use the hints only when you're stumped and don't have any ideas. Hint #2 will help narrow your focus to a specific place or time, or even an area of your Bible.</p>
        <h2>Answer:</h2>
        <p>Type in your answer and hit CHECK YOUR ANSWER. This is where accurate spelling comes in handy. Use your Bible or ask a friend or friends. If you can't get it right, check the Bible verse or verses given in the 2nd hint to track down the answer, if it's available.</p>
        <p>There are no points given, just the joy of learning a new means to remember your favourite, and some not so easy to recall, examples from the Bible. Take the time to come up with your own with friends/family!</p>
        <p>Simple enough? Go ahead and test your knowledge and above all have FUN!</p>
        <div class="start-row"><a class="btn btn-purple" href="#/play">START THE GAME</a></div>
      </div>
    </details>`;
}

function renderPlay() {
  const puzzle = currentPuzzle();
  if (!puzzle) return renderDone();
  if (state.feedback?.ok) {
    return `${categoryBar(puzzle.category)}
      ${renderWordPicture(puzzle)}`;
  }
  const hints = (puzzle.hints || []).map((hint, index) => {
    const open = state.openHints.has(`${puzzle.id}:${index}`);
    return `<div class="hint-card">
      <button type="button" class="hint-toggle" data-action="hint" data-hint="${index}" aria-expanded="${open ? "true" : "false"}" id="hint-btn-${index}">View Hint #${index + 1}</button>
      ${open ? `<div class="hint-body">${esc(hint)}</div>` : ""}
    </div>`;
  }).join("");
  const feedback = state.feedback;
  const correct = feedback?.ok === true;
  const feedbackHtml = feedback
    ? `<p class="feedback ${correct ? "correct" : "again"}" data-testid="feedback">${correct ? "Correct!" : "Try again."}</p>`
    : `<p class="feedback" data-testid="feedback"></p>`;
  const proper = correct && feedback.exact === false
    ? `<p class="proper">The answer is ${esc(displayAnswer(feedback.answer))}.</p>`
    : "";
  const actions = correct
    ? `<button type="button" class="btn btn-purple" data-action="next" id="next-btn">NEXT</button>`
    : `<button type="submit" class="btn btn-purple" data-testid="check">Check Your Answer</button>
       <button type="button" class="btn btn-skip" data-action="skip" data-testid="skip">SKIP</button>
       <button type="button" class="btn btn-reveal" data-action="reveal" data-testid="reveal">REVEAL ANSWER</button>`;
  return `${categoryBar(puzzle.category)}
    <h1 class="guess-heading" data-testid="guess">${esc(GUESS[puzzle.category] || "Guess:")}</h1>
    <p class="clue" data-testid="clue">${esc(puzzle.words.join(" "))}</p>
    ${hints ? `<div class="hints">${hints}</div>` : ""}
    <form class="answer-form" id="answer-form">
      <div class="answer-head">
        <label class="answer-label" for="answer-input">Your answer:</label>
        ${feedbackHtml}
      </div>
      <input id="answer-input" class="form-control" name="answer" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="type your answer" value="${esc(state.draft)}" ${correct ? "readonly" : ""} />
      ${proper}
      <div class="actions">${actions}</div>
    </form>`;
}

function renderDone() {
  const score = counts(state.progress);
  const total = state.puzzles.length;
  return `<h1>All done</h1>
    <p>You've been through all ${total} puzzles.</p>
    <ul class="stats">
      <li><span>Correct</span><strong data-testid="done-correct">${score.correct}</strong></li>
      <li><span>Skipped</span><strong data-testid="done-skipped">${score.skipped}</strong></li>
      <li><span>Revealed</span><strong data-testid="done-revealed">${score.revealed}</strong></li>
      <li><span>Hints used</span><strong data-testid="done-hints">${state.sessionHints} this sitting, ${score.hints} in total</strong></li>
    </ul>
    <p>Progress stays on this device until you <a href="#/settings">reset it</a>.</p>
    <button type="button" class="btn btn-purple" data-action="play-again" data-testid="play-again">Play again</button>`;
}

function renderSettings() {
  const score = counts(state.progress);
  const theme = state.settings.theme;
  const group = groupOn();
  const radio = (value, label) => `<label class="choice"><input type="radio" name="theme" value="${value}" ${theme === value ? "checked" : ""} /> ${label}</label>`;
  return `<h1>Settings</h1>
    ${state.persistError ? `<p class="help">This browser isn't storing progress. Counts will last only until you leave the page.</p>` : ""}
    <section class="setting-block">
      <h2>Dark mode</h2>
      ${radio("system", "System")}
      ${radio("light", "Light")}
      ${radio("dark", "Dark")}
      <p class="help">System follows this device's light or dark setting.</p>
    </section>
    <section class="setting-block">
      <h2>Group Mode</h2>
      <label class="choice"><input type="checkbox" id="group-mode" data-testid="group-toggle" ${group ? "checked" : ""} /> On</label>
      <p class="help">Big type for a room, a road trip or an evening around the fire. Tablets start here. Phones and desktops start in the normal view. Typing is optional.</p>
    </section>
    <section class="setting-block">
      <h2>This device</h2>
      <ul class="stats">
        <li><span>Correct</span><strong>${score.correct}</strong></li>
        <li><span>Skipped</span><strong>${score.skipped}</strong></li>
        <li><span>Revealed</span><strong>${score.revealed}</strong></li>
        <li><span>Hints used</span><strong>${state.sessionHints} this sitting, ${score.hints} in total</strong></li>
      </ul>
      <button type="button" class="btn btn-quiet" data-action="reset" data-testid="reset">Reset progress</button>
    </section>
    <p class="settings-credit">made by futuristicvlad</p>`;
}

function renderError() {
  const items = (state.errors.length ? state.errors : [state.error]).map((item) => `<li>${esc(item)}</li>`).join("");
  return `<h1>The puzzle file needs a fix</h1>
    <ul class="error-list">${items}</ul>
    <p class="help">Edit <code>puzzles.json</code>, keep the quotes, commas and brackets, then refresh. You don't need to restart anything.</p>`;
}

function advance() {
  const puzzle = currentPuzzle();
  if (puzzle && state.progress.replaying) {
    state.progress = leaveReplayItem(state.progress, puzzle.id);
    persist();
  }
  state.cursor += 1;
  state.feedback = null;
  state.draft = "";
  state.openHints.clear();
  if (route() !== "play") location.hash = "#/play";
  render();
}

function onCheck(value) {
  const puzzle = currentPuzzle();
  if (!puzzle || state.feedback?.ok) return;
  state.draft = value;
  const result = judgeAnswer(value, puzzle);
  if (result.ok) {
    const recorded = recordOutcome(state.progress, puzzle.id, "correct");
    state.progress = recorded.progress;
    persist();
    state.feedback = result;
    const spoken = result.exact ? "Correct!" : `Correct! The answer is ${displayAnswer(result.answer)}.`;
    say(spoken);
    render({ focus: "#next-btn", scrollTo: ".type-list" });
    return;
  }
  state.feedback = result;
  say("Try again.");
  render({ keepScroll: true, focus: "#answer-input", select: true });
}

function onSkip() {
  const puzzle = currentPuzzle();
  if (!puzzle || state.feedback?.ok) return;
  const recorded = recordOutcome(state.progress, puzzle.id, "skipped");
  state.progress = recorded.progress;
  persist();
  say("Skipped.");
  advance();
}

function onRevealAsk() {
  if (!currentPuzzle() || state.feedback?.ok) return;
  confirmDialog.showModal();
  document.querySelector("#confirm-no")?.focus();
}

function onRevealYes() {
  const puzzle = currentPuzzle();
  confirmDialog.close();
  if (!puzzle) return;
  const recorded = recordOutcome(state.progress, puzzle.id, "revealed");
  state.progress = recorded.progress;
  persist();
  document.querySelector("#revealed-answer").textContent = displayAnswer(puzzle.answer);
  state.revealArmed = true;
  answerDialog.showModal();
  document.querySelector("#answer-close")?.focus();
}

function onPlayAgain() {
  state.progress = startReplay(state.progress, state.puzzles.map((puzzle) => puzzle.id));
  persist();
  buildQueue();
  if (route() !== "play") location.hash = "#/play";
  state.renderedKey = "";
  window.scrollTo(0, 0);
  render();
}

function onReset() {
  state.progress = clearProgress(localStorage);
  state.sessionHints = 0;
  state.sessionOpened.clear();
  state.persistError = false;
  buildQueue();
  say("Progress reset.");
  render();
}

function onHint(index) {
  const puzzle = currentPuzzle();
  if (!puzzle) return;
  const key = `${puzzle.id}:${index}`;
  if (state.openHints.has(key)) {
    state.openHints.delete(key);
    render({ keepScroll: true, focus: `#hint-btn-${index}` });
    return;
  }
  state.openHints.add(key);
  const recorded = recordHint(state.progress, puzzle.id, index);
  state.progress = recorded.progress;
  if (recorded.added) persist();
  if (!state.sessionOpened.has(key)) {
    state.sessionOpened.add(key);
    state.sessionHints += 1;
  }
  render({ keepScroll: true, focus: `#hint-btn-${index}` });
}

function wire() {
  window.addEventListener("hashchange", () => render());
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (state.settings.theme === "system") render({ keepScroll: true });
  });

  document.addEventListener("input", (event) => {
    if (event.target?.id === "answer-input") state.draft = event.target.value;
  });

  document.addEventListener("submit", (event) => {
    if (event.target?.id !== "answer-form") return;
    event.preventDefault();
    const input = document.querySelector("#answer-input");
    onCheck(input ? input.value : state.draft);
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "hint") onHint(Number(button.dataset.hint));
    if (action === "skip") onSkip();
    if (action === "reveal") onRevealAsk();
    if (action === "next") advance();
    if (action === "play-again") onPlayAgain();
    if (action === "reset") {
      resetDialog.showModal();
      document.querySelector("#reset-no")?.focus();
    }
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target?.name === "theme") {
      state.settings = { ...state.settings, theme: target.value };
      state.persistError = !saveSettings(localStorage, state.settings) || state.persistError;
      render({ keepScroll: true });
    }
    if (target?.id === "group-mode") {
      state.settings = { ...state.settings, groupMode: target.checked };
      saveSettings(localStorage, state.settings);
      render({ keepScroll: true });
    }
  });

  document.querySelector("#confirm-no").addEventListener("click", () => confirmDialog.close());
  document.querySelector("#confirm-yes").addEventListener("click", onRevealYes);
  document.querySelector("#answer-close").addEventListener("click", () => answerDialog.close());
  document.querySelector("#reset-no").addEventListener("click", () => resetDialog.close());
  document.querySelector("#reset-yes").addEventListener("click", () => {
    resetDialog.close();
    onReset();
  });

  confirmDialog.addEventListener("click", (event) => {
    if (event.target === confirmDialog) confirmDialog.close();
  });
  answerDialog.addEventListener("click", (event) => {
    if (event.target === answerDialog) answerDialog.close();
  });
  answerDialog.addEventListener("close", () => {
    if (!state.revealArmed) return;
    state.revealArmed = false;
    advance();
  });
  resetDialog.addEventListener("click", (event) => {
    if (event.target === resetDialog) resetDialog.close();
  });
}

async function loadPuzzles() {
  let response;
  try {
    response = await fetch("/data/puzzles.json", { cache: "no-cache" });
  } catch {
    state.error = "The puzzle file could not be loaded.";
    state.errors = ["The puzzle file could not be loaded. Check that data/puzzles.json is on the server, then refresh."];
    return;
  }
  if (!response.ok) {
    state.error = "The puzzle file could not be loaded.";
    state.errors = [`The puzzle file could not be loaded (HTTP ${response.status}). Check that data/puzzles.json is on the server, then refresh.`];
    return;
  }
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    state.error = "puzzles.json isn't valid JSON.";
    state.errors = [`puzzles.json isn't valid JSON. ${error.message}`];
    return;
  }
  const errors = validatePuzzles(data);
  if (errors.length) {
    state.error = "The puzzle file has a problem.";
    state.errors = errors;
    return;
  }
  state.puzzles = data.puzzles;
}

async function boot() {
  wire();
  state.settings = loadSettings(localStorage);
  applyChrome();
  await loadPuzzles();
  if (!state.error) {
    state.progress = knownProgress(loadProgress(localStorage), state.puzzles.map((puzzle) => puzzle.id));
    buildQueue();
  }
  render();
}

boot();
