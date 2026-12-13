import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Timer,
  X,
} from 'lucide-react';
import {F2L_CASES, getCaseByNumber} from '../data/cases';
import {GROUP_SHORT_LABELS, makeSlotKey, SLOTS} from '../data/slots';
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
import {CaseThumbnail} from '../components/CaseThumbnail';
import {CubeStage} from '../components/CubeStage';
import {StackmatTimer} from '../components/StackmatTimer';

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
      <section className="t-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-medium t-accent">Practice Journey Finished</p>
          <h1 className="text-3xl font-extrabold tracking-tight t-text">Practice Complete</h1>
          <p className="text-sm t-muted">You have mastered all 41 F2L cases across every slot orientation.</p>
        </div>

        <div className="space-y-1">
          <div className="text-4xl font-extrabold font-mono tabular-nums t-text">164 / 164</div>
          <p className="text-xs t-muted">
            Slot orientations mastered · Completed{' '}
            {state.completedAt ? new Date(state.completedAt).toLocaleDateString() : 'today'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              ['Attempts', state.attempts],
              ['Correct', state.correct],
              ['Mistakes', state.incorrect],
              ['Solutions revealed', state.reveals],
            ] as const
          ).map(([label, val]) => (
            <div key={label} className="t-well p-4">
              <div className="text-2xl font-bold font-mono tabular-nums t-text">{val}</div>
              <div className="text-xs t-muted mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onNewJourney}
          className="t-btn-primary px-5 py-2.5 text-sm font-semibold cursor-pointer"
        >
          Practice Again
        </button>
      </section>
    );
  }

  if (!state.practice.active) {
    const masteredCasesCount = Array.from({length: 41}, (_, idx) => idx + 1).filter(isCaseMastered).length;
    const shownCaseIds = pickerCases.map(c => c.case);
    const allShownSelected = shownCaseIds.length > 0 && shownCaseIds.every(id => picked.includes(id));

    const toggleShown = () => {
      if (allShownSelected) {
        const set = new Set(shownCaseIds);
        onSetPick(picked.filter(id => !set.has(id)));
      } else {
        onSetPick(Array.from(new Set([...picked, ...shownCaseIds])));
      }
    };

    const summary = state.practice.lastSummary;
    const summaryAcc = summary?.attempts ? Math.round((summary.correct / summary.attempts) * 100) : 0;
    const summarySec = summary ? Math.max(1, Math.round((summary.completedAt - summary.startedAt) / 1000)) : 0;
    const summaryDuration = summarySec >= 60 ? `${Math.floor(summarySec / 60)}m ${summarySec % 60}s` : `${summarySec}s`;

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
      <div className="pr-lobby">
        <div className="pr-lobby-head">
          <div className="min-w-0">
            <h1 className="ll-h1 t-canvas-title">Practice</h1>
            <p className="text-xs sm:text-sm t-canvas-muted mt-0.5">
              {masteredCasesCount}/41 mastered · {learningCases.length} Learning · 3× streak to master slot
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Practice setup sections"
            className="t-well inline-flex items-center gap-0.5 p-1 self-start sm:self-auto"
            style={{borderRadius: 'var(--t-radius-btn)'}}
          >
            <button
              type="button"
              role="tab"
              aria-selected={setupTab === 'drills'}
              onClick={() => setSetupTab('drills')}
              className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                setupTab === 'drills' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
              }`}
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              Quick Drills
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={setupTab === 'picker'}
              onClick={() => setSetupTab('picker')}
              className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                setupTab === 'picker' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
              }`}
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              Custom Picker{picked.length > 0 ? ` (${picked.length})` : ''}
            </button>
          </div>
        </div>

        {summary && (
          <section className="t-card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold t-accent">Session Complete</p>
                <h2 className="text-lg sm:text-xl font-extrabold t-text">
                  {summary.cases.length === 1 ? `F2L-${summary.cases[0]} drilled` : `${summary.cases.length} cases drilled`}
                </h2>
                <p className="text-xs t-muted">
                  Completed in {summaryDuration} · {summaryAcc}% accuracy
                  {summary.allowedSlots?.length === 2 ? ' · Back slots (BL & BR)' : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartSession(summary.mode, summary.cases, summary.allowedSlots)}
                  className="t-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Practice Again
                </button>
                <button
                  type="button"
                  onClick={onDismissSummary}
                  className="t-btn-secondary px-3.5 py-2 text-xs font-medium cursor-pointer"
                >
                  All Drills
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['Accuracy', `${summaryAcc}%`],
                  ['Correct', String(summary.correct)],
                  ['Incorrect', String(summary.incorrect)],
                  ['Reveals', String(summary.reveals)],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="t-well p-2.5">
                  <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">{val}</div>
                  <div className="text-[11px] t-muted">{label}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {setupTab === 'drills' && (
          <section className="t-card p-3.5 sm:p-5 space-y-3.5">
            <div className="t-well pr-options-strip">
              <div className="pr-opt-toggles">
                <button
                  type="button"
                  aria-pressed={state.practice.timer}
                  onClick={() => onToggleTimer(!state.practice.timer)}
                  className={`pr-opt-btn ${state.practice.timer ? 't-btn-accent-soft' : 't-well-btn'}`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>Timer: {state.practice.timer ? 'On' : 'Off'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={!!state.practice.randomAuf}
                  onClick={() => onToggleRandomAuf(!state.practice.randomAuf)}
                  className={`pr-opt-btn ${state.practice.randomAuf ? 't-btn-accent-soft' : 't-well-btn'}`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random AUF: {state.practice.randomAuf ? 'On' : 'Off'}</span>
                </button>
              </div>

              <div className="pr-opt-order">
                <span className="text-[11px] font-medium t-muted">Slot order</span>
                <div
                  className="pr-order-seg"
                  style={{backgroundColor: 'var(--t-surface-solid)', borderRadius: 'var(--t-radius-btn)'}}
                >
                  {(['fixed', 'random'] as const).map(ord => {
                    const on = state.practice.order === ord;
                    return (
                      <button
                        key={ord}
                        type="button"
                        onClick={() => onChangeOrder(ord)}
                        className={`px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                          on ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
                        }`}
                        style={{borderRadius: 'var(--t-radius-btn)'}}
                      >
                        {ord}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onStartSession('random')}
                className="t-btn-primary p-4 text-left cursor-pointer space-y-1"
              >
                <div className="text-sm font-semibold">Smart Drill</div>
                <div className="text-xs opacity-80">Shuffle unmastered cases</div>
              </button>
              <button
                type="button"
                onClick={() => onStartSession('all', undefined, ['Back Left', 'Back Right'])}
                className="t-btn-secondary p-4 text-left cursor-pointer space-y-1"
              >
                <div className="text-sm font-semibold">Back Slots</div>
                <div className="text-xs t-muted">BL & BR angles only</div>
              </button>
              <button
                type="button"
                onClick={thirdDrill.action}
                className="t-btn-secondary p-4 text-left cursor-pointer space-y-1"
              >
                <div className="text-sm font-semibold">{thirdDrill.title}</div>
                <div className="text-xs t-muted">{thirdDrill.desc}</div>
              </button>
            </div>
          </section>
        )}

        {setupTab === 'picker' && (
          <section className="t-card p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold t-text">Practice by group or pick cases</h2>
                <p className="text-xs t-muted">
                  Select cases below or launch a filtered group ({picked.length} selected)
                </p>
              </div>
              <button
                type="button"
                disabled={picked.length === 0}
                onClick={() => onStartSession('selected')}
                className="t-btn-accent-solid px-3.5 py-2 text-xs font-semibold disabled:opacity-40 transition-opacity cursor-pointer disabled:cursor-not-allowed"
              >
                Practice selected ({picked.length})
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search cases to practice"
                  value={pickerQuery}
                  onChange={ev => setPickerQuery(ev.target.value)}
                  placeholder="Search # or group..."
                  className="t-input w-full pl-9 pr-8 py-1.5 text-xs"
                />
                {pickerQuery && (
                  <button
                    type="button"
                    onClick={() => setPickerQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 t-muted hover:opacity-80 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSetPick(unmasteredCases)}
                  className="t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Unmastered ({unmasteredCases.length})
                </button>
                {learningCases.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSetPick(learningCases)}
                    className="t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    Learning ({learningCases.length})
                  </button>
                )}
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter Practice case picker by group"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {groups.map(grp => {
                const active = pickerGroup === grp;
                const cnt = grp === 'All groups' ? F2L_CASES.length : F2L_CASES.filter(c => c.group === grp).length;
                return (
                  <button
                    key={grp}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPickerGroup(grp)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 't-btn-accent-soft font-semibold' : 't-well-btn'
                    }`}
                    style={{borderRadius: 'var(--t-radius-btn)'}}
                  >
                    <span>{GROUP_SHORT_LABELS[grp] || grp}</span>
                    <span className="font-mono text-[10px] opacity-75 tabular-nums">{cnt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t t-divider">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleShown}
                  className="t-btn-secondary px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  {allShownSelected ? 'Unselect shown' : 'Select shown'}
                </button>
                {picked.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSetPick([])}
                    className="t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    Clear ({picked.length})
                  </button>
                )}
              </div>
              {pickerGroup !== 'All groups' && shownCaseIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onStartSession('selected', shownCaseIds)}
                  className="t-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Practice group ({shownCaseIds.length})</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {pickerCases.map(c => {
                const isPicked = picked.includes(c.case);
                const mCount = SLOTS.filter(sName => !!state.practice.mastered[makeSlotKey(c.case, sName)]).length;
                return (
                  <button
                    key={c.case}
                    type="button"
                    onClick={() => onTogglePick(c.case)}
                    className={`p-2 text-left transition-colors flex flex-col items-center gap-1 cursor-pointer ${
                      isPicked ? 't-btn-accent-soft' : 't-well-btn'
                    }`}
                    style={{borderRadius: 'var(--t-radius-well)'}}
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span
                        className="font-bold"
                        style={{color: isPicked ? 'var(--t-accent-soft-text)' : 'var(--t-text)'}}
                      >
                        {c.case}
                      </span>
                      <span style={{color: isPicked ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)'}}>
                        {mCount}/4
                      </span>
                    </div>
                    <CaseThumbnail
                      caseNo={c.case}
                      setup={c.slots['Front Right'].setup}
                      slot="Front Right"
                      crossColor={state.crossColor}
                      maskingMode={state.maskingMode}
                      className="w-11 h-11"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (state.practice.paused) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="ll-h1 t-canvas-title">Session Paused</h1>
        </div>
        <section className="t-card p-6 space-y-4 max-w-lg">
          <p className="text-sm t-muted">
            F2L-{caseNo} · {activeSlot} · Progress saved.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="t-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Resume
            </button>
            <button
              type="button"
              onClick={onEndSession}
              className="t-btn-secondary px-4 py-2 text-sm font-medium cursor-pointer"
            >
              End session
            </button>
          </div>
        </section>
      </div>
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
      slotBadges[sName] = {label: '—'};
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
    <div className="pr-active-screen">
      <div className="pr-active-head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="ll-h1 t-canvas-title">F2L-{caseNo}</h1>
            <span className="text-xs font-medium t-canvas-muted">
              {isReview ? 'Review · ' : ''}
              {isBackOnly ? 'Back Slots · ' : ''}
              Case {caseNo}/41 · {state.practice.order === 'fixed' ? 'Fixed order' : 'Random order'}
            </span>
          </div>
          <p className="text-xs sm:text-sm t-canvas-muted mt-0.5">
            {activeSlot}
            {auf ? ` · ${auf} AUF` : ''} · 3 consecutive correct to master slot
          </p>
        </div>

        <button
          type="button"
          onClick={onPause}
          className="t-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium cursor-pointer shrink-0"
        >
          <Pause className="w-3.5 h-3.5" />
          Pause / Exit
        </button>
      </div>

      <section className="t-card pr-setup-top" aria-label="Setup algorithm">
        <div className="t-well sm-recessed sm-scramble-bar pr-scramble-bar">
          <div className="pr-bar-cluster pr-bar-left">
            <button
              type="button"
              disabled={!hasMoves || moveIndex <= 0}
              onClick={stepBack}
              aria-label="Previous move"
              title="Previous move"
              className="sm-scramble-icon-btn disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="sm-icon" />
            </button>
            <button
              type="button"
              onClick={playOrLoadSetup}
              aria-label={playing ? 'Pause' : hasMoves ? 'Play' : 'Play setup on cube'}
              title={playing ? 'Pause' : hasMoves ? 'Play' : 'Play setup on cube'}
              className="sm-scramble-icon-btn"
            >
              {playing ? <Pause className="sm-icon" /> : <Play className="sm-icon" />}
            </button>
            <button
              type="button"
              disabled={hasMoves && moveIndex >= sequence.moves.length}
              onClick={stepForward}
              aria-label="Next move"
              title="Next move"
              className="sm-scramble-icon-btn disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronRight className="sm-icon" />
            </button>
          </div>

          <p className="sm-scramble-text" aria-live="polite" aria-label="Current setup algorithm">
            {setupMovesText || 'Not supplied'}
          </p>

          <div className="pr-bar-cluster pr-bar-right">
            <button
              type="button"
              onClick={nextSpeed}
              aria-label={`Playback speed ${speed}×, tap to change`}
              title={`Playback speed (${speed}×)`}
              className="sm-scramble-icon-btn pr-bar-speed"
            >
              {speed}×
            </button>
            <button
              type="button"
              onClick={replaySequence}
              aria-label={state.practice.assisted ? 'Replay solution on cube' : 'Replay setup on cube'}
              title={state.practice.assisted ? 'Replay solution on cube' : 'Replay setup on cube'}
              className="sm-scramble-icon-btn"
            >
              <RotateCcw className="sm-icon" />
            </button>
            <button
              type="button"
              onClick={() => onCopyText(setupMovesText)}
              aria-label="Copy setup algorithm"
              title="Copy setup algorithm"
              className="sm-scramble-icon-btn"
            >
              <Copy className="sm-icon" />
            </button>
          </div>
        </div>
      </section>

      <div className="pr-grid">
        <div className="pr-left-col">
          <section className="t-card pr-stage-card">
            <CubeStage
              activeSlot={activeSlot}
              crossColor={state.crossColor}
              maskingMode={state.maskingMode}
              sequence={sequence}
              onSelectSlot={sName => {
                const idx = SLOTS.indexOf(sName);
                if (idx >= 0) onVisitSlot(idx);
              }}
              slotBadges={slotBadges}
              onIndexChange={setMoveIndex}
              onPlayingChange={setPlaying}
              stepRequest={stepRequest}
              togglePlayRequest={toggleSignal}
              speed={speed}
              onChangeMasking={onChangeMasking}
              onChangeCrossColor={onChangeCrossColor}
              disableSpacePlay={!!state.practice.timer}
              onKeyboardStep={dir => setStepRequest({id: Date.now() + Math.random(), dir})}
              onKeyboardTogglePlay={() => setToggleSignal(v => v + 1)}
            />
          </section>
        </div>

        <section className="t-card pr-drill-card">
          <div className="pr-slot-nav">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepSlot(-1)}
                className="t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev slot
              </button>
              <button
                type="button"
                onClick={() => onStepSlot(1)}
                className="t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                Next slot
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={restartAttempt}
              className="t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
          </div>

          {state.practice.timer && (
            <StackmatTimer
              resetSignal={timerReset}
              splitMode={false}
              onStopTiming={(ms, sp) => {
                setElapsedMs(ms);
                setSplitVal(sp ?? null);
              }}
              onResetTiming={() => {
                setElapsedMs(null);
                setSplitVal(null);
              }}
            />
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium t-text">Consecutive correct</span>
              <span className="font-mono tabular-nums t-muted">
                {streak}/3 · {masteredSlotsCount}/{allowedSlots.length} slots mastered
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map(n => (
                <div
                  key={n}
                  className={`h-2 rounded-full transition-colors ${n <= streak ? 't-progress-fill fx-pip-on' : 't-progress-track'}`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-3 relative">
              {gradeFlash ? (
                <span
                  key={gradeFlash.id}
                  className={`fx-grade-burst ${gradeFlash.ok ? 'is-ok' : 'is-bad'}`}
                  aria-hidden="true"
                />
              ) : null}
              <button
                type="button"
                disabled={state.practice.assisted}
                onClick={() => gradeAttempt(true)}
                title={state.practice.assisted ? 'Start a new attempt first' : 'Mark attempt correct (1 or Enter)'}
                className="fx-grade fx-grade-ok inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                <Check className="w-4 h-4" />
                Correct
              </button>
              <button
                type="button"
                onClick={() => gradeAttempt(false)}
                title="Mark attempt incorrect (2)"
                className="fx-grade fx-grade-bad inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold cursor-pointer"
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                <X className="w-4 h-4" />
                Incorrect
              </button>
            </div>

            {state.practice.assisted ? (
              <div className="space-y-3 pt-3 border-t t-divider">
                <p className="text-xs text-amber-500">Solution viewed — start the next attempt to score.</p>
                <div className="t-well px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-medium t-text break-words min-w-0">{algMovesText}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSequence(prev => ({
                        id: prev.id + 1,
                        base: setupMovesText,
                        moves: tokenizeMoves(algMovesText),
                        autoPlay: true,
                      }))
                    }
                    aria-label="Play solution on cube"
                    title="Play solution on cube"
                    className="sm-scramble-icon-btn shrink-0"
                  >
                    <Play className="sm-icon" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={restartAttempt}
                  className="t-btn-primary w-full py-2.5 px-4 text-sm font-semibold cursor-pointer"
                >
                  Start next attempt
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onReveal}
                className="t-well-btn w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Show Solution
              </button>
            )}

            <p className="hidden md:block text-[11px] text-center t-muted">
              Shortcuts: 1 / Enter Correct · 2 Incorrect · 3 Solution
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
