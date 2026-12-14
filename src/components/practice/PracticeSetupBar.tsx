import {ChevronLeft, ChevronRight, Copy, EyeOff, Pause, Play, RotateCcw} from 'lucide-react';

export interface PracticeSetupBarProps {
  strictBlind: boolean;
  setupMovesText: string;
  hasMoves: boolean;
  moveIndex: number;
  totalMoves: number;
  playing: boolean;
  speed: number;
  assisted: boolean;
  onStepBack: () => void;
  onPlayOrLoadSetup: () => void;
  onStepForward: () => void;
  onNextSpeed: () => void;
  onReplaySequence: () => void;
  onCopyText: (text: string) => void;
}

export function PracticeSetupBar({
  strictBlind,
  setupMovesText,
  hasMoves,
  moveIndex,
  totalMoves,
  playing,
  speed,
  assisted,
  onStepBack,
  onPlayOrLoadSetup,
  onStepForward,
  onNextSpeed,
  onReplaySequence,
  onCopyText,
}: PracticeSetupBarProps) {
  return (
    <section className="t-card pr-setup-top" aria-label="Setup algorithm">
      {strictBlind ? (
        <div className="t-well px-4 py-3 flex items-center justify-center gap-2 text-xs font-medium t-muted min-h-[44px]">
          <EyeOff className="w-4 h-4 t-accent shrink-0" aria-hidden="true" />
          <span>Blind recognition active — setup notation hidden</span>
        </div>
      ) : (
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
              disabled={hasMoves && moveIndex >= totalMoves}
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
      )}
    </section>
  );
}
