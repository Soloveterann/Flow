import {useState} from 'react';
import {Zap} from 'lucide-react';
import {
  computeWcaAo5,
  formatLatencySec,
  type FlashcardConfig,
  type FlashcardDeckSource,
  type FlashcardExposureMs,
  type FlashcardRoundLength,
  type FlashcardSlotScope,
} from '../../domain/flashcard';
import type {RecognitionStats} from '../../types';

export interface FlashcardConfigPanelProps {
  learningCount: number;
  dueCasesCount: number;
  pickedCount: number;
  recognitionStats: RecognitionStats;
  onStartQuiz: (config: FlashcardConfig) => void;
  onClose: () => void;
}

export function FlashcardConfigPanel({
  learningCount,
  dueCasesCount,
  pickedCount,
  recognitionStats,
  onStartQuiz,
  onClose,
}: FlashcardConfigPanelProps) {
  const [source, setSource] = useState<FlashcardDeckSource>('all');
  const [exposureMs, setExposureMs] = useState<FlashcardExposureMs>(0);
  const [roundLength, setRoundLength] = useState<FlashcardRoundLength>(10);
  const [slotScope, setSlotScope] = useState<FlashcardSlotScope>('all');

  const ao5Ms = computeWcaAo5(recognitionStats.recentReactionsMs);
  const accPct =
    recognitionStats.totalAnswered > 0
      ? Math.round((recognitionStats.totalCorrect / recognitionStats.totalAnswered) * 100)
      : null;

  const sources: Array<{id: FlashcardDeckSource; label: string; count: number; disabled?: boolean}> = [
    {id: 'all', label: 'All 41', count: 41},
    {id: 'learning', label: 'Learning', count: learningCount, disabled: learningCount === 0},
    {id: 'due', label: 'SM-2 Due', count: dueCasesCount, disabled: dueCasesCount === 0},
    {id: 'picked', label: 'Picked', count: pickedCount, disabled: pickedCount === 0},
  ];

  const exposures: Array<{ms: FlashcardExposureMs; label: string}> = [
    {ms: 0, label: 'Always On'},
    {ms: 3000, label: '3.0s Flash'},
    {ms: 1500, label: '1.5s Flash'},
  ];

  const lengths: Array<{val: FlashcardRoundLength; label: string}> = [
    {val: 10, label: '10 Cards'},
    {val: 20, label: '20 Cards'},
    {val: 0, label: 'Endless'},
  ];

  const slotScopes: Array<{id: FlashcardSlotScope; label: string}> = [
    {id: 'all', label: 'All 4 Slots'},
    {id: 'back', label: 'Back Slots'},
  ];

  return (
    <div className="t-well p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold t-accent">
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Recognition Flashcards Setup</span>
          </div>
          <p className="text-xs t-muted tabular-nums">
            {recognitionStats.totalAnswered > 0
              ? `Accuracy ${accPct}% · PB ${formatLatencySec(recognitionStats.bestReactionMs)} · Ao5 ${formatLatencySec(ao5Ms)}`
              : 'Spot F2L cases from randomized slots and AUF angles to build instant recognition.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="t-well-btn px-3 min-h-[44px] text-xs font-medium cursor-pointer"
          >
            Hide
          </button>
          <button
            type="button"
            onClick={() => onStartQuiz({source, exposureMs, roundLength, slotScope})}
            className="t-btn-primary fx-shine px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            Start Recognition Quiz
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="space-y-1.5">
          <span className="font-semibold t-muted block">Deck Source</span>
          <div className="flex flex-wrap gap-1.5">
            {sources.map(opt => {
              const active = source === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.disabled}
                  aria-pressed={active}
                  onClick={() => setSource(opt.id)}
                  className={`px-2.5 min-h-[38px] text-xs font-semibold cursor-pointer ${
                    active ? 't-btn-accent-soft' : 't-card-solid t-text'
                  }`}
                  style={{borderRadius: 'var(--t-radius-btn)'}}
                >
                  {opt.label} ({opt.count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="font-semibold t-muted block">Cube Flash Window</span>
          <div className="flex flex-wrap gap-1.5">
            {exposures.map(opt => {
              const active = exposureMs === opt.ms;
              return (
                <button
                  key={opt.ms}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setExposureMs(opt.ms)}
                  className={`px-2.5 min-h-[38px] text-xs font-semibold cursor-pointer ${
                    active ? 't-btn-accent-soft' : 't-card-solid t-text'
                  }`}
                  style={{borderRadius: 'var(--t-radius-btn)'}}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="font-semibold t-muted block">Round Length</span>
          <div className="flex flex-wrap gap-1.5">
            {lengths.map(opt => {
              const active = roundLength === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoundLength(opt.val)}
                  className={`px-2.5 min-h-[38px] text-xs font-semibold cursor-pointer ${
                    active ? 't-btn-accent-soft' : 't-card-solid t-text'
                  }`}
                  style={{borderRadius: 'var(--t-radius-btn)'}}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="font-semibold t-muted block">Target Slots</span>
          <div className="flex flex-wrap gap-1.5">
            {slotScopes.map(opt => {
              const active = slotScope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSlotScope(opt.id)}
                  className={`px-2.5 min-h-[38px] text-xs font-semibold cursor-pointer ${
                    active ? 't-btn-accent-soft' : 't-card-solid t-text'
                  }`}
                  style={{borderRadius: 'var(--t-radius-btn)'}}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
