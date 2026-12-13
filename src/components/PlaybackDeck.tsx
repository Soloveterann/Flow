import {ChevronLeft, ChevronRight, Pause, Play, RotateCcw} from 'lucide-react';
import {chunkMoveTriggers, countMoveMetrics} from '../domain/cube';
import type {MoveTriggerChunk} from '../types';

const TRIGGER_UNDERLINE_CLASS: Record<MoveTriggerChunk['kind'], string> = {
  sexy: 'border-b-2 border-emerald-500/50',
  sledge: 'border-b-2 border-amber-500/50',
  setup: 'border-b-2 border-sky-500/40',
  insert: 'border-b-2 border-indigo-500/50',
  move: '',
};

const TRIGGER_LABEL_CLASS: Record<MoveTriggerChunk['kind'], string> = {
  sexy: 'text-emerald-600 dark:text-emerald-300',
  sledge: 'text-amber-600 dark:text-amber-300',
  setup: 'text-sky-600 dark:text-sky-300',
  insert: 'text-indigo-600 dark:text-indigo-300',
  move: 't-muted',
};

export interface PlaybackDeckProps {
  moves: string[];
  currentIndex: number;
  isPlaying: boolean;
  speed: number;
  onSpeedChange: (speed: number) => void;
  onTogglePlay: () => void;
  onStep: (dir: -1 | 1) => void;
  onReplay: () => void;
  onJumpToIndex: (index: number) => void;
  primaryTrigger?: {label: string; onClick: () => void};
  secondaryTrigger?: {label: string; onClick: () => void};
  hideMoveNotation?: boolean;
  showTriggerChunks?: boolean;
}

export function PlaybackDeck({
  moves,
  currentIndex,
  isPlaying,
  speed,
  onSpeedChange,
  onTogglePlay,
  onStep,
  onReplay,
  onJumpToIndex,
  primaryTrigger,
  secondaryTrigger,
  hideMoveNotation = false,
  showTriggerChunks = false,
}: PlaybackDeckProps) {
  const chunks = showTriggerChunks ? chunkMoveTriggers(moves) : [];
  const metrics = countMoveMetrics(moves);
  const triggerCount = chunks.filter(c => c.kind !== 'move').length;

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {(primaryTrigger || secondaryTrigger) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {primaryTrigger && (
                <button
                  type="button"
                  onClick={primaryTrigger.onClick}
                  className="t-btn-primary px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {primaryTrigger.label}
                </button>
              )}
              {secondaryTrigger && (
                <button
                  type="button"
                  onClick={secondaryTrigger.onClick}
                  className="t-btn-secondary px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {secondaryTrigger.label}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <label className="flex items-center gap-1.5 text-xs t-muted">
                <span>Speed</span>
                <select
                  value={String(speed)}
                  onChange={ev => onSpeedChange(Number(ev.target.value) || 1)}
                  className="t-input px-2 py-1 text-xs font-mono"
                >
                  <option value="0.5">0.5×</option>
                  <option value="1">1×</option>
                  <option value="1.5">1.5×</option>
                  <option value="2">2×</option>
                </select>
              </label>
              <span className="text-xs font-mono tabular-nums t-muted min-w-[40px] text-right">
                {currentIndex}/{moves.length}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStep(-1)}
              disabled={currentIndex <= 0}
              aria-label="Previous move"
              className="t-well-btn inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={moves.length === 0}
              className="t-btn-accent-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              disabled={currentIndex >= moves.length}
              aria-label="Next move"
              className="t-well-btn inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onReplay}
              disabled={moves.length === 0}
              title="Replay from start"
              aria-label="Replay sequence"
              className="t-well-btn inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>
          </div>

          {!primaryTrigger && !secondaryTrigger && (
            <div className="flex items-center gap-2 ml-auto">
              <label className="flex items-center gap-1.5 text-xs t-muted">
                <span>Speed</span>
                <select
                  value={String(speed)}
                  onChange={ev => onSpeedChange(Number(ev.target.value) || 1)}
                  className="t-input px-2 py-1 text-xs font-mono"
                >
                  <option value="0.5">0.5×</option>
                  <option value="1">1×</option>
                  <option value="1.5">1.5×</option>
                  <option value="2">2×</option>
                </select>
              </label>
              <span className="text-xs font-mono tabular-nums t-muted min-w-[40px] text-right">
                {currentIndex}/{moves.length}
              </span>
            </div>
          )}
        </div>
      </div>

      {!hideMoveNotation && moves.length > 0 && showTriggerChunks ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2.5 pt-1">
            {chunks.map(chunk => {
              const isNamed = chunk.kind !== 'move';
              const isActive = currentIndex - 1 >= chunk.startIndex && currentIndex - 1 <= chunk.endIndex;
              return (
                <div
                  key={chunk.id}
                  className={`inline-flex flex-col gap-1 pb-1 ${TRIGGER_UNDERLINE_CLASS[chunk.kind]}`}
                >
                  <div className="flex items-center gap-1">
                    {chunk.moves.map((mv, offset) => {
                      const idx = chunk.startIndex + offset;
                      const isCur = idx === currentIndex - 1;
                      const isDone = idx < currentIndex - 1;
                      return (
                        <button
                          key={`${idx}-${mv}`}
                          type="button"
                          onClick={() => onJumpToIndex(idx + 1)}
                          title={`Jump to step ${idx + 1}: ${mv}`}
                          className={`px-2 py-1 text-xs font-mono transition-colors cursor-pointer ${
                            isCur
                              ? 't-btn-accent-solid font-semibold'
                              : isDone
                                ? 't-btn-secondary font-medium'
                                : 't-well-btn'
                          }`}
                          style={{borderRadius: 'var(--t-radius-btn)'}}
                        >
                          {mv}
                        </button>
                      );
                    })}
                  </div>
                  {isNamed && (
                    <button
                      type="button"
                      onClick={() => onJumpToIndex(chunk.endIndex + 1)}
                      title={`Jump to end of ${chunk.label}`}
                      className={`text-left text-[10px] font-medium tracking-tight leading-none cursor-pointer hover:underline ${
                        isActive ? TRIGGER_LABEL_CLASS[chunk.kind] : 't-muted'
                      }`}
                    >
                      {chunk.label}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums t-muted">
            <span>{metrics.htm} HTM</span>
            <span aria-hidden="true">·</span>
            <span>{metrics.qtm} QTM</span>
            {triggerCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">
                  {triggerCount} fingertrick {triggerCount === 1 ? 'trigger' : 'triggers'} detected
                </span>
              </>
            )}
          </div>
        </div>
      ) : !hideMoveNotation && moves.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" role="list" aria-label="Move steps">
          {moves.map((mv, idx) => {
            const isCur = idx === currentIndex - 1;
            const isDone = idx < currentIndex - 1;
            return (
              <button
                key={`${idx}-${mv}`}
                type="button"
                onClick={() => onJumpToIndex(idx + 1)}
                title={`Jump to step ${idx + 1}: ${mv}`}
                className={`px-2 py-1 text-xs font-mono transition-colors cursor-pointer ${
                  isCur ? 't-btn-accent-solid font-semibold' : isDone ? 't-btn-secondary font-medium' : 't-well-btn'
                }`}
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                {mv}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
