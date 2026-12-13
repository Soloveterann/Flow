import {useId, type ReactNode} from 'react';

export interface ProgressRingProps {
  /** 0–1 */
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  label: string;
  className?: string;
}

/** Animated SVG ring that draws itself in, tinted from the active theme's accent. */
export function ProgressRing({value, size = 132, stroke = 10, children, label, className = ''}: ProgressRingProps) {
  const gradId = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value));
  // Keep a visible sliver at 0% so the ring reads as "a track waiting to fill".
  const shown = clamped === 0 ? 0 : Math.max(clamped, 0.015);

  return (
    <div
      className={`fx-ring ${className}`}
      style={{width: size, height: size}}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--t-accent)" />
            <stop offset="100%" stopColor="var(--t-btn-primary-bg)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="fx-ring-track" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          className="fx-ring-arc"
          style={{['--fx-c' as string]: `${c}`, ['--fx-off' as string]: `${c * (1 - shown)}`, strokeDashoffset: c * (1 - shown)}}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="fx-ring-center">{children}</div>
    </div>
  );
}
