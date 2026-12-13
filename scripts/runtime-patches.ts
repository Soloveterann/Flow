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

/** Finds the exported LearnDetailView function declaration in the bundle. */
export function findLearnDetailView(bundle: string): {start: number; end: number} {
  const ast = acorn.parse(bundle, {ecmaVersion: 'latest', sourceType: 'script'}) as unknown as {body: unknown[]};
  const matches: Array<{start: number; end: number}> = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const candidate = node as {type?: string; start: number; end: number; id?: {name: string}};
    if (candidate.type === 'FunctionDeclaration') {
      const text = bundle.slice(candidate.start, candidate.end);
      if (text.includes('onBackToList:') && text.includes('`Back to case library`')) matches.push(candidate);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object' && 'type' in (value as object)) visit(value);
    }
  };
  visit(ast);
  if (matches.length !== 1) throw new Error(`Expected one LearnDetailView declaration, found ${matches.length}.`);
  return matches[0];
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
    name: 'notation-guide-cube-size',
    description: 'Give the Notation Guide cube the same box as Practice: same height, padding and half-width column.',
    apply: html => editBundle(html, 'notation-guide-cube-size', bundle => {
      let next = replaceOnce(bundle,
        '`lg:col-span-5 sticky top-[60px] lg:top-20 z-20 t-card-solid p-3 sm:p-4 lg:p-5 space-y-2.5 lg:space-y-4`',
        '`lg:col-span-6 sticky top-[60px] lg:top-20 z-20 t-card-solid p-4 sm:p-6 space-y-4`', 'notation-guide-cube-size');
      next = replaceOnce(next, 'heightClass:`h-[180px] sm:h-[220px] lg:h-[330px]`', 'heightClass:`h-[310px] sm:h-[360px]`', 'notation-guide-cube-size');
      return replaceOnce(next, '`lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4`', '`lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4`', 'notation-guide-cube-size');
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
    name: 'case-detail-styles',
    description: 'Append the case detail stylesheet to the runtime styles.',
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
