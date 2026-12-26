import type { KluskaOutfit } from '../../types';

export function KluskaMascot({
  outfit = 'flamenco',
  photoUrl,
  size = 84,
  className = '',
  name = 'Kluska',
}: {
  outfit?: KluskaOutfit;
  photoUrl?: string;
  size?: number;
  className?: string;
  name?: string;
}) {
  if (photoUrl) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border-2 ${className}`}
        style={{ width: size, height: size, borderColor: 'var(--gold)' }}
      >
        <img
          src={photoUrl}
          alt={`Portret pieska ${name}`}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`Ilustracja pieska ${name}`}
    >
      {/* Warm circular medallion */}
      <circle cx="60" cy="60" r="56" fill="var(--bg-linen)" stroke="var(--gold)" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="var(--border-line)" strokeWidth="1" strokeDasharray="3 4" />

      {/* Floppy golden-caramel ears */}
      <path d="M31 44c-11 4-15 24-9 32 4 5 11 1 13-11z" fill="#A66B43" />
      <path d="M89 44c11 4 15 24 9 32-4 5-11 1-13-11z" fill="#A66B43" />

      {/* Body / scarf */}
      <path d="M38 82c4-12 40-12 44 0l4 20H34z" fill="#E8C7A1" />
      {outfit === 'flamenco' && (
        <path d="M40 82c8 8 32 8 40 0l2 9c-14 7-30 7-44 0z" fill="#7A1E2C" />
      )}
      {outfit === 'reading' && (
        <path d="M42 82c6 6 30 6 36 0v8c-10 5-26 5-36 0z" fill="#546853" />
      )}

      {/* Head */}
      <ellipse cx="60" cy="56" rx="28" ry="26" fill="#E9C398" />
      {/* Forehead light patch */}
      <ellipse cx="60" cy="49" rx="14" ry="12" fill="#F8E5CC" opacity="0.7" />
      {/* Muzzle */}
      <ellipse cx="60" cy="66" rx="16" ry="12" fill="#FDF3E6" />

      {/* Eyes depending on outfit */}
      {outfit === 'sleeping' ? (
        <>
          <path d="M45 56c3 3 7 3 10 0" stroke="#2B2120" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M65 56c3 3 7 3 10 0" stroke="#2B2120" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="49" cy="54" r="3.6" fill="#2B2120" />
          <circle cx="71" cy="54" r="3.6" fill="#2B2120" />
          <circle cx="50.2" cy="52.7" r="1.2" fill="#FFFFFF" />
          <circle cx="72.2" cy="52.7" r="1.2" fill="#FFFFFF" />
        </>
      )}

      {/* Reading glasses */}
      {outfit === 'reading' && (
        <g stroke="#5B1420" strokeWidth="1.8" fill="none">
          <circle cx="49" cy="54" r="7.5" fill="rgba(255,255,255,0.22)" />
          <circle cx="71" cy="54" r="7.5" fill="rgba(255,255,255,0.22)" />
          <path d="M56.5 54h7" />
        </g>
      )}

      {/* Cute nose & smile */}
      <ellipse cx="60" cy="63" rx="4.5" ry="3.2" fill="#2B2120" />
      <path d="M60 66v3.5M54 70.5c3 3 9 3 12 0" stroke="#2B2120" strokeWidth="2" fill="none" strokeLinecap="round" />
      {outfit === 'cheering' && (
        <path d="M57 71c0 5 6 5 6 0z" fill="#C44257" />
      )}

      {/* Rosy cheeks */}
      <circle cx="41" cy="63" r="4" fill="#D98A82" opacity="0.45" />
      <circle cx="79" cy="63" r="4" fill="#D98A82" opacity="0.45" />

      {/* Outfit props */}
      {outfit === 'flamenco' && (
        <g transform="translate(80 35)">
          <circle cx="-4" cy="-2" r="4.5" fill="#7A1E2C" />
          <circle cx="4" cy="-2" r="4.5" fill="#9E2A3B" />
          <circle cx="0" cy="-6" r="4.5" fill="#C44257" />
          <circle cx="0" cy="2" r="4" fill="#7A1E2C" />
          <circle cx="0" cy="-2" r="2.2" fill="#E6C792" />
          <path d="M5 4l6 3-2 4z" fill="#546853" />
        </g>
      )}

      {outfit === 'gaming' && (
        <g>
          <path d="M31 54c0-18 58-18 58 0" fill="none" stroke="#3A292E" strokeWidth="4" strokeLinecap="round" />
          <rect x="26" y="48" width="9" height="16" rx="4.5" fill="#7A1E2C" />
          <rect x="85" y="48" width="9" height="16" rx="4.5" fill="#7A1E2C" />
        </g>
      )}

      {outfit === 'reading' && (
        <g transform="translate(40 84)">
          <path d="M0 4l20-3v15l-20 3z" fill="#7A1E2C" />
          <path d="M40 4l-20-3v15l20 3z" fill="#5B1420" />
          <path d="M3 5l14-2v12l-14 2z" fill="#FBF6F0" />
          <path d="M37 5l-14-2v12l14 2z" fill="#F3EAE0" />
        </g>
      )}

      {outfit === 'sleeping' && (
        <g>
          <text x="80" y="34" fill="var(--accent)" fontSize="11" fontFamily="serif" fontStyle="italic">z</text>
          <text x="88" y="25" fill="var(--gold)" fontSize="13" fontFamily="serif" fontStyle="italic">Z</text>
          <g transform="translate(68 85)">
            <rect x="0" y="4" width="16" height="12" rx="3" fill="#C0654A" />
            <path d="M16 6c4 0 4 8 0 8" fill="none" stroke="#C0654A" strokeWidth="2.2" />
            <path d="M5 0c-1-3 2-3 1-5M11 0c-1-3 2-3 1-5" stroke="#B59B8C" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )}

      {outfit === 'cheering' && (
        <g>
          <path d="M24 30l3-7 3 7 7 3-7 3-3 7-3-7-7-3z" fill="#C59B5F" transform="scale(0.65) translate(8 14)" />
          <path d="M90 28l3-6 3 6 6 3-6 3-3 6-3-6-6-3z" fill="#C44257" transform="scale(0.7) translate(42 6)" />
        </g>
      )}
    </svg>
  );
}

export function getKluskaMessage(options: {
  completedCount: number;
  inProgressCount: number;
  pendingProposals: number;
  streakDays: number;
  kluskaName: string;
}): string {
  const { completedCount, inProgressCount, pendingProposals, streakDays, kluskaName } = options;
  if (pendingProposals > 0) {
    return `Hau! ${pendingProposals === 1 ? 'Czeka 1 złota koperta' : `Czekają ${pendingProposals} złote koperty`} od męża — zajrzymy razem?`;
  }
  if (streakDays >= 5) {
    return `Wow! Masz już passę ${streakDays} dni — ${kluskaName} merda ogonem z dumy!`;
  }
  if (inProgressCount >= 2) {
    return `Koc ułożony, łapki ciepłe. Którą z ${inProgressCount} otwartych historii dziś kontynuujemy?`;
  }
  if (completedCount >= 6) {
    return `Już ${completedCount} pięknych rozdziałów w tym roku! Ogród aż pachnie różami.`;
  }
  return `Rozgość się pod kocem — ${kluskaName} już pilnuje Twojej zakładki.`;
}
