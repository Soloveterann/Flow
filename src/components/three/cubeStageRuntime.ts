import * as THREE from 'three';
import {applyMoves, createSolvedCube, tokenizeMoves, type CubeStickerMap, type OrbitAngles} from '../../domain/cube';
import type {CrossColor, MaskingMode, SlotName} from '../../types';
import {createCubeModel, createShadowTexture, isSoftwareGl, setupLighting, type CubeModelHandle} from './cubeModel';

export interface TurnAnimState {
  token: string;
  axis: 'x' | 'y' | 'z';
  layers: number[];
  targetRad: number;
  elapsedMs: number;
  durationMs: number;
  onComplete: () => void;
}

export function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function computeCubeStateAt(base: string, moves: string[], count: number): CubeStickerMap {
  const baseTokens = tokenizeMoves(base);
  return applyMoves(applyMoves(createSolvedCube(), baseTokens), moves.slice(0, count));
}

export interface MountCubeRuntimeParams {
  container: HTMLDivElement;
  initialState: CubeStickerMap;
  initialSlot: SlotName;
  initialCrossColor: CrossColor;
  initialMaskingMode: MaskingMode;
  orbitCurRef: {current: OrbitAngles};
  orbitTargetRef: {current: OrbitAngles};
  animRef: {current: TurnAnimState | null};
  onModelReady: (model: CubeModelHandle | null) => void;
  onScheduleRenderBind: (fn: () => void) => void;
  onFirstRender: () => void;
  onContextLostError: (msg: string) => void;
  onContextRestoredOk: () => void;
  onInitError: (msg: string) => void;
}

export function mountCubeStageRuntime({
  container,
  initialState,
  initialSlot,
  initialCrossColor,
  initialMaskingMode,
  orbitCurRef,
  orbitTargetRef,
  animRef,
  onModelReady,
  onScheduleRenderBind,
  onFirstRender,
  onContextLostError,
  onContextRestoredOk,
  onInitError,
}: MountCubeRuntimeParams): () => void {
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
    onInitError(err instanceof Error ? err.message : 'WebGL could not be initialized.');
    return () => {};
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  const cleanupLights = setupLighting(scene);
  const model = createCubeModel();
  onModelReady(model);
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
  model.syncState(initialState, initialSlot, initialCrossColor, initialMaskingMode);
  if (!softwareGl) renderer.compile(scene, camera);

  let rafId = 0;
  let fenceTimer = 0;
  let rendering = false;
  let needsAnother = false;
  let hasRenderedOnce = false;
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
    if (!hasRenderedOnce) {
      hasRenderedOnce = true;
      onFirstRender();
    }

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

  onScheduleRenderBind(scheduleRender);
  scheduleRender();

  const observer = new ResizeObserver(() => {
    updateSize();
    scheduleRender();
  });
  observer.observe(container);

  const onContextLost = (ev: Event) => {
    ev.preventDefault();
    onContextLostError('3D graphics context paused. Reload or tap Retry to restore.');
  };
  const onContextRestored = () => {
    onContextRestoredOk();
    scheduleRender();
  };
  domEl.addEventListener('webglcontextlost', onContextLost);
  domEl.addEventListener('webglcontextrestored', onContextRestored);

  return () => {
    disposed = true;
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
    onModelReady(null);
  };
}
