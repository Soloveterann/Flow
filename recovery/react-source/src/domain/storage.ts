import type { RecoveredPreferences } from "./types";

const STORAGE_KEY = "f2l-flow-recovered-state";

export function loadPreferences(): RecoveredPreferences | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecoveredPreferences) : null;
  } catch {
    return null;
  }
}

export function savePreferences(value: RecoveredPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private browsing or storage limits must not prevent practice.
  }
}