import {describe, expect, it} from 'vitest';

import {fitTitle, type MeasureText} from './ogTitleFit';

// Every character is 0.6 em wide.
const measure: MeasureText = (text, size) =>
  Array.from(text).length * size * 0.6;

const fitsBox = (lines: string[], size: number) =>
  lines.every((line) => measure(line, size) <= 700);

describe('fitTitle', () => {
  it('keeps a short title at 72 px and wraps it on spaces', () => {
    // 22 × 43.2 = 950 px in total; «Τι είναι το» is 475 px.
    expect(fitTitle('Τι είναι το Meshtastic', measure)).toEqual({
      fontSize: 72,
      lines: ['Τι είναι το', 'Meshtastic'],
    });
  });

  it('sets a 53-character title at 52 px in at most 3 lines', () => {
    const fitted = fitTitle(
      'Preset ανά περιοχή και νέα παραδείγματα στους οδηγούς',
      measure,
    );
    expect(fitted.fontSize).toBe(52);
    expect(fitted.lines.length).toBeLessThanOrEqual(3);
    expect(fitsBox(fitted.lines, 52)).toBe(true);
  });

  it('drops to 46 px and ends with an ellipsis when nothing fits', () => {
    const fitted = fitTitle(Array(40).fill('λέξη').join(' '), measure);
    expect(fitted.fontSize).toBe(46);
    expect(fitted.lines).toHaveLength(3);
    expect(fitted.lines[2].endsWith('…')).toBe(true);
    expect(fitsBox(fitted.lines, 46)).toBe(true);
  });

  it('cuts a single word wider than the box', () => {
    const fitted = fitTitle('α'.repeat(60), measure);
    expect(fitted.fontSize).toBe(46);
    expect(fitted.lines).toHaveLength(1);
    expect(fitted.lines[0].endsWith('…')).toBe(true);
    expect(fitsBox(fitted.lines, 46)).toBe(true);
  });

  it('cuts a long word that follows short ones', () => {
    const fitted = fitTitle(`Κόμβος ${'α'.repeat(60)} τέλος`, measure);
    expect(fitted.lines.every((line) => line.length > 0)).toBe(true);
    expect(fitted.lines.length).toBeLessThanOrEqual(3);
    expect(fitsBox(fitted.lines, fitted.fontSize)).toBe(true);
  });

  it('keeps a number and its unit on one line', () => {
    // 12 + 1 + 3 = 16 characters (691 px) fit at 72 px; adding « MHz» does not.
    expect(fitTitle('αααααααααααα 868 MHz', measure)).toEqual({
      fontSize: 72,
      lines: ['αααααααααααα', '868 MHz'],
    });
  });

  it('keeps decimal numbers with their unit', () => {
    expect(
      fitTitle('Απώλειες 1,5 dB στο καλώδιο', measure).lines.join(' '),
    ).toContain('1,5 dB');
  });

  it('keeps a unit followed by quotes or Greek punctuation with its number', () => {
    for (const title of [
      'Κεραίες για «868 MHz»',
      'Ποια κεραία για 868 MHz\u037e',
      'Κέρδος 8 dBi!',
      'Απώλειες 1,6 dB — μετρήσεις',
    ]) {
      const joined = fitTitle(title, measure).lines.join(' ');
      expect(joined, title).toMatch(/\d\u00a0(MHz|dBi|dB)/u);
    }
  });

  it('does not bind a number to a word that merely starts like a unit', () => {
    expect(fitTitle('Έκδοση 2 mesh', measure).lines.join(' ')).toContain(
      '2 mesh',
    );
  });

  it('ends at a word boundary when the last line is one long word', () => {
    // At 46 px each character is 27,6 px, so a line holds 25 characters.
    const title = `${'β'.repeat(10)} ${'β'.repeat(10)} ${'γ'.repeat(10)} ${'γ'.repeat(10)} ${'δ'.repeat(25)} ε`;
    expect(fitTitle(title, measure)).toEqual({
      fontSize: 46,
      lines: [
        `${'β'.repeat(10)} ${'β'.repeat(10)}`,
        `${'γ'.repeat(10)} ${'γ'.repeat(10)}…`,
      ],
    });
  });

  it('never alters accented Greek', () => {
    const title = Array(12).fill('ηλιακό πάνελ διακλάδωσης').join(' ');
    const joined = fitTitle(title, measure).lines.join(' ').replace(/…$/, '');
    expect(title.startsWith(joined)).toBe(true);
  });
});
