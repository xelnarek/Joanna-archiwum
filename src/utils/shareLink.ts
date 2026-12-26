import type { AppData } from '../types';

const HASH_PREFIX = '#sync=';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const clean = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  const stream = new Blob([data.slice()]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function decompressDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  const stream = new Blob([data.slice()]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

function stripBulkyMedia(data: AppData): AppData {
  const yearBooks: AppData['yearBooks'] = {};
  for (const [yr, record] of Object.entries(data.yearBooks)) {
    const { signatureDataUrl, husbandSignatureDataUrl, ...rest } = record;
    yearBooks[Number(yr)] = rest;
  }
  const { kluskaPhoto, ...settingsRest } = data.settings;
  return {
    ...data,
    settings: settingsRest,
    yearBooks,
    items: data.items.map(({ memories, coverUrl, ...rest }) => ({
      ...rest,
      // Keep lightweight remote URLs (https://...), strip inline base64 data URLs
      coverUrl: coverUrl && !coverUrl.startsWith('data:') ? coverUrl : undefined,
      memories: undefined,
    })),
    proposals: data.proposals.map(({ signatureDataUrl, coverUrl, ...rest }) => ({
      ...rest,
      coverUrl: coverUrl && !coverUrl.startsWith('data:') ? coverUrl : undefined,
    })),
  };
}

export async function encodeSyncPayload(
  data: AppData,
  options: { includeMedia?: boolean } = {}
): Promise<string> {
  const payload = options.includeMedia ? data : stripBulkyMedia(data);
  const jsonBytes = new TextEncoder().encode(JSON.stringify({ v: 1, d: payload }));
  const compressed = await compressDeflateRaw(jsonBytes);
  if (compressed && compressed.length < jsonBytes.length) {
    return `z.${bytesToBase64Url(compressed)}`;
  }
  return `r.${bytesToBase64Url(jsonBytes)}`;
}

export function extractSyncToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const idx = trimmed.indexOf(HASH_PREFIX);
  if (idx !== -1) {
    return trimmed.slice(idx + HASH_PREFIX.length).split(/[&#\s]/)[0] || null;
  }
  if (trimmed.startsWith('z.') || trimmed.startsWith('r.')) {
    return trimmed.split(/[&#\s]/)[0] || null;
  }
  return null;
}

export async function decodeSyncPayload(rawInput: string): Promise<AppData | null> {
  try {
    const token = extractSyncToken(rawInput);
    if (!token) return null;

    let bytes: Uint8Array;
    if (token.startsWith('z.')) {
      const raw = base64UrlToBytes(token.slice(2));
      const inflated = await decompressDeflateRaw(raw);
      if (!inflated) return null;
      bytes = inflated;
    } else if (token.startsWith('r.')) {
      bytes = base64UrlToBytes(token.slice(2));
    } else {
      return null;
    }

    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { v?: number; d?: AppData } | AppData;
    const candidate = 'd' in parsed && parsed.d ? parsed.d : (parsed as AppData);
    if (!candidate || !Array.isArray(candidate.items)) return null;
    return candidate;
  } catch {
    return null;
  }
}

export function buildShareUrl(token: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${HASH_PREFIX}${token}`;
}

export function mergeAppData(current: AppData, incoming: AppData): AppData {
  const itemsById = new Map(current.items.map((item) => [item.id, item]));
  for (const inc of incoming.items) {
    itemsById.set(inc.id, inc);
  }

  const proposalsById = new Map(current.proposals.map((p) => [p.id, p]));
  for (const inc of incoming.proposals ?? []) {
    proposalsById.set(inc.id, inc);
  }

  const years = Array.from(
    new Set([...current.availableYears, ...(incoming.availableYears ?? [])])
  ).sort((a, b) => a - b);

  return {
    version: Math.max(current.version, incoming.version ?? current.version),
    items: Array.from(itemsById.values()),
    proposals: Array.from(proposalsById.values()),
    availableYears: years,
    yearlyGoals: {
      ...current.yearlyGoals,
      ...(incoming.yearlyGoals ?? {}),
    },
    yearBooks: {
      ...current.yearBooks,
      ...(incoming.yearBooks ?? {}),
    },
    settings: {
      ...current.settings,
      ...(incoming.settings ?? {}),
      // Preserve local Kluska photo if incoming compact link stripped it
      kluskaPhoto: incoming.settings?.kluskaPhoto ?? current.settings.kluskaPhoto,
    },
  };
}
