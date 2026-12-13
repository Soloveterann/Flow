import type { F2L_CASES } from "../data/cases";
import type { ThemeId } from "../data/themes";

export type F2LCase = (typeof F2L_CASES)[number];
export type SlotName = keyof F2LCase["slots"];
export type CaseSlot = F2LCase["slots"][SlotName];
export type AppSection = "library" | "practice" | "progress" | "settings";
export type PracticeResult = {
  caseNumber: number;
  slot: SlotName;
  correct: boolean;
  elapsedMs: number;
  timestamp: number;
};

export type RecoveredPreferences = {
  section: AppSection;
  selectedSlot: SlotName;
  search: string;
  selectedGroup: string;
  darkMode: boolean;
  theme: ThemeId;
  completed: number[];
  attempts: PracticeResult[];
};