import type { Page } from '@playwright/test';
import {
  expect,
  openMira,
  runUntil,
  snapshot,
  startMode,
  test,
  unitsOfCurrentRound,
} from './mira-y-dime.fixtures';
import { TIMING } from '../../src/games/mira-y-dime/config';
import { foldLetter } from '../../src/games/mira-y-dime/typing';

test('al empezar, el foco pasa a la pantalla del juego', async ({ page }) => {
  await openMira(page);
  const mode = page.locator('#mira-screen-home [data-mode="letters"]');
  await mode.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mira-screen-game')).toBeFocused();
});

test('el foco no se pierde al tocar una pieza con el teclado', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'letters');
  const first = page.locator('#mira-screen-game .piece').first();
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mira-screen-game .piece:focus')).toHaveCount(1);
});

test('una ronda completa solo con teclado, hasta “Lo dijo”', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'syllables');
  const units = await unitsOfCurrentRound(page);
  for (const unit of units) {
    await page.getByRole('button', { name: unit, exact: true }).focus();
    await page.keyboard.press('Enter');
    await page.clock.runFor(TIMING.tapLock + 10);
  }
  await runUntil(page, (state) => state.phase === 'saying');
  await page.getByRole('button', { name: 'Lo dijo', exact: true }).focus();
  await page.keyboard.press('Enter');
  await runUntil(page, (state) => state.round === 2);
});

test('el inicio avisa a los adultos de que se puede usar el teclado', async ({ page }) => {
  await openMira(page);
  await expect(page.locator('#mira-screen-home .keyboard-note')).toContainText('teclado');
});

/** Playwright has no layout key for `ñ`, so that one is sent as a raw keydown. */
async function pressLetter(page: Page, char: string): Promise<void> {
  const letter = foldLetter(char);
  if (/^[a-z]$/.test(letter)) await page.keyboard.press(letter);
  else await page.dispatchEvent('body', 'keydown', { key: letter });
}

async function typeUnits(page: Page, separator: string | null): Promise<void> {
  const units = await unitsOfCurrentRound(page);
  for (const [index, unit] of units.entries()) {
    for (const char of unit) await pressLetter(page, char);
    if (separator !== null && index < units.length - 1) await page.keyboard.press(separator);
  }
}

for (const mode of ['letters', 'syllables'] as const) {
  test(`tecleando se arma la respuesta en ${mode} y Enter marca “Lo dijo”`, async ({ page }) => {
    await openMira(page);
    await startMode(page, mode);
    await typeUnits(page, null);
    await runUntil(page, (state) => state.phase === 'saying');
    await page.keyboard.press('Enter');
    await runUntil(page, (state) => state.round === 2 && state.said === 1);
  });
}

test('la flecha derecha hace “Seguir” sin contar “Lo dijo”', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'letters');
  await typeUnits(page, null);
  await runUntil(page, (state) => state.phase === 'saying');
  await expect(page.locator('#mira-screen-game .said-button .keycap')).toHaveCount(2);
  await page.keyboard.press('ArrowRight');
  await runUntil(page, (state) => state.round === 2);
  expect((await snapshot(page)).said).toBe(0);
});

test('en frases, cada palabra se cierra con espacio', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'shortPhrase');
  const [first] = await unitsOfCurrentRound(page);
  for (const char of first!) await pressLetter(page, char);
  expect((await snapshot(page)).placed).toBe(0);
  await expect(page.locator('#mira-screen-game .slot-space.is-active')).toBeVisible();
  await page.keyboard.press('Space');
  expect((await snapshot(page)).placed).toBe(1);

  await page.reload();
  await startMode(page, 'shortPhrase');
  await typeUnits(page, 'Space');
  await runUntil(page, (state) => state.phase === 'saying');
});

test('una tecla equivocada no coloca nada y mayúsculas valen', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'letters');
  const [first] = await unitsOfCurrentRound(page);
  const expected = foldLetter(first!);
  await page.keyboard.press(expected === 'x' ? 'z' : 'x');
  expect((await snapshot(page)).placed).toBe(0);
  await page.dispatchEvent('body', 'keydown', { key: expected.toUpperCase(), shiftKey: true });
  expect((await snapshot(page)).placed).toBe(1);
});

test('con los ajustes abiertos las teclas no juegan', async ({ page }) => {
  await openMira(page);
  await startMode(page, 'letters');
  const [first] = await unitsOfCurrentRound(page);
  await page.locator('#mira-screen-game .mira-gear').click();
  await pressLetter(page, first!);
  await expect(page.locator('#mira-screen-game .slot.is-filled')).toHaveCount(0);
});
