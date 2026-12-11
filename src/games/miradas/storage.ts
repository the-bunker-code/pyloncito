import { createStorage, isPlainRecord, type GameStorage } from '../../lib/storage';
import {
  ADULTS,
  ADULT_COUNTS,
  DEFAULT_LOOK_WINDOW,
  LEVEL_IDS,
  LOOK_WINDOW_OPTIONS,
  MAX_SAVED_SESSIONS,
  type AdultCount,
  type LevelId,
  type LookWindow,
} from './config';

export interface MiradasSettings {
  level: LevelId;
  adults: AdultCount;
  names: string[];
  voice: boolean;
  sound: boolean;
  lookWindow: LookWindow;
}

export interface SavedSession {
  date: string;
  level: LevelId;
  stars: number;
  avgLook: number | null;
}

export const SETTINGS_KEY = 'settings:v1';
export const SESSIONS_KEY = 'sessions:v1';

export const DEFAULT_SETTINGS: MiradasSettings = Object.freeze({
  level: 1,
  adults: 1,
  names: ['Papá', 'Mamá', 'Niñera'],
  voice: true,
  sound: true,
  lookWindow: DEFAULT_LOOK_WINDOW,
});

const gameStorage = createStorage('miradas');

const NAME_SEGMENTER =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('es', { granularity: 'grapheme' })
    : null;

const FORBIDDEN_NAME_CHARACTERS = /(?!\u200D)[\p{Cc}\p{Cf}]/gu;

function truncateGraphemes(value: string, limit: number): string {
  const graphemes = NAME_SEGMENTER
    ? Array.from(NAME_SEGMENTER.segment(value), (part) => part.segment)
    : Array.from(value);
  return graphemes.slice(0, limit).join('');
}

export function cleanName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;

  const text = value.normalize('NFC').replace(FORBIDDEN_NAME_CHARACTERS, '').trim();
  const limited = truncateGraphemes(text, ADULTS.nameMaxLength).trim();

  return limited || fallback;
}

export function normalizeSettings(raw: unknown): MiradasSettings {
  const input = isPlainRecord(raw) ? raw : {};
  const names = Array.isArray(input.names) ? input.names : [];

  return {
    level: LEVEL_IDS.includes(input.level as LevelId)
      ? (input.level as LevelId)
      : DEFAULT_SETTINGS.level,
    adults: ADULT_COUNTS.includes(input.adults as AdultCount)
      ? (input.adults as AdultCount)
      : DEFAULT_SETTINGS.adults,
    names: DEFAULT_SETTINGS.names.map((fallback, index) => cleanName(names[index], fallback)),
    voice: typeof input.voice === 'boolean' ? input.voice : DEFAULT_SETTINGS.voice,
    sound: typeof input.sound === 'boolean' ? input.sound : DEFAULT_SETTINGS.sound,
    lookWindow: LOOK_WINDOW_OPTIONS.includes(input.lookWindow as LookWindow)
      ? (input.lookWindow as LookWindow)
      : DEFAULT_SETTINGS.lookWindow,
  };
}

const SESSION_DATE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?Z$/;

function isValidSessionDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = SESSION_DATE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  const seconds = Number(match[6]);
  const date = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hours &&
    date.getUTCMinutes() === minutes &&
    date.getUTCSeconds() === seconds
  );
}

export function normalizeSessions(raw: unknown): SavedSession[] {
  if (!Array.isArray(raw)) return [];

  const items = raw.slice(-MAX_SAVED_SESSIONS * 2);
  const sessions: SavedSession[] = [];
  for (const item of items) {
    if (!isPlainRecord(item)) continue;
    const { date, level, stars, avgLook } = item;
    if (!isValidSessionDate(date)) continue;
    if (!LEVEL_IDS.includes(level as LevelId)) continue;
    if (!Number.isInteger(stars) || (stars as number) < 0 || (stars as number) > 999) continue;

    const look =
      typeof avgLook === 'number' && Number.isFinite(avgLook) && avgLook >= 0 && avgLook <= 60
        ? avgLook
        : null;

    sessions.push({
      date,
      level: level as LevelId,
      stars: stars as number,
      avgLook: look,
    });
  }

  return sessions.slice(-MAX_SAVED_SESSIONS);
}

function isSessionList(value: unknown): value is SavedSession[] {
  return Array.isArray(value);
}

export function loadSettings(storage: GameStorage = gameStorage): MiradasSettings {
  const saved = storage.read<Record<string, unknown>>(SETTINGS_KEY, isPlainRecord);
  return normalizeSettings(saved ?? null);
}

export function saveSettings(
  settings: MiradasSettings,
  storage: GameStorage = gameStorage,
): boolean {
  return storage.write(SETTINGS_KEY, normalizeSettings(settings));
}

export function loadSessions(storage: GameStorage = gameStorage): SavedSession[] {
  const saved = storage.read<SavedSession[]>(SESSIONS_KEY, isSessionList);
  return normalizeSessions(saved ?? []);
}

export function appendSession(
  session: SavedSession,
  storage: GameStorage = gameStorage,
): SavedSession[] {
  const sessions = normalizeSessions([...loadSessions(storage), session]);
  storage.write(SESSIONS_KEY, sessions);
  return sessions;
}

export function clearSessions(storage: GameStorage = gameStorage): void {
  storage.remove(SESSIONS_KEY);
}
