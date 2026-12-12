import { emptyProgress, normalizeProgress } from "./progress.js";

export const PROGRESS_KEY = "3words.progress";
export const SETTINGS_KEY = "3words.settings";

export function defaultSettings() {
  return { theme: "system", groupMode: null };
}

export function normalizeSettings(raw) {
  const settings = defaultSettings();
  if (!raw || typeof raw !== "object") return settings;
  if (raw.theme === "system" || raw.theme === "light" || raw.theme === "dark") settings.theme = raw.theme;
  if (raw.groupMode === true || raw.groupMode === false) settings.groupMode = raw.groupMode;
  return settings;
}

function readJson(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadProgress(storage) {
  return normalizeProgress(readJson(storage, PROGRESS_KEY));
}

export function saveProgress(storage, progress) {
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(storage) {
  return normalizeSettings(readJson(storage, SETTINGS_KEY));
}

export function saveSettings(storage, settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(storage) {
  try {
    storage.removeItem(PROGRESS_KEY);
  } catch {
    /* private mode */
  }
  return emptyProgress();
}
