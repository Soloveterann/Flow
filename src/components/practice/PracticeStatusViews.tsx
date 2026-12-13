import {Play} from 'lucide-react';
import type {SlotName} from '../../types';

export interface PracticeCompleteViewProps {
  attempts: number;
  correct: number;
  incorrect: number;
  reveals: number;
  completedAt?: string | null;
  onNewJourney: () => void;
}

export function PracticeCompleteView({
  attempts,
  correct,
  incorrect,
  reveals,
  completedAt,
  onNewJourney,
}: PracticeCompleteViewProps) {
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
          {completedAt ? new Date(completedAt).toLocaleDateString() : 'today'}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            ['Attempts', attempts],
            ['Correct', correct],
            ['Mistakes', incorrect],
            ['Solutions revealed', reveals],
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
        className="t-btn-primary px-5 min-h-[44px] text-sm font-semibold cursor-pointer"
      >
        Practice Again
      </button>
    </section>
  );
}

export interface PracticePausedViewProps {
  caseNo: number;
  activeSlot: SlotName;
  onResume: () => void;
  onEndSession: () => void;
}

export function PracticePausedView({caseNo, activeSlot, onResume, onEndSession}: PracticePausedViewProps) {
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
            className="t-btn-primary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-sm font-semibold cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Resume
          </button>
          <button
            type="button"
            onClick={onEndSession}
            className="t-btn-secondary px-4 min-h-[44px] text-sm font-medium cursor-pointer"
          >
            End session
          </button>
        </div>
      </section>
    </div>
  );
}
