import {useCallback, useEffect, useRef, useState} from 'react';
import {makeSlotKey} from '../data/slots';
import {buildGlassCssVars, clampGlassLevel, getThemeDefinition, isSolidTheme} from '../data/themes';
import {clampDailyGoal} from '../domain/activity';
import {applyRecognitionResult} from '../domain/flashcard';
import {getNewMilestones} from '../domain/milestones';
import {playFeedbackCue} from '../domain/sound';
import {qualityFromAttempt, updateSrsCard} from '../domain/srs';
import {loadInitialState, saveState} from '../domain/storage';
import type {
  AppState,
  ColorMode,
  CrossColor,
  LearnStatus,
  LearnTabId,
  MaskingMode,
  MilestoneDef,
  PageId,
  PracticeSessionMode,
  ProgressTabId,
  SlotName,
  ThemeId,
  TimingBreakdown,
} from '../types';
import {
  reduceRecordPracticeAttempt,
  reduceRevealSolution,
  reduceStartPracticeSession,
  reduceStepPracticeSlot,
} from './practiceReducer';

export function useAppState() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [pendingMilestone, setPendingMilestone] = useState<MilestoneDef | null>(null);
  const soundRef = useRef(state.soundFeedback);
  const hapticRef = useRef(state.hapticFeedback);
  soundRef.current = state.soundFeedback;
  hapticRef.current = state.hapticFeedback;

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!state.onboardingCompleted) return;
    const newlyUnlocked = getNewMilestones(state);
    if (!newlyUnlocked.length) return;
    setPendingMilestone(newlyUnlocked[0]);
    setState(prev => ({
      ...prev,
      milestonesSeen: Array.from(new Set([...(prev.milestonesSeen || []), ...newlyUnlocked.map(m => m.id)])),
    }));
    playFeedbackCue('milestone', {sound: soundRef.current, haptic: hapticRef.current});
  }, [state.onboardingCompleted, state.practice.mastered, state.learnStatus, state.history.length, state.milestonesSeen]);

  useEffect(() => {
    const root = document.documentElement;
    const def = getThemeDefinition(state.theme);
    root.setAttribute('data-theme', def.id);
    root.setAttribute('data-mode', state.colorMode);
    const effectiveGlass = isSolidTheme(def.id) ? 0 : state.glassLevel;
    root.setAttribute('data-glass', effectiveGlass === 0 ? 'off' : 'on');
    if (state.colorMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const vars = buildGlassCssVars(effectiveGlass);
    Object.keys(vars).forEach(key => {
      root.style.setProperty(key, vars[key]);
    });
    try {
      let meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.appendChild(meta);
      }
      const canvasColor = def?.palettes?.[state.colorMode]?.canvas;
      if (canvasColor) meta.setAttribute('content', canvasColor);
    } catch {
      // ignore DOM errors
    }
  }, [state.theme, state.colorMode, state.glassLevel]);

  const navigate = useCallback((page: PageId) => {
    setState(prev =>
      page === 'guide'
        ? {...prev, page: 'learn', learnDetail: false, learnTab: 'guide'}
        : {...prev, page, learnDetail: page !== 'learn' && prev.learnDetail},
    );
  }, []);

  const setLearnTab = useCallback((tab: LearnTabId) => {
    setState(prev => ({...prev, learnTab: tab, learnDetail: false}));
  }, []);

  const setProgressTab = useCallback((tab: ProgressTabId) => {
    setState(prev => ({...prev, progressTab: tab}));
  }, []);

  const openCaseDetail = useCallback((caseNo: number, slot: SlotName = 'Front Right') => {
    setState(prev => ({
      ...prev,
      page: 'learn',
      learnDetail: true,
      caseNo: Math.max(1, Math.min(41, caseNo)),
      slot,
    }));
  }, []);

  const setSlot = useCallback((slot: SlotName) => {
    setState(prev => ({...prev, slot}));
  }, []);

  const setLearnStatus = useCallback((caseNo: number, status: LearnStatus) => {
    setState(prev => ({...prev, learnStatus: {...prev.learnStatus, [caseNo]: status}}));
  }, []);

  const setPreferredAlgorithm = useCallback((caseNo: number, slot: SlotName, alg: string) => {
    const key = makeSlotKey(caseNo, slot);
    setState(prev => ({...prev, preferred: {...prev.preferred, [key]: alg}}));
  }, []);

  const addCustomAlgorithm = useCallback((caseNo: number, slot: SlotName, alg: string) => {
    const key = makeSlotKey(caseNo, slot);
    setState(prev => ({...prev, custom: {...prev.custom, [key]: [...(prev.custom[key] || []), alg]}}));
  }, []);

  const editCustomAlgorithm = useCallback((caseNo: number, slot: SlotName, index: number, nextAlg: string) => {
    const key = makeSlotKey(caseNo, slot);
    setState(prev => {
      const list = [...(prev.custom[key] || [])];
      const oldAlg = list[index];
      if (oldAlg === undefined) return prev;
      list[index] = nextAlg;
      const preferred = {...prev.preferred};
      if (preferred[key] === oldAlg) preferred[key] = nextAlg;
      return {...prev, custom: {...prev.custom, [key]: list}, preferred};
    });
  }, []);

  const deleteCustomAlgorithm = useCallback((caseNo: number, slot: SlotName, index: number) => {
    const key = makeSlotKey(caseNo, slot);
    setState(prev => {
      const list = [...(prev.custom[key] || [])];
      const oldAlg = list[index];
      if (oldAlg === undefined) return prev;
      list.splice(index, 1);
      const preferred = {...prev.preferred};
      if (preferred[key] === oldAlg) delete preferred[key];
      return {...prev, custom: {...prev.custom, [key]: list}, preferred};
    });
  }, []);

  const restoreOriginals = useCallback((caseNo: number, slot: SlotName) => {
    const key = makeSlotKey(caseNo, slot);
    setState(prev => {
      const custom = {...prev.custom};
      const preferred = {...prev.preferred};
      delete custom[key];
      delete preferred[key];
      return {...prev, custom, preferred};
    });
  }, []);

  const togglePracticePick = useCallback((caseNo: number) => {
    setState(prev => {
      const pick = prev.practice.pick || [];
      const nextPick = pick.includes(caseNo)
        ? pick.filter(item => item !== caseNo)
        : [...pick, caseNo].sort((a, b) => a - b);
      return {...prev, practice: {...prev.practice, pick: nextPick}};
    });
  }, []);

  const setPracticePick = useCallback((cases: number[]) => {
    const nextPick = Array.from(new Set(cases.filter(c => Number.isInteger(c) && c >= 1 && c <= 41))).sort(
      (a, b) => a - b,
    );
    setState(prev => ({...prev, practice: {...prev.practice, pick: nextPick}}));
  }, []);

  const startPracticeSession = useCallback(
    (mode: PracticeSessionMode, cases?: number[], allowedSlots?: SlotName[]) => {
      setState(prev => reduceStartPracticeSession(prev, mode, cases, allowedSlots));
    },
    [],
  );

  const dismissSessionSummary = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, lastSummary: null}}));
  }, []);

  const recordPracticeAttempt = useCallback((isCorrect: boolean, durationMs?: number, timing?: TimingBreakdown) => {
    let masteredCue = false;
    let graded = true;
    setState(prev => {
      if (isCorrect && prev.practice.assisted) {
        graded = false;
        return prev;
      }
      const res = reduceRecordPracticeAttempt(prev, isCorrect, durationMs, timing);
      masteredCue = res.newlyMasteredSlot;
      return res.next;
    });
    if (graded) {
      playFeedbackCue(isCorrect ? (masteredCue ? 'mastered' : 'correct') : 'incorrect', {
        sound: soundRef.current,
        haptic: hapticRef.current,
      });
    }
  }, []);

  const revealSolution = useCallback(() => {
    setState(prev => reduceRevealSolution(prev));
  }, []);

  const startNewAttempt = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, assisted: false, attemptStarted: Date.now()}}));
  }, []);

  const visitPracticeSlot = useCallback((slotIndex: number) => {
    setState(prev => ({
      ...prev,
      practice: {...prev.practice, slotIndex, assisted: false, attemptStarted: Date.now()},
    }));
  }, []);

  const stepPracticeSlot = useCallback((dir: -1 | 1) => {
    setState(prev => reduceStepPracticeSlot(prev, dir));
  }, []);

  const pausePractice = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, attemptStarted: null, paused: true}}));
  }, []);

  const resumePractice = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, paused: false, attemptStarted: Date.now()}}));
  }, []);

  const endPracticeSession = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, active: false, paused: false, session: null}}));
  }, []);

  const resetJourney = useCallback(() => {
    setState(prev => ({
      ...prev,
      completedAt: null,
      page: 'practice',
      practice: {
        ...prev.practice,
        caseNo: 1,
        slotIndex: 0,
        streaks: {},
        mastered: {},
        assisted: false,
        attemptStarted: Date.now(),
        active: false,
        session: null,
        paused: false,
      },
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeId) => setState(prev => ({...prev, theme})), []);
  const setColorMode = useCallback((colorMode: ColorMode) => setState(prev => ({...prev, colorMode})), []);
  const toggleColorMode = useCallback(
    () => setState(prev => ({...prev, colorMode: prev.colorMode === 'dark' ? 'light' : 'dark'})),
    [],
  );
  const setGlassLevel = useCallback(
    (glassLevel: number) => setState(prev => ({...prev, glassLevel: clampGlassLevel(glassLevel)})),
    [],
  );
  const setCrossColor = useCallback((crossColor: CrossColor) => setState(prev => ({...prev, crossColor})), []);
  const setMaskingMode = useCallback((maskingMode: MaskingMode) => setState(prev => ({...prev, maskingMode})), []);
  const setDailyGoal = useCallback(
    (dailyGoal: number) => setState(prev => ({...prev, dailyGoal: clampDailyGoal(dailyGoal)})),
    [],
  );
  const completeOnboarding = useCallback(
    () => setState(prev => ({...prev, onboardingCompleted: true})),
    [],
  );
  const reopenOnboarding = useCallback(
    () => setState(prev => ({...prev, onboardingCompleted: false})),
    [],
  );
  const setSoundFeedback = useCallback(
    (soundFeedback: boolean) => setState(prev => ({...prev, soundFeedback})),
    [],
  );
  const setHapticFeedback = useCallback(
    (hapticFeedback: boolean) => setState(prev => ({...prev, hapticFeedback})),
    [],
  );
  const setStrictBlind = useCallback(
    (strictBlind: boolean) =>
      setState(prev => ({
        ...prev,
        practice: {
          ...prev.practice,
          strictBlind,
          solutionLock: strictBlind ? prev.practice.solutionLock : false,
        },
      })),
    [],
  );
  const setSolutionLock = useCallback(
    (solutionLock: boolean) =>
      setState(prev => ({
        ...prev,
        practice: {
          ...prev.practice,
          solutionLock,
          strictBlind: solutionLock ? true : prev.practice.strictBlind,
        },
      })),
    [],
  );
  const recordRecognitionAttempt = useCallback(
    (caseNo: number, slot: SlotName, isCorrect: boolean, reactionMs: number): {isNewPb: boolean; ao5Ms: number | null} => {
      let isNewPb = false;
      let ao5Ms: number | null = null;
      const now = new Date();
      const key = makeSlotKey(caseNo, slot);
      setState(prev => {
        const res = applyRecognitionResult(prev.recognitionStats, {caseNo, correct: isCorrect, reactionMs});
        isNewPb = res.isNewPb;
        ao5Ms = res.ao5Ms;
        const quality = qualityFromAttempt(isCorrect, false, reactionMs);
        return {
          ...prev,
          recognitionStats: res.next,
          srs: {
            ...prev.srs,
            [key]: updateSrsCard(prev.srs[key], quality, now),
          },
        };
      });
      playFeedbackCue(isCorrect ? (isNewPb ? 'mastered' : 'correct') : 'incorrect', {
        sound: soundRef.current,
        haptic: hapticRef.current,
      });
      return {isNewPb, ao5Ms};
    },
    [],
  );
  const importBackupState = useCallback((nextState: AppState) => setState(nextState), []);
  const dismissMilestone = useCallback(() => setPendingMilestone(null), []);

  return {
    state,
    setState,
    pendingMilestone,
    dismissMilestone,
    navigate,
    setLearnTab,
    setProgressTab,
    openCaseDetail,
    setSlot,
    setLearnStatus,
    setPreferredAlgorithm,
    addCustomAlgorithm,
    editCustomAlgorithm,
    deleteCustomAlgorithm,
    restoreOriginals,
    togglePracticePick,
    setPracticePick,
    startPracticeSession,
    dismissSessionSummary,
    recordPracticeAttempt,
    revealSolution,
    startNewAttempt,
    visitPracticeSlot,
    stepPracticeSlot,
    pausePractice,
    resumePractice,
    endPracticeSession,
    resetJourney,
    setTheme,
    setColorMode,
    toggleColorMode,
    setGlassLevel,
    setCrossColor,
    setMaskingMode,
    setDailyGoal,
    completeOnboarding,
    reopenOnboarding,
    setSoundFeedback,
    setHapticFeedback,
    setStrictBlind,
    setSolutionLock,
    recordRecognitionAttempt,
    importBackupState,
  };
}
