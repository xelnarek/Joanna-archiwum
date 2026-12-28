import React from 'react';
import { formatRatingPl } from '../../utils/formatters';

function RoseGlyph({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} shapeRendering="geometricPrecision" aria-hidden="true">
      <g transform="translate(12 11)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-4.2"
            rx="3.4"
            ry="4.5"
            transform={`rotate(${deg})`}
            fill={filled ? 'var(--accent)' : 'var(--border-line)'}
            stroke={filled ? 'rgba(255,255,255,0.22)' : 'transparent'}
            strokeWidth="0.45"
          />
        ))}
        <circle cx="0" cy="0" r="2.1" fill={filled ? 'var(--gold)' : 'var(--border-strong)'} />
      </g>
      <path
        d="M12 18v4"
        stroke={filled ? 'var(--sage)' : 'var(--border-strong)'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Rose rating 0..5 with 0.5 step using CSS clip-path: inset(0 50% 0 0).
 * Zero SVG gradient/mask ID collisions!
 */
export function RoseRating({
  value,
  onChange,
  size = 18,
  showLabel = false,
  readOnly = false,
}: {
  value: number;
  onChange?: (val: number) => void;
  size?: number;
  showLabel?: boolean;
  readOnly?: boolean;
}) {
  const interactive = !readOnly && typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        role={interactive ? 'radiogroup' : 'img'}
        aria-label={`Ocena: ${formatRatingPl(value)} na 5 róż`}
      >
        {[1, 2, 3, 4, 5].map((index) => {
          const isFull = value >= index;
          const isHalf = !isFull && value >= index - 0.5;
          return (
            <div key={index} className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
              {/* Empty background rose */}
              <RoseGlyph filled={false} size={size} />
              {/* Full overlay */}
              {isFull && (
                <div className="pointer-events-none absolute inset-0">
                  <RoseGlyph filled size={size} />
                </div>
              )}
              {/* Half overlay via clip-path */}
              {isHalf && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ clipPath: 'inset(0 50% 0 0)' }}
                >
                  <RoseGlyph filled size={size} />
                </div>
              )}
              {interactive && (
                <>
                  <button
                    type="button"
                    aria-label={`Ustaw ocenę ${index - 0.5} róży`}
                    onClick={() => onChange(value === index - 0.5 ? 0 : index - 0.5)}
                    className="absolute inset-y-0 left-0 w-1/2 cursor-pointer bg-transparent"
                  />
                  <button
                    type="button"
                    aria-label={`Ustaw ocenę ${index} róż`}
                    onClick={() => onChange(value === index ? 0 : index)}
                    className="absolute inset-y-0 right-0 w-1/2 cursor-pointer bg-transparent"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
      {showLabel && (
        <span className="text-xs font-medium tabular-nums whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
          {formatRatingPl(value)}
        </span>
      )}
    </div>
  );
}
