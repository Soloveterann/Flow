import {useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import type {TimingBreakdown} from '../types';

type TimerPhase = 'idle' | 'arming' | 'ready' | 'running' | 'recog' | 'exec' | 'stopped';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export interface StackmatTimerProps {
  resetSignal?: number;
  disabled?: boolean;
  splitMode?: boolean;
  onStartTiming?: () => void;
  onStopTiming?: (durationMs: number, timing?: TimingBreakdown) => void;
  onResetTiming?: () => void;
}

export function StackmatTimer({
  resetSignal,
  disabled = false,
  splitMode = false,
  onStartTiming,
  onStopTiming,
  onResetTiming,
}: StackmatTimerProps) {
  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [recogMs, setRecogMs] = useState<number | null>(null);
  const [execMs, setExecMs] = useState<number | null>(null);

  const phaseRef = useRef<TimerPhase>('idle');
  const armTimerRef = useRef<number | null>(null);
  const startTsRef = useRef(0);
  const splitTsRef = useRef(0);
  const splitRecogRef = useRef(0);
  const rafRef = useRef(0);
  const splitModeRef = useRef(splitMode);
  const onStartRef = useRef(onStartTiming);
  const onStopRef = useRef(onStopTiming);

  splitModeRef.current = splitMode;
  onStartRef.current = onStartTiming;
  onStopRef.current = onStopTiming;

  const updatePhase = (next: TimerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearArmTimer = () => {
    if (armTimerRef.current !== null) {
      window.clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
  };

  const stopRaf = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  };

  const resetTimer = () => {
    clearArmTimer();
    stopRaf();
    setElapsedMs(0);
    setRecogMs(null);
    setExecMs(null);
    updatePhase('idle');
    onResetTiming?.();
  };

  useEffect(() => {
    clearArmTimer();
    stopRaf();
    setElapsedMs(0);
    setRecogMs(null);
    setExecMs(null);
    updatePhase('idle');
  }, [resetSignal]);

  const startRunning = () => {
    const now = performance.now();
    startTsRef.current = now;
    splitTsRef.current = now;
    splitRecogRef.current = 0;
    setRecogMs(null);
    setExecMs(null);
    updatePhase(splitModeRef.current ? 'recog' : 'running');
    onStartRef.current?.();
    const tick = () => {
      const p = phaseRef.current;
      if (p === 'running' || p === 'recog' || p === 'exec') {
        setElapsedMs(Math.max(0, performance.now() - startTsRef.current));
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const triggerSplit = () => {
    const now = performance.now();
    const rMs = Math.max(0, Math.round(now - startTsRef.current));
    splitRecogRef.current = rMs;
    splitTsRef.current = now;
    setRecogMs(rMs);
    updatePhase('exec');
  };

  const stopRunning = () => {
    stopRaf();
    const now = performance.now();
    if (phaseRef.current === 'exec') {
      const rMs = splitRecogRef.current;
      const eMs = Math.max(0, Math.round(now - splitTsRef.current));
      const total = rMs + eMs;
      setRecogMs(rMs);
      setExecMs(eMs);
      setElapsedMs(total);
      updatePhase('stopped');
      onStopRef.current?.(total, {recognitionMs: rMs, executionMs: eMs});
      return;
    }
    const total = Math.max(0, Math.round(now - startTsRef.current));
    setElapsedMs(total);
    setRecogMs(null);
    setExecMs(null);
    updatePhase('stopped');
    onStopRef.current?.(total);
  };

  const handlePress = () => {
    if (disabled) return;
    if (phaseRef.current === 'recog') {
      triggerSplit();
    } else if (phaseRef.current === 'running' || phaseRef.current === 'exec') {
      stopRunning();
    } else if (phaseRef.current === 'idle' || phaseRef.current === 'stopped') {
      clearArmTimer();
      updatePhase('arming');
      armTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'arming') updatePhase('ready');
      }, 280);
    }
  };

  const handleRelease = () => {
    clearArmTimer();
    if (phaseRef.current === 'ready') {
      startRunning();
    } else if (phaseRef.current === 'arming') {
      updatePhase(elapsedMs > 0 ? 'stopped' : 'idle');
    }
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.code !== 'Space') return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || isEditableTarget(ev.target) || document.querySelector('[role="dialog"]')) {
        return;
      }
      ev.preventDefault();
      if (!ev.repeat) handlePress();
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.code !== 'Space') return;
      if (isEditableTarget(ev.target)) return;
      if (phaseRef.current === 'arming' || phaseRef.current === 'ready') {
        ev.preventDefault();
        handleRelease();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearArmTimer();
      stopRaf();
    };
  }, [disabled]);

  const isRunning = phase === 'running' || phase === 'recog' || phase === 'exec';
  const hintText =
    phase === 'arming'
      ? 'Keep holding…'
      : phase === 'ready'
        ? splitMode
          ? 'Ready — release to start Recognition'
          : 'Ready — release to start'
        : phase === 'recog'
          ? 'Recognition — tap or press Space on first turn'
          : phase === 'exec'
            ? 'Execution — tap or press Space when inserted'
            : phase === 'running'
              ? 'Timing — tap or press Space to stop'
              : phase === 'stopped'
                ? 'Recorded — score attempt below'
                : splitMode
                  ? 'Split mode · Hold here or press Space to start'
                  : 'Hold here or press Space to start';

  return (
    <div
      onPointerDown={handlePress}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      className={`t-well px-4 py-3.5 select-none transition-colors ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <div
              className="text-3xl font-extrabold font-mono tabular-nums tracking-tight"
              style={
                phase === 'arming'
                  ? {color: 'var(--t-warn)'}
                  : phase === 'ready' || phase === 'recog'
                    ? {color: 'var(--t-accent-text)'}
                    : {color: 'var(--t-text)'}
              }
            >
              {(elapsedMs / 1000).toFixed(2)}s
            </div>
            {phase === 'recog' && (
              <span className="text-xs font-semibold uppercase tracking-wider t-accent">Recog</span>
            )}
            {phase === 'exec' && (
              <span className="text-xs font-semibold uppercase tracking-wider t-text-ok">Exec</span>
            )}
          </div>
          {(recogMs !== null || execMs !== null) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono tabular-nums">
              {recogMs !== null && (
                <span className="t-muted">
                  Recog <strong className="t-text">{(recogMs / 1000).toFixed(2)}s</strong>
                </span>
              )}
              {execMs !== null && (
                <span className="t-muted">
                  Exec <strong className="t-text">{(execMs / 1000).toFixed(2)}s</strong>
                </span>
              )}
            </div>
          )}
          <div className="text-xs t-muted">{hintText}</div>
        </div>

        {(phase === 'stopped' || elapsedMs > 0) && !isRunning && (
          <button
            type="button"
            onPointerDown={ev => ev.stopPropagation()}
            onClick={ev => {
              ev.stopPropagation();
              resetTimer();
            }}
            className="t-btn-secondary inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-medium shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
