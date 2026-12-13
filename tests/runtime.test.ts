import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as acorn from 'acorn';
import {describe, expect, it} from 'vitest';
import {RUNTIME_ENTRY_IDS, ROOT_SW_FALLBACK} from '../src/runtime-source.ts';
import {RUNTIME_PATCHES, RUNTIME_SOURCE_PATH, findLearnDetailView, patchRuntime} from '../scripts/runtime-patches.ts';

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
const sourceHtml = read(RUNTIME_SOURCE_PATH);
const patchedHtml = patchRuntime(sourceHtml);

function scriptContent(html: string, id: string): string {
  const match = html.match(new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)</script>`));
  if (!match) throw new Error(`Missing <script id="${id}">`);
  return match[1];
}

describe('runtime export (untouched)', () => {
  it('exposes every entry point the shell mounts', () => {
    for (const id of RUNTIME_ENTRY_IDS) expect(sourceHtml, `missing #${id}`).toContain(`id="${id}"`);
  });

  it('declares every bundle identifier the case detail patch relies on', () => {
    const bundle = scriptContent(sourceHtml, 'f2l-bundle');
    const names = ['L', 'h', 'Lt', 'It', 'yt', 'bt', 'rt', 'wt', 'xt', 'St', 'ut', 'it', '_t', 'Ud', 'Vd',
      'y', 'T', 'E', 'oe', 'ie', 'N', 'O', 'ae', 'me', 'se', 'he'];
    for (const name of names) {
      expect(bundle, `bundle no longer declares ${name}`).toMatch(new RegExp(`(?:var|let|const|function)\\s+${name.replace('$', '\\$')}\\b|[,{]${name}=`));
    }
  });

  it('contains exactly one LearnDetailView to replace', () => {
    expect(() => findLearnDetailView(scriptContent(sourceHtml, 'f2l-bundle'))).not.toThrow();
  });

  it('applies every patch to the export exactly once', () => {
    let html = sourceHtml;
    for (const patch of RUNTIME_PATCHES) {
      const next = patch.apply(html);
      expect(next, `${patch.name} changed nothing`).not.toBe(html);
      html = next;
    }
  });
});

describe('patched runtime', () => {
  const bundle = scriptContent(patchedHtml, 'f2l-bundle');

  it('ships no personal seed state, so new installs start fresh', () => {
    expect(scriptContent(patchedHtml, 'f2l-seed-state').trim()).toBe('window.__F2L_SEED_STATE__ = null;');
  });

  it('never lets a seed overwrite progress that is already saved', () => {
    expect(bundle).toContain('n&&n.state&&n.seedId&&!e');
    expect(bundle).not.toContain('t!==n.seedId');
  });

  it('drops the origin-root service-worker fallback', () => {
    expect(bundle).not.toContain(ROOT_SW_FALLBACK);
    expect(bundle).not.toContain("register('/sw.js')");
  });

  it('uses the redesigned case detail screen and its styles', () => {
    expect(bundle).toContain('cd-screen');
    expect(bundle).toContain('cd-stage-card');
    expect(bundle.match(/function lf\(\{state:e,onBackToList/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(patchedHtml).toContain('.cd-screen{');
  });

  it('is still a valid script', () => {
    expect(() => acorn.parse(bundle, {ecmaVersion: 'latest', sourceType: 'script'})).not.toThrow();
  });

  it('fails loudly when a patch no longer matches', () => {
    const broken = sourceHtml.replace('n&&n.state&&n.seedId&&(!e||t!==n.seedId)', 'changed');
    expect(() => patchRuntime(broken)).toThrow(/never-overwrite-saved-progress/);
  });
});
