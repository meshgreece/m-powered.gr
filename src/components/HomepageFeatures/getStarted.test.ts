// The homepage quick start and other pages link to the get-started steps by
// id. The ids are written by hand, so these tests fail if one is lost.

import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';

import {quickStartSteps} from './quickStartSteps';

const STEP_IDS = [
  'βάλε-την-κεραία',
  'φόρτωσε-το-firmware',
  'σύνδεσε-το-κινητό',
  'εφάρμοσε-τις-ρυθμίσεις',
  'έλεγξε-τις-ρυθμίσεις',
  'δώσε-όνομα-στον-κόμβο',
  'δοκίμασέ-το',
  'δες-το-στο-meshview',
];

const ASSETS = 'src/assets/get-started';
const KB = 1024;

const readPage = (): string =>
  readFileSync(join(process.cwd(), 'docs/get-started.mdx'), 'utf8');

describe('get-started page', () => {
  it('keeps every step id', () => {
    const mdx = readPage();
    for (const id of STEP_IDS) {
      expect(mdx).toContain(`{/* #${id} */}`);
    }
  });

  it('numbers the steps 1 to 8', () => {
    const numbers = [...readPage().matchAll(/^## (\d+)\./gm)].map((m) =>
      Number(m[1]),
    );
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('links homepage steps to page ids', () => {
    expect(quickStartSteps).toHaveLength(5);
    const prefix = '/docs/get-started#';
    const internal = quickStartSteps.filter((step) =>
      step.to.startsWith(prefix),
    );
    expect(internal.length).toBeGreaterThanOrEqual(4);
    for (const step of internal) {
      expect(STEP_IDS).toContain(step.to.slice(prefix.length));
    }
  });

  it('keeps images within budget', () => {
    const mdx = readPage();
    const files = readdirSync(join(process.cwd(), ASSETS));
    const size = (file: string) =>
      statSync(join(process.cwd(), ASSETS, file)).size;

    for (const file of files) {
      const cap = file.endsWith('.svg')
        ? 5 * KB - 1
        : file === '8-meshview.webp'
          ? 80 * KB
          : 60 * KB;
      expect(size(file), file).toBeLessThanOrEqual(cap);
      expect(mdx, `${file} is not imported`).toContain(
        `'@site/${ASSETS}/${file}'`,
      );
    }

    // One OS view loads the common images and that OS's screenshots.
    for (const other of ['-ios.webp', '-android.webp']) {
      const view = files.filter((file) => !file.endsWith(other));
      const total = view.reduce((sum, file) => sum + size(file), 0);
      expect(total, `view without ${other}`).toBeLessThanOrEqual(800 * KB);
    }

    const imports = [
      ...mdx.matchAll(/'@site\/src\/assets\/get-started\/([^']+)'/g),
    ];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, file] of imports) {
      expect(existsSync(join(process.cwd(), ASSETS, file)), file).toBe(true);
    }
  });

  it('sizes every image at half its pixel size', () => {
    const mdx = readPage();
    const fileOf = new Map(
      [
        ...mdx.matchAll(
          /^import (\w+) from '@site\/src\/assets\/get-started\/([^']+\.webp)';$/gm,
        ),
      ].map(([, name, file]) => [name, file]),
    );
    const tags = [
      ...mdx.matchAll(/<img [^>]*src=\{(\w+)\} width="(\d+)" height="(\d+)"/g),
    ];
    expect(tags.length).toBe(fileOf.size);
    for (const [, name, width, height] of tags) {
      const file = fileOf.get(name);
      expect(file, name).toBeDefined();
      const [w, h] = webpSize(readFileSync(join(process.cwd(), ASSETS, file!)));
      // The page shows each picture at half size for sharp high-DPI screens;
      // odd pixel heights round to the nearest whole attribute.
      expect(
        Math.abs(Number(width) * 2 - w),
        `${file} width`,
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(Number(height) * 2 - h),
        `${file} height`,
      ).toBeLessThanOrEqual(1);
    }
  });
});

// Pixel size of a WebP file, from its first chunk header (lossy, lossless or extended).
function webpSize(buf: Buffer): [number, number] {
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (chunk === 'VP8X') {
    return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  }
  throw new Error(`not a WebP file (chunk ${chunk})`);
}
