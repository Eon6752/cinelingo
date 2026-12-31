import { SubtitleLine } from '../types';

export interface LrcLibTrack {
  id: number;
  trackName: string;
  artistName: string;
  albumName?: string;
  duration?: number;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
}

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'could', 'every', 'first', 'found', 'great',
  'house', 'never', 'other', 'place', 'right', 'shall', 'should', 'since',
  'small', 'still', 'their', 'there', 'these', 'thing', 'think', 'those',
  'three', 'under', 'water', 'where', 'which', 'while', 'world', 'would',
  'write', 'gonna', 'wanna', 'cause', 'thats', 'youre', 'there', 'being',
]);

function pickBlankWord(line: string): string | undefined {
  const tokens = line
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z]/g, ''))
    .filter((t) => t.length >= 5 && !STOP_WORDS.has(t.toLowerCase()));
  if (tokens.length === 0) return undefined;
  // Pick a middle/end meaningful word
  return tokens[Math.floor(tokens.length / 2)].toLowerCase();
}

export function parseLrcToSubtitles(
  syncedLyrics?: string | null,
  plainLyrics?: string | null
): SubtitleLine[] {
  const lines: SubtitleLine[] = [];

  if (syncedLyrics && syncedLyrics.trim().length > 0) {
    const rawLines = syncedLyrics.split('\n');
    const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

    for (let i = 0; i < rawLines.length; i++) {
      const match = rawLines[i].match(regex);
      if (!match) continue;
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const text = match[4].trim();
      if (!text) continue;

      const startSec = mins * 60 + secs;
      const blank = pickBlankWord(text);

      lines.push({
        id: `lrc-${i}-${startSec}`,
        startSec,
        endSec: startSec + 5,
        en: text,
        ru: 'Нажмите на любое слово, чтобы озвучить и добавить в словарь',
        blankWord: blank,
        blankHint: blank ? `${blank.length} букв, начинается на «${blank[0]}...»` : undefined,
        words: [],
      });
    }

    // Refine endSec based on next line's startSec
    for (let i = 0; i < lines.length - 1; i++) {
      lines[i].endSec = Math.max(lines[i].startSec + 2, lines[i + 1].startSec);
    }

    if (lines.length > 0) return lines.slice(0, 45);
  }

  if (plainLyrics && plainLyrics.trim().length > 0) {
    const rawLines = plainLyrics
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    return rawLines.slice(0, 40).map((text, idx) => {
      const blank = pickBlankWord(text);
      return {
        id: `plain-${idx}`,
        startSec: idx * 5,
        endSec: (idx + 1) * 5,
        en: text,
        ru: 'Нажмите на любое слово, чтобы озвучить и добавить в словарь',
        blankWord: blank,
        blankHint: blank ? `${blank.length} букв, начинается на «${blank[0]}...»` : undefined,
        words: [],
      };
    });
  }

  return [];
}

export async function searchLrcLib(query: string): Promise<LrcLibTrack[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`LRCLIB error: ${res.status}`);
  }
  const data = (await res.json()) as LrcLibTrack[];
  return (data || [])
    .filter((t) => Boolean(t.syncedLyrics || t.plainLyrics))
    .slice(0, 8);
}
