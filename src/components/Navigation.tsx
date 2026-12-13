import {useEffect, useRef, useState} from 'react';
import {Check, Moon, Palette, Settings, Sun} from 'lucide-react';
import {GLASS_PRESETS, getGlassLabel, getThemeDefinition, isSolidTheme, NEW_THEMES, ORIGINAL_THEMES} from '../data/themes';
import {F2L_THEME_SHEET_EVENT, useF2LPWA} from '../hooks/usePwa';
import type {ColorMode, PageId, ThemeId} from '../types';
import {BrandLogo} from './BrandLogo';

export interface NavItem {
  id: 'home' | 'learn' | 'practice' | 'lookahead' | 'progress';
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  {id: 'home', label: 'Home'},
  {id: 'learn', label: 'Learn'},
  {id: 'practice', label: 'Practice'},
  {id: 'lookahead', label: 'Metronome'},
  {id: 'progress', label: 'Progress'},
];

export function PwaHeaderInstallButton() {
  const {isInstalled, isInstallable, isIOS, triggerInstall} = useF2LPWA();
  if (isInstalled || (!isInstallable && !isIOS)) return null;

  return (
    <button
      type="button"
      onClick={triggerInstall}
      aria-label={isIOS ? 'Install F2L Flow on iPhone' : 'Install F2L Flow app'}
      className="pwa-hdr-btn t-btn-accent-soft"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3.5 h-3.5 shrink-0"
        aria-hidden="true"
      >
        {isIOS ? (
          <>
            <path d="M12 3v12" />
            <path d="m8 7 4-4 4 4" />
            <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
          </>
        ) : (
          <>
            <path d="M12 3v12" />
            <path d="m7 11 5 5 5-5" />
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </>
        )}
      </svg>
      <span className="pwa-hdr-lbl">Install</span>
    </button>
  );
}

export interface HeaderProps {
  currentPage: PageId;
  theme: ThemeId;
  colorMode: ColorMode;
  glassLevel: number;
  onNavigate: (page: PageId) => void;
  onSelectTheme: (theme: ThemeId) => void;
  onSelectColorMode: (mode: ColorMode) => void;
  onToggleColorMode: () => void;
  onChangeGlassLevel: (level: number) => void;
}

export function Header({
  currentPage,
  theme,
  colorMode,
  glassLevel: rawGlassLevel,
  onNavigate,
  onSelectTheme,
  onSelectColorMode,
  onToggleColorMode,
  onChangeGlassLevel,
}: HeaderProps) {
  const activeTab = currentPage === 'complete' ? 'practice' : currentPage === 'guide' ? 'learn' : currentPage;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);

  const themeDef = getThemeDefinition(theme);
  const palette = themeDef.palettes[colorMode];
  const solid = isSolidTheme(theme);
  const glassLevel = solid ? 0 : rawGlassLevel;
  const glassLabel = getGlassLabel(glassLevel);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (ev: PointerEvent) => {
      if (menuWrapRef.current && ev.target instanceof Node && !menuWrapRef.current.contains(ev.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="t-nav sticky top-0 z-30 h-14 border-b">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="F2L Flow Home"
          className="inline-flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <BrandLogo variant="nav" />
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {NAV_ITEMS.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{color: active ? 'var(--t-nav-text)' : 'var(--t-nav-muted)'}}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-0.5"
                    style={{backgroundColor: 'var(--t-accent)'}}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={colorMode === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
            className="t-btn-secondary w-9 h-9 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            {colorMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative" ref={menuWrapRef}>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  setMenuOpen(false);
                  window.dispatchEvent(new CustomEvent(F2L_THEME_SHEET_EVENT));
                } else {
                  setMenuOpen(v => !v);
                }
              }}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Theme: ${themeDef.name} (${colorMode}, ${glassLabel}). Switch visual theme`}
              title={`Theme: ${themeDef.name}`}
              className="t-btn-secondary inline-flex items-center gap-1.5 px-2.5 h-9 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                style={{backgroundColor: palette.accent}}
              />
              <Palette className="w-3.5 h-3.5 opacity-80" />
              <span className="hidden sm:inline max-w-[110px] truncate">{themeDef.name}</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Choose visual theme, mode, and Liquid Glass"
                className="t-card-solid theme-menu-desktop absolute right-0 mt-2 p-2.5 z-50 space-y-2 shadow-xl"
              >
                <div className="t-well p-1 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectColorMode('light')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      colorMode === 'light' ? 't-btn-accent-soft' : ''
                    }`}
                    style={{
                      borderRadius: 'var(--t-radius-btn)',
                      color: colorMode === 'light' ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)',
                    }}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectColorMode('dark')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      colorMode === 'dark' ? 't-btn-accent-soft' : ''
                    }`}
                    style={{
                      borderRadius: 'var(--t-radius-btn)',
                      color: colorMode === 'dark' ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)',
                    }}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Dark
                  </button>
                </div>

                <div
                  className={`t-well p-2.5 space-y-2 ${solid ? 'opacity-50 pointer-events-none' : ''}`}
                  aria-disabled={solid}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold t-text">Liquid Glass</span>
                    <span className="font-mono tabular-nums t-muted">
                      {solid ? 'Solid in this theme' : `${glassLabel} · ${glassLevel}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={glassLevel}
                    onChange={ev => onChangeGlassLevel(Number(ev.target.value))}
                    aria-label="Liquid Glass transparency"
                    className="t-glass-slider w-full block"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {GLASS_PRESETS.map(preset => {
                      const active =
                        (preset.value === 0 && glassLevel === 0) ||
                        (preset.value > 0 && glassLevel > 0 && glassLabel === preset.label);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeGlassLevel(preset.value)}
                          className={`py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active ? 't-btn-accent-soft' : 't-well-btn'
                          }`}
                          style={{
                            borderRadius: 'var(--t-radius-btn)',
                            color: active ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)',
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {[
                  {label: 'New 10', items: NEW_THEMES},
                  {label: 'Original 12', items: ORIGINAL_THEMES},
                ].map(section => (
                  <div key={section.label} className="pt-1.5 border-t t-divider space-y-1.5">
                    <div className="px-1 flex items-center justify-between text-[11px] font-semibold t-muted">
                      <span>{section.label}</span>
                      <span className="font-mono tabular-nums opacity-75">{section.items.length}</span>
                    </div>
                    <div className="theme-grid-2">
                      {section.items.map(item => {
                        const selected = item.id === theme;
                        const pal = item.palettes[colorMode];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={() => {
                              onSelectTheme(item.id);
                              setMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                              selected ? 't-btn-accent-soft font-semibold' : 't-well-btn bg-transparent'
                            }`}
                            style={{
                              borderRadius: 'var(--t-radius-btn)',
                              color: selected ? 'var(--t-accent-soft-text)' : 'var(--t-text)',
                            }}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span className="flex items-center -space-x-1 shrink-0">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/25"
                                  style={{backgroundColor: pal.canvas}}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/25"
                                  style={{backgroundColor: pal.surface}}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/25"
                                  style={{backgroundColor: pal.accent}}
                                />
                              </span>
                              <span className="truncate">{item.name}</span>
                            </span>
                            {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <PwaHeaderInstallButton />

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            title="Settings"
            className={`inline-flex items-center gap-1.5 px-3 h-9 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'settings' ? 't-btn-primary' : 't-btn-secondary'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileNav({currentPage, onNavigate}: {currentPage: PageId; onNavigate: (page: PageId) => void}) {
  const active = currentPage === 'complete' ? 'practice' : currentPage === 'guide' ? 'learn' : currentPage;
  const activeIdx = NAV_ITEMS.findIndex(item => item.id === active);

  const renderIcon = (id: NavItem['id']) => {
    const common = {viewBox: '0 0 24 24', fill: 'currentColor', className: 'mb-nav-ico', 'aria-hidden': true as const};
    if (id === 'home') {
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M11.2 2.9a1.25 1.25 0 0 1 1.6 0l8.35 7.15a1 1 0 0 1-.65 1.76H19v7.44A1.75 1.75 0 0 1 17.25 21H6.75A1.75 1.75 0 0 1 5 19.25v-7.44H3.5a1 1 0 0 1-.65-1.76L11.2 2.9ZM9.6 15.2a2.4 2.4 0 0 1 4.8 0V21H9.6v-5.8Z"
          />
        </svg>
      );
    }
    if (id === 'learn') {
      return (
        <svg {...common}>
          <path d="M11.34 4.18a1.5 1.5 0 0 1 1.32 0l8.65 4.22a.78.78 0 0 1 0 1.4l-8.65 4.22a1.5 1.5 0 0 1-1.32 0L5.3 11.08v4.24a1.45 1.45 0 0 1 .7 1.24v1.19a1 1 0 1 1-2 0v-1.19a1.45 1.45 0 0 1 .7-1.24v-4.53l-2.01-.99a.78.78 0 0 1 0-1.4l8.65-4.22Z" />
          <path d="M6.8 13.02 10.9 15a2.5 2.5 0 0 0 2.2 0l4.1-1.98v3.78c0 .54-.32 1.03-.82 1.24-1.36.57-2.85.91-4.38.91s-3.02-.34-4.38-.91a1.34 1.34 0 0 1-.82-1.24v-3.78Z" />
        </svg>
      );
    }
    if (id === 'practice') {
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a1.1 1.1 0 0 1 1.1 1.1v1.22c1.45.19 2.79.72 3.92 1.52l.78-.78a1 1 0 1 1 1.42 1.42l-.77.77A8.35 8.35 0 1 1 10.9 4.57V3.35A1.1 1.1 0 0 1 12 2.25Zm0 5.3a.95.95 0 0 0-.95.95v3.26a1.75 1.75 0 1 0 1.9 0V8.5a.95.95 0 0 0-.95-.95Z"
          />
        </svg>
      );
    }
    if (id === 'lookahead') {
      return (
        <svg {...common}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M9.8 4.2A2.25 2.25 0 0 1 11.96 2.5h.08c1 0 1.88.68 2.15 1.65l.74 2.65 2.28-2.28a1 1 0 1 1 1.42 1.42l-2.99 2.98 2.49 9.31A2.15 2.15 0 0 1 16.06 21H7.94a2.15 2.15 0 0 1-2.07-2.77L9.8 4.2Zm1.54 11.02 2.1-4.88a.85.85 0 0 1 1.56.68l-2 4.65a1.55 1.55 0 1 1-1.66-.45Z"
          />
        </svg>
      );
    }
    return (
      <svg {...common}>
        <rect x={3.25} y={12.5} width={4.5} height={8.25} rx={1.45} />
        <rect x={9.75} y={8.25} width={4.5} height={12.5} rx={1.45} />
        <rect x={16.25} y={3.75} width={4.5} height={17} rx={1.45} />
      </svg>
    );
  };

  return (
    <div className="mb-nav-wrap">
      <nav aria-label="Mobile navigation" className="mb-nav">
        <span
          className="mb-nav-pill"
          aria-hidden="true"
          style={activeIdx >= 0 ? {transform: `translateX(${activeIdx * 100}%)`, opacity: 1} : {opacity: 0}}
        />
        {NAV_ITEMS.map(item => {
          const on = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={on ? 'page' : undefined}
              className={`mb-nav-btn${on ? ' is-active' : ''}`}
            >
              {renderIcon(item.id)}
              <span className="mb-nav-lbl">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
