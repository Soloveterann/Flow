import type {CSSProperties} from 'react';
import type {ColorMode, ThemeId} from '../types';

function getThemeGlow(theme: ThemeId, isLight: boolean): string {
  switch (theme) {
    case 'studio':
      return isLight
        ? 'radial-gradient(circle at 14% 16%, rgba(16, 185, 129, 0.22), transparent 46%), radial-gradient(circle at 86% 18%, rgba(56, 189, 248, 0.22), transparent 44%), radial-gradient(circle at 52% 88%, rgba(52, 211, 153, 0.18), transparent 50%)'
        : 'radial-gradient(circle at 14% 16%, rgba(16, 185, 129, 0.28), transparent 48%), radial-gradient(circle at 86% 20%, rgba(56, 189, 248, 0.24), transparent 48%), radial-gradient(circle at 50% 90%, rgba(16, 185, 129, 0.18), transparent 52%)';
    case 'pitch-obsidian':
      return isLight
        ? 'radial-gradient(circle at 20% 10%, rgba(163, 230, 53, 0.28), transparent 46%), radial-gradient(circle at 84% 78%, rgba(148, 163, 184, 0.22), transparent 50%)'
        : 'radial-gradient(circle at 22% 12%, rgba(163, 230, 53, 0.24), transparent 48%), radial-gradient(circle at 82% 80%, rgba(56, 189, 248, 0.18), transparent 52%)';
    case 'retro-os':
      return isLight
        ? 'radial-gradient(circle at 18% 18%, rgba(13, 148, 136, 0.2), transparent 44%), radial-gradient(circle at 84% 24%, rgba(249, 115, 22, 0.16), transparent 42%)'
        : 'radial-gradient(circle at 18% 18%, rgba(45, 212, 191, 0.2), transparent 45%), radial-gradient(circle at 84% 72%, rgba(109, 74, 255, 0.28), transparent 48%)';
    case 'violet-brutalist':
      return isLight
        ? 'radial-gradient(circle at 16% 14%, rgba(94, 43, 255, 0.22), transparent 45%), radial-gradient(circle at 84% 76%, rgba(216, 255, 0, 0.24), transparent 44%)'
        : 'radial-gradient(circle at 16% 16%, rgba(139, 92, 246, 0.34), transparent 48%), radial-gradient(circle at 84% 80%, rgba(216, 255, 0, 0.14), transparent 46%)';
    case 'hardware':
      return isLight
        ? 'radial-gradient(circle at 18% 16%, rgba(255, 61, 0, 0.13), transparent 44%), radial-gradient(circle at 82% 82%, rgba(100, 116, 139, 0.16), transparent 46%)'
        : 'radial-gradient(circle at 18% 16%, rgba(255, 61, 0, 0.2), transparent 44%), radial-gradient(circle at 82% 82%, rgba(148, 163, 184, 0.14), transparent 48%)';
    case 'crimson-velvet':
      return isLight
        ? 'radial-gradient(circle at 18% 12%, rgba(225, 29, 72, 0.15), transparent 46%), radial-gradient(circle at 85% 82%, rgba(244, 63, 94, 0.16), transparent 50%)'
        : 'radial-gradient(circle at 18% 12%, rgba(251, 113, 133, 0.24), transparent 46%), radial-gradient(circle at 85% 82%, rgba(225, 29, 72, 0.22), transparent 50%)';
    case 'pixel-cabin':
      return isLight
        ? 'radial-gradient(circle at 76% 24%, rgba(251, 191, 36, 0.22), transparent 45%)'
        : 'radial-gradient(circle at 50% 62%, rgba(245, 158, 11, 0.2), transparent 48%)';
    case 'arctic-cobalt':
      return isLight
        ? 'radial-gradient(circle at 16% 18%, rgba(59, 130, 246, 0.18), transparent 46%), radial-gradient(circle at 86% 80%, rgba(14, 165, 233, 0.16), transparent 46%)'
        : 'radial-gradient(circle at 18% 16%, rgba(56, 189, 248, 0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(37, 99, 235, 0.22), transparent 48%)';
    case 'matcha-paper':
      return isLight
        ? 'radial-gradient(circle at 18% 16%, rgba(74, 222, 128, 0.14), transparent 46%), radial-gradient(circle at 82% 84%, rgba(132, 204, 22, 0.12), transparent 46%)'
        : 'radial-gradient(circle at 18% 18%, rgba(111, 209, 141, 0.2), transparent 46%), radial-gradient(circle at 82% 82%, rgba(52, 211, 153, 0.14), transparent 48%)';
    case 'solar-amber':
      return isLight
        ? 'radial-gradient(circle at 20% 14%, rgba(245, 158, 11, 0.16), transparent 45%), radial-gradient(circle at 84% 82%, rgba(217, 119, 6, 0.12), transparent 46%)'
        : 'radial-gradient(circle at 20% 14%, rgba(245, 158, 11, 0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(234, 88, 12, 0.18), transparent 48%)';
    case 'sakura-ink':
      return isLight
        ? 'radial-gradient(circle at 18% 16%, rgba(244, 114, 182, 0.18), transparent 46%), radial-gradient(circle at 84% 82%, rgba(190, 24, 93, 0.1), transparent 46%)'
        : 'radial-gradient(circle at 18% 16%, rgba(244, 114, 182, 0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(192, 132, 252, 0.16), transparent 48%)';
    case 'nordic-slate':
      return isLight
        ? 'radial-gradient(circle at 16% 18%, rgba(45, 212, 191, 0.15), transparent 46%), radial-gradient(circle at 84% 80%, rgba(100, 116, 139, 0.14), transparent 46%)'
        : 'radial-gradient(circle at 16% 18%, rgba(45, 212, 191, 0.22), transparent 46%), radial-gradient(circle at 84% 82%, rgba(56, 189, 248, 0.16), transparent 48%)';
  }
}

export interface ThemeBackdropProps {
  theme: ThemeId;
  colorMode: ColorMode;
}

export function ThemeBackdrop({theme, colorMode}: ThemeBackdropProps) {
  const isLight = colorMode === 'light';
  const glowOverlay = (
    <div
      className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-200"
      aria-hidden="true"
      style={{background: getThemeGlow(theme, isLight), opacity: 'var(--t-glass-glow, 0)' as unknown as number}}
    />
  );

  if (theme === 'pixel-cabin') {
    const skyBands = isLight
      ? ['#A8D5EA', '#C2E3F1', '#D8EEF6', '#EAF4F2']
      : ['#101A24', '#172733', '#203744', '#284652'];
    const ridgeFill = isLight ? '#6EA0B2' : '#152932';
    const bgTreeFill = isLight ? '#48886F' : '#193830';
    const trunkFill = isLight ? '#5C3A28' : '#2A1C15';
    const midTree = isLight
      ? ['#4C9E76', '#3E8A65', '#347857', '#2A674A', '#22583F']
      : ['#265A48', '#214E3E', '#1D4437', '#193B30', '#143228'];
    const groundBands = isLight ? ['#4F8E57', '#407A48', '#33653A'] : ['#233D29', '#1B3021', '#142219'];
    const scrim = isLight
      ? 'linear-gradient(180deg, rgba(255,252,245,0.22) 0%, rgba(255,252,245,0.34) 100%)'
      : 'linear-gradient(180deg, rgba(10,15,22,0.36) 0%, rgba(10,15,22,0.44) 100%)';

    return (
      <>
        <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden" aria-hidden="true">
          <svg
            viewBox="0 0 160 90"
            preserveAspectRatio="xMidYMid slice"
            shapeRendering="crispEdges"
            className="w-full h-full block"
          >
            <rect x="0" y="0" width="160" height="18" fill={skyBands[0]} />
            <rect x="0" y="18" width="160" height="16" fill={skyBands[1]} />
            <rect x="0" y="34" width="160" height="16" fill={skyBands[2]} />
            <rect x="0" y="50" width="160" height="16" fill={skyBands[3]} />
            {isLight ? (
              <>
                <rect x="130" y="8" width="10" height="10" fill="#FDE68A" />
                <rect x="132" y="10" width="6" height="6" fill="#FEF3C7" />
                <rect x="20" y="12" width="16" height="3" fill="#FFFFFF" opacity="0.82" />
                <rect x="23" y="9" width="10" height="3" fill="#FFFFFF" opacity="0.82" />
                <rect x="82" y="16" width="18" height="3" fill="#FFFFFF" opacity="0.72" />
                <rect x="86" y="13" width="9" height="3" fill="#FFFFFF" opacity="0.72" />
              </>
            ) : (
              <>
                <rect x="18" y="8" width="1" height="1" fill="#FDE68A" opacity="0.65" />
                <rect x="44" y="13" width="1" height="1" fill="#E2E8F0" opacity="0.5" />
                <rect x="92" y="6" width="1" height="1" fill="#FDE68A" opacity="0.7" />
                <rect x="132" y="11" width="1" height="1" fill="#E2E8F0" opacity="0.55" />
                <rect x="148" y="19" width="1" height="1" fill="#FDE68A" opacity="0.45" />
              </>
            )}
            <polygon points="0,58 18,43 34,51 54,39 76,53 96,42 118,52 140,40 160,50 160,68 0,68" fill={ridgeFill} />
            {[
              [4, 24],
              [12, 28],
              [22, 22],
              [31, 30],
              [42, 25],
              [52, 21],
              [106, 23],
              [116, 29],
              [126, 22],
              [137, 27],
              [147, 24],
              [155, 29],
            ].map(([tx, th], idx) => (
              <g key={`bg-tree-${idx}`} fill={bgTreeFill}>
                <rect x={tx} y={66 - th} width="2" height="4" />
                <rect x={tx - 1} y={66 - th + 4} width="4" height="5" />
                <rect x={tx - 2} y={66 - th + 9} width="6" height="6" />
                <rect x={tx - 3} y={66 - th + 15} width="8" height="10" />
              </g>
            ))}
            {[
              [8, 34],
              [20, 38],
              [35, 31],
              [120, 33],
              [134, 39],
              [149, 35],
            ].map(([tx, th], idx) => (
              <g key={`mid-tree-${idx}`}>
                <rect x={tx} y="66" width="2" height="5" fill={trunkFill} />
                <rect x={tx} y={66 - th} width="2" height="4" fill={midTree[0]} />
                <rect x={tx - 2} y={66 - th + 4} width="6" height="6" fill={midTree[1]} />
                <rect x={tx - 3} y={66 - th + 10} width="8" height="7" fill={midTree[2]} />
                <rect x={tx - 4} y={66 - th + 17} width="10" height="9" fill={midTree[3]} />
                <rect x={tx - 5} y={66 - th + 26} width="12" height="8" fill={midTree[4]} />
              </g>
            ))}
            <rect x="0" y="65" width="160" height="5" fill={groundBands[0]} />
            <rect x="0" y="70" width="160" height="8" fill={groundBands[1]} />
            <rect x="0" y="78" width="160" height="12" fill={groundBands[2]} />
            <rect x="89" y="38" width="5" height="14" fill={isLight ? '#64748B' : '#374151'} />
            <rect x="90" y="38" width="2" height="14" fill={isLight ? '#94A3B8' : '#4B5563'} />
            <rect x="91" y="34" width="2" height="2" fill={isLight ? '#FFFFFF' : '#94A3B8'} opacity="0.45" />
            <rect x="92" y="30" width="3" height="2" fill={isLight ? '#FFFFFF' : '#CBD5E1'} opacity="0.3" />
            <polygon points="60,52 80,39 100,52" fill={isLight ? '#4A2B1B' : '#291811'} />
            <polygon points="62,52 80,41 98,52" fill={isLight ? '#6E4229' : '#3B2318'} />
            <rect x="59" y="51" width="42" height="2" fill={isLight ? '#3B2114' : '#21130D'} />
            <rect x="63" y="53" width="34" height="16" fill={isLight ? '#855031' : '#45291A'} />
            <rect x="63" y="55" width="34" height="1" fill={isLight ? '#6B3E24' : '#351F13'} />
            <rect x="63" y="58" width="34" height="1" fill={isLight ? '#6B3E24' : '#351F13'} />
            <rect x="63" y="61" width="34" height="1" fill={isLight ? '#6B3E24' : '#351F13'} />
            <rect x="63" y="64" width="34" height="1" fill={isLight ? '#6B3E24' : '#351F13'} />
            <rect x="63" y="67" width="34" height="1" fill={isLight ? '#6B3E24' : '#351F13'} />
            <rect x="67" y="56" width="7" height="6" fill="#23140C" />
            <rect x="68" y="57" width="5" height="4" fill={isLight ? '#FBBF24' : '#F59E0B'} />
            <rect x="69" y="58" width="2" height="2" fill="#FEF3C7" />
            <rect x="70" y="57" width="1" height="4" fill="#23140C" />
            <rect x="86" y="56" width="7" height="6" fill="#23140C" />
            <rect x="87" y="57" width="5" height="4" fill={isLight ? '#FBBF24' : '#F59E0B'} />
            <rect x="88" y="58" width="2" height="2" fill="#FEF3C7" />
            <rect x="89" y="57" width="1" height="4" fill="#23140C" />
            <rect x="77" y="58" width="6" height="11" fill="#2A180F" />
            <rect x="78" y="59" width="4" height="9" fill={isLight ? '#A1623D' : '#593522'} />
            <rect x="81" y="63" width="1" height="1" fill="#FBBF24" />
            <rect x="66" y="69" width="9" height="2" fill="#F59E0B" opacity={isLight ? '0.12' : '0.24'} />
            <rect x="85" y="69" width="9" height="2" fill="#F59E0B" opacity={isLight ? '0.12' : '0.24'} />
            <rect x="76" y="69" width="8" height="3" fill={isLight ? '#6B4E3B' : '#3F2D22'} />
            {[46, 51, 56, 102, 107, 112].map(postX => (
              <rect
                key={`post-${postX}`}
                x={postX}
                y="64"
                width="1"
                height="5"
                fill={isLight ? '#5C3A28' : '#3B2418'}
              />
            ))}
            <rect x="46" y="66" width="12" height="1" fill={isLight ? '#784D35' : '#4A2F20'} />
            <rect x="102" y="66" width="11" height="1" fill={isLight ? '#784D35' : '#4A2F20'} />
          </svg>
          <div className="absolute inset-0" style={{background: scrim}} />
        </div>
        {glowOverlay}
      </>
    );
  }

  let patternStyle: CSSProperties | undefined;
  if (theme === 'retro-os') {
    const lineColor = isLight ? 'rgba(67,44,133,0.1)' : 'rgba(255,255,255,0.06)';
    patternStyle = {
      backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
      backgroundSize: '28px 28px',
    };
  } else if (theme === 'violet-brutalist') {
    patternStyle = {
      backgroundImage: `radial-gradient(${
        isLight ? 'rgba(94,43,255,0.16)' : 'rgba(167,139,250,0.18)'
      } 1px, transparent 1px)`,
      backgroundSize: '22px 22px',
    };
  } else if (theme === 'hardware') {
    patternStyle = {
      backgroundImage: `radial-gradient(${
        isLight ? 'rgba(17,18,20,0.11)' : 'rgba(255,255,255,0.08)'
      } 1px, transparent 1px)`,
      backgroundSize: '20px 20px',
    };
  }

  return (
    <>
      {patternStyle && <div className="fixed inset-0 -z-10 pointer-events-none" aria-hidden="true" style={patternStyle} />}
      {glowOverlay}
    </>
  );
}
