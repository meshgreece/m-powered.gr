// Draws a share card for every guide, community page and blog post (plus
// the standalone pages) into build/img/og/ after the build. The URLs come from
// the same cardForFile() that markdown.parseFrontMatter uses in docusaurus.config.ts;
// checkOgImages() fails the build if the two ever disagree.

import {access, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {dirname, join, relative} from 'node:path';

import type {LoadContext, Plugin} from '@docusaurus/types';
import {DEFAULT_PARSE_FRONT_MATTER} from '@docusaurus/utils';

import {PAGE_CARDS, cardForFile, type CardSpec} from '../../lib/ogCards';
import {OG_CATEGORIES, contentTitleOf} from './content';

const CONTENT_DIRS = ['docs', 'community', 'blog'];

// A plain recursive walk: readdir's `recursive` option and Dirent.parentPath
// need Node 20.12+, while package.json allows any Node 20.
async function walkFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walkFiles(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

async function markdownFiles(dir: string): Promise<string[]> {
  return (await walkFiles(dir)).filter((file) => /\.mdx?$/.test(file)).sort();
}

export async function collectCards(siteDir: string): Promise<CardSpec[]> {
  const cards: CardSpec[] = [];
  for (const dir of CONTENT_DIRS) {
    for (const filePath of await markdownFiles(join(siteDir, dir))) {
      const fileContent = await readFile(filePath, 'utf8');
      const {frontMatter, content} = await DEFAULT_PARSE_FRONT_MATTER({
        filePath,
        fileContent,
      });
      if (frontMatter.image !== undefined) continue;
      const card = cardForFile({
        siteDir,
        filePath,
        frontMatter,
        contentTitle: contentTitleOf(content),
        categories: OG_CATEGORIES,
      });
      if (card) cards.push(card);
    }
  }
  cards.push(...PAGE_CARDS);
  return cards;
}

// Production HTML is minified and drops attribute quotes where it can.
const META_TAG =
  /<meta\b[^>]*(?:property=["']?og:image\b|name=["']?twitter:image\b)[^>]*>/g;
const CONTENT_ATTR = /\bcontent=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/;

/** Returns every /img/og/ share image referenced in outDir's HTML that has no file. */
export async function checkOgImages(outDir: string): Promise<string[]> {
  const missing = new Set<string>();
  for (const file of await walkFiles(outDir)) {
    if (!file.endsWith('.html')) continue;
    const html = await readFile(file, 'utf8');
    for (const tag of html.match(META_TAG) ?? []) {
      const match = CONTENT_ATTR.exec(tag);
      const url = match?.[1] ?? match?.[2] ?? match?.[3];
      if (!url) continue;
      // pathname percent-encodes non-ASCII; the file on disk has the raw name.
      const path = decodeURIComponent(
        new URL(url, 'https://m-powered.gr').pathname,
      );
      if (!path.startsWith('/img/og/')) continue;
      const exists = await access(join(outDir, path)).then(
        () => true,
        () => false,
      );
      if (!exists) missing.add(path);
    }
  }
  return [...missing].sort();
}

export default function ogCardsPlugin(context: LoadContext): Plugin {
  return {
    name: 'og-cards',
    async postBuild({outDir}) {
      const started = Date.now();
      const cards = await collectCards(context.siteDir);
      // Loaded here, not at the top, so `docusaurus start` never loads
      // satori, the native resvg binary or opentype.js.
      const {createRenderer} = await import('./render');
      const render = await createRenderer();
      for (const card of cards) {
        try {
          const target = join(outDir, card.url);
          await mkdir(dirname(target), {recursive: true});
          await writeFile(target, await render(card));
        } catch (cause) {
          throw new Error(`og-cards: ${card.source}: ${String(cause)}`, {
            cause,
          });
        }
      }
      const missing = await checkOgImages(outDir);
      if (missing.length > 0) {
        throw new Error(
          `og-cards: share images referenced in ${relative(context.siteDir, outDir)} but not drawn:\n${missing.join('\n')}`,
        );
      }
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`[og-cards] ${cards.length} cards in ${seconds} s`);
    },
  };
}
