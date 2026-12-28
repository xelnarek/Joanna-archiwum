import React from 'react';
import { Award, Clock, Compass, Flame, Heart, Moon, Quote, Sparkles, Star, Leaf } from 'lucide-react';
import type { AchievementBadge, ArchStyle, ProceduralMotif, ProceduralPalette } from '../../types';
import { PROCEDURAL_PALETTES } from '../../utils/covers';

export function ExLibrisLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="var(--accent)" />
      <path
        d="M14 48V28a18 18 0 0 1 36 0v20"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="1.8"
        strokeOpacity="0.8"
      />
      <g transform="translate(32 30)">
        <path
          d="M-9-2c0-7 9-12 9-12s9 5 9 12c0 6-4 10-9 10S-9 4-9-2z"
          fill="#F3D6D3"
          fillOpacity="0.92"
        />
        <path d="M-6-1c0-5 6-8 6-8s6 3 6 8c0 4-3 7-6 7s-6-3-6-7z" fill="#C44257" />
        <circle cx="0" cy="-2" r="2.8" fill="#5B1420" />
        <path d="M0 8v11" stroke="#A7BE9E" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M0 13c-5-2-9 1-9 1s3 4 9 0zM0 13c5-2 9 1 9 1s-3 4-9 0z"
          fill="#A7BE9E"
        />
      </g>
    </svg>
  );
}

export function AzulejoCorner({
  className = 'w-7 h-7',
  position = 'tl',
}: {
  className?: string;
  position?: 'tl' | 'tr' | 'bl' | 'br';
}) {
  const rotate =
    position === 'tr' ? 'rotate(90deg)' : position === 'br' ? 'rotate(180deg)' : position === 'bl' ? 'rotate(270deg)' : undefined;
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      style={{ transform: rotate, color: 'var(--gold)' }}
      aria-hidden="true"
    >
      <path d="M2 34V10C2 5.6 5.6 2 10 2h24" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
      <path d="M6 20V11C6 8.2 8.2 6 11 6h9" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.45" />
      <path
        d="M9 9c3.5 0 5.5 2 5.5 5.5C11 14.5 9 12.5 9 9z"
        fill="currentColor"
        opacity="0.35"
      />
      <circle cx="6" cy="6" r="1.4" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

export function AbanicoDivider({ label, className = '' }: { label?: string; className?: string }) {
  return (
    <div className={`flex items-center gap-3 my-4 ${className}`} role="separator">
      <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, transparent, var(--border-strong))' }} />
      <div className="flex items-center gap-2 shrink-0">
        <svg viewBox="0 0 52 24" className="w-11 h-5" style={{ color: 'var(--gold)' }} aria-hidden="true">
          <path d="M26 20L6 14a20 20 0 0 1 40 0L26 20z" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
          <path d="M26 20L12 9M26 20L19 5M26 20V4M26 20L33 5M26 20L40 9" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
          <circle cx="26" cy="20" r="2.1" fill="var(--accent)" />
        </svg>
        {label && (
          <span
            className="font-serif-display italic text-sm tracking-wide whitespace-nowrap"
            style={{ color: 'var(--text-muted)' }}
          >
            {label}
          </span>
        )}
      </div>
      <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, var(--border-strong), transparent)' }} />
    </div>
  );
}

export function ArcoFrame({
  children,
  className = '',
  style = 'semicircle',
}: {
  children: React.ReactNode;
  className?: string;
  style?: ArchStyle;
}) {
  const radiusClass =
    style === 'horseshoe'
      ? 'rounded-t-[48%] rounded-b-2xl'
      : style === 'pointed'
        ? 'rounded-t-[36%] rounded-b-2xl'
        : 'rounded-t-[2.25rem] rounded-b-2xl';
  return (
    <div
      className={`relative border p-4 sm:p-6 ${radiusClass} ${className}`}
      style={{
        borderColor: 'var(--border-line)',
        background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-linen) 100%)',
        boxShadow: 'var(--shadow-soft)',
      }}
    >
      <div
        className={`pointer-events-none absolute inset-2 border ${radiusClass}`}
        style={{ borderColor: 'var(--gold)', opacity: 0.28 }}
        aria-hidden="true"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function BotanicalMotifSvg({
  motif,
  color = '#E5C088',
  className = 'w-14 h-14',
}: {
  motif: ProceduralMotif;
  color?: string;
  className?: string;
}) {
  switch (motif) {
    case 'rose':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g transform="translate(32 28)">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-9"
                rx="6"
                ry="9"
                transform={`rotate(${deg})`}
                fill={color}
                fillOpacity="0.82"
              />
            ))}
            <circle cx="0" cy="0" r="5" fill="#5B1420" fillOpacity="0.7" />
          </g>
          <path d="M32 39v17" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
          <path d="M32 47c-6-2-11 2-11 2s5 4 11 0zm0 0c6-2 11 2 11 2s-5 4-11 0z" fill={color} fillOpacity="0.65" />
        </svg>
      );
    case 'carnation':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M20 26l4-6 4 4 4-6 4 6 4-4 4 6c-3 6-7 10-12 10s-9-4-12-10z"
            fill={color}
            fillOpacity="0.88"
          />
          <path d="M25 32c2 5 5 8 7 8s5-3 7-8" fill={color} fillOpacity="0.55" />
          <path d="M32 40v16M32 48l-8 4M32 45l8 3" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    case 'peony':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g transform="translate(32 29)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse key={deg} cx="0" cy="-10" rx="5.5" ry="9" transform={`rotate(${deg})`} fill={color} fillOpacity="0.72" />
            ))}
            <circle cx="0" cy="0" r="6" fill={color} fillOpacity="0.95" />
          </g>
          <path d="M32 42v14" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    case 'lavender':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 10v46" stroke={color} strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          {[16, 22, 28, 34].map((y) => (
            <React.Fragment key={y}>
              <ellipse cx="27" cy={y} rx="3.4" ry="2.2" transform={`rotate(-25 27 ${y})`} fill={color} fillOpacity="0.85" />
              <ellipse cx="37" cy={y} rx="3.4" ry="2.2" transform={`rotate(25 37 ${y})`} fill={color} fillOpacity="0.85" />
            </React.Fragment>
          ))}
        </svg>
      );
    case 'sunflower':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g transform="translate(32 27)">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <ellipse key={deg} cx="0" cy="-12" rx="2.6" ry="7" transform={`rotate(${deg})`} fill={color} fillOpacity="0.88" />
            ))}
            <circle cx="0" cy="0" r="7" fill="#3B241C" fillOpacity="0.7" />
          </g>
          <path d="M32 40v16" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        </svg>
      );
    case 'olive':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 50C26 36 36 24 46 12" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85" />
          {[
            [24, 42, -55],
            [31, 33, -50],
            [38, 24, -45],
            [28, 43, 25],
            [35, 34, 30],
            [42, 25, 35],
          ].map(([x, y, rot], idx) => (
            <ellipse key={idx} cx={x} cy={y} rx="3.4" ry="8" transform={`rotate(${rot} ${x} ${y})`} fill={color} fillOpacity="0.75" />
          ))}
          <circle cx="30" cy="39" r="3" fill={color} opacity="0.95" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 8v6M24 18h16l4 10-6 20H26l-6-20 4-10z" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M27 48h10M22 28h20" stroke={color} strokeWidth="1.6" />
          <path d="M32 28c3 4 4 7 0 11-4-4-3-7 0-11z" fill={color} fillOpacity="0.92" />
          <circle cx="32" cy="33" r="8" fill={color} fillOpacity="0.18" />
        </svg>
      );
    case 'fan':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 48L8 26a26 26 0 0 1 48 0L32 48z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.8" />
          <path d="M32 48L14 19M32 48L22 14M32 48V12M32 48L42 14M32 48L50 19" stroke={color} strokeWidth="1.1" opacity="0.75" />
          <circle cx="32" cy="48" r="3" fill={color} />
        </svg>
      );
  }
}

export function ProceduralCover({
  title,
  creator,
  palette = 'crimson',
  motif = 'rose',
  archStyle = 'semicircle',
  compact = false,
  iconOnly = false,
}: {
  title: string;
  creator: string;
  palette?: ProceduralPalette;
  motif?: ProceduralMotif;
  archStyle?: ArchStyle;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  const pal = PROCEDURAL_PALETTES[palette] ?? PROCEDURAL_PALETTES.crimson;
  const archRadius = archStyle === 'horseshoe' ? 'rounded-t-[48%]' : archStyle === 'pointed' ? 'rounded-t-[35%]' : 'rounded-t-[2.4rem]';
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden text-center select-none ${iconOnly ? 'p-1' : 'p-3'}`}
      style={{
        background: `linear-gradient(165deg, ${pal.bg} 0%, ${pal.bgEnd} 100%)`,
        color: pal.text,
      }}
    >
      <div
        className={`pointer-events-none absolute border ${iconOnly ? 'inset-1 rounded-t-md rounded-b-sm' : `inset-2 ${archRadius} rounded-b-lg`}`}
        style={{ borderColor: pal.accent, opacity: 0.48 }}
      />
      <div className={`relative z-10 flex w-full flex-1 flex-col items-center justify-center ${iconOnly ? '' : compact ? 'gap-1' : 'gap-2.5 px-1'}`}>
        <BotanicalMotifSvg motif={motif} color={pal.accent} className={iconOnly ? 'w-6 h-6' : compact ? 'w-8 h-8' : 'w-12 h-12'} />
        {!iconOnly && (
          <p
            className={`font-serif-display font-semibold leading-tight text-balance line-clamp-3 ${compact ? 'text-[11px]' : 'text-sm sm:text-base'}`}
            style={{ color: pal.text }}
          >
            {title}
          </p>
        )}
        {!iconOnly && !compact && (
          <p className="text-[11px] tracking-wide opacity-80 line-clamp-1" style={{ color: pal.accent }}>
            {creator}
          </p>
        )}
      </div>
    </div>
  );
}

export function WaxSealBadge({
  icon,
  color = '#7A1E2C',
  size = 'md',
  unlocked = true,
  label,
}: {
  icon: AchievementBadge['icon'] | 'kluska' | 'seal';
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  unlocked?: boolean;
  label?: string;
}) {
  const dim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';
  const iconDim = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const IconEl = () => {
    switch (icon) {
      case 'rose':
        return <Heart className={iconDim} />;
      case 'dog':
      case 'kluska':
        return <Sparkles className={iconDim} />;
      case 'flame':
        return <Flame className={iconDim} />;
      case 'moon':
        return <Moon className={iconDim} />;
      case 'clock':
        return <Clock className={iconDim} />;
      case 'compass':
        return <Compass className={iconDim} />;
      case 'quote':
        return <Quote className={iconDim} />;
      case 'olive':
        return <Leaf className={iconDim} />;
      case 'streak':
        return <Award className={iconDim} />;
      case 'star':
      case 'seal':
        return <Star className={iconDim} />;
    }
  };

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${dim}`}
      aria-label={label}
      style={{ opacity: unlocked ? 1 : 0.38 }}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d="M32 3c4 0 6 3 10 4s7-1 10 2 1 6 3 10 6 5 6 9-3 6-4 10 1 7-2 10-6 1-10 3-5 6-9 6-6-3-10-4-7 1-10-2-1-6-3-10-6-5-6-9 3-6 4-10-1-7 2-10 6-1 10-3 5-6 9-6z"
          fill={unlocked ? color : '#9E908A'}
        />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#F8E7CE" strokeWidth="1.4" strokeOpacity="0.55" />
      </svg>
      <span className="relative z-10 text-[#FFF8F0]">
        <IconEl />
      </span>
    </div>
  );
}
