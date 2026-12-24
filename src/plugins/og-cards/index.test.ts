import {mkdtemp, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

import {describe, expect, it} from 'vitest';

import {checkOgImages, collectCards} from './index';

const siteDir = resolve(__dirname, '../../..');

describe('collectCards', () => {
  it('finds every guide, community page and blog post plus /status', async () => {
    const cards = await collectCards(siteDir);
    expect(cards).toHaveLength(17 + 5 + 9 + 2);
    expect(new Set(cards.map((card) => card.url)).size).toBe(cards.length);
    expect(cards.map((card) => card.source)).toContain(
      'community/nodes/junction-box-node.mdx',
    );
    expect(cards.map((card) => card.source)).toContain(
      'community/nodes/pole-mount-node.mdx',
    );
    expect(cards.map((card) => card.source)).toContain('src/pages/status.tsx');
    expect(cards.map((card) => card.source)).toContain(
      'src/pages/host-a-node.tsx',
    );
  });
});

describe('checkOgImages', () => {
  it('reports og:image URLs with no file and ignores other images', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'og-cards-'));
    await mkdir(join(outDir, 'docs'));
    await writeFile(
      join(outDir, 'docs', 'x.html'),
      '<meta property="og:image" content="https://m-powered.gr/img/og/docs/x-0000abcd.png">' +
        '<meta name="twitter:image" content="https://m-powered.gr/img/og/docs/x-0000abcd.png">' +
        '<meta property="og:image" content="https://m-powered.gr/img/m-powered-social-card-2026.png">',
    );
    expect(await checkOgImages(outDir)).toEqual([
      '/img/og/docs/x-0000abcd.png',
    ]);

    await mkdir(join(outDir, 'img', 'og', 'docs'), {recursive: true});
    await writeFile(join(outDir, 'img', 'og', 'docs', 'x-0000abcd.png'), '');
    expect(await checkOgImages(outDir)).toEqual([]);
  });

  it('reads the unquoted attributes of minified production HTML', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'og-cards-'));
    await writeFile(
      join(outDir, 'faq.html'),
      '<meta data-rh=true property=og:image content=https://m-powered.gr/img/og/docs/faq-24f11819.png />' +
        '<meta data-rh=true name=twitter:image content=https://m-powered.gr/img/og/docs/faq-24f11819.png />',
    );
    expect(await checkOgImages(outDir)).toEqual([
      '/img/og/docs/faq-24f11819.png',
    ]);
  });

  it('finds a card whose file name is Greek', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'og-cards-'));
    await writeFile(
      join(outDir, 'k.html'),
      '<meta property=og:image content=https://m-powered.gr/img/og/docs/κόμβος-0000abcd.png />',
    );
    await mkdir(join(outDir, 'img', 'og', 'docs'), {recursive: true});
    await writeFile(
      join(outDir, 'img', 'og', 'docs', 'κόμβος-0000abcd.png'),
      '',
    );
    expect(await checkOgImages(outDir)).toEqual([]);
  });
});
