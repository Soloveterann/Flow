import {useState} from 'react';
import {Check, Undo2} from 'lucide-react';
import {useCubeStage} from '../hooks/useCubeStage';
import type {
  CrossColor,
  CubeSequence,
  MaskingMode,
  SlotBadgeInfo,
  SlotName,
  StageJumpRequest,
  StageStepRequest,
} from '../types';
import {CubeStageControls} from './CubeStageControls';
import {CubeStageErrorFallback} from './CubeStageErrorFallback';

const SLOT_BUTTON_POSITIONS: Array<{slot: SlotName; positionClass: string; alignClass: string}> = [
  {slot: 'Back Left', positionClass: 'top-1.5 left-1.5 sm:top-2 sm:left-2', alignClass: 'justify-start'},
  {slot: 'Back Right', positionClass: 'top-1.5 right-1.5 sm:top-2 sm:right-2', alignClass: 'justify-end'},
  {slot: 'Front Left', positionClass: 'bottom-1.5 left-1.5 sm:bottom-2 sm:left-2', alignClass: 'justify-start'},
  {slot: 'Front Right', positionClass: 'bottom-1.5 right-1.5 sm:bottom-2 sm:right-2', alignClass: 'justify-end'},
];

export interface CubeStageProps {
  activeSlot: SlotName;
  crossColor: CrossColor;
  maskingMode: MaskingMode;
  sequence: CubeSequence;
  onIndexChange?: (index: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  stepRequest?: StageStepRequest | null;
  jumpRequest?: StageJumpRequest | null;
  togglePlayRequest?: number;
  speed: number;
  heightClass?: string;
  onSelectSlot?: (slot: SlotName) => void;
  slotBadges?: Partial<Record<SlotName, SlotBadgeInfo>>;
  onChangeMasking?: (mode: MaskingMode) => void;
  onChangeCrossColor?: (color: CrossColor) => void;
  showMaskControls?: boolean;
  enableKeyboardMoves?: boolean;
  disableSpacePlay?: boolean;
  hideToolbarOnMobile?: boolean;
  resetCameraSignal?: number;
  onKeyboardStep?: (dir: -1 | 1) => void;
  onKeyboardTogglePlay?: () => void;
}

export function CubeStage({
  activeSlot,
  crossColor,
  maskingMode,
  sequence,
  onIndexChange,
  onPlayingChange,
  stepRequest,
  jumpRequest,
  togglePlayRequest,
  speed,
  heightClass = 'cd-stage-height',
  onSelectSlot,
  slotBadges,
  onChangeMasking,
  onChangeCrossColor,
  showMaskControls = true,
  enableKeyboardMoves = true,
  disableSpacePlay = false,
  hideToolbarOnMobile = false,
  resetCameraSignal,
  onKeyboardStep,
  onKeyboardTogglePlay,
}: CubeStageProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);

  const {
    containerRef,
    glError,
    isReady,
    isDragging,
    wideMoves,
    setWideMoves,
    manualMoves,
    setCameraPreset,
    undoLastManualMove,
    resetStageToCurrentStep,
    retryWebGl,
    onPointerDown,
    onPointerMove,
    onPointerEnd,
  } = useCubeStage({
    activeSlot,
    crossColor,
    maskingMode,
    sequence,
    onIndexChange,
    onPlayingChange,
    stepRequest,
    jumpRequest,
    togglePlayRequest,
    speed,
    enableKeyboardMoves,
    disableSpacePlay,
    resetCameraSignal,
    onKeyboardStep,
    onKeyboardTogglePlay,
  });

  return (
    <div className="space-y-3">
      <div
        className={`t-stage relative w-full ${heightClass} overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        aria-label="Interactive 3D Rubik's Cube. Drag to rotate or use keyboard move keys."
      >
        <div ref={containerRef} className="w-full h-full" />

        <CubeStageErrorFallback
          glError={glError}
          isReady={isReady}
          sequence={sequence}
          activeSlot={activeSlot}
          crossColor={crossColor}
          maskingMode={maskingMode}
          onRetry={retryWebGl}
        />

        {onSelectSlot ? (
          <>
            {SLOT_BUTTON_POSITIONS.map(({slot, positionClass, alignClass}) => {
              const selected = activeSlot === slot;
              const badge = slotBadges?.[slot];
              return (
                <button
                  key={slot}
                  type="button"
                  onPointerDown={ev => ev.stopPropagation()}
                  onClick={() => onSelectSlot(slot)}
                  aria-pressed={selected}
                  aria-label={`Select ${slot} slot${badge?.label ? ` (${badge.label})` : ''}`}
                  className={`cs-slot-hit absolute ${positionClass} z-10 ${alignClass}`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap transition-all select-none ${
                      selected ? 't-btn-accent-soft font-semibold shadow-sm' : 't-well-btn font-medium'
                    }`}
                    style={{
                      borderRadius: 'var(--t-radius-btn)',
                      border: selected
                        ? '1px solid color-mix(in srgb, var(--t-accent) 55%, transparent)'
                        : '1px solid var(--t-border-subtle)',
                      backdropFilter: 'blur(var(--t-glass-blur))',
                      WebkitBackdropFilter: 'blur(var(--t-glass-blur))',
                    }}
                  >
                    <span>{slot}</span>
                    {badge?.mastered ? (
                      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : badge?.label ? (
                      <span className="font-mono text-[10px] opacity-80 tabular-nums">{badge.label}</span>
                    ) : null}
                  </span>
                </button>
              );
            })}
            <div
              className="hidden sm:block pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[11px]"
              style={{color: 'var(--t-stage-muted)'}}
            >
              Drag to orbit
            </div>
          </>
        ) : (
          <div
            className="pointer-events-none absolute bottom-2.5 inset-x-3.5 flex items-center justify-between text-[11px]"
            style={{color: 'var(--t-stage-muted)'}}
          >
            <span>Drag to orbit</span>
            <span className="font-medium" style={{color: 'var(--t-stage-text)'}}>
              {activeSlot}
            </span>
          </div>
        )}
      </div>

      {manualMoves.length > 0 && (
        <div className="t-well flex items-center justify-between gap-2 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium t-muted shrink-0">Moves</span>
            <span className="font-mono t-text truncate">{manualMoves.join(' ')}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={undoLastManualMove}
              className="t-btn-secondary inline-flex items-center gap-1 px-3 min-h-[44px] text-xs font-medium cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={resetStageToCurrentStep}
              className="t-btn-secondary px-3 min-h-[44px] text-xs font-medium cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      <CubeStageControls
        hideToolbarOnMobile={hideToolbarOnMobile}
        toolsOpen={toolsOpen}
        onToggleTools={() => setToolsOpen(v => !v)}
        keysOpen={keysOpen}
        onToggleKeys={() => setKeysOpen(v => !v)}
        onCloseKeys={() => setKeysOpen(false)}
        showMaskControls={showMaskControls}
        maskingMode={maskingMode}
        onChangeMasking={onChangeMasking}
        crossColor={crossColor}
        onChangeCrossColor={onChangeCrossColor}
        enableKeyboardMoves={enableKeyboardMoves}
        wideMoves={wideMoves}
        onToggleWideMoves={() => setWideMoves(v => !v)}
        onSelectCameraPreset={setCameraPreset}
      />
    </div>
  );
}
