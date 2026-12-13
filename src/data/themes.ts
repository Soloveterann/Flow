import type {ColorMode, GlassPreset, ThemeDefinition, ThemeId} from '../types';

export const THEME_IDS: ThemeId[] = [
  'studio',
  'pitch-obsidian',
  'retro-os',
  'violet-brutalist',
  'hardware',
  'crimson-velvet',
  'pixel-cabin',
  'arctic-cobalt',
  'matcha-paper',
  'solar-amber',
  'sakura-ink',
  'nordic-slate',
];

export const GLASS_PRESETS: GlassPreset[] = [
  {id: 'off', label: 'Off', value: 0},
  {id: 'matte', label: 'Matte', value: 35},
  {id: 'glass', label: 'Glass', value: 65},
  {id: 'clear', label: 'Clear', value: 100},
];

export function clampGlassLevel(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 65;
}

export function getGlassLabel(value: number): string {
  const clamped = clampGlassLevel(value);
  if (clamped === 0) return 'Off';
  if (clamped <= 45) return 'Matte';
  if (clamped <= 80) return 'Glass';
  return 'Clear';
}

export function buildGlassCssVars(value: number): Record<string, string> {
  const clamped = clampGlassLevel(value);
  if (clamped === 0) {
    return {
      '--t-glass-alpha': '1',
      '--t-glass-overlay-alpha': '1',
      '--t-glass-nav-alpha': '1',
      '--t-glass-well-alpha': '1',
      '--t-glass-blur': '0px',
      '--t-glass-sat': '1',
      '--t-glass-sheen': '0',
      '--t-glass-glow': '0',
    };
  }
  const n = clamped / 100;
  return {
    '--t-glass-alpha': (0.94 - n * 0.68).toFixed(3),
    '--t-glass-overlay-alpha': (0.92 - n * 0.48).toFixed(3),
    '--t-glass-nav-alpha': (0.92 - n * 0.56).toFixed(3),
    '--t-glass-well-alpha': (0.9 - n * 0.56).toFixed(3),
    '--t-glass-blur': `${Math.round(6 + n * 22)}px`,
    '--t-glass-sat': (1.18 + n * 0.82).toFixed(2),
    '--t-glass-sheen': (0.24 + n * 0.76).toFixed(3),
    '--t-glass-glow': (0.3 + n * 0.7).toFixed(3),
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'studio',
    name: 'Studio',
    tagline: 'Clean cubing workbench with smooth modern cards',
    defaultMode: 'light',
    palettes: {
      light: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        well: '#F1F5F9',
        border: '#E2E8F0',
        text: '#0F172A',
        accent: '#059669',
        ctaBg: '#0F172A',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#090C11',
        surface: '#11161F',
        well: '#0B0E14',
        border: '#1E293B',
        text: '#F8FAFC',
        accent: '#10B981',
        ctaBg: '#FFFFFF',
        ctaText: '#090C11',
        radius: '14px',
      },
    },
  },
  {
    id: 'pitch-obsidian',
    name: 'Pitch Obsidian',
    tagline: 'Stark gallery contrast with heavy type and acid lime',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#FFFFFF',
        surface: '#F6F7F9',
        well: '#ECEEF2',
        border: '#18181B',
        text: '#09090B',
        accent: '#65A30D',
        ctaBg: '#A3E635',
        ctaText: '#09090B',
        radius: '14px',
      },
      dark: {
        canvas: '#000000',
        surface: '#0C0E12',
        well: '#14171D',
        border: '#242933',
        text: '#FFFFFF',
        accent: '#A3E635',
        ctaBg: '#A3E635',
        ctaText: '#09090B',
        radius: '14px',
      },
    },
  },
  {
    id: 'retro-os',
    name: 'Retro 90s OS',
    tagline: 'Pixel desktop grid with rounded bevel windows',
    defaultMode: 'light',
    palettes: {
      light: {
        canvas: '#DDD6F8',
        canvasPreviewBg:
          'linear-gradient(to right, rgba(67,44,133,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(67,44,133,0.16) 1px, transparent 1px)',
        canvasPreviewSize: '12px 12px',
        surface: '#F5EDD6',
        well: '#E8DFC5',
        border: '#0B0F1A',
        text: '#0F172A',
        accent: '#0D9488',
        ctaBg: '#F97316',
        ctaText: '#0B0F1A',
        radius: '11px',
        shadow: '3px 3px 0px #0B0F1A',
        titleBar: '#432C85',
        titleBarText: '#F5EDD6',
      },
      dark: {
        canvas: '#1B1642',
        canvasPreviewBg:
          'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
        canvasPreviewSize: '12px 12px',
        surface: '#24204D',
        well: '#19163A',
        border: '#090814',
        text: '#F5EDD6',
        accent: '#2DD4BF',
        ctaBg: '#FB923C',
        ctaText: '#0B0F1A',
        radius: '11px',
        shadow: '3px 3px 0px #070512',
        titleBar: '#6D4AFF',
        titleBarText: '#FFFFFF',
      },
    },
  },
  {
    id: 'violet-brutalist',
    name: 'Violet Brutalist',
    tagline: 'Rounded electric violet pop-art with acid-lime CTAs',
    defaultMode: 'light',
    palettes: {
      light: {
        canvas: '#ECE6FF',
        canvasPreviewBg: 'radial-gradient(rgba(94,43,255,0.22) 1px, transparent 1px)',
        canvasPreviewSize: '10px 10px',
        surface: '#FFFFFF',
        well: '#F4F4F5',
        border: '#09090B',
        text: '#09090B',
        accent: '#5E2BFF',
        ctaBg: '#D8FF00',
        ctaText: '#09090B',
        radius: '12px',
        shadow: '3px 3px 0px #09090B',
      },
      dark: {
        canvas: '#130A2B',
        canvasPreviewBg: 'radial-gradient(rgba(167,139,250,0.24) 1px, transparent 1px)',
        canvasPreviewSize: '10px 10px',
        surface: '#1E1240',
        well: '#140B2D',
        border: '#8B5CF6',
        text: '#F8F7FF',
        accent: '#D8FF00',
        ctaBg: '#D8FF00',
        ctaText: '#09090B',
        radius: '12px',
        shadow: '3px 3px 0px #05020C',
      },
    },
  },
  {
    id: 'hardware',
    name: 'Hardware Telemetry',
    tagline: 'Machined instrument deck with Swiss vermilion rules',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#ECEEF1',
        canvasPreviewBg: 'radial-gradient(rgba(17,18,20,0.16) 1px, transparent 1px)',
        canvasPreviewSize: '10px 10px',
        surface: '#FAFAFB',
        well: '#E5E7EB',
        border: '#CBD5E1',
        text: '#111214',
        accent: '#FF3D00',
        ctaBg: '#FF3D00',
        ctaText: '#FFFFFF',
        radius: '12px',
        titleBar: '#FF3D00',
        titleBarText: '#FFFFFF',
      },
      dark: {
        canvas: '#111214',
        canvasPreviewBg: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
        canvasPreviewSize: '10px 10px',
        surface: '#191B1F',
        well: '#0D0E10',
        border: '#2E323B',
        text: '#F4F4F5',
        accent: '#FF3D00',
        ctaBg: '#FF3D00',
        ctaText: '#FFFFFF',
        radius: '12px',
        titleBar: '#FF3D00',
        titleBarText: '#111214',
      },
    },
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    tagline: 'Luminous rose-crimson lounge with soft sculpted corners',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#FDF2F4',
        surface: '#FFFFFF',
        well: '#FCE7EB',
        border: '#F3C5CE',
        text: '#3B0D16',
        accent: '#E11D48',
        ctaBg: '#E11D48',
        ctaText: '#FFFFFF',
        radius: '16px',
      },
      dark: {
        canvas: '#260F14',
        surface: '#3A1820',
        well: '#2D1218',
        border: '#5E2A35',
        text: '#FFF5F6',
        accent: '#FB7185',
        ctaBg: '#FB7185',
        ctaText: '#1F0A0E',
        radius: '16px',
      },
    },
  },
  {
    id: 'pixel-cabin',
    name: 'Pixel Cabin',
    tagline: 'Procedural pine woodland cabin behind frosted glass',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#CBE4EE',
        canvasPreviewBg: 'linear-gradient(180deg, #B8DCEE 0%, #D9ECEF 58%, #3B7A57 100%)',
        surface: '#FFFDF8',
        surfacePreview: 'rgba(255, 252, 245, 0.88)',
        well: '#F2ECE0',
        border: '#B8C4BA',
        text: '#14231F',
        accent: '#D97706',
        ctaBg: '#D97706',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#16272F',
        canvasPreviewBg: 'linear-gradient(180deg, #101A24 0%, #1F3944 65%, #163024 100%)',
        surface: '#151B24',
        surfacePreview: 'rgba(14, 19, 27, 0.84)',
        well: '#0E1319',
        border: '#323E4D',
        text: '#F8FAFC',
        accent: '#F59E0B',
        ctaBg: '#F59E0B',
        ctaText: '#0B0F14',
        radius: '14px',
      },
    },
  },
  {
    id: 'arctic-cobalt',
    name: 'Arctic Cobalt',
    tagline: 'Crisp glacial surfaces with deep sapphire accents',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#F2F6FB',
        canvasPreviewBg: 'linear-gradient(155deg, #EEF4FC 0%, #DCE8F8 100%)',
        surface: '#FFFFFF',
        surfacePreview: 'rgba(255, 255, 255, 0.9)',
        well: '#E6EEF8',
        border: '#C2D4EC',
        text: '#0B192C',
        accent: '#1D4ED8',
        ctaBg: '#1D4ED8',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#060D1A',
        canvasPreviewBg: 'linear-gradient(155deg, #071122 0%, #0E2240 100%)',
        surface: '#0D1829',
        surfacePreview: 'rgba(13, 24, 41, 0.86)',
        well: '#132238',
        border: '#263B59',
        text: '#F0F6FC',
        accent: '#38BDF8',
        ctaBg: '#38BDF8',
        ctaText: '#06111F',
        radius: '14px',
      },
    },
  },
  {
    id: 'matcha-paper',
    name: 'Matcha Paper',
    tagline: 'Calm stationery neutrals with soft sage green ink',
    defaultMode: 'light',
    palettes: {
      light: {
        canvas: '#F3F5EF',
        canvasPreviewBg: 'linear-gradient(155deg, #F5F7F1 0%, #E5ECE0 100%)',
        surface: '#FBFDF9',
        surfacePreview: 'rgba(251, 253, 249, 0.92)',
        well: '#E9EFE4',
        border: '#C6D2BF',
        text: '#16211A',
        accent: '#2F6F44',
        ctaBg: '#2F6F44',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#0D130F',
        canvasPreviewBg: 'linear-gradient(155deg, #0E1611 0%, #19291E 100%)',
        surface: '#141D17',
        surfacePreview: 'rgba(20, 29, 23, 0.86)',
        well: '#1B271F',
        border: '#2F4235',
        text: '#EEF4EE',
        accent: '#6FD18D',
        ctaBg: '#6FD18D',
        ctaText: '#0B150E',
        radius: '14px',
      },
    },
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber',
    tagline: 'Warm brushed graphite lit by golden amber cues',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#F7F5F0',
        canvasPreviewBg: 'linear-gradient(155deg, #FAF7F0 0%, #EFE6D5 100%)',
        surface: '#FFFFFF',
        surfacePreview: 'rgba(255, 255, 255, 0.92)',
        well: '#EFECE5',
        border: '#D8CFC0',
        text: '#1C1917',
        accent: '#B45309',
        ctaBg: '#B45309',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#0C0A09',
        canvasPreviewBg: 'linear-gradient(155deg, #0E0B09 0%, #24190E 100%)',
        surface: '#161311',
        surfacePreview: 'rgba(22, 19, 17, 0.86)',
        well: '#211C18',
        border: '#3C322A',
        text: '#FAF7F2',
        accent: '#F59E0B',
        ctaBg: '#F59E0B',
        ctaText: '#140E06',
        radius: '14px',
      },
    },
  },
  {
    id: 'sakura-ink',
    name: 'Sakura Ink',
    tagline: 'Clean porcelain and plum paired with blossom rose',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#FAF5F7',
        canvasPreviewBg: 'linear-gradient(155deg, #FDF6F9 0%, #F5E1EA 100%)',
        surface: '#FFFFFF',
        surfacePreview: 'rgba(255, 255, 255, 0.92)',
        well: '#F3E8ED',
        border: '#DFC4D1',
        text: '#1F141A',
        accent: '#BE185D',
        ctaBg: '#BE185D',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#100A0D',
        canvasPreviewBg: 'linear-gradient(155deg, #130B10 0%, #291420 100%)',
        surface: '#1A1116',
        surfacePreview: 'rgba(26, 17, 22, 0.86)',
        well: '#251820',
        border: '#432B39',
        text: '#FDF2F8',
        accent: '#F472B6',
        ctaBg: '#F472B6',
        ctaText: '#1B0B14',
        radius: '14px',
      },
    },
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    tagline: 'Muted polar fjord neutrals with calm frost teal',
    defaultMode: 'dark',
    palettes: {
      light: {
        canvas: '#ECEFF4',
        canvasPreviewBg: 'linear-gradient(155deg, #EFF3F8 0%, #DCE4EE 100%)',
        surface: '#F8FAFC',
        surfacePreview: 'rgba(248, 250, 252, 0.9)',
        well: '#E2E8F0',
        border: '#C3CEDB',
        text: '#242B35',
        accent: '#0F766E',
        ctaBg: '#0F766E',
        ctaText: '#FFFFFF',
        radius: '14px',
      },
      dark: {
        canvas: '#141923',
        canvasPreviewBg: 'linear-gradient(155deg, #151B26 0%, #1E2D3D 100%)',
        surface: '#1C2331',
        surfacePreview: 'rgba(28, 35, 49, 0.86)',
        well: '#242D3E',
        border: '#39465E',
        text: '#ECEFF4',
        accent: '#2DD4BF',
        ctaBg: '#2DD4BF',
        ctaText: '#0A1918',
        radius: '14px',
      },
    },
  },
];

export function getThemeDefinition(themeId: string): ThemeDefinition {
  return THEMES.find(item => item.id === themeId) || THEMES[0];
}

export function resolveThemeAndMode(
  theme: unknown,
  colorMode: unknown,
  fallbackMode: ColorMode = 'light',
): {theme: ThemeId; colorMode: ColorMode} {
  const explicitMode: ColorMode | null = colorMode === 'light' || colorMode === 'dark' ? colorMode : null;
  if (theme === 'light') return {theme: 'studio', colorMode: explicitMode ?? 'light'};
  if (theme === 'dark') return {theme: 'studio', colorMode: explicitMode ?? 'dark'};
  if (typeof theme === 'string' && (THEME_IDS as string[]).includes(theme)) {
    const def = getThemeDefinition(theme);
    return {theme: def.id, colorMode: explicitMode ?? def.defaultMode};
  }
  return {theme: 'studio', colorMode: explicitMode ?? fallbackMode};
}
