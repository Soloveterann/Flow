import {useEffect, useMemo, useRef, useState} from 'react';
import {F2L_CASES, getCaseByNumber} from '../data/cases';
import {makeSlotKey, SLOTS} from '../data/slots';
import {combineAlgWithAuf, tokenizeMoves} from '../domain/cube';
import type {FlashcardAttemptRecord, FlashcardConfig, FlashcardSummary} from '../domain/flashcard';
import {generateDisguisedScramble, pickRandomAuf} from '../domain/scramble';
import {playFeedbackCue} from '../domain/sound';
import {summarizeSrsQueue} from '../domain/srs';
import {usePracticeKeyboard} from '../hooks/usePracticeKeyboard';
import {usePracticeStagePlayer} from '../hooks/usePracticeStagePlayer';
import type {
  AppState,
  CrossColor,
  MaskingMode,
  PracticeOrder,
  PracticeSessionMode,
  SlotBadgeInfo,
  SlotName,
  TimingBreakdown,
} from '../types';
import {PracticeActiveView} from '../components/practice/PracticeActiveView';
import {PracticeCustomPicker} from '../components/practice/PracticeCustomPicker';
import {PracticeLobby} from '../components/practice/PracticeLobby';
import {PracticeCompleteView, PracticePausedView} from '../components/practice/PracticeStatusViews';
import {RecognitionQuizSummary} from '../components/practice/RecognitionQuizSummary';
import {RecognitionQuizView} from '../components/practice/RecognitionQuizView';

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
  onToggleStrictBlind: (enabled: boolean) => void;
  onToggleSolutionLock: (enabled: boolean) => void;
  onRecordRecognition: (
    caseNo: number,
    slot: SlotName,
    correct: boolean,
    reactionMs: number,
  ) => {isNewPb: boolean; ao5Ms: number | null};
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onCopyText: (text: string) => void;
  onOpenShortcuts: () => void;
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
  onToggleStrictBlind,
  onToggleSolutionLock,
  onRecordRecognition,
  onChangeMasking,
  onChangeCrossColor,
  onCopyText,
  onOpenShortcuts,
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
  const [quizSession, setQuizSession] = useState<{config: FlashcardConfig; poolCases: number[]} | null>(null);
  const [quizSummary, setQuizSummary] = useState<{
    config: FlashcardConfig;
    poolCases: number[];
    summary: FlashcardSummary;
    records: FlashcardAttemptRecord[];
  } | null>(null);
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
  const {
    speed,
    moveIndex,
    setMoveIndex,
    playing,
    setPlaying,
    toggleSignal,
    setToggleSignal,
    stepRequest,
    setStepRequest,
    sequence,
    setSequence,
    nextSpeed,
    playOrLoadSetup,
    stepBack,
    stepForward,
    replaySequence,
  } = usePracticeStagePlayer(setupMovesText);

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
  const srsQueue = useMemo(() => summarizeSrsQueue(state.srs || {}), [state.srs]);

  const algMovesText = combineAlgWithAuf(preferredAlg, auf);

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

  usePracticeKeyboard({
    enabled: state.practice.active && !state.practice.paused && state.page === 'practice',
    assisted: state.practice.assisted,
    solutionLock: state.practice.solutionLock,
    onGrade: gradeAttempt,
    onReveal,
    onRestart: restartAttempt,
  });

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
    if (quizSession) {
      return (
        <RecognitionQuizView
          state={state}
          poolCases={quizSession.poolCases}
          config={quizSession.config}
          onRecordAttempt={onRecordRecognition}
          onComplete={(summary, records) => {
            setQuizSummary({config: quizSession.config, poolCases: quizSession.poolCases, summary, records});
            setQuizSession(null);
          }}
          onExit={() => setQuizSession(null)}
          onChangeMasking={onChangeMasking}
          onChangeCrossColor={onChangeCrossColor}
        />
      );
    }

    if (quizSummary) {
      return (
        <RecognitionQuizSummary
          summary={quizSummary.summary}
          records={quizSummary.records}
          overallPbMs={state.recognitionStats.bestReactionMs}
          onPlayAgain={() => {
            const {config, poolCases} = quizSummary;
            setQuizSummary(null);
            setQuizSession({config, poolCases});
          }}
          onDrillMissed={missed => {
            setQuizSummary(null);
            onStartSession('selected', missed);
          }}
          onBackToLobby={() => setQuizSummary(null)}
        />
      );
    }

    const startQuiz = (cfg: FlashcardConfig) => {
      const allCases = F2L_CASES.map(c => c.case);
      const poolCases =
        cfg.source === 'learning' && learningCases.length
          ? learningCases
          : cfg.source === 'due' && srsQueue.dueCases.length
            ? srsQueue.dueCases
            : cfg.source === 'picked' && picked.length
              ? picked
              : allCases;
      setQuizSummary(null);
      setQuizSession({config: cfg, poolCases});
    };

    const masteredCasesCount = Array.from({length: 41}, (_, idx) => idx + 1).filter(isCaseMastered).length;
    const thirdDrill =
      srsQueue.dueCases.length > 0
        ? {
            title: 'SM-2 Due Queue',
            desc: `${srsQueue.dueSlots} slot${srsQueue.dueSlots === 1 ? '' : 's'} due across ${srsQueue.dueCases.length} cases`,
            action: () => onStartSession('selected', srsQueue.dueCases),
          }
        : learningCases.length > 0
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
        dueSlotsCount={srsQueue.dueSlots}
        dueCasesCount={srsQueue.dueCases.length}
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
        strictBlind={!!state.practice.strictBlind}
        onToggleStrictBlind={onToggleStrictBlind}
        solutionLock={!!state.practice.solutionLock}
        onToggleSolutionLock={onToggleSolutionLock}
        recognitionStats={state.recognitionStats}
        onStartQuiz={startQuiz}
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
        playFeedbackCue('timer_stop', {sound: state.soundFeedback, haptic: state.hapticFeedback});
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
      onPlayOrLoadSetup={() => playOrLoadSetup(setupMovesText)}
      onStepBack={stepBack}
      onStepForward={() => stepForward(setupMovesText)}
      onNextSpeed={nextSpeed}
      onReplaySequence={() => replaySequence(setupMovesText)}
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
      onOpenShortcuts={onOpenShortcuts}
      strictBlind={!!state.practice.strictBlind}
      solutionLock={!!state.practice.solutionLock}
      onUnlockSolutionLock={() => onToggleSolutionLock(false)}
    />
  );
}
