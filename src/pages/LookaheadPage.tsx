import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {AppState} from '../types';

type MetronomeSound = 'click' | 'wood' | 'beep';

interface MetronomePrefs {
  sound: MetronomeSound;
  muted: boolean;
}

const MIN_BPM = 1;
const MAX_BPM = 999;
const SLIDER_MIN = 1;
const SLIDER_MAX = 999;
const STEP_BPM = 5;
const DEFAULT_BPM = 90;
const SCRAMBLE_LEN = 20;
const PREFS_KEY = 'f2lMetronomePrefs';

const FACES = ['U', 'D', 'R', 'L', 'F', 'B'] as const;
type NetFace = (typeof FACES)[number];
const AXIS: Record<NetFace, number> = {U: 0, D: 0, R: 1, L: 1, F: 2, B: 2};
const MODS = ['', "'", '2'] as const;

const WCA_COLORS: Record<NetFace, string> = {
  U: '#FFFFFF',
  L: '#F46F10',
  F: '#44DA24',
  R: '#DE2224',
  B: '#1878E8',
  D: '#F4E416',
};

const FACE_OFF: Record<NetFace, number> = {U: 0, L: 9, F: 18, R: 27, B: 36, D: 45};

const FACE_CW: Record<NetFace, number[][]> = {
  U: [
    [18, 9, 36, 27],
    [19, 10, 37, 28],
    [20, 11, 38, 29],
  ],
  D: [
    [24, 33, 42, 15],
    [25, 34, 43, 16],
    [26, 35, 44, 17],
  ],
  F: [
    [6, 27, 47, 17],
    [7, 30, 46, 14],
    [8, 33, 45, 11],
  ],
  B: [
    [2, 9, 51, 35],
    [1, 12, 52, 32],
    [0, 15, 53, 29],
  ],
  R: [
    [26, 8, 36, 53],
    [23, 5, 39, 50],
    [20, 2, 42, 47],
  ],
  L: [
    [0, 18, 45, 44],
    [3, 21, 48, 41],
    [6, 24, 51, 38],
  ],
};

function readPrefs(): MetronomePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return {sound: 'click', muted: false};
    const p = JSON.parse(raw) as Partial<MetronomePrefs>;
    return {
      sound: p && (p.sound === 'click' || p.sound === 'wood' || p.sound === 'beep') ? p.sound : 'click',
      muted: !!(p && p.muted),
    };
  } catch {
    return {sound: 'click', muted: false};
  }
}

function savePrefs(p: MetronomePrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

function cycle4(s: NetFace[], a: number, b: number, c: number, d: number): void {
  const t = s[d];
  s[d] = s[c];
  s[c] = s[b];
  s[b] = s[a];
  s[a] = t;
}

function turnCW(s: NetFace[], face: NetFace): void {
  const o = FACE_OFF[face];
  cycle4(s, o + 0, o + 2, o + 8, o + 6);
  cycle4(s, o + 1, o + 5, o + 7, o + 3);
  const strips = FACE_CW[face];
  for (let i = 0; i < 3; i++) {
    cycle4(s, strips[i][0], strips[i][1], strips[i][2], strips[i][3]);
  }
}

function applyScramble(seq: string): NetFace[] {
  const s: NetFace[] = [];
  for (const f of ['U', 'L', 'F', 'R', 'B', 'D'] as const) {
    for (let i = 0; i < 9; i++) s.push(f);
  }
  const tokens = (seq || '').trim().split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const face = tok[0] as NetFace;
    if (!FACE_CW[face]) continue;
    const mod = tok.slice(1);
    const reps = mod === '2' ? 2 : mod === "'" ? 3 : 1;
    for (let k = 0; k < reps; k++) turnCW(s, face);
  }
  return s;
}

function florianRadii(rw: number, cl: number): [number, number, number, number] {
  const ev = 0.4;
  const cv = 0.14;
  if (rw === 1 && cl === 1) return [0.24, 0.24, 0.24, 0.24];
  if (rw === 0 && cl === 1) return [0, 0, ev, ev];
  if (rw === 2 && cl === 1) return [ev, ev, 0, 0];
  if (rw === 1 && cl === 0) return [0, ev, ev, 0];
  if (rw === 1 && cl === 2) return [ev, 0, 0, ev];
  if (rw === 0 && cl === 0) return [0, 0, cv, 0];
  if (rw === 0 && cl === 2) return [0, 0, 0, cv];
  if (rw === 2 && cl === 0) return [0, cv, 0, 0];
  return [cv, 0, 0, 0];
}

function roundedTilePath(x: number, y: number, size: number, radii: number[]): string {
  const [tl, tr, br, bl] = radii.map(v => +(v * size).toFixed(3));
  const x2 = +(x + size).toFixed(3);
  const y2 = +(y + size).toFixed(3);
  return [
    'M',
    +(x + tl).toFixed(3),
    +y.toFixed(3),
    'L',
    +(x2 - tr).toFixed(3),
    +y.toFixed(3),
    ...(tr > 0 ? ['A', tr, tr, 0, 0, 1, x2, +(y + tr).toFixed(3)] : []),
    'L',
    x2,
    +(y2 - br).toFixed(3),
    ...(br > 0 ? ['A', br, br, 0, 0, 1, +(x2 - br).toFixed(3), y2] : []),
    'L',
    +(x + bl).toFixed(3),
    y2,
    ...(bl > 0 ? ['A', bl, bl, 0, 0, 1, +x.toFixed(3), +(y2 - bl).toFixed(3)] : []),
    'L',
    +x.toFixed(3),
    +(y + tl).toFixed(3),
    ...(tl > 0 ? ['A', tl, tl, 0, 0, 1, +(x + tl).toFixed(3), +y.toFixed(3)] : []),
    'Z',
  ].join(' ');
}

function clampBpm(v: unknown): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : DEFAULT_BPM;
  return Math.max(MIN_BPM, Math.min(MAX_BPM, n));
}

function makeScramble(prev: string): string {
  for (let attempt = 0; attempt < 5; attempt++) {
    const moves: string[] = [];
    let lastFace: NetFace | null = null;
    let prevFace: NetFace | null = null;
    while (moves.length < SCRAMBLE_LEN) {
      const face = FACES[Math.floor(Math.random() * FACES.length)];
      if (face === lastFace) continue;
      if (lastFace && prevFace && AXIS[face] === AXIS[lastFace] && AXIS[face] === AXIS[prevFace]) continue;
      moves.push(face + MODS[Math.floor(Math.random() * MODS.length)]);
      prevFace = lastFace;
      lastFace = face;
    }
    const text = moves.join(' ');
    if (text !== prev) return text;
  }
  return FACES.map((f, i) => f + MODS[i % 3]).join(' ');
}

interface ActiveAudioNode {
  osc: OscillatorNode;
  gain: GainNode;
}

export interface LookaheadPageProps {
  state: AppState;
  onChangePaceBpm: (bpm: number) => void;
  onCopyText: (text: string) => void;
}

export function LookaheadPage({state, onChangePaceBpm, onCopyText}: LookaheadPageProps) {
  const bpm = clampBpm(state?.practice?.paceBpm);
  const [bpmDraft, setBpmDraft] = useState(() => String(bpm));
  const [scramble, setScramble] = useState(() => makeScramble(''));
  const cubeState = useMemo(() => applyScramble(scramble), [scramble]);
  const [isRunning, setIsRunning] = useState(false);
  const [prefs, setPrefs] = useState<MetronomePrefs>(readPrefs);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const wakeLockRef = useRef<{released?: boolean; release: () => Promise<void>} | null>(null);
  const isRunningRef = useRef(false);
  const sessionTokenRef = useRef(0);
  const bpmRef = useRef(bpm);
  const soundRef = useRef<MetronomeSound>(prefs.sound);
  const mutedRef = useRef(prefs.muted);
  const isEditingBpmRef = useRef(false);
  const nextNoteTimeRef = useRef(0);
  const lastBeatTimeRef = useRef<number | null>(null);
  const schedulerTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pulseClearTimerRef = useRef<number | null>(null);
  const beatQueueRef = useRef<number[]>([]);
  const activeNodesRef = useRef<Set<ActiveAudioNode>>(new Set());
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const repeatTimeoutRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);
  const didPointerStepRef = useRef(false);
  const tapTimesRef = useRef<number[]>([]);

  bpmRef.current = bpm;
  soundRef.current = prefs.sound;
  mutedRef.current = prefs.muted;

  useEffect(() => {
    if (!isEditingBpmRef.current) setBpmDraft(String(bpm));
  }, [bpm]);

  const acquireWakeLock = useCallback(async () => {
    if (!isRunningRef.current) return;
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {request: (type: 'screen') => Promise<{released?: boolean; release: () => Promise<void>}>};
      };
      if (typeof navigator !== 'undefined' && nav.wakeLock && typeof nav.wakeLock.request === 'function') {
        if (wakeLockRef.current && !wakeLockRef.current.released) return;
        const lock = await nav.wakeLock.request('screen');
        if (!isRunningRef.current) {
          lock.release().catch(() => {});
          return;
        }
        wakeLockRef.current = lock;
      }
    } catch {
      // ignore wakeLock errors
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) {
      try {
        lock.release().catch(() => {});
      } catch {
        // ignore release errors
      }
    }
  }, []);

  const clearRepeat = useCallback(() => {
    if (repeatTimeoutRef.current !== null) {
      window.clearTimeout(repeatTimeoutRef.current);
      repeatTimeoutRef.current = null;
    }
    if (repeatIntervalRef.current !== null) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  }, []);

  const clearIndicator = useCallback(() => {
    if (pulseClearTimerRef.current !== null) {
      window.clearTimeout(pulseClearTimerRef.current);
      pulseClearTimerRef.current = null;
    }
    const el = indicatorRef.current;
    if (el) {
      el.classList.remove('is-pulsing');
      el.classList.remove('is-running');
    }
  }, []);

  const triggerPulse = useCallback(() => {
    const el = indicatorRef.current;
    if (!el || !isRunningRef.current) return;
    const dur = Math.max(55, Math.min(210, Math.round((60000 / bpmRef.current) * 0.65)));
    el.classList.remove('is-pulsing');
    void el.offsetWidth;
    el.classList.add('is-pulsing');
    if (pulseClearTimerRef.current !== null) window.clearTimeout(pulseClearTimerRef.current);
    pulseClearTimerRef.current = window.setTimeout(() => {
      if (indicatorRef.current) indicatorRef.current.classList.remove('is-pulsing');
      pulseClearTimerRef.current = null;
    }, dur);
  }, []);

  const stopActiveNodes = useCallback(() => {
    const ctx = audioCtxRef.current;
    const now = ctx ? ctx.currentTime : 0;
    activeNodesRef.current.forEach(entry => {
      try {
        entry.gain.gain.cancelScheduledValues(now);
        entry.gain.gain.setValueAtTime(0.0001, now);
      } catch {}
      try {
        entry.osc.stop(now + 0.001);
      } catch {}
      try {
        entry.osc.disconnect();
      } catch {}
      try {
        entry.gain.disconnect();
      } catch {}
    });
    activeNodesRef.current.clear();
  }, []);

  const stopMetronome = useCallback(
    (closeContext = false) => {
      sessionTokenRef.current += 1;
      isRunningRef.current = false;
      if (schedulerTimerRef.current !== null) {
        window.clearInterval(schedulerTimerRef.current);
        schedulerTimerRef.current = null;
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      beatQueueRef.current.length = 0;
      lastBeatTimeRef.current = null;
      stopActiveNodes();
      clearIndicator();
      releaseWakeLock();
      const ctx = audioCtxRef.current;
      if (ctx) {
        if (closeContext) {
          audioCtxRef.current = null;
          try {
            if (ctx.state !== 'closed') ctx.close().catch(() => {});
          } catch {}
        } else if (ctx.state === 'running') {
          try {
            ctx.suspend().catch(() => {});
          } catch {}
        }
      }
      setIsRunning(false);
    },
    [clearIndicator, releaseWakeLock, stopActiveNodes],
  );

  const scheduleClick = useCallback((ctx: AudioContext, time: number) => {
    beatQueueRef.current.push(time);
    if (mutedRef.current) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const mode = soundRef.current;
    let stopAt = time + 0.05;
    if (mode === 'wood') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, time);
      osc.frequency.exponentialRampToValueAtTime(510, time + 0.024);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.48, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
      stopAt = time + 0.036;
    } else if (mode === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.32, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
      stopAt = time + 0.045;
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(840, time);
      osc.frequency.exponentialRampToValueAtTime(420, time + 0.032);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.42, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    const entry: ActiveAudioNode = {osc, gain};
    activeNodesRef.current.add(entry);
    osc.onended = () => {
      activeNodesRef.current.delete(entry);
      try {
        osc.disconnect();
      } catch {}
      try {
        gain.disconnect();
      } catch {}
    };
    osc.start(time);
    osc.stop(stopAt);
  }, []);

  const runScheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !isRunningRef.current || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextNoteTimeRef.current < now - 0.25) {
      nextNoteTimeRef.current = now + 0.02;
      beatQueueRef.current.length = 0;
    }
    const scheduleAhead = 0.1;
    let guard = 0;
    while (nextNoteTimeRef.current < now + scheduleAhead && guard++ < 16) {
      const beatTime = nextNoteTimeRef.current;
      scheduleClick(ctx, beatTime);
      lastBeatTimeRef.current = beatTime;
      nextNoteTimeRef.current = beatTime + 60 / bpmRef.current;
    }
  }, [scheduleClick]);

  const startLoops = useCallback(
    (ctx: AudioContext, token: number) => {
      if (!isRunningRef.current || sessionTokenRef.current !== token) return;
      if (indicatorRef.current) indicatorRef.current.classList.add('is-running');
      nextNoteTimeRef.current = ctx.currentTime + 0.03;
      lastBeatTimeRef.current = null;
      beatQueueRef.current.length = 0;
      runScheduler();
      schedulerTimerRef.current = window.setInterval(runScheduler, 25);
      const draw = () => {
        if (!isRunningRef.current || sessionTokenRef.current !== token) return;
        const now = ctx.currentTime;
        let hit = false;
        const q = beatQueueRef.current;
        while (q.length > 0 && q[0] <= now + 0.008) {
          q.shift();
          hit = true;
        }
        if (hit) triggerPulse();
        rafIdRef.current = window.requestAnimationFrame(draw);
      };
      rafIdRef.current = window.requestAnimationFrame(draw);
    },
    [runScheduler, triggerPulse],
  );

  const handleStart = useCallback(() => {
    if (isRunningRef.current) return;
    const AudioCtx =
      window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    let ctx = audioCtxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      audioCtxRef.current = ctx;
    }
    const token = ++sessionTokenRef.current;
    isRunningRef.current = true;
    setIsRunning(true);
    void acquireWakeLock();
    if (ctx.state === 'running') {
      startLoops(ctx, token);
    } else {
      ctx
        .resume()
        .then(() => {
          startLoops(ctx!, token);
        })
        .catch(() => {
          if (sessionTokenRef.current === token) stopMetronome(false);
        });
    }
  }, [acquireWakeLock, startLoops, stopMetronome]);

  const handleStop = useCallback(() => {
    stopMetronome(false);
  }, [stopMetronome]);

  const applyBpm = useCallback(
    (value: number) => {
      const next = clampBpm(value);
      if (next === bpmRef.current) return;
      bpmRef.current = next;
      if (!isEditingBpmRef.current) setBpmDraft(String(next));
      onChangePaceBpm(next);
      const ctx = audioCtxRef.current;
      if (isRunningRef.current && ctx && ctx.state === 'running' && lastBeatTimeRef.current !== null) {
        const desired = lastBeatTimeRef.current + 60 / next;
        nextNoteTimeRef.current = Math.max(ctx.currentTime + 0.025, desired);
      }
    },
    [onChangePaceBpm],
  );

  const stepBpm = useCallback(
    (delta: number) => {
      applyBpm(bpmRef.current + delta);
    },
    [applyBpm],
  );

  const startRepeat = useCallback(
    (delta: number) => (ev: React.PointerEvent<HTMLButtonElement>) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      didPointerStepRef.current = true;
      clearRepeat();
      stepBpm(delta);
      repeatTimeoutRef.current = window.setTimeout(() => {
        repeatIntervalRef.current = window.setInterval(() => {
          stepBpm(delta);
        }, 65);
      }, 360);
    },
    [clearRepeat, stepBpm],
  );

  const handleStepClick = useCallback(
    (delta: number) => () => {
      if (didPointerStepRef.current) {
        didPointerStepRef.current = false;
        return;
      }
      stepBpm(delta);
    },
    [stepBpm],
  );

  const handleBpmInputChange = useCallback(
    (ev: React.ChangeEvent<HTMLInputElement>) => {
      const raw = ev.target.value.replace(/[^0-9]/g, '').slice(0, 3);
      setBpmDraft(raw);
      if (raw !== '') {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= MIN_BPM) applyBpm(parsed);
      }
    },
    [applyBpm],
  );

  const commitBpmInput = useCallback(() => {
    isEditingBpmRef.current = false;
    const parsed = Number(bpmDraft);
    if (bpmDraft !== '' && Number.isFinite(parsed) && parsed >= MIN_BPM) {
      const clamped = clampBpm(parsed);
      applyBpm(clamped);
      setBpmDraft(String(clamped));
    } else {
      setBpmDraft(String(bpmRef.current));
    }
  }, [applyBpm, bpmDraft]);

  const handleNewScramble = useCallback(() => {
    stopMetronome(false);
    setScramble(prev => makeScramble(prev));
  }, [stopMetronome]);

  const handleCopy = useCallback(() => {
    onCopyText(scramble);
  }, [onCopyText, scramble]);

  const handleSetSound = useCallback((sound: MetronomeSound) => {
    setPrefs(prev => {
      const next = {...prev, sound};
      savePrefs(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setPrefs(prev => {
      const next = {...prev, muted: !prev.muted};
      mutedRef.current = next.muted;
      savePrefs(next);
      if (next.muted) stopActiveNodes();
      return next;
    });
  }, [stopActiveNodes]);

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const list = tapTimesRef.current;
    if (list.length > 0 && now - list[list.length - 1] > 2500) list.length = 0;
    list.push(now);
    if (list.length > 7) list.shift();
    if (list.length >= 2) {
      let total = 0;
      for (let i = 1; i < list.length; i++) total += list[i] - list[i - 1];
      const avg = total / (list.length - 1);
      if (avg > 0) {
        isEditingBpmRef.current = false;
        const next = clampBpm(60000 / avg);
        applyBpm(next);
        setBpmDraft(String(next));
      }
    }
  }, [applyBpm]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && isRunningRef.current) void acquireWakeLock();
    };
    const onUp = () => clearRepeat();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const target = ev.target as HTMLElement | null;
      const tag = target && target.tagName;
      const isRange = tag === 'INPUT' && (target as HTMLInputElement).type === 'range';
      if (!isRange && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable)) return;
      const key = ev.key;
      if (ev.code === 'Space' || key === ' ') {
        ev.preventDefault();
        if (isRunningRef.current) stopMetronome(false);
        else handleStart();
      } else if (key === 'n' || key === 'N') {
        ev.preventDefault();
        handleNewScramble();
      } else if (key === 'm' || key === 'M') {
        ev.preventDefault();
        handleToggleMute();
      } else if (key === 't' || key === 'T') {
        ev.preventDefault();
        handleTapTempo();
      } else if (!isRange && (key === 'ArrowUp' || key === 'ArrowRight' || key === '+' || key === '=')) {
        ev.preventDefault();
        stepBpm(STEP_BPM);
      } else if (!isRange && (key === 'ArrowDown' || key === 'ArrowLeft' || key === '-' || key === '_')) {
        ev.preventDefault();
        stepBpm(-STEP_BPM);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      clearRepeat();
      stopMetronome(true);
    };
  }, [acquireWakeLock, clearRepeat, handleNewScramble, handleStart, handleTapTempo, handleToggleMute, stepBpm, stopMetronome]);

  const cubeNet = useMemo(() => {
    const CELL = 30;
    const BEZEL = 0.042;
    const TILE_GAP = 3.2;
    const FACE_GAP = 7.5;
    const FACE_SIZE = CELL * 3 + TILE_GAP * 2;
    const W = FACE_SIZE * 4 + FACE_GAP * 3 + 2;
    const H = FACE_SIZE * 3 + FACE_GAP * 2 + 2;
    const LAYOUT: Array<[NetFace, number, number]> = [
      ['U', 1, 0],
      ['L', 0, 1],
      ['F', 1, 1],
      ['R', 2, 1],
      ['B', 3, 1],
      ['D', 1, 2],
    ];
    const paths = [];
    for (const [face, fx, fy] of LAYOUT) {
      const ox = 1 + fx * (FACE_SIZE + FACE_GAP);
      const oy = 1 + fy * (FACE_SIZE + FACE_GAP);
      const off = FACE_OFF[face];
      for (let rw = 0; rw < 3; rw++) {
        for (let cl = 0; cl < 3; cl++) {
          const tx = ox + cl * (CELL + TILE_GAP);
          const ty = oy + rw * (CELL + TILE_GAP);
          const stickerR = florianRadii(rw, cl).map(v => Math.max(0, v - BEZEL));
          const color = WCA_COLORS[cubeState[off + rw * 3 + cl]];
          const tileD = roundedTilePath(tx, ty, CELL, stickerR);
          paths.push(<path key={`${face}-${rw}-${cl}`} d={tileD} fill={color} />);
        }
      }
    }
    return (
      <div className="sm-net-wrap">
        <div className="t-well sm-recessed sm-net-box">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="sm-net-svg"
            role="img"
            aria-label="Scrambled 3 by 3 cube net in standard WCA orientation, white top and green front"
          >
            {paths}
          </svg>
        </div>
      </div>
    );
  }, [cubeState]);

  const sliderVal = Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, bpm));
  const tps = (bpm / 60).toFixed(2);
  const soundOpts: Array<[MetronomeSound, string]> = [
    ['click', 'Click'],
    ['wood', 'Wood'],
    ['beep', 'Beep'],
  ];

  return (
    <section className="sm-shell" aria-labelledby="sm-page-title">
      <h1 id="sm-page-title" className="t-canvas-title sm-title">
        Scramble & Metronome
      </h1>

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
              onClick={handleCopy}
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

          {cubeNet}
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
                      setBpmDraft(String(bpmRef.current));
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
