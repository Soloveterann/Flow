import {useMemo, useState} from 'react';
import {Flame, Minus, Plus, SlidersHorizontal, Sparkles, Zap} from 'lucide-react';
import {getCaseByNumber} from '../data/cases';
import {
  clampDailyGoal,
  computeStreak,
  countsByDay,
  dayKey,
  DEFAULT_DAILY_GOAL,
  lastSevenDays,
  pickReviewCases,
} from '../domain/activity';
import {summarizeSrsQueue} from '../domain/srs';
import type {AppState} from '../types';
import {AnimNum} from './AnimNum';
import {CaseThumbnail} from './CaseThumbnail';
import {ProgressRing} from './ProgressRing';

export interface TodayPanelProps {
  state: AppState;
  onReview: (cases: number[]) => void;
  onOpenCase: (caseNo: number) => void;
  onChangeDailyGoal: (goal: number) => void;
}

const weekdayFmt = new Intl.DateTimeFormat(undefined, {weekday: 'narrow'});

/** Home "Today" panel: configurable daily goal ring, streak, 7-day sparkline and SM-2 smart review queue. */
export function TodayPanel({state, onReview, onOpenCase, onChangeDailyGoal}: TodayPanelProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const dailyGoal = clampDailyGoal(state.dailyGoal ?? DEFAULT_DAILY_GOAL);
  const counts = useMemo(() => countsByDay(state.history), [state.history]);
  const streak = useMemo(() => computeStreak(counts), [counts]);
  const week = useMemo(() => lastSevenDays(counts), [counts]);
  const srsQueue = useMemo(() => summarizeSrsQueue(state.srs || {}), [state.srs]);
  const review = useMemo(
    () => pickReviewCases(state.history, state.practice.mastered, 6, new Date(), state.srs || {}),
    [state.history, state.practice.mastered, state.srs],
  );

  const today = counts.get(dayKey(new Date())) ?? 0;
  const goalDone = today >= dailyGoal;
  const weekMax = Math.max(dailyGoal, ...week.map(d => d.count));
  const hasDue = srsQueue.dueSlots > 0;
  const hasMisses = review.some(r => r.misses > 0);

  return (
    <section className="t-card fx-today" aria-label="Today">
      <div className="space-y-3 min-w-0">
        <div className="fx-today-goal">
          <ProgressRing
            value={today / dailyGoal}
            size={108}
            stroke={9}
            label={`${today} of ${dailyGoal} reps today`}
            className={goalDone ? 'is-done' : ''}
          >
            <span className="fx-today-num t-text">
              <AnimNum value={today} />
            </span>
            <span className="fx-today-of t-muted">/{dailyGoal} reps</span>
          </ProgressRing>

          <div className="fx-today-meta">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] t-muted">Today</span>
              <button
                type="button"
                onClick={() => setEditingGoal(v => !v)}
                aria-expanded={editingGoal}
                aria-label="Adjust daily goal"
                className="t-well-btn inline-flex items-center gap-1 px-2.5 min-h-[32px] text-[11px] font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                <span>Goal: {dailyGoal}</span>
              </button>
            </div>
            <div className="text-lg font-bold t-text leading-tight">
              {goalDone ? 'Goal complete' : today === 0 ? 'Start your daily set' : `${dailyGoal - today} reps to go`}
            </div>

            <div className={`fx-streak${streak.current > 0 ? ' is-on' : ''}`}>
              <Flame className="fx-flame" aria-hidden="true" />
              <span className="font-semibold tabular-nums">
                {streak.current} day{streak.current === 1 ? '' : 's'}
              </span>
              <span className="t-muted">streak{streak.best > streak.current ? ` · best ${streak.best}` : ''}</span>
            </div>

            <div className="fx-spark" aria-label="Reps over the last 7 days">
              {week.map((d, i) => (
                <div key={d.key} className="fx-spark-col">
                  <div className="fx-spark-track">
                    <div
                      className={`fx-spark-bar${i === 6 ? ' is-today' : ''}`}
                      style={{
                        height: `${d.count ? Math.max(10, (d.count / weekMax) * 100) : 0}%`,
                        animationDelay: `${i * 20}ms`,
                      }}
                      title={`${d.count} reps`}
                    />
                  </div>
                  <span className="fx-spark-lbl t-muted">{weekdayFmt.format(d.date)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {editingGoal && (
          <div className="t-well p-3 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-medium t-text">Daily target</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[10, 20, 35, 50].map(preset => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={dailyGoal === preset}
                  onClick={() => onChangeDailyGoal(preset)}
                  className={`px-2.5 min-h-[36px] text-xs font-mono font-semibold cursor-pointer ${
                    dailyGoal === preset ? 't-btn-accent-soft' : 't-btn-secondary'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChangeDailyGoal(dailyGoal - 5)}
                disabled={dailyGoal <= 5}
                aria-label="Decrease daily goal by 5"
                className="t-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeDailyGoal(dailyGoal + 5)}
                disabled={dailyGoal >= 200}
                aria-label="Increase daily goal by 5"
                className="t-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="fx-review">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold t-text">
              <Sparkles className="w-4 h-4 t-accent" aria-hidden="true" />
              Smart review
            </div>
            <p className="text-xs t-muted mt-0.5">
              {hasDue
                ? `${srsQueue.dueSlots} SM-2 slot${srsQueue.dueSlots === 1 ? '' : 's'} due now across ${srsQueue.dueCases.length} case${srsQueue.dueCases.length === 1 ? '' : 's'}.`
                : hasMisses
                  ? 'Due queue clear · drilling recent misses next.'
                  : 'SM-2 queue · cases worth drilling next.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onReview(review.map(r => r.caseNo))}
            className="t-btn-primary fx-shine inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            Review {review.length}
          </button>
        </div>

        <div className="fx-review-row">
          {review.map((r, i) => {
            const info = getCaseByNumber(r.caseNo);
            return (
              <button
                key={r.caseNo}
                type="button"
                onClick={() => onOpenCase(r.caseNo)}
                className="t-well fx-review-chip cursor-pointer"
                style={{animationDelay: `${30 + i * 25}ms`}}
                title={`Open F2L-${r.caseNo}`}
              >
                <CaseThumbnail
                  caseNo={r.caseNo}
                  setup={info.slots['Front Right'].setup}
                  slot="Front Right"
                  crossColor={state.crossColor}
                  maskingMode={state.maskingMode}
                  className="w-11 h-11"
                />
                <span className="text-[11px] font-mono font-semibold t-text tabular-nums">F2L-{r.caseNo}</span>
                {r.dueSlots > 0 ? (
                  <span
                    className="fx-review-miss"
                    style={{backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-contrast)'}}
                  >
                    {r.dueSlots} due
                  </span>
                ) : r.misses > 0 ? (
                  <span className="fx-review-miss">
                    {r.misses} miss{r.misses === 1 ? '' : 'es'}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
