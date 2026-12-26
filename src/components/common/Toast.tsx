import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: ToastMessage | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.tone === 'error';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 z-[70] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg lg:bottom-6 lg:right-6"
      style={{
        backgroundColor: isError ? '#4E1820' : 'var(--bg-surface)',
        color: isError ? '#FFF5F6' : 'var(--text-main)',
        borderColor: isError ? '#9E2A3B' : 'var(--border-strong)',
      }}
    >
      {toast.tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--sage)' }} />
      ) : (
        <Info className="h-4 w-4 shrink-0" style={{ color: isError ? '#FFB4BF' : 'var(--gold)' }} />
      )}
      <span className="leading-snug">{toast.text}</span>
      <button
        type="button"
        aria-label="Zamknij komunikat"
        onClick={onClose}
        className="ml-1 shrink-0 opacity-70 transition-opacity hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
