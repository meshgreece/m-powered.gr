import {describe, expect, it} from 'vitest';

import {allLabels, labelsFor} from './model';
import type {ModelView, PrintModel} from './model';
import {MODELS} from './models';

function view(id: string, labels: number[]): ModelView {
  return {
    id,
    label: id,
    parts: [{id: 'p'}],
    frame: 'p',
    direction: [0, 0, 1],
    framing: 1,
    labels: labels.map((n) => ({n, anchor: [n, 0, 0]})),
  };
}

const TEST_MODEL: PrintModel = {
  filesBase: '/files/test/',
  stlHeader: 'test',
  parts: [
    {
      id: 'p',
      label: 'P',
      file: 'p.stl',
      triangles: 1,
      sizeMm: [1, 1, 1],
      color: {light: '#000', dark: '#fff'},
    },
  ],
  views: [view('a', [1, 2]), view('b', [3]), view('c', [])],
  stills: {light: 'l.png', dark: 'd.png'},
  stillAlt: '',
  canvasLabel: (v) => v.label,
  publishedFiles: ['p.stl', 'l.png', 'd.png'],
};

describe('allLabels', () => {
  it('lists every label, views in order and labels in order', () => {
    expect(allLabels(TEST_MODEL)).toEqual([
      {view: 'a', n: 1, anchor: [1, 0, 0]},
      {view: 'a', n: 2, anchor: [2, 0, 0]},
      {view: 'b', n: 3, anchor: [3, 0, 0]},
    ]);
  });
});

describe('labelsFor', () => {
  it('gives the indexes into allLabels shown for a view', () => {
    expect(labelsFor(TEST_MODEL, 'a')).toEqual([0, 1]);
    expect(labelsFor(TEST_MODEL, 'b')).toEqual([2]);
    expect(labelsFor(TEST_MODEL, 'c')).toEqual([]);
  });
});

describe.each(MODELS.map((m) => [m.filesBase, m] as const))(
  'model %s',
  (_, model) => {
    const partIds = model.parts.map((p) => p.id);

    it('has unique part and view ids', () => {
      expect(new Set(partIds).size).toBe(partIds.length);
      const viewIds = model.views.map((v) => v.id);
      expect(new Set(viewIds).size).toBe(viewIds.length);
    });

    for (const v of model.views) {
      it(`view ${v.id}: parts and frame name real parts, and the frame is shown untransformed`, () => {
        for (const p of v.parts) expect(partIds).toContain(p.id);
        expect(partIds).toContain(v.frame);
        const frame = v.parts.find((p) => p.id === v.frame);
        expect(frame).toBeDefined();
        // Label anchors and the centring offset are in the frame part's own STL frame.
        expect(frame?.position).toBeUndefined();
        expect(frame?.rotation).toBeUndefined();
      });
    }

    it('numbers its labels uniquely and in ascending order across the model', () => {
      const numbers = allLabels(model).map((l) => l.n);
      expect(new Set(numbers).size).toBe(numbers.length);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    });

    it('publishes its stills and every part file', () => {
      for (const file of [
        model.stills.light,
        model.stills.dark,
        ...model.parts.map((p) => p.file),
      ])
        expect(model.publishedFiles).toContain(file);
    });
  },
);
