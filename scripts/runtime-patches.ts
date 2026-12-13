/*
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Build-time patches for the generated training runtime.
 *
 * runtime/f2l-flow-runtime.html is the untouched AI Studio export. Every change
 * F2L Flow makes to it lives here as a named patch that must match exactly once,
 * so re-exporting the runtime either applies cleanly or fails the build loudly.
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as acorn from 'acorn';

const root = new URL('../', import.meta.url);
const read = (relativePath: string) => readFileSync(fileURLToPath(new URL(relativePath, root)), 'utf8');

export const RUNTIME_SOURCE_PATH = 'runtime/f2l-flow-runtime.html';

import {ROOT_SW_FALLBACK} from '../src/runtime-source.ts';

const BUNDLE_PATTERN = /(<script id="f2l-bundle"[^>]*>)([\s\S]*?)(<\/script>)/;

export interface RuntimePatch {
  name: string;
  description: string;
  apply(html: string): string;
}

function replaceOnce(source: string, find: string, replacement: string, patchName: string): string {
  const first = source.indexOf(find);
  if (first === -1) throw new Error(`Runtime patch "${patchName}" did not match the runtime.`);
  if (source.indexOf(find, first + find.length) !== -1) throw new Error(`Runtime patch "${patchName}" matched more than once.`);
  return source.slice(0, first) + replacement + source.slice(first + find.length);
}

function editBundle(html: string, patchName: string, edit: (bundle: string) => string): string {
  const match = html.match(BUNDLE_PATTERN);
  if (!match) throw new Error(`Runtime patch "${patchName}": <script id="f2l-bundle"> is missing.`);
  const [whole, open, bundle, close] = match;
  const next = edit(bundle);
  if (next.includes('</script')) throw new Error(`Runtime patch "${patchName}" would close the bundle script early.`);
  return html.replace(whole, () => open + next + close);
}

function findFunctionDeclaration(
  bundle: string,
  label: string,
  predicate: (text: string) => boolean,
): {start: number; end: number} {
  const ast = acorn.parse(bundle, {ecmaVersion: 'latest', sourceType: 'script'}) as unknown as {body: unknown[]};
  const matches: Array<{start: number; end: number}> = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const candidate = node as {type?: string; start: number; end: number; id?: {name: string}};
    if (candidate.type === 'FunctionDeclaration') {
      const text = bundle.slice(candidate.start, candidate.end);
      if (predicate(text)) matches.push(candidate);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object' && 'type' in (value as object)) visit(value);
    }
  };
  visit(ast);
  if (matches.length !== 1) throw new Error(`Expected one ${label} declaration, found ${matches.length}.`);
  return matches[0];
}

/** Finds the exported LearnDetailView function declaration in the bundle. */
export function findLearnDetailView(bundle: string): {start: number; end: number} {
  return findFunctionDeclaration(
    bundle,
    'LearnDetailView',
    text => text.includes('onBackToList:') && text.includes('`Back to case library`'),
  );
}

/** Finds the exported LearnListView function declaration in the bundle. */
export function findLearnListView(bundle: string): {start: number; end: number} {
  return findFunctionDeclaration(
    bundle,
    'LearnListView',
    text => text.includes('Preview slot') && text.includes('All groups'),
  );
}

/** Finds the exported GuideView (Notation Guide) function declaration in the bundle. */
export function findGuideView(bundle: string): {start: number; end: number} {
  return findFunctionDeclaration(
    bundle,
    'GuideView',
    text => text.includes('Notation Guide') && text.includes('Reset to solved'),
  );
}

/** Finds the exported PracticeView function declaration in the bundle. */
export function findPracticeView(bundle: string): {start: number; end: number} {
  return findFunctionDeclaration(
    bundle,
    'PracticeView',
    text => text.includes('Practice Complete') && text.includes('Smart Drill'),
  );
}

/** Finds the exported ProgressView function declaration in the bundle. */
export function findProgressView(bundle: string): {start: number; end: number} {
  return findFunctionDeclaration(
    bundle,
    'ProgressView',
    text => text.includes('Case mastery matrix') && text.includes('Recent practice history'),
  );
}

export const RUNTIME_PATCHES: RuntimePatch[] = [
  {
    name: 'empty-seed-state',
    description: 'Ship no personal seed state so new installs start with empty progress.',
    apply: html => {
      const pattern = /(<script id="f2l-seed-state">)[\s\S]*?(<\/script>)/;
      if (!pattern.test(html)) throw new Error('Runtime patch "empty-seed-state" did not match the runtime.');
      return html.replace(pattern, (_match, open: string, close: string) => `${open}window.__F2L_SEED_STATE__ = null;${close}`);
    },
  },
  {
    name: 'never-overwrite-saved-progress',
    description: 'Only apply a seed when nothing is saved yet, even if the seed ID changes.',
    apply: html => editBundle(html, 'never-overwrite-saved-progress', bundle =>
      replaceOnce(bundle, 'n&&n.state&&n.seedId&&(!e||t!==n.seedId)', 'n&&n.state&&n.seedId&&!e', 'never-overwrite-saved-progress')),
  },
  {
    name: 'remove-root-service-worker',
    description: 'Drop the origin-root /sw.js fallback; the shell registers the scoped worker.',
    apply: html => editBundle(html, 'remove-root-service-worker', bundle =>
      replaceOnce(bundle, ROOT_SW_FALLBACK, '', 'remove-root-service-worker')),
  },
  {
    name: 'learn-shell-spacing',
    description: 'Tighten the Learn tab switcher spacing above the library and notation guide.',
    apply: html => editBundle(html, 'learn-shell-spacing', bundle =>
      replaceOnce(
        bundle,
        'e.page===`learn`&&!e.learnDetail&&(0,L.jsxDEV)(`div`,{className:`space-y-4 sm:space-y-5`,children:[(0,L.jsxDEV)(`div`,{className:`flex items-center justify-between gap-3`,children:(0,L.jsxDEV)(`div`,{role:`tablist`,"aria-label":`Learn sections`',
        'e.page===`learn`&&!e.learnDetail&&(0,L.jsxDEV)(`div`,{className:`space-y-3`,children:[(0,L.jsxDEV)(`div`,{className:`flex items-center justify-between gap-3`,children:(0,L.jsxDEV)(`div`,{role:`tablist`,"aria-label":`Learn sections`',
        'learn-shell-spacing',
      )),
  },
  {
    name: 'learn-library-redesign',
    description: 'Replace the 41-Case Library view with the improved layout in runtime/patches/learn-list-view.js.',
    apply: html => editBundle(html, 'learn-library-redesign', bundle => {
      const {start, end} = findLearnListView(bundle);
      const replacement = read('runtime/patches/learn-list-view.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
      return bundle.slice(0, start) + replacement + bundle.slice(end);
    }),
  },
  {
    name: 'notation-guide-redesign',
    description: 'Replace the Notation Guide view with the streamlined layout in runtime/patches/notation-guide.js.',
    apply: html => editBundle(html, 'notation-guide-redesign', bundle => {
      const {start, end} = findGuideView(bundle);
      const replacement = read('runtime/patches/notation-guide.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
      return bundle.slice(0, start) + replacement + bundle.slice(end);
    }),
  },
  {
    name: 'cube-stage-height',
    description: 'Use the shared slightly lower cube stage height across CubeStage default usages (Practice).',
    apply: html => editBundle(html, 'cube-stage-height', bundle =>
      replaceOnce(bundle, 'heightClass:u=`h-[310px] sm:h-[360px]`', 'heightClass:u=`cd-stage-height`', 'cube-stage-height')),
  },
  {
    name: 'reverse-step-animation',
    description: 'Animate backward face turns in reverse instead of snapping when stepping back.',
    apply: html => editBundle(html, 'reverse-step-animation', bundle => {
      let next = replaceOnce(
        bundle,
        'Pe=(e,t,n)=>{let r=nt(e),i=Ee.current;if(!r||!i)he.current=at(he.current,e),De(),t();else if(typeof window<`u`&&window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches)he.current=at(he.current,e),De(),t();else{i.resetCubieTransforms(),i.syncState(he.current,oe.current,se.current,ce.current);for(let e of i.cubies){let t=r.axis===`x`?e.gx:r.axis===`y`?e.gy:e.gz;r.layers.includes(t)&&i.turnPivot.attach(e.group)}Se.current={token:e,axis:r.axis,layers:r.layers,targetRad:oi.degToRad(r.degrees),elapsedMs:0,durationMs:n??Math.max(110,290/Math.max(.25,P.current)),onComplete:()=>{he.current=at(he.current,e),De(),t()}},Te.current()}}',
        'Pe=(e,t,n,a)=>{let r=nt(e),i=Ee.current;if(!r||!i)he.current=at(he.current,a?vt(e):e),De(),t();else if(typeof window<`u`&&window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches)he.current=at(he.current,a?vt(e):e),De(),t();else{i.resetCubieTransforms(),i.syncState(he.current,oe.current,se.current,ce.current);for(let e of i.cubies){let t=r.axis===`x`?e.gx:r.axis===`y`?e.gy:e.gz;r.layers.includes(t)&&i.turnPivot.attach(e.group)}Se.current={token:e,axis:r.axis,layers:r.layers,targetRad:oi.degToRad(a?-r.degrees:r.degrees),elapsedMs:0,durationMs:n??Math.max(110,290/Math.max(.25,P.current)),onComplete:()=>{he.current=at(he.current,a?vt(e):e),De(),t()}},Te.current()}}',
        'reverse-step-animation:Pe',
      );
      return replaceOnce(
        next,
        'o.dir<0){ke();let e=Math.max(0,ve.current-1);he.current=Me(_e.current.base,_e.current.moves,e),Ae(e),De()}',
        'o.dir<0){if(Se.current||ve.current<=0)return;let e=ve.current-1,t=_e.current.moves[e];he.current=Me(_e.current.base,_e.current.moves,ve.current),Pe(t,()=>{Ae(e)},void 0,!0)}',
        'reverse-step-animation:step',
      );
    }),
  },
  {
    name: 'cube-playback-speed',
    description: 'Calibrate 1x cube playback speed to match the previous 0.5x pace.',
    apply: html => editBundle(html, 'cube-playback-speed', bundle => {
      const next = replaceOnce(
        bundle,
        'Math.max(110,290/Math.max(.25,P.current))',
        'Math.max(110,580/Math.max(.25,P.current))',
        'cube-playback-speed:turn',
      );
      return replaceOnce(
        next,
        'Math.max(40,120/Math.max(.25,P.current))',
        'Math.max(40,240/Math.max(.25,P.current))',
        'cube-playback-speed:gap',
      );
    }),
  },
  {
    name: 'case-detail-redesign',
    description: 'Replace the case detail screen with the redesigned layout in runtime/patches/learn-detail-view.js.',
    apply: html => editBundle(html, 'case-detail-redesign', bundle => {
      const {start, end} = findLearnDetailView(bundle);
      const replacement = read('runtime/patches/learn-detail-view.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
      return bundle.slice(0, start) + replacement + bundle.slice(end);
    }),
  },
  {
    name: 'practice-layout-redesign',
    description: 'Replace PracticeView with the balanced layout in runtime/patches/practice-view.js.',
    apply: html => editBundle(html, 'practice-layout-redesign', bundle => {
      const {start, end} = findPracticeView(bundle);
      const replacement = read('runtime/patches/practice-view.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
      return bundle.slice(0, start) + replacement + bundle.slice(end);
    }),
  },
  {
    name: 'progress-view-redesign',
    description: 'Streamline ProgressView in runtime/patches/progress-view.js.',
    apply: html => editBundle(html, 'progress-view-redesign', bundle => {
      const {start, end} = findProgressView(bundle);
      const replacement = read('runtime/patches/progress-view.js').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
      return bundle.slice(0, start) + replacement + bundle.slice(end);
    }),
  },
  {
    name: 'case-detail-styles',
    description: 'Append the Learn tab stylesheet to the runtime styles.',
    apply: html => {
      const css = read('runtime/patches/learn-detail-view.css');
      const pattern = /(<style id="f2l-styles">[\s\S]*?)(<\/style>)/;
      if (!pattern.test(html)) throw new Error('Runtime patch "case-detail-styles": <style id="f2l-styles"> is missing.');
      return html.replace(pattern, (_match, body: string, close: string) => `${body}\n${css}${close}`);
    },
  },
];

/** Applies every runtime patch to the given export, in order. */
export function patchRuntime(html: string): string {
  return RUNTIME_PATCHES.reduce((current, patch) => patch.apply(current), html);
}

/** Reads the untouched export from disk and returns the patched runtime. */
export function buildPatchedRuntime(): string {
  return patchRuntime(read(RUNTIME_SOURCE_PATH));
}
