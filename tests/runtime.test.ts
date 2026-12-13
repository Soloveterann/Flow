import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as acorn from 'acorn';
import {describe, expect, it} from 'vitest';
import {RUNTIME_ENTRY_IDS, ROOT_SW_FALLBACK} from '../src/runtime-source.ts';
import {RUNTIME_PATCHES, RUNTIME_SOURCE_PATH, findGuideView, findLearnDetailView, findLearnListView, findPracticeView, findProgressView, patchRuntime} from '../scripts/runtime-patches.ts';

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

  it('declares every bundle identifier the Learn and Practice tab patches rely on', () => {
    const bundle = scriptContent(sourceHtml, 'f2l-bundle');
    const names = ['L', 'h', 'Lt', 'It', 'yt', 'bt', 'rt', 'vt', 'wt', 'xt', 'St', 'ut', 'it', '_t', 'Qe', 'Xe', 'ot', 'lt', 'ft', 'Ud', 'Vd',
      'Gd', 'jt', 'Me', 'Mt', 'of', '_f', 'Ef', 'Tf', 'Df', 'AnimNum',
      'y', 'T', 'E', 'oe', 'ie', 'N', 'O', 'ae', 'me', 'se', 'he', 'ce', 'be', 'ue', 'w', 'C', 'pe', 'F', 'j'];
    for (const name of names) {
      expect(bundle, `bundle no longer declares ${name}`).toMatch(new RegExp(`(?:var|let|const|function)\\s+${name.replace('$', '\\$')}\\b|[,{]${name}=`));
    }
  });

  it('contains exactly one LearnDetailView, LearnListView, GuideView, PracticeView, and ProgressView to replace', () => {
    const bundle = scriptContent(sourceHtml, 'f2l-bundle');
    expect(() => findLearnDetailView(bundle)).not.toThrow();
    expect(() => findLearnListView(bundle)).not.toThrow();
    expect(() => findGuideView(bundle)).not.toThrow();
    expect(() => findPracticeView(bundle)).not.toThrow();
    expect(() => findProgressView(bundle)).not.toThrow();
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

  it('uses the redesigned Learn Library, Notation Guide, Case Detail, and Practice screens', () => {
    expect(bundle).toContain('cd-screen');
    expect(bundle).toContain('cd-stage-dock');
    expect(bundle).toContain('ll-screen');
    expect(bundle).toContain('ll-status-tabs');
    expect(bundle).toContain('ng-screen');
    expect(bundle).toContain('pr-active-screen');
    expect(bundle).toContain('pr-setup-top');
    expect(bundle).toContain('pr-bar-cluster');
    expect(bundle).toContain('pr-bar-speed');
    expect(bundle).not.toContain('pr-setup-card');
    expect(bundle).not.toContain('mb-practice-bar');
    expect(bundle).toContain('pg-screen');
    expect(bundle).toContain('pg-kpis');
    expect(bundle).not.toContain('Recent practice history');
    expect(bundle).not.toContain('Practice shown (');
    expect(bundle).not.toContain('Progress sections');
    expect(bundle.match(/function lf\(\{state:e,onBackToList/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(patchedHtml).toContain('.cd-screen{');
    expect(patchedHtml).toContain('.ll-toolbar{');
    expect(patchedHtml).toContain('.pr-setup-top{');
    expect(patchedHtml).toContain('.pr-grid{');
    expect(patchedHtml).toContain('.pg-kpis{');
  });

  it('uses the shared lower cube stage height across every page', () => {
    expect(bundle).toContain('heightClass:u=`cd-stage-height`');
    expect(bundle).not.toContain('h-[310px] sm:h-[360px]');
    expect(patchedHtml).toContain('.cd-stage-height{height:180px}');
    expect(patchedHtml).toContain('.cd-stage-height{height:220px}');
  });

  it('animates backward step turns in reverse instead of snapping', () => {
    expect(bundle).toContain('targetRad:oi.degToRad(a?-r.degrees:r.degrees)');
    expect(bundle).toContain('Pe(t,()=>{Ae(e)},void 0,!0)');
  });

  it('calibrates 1x playback speed to match the previous 0.5x pace', () => {
    expect(bundle).toContain('Math.max(110,580/Math.max(.25,P.current))');
    expect(bundle).toContain('Math.max(40,240/Math.max(.25,P.current))');
  });

  it('generates short, fresh, non-inverse Practice scrambles across all 164 case-slot pairs', () => {
    const stIdx = bundle.indexOf('var st=null,ct=null');
    const xeIdx = bundle.lastIndexOf('function Xe(', stIdx);
    const ftEnd = bundle.indexOf('function pt(', stIdx);
    const vtIdx = bundle.indexOf('function vt(', ftEnd);
    const btEnd = bundle.indexOf('function xt(', vtIdx);
    const jtIdx = bundle.indexOf('var jt=[', btEnd);
    const jtEnd = bundle.indexOf(',Mt=[', jtIdx);
    const scStart = bundle.indexOf('if (!Of._sc)');
    const scEnd = bundle.indexOf('const activeSlot = Me[', scStart);
    const harness = `
      var Ne=["U","D","F","B","L","R"],Ye="#9AA3B2",Je={},Me=["Front Right","Front Left","Back Right","Back Left"];
      ${bundle.slice(xeIdx, ftEnd)}
      ${bundle.slice(vtIdx, btEnd)}
      ${bundle.slice(jtIdx, jtEnd)}
      function Of(){}
      ${bundle.slice(scStart, scEnd)}
      return {Of, jt, rt, vt, bt, ut};
    `;
    const api = new Function(harness)() as {
      Of: {_sc: (slotData: unknown, slot: string, auf: string, pref: string, prev: string) => string};
      jt: Array<{case: number; slots: Record<string, {algorithm: string; setup: string; alternatives: string[]}>}>;
      rt: (s: string) => string[];
      vt: (m: string) => string;
      bt: (a: string, auf: string) => string;
      ut: (setup: string, alg: string) => boolean;
    };
    let totalMoves = 0;
    for (const c of api.jt) {
      for (const [slot, info] of Object.entries(c.slots)) {
        const s1 = api.Of._sc(info, slot, '', info.algorithm, '');
        const s2 = api.Of._sc(info, slot, '', info.algorithm, s1);
        const inverse = api.rt(info.algorithm).reverse().map(api.vt).join(' ');
        const len = api.rt(s1).length;
        totalMoves += len;
        expect(s1, `F2L-${c.case} ${slot} empty`).toBeTruthy();
        expect(s1, `F2L-${c.case} ${slot} matched canonical setup`).not.toBe(info.setup);
        expect(s1, `F2L-${c.case} ${slot} matched solution inverse`).not.toBe(inverse);
        expect(s2, `F2L-${c.case} ${slot} did not vary on restart`).not.toBe(s1);
        expect(len, `F2L-${c.case} ${slot} too long: ${s1}`).toBeLessThanOrEqual(18);
        expect(api.ut(s1, info.algorithm), `F2L-${c.case} ${slot} failed solution check: ${s1}`).toBe(true);
      }
    }
    expect(totalMoves / (api.jt.length * 4)).toBeLessThanOrEqual(12);
  }, 15000);

  it('is still a valid script', () => {
    expect(() => acorn.parse(bundle, {ecmaVersion: 'latest', sourceType: 'script'})).not.toThrow();
  });

  it('fails loudly when a patch no longer matches', () => {
    const broken = sourceHtml.replace('n&&n.state&&n.seedId&&(!e||t!==n.seedId)', 'changed');
    expect(() => patchRuntime(broken)).toThrow(/never-overwrite-saved-progress/);
  });
});
