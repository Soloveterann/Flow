import {Keyboard, Sparkles} from 'lucide-react';
import {CROSS_COLORS} from '../domain/cube';
import type {
  AppState,
  ColorMode,
  CrossColor,
  DialogConfig,
  MaskingMode,
  PracticeOrder,
  ThemeId,
  ToastState,
} from '../types';
import {PwaSettingsInstallCard} from '../components/PwaOverlays';
import {AppearanceSettingsCard} from '../components/settings/AppearanceSettingsCard';
import {BackupAboutSection} from '../components/settings/BackupAboutSection';

export interface SettingsPageProps {
  state: AppState;
  onChangeOrder: (order: PracticeOrder) => void;
  onToggleTimer: (enabled: boolean) => void;
  onToggleRandomAuf: (enabled: boolean) => void;
  onToggleStrictBlind: (enabled: boolean) => void;
  onToggleSolutionLock: (enabled: boolean) => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onChangeGlassLevel: (level: number) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeDailyGoal: (goal: number) => void;
  onToggleSound: (enabled: boolean) => void;
  onToggleHaptic: (enabled: boolean) => void;
  onImportBackup: (nextState: AppState) => void;
  onOpenShortcuts: () => void;
  onReopenOnboarding: () => void;
  onResetJourney: () => void;
  onConfirmDialog: (dialog: DialogConfig) => void;
  onToast: (text: string, tone?: ToastState['tone']) => void;
}

export function SettingsPage({
  state,
  onChangeOrder,
  onToggleTimer,
  onToggleRandomAuf,
  onToggleStrictBlind,
  onToggleSolutionLock,
  onChangeTheme,
  onChangeColorMode,
  onChangeGlassLevel,
  onChangeCrossColor,
  onChangeMasking,
  onChangeDailyGoal,
  onToggleSound,
  onToggleHaptic,
  onImportBackup,
  onOpenShortcuts,
  onReopenOnboarding,
  onResetJourney,
  onConfirmDialog,
  onToast,
}: SettingsPageProps) {
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium t-canvas-muted">Preferences &amp; Data</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight t-canvas-title">Settings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
            Shortcuts (?)
          </button>
          <button
            type="button"
            onClick={onReopenOnboarding}
            className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Welcome Setup
          </button>
        </div>
      </div>

      <PwaSettingsInstallCard />

      <AppearanceSettingsCard
        theme={state.theme}
        colorMode={state.colorMode}
        glassLevel={state.glassLevel}
        onChangeTheme={onChangeTheme}
        onChangeColorMode={onChangeColorMode}
        onChangeGlassLevel={onChangeGlassLevel}
      />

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
                  aria-pressed={active}
                  onClick={() => onChangeMasking(modeId)}
                  className={`p-3 min-h-[44px] text-left transition-colors cursor-pointer ${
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
                  aria-pressed={active}
                  onClick={() => onChangeCrossColor(cId)}
                  className={`inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium transition-colors cursor-pointer ${
                    active ? 't-btn-accent-soft font-semibold' : 't-btn-secondary'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-xs border border-black/20 shrink-0"
                    style={{backgroundColor: info.swatch}}
                    aria-hidden="true"
                  />
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold t-text">Daily Goal, Practice &amp; Feedback</h2>

        <div className="t-well p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold t-text">Daily rep goal</span>
            <strong className="text-xs font-mono tabular-nums t-accent">{state.dailyGoal} reps / day</strong>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[10, 20, 35, 50, 75].map(preset => (
              <button
                key={preset}
                type="button"
                aria-pressed={state.dailyGoal === preset}
                onClick={() => onChangeDailyGoal(preset)}
                className={`px-3 min-h-[44px] text-xs font-mono font-semibold cursor-pointer ${
                  state.dailyGoal === preset ? 't-btn-accent-soft' : 't-btn-secondary'
                }`}
              >
                {preset} reps
              </button>
            ))}
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            value={Math.min(100, state.dailyGoal)}
            onChange={ev => onChangeDailyGoal(Number(ev.target.value))}
            aria-label="Daily practice rep goal"
            className="t-glass-slider w-full block"
          />
        </div>

        <div>
          <label htmlFor="slotOrderSelect" className="block text-xs font-medium t-muted mb-1.5">
            Slot order in Practice
          </label>
          <select
            id="slotOrderSelect"
            value={state.practice.order}
            onChange={ev => onChangeOrder(ev.target.value as PracticeOrder)}
            className="t-input w-full min-h-[44px] px-3 py-2 text-sm"
          >
            <option value="fixed">Fixed order (FR → FL → BR → BL)</option>
            <option value="random">Random order</option>
          </select>
        </div>

        <div className="pt-2 space-y-1">
          <button
            type="button"
            role="switch"
            aria-checked={state.practice.timer}
            onClick={() => onToggleTimer(!state.practice.timer)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Attempt timer (Spacebar)</div>
              <div className="text-xs t-muted">Hold Spacebar to start and time each attempt.</div>
            </div>
            <span className={`sf-switch-track ${state.practice.timer ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>

          <div className="border-t t-divider" />

          <button
            type="button"
            role="switch"
            aria-checked={!!state.practice.randomAuf}
            onClick={() => onToggleRandomAuf(!state.practice.randomAuf)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Randomize AUF in Practice</div>
              <div className="text-xs t-muted">Start each drill with a random U, U&apos;, or U2 turn.</div>
            </div>
            <span className={`sf-switch-track ${state.practice.randomAuf ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>

          <div className="border-t t-divider" />

          <button
            type="button"
            role="switch"
            aria-checked={!!state.practice.strictBlind}
            onClick={() => onToggleStrictBlind(!state.practice.strictBlind)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Strict Blind Mode</div>
              <div className="text-xs t-muted">Hide setup scramble notation during active practice drills.</div>
            </div>
            <span className={`sf-switch-track ${state.practice.strictBlind ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>

          <div className="border-t t-divider" />

          <button
            type="button"
            role="switch"
            aria-checked={!!state.practice.solutionLock}
            onClick={() => onToggleSolutionLock(!state.practice.solutionLock)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Solution Lock in Blind Mode</div>
              <div className="text-xs t-muted">Lock Show Solution and its shortcut during drills.</div>
            </div>
            <span className={`sf-switch-track ${state.practice.solutionLock ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>

          <div className="border-t t-divider" />

          <button
            type="button"
            role="switch"
            aria-checked={state.soundFeedback}
            onClick={() => onToggleSound(!state.soundFeedback)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Sound cues on grade &amp; timer</div>
              <div className="text-xs t-muted">Subtle Web Audio chimes when grading attempts or stopping the timer.</div>
            </div>
            <span className={`sf-switch-track ${state.soundFeedback ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>

          <div className="border-t t-divider" />

          <button
            type="button"
            role="switch"
            aria-checked={state.hapticFeedback}
            onClick={() => onToggleHaptic(!state.hapticFeedback)}
            className="sf-switch-row"
          >
            <div>
              <div className="text-sm font-medium t-text">Haptic feedback</div>
              <div className="text-xs t-muted">Light vibration pulse on mobile devices during drills.</div>
            </div>
            <span className={`sf-switch-track ${state.hapticFeedback ? 'is-on' : ''}`} aria-hidden="true">
              <span className="sf-switch-thumb" />
            </span>
          </button>
        </div>
      </section>

      <BackupAboutSection
        state={state}
        onImportBackup={onImportBackup}
        onConfirmDialog={onConfirmDialog}
        onToast={onToast}
      />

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
          className="t-btn-danger-outline px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
        >
          Reset slot mastery journey
        </button>
      </section>
    </div>
  );
}
