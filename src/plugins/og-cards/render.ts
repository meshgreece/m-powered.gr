// Draws one share card: a baked background (gradient, dots, faded map) plus the
// brand line, section line, fitted title and URL pill. Layout follows
// planning/og-images/mockups/card.html (page mode).

import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

import {Resvg} from '@resvg/resvg-js';
import {parse} from 'opentype.js';
import satori from 'satori';

import type {CardSpec} from '../../lib/ogCards';
import {fitTitle, type MeasureText} from '../../lib/ogTitleFit';

const WIDTH = 1200;
const HEIGHT = 630;
const ACCENT = '#58a6ff';
const FONT_NAME = 'DejaVu Sans';

type Node = {
  type: string;
  props: {style?: Record<string, unknown>; children?: unknown};
};

const el = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
): Node => ({type, props: {style, children}});

function asset(name: string): string {
  return fileURLToPath(new URL(`./assets/${name}`, import.meta.url));
}

function cardTree(
  spec: CardSpec,
  background: string,
  measure: MeasureText,
): Node {
  const {fontSize, lines} = fitTitle(spec.title, measure);
  const parts = spec.sectionLine.split(' · ');
  const eyebrow = parts.flatMap((part, i) =>
    i === 0
      ? [el('span', {}, part)]
      : [
          el('span', {color: '#5b6b85', padding: '0 10px'}, '·'),
          el('span', {}, part),
        ],
  );

  return el(
    'div',
    {
      display: 'flex',
      position: 'relative',
      width: WIDTH,
      height: HEIGHT,
      backgroundImage: `url(${background})`,
      backgroundSize: `${WIDTH}px ${HEIGHT}px`,
      fontFamily: FONT_NAME,
      color: '#ffffff',
    },
    el(
      'div',
      {
        display: 'flex',
        flexDirection: 'column',
        position: 'absolute',
        left: 78,
        top: 64,
        width: 700,
        height: HEIGHT - 128,
      },
      [
        el(
          'div',
          {
            display: 'flex',
            alignItems: 'center',
            fontSize: 24,
            color: '#dfe8f5',
          },
          [
            el('div', {
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: ACCENT,
              boxShadow: '0 0 0 5px rgba(88,166,255,0.25)',
              marginRight: 14,
            }),
            el('span', {}, 'Meshtastic'),
            el('span', {color: ACCENT, margin: '0 0.3em'}, 'Greece'),
            el('span', {}, 'Community'),
          ],
        ),
        el(
          'div',
          {display: 'flex', marginTop: 64, fontSize: 26, color: ACCENT},
          eyebrow,
        ),
        el(
          'div',
          {
            display: 'flex',
            flexDirection: 'column',
            marginTop: 18,
            fontSize,
            lineHeight: 1.14,
          },
          lines.map((line) =>
            el('div', {display: 'flex', whiteSpace: 'nowrap'}, line),
          ),
        ),
        el(
          'div',
          {
            display: 'flex',
            position: 'absolute',
            left: 0,
            bottom: 0,
            border: '2px solid rgba(88,166,255,0.75)',
            borderRadius: 30,
            padding: '12px 26px',
            fontSize: 24,
            color: '#a9cdf6',
            backgroundColor: 'rgba(20,32,52,0.6)',
          },
          'm-powered.gr',
        ),
      ],
    ),
  );
}

export async function createRenderer(): Promise<
  (spec: CardSpec) => Promise<Buffer>
> {
  const [fontData, backgroundData] = await Promise.all([
    readFile(asset('DejaVuSans-Bold.ttf')),
    readFile(asset('background.png')),
  ]);
  const font = parse(
    fontData.buffer.slice(
      fontData.byteOffset,
      fontData.byteOffset + fontData.byteLength,
    ),
  );
  const measure: MeasureText = (text, size) => font.getAdvanceWidth(text, size);
  const background = `data:image/png;base64,${backgroundData.toString('base64')}`;
  const fonts = [
    {
      name: FONT_NAME,
      data: fontData,
      weight: 700 as const,
      style: 'normal' as const,
    },
  ];

  return async (spec) => {
    // Never draw boxes for characters DejaVu Sans lacks (emoji, CJK, …).
    const missing = [
      ...new Set(Array.from(spec.sectionLine + spec.title)),
    ].filter((ch) => ch.trim() && font.charToGlyphIndex(ch) === 0);
    if (missing.length > 0) {
      throw new Error(`the font has no glyph for ${missing.join(' ')}`);
    }
    const svg = await satori(cardTree(spec, background, measure) as never, {
      width: WIDTH,
      height: HEIGHT,
      fonts,
    });
    return new Resvg(svg, {fitTo: {mode: 'width', value: WIDTH}})
      .render()
      .asPng();
  };
}
