import {useEffect, useRef, useState} from 'react';
import {Activity, Minus, Plus, Volume2, VolumeX} from 'lucide-react';

const BPM_PRESETS = [60, 80, 100, 120] as const;

export interface MetronomeBarProps {
  enabled: boolean;
  bpm: number;
  running: boolean;
  onToggle: (enabled: boolean) => void;
  onChangeBpm: (bpm: number) => void;
}

export function MetronomeBar({enabled, bpm, running, onToggle, onChangeBpm}: MetronomeBarProps) {
  const [beat, setBeat] = useState(0);
  const [muted, setMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const clampedBpm = Math.max(40, Math.min(180, Math.round(bpm || 90)));

  const ensureAudio = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playClick = (accent: boolean) => {
    if (mutedRef.current) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = accent ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(accent ? 920 : 640, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(accent ? 0.16 : 0.1, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore audio errors
    }
  };

  useEffect(() => {
    if (!enabled || !running) {
      setBeat(0);
      return;
    }
    let idx = 0;
    setBeat(1);
    playClick(true);
    const intervalMs = Math.round(60000 / clampedBpm);
    const timer = window.setInterval(() => {
      idx = (idx + 1) % 4;
      setBeat(idx + 1);
      playClick(idx === 0);
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [enabled, running, clampedBpm]);

  useEffect(
    () => () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    },
    [],
  );

  return (
    <div className="t-well px-3.5 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={enabled}
            onClick={() => {
              if (!enabled) ensureAudio();
              onToggle(!enabled);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              enabled ? 't-btn-accent-soft' : 't-btn-secondary'
            }`}
            style={{borderRadius: 'var(--t-radius-btn)'}}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Pace {enabled ? 'On' : 'Off'}</span>
          </button>
          <span className="text-xs font-mono font-bold tabular-nums t-text">{clampedBpm} BPM</span>
          <div className="flex items-center gap-1.5 pl-1" aria-label="Metronome beat indicator">
            {[1, 2, 3, 4].map(n => {
              const active = enabled && running && beat === n;
              const isAccent = n === 1;
              return (
                <span
                  key={n}
                  className="inline-block rounded-full transition-transform duration-100"
                  style={{
                    width: isAccent ? '9px' : '7px',
                    height: isAccent ? '9px' : '7px',
                    transform: active ? 'scale(1.35)' : 'scale(1)',
                    backgroundColor: active ? 'var(--t-accent)' : 'var(--t-border-strong)',
                    opacity: enabled ? (active ? 1 : 0.35) : 0.2,
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeBpm(Math.max(40, clampedBpm - 5))}
            aria-label="Decrease BPM by 5"
            className="t-well-btn p-1.5 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeBpm(Math.min(180, clampedBpm + 5))}
            aria-label="Increase BPM by 5"
            className="t-well-btn p-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (muted) ensureAudio();
              setMuted(v => !v);
            }}
            aria-label={muted ? 'Unmute metronome click' : 'Mute metronome click'}
            title={muted ? 'Unmute audio click' : 'Mute audio click (visual pulse stays active)'}
            className="t-well-btn p-1.5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {enabled && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t t-divider">
          <div className="flex items-center gap-1">
            {BPM_PRESETS.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => onChangeBpm(p)}
                className={`px-2 py-0.5 text-[11px] font-mono tabular-nums cursor-pointer transition-colors ${
                  clampedBpm === p ? 't-btn-accent-soft font-bold' : 't-well-btn'
                }`}
                style={{borderRadius: 'var(--t-radius-btn)'}}
              >
                {p}
              </button>
            ))}
          </div>
          <span className="text-[11px] t-muted">Match 1 turn per beat for steady lookahead</span>
        </div>
      )}
    </div>
  );
}
