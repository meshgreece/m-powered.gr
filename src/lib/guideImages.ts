// Reads the pictures of an MDX guide, so tests can check their files and sizes.

export type GuideImage = {
  file: string;
  width: number;
  height: number;
  /** Value of the `<TabItem>` above the picture, if any. */
  tab?: string;
};

/** Every `<img src={name}>` whose name is a WebP imported from `src/assets/<folder>`. */
export function guideImages(mdx: string, folder: string): GuideImage[] {
  const fileOf = new Map(
    [
      ...mdx.matchAll(
        /^import (\w+) from '@site\/src\/assets\/([^']+)\/([^'/]+\.webp)';$/gm,
      ),
    ]
      .filter(([, , from]) => from === folder)
      .map(([, name, , file]) => [name, file]),
  );
  return [...mdx.matchAll(/<img [^>]*>/g)].flatMap((match) => {
    const [tag] = match;
    const name = / src=\{(\w+)\}/.exec(tag)?.[1];
    if (!name || !mdx.includes(`import ${name} from `)) {
      throw new Error(`picture is not imported: ${tag}`);
    }
    const file = fileOf.get(name);
    if (!file) return []; // from another folder
    // A missing attribute becomes NaN, which fails every size check.
    const size = (attribute: string) =>
      Number(new RegExp(` ${attribute}="(\\d+)"`).exec(tag)?.[1] ?? NaN);
    const tab = [
      ...mdx.slice(0, match.index).matchAll(/<TabItem value="(\w+)"/g),
    ].at(-1)?.[1];
    return [{file, width: size('width'), height: size('height'), tab}];
  });
}

// Pixel size of a WebP file, from its first chunk header (lossy, lossless or extended).
export function webpSize(buf: Buffer): [number, number] {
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
