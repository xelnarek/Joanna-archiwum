import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';

const INK_COLORS = [
  { id: 'burgundy', label: 'Bordo', hex: '#7A1E2C' },
  { id: 'sepia', label: 'Sepia', hex: '#4E382D' },
  { id: 'gold', label: 'Złoto', hex: '#B5893D' },
  { id: 'sage', label: 'Szałwia', hex: '#3F5A45' },
];

export function SignaturePad({
  value,
  onChange,
  label = 'Odręczny podpis',
  compact = false,
}: {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ink, setInk] = useState(INK_COLORS[0].hex);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const width = compact ? 280 : 320;
  const height = compact ? 96 : 120;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
      };
      img.src = value;
    }
  }, [value, width, height]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setHistory((prev) => [...prev.slice(-12), canvas.toDataURL('image/png')]);
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCoords(e);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChange(canvas.toDataURL('image/png'));
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || history.length === 0) return;
    const prevUrl = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      onChange(canvas.toDataURL('image/png'));
    };
    img.src = prevUrl;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((h) => [...h.slice(-12), canvas.toDataURL('image/png')]);
    ctx.clearRect(0, 0, width, height);
    onChange(undefined);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {INK_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-label={`Atrament ${c.label}`}
              onClick={() => setInk(c.hex)}
              className="h-5 w-5 rounded-full border transition-transform hover:scale-110"
              style={{
                backgroundColor: c.hex,
                borderColor: ink === c.hex ? 'var(--text-main)' : 'transparent',
                boxShadow: ink === c.hex ? '0 0 0 2px var(--bg-surface)' : undefined,
              }}
            />
          ))}
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="Cofnij ostatnią kreskę"
            className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors hover:opacity-80 disabled:opacity-35"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border-line)' }}
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Cofnij</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Wyczyść podpis"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors hover:opacity-80"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border-line)' }}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Wyczyść</span>
          </button>
        </div>
      </div>

      <div
        className="relative overflow-hidden rounded-xl border border-dashed"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-paper)',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="block h-auto w-full cursor-crosshair"
          data-testid="signature-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <div
          className="pointer-events-none absolute inset-x-5 bottom-3 border-b"
          style={{ borderColor: 'var(--border-line)' }}
        />
        {!value && (
          <p
            className="pointer-events-none absolute inset-0 flex items-center justify-center font-handwriting text-lg opacity-45"
            style={{ color: 'var(--text-muted)' }}
          >
            Podpisz się tutaj myszką lub palcem…
          </p>
        )}
      </div>
    </div>
  );
}
