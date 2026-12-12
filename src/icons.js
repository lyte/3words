import personActive from "./assets/category/icon-person-active.svg?raw";
import personInactive from "./assets/category/icon-person-inactive.svg?raw";
import placeActive from "./assets/category/icon-place-active.svg?raw";
import placeInactive from "./assets/category/icon-place-inactive.svg?raw";
import eventActive from "./assets/category/icon-event-active.svg?raw";
import eventInactive from "./assets/category/icon-event-inactive.svg?raw";
import thingActive from "./assets/category/icon-thing-active.svg?raw";
import thingInactive from "./assets/category/icon-thing-inactive.svg?raw";

const ICONS = {
  person: { active: personActive, inactive: personInactive },
  place: { active: placeActive, inactive: placeInactive },
  event: { active: eventActive, inactive: eventInactive },
  thing: { active: thingActive, inactive: thingInactive },
};

export const CATEGORIES = ["person", "place", "event", "thing"];

export const CATEGORY_NAME = {
  person: "Person",
  place: "Place",
  event: "Event",
  thing: "Thing",
};

export const GUESS = {
  person: "Guess Who:",
  place: "Guess Where:",
  event: "Guess When:",
  thing: "Guess What:",
};

function svgHtml(raw) {
  const start = raw.indexOf("<svg");
  let svg = start >= 0 ? raw.slice(start) : raw;
  svg = svg.replace(/\sid="[^"]*"/g, "");
  svg = svg.replace(/\s(?:width|height)="[^"]*"/g, "");
  svg = svg.replace(/fill:\s*#[0-9a-fA-F]{3,8}/gi, "fill:currentColor");
  return svg;
}

export function categoryIcon(category, active) {
  const raw = ICONS[category]?.[active ? "active" : "inactive"];
  if (!raw) return "";
  return `<span class="cat-icon${active ? " active" : ""}" aria-hidden="true">${svgHtml(raw)}</span>`;
}
