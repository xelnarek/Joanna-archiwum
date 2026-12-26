import { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: any) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function DictationButton({
  onTranscript,
  label = 'Dyktuj po polsku',
}: {
  onTranscript: (text: string) => void;
  label?: string;
}) {
  const [listening, setListening] = useState(false);
  const Ctor = getSpeechCtor();

  if (!Ctor) return null;

  const handleToggle = () => {
    if (listening) return;
    try {
      const rec = new Ctor();
      rec.lang = 'pl-PL';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript;
        if (transcript) onTranscript(String(transcript));
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors hover:opacity-85 whitespace-nowrap shrink-0"
      style={{
        borderColor: listening ? 'var(--accent)' : 'var(--border-line)',
        color: listening ? 'var(--accent)' : 'var(--text-muted)',
        backgroundColor: listening ? 'var(--accent-soft)' : 'transparent',
      }}
    >
      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
      <span>{listening ? 'Słucham…' : 'Dyktuj'}</span>
    </button>
  );
}
