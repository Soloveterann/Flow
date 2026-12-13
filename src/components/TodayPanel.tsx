import {useMemo} from 'react';
import {Flame, Sparkles, Zap} from 'lucide-react';
import {computeStreak, countsByDay, DAILY_GOAL, dayKey, lastSevenDays, pickReviewCases} from '../domain/activity';
import type {AppState} from '../types';
import {AnimNum} from './AnimNum';
import {CaseThumbnail} from './CaseThumbnail';
import {ProgressRing} from './ProgressRing';
import {getCaseByNumber} from '../data/cases';

export interface TodayPanelProps {
  state: AppState;
  onReview: (cases: number[]) => void;
  onOpenCase: (caseNo: number) => void;
}

const weekdayFmt = new Intl.DateTimeFormat(undefined, {weekday: 'narrow'});

/** Home "Today" panel: daily goal ring, streak, 7-day sparkline and a smart review queue. */
export function TodayPanel({state, onReview, onOpenCase}: TodayPanelProps) {
  const counts = useMemo(() => countsByDay(state.history), [state.history]);
  const streak = useMemo(() => computeStreak(counts), [counts]);
  const week = useMemo(() => lastSevenDays(counts), [counts]);
  const review = useMemo(
    () => pickReviewCases(state.history, state.practice.mastered, 6),
    [state.history, state.practice.mastered],
  );

  const today = counts.get(dayKey(new Date())) ?? 0;
  const goalDone = today >= DAILY_GOAL;
  const weekMax = Math.max(DAILY_GOAL, ...week.map(d => d.count));
  const hasMisses = review.some(r => r.misses > 0);

  return (
    <section className="t-card fx-today" aria-label="Today">
      <div className="fx-today-goal">
        <ProgressRing
          value={today / DAILY_GOAL}
          size={108}
          stroke={9}
          label={`${today} of ${DAILY_GOAL} reps today`}
          className={goalDone ? 'is-done' : ''}
        >
          <span className="fx-today-num t-text">
            <AnimNum value={today} />
          </span>
          <span className="fx-today-of t-muted">/{DAILY_GOAL} reps</span>
        </ProgressRing>

        <div className="fx-today-meta">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] t-muted">Today</div>
          <div className="text-lg font-bold t-text leading-tight">
            {goalDone ? 'Goal complete' : today === 0 ? 'Start your daily set' : `${DAILY_GOAL - today} reps to go`}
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
                    style={{height: `${d.count ? Math.max(10, (d.count / weekMax) * 100) : 0}%`, animationDelay: `${i * 20}ms`}}
                    title={`${d.count} reps`}
                  />
                </div>
                <span className="fx-spark-lbl t-muted">{weekdayFmt.format(d.date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="fx-review">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold t-text">
              <Sparkles className="w-4 h-4 t-accent" aria-hidden="true" />
              Smart review
            </div>
            <p className="text-xs t-muted mt-0.5">
              {hasMisses ? 'Your shakiest cases, picked from recent misses.' : 'Cases worth drilling next.'}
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
                {r.misses > 0 ? <span className="fx-review-miss">{r.misses} miss{r.misses === 1 ? '' : 'es'}</span> : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
