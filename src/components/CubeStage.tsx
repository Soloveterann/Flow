import {useEffect, useRef, useState} from 'react';
import {Check, ChevronDown, Keyboard, RotateCcw, SlidersHorizontal, Undo2, X} from 'lucide-react';
import * as THREE from 'three';
import {
  applyMove,
  applyMoves,
  createSolvedCube,
  CROSS_COLORS,
  getDefaultOrbit,
  invertMove,
  mapKeyToMove,
  parseMove,
  tokenizeMoves,
  type CubeStickerMap,
  type OrbitAngles,
} from '../domain/cube';
import type {
  CrossColor,
  CubeSequence,
  MaskingMode,
  SlotBadgeInfo,
  SlotName,
  StageJumpRequest,
  StageStepRequest,
} from '../types';
import {createCubeModel, createShadowTexture, isSoftwareGl, setupLighting, type CubeModelHandle} from './three/cubeModel';

const SLOT_BUTTON_POSITIONS: Array<{slot: SlotName; positionClass: string}> = [
  {slot: 'Back Left', positionClass: 'top-3 left-3'},
  {slot: 'Back Right', positionClass: 'top-3 right-3'},
  {slot: 'Front Left', positionClass: 'bottom-3 left-3'},
  {slot: 'Front Right', positionClass: 'bottom-3 right-3'},
];

const VIEW_PRESETS = [
  {id: 'front', label: 'Front'},
  {id: 'right', label: 'Right'},
  {id: 'left', label: 'Left'},
  {id: 'back', label: 'Back'},
  {id: 'top', label: 'Top'},
] as const;

const MASKING_OPTIONS: Array<{id: MaskingMode; label: string}> = [
  {id: 'f2l-focus', label: 'F2L Focus'},
  {id: 'dim-ll', label: 'Dim U'},
  {id: 'full', label: 'Full'},
];

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

interface TurnAnimState {
  token: string;
  axis: 'x' | 'y' | 'z';
  layers: number[];
  targetRad: number;
  elapsedMs: number;
  durationMs: number;
  onComplete: () => void;
}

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [glError, setGlError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [wideMoves, setWideMoves] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [manualMoves, setManualMoves] = useState<string[]>([]);

  const slotRef = useRef(activeSlot);
  const crossRef = useRef(crossColor);
  const maskRef = useRef(maskingMode);
  const speedRef = useRef(speed);
  const wideRef = useRef(wideMoves);
  const disableSpaceRef = useRef(disableSpacePlay);
  const onIndexChangeRef = useRef(onIndexChange);
  const onPlayingChangeRef = useRef(onPlayingChange);
  const onKeyboardStepRef = useRef(onKeyboardStep);
  const onKeyboardTogglePlayRef = useRef(onKeyboardTogglePlay);

  slotRef.current = activeSlot;
  crossRef.current = crossColor;
  maskRef.current = maskingMode;
  speedRef.current = speed;
  wideRef.current = wideMoves;
  disableSpaceRef.current = disableSpacePlay;
  onIndexChangeRef.current = onIndexChange;
  onPlayingChangeRef.current = onPlayingChange;
  onKeyboardStepRef.current = onKeyboardStep;
  onKeyboardTogglePlayRef.current = onKeyboardTogglePlay;

  const cubeStateRef = useRef<CubeStickerMap>(createSolvedCube());
  const seqRef = useRef<CubeSequence>(sequence);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const playTimerRef = useRef<number | null>(null);
  const animRef = useRef<TurnAnimState | null>(null);
  const manualQueueRef = useRef<Array<{token: string; isUndo: boolean}>>([]);
  const manualListRef = useRef<string[]>([]);
  const orbitCurRef = useRef<OrbitAngles>(getDefaultOrbit(activeSlot));
  const orbitTargetRef = useRef<OrbitAngles>(getDefaultOrbit(activeSlot));
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{x: number; y: number}>({x: 0, y: 0});
  const requestRenderRef = useRef<() => void>(() => {});
  const modelRef = useRef<CubeModelHandle | null>(null);

  const syncVisuals = () => {
    const model = modelRef.current;
    if (!model) return;
    model.resetCubieTransforms();
    model.syncState(cubeStateRef.current, slotRef.current, crossRef.current, maskRef.current);
    requestRenderRef.current();
  };

  const clearPlayTimer = () => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
  };

  const stopAnimations = () => {
    animRef.current = null;
    manualQueueRef.current = [];
    modelRef.current?.resetCubieTransforms();
  };

  const setIndex = (idx: number) => {
    indexRef.current = idx;
    onIndexChangeRef.current?.(idx);
  };

  const setPlaying = (val: boolean) => {
    playingRef.current = val;
    onPlayingChangeRef.current?.(val);
  };

  const computeStateAt = (base: string, moves: string[], count: number): CubeStickerMap => {
    const baseTokens = tokenizeMoves(base);
    return applyMoves(applyMoves(createSolvedCube(), baseTokens), moves.slice(0, count));
  };

  const clearManualMoves = () => {
    manualListRef.current = [];
    manualQueueRef.current = [];
    setManualMoves([]);
  };

  const animateTurn = (token: string, onDone: () => void, durationOverride?: number, reverse?: boolean) => {
    const parsed = parseMove(token);
    const model = modelRef.current;
    const effectiveToken = reverse ? invertMove(token) : token;
    if (!parsed || !model) {
      cubeStateRef.current = applyMove(cubeStateRef.current, effectiveToken);
      syncVisuals();
      onDone();
      return;
    }
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      cubeStateRef.current = applyMove(cubeStateRef.current, effectiveToken);
      syncVisuals();
      onDone();
      return;
    }
    model.resetCubieTransforms();
    model.syncState(cubeStateRef.current, slotRef.current, crossRef.current, maskRef.current);
    for (const cubie of model.cubies) {
      const coord = parsed.axis === 'x' ? cubie.gx : parsed.axis === 'y' ? cubie.gy : cubie.gz;
      if (parsed.layers.includes(coord)) {
        model.turnPivot.attach(cubie.group);
      }
    }
    const deg = reverse ? -parsed.degrees : parsed.degrees;
    animRef.current = {
      token,
      axis: parsed.axis,
      layers: parsed.layers,
      targetRad: THREE.MathUtils.degToRad(deg),
      elapsedMs: 0,
      durationMs: durationOverride ?? Math.max(110, 580 / Math.max(0.25, speedRef.current)),
      onComplete: () => {
        cubeStateRef.current = applyMove(cubeStateRef.current, effectiveToken);
        syncVisuals();
        onDone();
      },
    };
    requestRenderRef.current();
  };

  const flushManualQueue = () => {
    if (animRef.current) return;
    const next = manualQueueRef.current.shift();
    if (!next) return;
    animateTurn(
      next.token,
      () => {
        manualListRef.current = next.isUndo
          ? manualListRef.current.slice(0, -1)
          : [...manualListRef.current, next.token];
        setManualMoves([...manualListRef.current]);
        flushManualQueue();
      },
      145,
    );
  };

  const enqueueManualMove = (token: string, isUndo = false) => {
    clearPlayTimer();
    if (playingRef.current) setPlaying(false);
    manualQueueRef.current.push({token, isUndo});
    flushManualQueue();
  };

  const resetStageToCurrentStep = () => {
    clearPlayTimer();
    stopAnimations();
    setPlaying(false);
    clearManualMoves();
    cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, indexRef.current);
    syncVisuals();
  };

  const runPlaybackLoop = () => {
    clearPlayTimer();
    if (!playingRef.current) return;
    const moves = seqRef.current.moves;
    if (indexRef.current >= moves.length) {
      setPlaying(false);
      return;
    }
    const token = moves[indexRef.current];
    animateTurn(token, () => {
      const nextIdx = indexRef.current + 1;
      setIndex(nextIdx);
      if (!playingRef.current) return;
      if (nextIdx >= seqRef.current.moves.length) {
        setPlaying(false);
        return;
      }
      const gap = Math.max(40, 240 / Math.max(0.25, speedRef.current));
      playTimerRef.current = window.setTimeout(() => {
        runPlaybackLoop();
      }, gap);
    });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    const softwareGl = isSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !softwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setGlError(err instanceof Error ? err.message : 'WebGL could not be initialized.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    const cleanupLights = setupLighting(scene);
    const model = createCubeModel();
    modelRef.current = model;
    scene.add(model.cubeRoot);

    const shadowTex = createShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.34,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.02;
    scene.add(shadowPlane);

    const domEl = renderer.domElement;
    domEl.style.cssText = 'width:100%;height:100%;display:block;';
    container.innerHTML = '';
    container.appendChild(domEl);

    const updateSize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    };

    updateSize();
    cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, indexRef.current);
    model.syncState(cubeStateRef.current, slotRef.current, crossRef.current, maskRef.current);
    if (!softwareGl) renderer.compile(scene, camera);

    let rafId = 0;
    let fenceTimer = 0;
    let rendering = false;
    let needsAnother = false;
    let lastTs = performance.now();

    const waitSoftwareSync = (cb: () => void) => {
      const gl = renderer.getContext();
      if (!('fenceSync' in gl) || typeof gl.fenceSync !== 'function') {
        fenceTimer = window.setTimeout(cb, 80);
        return;
      }
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (status === gl2.UNSIGNALED) {
          fenceTimer = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          fenceTimer = window.setTimeout(cb, 80);
        }
      };
      fenceTimer = window.setTimeout(poll, 5);
    };

    const drawFrame = (ts: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      let activeMotion = false;

      const cur = orbitCurRef.current;
      const tgt = orbitTargetRef.current;
      const dTheta = shortestAngleDiff(cur.theta, tgt.theta);
      const dPhi = tgt.phi - cur.phi;
      if (Math.abs(dTheta) > 0.001 || Math.abs(dPhi) > 0.001) {
        const k = 1 - Math.exp(-12 * dt);
        cur.theta += dTheta * k;
        cur.phi += dPhi * k;
        activeMotion = true;
      } else {
        cur.theta = tgt.theta;
        cur.phi = tgt.phi;
      }

      const aspectClamped = Math.max(0.45, Math.min(2.5, camera.aspect || 1));
      const dist = Math.max(6.4, 6.6 / aspectClamped) / (2 * Math.tan(THREE.MathUtils.degToRad(17)));
      camera.position.set(
        dist * Math.sin(cur.phi) * Math.sin(cur.theta),
        dist * Math.cos(cur.phi),
        dist * Math.sin(cur.phi) * Math.cos(cur.theta),
      );
      camera.lookAt(0, -0.04, 0);

      const anim = animRef.current;
      if (anim) {
        anim.elapsedMs += dt * 1000;
        const p = Math.min(1, anim.elapsedMs / anim.durationMs);
        const eased = 1 - (1 - p) ** 3;
        model.turnPivot.rotation[anim.axis] = anim.targetRad * eased;
        if (p >= 1) {
          animRef.current = null;
          anim.onComplete();
        } else {
          activeMotion = true;
        }
      }

      renderer.render(scene, camera);

      const finishTick = () => {
        rendering = false;
        if (!disposed && (needsAnother || activeMotion)) {
          needsAnother = false;
          scheduleRender();
        }
      };

      if (softwareGl) waitSoftwareSync(finishTick);
      else finishTick();
    };

    const scheduleRender = () => {
      if (disposed) return;
      if (rendering) {
        needsAnother = true;
      } else {
        rendering = true;
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    requestRenderRef.current = scheduleRender;
    scheduleRender();

    const observer = new ResizeObserver(() => {
      updateSize();
      scheduleRender();
    });
    observer.observe(container);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setGlError('3D graphics context paused. Reload or switch tabs to restore.');
    };
    const onContextRestored = () => {
      setGlError(null);
      scheduleRender();
    };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      disposed = true;
      clearPlayTimer();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fenceTimer);
      observer.disconnect();
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      shadowPlane.geometry.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      model.dispose();
      cleanupLights();
      renderer.dispose();
      modelRef.current = null;
    };
  }, []);

  useEffect(() => {
    syncVisuals();
  }, [activeSlot, crossColor, maskingMode]);

  useEffect(() => {
    seqRef.current = sequence;
    clearPlayTimer();
    stopAnimations();
    clearManualMoves();
    cubeStateRef.current = computeStateAt(sequence.base, sequence.moves, 0);
    setIndex(0);
    syncVisuals();
    if (sequence.autoPlay && sequence.moves.length > 0) {
      setPlaying(true);
      playTimerRef.current = window.setTimeout(() => {
        runPlaybackLoop();
      }, 60);
    } else {
      setPlaying(false);
    }
  }, [sequence.id]);

  const prevToggleRef = useRef(togglePlayRequest);
  useEffect(() => {
    if (togglePlayRequest !== undefined && togglePlayRequest !== prevToggleRef.current) {
      prevToggleRef.current = togglePlayRequest;
      clearManualMoves();
      if (playingRef.current) {
        setPlaying(false);
        clearPlayTimer();
      } else if (!animRef.current) {
        if (indexRef.current >= seqRef.current.moves.length) {
          cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, 0);
          setIndex(0);
          syncVisuals();
        } else {
          cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, indexRef.current);
          syncVisuals();
        }
        if (seqRef.current.moves.length > 0) {
          setPlaying(true);
          runPlaybackLoop();
        }
      }
    }
  }, [togglePlayRequest]);

  const prevStepRef = useRef<number | null>(null);
  useEffect(() => {
    if (stepRequest && stepRequest.id !== prevStepRef.current) {
      prevStepRef.current = stepRequest.id;
      clearPlayTimer();
      setPlaying(false);
      clearManualMoves();
      if (stepRequest.dir < 0) {
        if (animRef.current || indexRef.current <= 0) return;
        const targetIdx = indexRef.current - 1;
        const token = seqRef.current.moves[targetIdx];
        cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, indexRef.current);
        animateTurn(token, () => setIndex(targetIdx), undefined, true);
      } else {
        if (animRef.current) return;
        const moves = seqRef.current.moves;
        if (indexRef.current >= moves.length) return;
        cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, indexRef.current);
        const token = moves[indexRef.current];
        animateTurn(token, () => setIndex(indexRef.current + 1));
      }
    }
  }, [stepRequest?.id]);

  const prevJumpRef = useRef<number | null>(null);
  useEffect(() => {
    if (!jumpRequest || jumpRequest.id === prevJumpRef.current) return;
    prevJumpRef.current = jumpRequest.id;
    clearPlayTimer();
    stopAnimations();
    clearManualMoves();
    setPlaying(false);
    const clamped = Math.max(0, Math.min(seqRef.current.moves.length, jumpRequest.index));
    cubeStateRef.current = computeStateAt(seqRef.current.base, seqRef.current.moves, clamped);
    setIndex(clamped);
    syncVisuals();
  }, [jumpRequest?.id]);

  useEffect(() => {
    if (!enableKeyboardMoves) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || isEditableElement(ev.target) || document.querySelector('[role="dialog"]')) {
        return;
      }
      if (ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        setWideMoves(v => !v);
        return;
      }
      if (ev.key === '0') {
        ev.preventDefault();
        resetStageToCurrentStep();
        return;
      }
      if (ev.key === 'Backspace') {
        const last = manualListRef.current[manualListRef.current.length - 1];
        if (last) {
          ev.preventDefault();
          enqueueManualMove(invertMove(last), true);
        }
        return;
      }
      if (ev.key === 'ArrowLeft') {
        if (onKeyboardStepRef.current) {
          ev.preventDefault();
          onKeyboardStepRef.current(-1);
        }
        return;
      }
      if (ev.key === 'ArrowRight') {
        if (onKeyboardStepRef.current) {
          ev.preventDefault();
          onKeyboardStepRef.current(1);
        }
        return;
      }
      if (ev.code === 'Space' && !disableSpaceRef.current) {
        if (onKeyboardTogglePlayRef.current && seqRef.current.moves.length > 0) {
          ev.preventDefault();
          onKeyboardTogglePlayRef.current();
        }
        return;
      }
      const mapped = mapKeyToMove(ev.key, ev.shiftKey, wideRef.current);
      if (mapped) {
        ev.preventDefault();
        enqueueManualMove(mapped, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboardMoves]);

  const setCameraPreset = (preset: 'front' | 'right' | 'left' | 'back' | 'top' | 'reset') => {
    const def = getDefaultOrbit(slotRef.current);
    const map: Record<typeof preset, OrbitAngles> = {
      front: {theta: 0.42, phi: 1.08},
      right: {theta: Math.PI / 2 + 0.35, phi: 1.08},
      left: {theta: -Math.PI / 2 - 0.35, phi: 1.08},
      back: {theta: Math.PI - 0.42, phi: 1.08},
      top: {theta: def.theta, phi: 0.32},
      reset: def,
    };
    orbitTargetRef.current = map[preset];
    requestRenderRef.current();
  };

  const prevResetSignalRef = useRef(resetCameraSignal);
  useEffect(() => {
    if (resetCameraSignal !== undefined && resetCameraSignal !== prevResetSignalRef.current) {
      prevResetSignalRef.current = resetCameraSignal;
      setCameraPreset('reset');
    }
  }, [resetCameraSignal]);

  const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    setIsDragging(true);
    lastPointerRef.current = {x: ev.clientX, y: ev.clientY};
    ev.currentTarget.setPointerCapture(ev.pointerId);
  };

  const onPointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = ev.clientX - lastPointerRef.current.x;
    const dy = ev.clientY - lastPointerRef.current.y;
    lastPointerRef.current = {x: ev.clientX, y: ev.clientY};
    const nextTheta = orbitTargetRef.current.theta - dx * 0.011;
    const nextPhi = Math.max(0.18, Math.min(Math.PI - 0.18, orbitTargetRef.current.phi - dy * 0.01));
    orbitTargetRef.current = {theta: nextTheta, phi: nextPhi};
    requestRenderRef.current();
  };

  const onPointerEnd = () => {
    draggingRef.current = false;
    setIsDragging(false);
  };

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
        {glError && (
          <div className="t-well absolute inset-0 flex items-center justify-center p-6 text-center text-sm t-text">
            {glError}
          </div>
        )}
        {onSelectSlot ? (
          <>
            {SLOT_BUTTON_POSITIONS.map(({slot, positionClass}) => {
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
                  className={`absolute ${positionClass} z-10 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap transition-all cursor-pointer select-none ${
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
                </button>
              );
            })}
            <div
              className="hidden sm:block pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px]"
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
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const last = manualListRef.current[manualListRef.current.length - 1];
                if (last) enqueueManualMove(invertMove(last), true);
              }}
              className="t-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              Undo
            </button>
            <button
              type="button"
              onClick={resetStageToCurrentStep}
              className="t-btn-secondary px-2 py-1 text-[11px] font-medium cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      <div className={`${hideToolbarOnMobile ? 'hidden lg:flex' : 'flex'} items-center justify-between gap-2`}>
        <button
          type="button"
          onClick={() => setCameraPreset('reset')}
          title="Reset to front isometric view"
          className="t-well-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          aria-expanded={toolsOpen}
          onClick={() => setToolsOpen(v => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            toolsOpen ? 't-btn-accent-soft font-semibold' : 't-well-btn'
          }`}
          style={{borderRadius: 'var(--t-radius-btn)'}}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Tools</span>
          {showMaskControls && (
            <span className="text-[11px] opacity-80">
              · {MASKING_OPTIONS.find(m => m.id === maskingMode)?.label || 'Dim U'}
            </span>
          )}
          {showMaskControls && onChangeCrossColor && (
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
              style={{backgroundColor: CROSS_COLORS[crossColor].swatch}}
              aria-hidden="true"
            />
          )}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {toolsOpen && (
        <div className={`${hideToolbarOnMobile ? 'hidden lg:block' : ''} t-well p-3 space-y-3 text-xs`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="t-muted text-[11px] mr-1">View</span>
              {VIEW_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCameraPreset(p.id)}
                  className="t-btn-secondary px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            {showMaskControls && onChangeMasking && (
              <div
                className="flex items-center gap-0.5 p-0.5"
                style={{backgroundColor: 'var(--t-surface-solid)', borderRadius: 'var(--t-radius-btn)'}}
              >
                {MASKING_OPTIONS.map(m => {
                  const selected = maskingMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeMasking(m.id)}
                      className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected ? 't-btn-accent-soft font-semibold' : 't-well-btn bg-transparent'
                      }`}
                      style={{borderRadius: 'var(--t-radius-btn)'}}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {showMaskControls && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t t-divider">
              {onChangeCrossColor ? (
                <div className="flex items-center gap-2">
                  <span className="t-muted text-[11px]">Cross</span>
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(CROSS_COLORS) as CrossColor[]).map(cId => {
                      const info = CROSS_COLORS[cId];
                      const active = crossColor === cId;
                      return (
                        <button
                          key={cId}
                          type="button"
                          onClick={() => onChangeCrossColor(cId)}
                          title={`${info.label} cross`}
                          aria-label={`Set cross color to ${info.label}`}
                          className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                            active ? 'scale-110' : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: info.swatch,
                            borderColor: active ? 'var(--t-text)' : 'var(--t-border)',
                            boxShadow: active ? '0 0 0 2px var(--t-accent)' : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                <span />
              )}

              {enableKeyboardMoves && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWideMoves(v => !v)}
                    title="Toggle wide turns (W key)"
                    className={`px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      wideMoves ? 't-btn-accent-solid font-semibold' : 't-btn-secondary'
                    }`}
                  >
                    Wide {wideMoves ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setKeysOpen(v => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                      keysOpen ? 't-btn-accent-soft font-semibold' : 't-btn-secondary'
                    }`}
                  >
                    <Keyboard className="w-3 h-3" />
                    Keys
                  </button>
                </div>
              )}
            </div>
          )}

          {keysOpen && (
            <div className="pt-2.5 border-t t-divider space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold t-text">Keyboard cube & playback shortcuts</span>
                <button
                  type="button"
                  onClick={() => setKeysOpen(false)}
                  aria-label="Close keyboard shortcuts"
                  className="t-muted hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] t-muted">
                <div>
                  <span className="font-mono t-text">U R F D L B</span> — Clockwise turns
                </div>
                <div>
                  <span className="font-mono t-text">Shift + Key</span> — Prime (&apos;) turns
                </div>
                <div>
                  <span className="font-mono t-text">M E S / X Y Z</span> — Slices & cube rotations
                </div>
                <div>
                  <span className="font-mono t-text">W</span> — Toggle wide moves (r u f…)
                </div>
                <div>
                  <span className="font-mono t-text">Backspace / 0</span> — Undo move / Reset stage
                </div>
                <div>
                  <span className="font-mono t-text">← / →</span> — Step algorithm sequence
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
