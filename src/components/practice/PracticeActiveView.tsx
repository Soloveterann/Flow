import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {SLOTS} from '../../data/slots';
import type {
  CrossColor,
  CubeSequence,
  MaskingMode,
  PracticeOrder,
  SlotBadgeInfo,
  SlotName,
  StageStepRequest,
  TimingBreakdown,
} from '../../types';
import {CubeStage} from '../CubeStage';
import {StackmatTimer} from '../StackmatTimer';

export interface PracticeActiveViewProps {
  caseNo: number;
  activeSlot: SlotName;
  auf: string;
  isReview: boolean;
  isBackOnly: boolean;
  order: PracticeOrder;
  masteredSlotsCount: number;
  allowedSlotsCount: number;
  streak: number;
  assisted: boolean;
  timerEnabled: boolean;
  timerReset: number;
  onStopTiming: (ms: number, split?: TimingBreakdown) => void;
  onResetTiming: () => void;
  setupMovesText: string;
  algMovesText: string;
  sequence: CubeSequence;
  moveIndex: number;
  playing: boolean;
  speed: number;
  stepRequest: StageStepRequest | null;
  toggleSignal: number;
  crossColor: CrossColor;
  maskingMode: MaskingMode;
  slotBadges: Partial<Record<SlotName, SlotBadgeInfo>>;
  gradeFlash: {id: number; ok: boolean} | null;
  onPause: () => void;
  onPlayOrLoadSetup: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onNextSpeed: () => void;
  onReplaySequence: () => void;
  onCopyText: (text: string) => void;
  onVisitSlot: (slotIndex: number) => void;
  onStepSlot: (dir: -1 | 1) => void;
  onRestartAttempt: () => void;
  onGradeAttempt: (ok: boolean) => void;
  onReveal: () => void;
  onPlaySolution: () => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onIndexChange: (index: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onKeyboardStep: (dir: -1 | 1) => void;
  onKeyboardTogglePlay: () => void;
}

export function PracticeActiveView({
  caseNo,
  activeSlot,
  auf,
  isReview,
  isBackOnly,
  order,
  masteredSlotsCount,
  allowedSlotsCount,
  streak,
  assisted,
  timerEnabled,
  timerReset,
  onStopTiming,
  onResetTiming,
  setupMovesText,
  algMovesText,
  sequence,
  moveIndex,
  playing,
  speed,
  stepRequest,
  toggleSignal,
  crossColor,
  maskingMode,
  slotBadges,
  gradeFlash,
  onPause,
  onPlayOrLoadSetup,
  onStepBack,
  onStepForward,
  onNextSpeed,
  onReplaySequence,
  onCopyText,
  onVisitSlot,
  onStepSlot,
  onRestartAttempt,
  onGradeAttempt,
  onReveal,
  onPlaySolution,
  onChangeMasking,
  onChangeCrossColor,
  onIndexChange,
  onPlayingChange,
  onKeyboardStep,
  onKeyboardTogglePlay,
}: PracticeActiveViewProps) {
  const hasMoves = sequence.moves.length > 0;

  return (
    <div className="pr-active-screen">
      <div className="pr-active-head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="ll-h1 t-canvas-title">F2L-{caseNo}</h1>
            <span className="text-xs font-medium t-canvas-muted tabular-nums">
              {isReview ? 'Review · ' : ''}
              {isBackOnly ? 'Back Slots · ' : ''}
              Case {caseNo}/41 · {order === 'fixed' ? 'Fixed order' : 'Random order'}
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
          className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-medium cursor-pointer shrink-0"
        >
          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          Pause / Exit
        </button>
      </div>

      <section className="t-card pr-setup-top" aria-label="Setup algorithm">
        <div className="t-well sm-recessed sm-scramble-bar pr-scramble-bar">
          <div className="pr-bar-cluster pr-bar-left">
            <button
              type="button"
              disabled={!hasMoves || moveIndex <= 0}
              onClick={onStepBack}
              aria-label="Previous move"
              title="Previous move"
              className="sm-scramble-icon-btn"
            >
              <ChevronLeft className="sm-icon" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onPlayOrLoadSetup}
              aria-label={playing ? 'Pause' : hasMoves ? 'Play' : 'Play setup on cube'}
              title={playing ? 'Pause' : hasMoves ? 'Play' : 'Play setup on cube'}
              className="sm-scramble-icon-btn"
            >
              {playing ? <Pause className="sm-icon" aria-hidden="true" /> : <Play className="sm-icon" aria-hidden="true" />}
            </button>
            <button
              type="button"
              disabled={hasMoves && moveIndex >= sequence.moves.length}
              onClick={onStepForward}
              aria-label="Next move"
              title="Next move"
              className="sm-scramble-icon-btn"
            >
              <ChevronRight className="sm-icon" aria-hidden="true" />
            </button>
          </div>

          <p className="sm-scramble-text" aria-live="polite" aria-label="Current setup algorithm">
            {setupMovesText || 'Not supplied'}
          </p>

          <div className="pr-bar-cluster pr-bar-right">
            <button
              type="button"
              onClick={onNextSpeed}
              aria-label={`Playback speed ${speed}×, tap to change`}
              title={`Playback speed (${speed}×)`}
              className="sm-scramble-icon-btn pr-bar-speed"
            >
              {speed}×
            </button>
            <button
              type="button"
              onClick={onReplaySequence}
              aria-label={assisted ? 'Replay solution on cube' : 'Replay setup on cube'}
              title={assisted ? 'Replay solution on cube' : 'Replay setup on cube'}
              className="sm-scramble-icon-btn"
            >
              <RotateCcw className="sm-icon" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onCopyText(setupMovesText)}
              aria-label="Copy setup algorithm"
              title="Copy setup algorithm"
              className="sm-scramble-icon-btn"
            >
              <Copy className="sm-icon" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="pr-grid">
        <div className="pr-left-col">
          <section className="t-card pr-stage-card">
            <CubeStage
              activeSlot={activeSlot}
              crossColor={crossColor}
              maskingMode={maskingMode}
              sequence={sequence}
              onSelectSlot={sName => {
                const idx = SLOTS.indexOf(sName);
                if (idx >= 0) onVisitSlot(idx);
              }}
              slotBadges={slotBadges}
              onIndexChange={onIndexChange}
              onPlayingChange={onPlayingChange}
              stepRequest={stepRequest}
              togglePlayRequest={toggleSignal}
              speed={speed}
              onChangeMasking={onChangeMasking}
              onChangeCrossColor={onChangeCrossColor}
              disableSpacePlay={timerEnabled}
              onKeyboardStep={onKeyboardStep}
              onKeyboardTogglePlay={onKeyboardTogglePlay}
            />
          </section>
        </div>

        <section className="t-card pr-drill-card">
          <div className="pr-slot-nav">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepSlot(-1)}
                className="t-well-btn inline-flex items-center gap-1 px-3 min-h-[44px] text-xs font-medium cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev slot
              </button>
              <button
                type="button"
                onClick={() => onStepSlot(1)}
                className="t-well-btn inline-flex items-center gap-1 px-3 min-h-[44px] text-xs font-medium cursor-pointer"
              >
                Next slot
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={onRestartAttempt}
              className="t-well-btn inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restart
            </button>
          </div>

          {timerEnabled && (
            <StackmatTimer
              resetSignal={timerReset}
              splitMode={false}
              onStopTiming={onStopTiming}
              onResetTiming={onResetTiming}
            />
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium t-text">Consecutive correct</span>
              <span className="font-mono tabular-nums t-muted">
                {streak}/3 · {masteredSlotsCount}/{allowedSlotsCount} slots mastered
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
                disabled={assisted}
                onClick={() => onGradeAttempt(true)}
                title={assisted ? 'Start a new attempt first' : 'Mark attempt correct (1 or Enter)'}
                className="fx-grade fx-grade-ok inline-flex items-center justify-center gap-1.5 min-h-[48px] py-2.5 px-4 text-sm font-semibold cursor-pointer"
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                Correct
              </button>
              <button
                type="button"
                onClick={() => onGradeAttempt(false)}
                title="Mark attempt incorrect (2)"
                className="fx-grade fx-grade-bad inline-flex items-center justify-center gap-1.5 min-h-[48px] py-2.5 px-4 text-sm font-semibold cursor-pointer"
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Incorrect
              </button>
            </div>

            {assisted ? (
              <div className="space-y-3 pt-3 border-t t-divider">
                <p className="t-warn-banner px-3 py-2 text-xs font-medium t-text-warn">
                  Solution viewed — start the next attempt to score.
                </p>
                <div className="t-well px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-medium t-text break-words min-w-0">{algMovesText}</span>
                  <button
                    type="button"
                    onClick={onPlaySolution}
                    aria-label="Play solution on cube"
                    title="Play solution on cube"
                    className="sm-scramble-icon-btn shrink-0"
                  >
                    <Play className="sm-icon" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onRestartAttempt}
                  className="t-btn-primary w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold cursor-pointer"
                >
                  Start next attempt
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onReveal}
                className="t-well-btn w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-4 text-xs font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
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
