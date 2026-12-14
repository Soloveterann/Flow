import {makeSlotKey, SLOTS} from '../data/slots';
import {computeWcaAo5} from '../domain/flashcard';
import {qualityFromAttempt, updateSrsCard} from '../domain/srs';
import type {AppState, PracticeSessionMode, SlotName, TimingBreakdown} from '../types';

export function reduceStartPracticeSession(
  prev: AppState,
  mode: PracticeSessionMode,
  cases?: number[],
  allowedSlots?: SlotName[],
): AppState {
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

  // SM-2 due slots get priority in random Smart Drill when no explicit queue was supplied.
  const nowMs = Date.now();
  const hasDueSlot = (cNo: number) =>
    slotsToUse.some(s => {
      const card = prev.srs[makeSlotKey(cNo, s)];
      if (!card) return false;
      const t = new Date(card.dueAt).getTime();
      return !Number.isNaN(t) && t <= nowMs;
    });

  let chosenCase: number;
  if (mode === 'random') {
    const duePool = poolCases.filter(hasDueSlot);
    const source = duePool.length ? duePool : remainingCases.length ? remainingCases : poolCases;
    chosenCase = source[Math.floor(Math.random() * source.length)];
  } else {
    chosenCase = remainingCases[0] ?? poolCases[0];
  }

  const slotIndices = slotsToUse.map(s => SLOTS.indexOf(s));
  const dueIndices = slotIndices.filter(idx => {
    const card = prev.srs[makeSlotKey(chosenCase, SLOTS[idx])];
    if (!card) return false;
    const t = new Date(card.dueAt).getTime();
    return !Number.isNaN(t) && t <= nowMs;
  });
  const eligibleIndices = dueIndices.length
    ? dueIndices
    : reviewMode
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
}

export function reduceRecordPracticeAttempt(
  prev: AppState,
  isCorrect: boolean,
  durationMs?: number,
  timing?: TimingBreakdown,
): {next: AppState; newlyMasteredSlot: boolean} {
  if (isCorrect && prev.practice.assisted) return {next: prev, newlyMasteredSlot: false};

  const now = new Date();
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

  let newlyMasteredSlot = false;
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
      newlyMasteredSlot = isReview ? !reviewMastered[key] : !mastered[key];
      if (isReview) {
        reviewMastered[key] = true;
      } else {
        mastered[key] = true;
      }
      const isSlotDone = (cNo: number, sName: SlotName) =>
        !!(isReview ? reviewMastered : mastered)[makeSlotKey(cNo, sName)];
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
        nextCompletedAt ||= now.toISOString();
        nextPage = 'complete';
        nextActive = false;
      } else {
        const sessCases =
          session?.cases && session.cases.length ? session.cases : Array.from({length: 41}, (_, idx) => idx + 1);
        const sessMode = session?.mode || 'all';
        const remainingCases = sessCases.filter(cNo => !isCaseDone(cNo));
        if (!remainingCases.length) {
          const sessStartedAt = session?.startedAt || Date.now();
          const timedSessionMs = [
            ...prev.history
              .filter(h => {
                const ts = new Date(h.at).getTime();
                return !Number.isNaN(ts) && ts >= sessStartedAt && typeof h.durationMs === 'number' && h.durationMs > 0;
              })
              .map(h => h.durationMs as number),
            ...(prev.practice.timer && dur !== null && dur > 0 ? [dur] : []),
          ];
          nextActive = false;
          nextSummary = {
            mode: sessMode,
            cases: sessCases,
            allowedSlots: session?.allowedSlots,
            attempts: sessAttempts,
            correct: sessCorrect,
            incorrect: sessIncorrect,
            reveals: sessReveals,
            bestAttemptMs: timedSessionMs.length ? Math.min(...timedSessionMs) : null,
            ao5Ms: computeWcaAo5(timedSessionMs),
            startedAt: sessStartedAt,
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

  const quality = qualityFromAttempt(isCorrect, false, dur);
  const nextSrs = {
    ...prev.srs,
    [key]: updateSrsCard(prev.srs[key], quality, now),
  };

  return {
    newlyMasteredSlot,
    next: {
      ...prev,
      page: nextPage,
      completedAt: nextCompletedAt,
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      incorrect: prev.incorrect + (isCorrect ? 0 : 1),
      elapsed: nextElapsed,
      srs: nextSrs,
      history: [
        ...prev.history,
        {
          case: caseNo,
          slot,
          result: isCorrect ? 'correct' : 'incorrect',
          durationMs: dur,
          recognitionMs,
          executionMs,
          at: now.toISOString(),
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
    },
  };
}

export function reduceRevealSolution(prev: AppState): AppState {
  if (prev.practice.assisted || prev.practice.solutionLock) return prev;
  const now = new Date();
  const caseNo = prev.practice.caseNo;
  const slot = SLOTS[prev.practice.slotIndex] || SLOTS[0];
  const key = makeSlotKey(caseNo, slot);
  const session = prev.practice.session;
  const dur = prev.practice.attemptStarted ? Math.max(0, Date.now() - prev.practice.attemptStarted) : null;
  const nextSrs = {
    ...prev.srs,
    [key]: updateSrsCard(prev.srs[key], qualityFromAttempt(true, true, dur), now),
  };

  return {
    ...prev,
    reveals: prev.reveals + 1,
    srs: nextSrs,
    history: [
      ...prev.history,
      {case: caseNo, slot, result: 'assisted', durationMs: dur, at: now.toISOString()},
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
}

export function reduceStepPracticeSlot(prev: AppState, dir: -1 | 1): AppState {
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
    practice: {
      ...prev.practice,
      caseNo: nextCaseNo,
      slotIndex: nextSlotIndex,
      assisted: false,
      attemptStarted: Date.now(),
    },
  };
}
