import type { ModeId } from './config';

export type TypedKey = { kind: 'letter'; letter: string } | { kind: 'space' };
export type KeyInput = TypedKey | { kind: 'enter' } | { kind: 'next' } | { kind: 'tab' };

export interface KeyLike {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
}

const UNACCENTED: Record<string, string> = {
  á: 'a',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ü: 'u',
};

/** Lowercases and drops accents, so `a` types `á`. `ñ` stays its own letter. */
export function foldLetter(char: string): string {
  const lower = char.toLowerCase();
  return UNACCENTED[lower] ?? lower;
}

/**
 * Maps a keydown to a game input, or null when the key is not ours:
 * held keys, shortcuts (Ctrl/Cmd/Alt + letter) and anything that is not a
 * Spanish letter, space, Enter, right arrow or Tab. AltGr (Ctrl+Alt) is allowed because
 * some layouts need it for `ñ`.
 */
export function readKey(event: KeyLike): KeyInput | null {
  if (event.repeat || event.metaKey) return null;
  if (Boolean(event.ctrlKey) !== Boolean(event.altKey)) return null;
  if (event.key === 'Tab') return { kind: 'tab' };
  if (event.key === 'Enter') return { kind: 'enter' };
  if (event.key === 'ArrowRight') return { kind: 'next' };
  if (event.key === ' ') return { kind: 'space' };
  if (!/^[a-záéíóúüñ]$/i.test(event.key)) return null;
  return { kind: 'letter', letter: foldLetter(event.key) };
}

/** Phrases are typed with a space between words; letters and syllables are not. */
export function usesSpace(mode: ModeId): boolean {
  return mode === 'shortPhrase' || mode === 'longPhrase';
}

/**
 * The key that continues the answer: the next letter of the current unit, or
 * a space once a word is fully typed and another word follows.
 */
export function expectedKey(
  units: readonly string[],
  mode: ModeId,
  placed: number,
  typed: number,
): TypedKey | null {
  const unit = units[placed];
  if (unit === undefined) return null;
  const char = [...unit][typed];
  if (char !== undefined) return { kind: 'letter', letter: foldLetter(char) };
  return usesSpace(mode) && placed < units.length - 1 ? { kind: 'space' } : null;
}

export function sameKey(a: TypedKey, b: TypedKey): boolean {
  if (a.kind === 'letter' && b.kind === 'letter') return a.letter === b.letter;
  return a.kind === b.kind;
}
