// The guides show app settings for Android and iOS. A picture that is missing,
// not shown or wrongly sized fails here instead of on the reader's phone.

import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';

import {guideImages, webpSize} from './guideImages';

const FOLDER = 'app-settings';
const DIR = join(process.cwd(), 'src/assets', FOLDER);
const PAGES = ['best-practices.mdx', 'roles.mdx', 'mqtt.mdx'];
const NAMES = [
  'channel-position',
  'position-packet',
  'position-gps',
  'telemetry',
  'role',
  'favorite',
  'mqtt',
];
const EXPECTED = NAMES.flatMap((name) => [
  `${name}-android.webp`,
  `${name}-ios.webp`,
]).sort();

const readPage = (page: string): string => {
  const path = join(process.cwd(), 'docs', page);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const shown = PAGES.flatMap((page) => guideImages(readPage(page), FOLDER));

describe('app settings pictures', () => {
  it('has every picture for both phones', () => {
    expect(readdirSync(DIR).sort()).toEqual(EXPECTED);
  });

  it('shows every picture exactly once', () => {
    expect(shown.map((image) => image.file).sort()).toEqual(EXPECTED);
  });

  it.each(EXPECTED)('sizes %s for the page', (file) => {
    const path = join(DIR, file);
    expect(statSync(path).size).toBeLessThanOrEqual(60 * 1024);
    const [w, h] = webpSize(readFileSync(path));
    expect(w).toBe(600);
    const image = shown.find((candidate) => candidate.file === file);
    expect(image, 'not shown on any page').toBeDefined();
    // Shown at half size for sharp high-DPI screens.
    expect(Math.abs(image!.width * 2 - w)).toBeLessThanOrEqual(1);
    expect(Math.abs(image!.height * 2 - h)).toBeLessThanOrEqual(1);
    expect(image!.height).toBeLessThanOrEqual(640);
    expect(image!.tab).toBe(file.endsWith('-ios.webp') ? 'ios' : 'android');
  });

  it.each(PAGES)('describes every picture in %s', (page) => {
    const tags = readPage(page).match(/<img [^>]*>/g) ?? [];
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) {
      expect(tag).toMatch(/ alt="[^"]+"/);
    }
  });
});
