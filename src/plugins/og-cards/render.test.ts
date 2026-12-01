import {describe, expect, it} from 'vitest';

import {STATUS_CARD, makeCard} from '../../lib/ogCards';
import {createRenderer} from './render';

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('createRenderer', () => {
  it('draws a 1200×630 PNG', async () => {
    const render = await createRenderer();
    const png = await render(STATUS_CARD);
    expect(png.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  it('draws a card whose title is far too long', async () => {
    const render = await createRenderer();
    const spec = makeCard(
      'docs',
      'long',
      'Οδηγοί',
      Array(40).fill('ηλιακό πάνελ').join(' '),
      'docs/long.md',
    );
    await expect(render(spec)).resolves.toBeInstanceOf(Buffer);
  });

  it('refuses characters the font cannot draw', async () => {
    const render = await createRenderer();
    const spec = makeCard(
      'blog',
      'x',
      'Ενημερώσεις',
      'Νέος κόμβος 🚀 στην Κρήτη',
      'blog/x.md',
    );
    await expect(render(spec)).rejects.toThrow('🚀');
  });
});
