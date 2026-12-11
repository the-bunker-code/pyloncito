import { describe, expect, it } from 'vitest';
import { expectedKey, foldLetter, readKey, sameKey } from '../../src/games/mira-y-dime/typing';

describe('foldLetter', () => {
  it('ignores case and accents but keeps ñ', () => {
    expect(foldLetter('A')).toBe('a');
    expect(foldLetter('Á')).toBe('a');
    expect(foldLetter('ü')).toBe('u');
    expect(foldLetter('Ñ')).toBe('ñ');
  });
});

describe('readKey', () => {
  it('reads letters, space, Enter, right arrow and Tab', () => {
    expect(readKey({ key: 'M' })).toEqual({ kind: 'letter', letter: 'm' });
    expect(readKey({ key: 'é' })).toEqual({ kind: 'letter', letter: 'e' });
    expect(readKey({ key: 'ñ' })).toEqual({ kind: 'letter', letter: 'ñ' });
    expect(readKey({ key: ' ' })).toEqual({ kind: 'space' });
    expect(readKey({ key: 'Enter' })).toEqual({ kind: 'enter' });
    expect(readKey({ key: 'Tab' })).toEqual({ kind: 'tab' });
    expect(readKey({ key: 'ArrowRight' })).toEqual({ kind: 'next' });
    expect(readKey({ key: 'ArrowRight', altKey: true })).toBeNull();
  });

  it('ignores held keys, shortcuts and other keys', () => {
    expect(readKey({ key: 'a', repeat: true })).toBeNull();
    expect(readKey({ key: 'r', ctrlKey: true })).toBeNull();
    expect(readKey({ key: 'd', altKey: true })).toBeNull();
    expect(readKey({ key: 'c', metaKey: true })).toBeNull();
    for (const key of ['1', '.', 'ArrowLeft', 'Escape', 'Dead', 'Shift', 'F5']) {
      expect(readKey({ key })).toBeNull();
    }
  });

  it('accepts AltGr combinations that produce a letter', () => {
    expect(readKey({ key: 'ñ', ctrlKey: true, altKey: true })).toEqual({
      kind: 'letter',
      letter: 'ñ',
    });
  });
});

describe('expectedKey', () => {
  it('walks a word letter by letter in letters mode', () => {
    const units = ['s', 'o', 'l'];
    expect(expectedKey(units, 'letters', 0, 0)).toEqual({ kind: 'letter', letter: 's' });
    expect(expectedKey(units, 'letters', 2, 0)).toEqual({ kind: 'letter', letter: 'l' });
    expect(expectedKey(units, 'letters', 3, 0)).toBeNull();
  });

  it('accepts the plain vowel for an accented one', () => {
    expect(expectedKey(['á', 'r'], 'letters', 0, 0)).toEqual({ kind: 'letter', letter: 'a' });
  });

  it('never asks for a space between syllables', () => {
    const units = ['pe', 'lo', 'ta'];
    expect(expectedKey(units, 'syllables', 0, 1)).toEqual({ kind: 'letter', letter: 'e' });
    expect(expectedKey(units, 'syllables', 0, 2)).toBeNull();
  });

  it('asks for a space after each word except the last', () => {
    const units = ['el', 'gato'];
    expect(expectedKey(units, 'shortPhrase', 0, 2)).toEqual({ kind: 'space' });
    expect(expectedKey(units, 'shortPhrase', 1, 3)).toEqual({ kind: 'letter', letter: 'o' });
    expect(expectedKey(units, 'shortPhrase', 1, 4)).toBeNull();
  });
});

describe('sameKey', () => {
  it('compares kind and letter', () => {
    expect(sameKey({ kind: 'space' }, { kind: 'space' })).toBe(true);
    expect(sameKey({ kind: 'letter', letter: 'a' }, { kind: 'letter', letter: 'a' })).toBe(true);
    expect(sameKey({ kind: 'letter', letter: 'n' }, { kind: 'letter', letter: 'ñ' })).toBe(false);
    expect(sameKey({ kind: 'space' }, { kind: 'letter', letter: 'a' })).toBe(false);
  });
});
