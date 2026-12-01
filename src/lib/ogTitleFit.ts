// Breaks a share-card title into lines before satori draws it, so the lines
// we measure are exactly the lines on the card. See planning/og-images/design.md:
// sizes by length, step down to 46 px, then cut at a word boundary with «…».

export type MeasureText = (text: string, fontSize: number) => number;

export type FittedTitle = {fontSize: number; lines: string[]};

const SIZES = [72, 60, 52, 46];
const ELLIPSIS = '…';
const NBSP = ' ';

// «868 MHz», «1,5 dB», «55 cm»: a number never ends a line apart from its unit.
const NUMBER_UNIT =
  /(\d) (GHz|MHz|kHz|Hz|dBi|dBm|dB|mAh|Ah|mW|kW|W|mV|V|mA|A|km|cm|mm|m|ms|s|h|°C|%)(?![\p{L}\p{N}])/gu;

function bindUnits(title: string): string {
  return title.replace(NUMBER_UNIT, `$1${NBSP}$2`);
}

function startSize(title: string): number {
  const length = Array.from(title).length;
  if (length <= 26) return 72;
  if (length <= 40) return 60;
  return 52;
}

function wrap(
  words: string[],
  fontSize: number,
  measure: MeasureText,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (!current || measure(next, fontSize) <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Drops words from the end until «line…» fits; null if not even one word does. */
function cutAtWord(
  line: string,
  fontSize: number,
  measure: MeasureText,
  maxWidth: number,
): string | null {
  const words = line.split(' ');
  while (words.length > 0) {
    const text = words.join(' ');
    if (measure(text + ELLIPSIS, fontSize) <= maxWidth) return text + ELLIPSIS;
    words.pop();
  }
  return null;
}

/** Cuts by characters; only for a single word that is wider than the box. */
function cutInWord(
  word: string,
  fontSize: number,
  measure: MeasureText,
  maxWidth: number,
): string {
  const chars = Array.from(word);
  while (
    chars.length > 1 &&
    measure(chars.join('') + ELLIPSIS, fontSize) > maxWidth
  ) {
    chars.pop();
  }
  return chars.join('').trimEnd() + ELLIPSIS;
}

export function fitTitle(
  title: string,
  measure: MeasureText,
  opts: {maxWidth?: number; maxLines?: number} = {},
): FittedTitle {
  const maxWidth = opts.maxWidth ?? 700;
  const maxLines = opts.maxLines ?? 3;
  // Split on ordinary whitespace only, so the no-break spaces hold.
  const words = bindUnits(title.trim()).split(/[ \t\n\r]+/);

  for (const fontSize of SIZES.slice(SIZES.indexOf(startSize(title)))) {
    const lines = wrap(words, fontSize, measure, maxWidth);
    const fits =
      lines.length <= maxLines &&
      lines.every((line) => measure(line, fontSize) <= maxWidth);
    if (fits) return {fontSize, lines};
  }

  const fontSize = SIZES[SIZES.length - 1];
  const wrapped = wrap(words, fontSize, measure, maxWidth);
  const lines: string[] = [];
  for (const line of wrapped) {
    // wrap() only lets a line overflow when it is one word wider than the box.
    if (measure(line, fontSize) > maxWidth) {
      lines.push(cutInWord(line, fontSize, measure, maxWidth));
      break;
    }
    if (lines.length === maxLines - 1 && wrapped.length > maxLines) {
      const cut = cutAtWord(line, fontSize, measure, maxWidth);
      if (cut !== null) {
        lines.push(cut);
      } else {
        // Not even the line's first word fits with «…»: end the line before.
        const previous = lines.pop();
        lines.push(
          previous === undefined
            ? cutInWord(line, fontSize, measure, maxWidth)
            : (cutAtWord(previous, fontSize, measure, maxWidth) ??
                cutInWord(previous, fontSize, measure, maxWidth)),
        );
      }
      break;
    }
    lines.push(line);
  }
  return {fontSize, lines};
}
