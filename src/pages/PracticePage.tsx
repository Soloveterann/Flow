import {useEffect, useMemo, useRef, useState} from 'react';
import {F2L_CASES, getCaseByNumber} from '../data/cases';
import {makeSlotKey, SLOTS} from '../data/slots';
import {combineAlgWithAuf, tokenizeMoves} from '../domain/cube';
import {generateDisguisedScramble, pickRandomAuf} from '../domain/scramble';
import type {
  AppState,
  CrossColor,
  CubeSequence,
  MaskingMode,
  PracticeOrder,
  PracticeSessionMode,
  SlotBadgeInfo,
  SlotName,
  StageStepRequest,
  TimingBreakdown,
} from '../types';
import {PracticeActiveView} from '../components/practice/PracticeActiveView';
import {PracticeCustomPicker} from '../components/practice/PracticeCustomPicker';
import {PracticeLobby} from '../components/practice/PracticeLobby';
import {PracticeCompleteView, PracticePausedView} from '../components/practice/PracticeStatusViews';

const SPEEDS = [0.5, 1, 1.5, 2] as const;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export interface PracticePageProps {
  state: AppState;
  onTogglePick: (caseNo: number) => void;
  onSetPick: (cases: number[]) => void;
  onStartSession: (mode: PracticeSessionMode, cases?: number[], allowedSlots?: SlotName[]) => void;
  onAttempt: (isCorrect: boolean, durationMs?: number, timing?: TimingBreakdown) => void;
  onReveal: () => void;
  onNewAttempt: () => void;
  onVisitSlot: (slotIndex: number) => void;
  onStepSlot: (dir: -1 | 1) => void;
  onPause: () => void;
  onResume: () => void;
  onEndSession: () => void;
  onDismissSummary: () => void;
  onNewJourney: () => void;
  onChangeOrder: (order: PracticeOrder) => void;
  onToggleTimer: (enabled: boolean) => void;
  onToggleRandomAuf: (enabled: boolean) => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onCopyText: (text: string) => void;
}

export function PracticePage({
  state,
  onTogglePick,
  onSetPick,
  onStartSession,
  onAttempt,
  onReveal,
  onNewAttempt,
  onVisitSlot,
  onStepSlot,
  onPause,
  onResume,
  onEndSession,
  onDismissSummary,
  onNewJourney,
  onChangeOrder,
  onToggleTimer,
  onToggleRandomAuf,
  onChangeMasking,
  onChangeCrossColor,
  onCopyText,
}: PracticePageProps) {
  const activeSlot = SLOTS[state.practice.slotIndex] || SLOTS[0];
  const caseNo = state.practice.caseNo || 1;
  const slotInfo = getCaseByNumber(caseNo).slots[activeSlot];
  const slotKey = makeSlotKey(caseNo, activeSlot);
  const preferredAlg = state.preferred[slotKey] || slotInfo.algorithm;
  const session = state.practice.session;
  const isReview = !!session?.reviewMode;
  const streak = isReview ? session?.reviewStreaks?.[slotKey] || 0 : state.practice.streaks[slotKey] || 0;
  const picked = state.practice.pick || [];

  const [setupTab, setSetupTab] = useState<'drills' | 'picker'>('drills');
  const [gradeFlash, setGradeFlash] = useState<{id: number; ok: boolean} | null>(null);
  const [pickerGroup, setPickerGroup] = useState('All groups');
  const [pickerQuery, setPickerQuery] = useState('');
  const [attemptData, setAttemptData] = useState(() => {
    const initAuf = pickRandomAuf(state.practice.randomAuf);
    const initSetup = generateDisguisedScramble(slotInfo, activeSlot, initAuf, preferredAlg, '');
    return {auf: initAuf, setup: initSetup};
  });

  const auf = attemptData.auf;
  const setupMovesText = attemptData.setup;
  const attemptSig = `${caseNo}|${activeSlot}|${slotInfo.setup}|${state.practice.attemptStarted}|${!!state.practice.randomAuf}`;
  const lastAttemptSigRef = useRef(attemptSig);
  const prevSetupRef = useRef(setupMovesText);

  const [timerReset, setTimerReset] = useState(0);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [splitVal, setSplitVal] = useState<TimingBreakdown | null>(null);
  const [speed, setSpeed] = useState(1);
  const [moveIndex, setMoveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [toggleSignal, setToggleSignal] = useState(0);
  const [stepRequest, setStepRequest] = useState<StageStepRequest | null>(null);

  const groups = useMemo(() => ['All groups', ...Array.from(new Set(F2L_CASES.map(c => c.group)))], []);
  const isCaseMastered = (cNo: number) =>
    SLOTS.every(sName => !!state.practice.mastered[makeSlotKey(cNo, sName)]);

  const pickerCases = useMemo(() => {
    const base = pickerGroup === 'All groups' ? F2L_CASES : F2L_CASES.filter(c => c.group === pickerGroup);
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(c =>
      [String(c.case), `f2l-${c.case}`, `f2l ${c.case}`, c.group].some(s => s.toLowerCase().includes(q)),
    );
  }, [pickerGroup, pickerQuery]);

  const learningCases = useMemo(
    () => F2L_CASES.filter(c => state.learnStatus[c.case] === 'Learning').map(c => c.case),
    [state.learnStatus],
  );
  const unmasteredCases = useMemo(
    () => F2L_CASES.filter(c => !isCaseMastered(c.case)).map(c => c.case),
    [state.practice.mastered],
  );

  const algMovesText = combineAlgWithAuf(preferredAlg, auf);
  const [sequence, setSequence] = useState<CubeSequence>(() => ({
    id: 1,
    base: setupMovesText,
    moves: [],
    autoPlay: false,
  }));

  useEffect(() => {
    if (lastAttemptSigRef.current === attemptSig) return;
    lastAttemptSigRef.current = attemptSig;
    const nextAuf = pickRandomAuf(state.practice.randomAuf);
    const nextSetup = generateDisguisedScramble(slotInfo, activeSlot, nextAuf, preferredAlg, prevSetupRef.current);
    prevSetupRef.current = nextSetup;
    setAttemptData({auf: nextAuf, setup: nextSetup});
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    setSequence(prev => ({
      id: prev.id + 1,
      base: nextSetup,
      moves: state.practice.assisted ? tokenizeMoves(combineAlgWithAuf(preferredAlg, nextAuf)) : [],
      autoPlay: false,
    }));
  }, [attemptSig]);

  useEffect(() => {
    if (state.practice.assisted) {
      setSequence(prev => ({
        id: prev.id + 1,
        base: setupMovesText,
        moves: tokenizeMoves(combineAlgWithAuf(preferredAlg, auf)),
        autoPlay: false,
      }));
    }
  }, [state.practice.assisted, preferredAlg, setupMovesText, auf]);

  const gradeAttempt = (correct: boolean) => {
    if (correct && state.practice.assisted) return;
    setGradeFlash(prev => ({id: (prev?.id ?? 0) + 1, ok: correct}));
    const ms = state.practice.timer && elapsedMs !== null ? elapsedMs : undefined;
    const sp = state.practice.timer && splitVal !== null ? splitVal : undefined;
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    onAttempt(correct, ms, sp);
  };

  const restartAttempt = () => {
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    onNewAttempt();
  };

  const gradeRef = useRef(gradeAttempt);
  const revealRef = useRef(onReveal);
  const restartRef = useRef(restartAttempt);
  const assistedRef = useRef(state.practice.assisted);
  gradeRef.current = gradeAttempt;
  revealRef.current = onReveal;
  restartRef.current = restartAttempt;
  assistedRef.current = state.practice.assisted;

  useEffect(() => {
    if (!state.practice.active || state.practice.paused || state.page !== 'practice') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || isEditableElement(ev.target) || document.querySelector('[role="dialog"]')) {
        return;
      }
      if (ev.key === '1' || ev.key === 'Enter') {
        if (assistedRef.current) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            restartRef.current();
          }
        } else {
          ev.preventDefault();
          gradeRef.current(true);
        }
      } else if (ev.key === '2') {
        ev.preventDefault();
        gradeRef.current(false);
      } else if (ev.key === '3') {
        ev.preventDefault();
        if (assistedRef.current) restartRef.current();
        else revealRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.practice.active, state.practice.paused, state.page]);

  if (state.page === 'complete') {
    return (
      <PracticeCompleteView
        attempts={state.attempts}
        correct={state.correct}
        incorrect={state.incorrect}
        reveals={state.reveals}
        completedAt={state.completedAt}
        onNewJourney={onNewJourney}
      />
    );
  }

  if (!state.practice.active) {
    const masteredCasesCount = Array.from({length: 41}, (_, idx) => idx + 1).filter(isCaseMastered).length;
    const thirdDrill =
      learningCases.length > 0
        ? {
            title: 'Learning Cases',
            desc: `Drill ${learningCases.length} marked Learning`,
            action: () => onStartSession('selected', learningCases),
          }
        : unmasteredCases.length > 0
          ? {
              title: 'Unmastered Set',
              desc: `Drill ${unmasteredCases.length} unmastered cases`,
              action: () => onStartSession('selected', unmasteredCases),
            }
          : {
              title: 'All 41 Cases',
              desc: 'Review full library across slots',
              action: () => onStartSession('all'),
            };

    return (
      <PracticeLobby
        masteredCasesCount={masteredCasesCount}
        learningCount={learningCases.length}
        pickedCount={picked.length}
        setupTab={setupTab}
        onChangeSetupTab={setSetupTab}
        summary={state.practice.lastSummary || null}
        onStartSession={onStartSession}
        onDismissSummary={onDismissSummary}
        order={state.practice.order}
        onChangeOrder={onChangeOrder}
        timerEnabled={state.practice.timer}
        onToggleTimer={onToggleTimer}
        randomAuf={!!state.practice.randomAuf}
        onToggleRandomAuf={onToggleRandomAuf}
        thirdDrill={thirdDrill}
        customPickerNode={
          <PracticeCustomPicker
            picked={picked}
            pickerGroup={pickerGroup}
            onChangeGroup={setPickerGroup}
            pickerQuery={pickerQuery}
            onChangeQuery={setPickerQuery}
            groups={groups}
            pickerCases={pickerCases}
            learningCases={learningCases}
            unmasteredCases={unmasteredCases}
            mastered={state.practice.mastered}
            crossColor={state.crossColor}
            maskingMode={state.maskingMode}
            onTogglePick={onTogglePick}
            onSetPick={onSetPick}
            onStartSession={onStartSession}
          />
        }
      />
    );
  }

  if (state.practice.paused) {
    return (
      <PracticePausedView
        caseNo={caseNo}
        activeSlot={activeSlot}
        onResume={onResume}
        onEndSession={onEndSession}
      />
    );
  }

  const masteredMap = isReview ? session?.reviewMastered || {} : state.practice.mastered;
  const streaksMap = isReview ? session?.reviewStreaks || {} : state.practice.streaks;
  const allowedSlots = session?.allowedSlots && session.allowedSlots.length ? session.allowedSlots : [...SLOTS];
  const isBackOnly = allowedSlots.length === 2 && allowedSlots.includes('Back Left') && allowedSlots.includes('Back Right');
  const masteredSlotsCount = allowedSlots.filter(sName => !!masteredMap[makeSlotKey(caseNo, sName)]).length;

  const slotBadges: Partial<Record<SlotName, SlotBadgeInfo>> = {};
  for (const sName of SLOTS) {
    if (!allowedSlots.includes(sName)) {
      slotBadges[sName] = {label: 'Off'};
      continue;
    }
    const key = makeSlotKey(caseNo, sName);
    const isM = !!masteredMap[key];
    const st = streaksMap[key] || 0;
    slotBadges[sName] = isM ? {mastered: true, label: 'Mastered'} : {label: `${st}/3`};
  }

  const nextSpeed = () => {
    setSpeed(current => SPEEDS[(SPEEDS.indexOf(current as (typeof SPEEDS)[number]) + 1) % SPEEDS.length]);
  };

  const hasMoves = sequence.moves.length > 0;
  const playOrLoadSetup = () => {
    if (hasMoves) {
      setToggleSignal(v => v + 1);
    } else {
      setSequence(prev => ({id: prev.id + 1, base: '', moves: tokenizeMoves(setupMovesText), autoPlay: true}));
    }
  };
  const stepBack = () => {
    if (!hasMoves || moveIndex <= 0) return;
    setStepRequest({id: Date.now() + Math.random(), dir: -1});
  };
  const stepForward = () => {
    if (!hasMoves) {
      const moves = tokenizeMoves(setupMovesText);
      if (!moves.length) return;
      setSequence(prev => ({id: prev.id + 1, base: '', moves, autoPlay: false}));
      setStepRequest({id: Date.now() + Math.random(), dir: 1});
      return;
    }
    if (moveIndex >= sequence.moves.length) return;
    setStepRequest({id: Date.now() + Math.random(), dir: 1});
  };
  const replaySequence = () => {
    if (hasMoves) {
      setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: true}));
    } else {
      setSequence(prev => ({id: prev.id + 1, base: '', moves: tokenizeMoves(setupMovesText), autoPlay: true}));
    }
  };

  return (
    <PracticeActiveView
      caseNo={caseNo}
      activeSlot={activeSlot}
      auf={auf}
      isReview={isReview}
      isBackOnly={isBackOnly}
      order={state.practice.order}
      masteredSlotsCount={masteredSlotsCount}
      allowedSlotsCount={allowedSlots.length}
      streak={streak}
      assisted={state.practice.assisted}
      timerEnabled={state.practice.timer}
      timerReset={timerReset}
      onStopTiming={(ms, sp) => {
        setElapsedMs(ms);
        setSplitVal(sp ?? null);
      }}
      onResetTiming={() => {
        setElapsedMs(null);
        setSplitVal(null);
      }}
      setupMovesText={setupMovesText}
      algMovesText={algMovesText}
      sequence={sequence}
      moveIndex={moveIndex}
      playing={playing}
      speed={speed}
      stepRequest={stepRequest}
      toggleSignal={toggleSignal}
      crossColor={state.crossColor}
      maskingMode={state.maskingMode}
      slotBadges={slotBadges}
      gradeFlash={gradeFlash}
      onPause={onPause}
      onPlayOrLoadSetup={playOrLoadSetup}
      onStepBack={stepBack}
      onStepForward={stepForward}
      onNextSpeed={nextSpeed}
      onReplaySequence={replaySequence}
      onCopyText={onCopyText}
      onVisitSlot={onVisitSlot}
      onStepSlot={onStepSlot}
      onRestartAttempt={restartAttempt}
      onGradeAttempt={gradeAttempt}
      onReveal={onReveal}
      onPlaySolution={() =>
        setSequence(prev => ({
          id: prev.id + 1,
          base: setupMovesText,
          moves: tokenizeMoves(algMovesText),
          autoPlay: true,
        }))
      }
      onChangeMasking={onChangeMasking}
      onChangeCrossColor={onChangeCrossColor}
      onIndexChange={setMoveIndex}
      onPlayingChange={setPlaying}
      onKeyboardStep={dir => setStepRequest({id: Date.now() + Math.random(), dir})}
      onKeyboardTogglePlay={() => setToggleSignal(v => v + 1)}
    />
  );
}
