import type { CatalogItem, GardenSeason } from '../../types';
import { isBookCategory, isMovieCategory, isSeriesCategory } from '../../utils/formatters';

function getFlowerColor(item: CatalogItem): string {
  const g = item.genre.toLowerCase();
  if (g.includes('fantasy') || g.includes('magic')) return '#841C31';
  if (g.includes('dystop') || g.includes('piękna') || g.includes('obyczaj')) return '#B8533B';
  if (g.includes('historycz')) return '#9E2A3B';
  if (g.includes('klasyk')) return '#3D5B47';
  if (g.includes('romans')) return '#C44257';
  if (g.includes('tajem')) return '#344E6C';
  return '#A64253';
}

interface SeasonPalette {
  wallTop: string;
  wallBottom: string;
  archFill: string;
  archInner: string;
  archStroke: string;
  wash: string;
  floor: string;
  floorLine: string;
  floorStroke: string;
  bedTop: string;
  bedBottom: string;
  bedStroke: string;
  bedHighlight: string;
  garland: string;
  labelMain: string;
  labelSub: string;
  particleColor: string;
}

function getPalette(season: GardenSeason, nightMode: boolean): SeasonPalette {
  if (nightMode) {
    const seasonalFloor: Record<GardenSeason, string> = {
      spring: '#392A33',
      summer: '#3E2D26',
      autumn: '#442C24',
      winter: '#32384A',
    };
    return {
      wallTop: '#161426',
      wallBottom: '#2A1F38',
      archFill: '#241B30',
      archInner: '#312540',
      archStroke: '#C69C54',
      wash: '#90689F',
      floor: seasonalFloor[season],
      floorLine: '#5C4448',
      floorStroke: '#6D4B3B',
      bedTop: season === 'autumn' ? '#4F392A' : season === 'winter' ? '#364152' : '#2C3F37',
      bedBottom: season === 'autumn' ? '#33241B' : season === 'winter' ? '#222A36' : '#1E2C27',
      bedStroke: '#1A2422',
      bedHighlight: season === 'autumn' ? '#7A5638' : season === 'winter' ? '#6F849E' : '#4E6B5D',
      garland: '#D2A663',
      labelMain: '#F8EFE4',
      labelSub: '#D6C4B6',
      particleColor:
        season === 'winter'
          ? '#E8F0FA'
          : season === 'autumn'
            ? '#D97B48'
            : season === 'spring'
              ? '#F3B4C2'
              : '#FFE38A',
    };
  }

  switch (season) {
    case 'summer':
      return {
        wallTop: '#FFF6E3',
        wallBottom: '#F1DEC0',
        archFill: '#E6CFA9',
        archInner: '#F9EEDA',
        archStroke: '#B58534',
        wash: '#FFE8AD',
        floor: '#DCAD82',
        floorLine: '#BA855E',
        floorStroke: '#9A5B39',
        bedTop: '#4A6E4E',
        bedBottom: '#314C34',
        bedStroke: '#283F2A',
        bedHighlight: '#6D926C',
        garland: '#69432F',
        labelMain: '#2C1D1A',
        labelSub: '#6B4F43',
        particleColor: '#FFD666',
      };
    case 'autumn':
      return {
        wallTop: '#F8EADF',
        wallBottom: '#E6CBB6',
        archFill: '#D9B9A2',
        archInner: '#F1DFD0',
        archStroke: '#A66C36',
        wash: '#F7C99E',
        floor: '#C99672',
        floorLine: '#A67252',
        floorStroke: '#7F442E',
        bedTop: '#7B5438',
        bedBottom: '#573923',
        bedStroke: '#42291A',
        bedHighlight: '#A36F48',
        garland: '#583424',
        labelMain: '#2C1D1A',
        labelSub: '#66463B',
        particleColor: '#C85A32',
      };
    case 'winter':
      return {
        wallTop: '#EEF3F7',
        wallBottom: '#DCE5ED',
        archFill: '#CEDAE4',
        archInner: '#EBF1F6',
        archStroke: '#8C9BA8',
        wash: '#FFFFFF',
        floor: '#CBD2D9',
        floorLine: '#A4B0BB',
        floorStroke: '#7A8895',
        bedTop: '#6A7F8A',
        bedBottom: '#4C5E68',
        bedStroke: '#38464E',
        bedHighlight: '#DCE6EE',
        garland: '#4E5861',
        labelMain: '#1E272E',
        labelSub: '#51606C',
        particleColor: '#FFFFFF',
      };
    case 'spring':
    default:
      return {
        wallTop: '#FDF8F0',
        wallBottom: '#EDE0CE',
        archFill: '#E7D6C1',
        archInner: '#F5ECE0',
        archStroke: '#B88E4A',
        wash: '#FFF6E5',
        floor: '#D4B094',
        floorLine: '#BC9173',
        floorStroke: '#9C6044',
        bedTop: '#4F6B54',
        bedBottom: '#354C3A',
        bedStroke: '#2E4232',
        bedHighlight: '#638067',
        garland: '#654232',
        labelMain: '#2C1D1A',
        labelSub: '#6E5247',
        particleColor: '#E99EB0',
      };
  }
}

const PARTICLES = [
  { x: 60, dur: 11, delay: 0, size: 5.5 },
  { x: 165, dur: 13.5, delay: 2.1, size: 4.8 },
  { x: 280, dur: 10.2, delay: 1.2, size: 6 },
  { x: 405, dur: 12.8, delay: 3.4, size: 5 },
  { x: 525, dur: 9.8, delay: 0.7, size: 5.6 },
  { x: 650, dur: 13.1, delay: 2.9, size: 4.6 },
  { x: 760, dur: 11.6, delay: 4.1, size: 5.8 },
  { x: 845, dur: 12.2, delay: 1.8, size: 5.2 },
];

const STARS = [
  { x: 48, y: 34, r: 1.6, dur: 3.4, delay: 0.2 },
  { x: 132, y: 22, r: 1.2, dur: 4.1, delay: 1.1 },
  { x: 218, y: 42, r: 1.8, dur: 3.7, delay: 0.5 },
  { x: 312, y: 28, r: 1.3, dur: 4.6, delay: 1.8 },
  { x: 410, y: 18, r: 1.7, dur: 3.2, delay: 0.9 },
  { x: 502, y: 32, r: 1.4, dur: 4.3, delay: 2.2 },
  { x: 598, y: 20, r: 1.9, dur: 3.5, delay: 0.4 },
  { x: 694, y: 38, r: 1.3, dur: 4.8, delay: 1.5 },
  { x: 786, y: 24, r: 1.6, dur: 3.9, delay: 0.7 },
  { x: 862, y: 44, r: 1.5, dur: 4.2, delay: 2.5 },
];

const FIREFLIES = [
  { x: 120, y: 240, dur: 4.2, delay: 0.3 },
  { x: 260, y: 210, dur: 5.1, delay: 1.4 },
  { x: 390, y: 255, dur: 4.6, delay: 0.8 },
  { x: 530, y: 222, dur: 5.4, delay: 2.1 },
  { x: 675, y: 246, dur: 4.3, delay: 1.1 },
  { x: 795, y: 218, dur: 4.9, delay: 0.5 },
];

export function BloomingGarden({
  items,
  onSelectItem,
  compact = false,
  season = 'spring',
  nightMode = false,
}: {
  items: CatalogItem[];
  onSelectItem?: (item: CatalogItem) => void;
  compact?: boolean;
  season?: GardenSeason;
  nightMode?: boolean;
}) {
  const completed = items.filter((i) => i.status === 'completed');
  const books = completed.filter((i) => isBookCategory(i.category));
  const hanging = completed.filter((i) => !isBookCategory(i.category)); // movies, series & games
  const p = getPalette(season, nightMode);
  const gradSuffix = `${season}_${nightMode ? 'n' : 'd'}`;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border transition-colors duration-500 ${
        compact ? 'h-[268px]' : 'h-[360px] sm:h-[420px]'
      }`}
      style={{
        borderColor: 'var(--border-line)',
        background: `linear-gradient(180deg, ${p.wallTop} 0%, ${p.wallBottom} 62%, ${p.floor} 100%)`,
        boxShadow: 'var(--shadow-soft)',
      }}
    >
      <svg
        viewBox="0 0 900 400"
        className="h-full w-full"
        preserveAspectRatio="xMidYMax meet"
        role="img"
        aria-label="Interaktywne andaluzyjskie patio z kwiatami książek i latarenkami filmów, seriali oraz gier"
      >
        <defs>
          <linearGradient id={`patioWall_${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.wallTop} />
            <stop offset="100%" stopColor={p.wallBottom} />
          </linearGradient>
          <radialGradient id={`sunWash_${gradSuffix}`} cx="50%" cy="18%" r="65%">
            <stop offset="0%" stopColor={p.wash} stopOpacity={nightMode ? '0.28' : '0.82'} />
            <stop offset="100%" stopColor={p.wash} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`lanternGlowGrad_${gradSuffix}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD889" stopOpacity={nightMode ? '0.96' : '0.88'} />
            <stop offset="100%" stopColor="#FFD889" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`seriesGlowGrad_${gradSuffix}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D6B4FC" stopOpacity={nightMode ? '0.92' : '0.68'} />
            <stop offset="100%" stopColor="#D6B4FC" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`bedGrad_${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.bedTop} />
            <stop offset="100%" stopColor={p.bedBottom} />
          </linearGradient>
          <mask id={`moonMask_${gradSuffix}`}>
            <rect x="780" y="30" width="80" height="80" fill="white" />
            <circle cx="828" cy="61" r="18.5" fill="black" />
          </mask>
        </defs>

        {/* Sky / courtyard arch wall */}
        <rect x="-400" y="0" width="1700" height="292" fill={`url(#patioWall_${gradSuffix})`} />
        <rect x="-400" y="0" width="1700" height="292" fill={`url(#sunWash_${gradSuffix})`} />

        {/* Night mode moon & twinkling stars */}
        {nightMode && (
          <g aria-hidden="true">
            <circle
              cx="818"
              cy="68"
              r="22"
              fill="#FFF3CF"
              opacity="0.92"
              mask={`url(#moonMask_${gradSuffix})`}
            />
            {STARS.map((st, idx) => (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill="#FFF8DF"
                className="garden-star"
                style={{ '--p-dur': `${st.dur}s`, '--p-delay': `${st.delay}s` } as React.CSSProperties}
              />
            ))}
          </g>
        )}

        {/* Andalusian arches */}
        {[150, 450, 750].map((cx) => (
          <g key={cx} opacity={nightMode ? '0.58' : '0.68'}>
            <path
              d={`M${cx - 98} 292V148a98 98 0 0 1 196 0v144`}
              fill={p.archFill}
              stroke={p.archStroke}
              strokeWidth="1.8"
            />
            <path
              d={`M${cx - 76} 292V156a76 76 0 0 1 152 0v136`}
              fill={p.archInner}
              opacity={nightMode ? '0.45' : '0.78'}
            />
          </g>
        ))}

        {/* Terracotta / seasonal floor & stone bed */}
        <rect x="-400" y="290" width="1700" height="120" fill={p.floor} />
        <path d="M-400 290h1700" stroke={p.floorStroke} strokeWidth="2.8" />
        {[-120, 60, 240, 420, 600, 780, 960, 1140].map((tx) => (
          <line
            key={tx}
            x1={tx}
            y1="290"
            x2={tx - 24}
            y2="400"
            stroke={p.floorLine}
            strokeWidth="1"
            opacity="0.45"
          />
        ))}
        <rect
          x="42"
          y="306"
          width="816"
          height="58"
          rx="18"
          fill={`url(#bedGrad_${gradSuffix})`}
          stroke={p.bedStroke}
          strokeWidth="2.2"
        />
        <ellipse cx="450" cy="336" rx="392" ry="18" fill={p.bedHighlight} opacity="0.38" />

        {/* Hanging garland line for movie, series & game lanterns */}
        <path
          d="M-400 44 Q 450 96 1300 44"
          fill="none"
          stroke={p.garland}
          strokeWidth="2"
          opacity={nightMode ? '0.88' : '0.72'}
        />

        {/* Render Lanterns along the courtyard garland */}
        {hanging.map((item, idx) => {
          const count = Math.max(1, hanging.length);
          const t =
            count === 1
              ? 0.5
              : count === 2
                ? idx === 0
                  ? 0.31
                  : 0.69
                : 0.16 + (idx / (count - 1)) * 0.68;
          const lx = t * 900;
          const u = (lx + 400) / 1700;
          const ly = (1 - u) * (1 - u) * 44 + 2 * (1 - u) * u * 96 + u * u * 44;
          const isPearl = item.isFavoriteOfYear;
          const isMovie = isMovieCategory(item.category);
          const isSeries = isSeriesCategory(item.category);
          const kindLabel = isMovie ? 'Film' : isSeries ? 'Serial' : 'Gra';
          return (
            <g
              key={item.id}
              transform={`translate(${lx} ${ly})`}
              className="lantern-glow"
              style={{ cursor: onSelectItem ? 'pointer' : 'default' }}
              onClick={() => onSelectItem?.(item)}
            >
              <title>{`${item.title} (${kindLabel})`}</title>
              <circle
                cx="0"
                cy="30"
                r={nightMode ? (isPearl ? 58 : 44) : isPearl ? 40 : 28}
                fill={`url(#${isSeries ? 'seriesGlowGrad' : 'lanternGlowGrad'}_${gradSuffix})`}
              />
              <line x1="0" y1="0" x2="0" y2="16" stroke={p.garland} strokeWidth="1.8" />
              {isMovie ? (
                <>
                  {/* Cinema brass lantern */}
                  <rect
                    x="-13"
                    y="16"
                    width="26"
                    height="28"
                    rx="5"
                    fill={isPearl ? '#FFE099' : '#F6CC82'}
                    stroke={isPearl ? '#A67B35' : '#654232'}
                    strokeWidth="2"
                  />
                  <path d="M-16 16h32M-14 44h28" stroke="#654232" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="0" cy="30" r="6.5" fill="none" stroke="#841C31" strokeWidth="1.4" />
                  <polygon points="-2,26.5 -2,33.5 4,30" fill="#841C31" />
                </>
              ) : isSeries ? (
                <>
                  {/* Arched twilight lantern for TV series */}
                  <path
                    d="M-12 44V26a12 12 0 0 1 24 0v18z"
                    fill={isPearl ? '#E9D5FF' : '#D8B4FE'}
                    stroke={isPearl ? '#A67B35' : '#4C3366'}
                    strokeWidth="2"
                  />
                  <path d="M-15 44h30M0 14v-3" stroke="#4C3366" strokeWidth="1.8" strokeLinecap="round" />
                  <rect x="-5.5" y="27" width="11" height="8" rx="1.8" fill="none" stroke="#4C3366" strokeWidth="1.4" />
                  <path d="M-3.5 39h7" stroke="#4C3366" strokeWidth="1.3" strokeLinecap="round" />
                </>
              ) : (
                <>
                  {/* Andalusian courtyard lantern for games */}
                  <path
                    d="M-11 16h22l4 13-6 15h-18l-6-15z"
                    fill={isPearl ? '#FFE0A3' : '#F6C97E'}
                    stroke={isPearl ? '#A67B35' : '#654232'}
                    strokeWidth="2"
                  />
                  <path d="M-13 29h26M-8 44h16" stroke="#654232" strokeWidth="1.5" />
                  <path d="M0 24c3 4.5 3 8.5 0 12-3-3.5-3-7.5 0-12z" fill="#D95E2E" />
                </>
              )}
              <text
                x="0"
                y="62"
                textAnchor="middle"
                fill={p.labelMain}
                fontSize="11.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
              >
                {item.title.length > 26 ? item.title.slice(0, 24) + '…' : item.title}
              </text>
              <text
                x="0"
                y="75"
                textAnchor="middle"
                fill={p.labelSub}
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="500"
              >
                {kindLabel}
              </text>
            </g>
          );
        })}

        {/* Render Book Flowers rooted in the garden bed */}
        {books.map((book, idx) => {
          const count = Math.max(1, books.length);
          const spacing = count === 2 ? 260 : Math.min(160, 680 / Math.max(count, 1));
          const startX = 450 - ((count - 1) * spacing) / 2;
          const fx = count === 1 ? 450 : startX + idx * spacing;
          const stemH = 62 + (book.rating || 3) * 12.5;
          const color = getFlowerColor(book);
          const isPearl = book.isFavoriteOfYear;
          return (
            <g
              key={book.id}
              transform={`translate(${fx} 342)`}
              style={{ cursor: onSelectItem ? 'pointer' : 'default' }}
              onClick={() => onSelectItem?.(book)}
            >
              <g className="garden-sway" style={{ animationDelay: `${idx * 0.55}s` }}>
                <title>{`${book.title} — ${book.creator}`}</title>
                {/* Terracotta pot */}
                <path d="M-19 0h38l-5 24h-28z" fill="#B55339" stroke="#73301E" strokeWidth="1.6" />
                <rect x="-22" y="-6" width="44" height="7" rx="2.5" fill="#CB684B" />
                {/* Stem & leaves */}
                <path
                  d={`M0 -6 Q ${idx % 2 === 0 ? -9 : 9} ${-stemH / 2} 0 ${-stemH}`}
                  stroke="#36523E"
                  strokeWidth="3.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <ellipse
                  cx="-13"
                  cy={-stemH * 0.44}
                  rx="13"
                  ry="5.5"
                  transform={`rotate(-28 -13 ${-stemH * 0.44})`}
                  fill="#496852"
                />
                <ellipse
                  cx="13"
                  cy={-stemH * 0.58}
                  rx="13"
                  ry="5.5"
                  transform={`rotate(28 13 ${-stemH * 0.58})`}
                  fill="#5F7E66"
                />
                {/* Golden halo for Perła Roku */}
                {isPearl && (
                  <circle
                    cx="0"
                    cy={-stemH}
                    r={nightMode ? 44 : 34}
                    fill={`url(#lanternGlowGrad_${gradSuffix})`}
                  />
                )}
                {/* Blossom */}
                <g transform={`translate(0 ${-stemH})`}>
                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <ellipse
                      key={deg}
                      cx="0"
                      cy="-12"
                      rx="9.5"
                      ry="14"
                      transform={`rotate(${deg})`}
                      fill={color}
                      fillOpacity="0.94"
                      stroke="#FFF8F0"
                      strokeWidth="0.7"
                    />
                  ))}
                  <circle cx="0" cy="0" r="6.5" fill="#E8C789" />
                </g>
                <text
                  x="0"
                  y="39"
                  textAnchor="middle"
                  fill={p.labelMain}
                  fontSize="11.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {book.title.length > 26 ? book.title.slice(0, 24) + '…' : book.title}
                </text>
              </g>
            </g>
          );
        })}

        {/* Seasonal animated ambient details */}
        {season === 'summer' || nightMode ? (
          <g aria-hidden="true">
            {FIREFLIES.map((ff, idx) => (
              <circle
                key={idx}
                cx={ff.x}
                cy={ff.y}
                r={nightMode ? 3.2 : 2.6}
                fill={nightMode ? '#FFE599' : '#FFD452'}
                className="garden-firefly"
                style={{ '--p-dur': `${ff.dur}s`, '--p-delay': `${ff.delay}s` } as React.CSSProperties}
              />
            ))}
          </g>
        ) : null}

        {season !== 'summer' && (
          <g aria-hidden="true">
            {PARTICLES.map((pt, idx) => (
              <g
                key={idx}
                className="garden-particle"
                style={
                  {
                    '--p-dur': `${pt.dur}s`,
                    '--p-delay': `${pt.delay}s`,
                    transformOrigin: `${pt.x}px 0px`,
                  } as React.CSSProperties
                }
              >
                {season === 'winter' ? (
                  <circle cx={pt.x} cy={0} r={pt.size * 0.65} fill={p.particleColor} opacity="0.88" />
                ) : season === 'autumn' ? (
                  <ellipse
                    cx={pt.x}
                    cy={0}
                    rx={pt.size * 1.15}
                    ry={pt.size * 0.65}
                    fill={idx % 2 === 0 ? '#C85A32' : '#D99338'}
                    opacity="0.82"
                  />
                ) : (
                  <ellipse
                    cx={pt.x}
                    cy={0}
                    rx={pt.size}
                    ry={pt.size * 0.6}
                    fill={p.particleColor}
                    opacity="0.78"
                  />
                )}
              </g>
            ))}
          </g>
        )}

        {completed.length === 0 && (
          <text
            x="450"
            y="225"
            textAnchor="middle"
            fill={p.labelSub}
            fontSize="20"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
          >
            Twój ogród czeka na pierwszą ukończoną opowieść…
          </text>
        )}
      </svg>
    </div>
  );
}
