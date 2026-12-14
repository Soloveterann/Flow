import {clampGlassLevel, resolveThemeAndMode} from '../data/themes';
import type {AppState, MilestoneId} from '../types';
import {clampDailyGoal, DEFAULT_DAILY_GOAL} from './activity';
import {getDefaultRecognitionStats, normalizeRecognitionStats} from './flashcard';
import {normalizeSrsMap} from './srs';

export const STORAGE_KEYS = {
  STATE: 'f2lTrainerState',
  PREV: 'f2lTrainerPrev',
  SEED_ID: 'f2lTrainerSeedId',
} as const;

declare global {
  interface Window {
    __F2L_SEED_STATE__?: {
      seedId?: string;
      state?: Partial<AppState>;
    } | null;
  }
}

export function getDefaultColorMode(): 'dark' | 'light' {
  return 'dark';
}

export function getDefaultState(): AppState {
  return {
    page: 'home',
    caseNo: 1,
    slot: 'Front Right',
    learnDetail: false,
    learnTab: 'library',
    progressTab: 'mastery',
    learnGroup: 'All groups',
    learnSearch: '',
    learnSort: 'number',
    learnStatus: {},
    preferred: {},
    custom: {},
    practice: {
      caseNo: 1,
      slotIndex: 0,
      streaks: {},
      mastered: {},
      order: 'fixed',
      timer: false,
      splitTimer: false,
      paceEnabled: false,
      paceBpm: 90,
      randomAuf: false,
      strictBlind: false,
      solutionLock: false,
      startedAt: null,
      attemptStarted: null,
      assisted: false,
      pausedAt: null,
      active: false,
      paused: false,
      session: null,
      lastSummary: null,
      pick: [],
    },
    history: [],
    srs: {},
    recognitionStats: getDefaultRecognitionStats(),
    dailyGoal: DEFAULT_DAILY_GOAL,
    onboardingCompleted: false,
    milestonesSeen: [],
    soundFeedback: true,
    hapticFeedback: true,
    attempts: 0,
    correct: 0,
    incorrect: 0,
    reveals: 0,
    elapsed: [],
    completedAt: null,
    theme: 'studio',
    colorMode: getDefaultColorMode(),
    glassLevel: 65,
    crossColor: 'white',
    maskingMode: 'dim-ll',
  };
}

const VALID_MILESTONES: MilestoneId[] = [
  'first_mastered',
  'streak_7',
  'all_41_learned',
  'all_164_mastered',
];

export function normalizeState(raw: unknown): AppState {
  const defaults = getDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  const input = raw as Partial<AppState> & Record<string, unknown>;
  const resolved = resolveThemeAndMode(input.theme, input.colorMode, defaults.colorMode);
  const isLegacyGuide = input.page === 'guide';
  const rawPractice = (input.practice && typeof input.practice === 'object' ? input.practice : {}) as Partial<
    AppState['practice']
  >;
  const rawBpm = rawPractice.paceBpm;
  const paceBpm =
    typeof rawBpm === 'number' && Number.isFinite(rawBpm) ? Math.max(1, Math.min(999, Math.round(rawBpm))) : 90;

  const onboardingCompleted =
    typeof input.onboardingCompleted === 'boolean' ? input.onboardingCompleted : true;

  const milestonesSeen = Array.isArray(input.milestonesSeen)
    ? input.milestonesSeen.filter((m): m is MilestoneId => VALID_MILESTONES.includes(m as MilestoneId))
    : [];

  return {
    ...defaults,
    ...(input as Partial<AppState>),
    page: isLegacyGuide ? 'learn' : (input.page as AppState['page']) || defaults.page,
    learnDetail: isLegacyGuide ? false : input.learnDetail ?? false,
    learnTab: isLegacyGuide ? 'guide' : (input.learnTab as AppState['learnTab']) || 'library',
    progressTab: (input.progressTab as AppState['progressTab']) || 'mastery',
    learnGroup: (input.learnGroup as string) || 'All groups',
    learnSearch: (input.learnSearch as string) || '',
    learnSort: (input.learnSort as AppState['learnSort']) || 'number',
    learnStatus: input.learnStatus || {},
    preferred: input.preferred || {},
    custom: input.custom || {},
    practice: {
      ...defaults.practice,
      ...rawPractice,
      assisted: !!rawPractice.assisted,
      splitTimer: false,
      paceEnabled: !!rawPractice.paceEnabled,
      paceBpm,
      randomAuf: !!rawPractice.randomAuf,
      strictBlind: !!rawPractice.strictBlind,
      solutionLock: !!rawPractice.solutionLock,
      streaks: rawPractice.streaks || {},
      mastered: rawPractice.mastered || {},
      pick: Array.isArray(rawPractice.pick) ? rawPractice.pick : [],
    },
    history: Array.isArray(input.history) ? input.history : [],
    srs: normalizeSrsMap(input.srs),
    recognitionStats: normalizeRecognitionStats(input.recognitionStats),
    dailyGoal: clampDailyGoal(input.dailyGoal),
    onboardingCompleted,
    milestonesSeen,
    soundFeedback: typeof input.soundFeedback === 'boolean' ? input.soundFeedback : true,
    hapticFeedback: typeof input.hapticFeedback === 'boolean' ? input.hapticFeedback : true,
    elapsed: Array.isArray(input.elapsed) ? input.elapsed : [],
    theme: resolved.theme,
    colorMode: resolved.colorMode,
    glassLevel: typeof input.glassLevel === 'number' ? clampGlassLevel(input.glassLevel) : 65,
    crossColor: (input.crossColor as AppState['crossColor']) || 'white',
    maskingMode: (input.maskingMode as AppState['maskingMode']) || 'dim-ll',
  };
}

export function loadInitialState(): AppState {
  let savedRaw: string | null = null;
  try {
    savedRaw = localStorage.getItem(STORAGE_KEYS.STATE);
    localStorage.getItem(STORAGE_KEYS.SEED_ID);
  } catch {
    savedRaw = null;
  }

  const seed = typeof window !== 'undefined' ? window.__F2L_SEED_STATE__ : null;
  if (seed && seed.state && seed.seedId && !savedRaw) {
    const normalized = normalizeState(seed.state);
    const hydrated: AppState = {
      ...normalized,
      page: 'home',
      learnDetail: false,
      onboardingCompleted:
        typeof seed.state.onboardingCompleted === 'boolean' ? seed.state.onboardingCompleted : true,
      practice: {
        ...normalized.practice,
        assisted: false,
        attemptStarted: null,
      },
    };
    try {
      localStorage.setItem(STORAGE_KEYS.SEED_ID, seed.seedId);
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(hydrated));
    } catch {
      // ignore storage quota errors
    }
    return hydrated;
  }

  try {
    return savedRaw ? normalizeState(JSON.parse(savedRaw)) : getDefaultState();
  } catch {
    return getDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
