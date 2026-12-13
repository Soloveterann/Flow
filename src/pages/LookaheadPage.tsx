import {useCallback, useMemo, useState} from 'react';
import {AlertTriangle} from 'lucide-react';
import {
  applyScramble,
  makeScramble,
  MAX_BPM,
  MIN_BPM,
  SLIDER_MAX,
  SLIDER_MIN,
  STEP_BPM,
} from '../domain/lookahead';
import {useMetronomeAudio, type MetronomeSound} from '../hooks/useMetronomeAudio';
import type {AppState} from '../types';
import {CubeNetSvg} from '../components/lookahead/CubeNetSvg';

export interface LookaheadPageProps {
  state: AppState;
  onChangePaceBpm: (bpm: number) => void;
  onCopyText: (text: string) => void;
}

export function LookaheadPage({state, onChangePaceBpm, onCopyText}: LookaheadPageProps) {
  const [scramble, setScramble] = useState(() => makeScramble(''));
  const cubeState = useMemo(() => applyScramble(scramble), [scramble]);

  const regenerateScramble = useCallback(() => {
    setScramble(prev => makeScramble(prev));
  }, []);

  const {
    bpm,
    bpmDraft,
    setBpmDraft,
    isEditingBpmRef,
    isRunning,
    prefs,
    audioError,
    indicatorRef,
    handleStart,
    handleStop,
    stopMetronome,
    applyBpm,
    startRepeat,
    clearRepeat,
    handleStepClick,
    handleBpmInputChange,
    commitBpmInput,
    handleSetSound,
    handleToggleMute,
    enableVisualMute,
    handleTapTempo,
  } = useMetronomeAudio({
    bpm: state?.practice?.paceBpm,
    onChangePaceBpm,
    onNewScrambleRequested: regenerateScramble,
  });

  const handleNewScramble = useCallback(() => {
    stopMetronome(false);
    regenerateScramble();
  }, [regenerateScramble, stopMetronome]);

  const sliderVal = Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, bpm));
  const tps = (bpm / 60).toFixed(2);
  const soundOpts: Array<[MetronomeSound, string]> = [
    ['click', 'Click'],
    ['wood', 'Wood'],
    ['beep', 'Beep'],
  ];

  return (
    <section className="sm-shell" aria-labelledby="sm-page-title">
      <div className="text-center space-y-1">
        <h1 id="sm-page-title" className="t-canvas-title sm-title">
          Scramble &amp; Metronome
        </h1>
        <p className="text-xs sm:text-sm t-canvas-muted">
          Practice steady, pause-free F2L turning with a 20-move WCA scramble and beat cue.
        </p>
      </div>

      {audioError && (
        <div
          className="t-warn-banner px-4 py-3 flex flex-wrap items-center justify-between gap-3 w-full"
          role="alert"
        >
          <div className="flex items-center gap-2 text-xs min-w-0 flex-1">
            <AlertTriangle className="w-4 h-4 t-text-warn shrink-0" aria-hidden="true" />
            <span>{audioError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStart}
              className="t-btn-secondary px-3 min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              Retry Audio
            </button>
            <button
              type="button"
              onClick={() => {
                enableVisualMute();
                handleStart();
              }}
              className="t-btn-accent-soft px-3 min-h-[44px] text-xs font-semibold cursor-pointer"
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              Visual Mute
            </button>
          </div>
        </div>
      )}

      <div className="t-card sm-panel">
        <div className="sm-scramble-block">
          <div className="t-well sm-recessed sm-scramble-bar">
            <button
              type="button"
              onClick={handleNewScramble}
              aria-label="Generate new scramble"
              title="New scramble (N)"
              className="sm-scramble-icon-btn"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sm-icon"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
            </button>
            <p className="sm-scramble-text" aria-live="polite" aria-label="Current 3 by 3 scramble">
              {scramble}
            </p>
            <button
              type="button"
              onClick={() => onCopyText(scramble)}
              aria-label="Copy scramble"
              title="Copy scramble"
              className="sm-scramble-icon-btn"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sm-icon"
                aria-hidden="true"
              >
                <rect width={14} height={14} x={8} y={8} rx={2} ry={2} />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
            </button>
          </div>

          <CubeNetSvg cubeState={cubeState} />
        </div>

        <div className="sm-divider" role="separator" />

        <div className="sm-metronome-block">
          <div className="sm-bpm-row">
            <button
              type="button"
              onPointerDown={startRepeat(-STEP_BPM)}
              onPointerLeave={clearRepeat}
              onBlur={clearRepeat}
              onClick={handleStepClick(-STEP_BPM)}
              disabled={bpm <= MIN_BPM}
              className="t-btn-secondary sm-step-btn"
              aria-label="Decrease tempo by 5 BPM"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sm-icon"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
              </svg>
            </button>

            <div className="sm-bpm-center">
              <div className="sm-bpm-readout">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={bpmDraft}
                  onFocus={ev => {
                    isEditingBpmRef.current = true;
                    ev.target.select();
                  }}
                  onChange={handleBpmInputChange}
                  onBlur={commitBpmInput}
                  onKeyDown={ev => {
                    if (ev.key === 'Enter') {
                      ev.preventDefault();
                      commitBpmInput();
                      ev.currentTarget.blur();
                    } else if (ev.key === 'Escape') {
                      isEditingBpmRef.current = false;
                      setBpmDraft(String(bpm));
                      ev.currentTarget.blur();
                    }
                  }}
                  className="sm-bpm-input"
                  aria-label="Metronome tempo in BPM (1 to 999)"
                />
                <span className="sm-bpm-unit">BPM</span>
              </div>
              <span className="sm-tps">{tps} TPS</span>
            </div>

            <button
              type="button"
              onPointerDown={startRepeat(STEP_BPM)}
              onPointerLeave={clearRepeat}
              onBlur={clearRepeat}
              onClick={handleStepClick(STEP_BPM)}
              disabled={bpm >= MAX_BPM}
              className="t-btn-secondary sm-step-btn"
              aria-label="Increase tempo by 5 BPM"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sm-icon"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
            </button>
          </div>

          <div className="sm-slider-wrap">
            <input
              type="range"
              min={SLIDER_MIN}
              max={SLIDER_MAX}
              step={1}
              value={sliderVal}
              onChange={ev => {
                isEditingBpmRef.current = false;
                const v = Number(ev.target.value);
                applyBpm(v);
                setBpmDraft(String(v));
              }}
              className="t-glass-slider w-full block"
              aria-label="Tempo slider"
            />
          </div>

          <div role="group" aria-label="Quick BPM presets" className="t-well sm-presets">
            {[60, 90, 120, 150].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  isEditingBpmRef.current = false;
                  applyBpm(preset);
                  setBpmDraft(String(preset));
                }}
                aria-pressed={bpm === preset}
                className={`sm-preset-btn ${bpm === preset ? 't-btn-accent-soft' : 't-well-btn bg-transparent'}`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="sm-transport-row">
            <div className="sm-indicator-wrap" aria-hidden="true">
              <div
                className={`sm-indicator${isRunning ? ' is-running' : ''}${prefs.muted ? ' is-muted' : ''}`}
                ref={indicatorRef}
              >
                <span className="sm-indicator-ring" />
                <span className="sm-indicator-core" />
              </div>
            </div>
            <button
              type="button"
              onClick={isRunning ? handleStop : handleStart}
              className={`${isRunning ? 't-btn-secondary' : 't-btn-primary'} sm-btn sm-transport-btn`}
              aria-pressed={isRunning}
            >
              {isRunning ? (
                <svg viewBox="0 0 24 24" fill="currentColor" className="sm-icon" aria-hidden="true">
                  <rect x={5} y={5} width={14} height={14} rx={2} />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" className="sm-icon" aria-hidden="true">
                  <polygon points="6 3 20 12 6 21 6 3" />
                </svg>
              )}
              {isRunning ? 'Stop' : 'Start'}
            </button>
          </div>

          <div className="sm-tools">
            <button
              type="button"
              onClick={handleTapTempo}
              aria-label="Tap tempo"
              title="Tap tempo (T)"
              className="t-btn-secondary sm-tool-btn"
            >
              <span className="sm-tap-full">Tap Tempo</span>
              <span className="sm-tap-short">Tap</span>
            </button>

            <div role="radiogroup" aria-label="Metronome click sound" className="t-well sm-sound-group">
              {soundOpts.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.sound === id}
                  onClick={() => handleSetSound(id)}
                  className={`sm-sound-opt ${prefs.sound === id ? 't-btn-accent-soft' : 't-well-btn bg-transparent'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={prefs.muted}
              aria-label={prefs.muted ? 'Unmute metronome' : 'Mute metronome'}
              title={prefs.muted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={handleToggleMute}
              className={`sm-tool-btn sm-mute-btn ${prefs.muted ? 't-btn-accent-soft' : 't-btn-secondary'}`}
            >
              {prefs.muted ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="sm-tool-icon"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1={22} y1={9} x2={16} y2={15} />
                  <line x1={16} y1={9} x2={22} y2={15} />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="sm-tool-icon"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              )}
              <span className="sm-mute-lbl">{prefs.muted ? 'Muted' : 'Mute'}</span>
            </button>
          </div>

          <p className="sm-keys">Space Start/Stop · N New scramble · ± / Arrows BPM · T Tap · M Mute</p>
        </div>
      </div>
    </section>
  );
}
