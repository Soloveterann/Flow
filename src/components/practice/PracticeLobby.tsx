import type {ReactNode} from 'react';
import {RotateCcw, Shuffle, Timer} from 'lucide-react';
import type {PracticeOrder, PracticeSessionMode, SessionSummary, SlotName} from '../../types';

export interface PracticeLobbyProps {
  masteredCasesCount: number;
  learningCount: number;
  pickedCount: number;
  setupTab: 'drills' | 'picker';
  onChangeSetupTab: (tab: 'drills' | 'picker') => void;
  summary: SessionSummary | null;
  onStartSession: (mode: PracticeSessionMode, cases?: number[], allowedSlots?: SlotName[]) => void;
  onDismissSummary: () => void;
  order: PracticeOrder;
  onChangeOrder: (order: PracticeOrder) => void;
  timerEnabled: boolean;
  onToggleTimer: (enabled: boolean) => void;
  randomAuf: boolean;
  onToggleRandomAuf: (enabled: boolean) => void;
  thirdDrill: {
    title: string;
    desc: string;
    action: () => void;
  };
  customPickerNode: ReactNode;
}

export function PracticeLobby({
  masteredCasesCount,
  learningCount,
  pickedCount,
  setupTab,
  onChangeSetupTab,
  summary,
  onStartSession,
  onDismissSummary,
  order,
  onChangeOrder,
  timerEnabled,
  onToggleTimer,
  randomAuf,
  onToggleRandomAuf,
  thirdDrill,
  customPickerNode,
}: PracticeLobbyProps) {
  const summaryAcc = summary?.attempts ? Math.round((summary.correct / summary.attempts) * 100) : 0;
  const summarySec = summary ? Math.max(1, Math.round((summary.completedAt - summary.startedAt) / 1000)) : 0;
  const summaryDuration = summarySec >= 60 ? `${Math.floor(summarySec / 60)}m ${summarySec % 60}s` : `${summarySec}s`;

  return (
    <div className="pr-lobby">
      <div className="pr-lobby-head">
        <div className="min-w-0">
          <h1 className="ll-h1 t-canvas-title">Practice</h1>
          <p className="text-xs sm:text-sm t-canvas-muted mt-0.5 tabular-nums">
            {masteredCasesCount}/41 mastered · {learningCount} Learning · 3× streak to master slot
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Practice setup sections"
          className="t-well inline-flex items-center gap-1 p-1 self-start sm:self-auto"
          style={{borderRadius: 'var(--t-radius-btn)'}}
        >
          <button
            type="button"
            role="tab"
            aria-selected={setupTab === 'drills'}
            onClick={() => onChangeSetupTab('drills')}
            className={`px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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
            onClick={() => onChangeSetupTab('picker')}
            className={`px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              setupTab === 'picker' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
            }`}
            style={{borderRadius: 'var(--t-radius-btn)'}}
          >
            Custom Picker{pickedCount > 0 ? ` (${pickedCount})` : ''}
          </button>
        </div>
      </div>

      {summary && (
        <section className="t-card p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold t-accent">Session Complete</p>
              <h2 className="text-lg sm:text-xl font-extrabold t-text">
                {summary.cases.length === 1 ? `F2L-${summary.cases[0]} drilled` : `${summary.cases.length} cases drilled`}
              </h2>
              <p className="text-xs t-muted tabular-nums">
                Completed in {summaryDuration} · {summaryAcc}% accuracy
                {summary.allowedSlots?.length === 2 ? ' · Back slots (BL & BR)' : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onStartSession(summary.mode, summary.cases, summary.allowedSlots)}
                className="t-btn-primary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Practice Again
              </button>
              <button
                type="button"
                onClick={onDismissSummary}
                className="t-btn-secondary px-3.5 min-h-[44px] text-xs font-medium cursor-pointer"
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
              <div key={label} className="t-well p-3">
                <div className="text-base sm:text-lg font-bold font-mono tabular-nums t-text">{val}</div>
                <div className="text-[11px] t-muted">{label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {setupTab === 'drills' ? (
        <section className="t-card p-4 sm:p-5 space-y-4">
          <div className="t-well pr-options-strip">
            <div className="pr-opt-toggles">
              <button
                type="button"
                aria-pressed={timerEnabled}
                onClick={() => onToggleTimer(!timerEnabled)}
                className={`pr-opt-btn ${timerEnabled ? 't-btn-accent-soft' : 't-well-btn'}`}
              >
                <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Timer: {timerEnabled ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                aria-pressed={randomAuf}
                onClick={() => onToggleRandomAuf(!randomAuf)}
                className={`pr-opt-btn ${randomAuf ? 't-btn-accent-soft' : 't-well-btn'}`}
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Random AUF: {randomAuf ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="pr-opt-order">
              <span className="text-xs font-medium t-muted">Slot order</span>
              <div
                className="pr-order-seg"
                style={{backgroundColor: 'var(--t-surface-solid)', borderRadius: 'var(--t-radius-btn)'}}
              >
                {(['fixed', 'random'] as const).map(ord => {
                  const on = order === ord;
                  return (
                    <button
                      key={ord}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onChangeOrder(ord)}
                      className={`px-3 min-h-[44px] text-xs font-semibold capitalize transition-colors cursor-pointer ${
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onStartSession('random')}
              className="t-btn-primary fx-shine p-4 min-h-[82px] text-left cursor-pointer space-y-1 flex flex-col justify-center"
            >
              <div className="text-sm font-semibold">Smart Drill</div>
              <div className="text-xs opacity-85">Shuffle unmastered cases</div>
            </button>
            <button
              type="button"
              onClick={() => onStartSession('all', undefined, ['Back Left', 'Back Right'])}
              className="t-btn-secondary p-4 min-h-[82px] text-left cursor-pointer space-y-1 flex flex-col justify-center"
            >
              <div className="text-sm font-semibold">Back Slots</div>
              <div className="text-xs t-muted">BL &amp; BR angles only</div>
            </button>
            <button
              type="button"
              onClick={thirdDrill.action}
              className="t-btn-secondary p-4 min-h-[82px] text-left cursor-pointer space-y-1 flex flex-col justify-center"
            >
              <div className="text-sm font-semibold">{thirdDrill.title}</div>
              <div className="text-xs t-muted">{thirdDrill.desc}</div>
            </button>
          </div>
        </section>
      ) : (
        customPickerNode
      )}
    </div>
  );
}
