import type {RefObject} from 'react';
import {ChevronLeft, ChevronRight, Copy, Pause, Play, RotateCcw} from 'lucide-react';
import {AUF_OPTIONS, chunkMoveTriggers, countMoveMetrics} from '../../domain/cube';
import type {
  AppState,
  CrossColor,
  CubeSequence,
  MaskingMode,
  MoveTriggerChunk,
  SlotName,
  StageJumpRequest,
  StageStepRequest,
} from '../../types';
import {CubeStage} from '../CubeStage';

const SPEEDS = [0.5, 1, 1.5, 2] as const;

const TRIGGER_UNDERLINE_CLASS: Record<MoveTriggerChunk['kind'], string> = {
  sexy: 'pd-trig-sexy',
  sledge: 'pd-trig-sledge',
  setup: 'pd-trig-setup',
  insert: 'pd-trig-insert',
  move: 'pd-trig-move',
};

export interface CaseDetailPlayerProps {
  state: AppState;
  stageCardRef: RefObject<HTMLElement | null>;
  stageDockRef: RefObject<HTMLDivElement | null>;
  sequence: CubeSequence;
  moveIndex: number;
  playing: boolean;
  speed: number;
  mode: 'solve' | 'setup';
  auf: string;
  currentText: string;
  stepRequest: StageStepRequest | null;
  jumpRequest: StageJumpRequest | null;
  toggleSignal: number;
  onChangeSlot: (slot: SlotName) => void;
  onChangeIndex: (index: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onStep: (dir: -1 | 1) => void;
  onJumpToIndex: (index: number) => void;
  onTogglePlay: () => void;
  onReplay: () => void;
  onChangeSpeed: (nextSpeed: number) => void;
  onChangeMode: (mode: 'solve' | 'setup') => void;
  onChangeAuf: (auf: string) => void;
  onCopyText: (text: string) => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onPracticeCase: (caseNo: number) => void;
}

export function CaseDetailPlayer({
  state,
  stageCardRef,
  stageDockRef,
  sequence,
  moveIndex,
  playing,
  speed,
  mode,
  auf,
  currentText,
  stepRequest,
  jumpRequest,
  toggleSignal,
  onChangeSlot,
  onChangeIndex,
  onPlayingChange,
  onStep,
  onJumpToIndex,
  onTogglePlay,
  onReplay,
  onChangeSpeed,
  onChangeMode,
  onChangeAuf,
  onCopyText,
  onChangeMasking,
  onChangeCrossColor,
  onPracticeCase,
}: CaseDetailPlayerProps) {
  const moves = sequence.moves;
  const chunks = chunkMoveTriggers(moves);
  const counts = countMoveMetrics(moves);

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed as (typeof SPEEDS)[number]);
    onChangeSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
  };

  return (
    <section ref={stageCardRef} className="t-card cd-card cd-stage-card">
      <div ref={stageDockRef} className="t-card-solid cd-stage-dock">
        <CubeStage
          activeSlot={state.slot}
          crossColor={state.crossColor}
          maskingMode={state.maskingMode}
          sequence={sequence}
          onSelectSlot={onChangeSlot}
          onIndexChange={onChangeIndex}
          onPlayingChange={onPlayingChange}
          stepRequest={stepRequest}
          jumpRequest={jumpRequest}
          togglePlayRequest={toggleSignal}
          speed={speed}
          onChangeMasking={onChangeMasking}
          onChangeCrossColor={onChangeCrossColor}
          resetCameraSignal={state.caseNo}
          heightClass="cd-stage-height"
          onKeyboardStep={onStep}
          onKeyboardTogglePlay={onTogglePlay}
        />

        <div className="cd-transport">
          <button
            type="button"
            aria-label="Replay from start"
            title="Replay from start"
            disabled={moves.length === 0}
            onClick={onReplay}
            className="cd-icon-btn t-well-btn"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Previous move"
            title="Previous move"
            disabled={moveIndex <= 0}
            onClick={() => onStep(-1)}
            className="cd-icon-btn t-well-btn"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={moves.length === 0}
            aria-label={playing ? 'Pause' : 'Play'}
            title={playing ? 'Pause' : 'Play'}
            className="cd-play t-btn-accent-solid"
          >
            {playing ? <Pause className="w-5 h-5" aria-hidden="true" /> : <Play className="w-5 h-5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            aria-label="Next move"
            title="Next move"
            disabled={moveIndex >= moves.length}
            onClick={() => onStep(1)}
            className="cd-icon-btn t-well-btn"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={cycleSpeed}
            className="cd-speed t-well-btn"
            aria-label={`Playback speed ${speed}×, tap to change`}
            title="Playback speed"
          >
            {speed}×
          </button>
        </div>
      </div>

      <div className="t-card cd-player-details">
        <div className="cd-player-top">
          <div role="radiogroup" aria-label="Sequence to play" className="t-well cd-seg cd-mode">
            {([
              ['solve', 'Solve'],
              ['setup', 'Setup'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={mode === id}
                onClick={() => onChangeMode(id)}
                className={`cd-seg-btn ${mode === id ? 'is-on' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="cd-auf t-muted">
            <span>AUF</span>
            <select value={auf} onChange={ev => onChangeAuf(ev.target.value)} className="t-input cd-select">
              {AUF_OPTIONS.map(option => (
                <option key={option.label} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            aria-label={mode === 'setup' ? 'Copy setup' : 'Copy algorithm'}
            title={mode === 'setup' ? 'Copy setup' : 'Copy algorithm'}
            onClick={() => onCopyText(currentText)}
            className="cd-icon-btn cd-ghost"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="cd-moves" aria-label="Moves">
          {moves.length === 0 ? (
            <div className="t-well w-full px-3 py-2 text-center text-xs t-muted cd-empty">
              No turns needed — cube already matches this state.
            </div>
          ) : (
            chunks.map(chunk => (
              <div
                key={chunk.id}
                className={`cd-chunk ${TRIGGER_UNDERLINE_CLASS[chunk.kind]}`}
                title={chunk.kind !== 'move' ? chunk.label : undefined}
              >
                {chunk.moves.map((move, offset) => {
                  const index = chunk.startIndex + offset;
                  const stepState = index === moveIndex - 1 ? 'is-current' : index < moveIndex - 1 ? 'is-done' : '';
                  return (
                    <button
                      key={`${index}-${move}`}
                      type="button"
                      onClick={() => onJumpToIndex(index + 1)}
                      title={`Jump to step ${index + 1}: ${move}`}
                      className={`cd-move ${stepState}`}
                    >
                      {move}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <p className="cd-meta t-muted">
          {moveIndex}/{moves.length} · {counts.htm} {counts.htm === 1 ? 'move' : 'moves'}
          {mode === 'setup' ? ' · setup from solved' : ''}
        </p>
      </div>

      <div className="cd-practice-wrap">
        <button type="button" onClick={() => onPracticeCase(state.caseNo)} className="t-btn-primary cd-practice">
          <Play className="w-4 h-4" aria-hidden="true" />
          Practice this case
        </button>
      </div>
    </section>
  );
}
