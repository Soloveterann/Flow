import {Check, RotateCcw, Timer, Trophy, X} from 'lucide-react';
import {
  formatLatencySec,
  type FlashcardAttemptRecord,
  type FlashcardChoice,
} from '../../domain/flashcard';

export interface QuizChoicesPanelProps {
  targetCaseNo: number;
  choices: FlashcardChoice[];
  fullAlg: string;
  picked: FlashcardAttemptRecord | null;
  liveMs: number;
  quizStreak: number;
  isLastFiniteCard: boolean;
  onChoose: (choice: FlashcardChoice) => void;
  onAdvance: () => void;
}

export function QuizChoicesPanel({
  targetCaseNo,
  choices,
  fullAlg,
  picked,
  liveMs,
  quizStreak,
  isLastFiniteCard,
  onChoose,
  onAdvance,
}: QuizChoicesPanelProps) {
  return (
    <section className="t-card pr-drill-card" aria-label="Case choices">
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b t-divider">
        <div className="flex items-center gap-2 text-xs font-medium t-text">
          <Timer className="w-4 h-4 t-accent" aria-hidden="true" />
          <span>Spot the F2L case</span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          {quizStreak > 0 && <span className="t-accent font-semibold">{quizStreak} streak</span>}
          <span className="font-bold t-text">
            {((picked ? picked.reactionMs : liveMs) / 1000).toFixed(2)}s
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {choices.map((choice, idx) => {
          const isTarget = choice.caseNo === targetCaseNo;
          const isChosen = picked?.pickedCase === choice.caseNo;
          let stateClass = 't-well-btn';
          if (picked) {
            if (isTarget) stateClass = 'fx-grade-ok';
            else if (isChosen && !isTarget) stateClass = 'fx-grade-bad';
          }

          return (
            <button
              key={choice.caseNo}
              type="button"
              disabled={!!picked}
              onClick={() => onChoose(choice)}
              className={`${stateClass} w-full px-3.5 py-3 min-h-[56px] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer`}
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              <div className="flex items-center gap-3 min-w-0">
                <kbd
                  className="t-card-solid px-2 py-1 text-[11px] font-mono font-bold t-muted shrink-0"
                  style={{borderRadius: '6px'}}
                >
                  {idx + 1}
                </kbd>
                <div className="min-w-0">
                  <div className="text-sm font-bold font-mono tabular-nums truncate">
                    F2L-{choice.caseNo}
                  </div>
                  <div className="text-xs opacity-80 truncate">
                    {picked && isTarget ? fullAlg : choice.group}
                  </div>
                </div>
              </div>
              {picked && isTarget && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              {picked && isChosen && !isTarget && <X className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {picked ? (
        <div className="space-y-3 pt-2 border-t t-divider">
          <div className="t-well px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {picked.correct ? (
                <Check className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
              ) : (
                <X className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
              )}
              <span className="font-semibold t-text truncate">
                {picked.correct
                  ? `Correct · ${formatLatencySec(picked.reactionMs)}`
                  : `Missed · Actually F2L-${targetCaseNo}`}
              </span>
            </div>
            {picked.isNewPb && (
              <span className="inline-flex items-center gap-1 font-mono font-bold t-accent shrink-0">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                New PB
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onAdvance}
            className="t-btn-primary w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {isLastFiniteCard ? 'View Quiz Summary' : 'Next Card'}
          </button>
        </div>
      ) : (
        <p className="hidden md:block text-center text-[11px] t-muted">
          Press keys 1–4 to pick · Enter or Space advances after answer
        </p>
      )}
    </section>
  );
}
