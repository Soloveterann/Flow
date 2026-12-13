import {Check, Moon, Sun} from 'lucide-react';
import {GLASS_PRESETS, getGlassLabel, isSolidTheme, NEW_THEMES, ORIGINAL_THEMES} from '../data/themes';
import {CROSS_COLORS} from '../domain/cube';
import type {AppState, ColorMode, CrossColor, MaskingMode, PracticeOrder, ThemeId} from '../types';
import {PwaSettingsInstallCard} from '../components/PwaOverlays';

export interface SettingsPageProps {
  state: AppState;
  onChangeOrder: (order: PracticeOrder) => void;
  onToggleTimer: (enabled: boolean) => void;
  onToggleRandomAuf: (enabled: boolean) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onChangeGlassLevel: (level: number) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onResetJourney: () => void;
}

export function SettingsPage({
  state,
  onChangeOrder,
  onToggleTimer,
  onToggleRandomAuf,
  onChangeTheme,
  onChangeColorMode,
  onChangeGlassLevel,
  onChangeCrossColor,
  onChangeMasking,
  onResetJourney,
}: SettingsPageProps) {
  const solidTheme = isSolidTheme(state.theme);
  const glassLevel = solidTheme ? 0 : state.glassLevel;
  const glassLabel = getGlassLabel(glassLevel);
  const previewAlphaPct = Math.round((0.94 - (glassLevel / 100) * 0.68) * 100);
  const glassActive = glassLevel > 0;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <p className="text-xs font-medium t-canvas-muted">Preferences & Data</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight t-canvas-title">Settings</h1>
      </div>

      <PwaSettingsInstallCard />

      <details className="t-card sf-appear">
        <summary className="sf-appear-summary">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold t-text">Appearance</div>
            <div className="text-xs t-muted">Choose a theme, light/dark mode, and glass transparency.</div>
          </div>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="sf-appear-chev"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>

        <div className="sf-appear-body space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold t-text">Visual Theme & Liquid Glass</h2>
              <p className="text-xs t-muted">Choose a theme, light/dark mode, and glass transparency.</p>
            </div>
            <div className="t-well p-1 inline-flex items-center gap-1 shrink-0" role="group" aria-label="Color mode">
              <button
                type="button"
                onClick={() => onChangeColorMode('light')}
                aria-pressed={state.colorMode === 'light'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  state.colorMode === 'light' ? 't-btn-accent-soft' : ''
                }`}
                style={{
                  borderRadius: 'var(--t-radius-btn)',
                  color: state.colorMode === 'light' ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)',
                }}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => onChangeColorMode('dark')}
                aria-pressed={state.colorMode === 'dark'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  state.colorMode === 'dark' ? 't-btn-accent-soft' : ''
                }`}
                style={{
                  borderRadius: 'var(--t-radius-btn)',
                  color: state.colorMode === 'dark' ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)',
                }}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className={`t-well p-4 space-y-3 ${solidTheme ? 'opacity-50 pointer-events-none' : ''}`} aria-disabled={solidTheme}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold t-text">Liquid Glass Transparency</span>
                  <span className="text-xs font-mono tabular-nums t-accent font-semibold">
                    {solidTheme ? 'Solid in this theme' : `${glassLabel} · ${glassLevel}%`}
                  </span>
                </div>
                <p className="text-[11px] t-muted mt-0.5">Adjust surface transparency from solid to clear.</p>
              </div>
              <div className="inline-flex items-center gap-1">
                {GLASS_PRESETS.map(preset => {
                  const active =
                    (preset.value === 0 && glassLevel === 0) ||
                    (preset.value > 0 && glassLevel > 0 && glassLabel === preset.label);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeGlassLevel(preset.value)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        active ? 't-btn-accent-soft' : 't-btn-secondary'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={glassLevel}
                onChange={ev => onChangeGlassLevel(Number(ev.target.value))}
                aria-label="Liquid Glass transparency level"
                className="t-glass-slider w-full block"
              />
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums t-muted">
                <span>0% Off</span>
                <span>35% Matte</span>
                <span>65% Glass</span>
                <span>100% Clear</span>
              </div>
            </div>
          </div>

          {[
            {id: 'new', title: 'New 10 — Signature Themes', items: NEW_THEMES},
            {id: 'original', title: 'Original 12', items: ORIGINAL_THEMES},
          ].map(group => (
            <div key={group.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider t-muted">{group.title}</h3>
                <span className="text-[11px] font-mono tabular-nums t-muted">{group.items.length} themes</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {group.items.map(item => {
                  const selected = state.theme === item.id;
                  const pal = item.palettes[state.colorMode];
                  const cardBg = glassActive
                    ? `color-mix(in srgb, ${pal.surface} ${previewAlphaPct}%, transparent)`
                    : pal.surfacePreview || pal.surface;
                  const ctaBg = pal.ctaBg;
                  const borderSpec = `${pal.borderWidth || '1.5px'} ${pal.borderStyle || 'solid'} ${pal.border}`;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeTheme(item.id)}
                      aria-pressed={selected}
                      className={`group text-left p-3 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        selected ? 't-btn-accent-soft' : 't-well'
                      }`}
                      style={{
                        borderRadius: 'var(--t-radius-well)',
                        boxShadow: selected ? '0 0 0 2px var(--t-accent)' : 'inset 0 0 0 1px var(--t-border)',
                      }}
                    >
                      <div
                        className="w-full h-24 p-2.5 flex flex-col justify-between overflow-hidden relative"
                        style={{
                          backgroundColor: pal.canvas,
                          borderRadius: pal.radius,
                          border: `1px solid ${pal.border}`,
                          backgroundImage:
                            pal.canvasPreviewBg ||
                            (glassActive ? `radial-gradient(circle at 22% 20%, ${pal.accent}44, transparent 58%)` : undefined),
                          backgroundSize: pal.canvasPreviewSize,
                        }}
                      >
                        <div
                          className="w-full flex-1 p-2 flex flex-col justify-between relative overflow-hidden"
                          style={{
                            background: cardBg,
                            backdropFilter: glassActive ? 'blur(8px) saturate(1.4)' : undefined,
                            border: borderSpec,
                            borderRadius: pal.radius,
                            boxShadow:
                              [pal.shadow, glassActive ? 'inset 0 1px 0 rgba(255,255,255,0.45)' : null]
                                .filter(Boolean)
                                .join(', ') || 'none',
                          }}
                        >
                          {pal.titleBar && (
                            <div className="absolute top-0 inset-x-0 h-1.5" style={{background: pal.titleBar}} />
                          )}
                          <div className="flex items-center justify-between gap-1 pt-0.5">
                            <span
                              className="text-[10px] font-bold tracking-tight"
                              style={{color: pal.text, fontFamily: pal.fontDisplayPreview}}
                            >
                              F2L-1
                            </span>
                            <span className="w-2 h-2 rounded-full" style={{backgroundColor: pal.accent}} />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="space-y-1 flex-1">
                              <div className="h-1.5 w-3/4 rounded-full opacity-35" style={{backgroundColor: pal.text}} />
                              <div className="h-1.5 w-1/2 rounded-full opacity-20" style={{backgroundColor: pal.text}} />
                            </div>
                            <span
                              className="px-1.5 py-0.5 text-[8px] font-bold leading-none"
                              style={{
                                background: ctaBg,
                                color: pal.ctaText,
                                borderRadius: pal.ctaRadius || pal.radius,
                              }}
                            >
                              Go
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="text-xs font-bold truncate"
                            style={{color: selected ? 'var(--t-accent-soft-text)' : 'var(--t-text)'}}
                          >
                            {item.name}
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </div>
                        <p
                          className="text-[11px] leading-snug line-clamp-2"
                          style={{color: selected ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)'}}
                        >
                          {item.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </details>

      <section className="t-card p-5 sm:p-6 space-y-5">
        <h2 className="text-sm font-semibold t-text">3D Cube Display</h2>

        <div className="space-y-2">
          <div className="text-sm font-medium t-text">F2L Piece Masking</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['f2l-focus', 'F2L Focus', 'Dims U-layer & other slots'],
                ['dim-ll', 'Dim U-Layer', 'Dims last layer only'],
                ['full', 'Full Colors', 'All 54 stickers bright'],
              ] as const
            ).map(([modeId, label, desc]) => {
              const active = state.maskingMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => onChangeMasking(modeId)}
                  className={`p-3 text-left transition-colors cursor-pointer ${
                    active ? 't-btn-accent-soft' : 't-well-btn'
                  }`}
                  style={{borderRadius: 'var(--t-radius-well)'}}
                >
                  <div
                    className="text-xs font-semibold"
                    style={{color: active ? 'var(--t-accent-soft-text)' : 'var(--t-text)'}}
                  >
                    {label}
                  </div>
                  <div
                    className="text-[11px] mt-0.5"
                    style={{color: active ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)'}}
                  >
                    {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t t-divider">
          <div className="text-sm font-medium t-text">Cross Color (Bottom Face)</div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CROSS_COLORS) as CrossColor[]).map(cId => {
              const info = CROSS_COLORS[cId];
              const active = state.crossColor === cId;
              return (
                <button
                  key={cId}
                  type="button"
                  onClick={() => onChangeCrossColor(cId)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active ? 't-btn-accent-soft font-semibold' : 't-btn-secondary'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-xs border border-black/20"
                    style={{backgroundColor: info.swatch}}
                  />
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold t-text">Practice Behavior</h2>

        <div>
          <label htmlFor="slotOrderSelect" className="block text-xs font-medium t-muted mb-1.5">
            Slot order in Practice
          </label>
          <select
            id="slotOrderSelect"
            value={state.practice.order}
            onChange={ev => onChangeOrder(ev.target.value as PracticeOrder)}
            className="t-input w-full px-3 py-2 text-sm"
          >
            <option value="fixed">Fixed order (FR → FL → BR → BL)</option>
            <option value="random">Random order</option>
          </select>
        </div>

        <label className="flex items-center justify-between gap-4 pt-2 cursor-pointer">
          <div>
            <div className="text-sm font-medium t-text">Attempt timer (Spacebar)</div>
            <div className="text-xs t-muted">Hold Spacebar to start and time each attempt.</div>
          </div>
          <input
            type="checkbox"
            checked={state.practice.timer}
            onChange={ev => onToggleTimer(ev.target.checked)}
            className="w-5 h-5 rounded cursor-pointer"
            style={{accentColor: 'var(--t-accent)'}}
          />
        </label>

        <label className="flex items-center justify-between gap-4 pt-3 border-t t-divider cursor-pointer">
          <div>
            <div className="text-sm font-medium t-text">Randomize AUF in Practice</div>
            <div className="text-xs t-muted">Start each drill with a random U, U&apos;, or U2 turn.</div>
          </div>
          <input
            type="checkbox"
            checked={!!state.practice.randomAuf}
            onChange={ev => onToggleRandomAuf(ev.target.checked)}
            className="w-5 h-5 rounded cursor-pointer"
            style={{accentColor: 'var(--t-accent)'}}
          />
        </label>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold t-text">Reset progress</h2>
          <p className="text-xs t-muted">
            Historical statistics and attempt logs will be kept, while current slot mastery and streaks will reset.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetJourney}
          className="px-3.5 py-2 text-xs font-medium border border-rose-500/40 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
          style={{borderRadius: 'var(--t-radius-btn)'}}
        >
          Reset slot mastery journey
        </button>
      </section>
    </div>
  );
}
