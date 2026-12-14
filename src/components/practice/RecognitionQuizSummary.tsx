import {CheckCircle2, RotateCcw, Target, Trophy, XCircle} from 'lucide-react';
import {getCaseByNumber} from '../../data/cases';
import {formatLatencySec, type FlashcardAttemptRecord, type FlashcardSummary} from '../../domain/flashcard';

export interface RecognitionQuizSummaryProps {
  summary: FlashcardSummary;
  records: FlashcardAttemptRecord[];
  overallPbMs: number | null;
  onPlayAgain: () => void;
  onDrillMissed: (cases: number[]) => void;
  onBackToLobby: () => void;
}

export function RecognitionQuizSummary({
  summary,
  records,
  overallPbMs,
  onPlayAgain,
  onDrillMissed,
  onBackToLobby,
}: RecognitionQuizSummaryProps) {
  const sec = Math.max(1, Math.round(summary.durationMs / 1000));
  const durationLabel = sec >= 60 ? `${Math.floor(sec / 60)}m ${sec % 60}s` : `${sec}s`;

  return (
    <div className="pr-lobby">
      <div className="pr-lobby-head">
        <div className="min-w-0">
          <h1 className="ll-h1 t-canvas-title">Recognition Complete</h1>
          <p className="text-xs sm:text-sm t-canvas-muted mt-0.5 tabular-nums">
            {summary.attempts} card{summary.attempts === 1 ? '' : 's'} · Completed in {durationLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLobby}
          className="t-btn-secondary px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
        >
          Back to Drills
        </button>
      </div>

      <section className="t-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold t-accent">Flashcard Summary</p>
            <h2 className="text-lg sm:text-xl font-extrabold t-text tabular-nums">
              {summary.accuracyPct}% recognition accuracy
            </h2>
            <p className="text-xs t-muted tabular-nums">
              {summary.correct} of {summary.attempts} spotted on first pick · All-time PB{' '}
              {formatLatencySec(overallPbMs)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary.missedCases.length > 0 && (
              <button
                type="button"
                onClick={() => onDrillMissed(summary.missedCases)}
                className="t-btn-primary fx-shine inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Drill {summary.missedCases.length} Missed Case{summary.missedCases.length === 1 ? '' : 's'}
              </button>
            )}
            <button
              type="button"
              onClick={onPlayAgain}
              className={`${
                summary.missedCases.length === 0 ? 't-btn-primary fx-shine' : 't-btn-secondary'
              } inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Play Again
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="t-well p-3.5">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">{summary.accuracyPct}%</div>
            <div className="text-[11px] t-muted">Accuracy</div>
          </div>
          <div className="t-well p-3.5">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {summary.correct}/{summary.attempts}
            </div>
            <div className="text-[11px] t-muted">Spotted</div>
          </div>
          <div className="t-well p-3.5">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 t-accent" aria-hidden="true" />
              {formatLatencySec(summary.roundPbMs)}
            </div>
            <div className="text-[11px] t-muted">Round PB</div>
          </div>
          <div className="t-well p-3.5">
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">
              {formatLatencySec(summary.ao5Ms)}
            </div>
            <div className="text-[11px] t-muted">Rolling Ao5</div>
          </div>
        </div>

        {records.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t t-divider">
            <h3 className="text-xs font-semibold t-muted">Card Log</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {records.map((rec, idx) => {
                const info = getCaseByNumber(rec.caseNo);
                return (
                  <div
                    key={`${rec.caseNo}-${idx}`}
                    className="t-well px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {rec.correct ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-mono font-bold t-text tabular-nums">F2L-{rec.caseNo}</span>
                      <span className="t-muted truncate">{info.group}</span>
                    </div>
                    <span className="font-mono tabular-nums shrink-0 t-text">
                      {formatLatencySec(rec.reactionMs)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
