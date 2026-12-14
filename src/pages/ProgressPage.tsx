import {useMemo, useState} from 'react';
import {F2L_CASES} from '../data/cases';
import {makeSlotKey, SLOTS} from '../data/slots';
import type {AppState, SlotName, ToastState} from '../types';
import {CalendarClock, Flame, Share2, Target, Timer, Trophy, Zap} from 'lucide-react';
import {AnimNum} from '../components/AnimNum';
import {ActivityHeatmap} from '../components/ActivityHeatmap';
import {ProgressRing} from '../components/ProgressRing';
import {ShareCardModal} from '../components/ShareCardModal';
import {computeStreak, countsByDay} from '../domain/activity';
import {computeWcaAo5, formatLatencySec} from '../domain/flashcard';
import {summarizeSrsQueue} from '../domain/srs';

const SLOT_SHORT_LABELS: Record<SlotName, string> = {
  'Front Right': 'FR',
  'Front Left': 'FL',
  'Back Right': 'BR',
  'Back Left': 'BL',
};

export interface ProgressPageProps {
  state: AppState;
  onOpenCase: (caseNo: number) => void;
  onPracticeCases: (cases: number[]) => void;
  onPracticeSlot?: (slot: SlotName) => void;
  onOpenLookahead: () => void;
  onToast: (text: string, tone?: ToastState['tone']) => void;
}

export function ProgressPage({
  state,
  onOpenCase,
  onPracticeCases,
  onPracticeSlot,
  onOpenLookahead,
  onToast,
}: ProgressPageProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const mastered = state.practice.mastered || {};
  const casesMastered = F2L_CASES.filter(c => SLOTS.every(s => !!mastered[makeSlotKey(c.case, s)])).length;
  const slotsMastered = Object.keys(mastered).filter(k => mastered[k]).length;
  const attempts = state.attempts || 0;
  const correct = state.correct || 0;
  const accuracy = attempts ? Math.round((correct / attempts) * 100) : null;
  const elapsed = useMemo(() => {
    const fromHistory = (state.history || [])
      .map(h => h.durationMs)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    return fromHistory.length ? fromHistory : state.elapsed || [];
  }, [state.history, state.elapsed]);
  const avgSec = elapsed.length ? (elapsed.reduce((sum, v) => sum + v, 0) / elapsed.length / 1000).toFixed(2) : null;
  const bestSec = elapsed.length ? (Math.min(...elapsed) / 1000).toFixed(2) : null;
  const history = state.history || [];
  const dayCounts = useMemo(() => countsByDay(history), [history]);
  const streak = useMemo(() => computeStreak(dayCounts), [dayCounts]);
  const activeDays = dayCounts.size;
  const srsQueue = useMemo(() => summarizeSrsQueue(state.srs || {}), [state.srs]);
  const [heatWeeks] = useState(() => (typeof window !== 'undefined' && window.innerWidth >= 900 ? 34 : 16));

  const timedRows = useMemo(() => {
    const map = new Map<number, {totals: number[]}>();
    for (const item of history) {
      if (typeof item.durationMs !== 'number') continue;
      let entry = map.get(item.case);
      if (!entry) {
        entry = {totals: []};
        map.set(item.case, entry);
      }
      entry.totals.push(item.durationMs);
    }
    const rows: Array<{caseNo: number; timedCount: number; avgTotalMs: number}> = [];
    for (const [caseNo, entry] of map.entries()) {
      const avgTotalMs = entry.totals.reduce((s, v) => s + v, 0) / entry.totals.length;
      rows.push({caseNo, timedCount: entry.totals.length, avgTotalMs});
    }
    return rows.sort((x, y) => y.avgTotalMs - x.avgTotalMs || x.caseNo - y.caseNo);
  }, [history]);

  const maxMs = useMemo(
    () => (timedRows.length ? Math.max(400, ...timedRows.map(x => x.avgTotalMs)) : 1000),
    [timedRows],
  );

  const slotStats = useMemo(
    () =>
      SLOTS.map(slot => {
        const count = F2L_CASES.filter(c => !!mastered[makeSlotKey(c.case, slot)]).length;
        return {slot, count, pct: Math.round((count / F2L_CASES.length) * 100)};
      }),
    [mastered],
  );

  const isBlank = attempts === 0 && slotsMastered === 0;

  return (
    <div className="pr-shell pg-screen">
      <div className="pr-head">
        <div className="min-w-0">
          <h1 className="ll-h1 t-canvas-title">Progress</h1>
          <p className="text-xs sm:text-sm t-canvas-muted mt-0.5 tabular-nums">
            {casesMastered}/41 cases · {slotsMastered}/164 slots mastered
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            Share Card
          </button>
          {isBlank && (
            <button
              type="button"
              onClick={onOpenLookahead}
              className="t-btn-primary px-4 min-h-[44px] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Start Practice
            </button>
          )}
        </div>
      </div>

      <section className="t-card fx-pr-hero">
        <ProgressRing
          value={slotsMastered / 164}
          size={148}
          stroke={11}
          label={`${slotsMastered} of 164 slots mastered`}
        >
          <span className="fx-pr-pct t-text">
            <AnimNum value={Math.round((slotsMastered / 164) * 100)} suffix="%" />
          </span>
          <span className="text-[11px] t-muted font-mono tabular-nums">{slotsMastered}/164 slots</span>
        </ProgressRing>

        <div className="fx-pr-stats">
          <div className="fx-stat">
            <Trophy className="fx-stat-ico" aria-hidden="true" />
            <div className="fx-stat-val t-text">
              <AnimNum value={casesMastered} />
              <span className="t-muted text-sm font-medium">/41</span>
            </div>
            <div className="fx-stat-lbl t-muted">Cases mastered</div>
          </div>
          <div className="fx-stat">
            <Target className="fx-stat-ico" aria-hidden="true" />
            <div className="fx-stat-val t-text">
              {accuracy === null ? (
                <span className="text-base sm:text-lg font-bold tracking-normal t-muted">No data</span>
              ) : (
                <AnimNum value={accuracy} suffix="%" />
              )}
            </div>
            <div className="fx-stat-lbl t-muted">
              {attempts > 0 ? `Accuracy · ${correct}/${attempts}` : 'Accuracy'}
            </div>
          </div>
          <div className={`fx-stat${streak.current > 0 ? ' fx-streak is-on' : ''}`}>
            <Flame className="fx-stat-ico fx-flame" aria-hidden="true" />
            <div className="fx-stat-val t-text">
              <AnimNum value={streak.current} />
              <span className="t-muted text-sm font-medium"> d</span>
            </div>
            <div className="fx-stat-lbl t-muted">Streak · best {streak.best}</div>
          </div>
          <div className="fx-stat">
            <Timer className="fx-stat-ico" aria-hidden="true" />
            <div className="fx-stat-val t-text">
              {avgSec ? (
                <AnimNum value={Number(avgSec)} decimals={2} suffix="s" />
              ) : (
                <span className="text-base sm:text-lg font-bold tracking-normal t-muted">Untimed</span>
              )}
            </div>
            <div className="fx-stat-lbl t-muted">
              {bestSec ? `Avg · best ${bestSec}s` : 'Avg solve time'}
            </div>
          </div>
        </div>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold t-text">Practice activity</h2>
          <span className="text-xs t-muted tabular-nums">
            {history.length} reps · {activeDays} active day{activeDays === 1 ? '' : 's'}
          </span>
        </div>
        <ActivityHeatmap counts={dayCounts} weeks={heatWeeks} />
        <div className="t-well px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <CalendarClock className="w-4 h-4 t-accent shrink-0" aria-hidden="true" />
            <span className="t-text font-medium tabular-nums">
              {srsQueue.dueSlots > 0
                ? `${srsQueue.dueSlots} slot${srsQueue.dueSlots === 1 ? '' : 's'} due now across ${srsQueue.dueCases.length} case${srsQueue.dueCases.length === 1 ? '' : 's'}`
                : srsQueue.trackedSlots > 0
                  ? `${srsQueue.trackedSlots} slots scheduled in SM-2 · all caught up today`
                  : 'Complete practice attempts to build your SM-2 review schedule'}
            </span>
          </div>
          {srsQueue.dueCases.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeCases(srsQueue.dueCases)}
              className="t-btn-accent-soft px-3 min-h-[36px] text-xs font-semibold cursor-pointer shrink-0"
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              Drill Due Cases
            </button>
          )}
        </div>
      </section>

      <section className="pr-slots" aria-label="Mastery by slot angle">
        {slotStats.map(({slot, count, pct}) => (
          <button
            key={slot}
            type="button"
            onClick={() => (onPracticeSlot ? onPracticeSlot(slot) : onOpenLookahead())}
            title={`Drill ${slot} slot`}
            className="t-card t-card-interactive pr-slot-btn min-h-[44px]"
          >
            <div className="pr-slot-top">
              <span className="text-xs font-semibold t-text whitespace-nowrap">{slot}</span>
              <span className="text-xs font-mono font-semibold tabular-nums t-muted">{count}/41</span>
            </div>
            <div className="pr-slot-track">
              <div className="pr-slot-fill" style={{width: `${pct}%`}} />
            </div>
          </button>
        ))}
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold t-text inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4 t-accent" aria-hidden="true" />
              <span>Recognition flashcard speed</span>
            </h2>
            <p className="text-xs t-muted tabular-nums">
              {state.recognitionStats.totalAnswered > 0
                ? `${state.recognitionStats.totalCorrect}/${state.recognitionStats.totalAnswered} spotted · WCA trimmed Ao5`
                : 'Spot F2L cases in the Practice Recognition Quiz to record PB and Ao5'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLookahead}
            className="t-btn-secondary px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Open Recognition Quiz
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="t-well p-3">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {state.recognitionStats.totalAnswered > 0
                ? `${Math.round((state.recognitionStats.totalCorrect / state.recognitionStats.totalAnswered) * 100)}%`
                : 'No data'}
            </div>
            <div className="text-[11px] t-muted">Quiz accuracy</div>
          </div>
          <div className="t-well p-3">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {formatLatencySec(state.recognitionStats.bestReactionMs)}
            </div>
            <div className="text-[11px] t-muted">Recognition PB</div>
          </div>
          <div className="t-well p-3">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {formatLatencySec(computeWcaAo5(state.recognitionStats.recentReactionsMs))}
            </div>
            <div className="text-[11px] t-muted">Rolling Ao5</div>
          </div>
          <div className="t-well p-3">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {Object.keys(state.recognitionStats.caseBestMs || {}).length}/41
            </div>
            <div className="text-[11px] t-muted">Cases benchmarked</div>
          </div>
        </div>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold t-text">Case mastery matrix</h2>
          <span className="text-xs t-muted">4 slots per case · tap any case to review</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2">
          {F2L_CASES.map((c, idx) => {
            const flags = SLOTS.map(s => !!mastered[makeSlotKey(c.case, s)]);
            const done = flags.filter(Boolean).length;
            const full = done === 4;
            return (
              <button
                key={c.case}
                type="button"
                onClick={() => onOpenCase(c.case)}
                aria-label={`F2L ${c.case}, ${done} of 4 slots mastered`}
                className={`fx-cell p-2.5 min-h-[48px] text-left transition-colors cursor-pointer ${
                  full ? 't-btn-accent-soft' : 't-well-btn'
                }`}
                style={{borderRadius: 'var(--t-radius-well)', animationDelay: `${Math.min(idx, 12) * 8}ms`}}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold font-mono tabular-nums">F2L-{c.case}</span>
                  <span className="text-[11px] font-mono tabular-nums t-muted">{done}/4</span>
                </div>
                <div className="pr-pips" aria-hidden="true">
                  {flags.map((on, slotIdx) => (
                    <span key={SLOT_SHORT_LABELS[SLOTS[slotIdx]]} className={`pr-pip${on ? ' on' : ''}`} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {timedRows.length > 0 ? (
        <section className="t-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold t-text">Slowest cases</h2>
              <p className="text-xs t-muted">Average time across timed solves</p>
            </div>
            <button
              type="button"
              onClick={() => onPracticeCases(timedRows.slice(0, 8).map(x => x.caseNo))}
              className="t-btn-primary px-4 min-h-[44px] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Practice Weak Cases
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {timedRows.slice(0, 8).map(row => {
              const totalPct = Math.round((row.avgTotalMs / maxMs) * 100);
              return (
                <button
                  key={row.caseNo}
                  type="button"
                  onClick={() => onOpenCase(row.caseNo)}
                  className="w-full text-left t-well p-3 min-h-[48px] space-y-1.5 hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono font-bold t-text tabular-nums">
                      F2L-{row.caseNo} <span className="font-normal t-muted">· {row.timedCount} timed</span>
                    </span>
                    <strong className="font-mono tabular-nums t-text">{(row.avgTotalMs / 1000).toFixed(2)}s</strong>
                  </div>
                  <div className="pr-bar-track">
                    <div className="pr-bar-exec" style={{width: `${totalPct}%`}} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="t-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full t-well inline-flex items-center justify-center shrink-0 t-muted">
              <Timer className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold t-text">Slowest cases</h2>
              <p className="text-xs t-muted leading-relaxed">
                Turn on Attempt Timer in Practice to benchmark solve speed and spot your slowest F2L cases.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLookahead}
            className="t-btn-secondary px-4 min-h-[44px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go to Practice
          </button>
        </section>
      )}

      <ShareCardModal
        open={shareOpen}
        state={state}
        onClose={() => setShareOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
