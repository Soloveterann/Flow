import {useCallback, useEffect, useState} from 'react';
import {makeSlotKey, SLOTS} from '../data/slots';
import {buildGlassCssVars, clampGlassLevel, getThemeDefinition, isSolidTheme} from '../data/themes';
import {loadInitialState, saveState} from '../domain/storage';
import type {
  AppState,
  ColorMode,
  CrossColor,
  LearnStatus,
  LearnTabId,
  MaskingMode,
  PageId,
  PracticeSessionMode,
  ProgressTabId,
  SlotName,
  ThemeId,
  TimingBreakdown,
} from '../types';

export function useAppState() {
  const [state, setState] = useState<AppState>(() => loadInitialState());

  useEffect(() => {
    saveState(state);
  }, [state]);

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
      setState(prev => {
        const poolCases =
          cases && cases.length
            ? Array.from(new Set(cases.filter(c => Number.isInteger(c) && c >= 1 && c <= 41)))
            : mode === 'selected'
              ? [...(prev.practice.pick || [])]
              : Array.from({length: 41}, (_, idx) => idx + 1);
        if (!poolCases.length) return prev;

        const filteredSlots =
          allowedSlots && allowedSlots.length ? SLOTS.filter(s => allowedSlots.includes(s)) : [...SLOTS];
        const slotsToUse = filteredSlots.length ? filteredSlots : [...SLOTS];
        const isCaseMastered = (cNo: number) => slotsToUse.every(s => !!prev.practice.mastered[makeSlotKey(cNo, s)]);
        const remainingCases = poolCases.filter(cNo => !isCaseMastered(cNo));
        const reviewMode = remainingCases.length === 0;

        let chosenCase: number;
        if (mode === 'random') {
          const source = remainingCases.length ? remainingCases : poolCases;
          chosenCase = source[Math.floor(Math.random() * source.length)];
        } else {
          chosenCase = remainingCases[0] ?? poolCases[0];
        }

        const slotIndices = slotsToUse.map(s => SLOTS.indexOf(s));
        const eligibleIndices = reviewMode
          ? slotIndices
          : slotIndices.filter(idx => !prev.practice.mastered[makeSlotKey(chosenCase, SLOTS[idx])]);
        const chosenSlotIndex = eligibleIndices.length
          ? prev.practice.order === 'random'
            ? eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)]
            : eligibleIndices[0]
          : (slotIndices[0] ?? 0);

        return {
          ...prev,
          page: 'practice',
          practice: {
            ...prev.practice,
            caseNo: chosenCase,
            slotIndex: chosenSlotIndex,
            session: {
              mode,
              cases: poolCases,
              allowedSlots: slotsToUse.length < SLOTS.length ? slotsToUse : undefined,
              startedAt: Date.now(),
              attempts: 0,
              correct: 0,
              incorrect: 0,
              reveals: 0,
              reviewMode,
              reviewStreaks: {},
              reviewMastered: {},
            },
            lastSummary: null,
            active: true,
            paused: false,
            assisted: false,
            attemptStarted: Date.now(),
          },
        };
      });
    },
    [],
  );

  const dismissSessionSummary = useCallback(() => {
    setState(prev => ({...prev, practice: {...prev.practice, lastSummary: null}}));
  }, []);

  const recordPracticeAttempt = useCallback((isCorrect: boolean, durationMs?: number, timing?: TimingBreakdown) => {
    setState(prev => {
      if (isCorrect && prev.practice.assisted) return prev;
      const caseNo = prev.practice.caseNo;
      const slot = SLOTS[prev.practice.slotIndex] || SLOTS[0];
      const key = makeSlotKey(caseNo, slot);
      const session = prev.practice.session;
      const isReview = !!session?.reviewMode;
      const allowedSlots = session?.allowedSlots && session.allowedSlots.length ? session.allowedSlots : [...SLOTS];
      const allowedIndices = allowedSlots.map(s => SLOTS.indexOf(s));
      const curStreak = isReview ? session?.reviewStreaks?.[key] || 0 : prev.practice.streaks[key] || 0;
      const dur =
        typeof durationMs === 'number'
          ? Math.max(0, Math.round(durationMs))
          : prev.practice.attemptStarted
            ? Math.max(0, Date.now() - prev.practice.attemptStarted)
            : null;
      const recognitionMs =
        typeof timing?.recognitionMs === 'number' ? Math.max(0, Math.round(timing.recognitionMs)) : null;
      const executionMs = typeof timing?.executionMs === 'number' ? Math.max(0, Math.round(timing.executionMs)) : null;
      const nextElapsed = prev.practice.timer && dur !== null ? [...prev.elapsed, dur] : prev.elapsed;
      const streaks = {...prev.practice.streaks};
      const mastered = {...prev.practice.mastered};
      const reviewStreaks = {...(session?.reviewStreaks || {})};
      const reviewMastered = {...(session?.reviewMastered || {})};
      const sessAttempts = (session?.attempts || 0) + 1;
      const sessCorrect = (session?.correct || 0) + (isCorrect ? 1 : 0);
      const sessIncorrect = (session?.incorrect || 0) + (isCorrect ? 0 : 1);
      const sessReveals = session?.reveals || 0;

      let nextCaseNo = caseNo;
      let nextSlotIndex = prev.practice.slotIndex;
      let nextActive = prev.practice.active;
      let nextSession = session
        ? {...session, attempts: sessAttempts, correct: sessCorrect, incorrect: sessIncorrect, reviewStreaks, reviewMastered}
        : null;
      let nextSummary = prev.practice.lastSummary || null;
      let nextPage = prev.page;
      let nextCompletedAt = prev.completedAt ?? null;

      if (isCorrect) {
        const nextStreak = Math.min(3, curStreak + 1);
        if (isReview) {
          reviewStreaks[key] = nextStreak;
        } else {
          streaks[key] = nextStreak;
        }
        if (nextStreak >= 3) {
          if (isReview) {
            reviewMastered[key] = true;
          } else {
            mastered[key] = true;
          }
          const isSlotDone = (cNo: number, sName: SlotName) => !!(isReview ? reviewMastered : mastered)[makeSlotKey(cNo, sName)];
          const isCaseDone = (cNo: number) => allowedSlots.every(s => isSlotDone(cNo, s));
          const remainingInCase = allowedIndices.filter(idx => !isSlotDone(caseNo, SLOTS[idx]));
          if (remainingInCase.length > 0) {
            nextSlotIndex =
              prev.practice.order === 'random'
                ? remainingInCase[Math.floor(Math.random() * remainingInCase.length)]
                : remainingInCase[0];
          } else if (
            !isReview &&
            Array.from({length: 41}, (_, idx) => idx + 1).every(cNo => SLOTS.every(s => !!mastered[makeSlotKey(cNo, s)]))
          ) {
            nextCompletedAt ||= new Date().toISOString();
            nextPage = 'complete';
            nextActive = false;
          } else {
            const sessCases = session?.cases && session.cases.length ? session.cases : Array.from({length: 41}, (_, idx) => idx + 1);
            const sessMode = session?.mode || 'all';
            const remainingCases = sessCases.filter(cNo => !isCaseDone(cNo));
            if (!remainingCases.length) {
              nextActive = false;
              nextSummary = {
                mode: sessMode,
                cases: sessCases,
                allowedSlots: session?.allowedSlots,
                attempts: sessAttempts,
                correct: sessCorrect,
                incorrect: sessIncorrect,
                reveals: sessReveals,
                startedAt: session?.startedAt || Date.now(),
                completedAt: Date.now(),
              };
              nextSession = null;
            } else {
              nextCaseNo =
                sessMode === 'random'
                  ? remainingCases[Math.floor(Math.random() * remainingCases.length)]
                  : remainingCases.find(cNo => cNo > caseNo) || remainingCases[0];
              const nextCaseSlots = allowedIndices.filter(idx => !isSlotDone(nextCaseNo, SLOTS[idx]));
              nextSlotIndex = nextCaseSlots.length
                ? prev.practice.order === 'random'
                  ? nextCaseSlots[Math.floor(Math.random() * nextCaseSlots.length)]
                  : nextCaseSlots[0]
                : (allowedIndices[0] ?? 0);
            }
          }
        }
      } else {
        if (isReview) {
          reviewStreaks[key] = 0;
        } else {
          streaks[key] = 0;
        }
      }

      return {
        ...prev,
        page: nextPage,
        completedAt: nextCompletedAt,
        attempts: prev.attempts + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        incorrect: prev.incorrect + (isCorrect ? 0 : 1),
        elapsed: nextElapsed,
        history: [
          ...prev.history,
          {
            case: caseNo,
            slot,
            result: isCorrect ? 'correct' : 'incorrect',
            durationMs: dur,
            recognitionMs,
            executionMs,
            at: new Date().toISOString(),
          },
        ],
        practice: {
          ...prev.practice,
          caseNo: nextCaseNo,
          slotIndex: nextSlotIndex,
          streaks,
          mastered,
          assisted: false,
          attemptStarted: Date.now(),
          active: nextActive,
          session: nextSession,
          lastSummary: nextSummary,
        },
      };
    });
  }, []);

  const recordLookaheadSolve = useCallback((caseNo: number, slot: SlotName, durationMs?: number, timing?: TimingBreakdown) => {
    setState(prev => {
      const dur = typeof durationMs === 'number' ? Math.max(0, Math.round(durationMs)) : null;
      const recognitionMs =
        typeof timing?.recognitionMs === 'number' ? Math.max(0, Math.round(timing.recognitionMs)) : null;
      const executionMs = typeof timing?.executionMs === 'number' ? Math.max(0, Math.round(timing.executionMs)) : null;
      return {
        ...prev,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        elapsed: dur === null ? prev.elapsed : [...prev.elapsed, dur],
        history: [
          ...prev.history,
          {
            case: caseNo,
            slot,
            result: 'correct',
            durationMs: dur,
            recognitionMs,
            executionMs,
            at: new Date().toISOString(),
          },
        ],
      };
    });
  }, []);

  const revealSolution = useCallback(() => {
    setState(prev => {
      if (prev.practice.assisted) return prev;
      const caseNo = prev.practice.caseNo;
      const slot = SLOTS[prev.practice.slotIndex] || SLOTS[0];
      const key = makeSlotKey(caseNo, slot);
      const session = prev.practice.session;
      const dur = prev.practice.attemptStarted ? Math.max(0, Date.now() - prev.practice.attemptStarted) : null;
      return {
        ...prev,
        reveals: prev.reveals + 1,
        history: [
          ...prev.history,
          {case: caseNo, slot, result: 'assisted', durationMs: dur, at: new Date().toISOString()},
        ],
        practice: {
          ...prev.practice,
          streaks: session?.reviewMode ? prev.practice.streaks : {...prev.practice.streaks, [key]: 0},
          session: session
            ? {
                ...session,
                reveals: (session.reveals || 0) + 1,
                reviewStreaks: session.reviewMode
                  ? {...(session.reviewStreaks || {}), [key]: 0}
                  : session.reviewStreaks,
              }
            : null,
          assisted: true,
          attemptStarted: Date.now(),
        },
      };
    });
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
    setState(prev => {
      const caseNo = prev.practice.caseNo;
      const slotIndex = prev.practice.slotIndex;
      const allowedIndices = (
        prev.practice.session?.allowedSlots && prev.practice.session.allowedSlots.length
          ? prev.practice.session.allowedSlots
          : [...SLOTS]
      ).map(s => SLOTS.indexOf(s));
      const pos = Math.max(0, allowedIndices.indexOf(slotIndex));
      const sessCases =
        prev.practice.session?.cases && prev.practice.session.cases.length
          ? prev.practice.session.cases
          : Array.from({length: 41}, (_, idx) => idx + 1);
      let nextCaseNo = caseNo;
      let nextSlotIndex = slotIndex;
      if (dir < 0) {
        if (pos > 0) {
          nextSlotIndex = allowedIndices[pos - 1];
        } else {
          const cIdx = sessCases.indexOf(caseNo);
          nextCaseNo = cIdx > 0 ? sessCases[cIdx - 1] : sessCases[sessCases.length - 1];
          nextSlotIndex = allowedIndices[allowedIndices.length - 1] ?? 0;
        }
      } else if (pos < allowedIndices.length - 1) {
        nextSlotIndex = allowedIndices[pos + 1];
      } else {
        nextCaseNo = sessCases.find(c => c > caseNo) || sessCases[0];
        nextSlotIndex = allowedIndices[0] ?? 0;
      }
      return {
        ...prev,
        practice: {...prev.practice, caseNo: nextCaseNo, slotIndex: nextSlotIndex, assisted: false, attemptStarted: Date.now()},
      };
    });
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

  const setTheme = useCallback((theme: ThemeId) => {
    setState(prev => ({...prev, theme}));
  }, []);

  const setColorMode = useCallback((colorMode: ColorMode) => {
    setState(prev => ({...prev, colorMode}));
  }, []);

  const toggleColorMode = useCallback(() => {
    setState(prev => ({...prev, colorMode: prev.colorMode === 'dark' ? 'light' : 'dark'}));
  }, []);

  const setGlassLevel = useCallback((glassLevel: number) => {
    setState(prev => ({...prev, glassLevel: clampGlassLevel(glassLevel)}));
  }, []);

  const setCrossColor = useCallback((crossColor: CrossColor) => {
    setState(prev => ({...prev, crossColor}));
  }, []);

  const setMaskingMode = useCallback((maskingMode: MaskingMode) => {
    setState(prev => ({...prev, maskingMode}));
  }, []);

  return {
    state,
    setState,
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
    recordLookaheadSolve,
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
  };
}
