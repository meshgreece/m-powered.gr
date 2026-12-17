import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';

import type {PrintModel} from './model';
import {MODELS} from './models';
import {FITS, JUNCTION_BOX} from './models/junctionBox';
import {POLE_MOUNT} from './models/poleMount';
import {rotationMatrix} from './view';

const STATIC = path.resolve(__dirname, '../../../static');
const dirOf = (model: PrintModel) => path.join(STATIC, model.filesBase);

function readStl(buf: Buffer) {
  const header = buf.subarray(0, 80).toString('latin1');
  const count = buf.readUInt32LE(80);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let attrsZero = true;
  for (let f = 0; f < count; f++) {
    const o = 84 + 50 * f;
    for (let v = 0; v < 3; v++) {
      for (let i = 0; i < 3; i++) {
        const x = buf.readFloatLE(o + 12 + 12 * v + 4 * i);
        if (x < min[i]) min[i] = x;
        if (x > max[i]) max[i] = x;
      }
    }
    if (buf.readUInt16LE(o + 48) !== 0) attrsZero = false;
  }
  return {header, count, min, max, attrsZero};
}

const PNG_CHUNKS = [
  'IHDR',
  'PLTE',
  'tRNS',
  'IDAT',
  'IEND',
  'sRGB',
  'gAMA',
  'pHYs',
  'cHRM',
];

function readPng(buf: Buffer) {
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  const chunks: string[] = [];
  for (let o = 8; o < buf.length;) {
    const length = buf.readUInt32BE(o);
    chunks.push(buf.subarray(o + 4, o + 8).toString('latin1'));
    o += 12 + length;
  }
  return {width: buf.readUInt32BE(16), chunks};
}

/** JPEG markers a clean photo may carry: JFIF header, tables, frame, scan. No EXIF/GPS, XMP, ICC or comments. */
const JPEG_MARKERS = [0xe0, 0xdb, 0xc0, 0xc2, 0xc4, 0xdd];

function jpegMarkers(buf: Buffer): number[] {
  expect(buf.readUInt16BE(0)).toBe(0xffd8);
  const markers: number[] = [];
  for (let o = 2; o < buf.length;) {
    expect(buf[o]).toBe(0xff);
    const marker = buf[o + 1];
    if (marker === 0xda) break; // start of scan: image data follows
    markers.push(marker);
    o += 2 + buf.readUInt16BE(o + 2);
  }
  return markers;
}

describe.each(MODELS.map((m) => [m.filesBase, m] as const))(
  'published files in %s',
  (_, model) => {
    const DIR = dirOf(model);

    it('contains exactly the published files', () => {
      expect(readdirSync(DIR).sort()).toEqual([...model.publishedFiles].sort());
    });

    it('stills carry no metadata', () => {
      for (const file of Object.values(model.stills)) {
        const png = readPng(readFileSync(path.join(DIR, file)));
        expect(png.chunks[0]).toBe('IHDR');
        expect(png.chunks.at(-1)).toBe('IEND');
        for (const type of png.chunks) expect(PNG_CHUNKS).toContain(type);
        expect(png.width).toBeLessThanOrEqual(960);
      }
    });

    it('photos carry no metadata', () => {
      for (const file of model.publishedFiles.filter((f) =>
        f.endsWith('.jpg'),
      )) {
        const markers = jpegMarkers(readFileSync(path.join(DIR, file)));
        expect(markers[0]).toBe(0xe0);
        for (const m of markers) expect(JPEG_MARKERS).toContain(m);
      }
    });

    for (const part of model.parts) {
      describe(part.file, () => {
        const buf = readFileSync(path.join(DIR, part.file));
        const stl = readStl(buf);
        it('has the expected size and triangle count', () => {
          expect(buf.length).toBe(84 + 50 * part.triangles);
          expect(stl.count).toBe(part.triangles);
        });
        it('has the exact header and zero attribute bytes', () => {
          expect(stl.header).toBe(model.stlHeader.padEnd(80, ' '));
          expect(stl.attrsZero).toBe(true);
        });
        it('has the expected bounding box', () => {
          for (let i = 0; i < 3; i++) {
            expect(
              Math.abs(stl.max[i] - stl.min[i] - part.sizeMm[i]),
            ).toBeLessThan(0.05);
          }
        });
      });
    }
  },
);

describe('junction-box base plate', () => {
  it('is centred on XY with the floor at -16', () => {
    const stl = readStl(
      readFileSync(path.join(dirOf(JUNCTION_BOX), 'base-plate.stl')),
    );
    [-49.5, -49.5, -16].forEach((v, i) =>
      expect(Math.abs(stl.min[i] - v)).toBeLessThan(0.05),
    );
  });
});

describe('pole-mount parts', () => {
  for (const part of POLE_MOUNT.parts) {
    it(`${part.file} is centred on XY with the floor at 0`, () => {
      const stl = readStl(
        readFileSync(path.join(dirOf(POLE_MOUNT), part.file)),
      );
      [stl.min[0] + stl.max[0], stl.min[1] + stl.max[1], stl.min[2]].forEach(
        (v) => expect(Math.abs(v)).toBeLessThan(0.05),
      );
    });
  }
});

type Vec3 = [number, number, number];

function stlVertices(file: string): Vec3[] {
  const buf = readFileSync(path.join(dirOf(JUNCTION_BOX), file));
  const out: Vec3[] = [];
  for (let f = 0; f < buf.readUInt32LE(80); f++) {
    for (let v = 0; v < 3; v++) {
      const o = 84 + 50 * f + 12 + 12 * v;
      out.push([
        buf.readFloatLE(o),
        buf.readFloatLE(o + 4),
        buf.readFloatLE(o + 8),
      ]);
    }
  }
  return out;
}

/**
 * Centre of the round hole along `axis` near `guess` (the other two axes), from the vertices on its wall,
 * optionally only those between `along[0]` and `along[1]` on `axis`.
 */
function holeCentre(
  vertices: Vec3[],
  axis: 0 | 1 | 2,
  guess: [number, number],
  along?: [number, number],
) {
  const [a, b] = [0, 1, 2].filter((i) => i !== axis);
  const unique = new Map(
    vertices.map((p) => [p.map((c) => c.toFixed(3)).join(), p]),
  );
  const wall = [...unique.values()].filter((p) => {
    const r = Math.hypot(p[a] - guess[0], p[b] - guess[1]);
    return (
      r > 1.2 &&
      r < 1.8 &&
      (!along || (p[axis] >= along[0] && p[axis] <= along[1]))
    );
  });
  expect(wall.length).toBeGreaterThan(20);
  const mean = (i: number) => wall.reduce((s, p) => s + p[i], 0) / wall.length;
  return {
    centre: [mean(a), mean(b)],
    end: Math.max(...wall.map((p) => p[axis])),
  };
}

function place(p: Vec3, id: 'cap' | 'bar'): Vec3 {
  const m = rotationMatrix(FITS[id].rotation);
  return m.map(
    (row, i) =>
      row[0] * p[0] + row[1] * p[1] + row[2] * p[2] + FITS[id].position[i],
  ) as Vec3;
}

describe('fitted parts (FITS) on the base plate', () => {
  const tray = stlVertices('base-plate.stl');

  it('cap: both holes over the post holes, underside on the post tops', () => {
    const cap = stlVertices('usb-c-cap.stl');
    for (const [hole, post] of [
      [
        [-7.45, 2.2],
        [-47.45, -14.8],
      ],
      [
        [7.45, 2.2],
        [-32.55, -14.8],
      ],
    ] as const) {
      const local = holeCentre(cap, 2, [hole[0], hole[1]]).centre;
      const p = holeCentre(tray, 2, [post[0], post[1]]);
      const world = place([local[0], local[1], 0], 'cap');
      expect(Math.abs(world[0] - p.centre[0])).toBeLessThan(0.05);
      expect(Math.abs(world[1] - p.centre[1])).toBeLessThan(0.05);
      const underside = Math.min(...cap.map((v) => place(v, 'cap')[2]));
      expect(Math.abs(underside - p.end)).toBeLessThan(0.05);
    }
  });

  it('bar: both holes over the post holes, back face on the post tips', () => {
    const bar = stlVertices('charger-bar.stl');
    for (const [hole, post] of [
      [
        [-12.76, 0],
        [-5.59, -11.76],
      ],
      [
        [12.76, 0],
        [-5.59, 13.76],
      ],
    ] as const) {
      const local = holeCentre(bar, 2, [hole[0], hole[1]]).centre;
      const p = holeCentre(tray, 1, [post[0], post[1]], [32.5, 38.5]); // the posts, not features further along Y
      const world = place([local[0], local[1], 0], 'bar');
      expect(Math.abs(world[0] - p.centre[0])).toBeLessThan(0.05);
      expect(Math.abs(world[2] - p.centre[1])).toBeLessThan(0.05);
      const back = Math.min(...bar.map((v) => place(v, 'bar')[1]));
      expect(Math.abs(back - p.end)).toBeLessThan(0.05);
    }
  });
});
