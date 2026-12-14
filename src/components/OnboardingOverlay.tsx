import {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, Check, Moon, Palette, Sparkles, Sun, Target, X} from 'lucide-react';
import {CROSS_COLORS} from '../domain/cube';
import {THEMES} from '../data/themes';
import type {ColorMode, CrossColor, ThemeId} from '../types';
import {BrandLogo} from './BrandLogo';

const FEATURED_THEMES: ThemeId[] = [
  'studio',
  'pitch-obsidian',
  'retro-os',
  'arctic-cobalt',
  'violet-brutalist',
  'solar-amber',
];

const GOAL_PRESETS: Array<{value: number; label: string; hint: string}> = [
  {value: 10, label: 'Casual', hint: '~3 min / day'},
  {value: 20, label: 'Steady', hint: '~6 min / day'},
  {value: 35, label: 'Focused', hint: '~10 min / day'},
  {value: 50, label: 'Intensive', hint: '~15 min / day'},
];

export interface OnboardingOverlayProps {
  open: boolean;
  crossColor: CrossColor;
  theme: ThemeId;
  colorMode: ColorMode;
  dailyGoal: number;
  onChangeCrossColor: (color: CrossColor) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onChangeDailyGoal: (goal: number) => void;
  onSkip: () => void;
  onFinish: () => void;
}

export function OnboardingOverlay({
  open,
  crossColor,
  theme,
  colorMode,
  dailyGoal,
  onChangeCrossColor,
  onChangeTheme,
  onChangeColorMode,
  onChangeDailyGoal,
  onSkip,
  onFinish,
}: OnboardingOverlayProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onSkip]);

  if (!open) return null;

  const themes = FEATURED_THEMES.map(id => THEMES.find(t => t.id === id)).filter(
    (t): t is NonNullable<typeof t> => Boolean(t),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="f2l-onboarding-title"
    >
      <div className="t-card-solid w-full max-w-xl p-5 sm:p-7 shadow-2xl space-y-5 my-auto fx-stagger">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo variant="nav" />
            <span className="text-xs font-mono font-semibold t-muted tabular-nums">
              Step {step + 1} / 3
            </span>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="t-well-btn inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-semibold cursor-pointer shrink-0"
          >
            <span>Skip setup</span>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2" aria-hidden="true">
          {[0, 1, 2].map(idx => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${idx <= step ? 't-progress-fill' : 't-progress-track'}`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold t-accent">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Welcome to F2L Flow
              </div>
              <h2 id="f2l-onboarding-title" className="text-xl sm:text-2xl font-extrabold tracking-tight t-text">
                Pick your bottom cross color
              </h2>
              <p className="text-xs sm:text-sm t-muted leading-relaxed">
                Every 3D cube preview, case thumbnail, and practice drill adapts to the cross color you solve with.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(Object.keys(CROSS_COLORS) as CrossColor[]).map(cId => {
                const info = CROSS_COLORS[cId];
                const active = crossColor === cId;
                return (
                  <button
                    key={cId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeCrossColor(cId)}
                    className={`flex items-center gap-2.5 px-3.5 min-h-[48px] text-left transition-colors cursor-pointer ${
                      active ? 't-btn-accent-soft font-semibold' : 't-btn-secondary font-medium'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-sm border border-black/25 shrink-0"
                      style={{backgroundColor: info.swatch}}
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-sm truncate">{info.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold t-accent">
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  Personalize your workspace
                </div>
                <h2 id="f2l-onboarding-title" className="text-xl sm:text-2xl font-extrabold tracking-tight t-text">
                  Choose a theme
                </h2>
                <p className="text-xs sm:text-sm t-muted">
                  Preview live in dark or light mode—all 22 themes stay available in Settings.
                </p>
              </div>

              <div className="t-well p-1 inline-flex items-center gap-1 shrink-0" role="group" aria-label="Color mode">
                <button
                  type="button"
                  onClick={() => onChangeColorMode('light')}
                  aria-pressed={colorMode === 'light'}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-semibold cursor-pointer ${
                    colorMode === 'light' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onChangeColorMode('dark')}
                  aria-pressed={colorMode === 'dark'}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-semibold cursor-pointer ${
                    colorMode === 'dark' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  Dark
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {themes.map(item => {
                const pal = item.palettes[colorMode];
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeTheme(item.id)}
                    className={`p-3 min-h-[56px] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      active ? 't-btn-accent-soft' : 't-well-btn'
                    }`}
                    style={{borderRadius: 'var(--t-radius-well)'}}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold t-text truncate">{item.name}</div>
                      <div className="text-[11px] t-muted truncate">{item.tagline}</div>
                    </div>
                    <div className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      <span className="w-4 h-4 rounded-full border border-black/25" style={{backgroundColor: pal.canvas}} />
                      <span className="w-4 h-4 rounded-full border border-black/25" style={{backgroundColor: pal.surface}} />
                      <span className="w-4 h-4 rounded-full border border-black/25" style={{backgroundColor: pal.accent}} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold t-accent">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Daily rhythm
              </div>
              <h2 id="f2l-onboarding-title" className="text-xl sm:text-2xl font-extrabold tracking-tight t-text">
                Set your daily rep goal
              </h2>
              <p className="text-xs sm:text-sm t-muted leading-relaxed">
                Pick a target that feels sustainable. You can adjust this anytime from Home or Settings.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GOAL_PRESETS.map(preset => {
                const active = dailyGoal === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeDailyGoal(preset.value)}
                    className={`p-3 min-h-[64px] text-left flex flex-col justify-center cursor-pointer ${
                      active ? 't-btn-accent-soft' : 't-well-btn'
                    }`}
                    style={{borderRadius: 'var(--t-radius-well)'}}
                  >
                    <div className="text-base font-extrabold font-mono tabular-nums t-text">{preset.value}</div>
                    <div className="text-xs font-semibold t-text">{preset.label}</div>
                    <div className="text-[11px] t-muted">{preset.hint}</div>
                  </button>
                );
              })}
            </div>

            <div className="t-well p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium t-text">Custom daily target</span>
                <strong className="font-mono text-sm tabular-nums t-accent">{dailyGoal} reps / day</strong>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={Math.min(100, dailyGoal)}
                onChange={ev => onChangeDailyGoal(Number(ev.target.value))}
                aria-label="Daily rep goal slider"
                className="t-glass-slider w-full block"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2 border-t t-divider">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep(s => Math.max(0, s - 1))}
              className="t-btn-secondary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
          ) : (
            <span className="text-xs t-muted">You can revisit setup later in Settings.</span>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep(s => Math.min(2, s + 1))}
              className="t-btn-primary inline-flex items-center gap-1.5 px-5 min-h-[44px] text-xs font-semibold cursor-pointer shrink-0"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="t-btn-primary fx-shine inline-flex items-center gap-1.5 px-5 min-h-[44px] text-xs font-semibold cursor-pointer shrink-0"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              Start Training
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
