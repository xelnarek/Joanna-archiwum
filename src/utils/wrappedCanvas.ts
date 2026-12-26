import type { BookCoverColor, CatalogItem, YearFilter } from '../types';
import { computeYearStats } from './analytics';
import {
  calculateBookTowerCm,
  formatBooksCount,
  formatGamesCount,
  formatHoursCount,
  formatMoviesCount,
  formatRatingPl,
  formatSeriesCount,
  getNameGenitive,
} from './formatters';

export type WrappedFormat = 'story' | 'square';

const COVER_COLORS: Record<BookCoverColor, { bg: string; accent: string; soft: string; gold: string }> = {
  burgundy: { bg: '#631323', accent: '#841C31', soft: '#FAF4EC', gold: '#DFB27A' },
  olive: { bg: '#2E4433', accent: '#3F5A45', soft: '#F7F9F5', gold: '#C9A86A' },
  velvet: { bg: '#1D1417', accent: '#C44257', soft: '#F5ECE4', gold: '#D4A373' },
  terracotta: { bg: '#7A3523', accent: '#B55A40', soft: '#FBF6F0', gold: '#E2BE88' },
};

function drawArch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stroke: string) {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawRoseOrnament(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.42, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#E6C792';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;
  let curY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

export async function generateWrappedPng(options: {
  items: CatalogItem[];
  yearFilter: YearFilter;
  coverColor: BookCoverColor;
  userName: string;
  kluskaName: string;
  format: WrappedFormat;
}): Promise<string> {
  const { items, yearFilter, coverColor, userName, kluskaName, format } = options;
  const stats = computeYearStats(items, yearFilter);
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Brak wsparcia Canvas.');

  const palette = COVER_COLORS[coverColor] ?? COVER_COLORS.burgundy;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, palette.bg);
  grad.addColorStop(1, '#1A1113');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Cream inner framed arch card
  const margin = format === 'story' ? 68 : 54;
  ctx.fillStyle = palette.soft;
  ctx.fillRect(margin, margin, width - margin * 2, height - margin * 2);

  drawArch(ctx, margin + 28, margin + 28, width - (margin + 28) * 2, height - (margin + 28) * 2, palette.gold);

  const yearLabel = yearFilter === 'all' ? 'Wszystkie lata' : String(yearFilter);
  const cx = width / 2;

  // Top rose & header
  const topY = format === 'story' ? 210 : 145;
  drawRoseOrnament(ctx, cx, topY, format === 'story' ? 36 : 26, palette.accent);

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.gold;
  ctx.font = `600 ${format === 'story' ? 26 : 20}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('OGRÓD OPOWIEŚCI • KSIĘGA ROKU', cx, topY + (format === 'story' ? 78 : 56));

  ctx.fillStyle = palette.accent;
  ctx.font = `italic 600 ${format === 'story' ? 88 : 58}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(yearLabel, cx, topY + (format === 'story' ? 168 : 116));

  ctx.fillStyle = '#2B2120';
  ctx.font = `500 ${format === 'story' ? 40 : 28}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(`Libros, Cine, Series y ${kluskaName}`, cx, topY + (format === 'story' ? 226 : 158));

  // Stats grid
  const totalHours = Math.round(stats.totalMinutes / 60);
  const towerCm = calculateBookTowerCm(stats.totalPages);
  const gridY = format === 'story' ? 580 : 380;
  const hasMovies = stats.completedMoviesCount > 0;
  const cols = [
    { val: String(stats.completedBooksCount), lbl: formatBooksCount(stats.completedBooksCount).replace(/^\d+\s+/, '') },
    hasMovies
      ? { val: String(stats.completedMoviesCount), lbl: formatMoviesCount(stats.completedMoviesCount).replace(/^\d+\s+/, '') }
      : { val: String(stats.completedGamesCount), lbl: formatGamesCount(stats.completedGamesCount).replace(/^\d+\s+/, '') },
    { val: `${totalHours}`, lbl: formatHoursCount(totalHours).replace(/^\d+\s+/, '') },
    { val: formatRatingPl(stats.avgRating), lbl: 'średnia róż' },
  ];

  const boxW = format === 'story' ? 380 : 205;
  const boxH = format === 'story' ? 185 : 145;
  if (format === 'story') {
    cols.forEach((col, i) => {
      const r = Math.floor(i / 2);
      const c = i % 2;
      const bx = cx - boxW - 18 + c * (boxW + 36);
      const by = gridY + r * (boxH + 28);
      ctx.fillStyle = '#F3EAE0';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = '#E6D5C4';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);
      ctx.fillStyle = palette.accent;
      ctx.font = '700 72px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(col.val, bx + boxW / 2, by + 95);
      ctx.fillStyle = '#6E5D59';
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(col.lbl, bx + boxW / 2, by + 145);
    });
  } else {
    const gap = 18;
    const startX = cx - (boxW * 4 + gap * 3) / 2;
    cols.forEach((col, i) => {
      const bx = startX + i * (boxW + gap);
      ctx.fillStyle = '#F3EAE0';
      ctx.fillRect(bx, gridY, boxW, boxH);
      ctx.strokeStyle = '#E6D5C4';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, gridY, boxW, boxH);
      ctx.fillStyle = palette.accent;
      ctx.font = '700 58px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(col.val, bx + boxW / 2, gridY + 76);
      ctx.fillStyle = '#6E5D59';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(col.lbl, bx + boxW / 2, gridY + 116);
    });
  }

  // Highlighted Pearl & quote
  const pearl =
    items.find((i) => i.isFavoriteOfYear && i.status === 'completed') ||
    items.filter((i) => i.status === 'completed').sort((a, b) => b.rating - a.rating)[0];

  const pearlY = format === 'story' ? 1090 : 620;
  ctx.fillStyle = palette.gold;
  ctx.font = `600 ${format === 'story' ? 22 : 18}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('PERŁA ROKU', cx, pearlY);

  ctx.fillStyle = '#2B2120';
  ctx.font = `italic 600 ${format === 'story' ? 52 : 36}px "Cormorant Garamond", Georgia, serif`;
  wrapText(ctx, pearl ? pearl.title : 'Ogród pełen przyszłych historii', cx, pearlY + (format === 'story' ? 66 : 48), width - 260, 56, 2);

  if (pearl) {
    ctx.fillStyle = '#6E5D59';
    ctx.font = `500 ${format === 'story' ? 28 : 21}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(pearl.creator, cx, pearlY + (format === 'story' ? 128 : 96));
  }

  // Quote & tower comparison
  if (format === 'story' && pearl?.favoriteQuote) {
    ctx.fillStyle = '#5A4A46';
    ctx.font = 'italic 500 36px "Cormorant Garamond", Georgia, serif';
    wrapText(ctx, `„${pearl.favoriteQuote}”`, cx, 1365, width - 260, 48, 4);
  }

  const footY = format === 'story' ? 1660 : 845;
  ctx.fillStyle = '#6E5D59';
  ctx.font = `500 ${format === 'story' ? 24 : 20}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    `${stats.totalPages} przeczytanych stron • wieża ${towerCm.toFixed(1).replace('.', ',')} cm • ${stats.kluskaApprovedCount} Certyfikatów ${getNameGenitive(kluskaName)}`,
    cx,
    footY
  );

  // Decorative signature line
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 180, footY + 34);
  ctx.lineTo(cx + 180, footY + 34);
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = `600 ${format === 'story' ? 32 : 26}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(`Ex Libris — ${userName}`, cx, footY + (format === 'story' ? 84 : 74));

  // Safely attempt to return PNG; fallback ensured as no tainted external images were drawn
  try {
    return canvas.toDataURL('image/png');
  } catch {
    const safeCanvas = document.createElement('canvas');
    safeCanvas.width = 1080;
    safeCanvas.height = 1080;
    const sctx = safeCanvas.getContext('2d')!;
    sctx.fillStyle = palette.bg;
    sctx.fillRect(0, 0, 1080, 1080);
    sctx.fillStyle = palette.soft;
    sctx.textAlign = 'center';
    sctx.font = 'italic 64px Georgia, serif';
    sctx.fillText(`Księga Opowieści — ${yearLabel}`, 540, 500);
    sctx.font = '32px sans-serif';
    const visualSummary = [
      stats.completedMoviesCount > 0 ? formatMoviesCount(stats.completedMoviesCount) : null,
      stats.completedSeriesCount > 0 ? formatSeriesCount(stats.completedSeriesCount) : null,
      stats.completedGamesCount > 0 || (stats.completedMoviesCount === 0 && stats.completedSeriesCount === 0)
        ? formatGamesCount(stats.completedGamesCount)
        : null,
    ]
      .filter(Boolean)
      .join(' · ');
    sctx.fillText(`${formatBooksCount(stats.completedBooksCount)} · ${visualSummary}`, 540, 580);
    return safeCanvas.toDataURL('image/png');
  }
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
