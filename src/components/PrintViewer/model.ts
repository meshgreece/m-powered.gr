export type Vec3 = readonly [number, number, number];

export interface ModelPart {
  id: string;
  label: string;
  file: string;
  triangles: number;
  sizeMm: Vec3;
  /** Each part keeps its colour in every view, so fitted parts read as the separate prints they are. */
  color: {light: string; dark: string};
}

export interface ViewPart {
  id: string;
  /** Where the part's STL origin goes, in the frame part's STL frame (mm). */
  position?: Vec3;
  /** Euler XYZ rotation (rad), from the part's STL frame. */
  rotation?: Vec3;
}

export interface ModelLabel {
  n: number;
  /** Point in the frame part's STL frame (mm). */
  anchor: Vec3;
}

export interface ModelView {
  id: string;
  label: string;
  parts: readonly ViewPart[];
  /** The part the camera frames and the labels are anchored to; shown untransformed. */
  frame: string;
  /** Camera direction, in three.js (Y-up) coordinates. */
  direction: Vec3;
  /** Starting distance as a share of the bounding-sphere fit of the frame part. */
  framing: number;
  labels: readonly ModelLabel[];
}

export interface PrintModel {
  /** Folder under static/ the files are published in, with leading and trailing slash. */
  filesBase: string;
  stlHeader: string;
  parts: readonly ModelPart[];
  /** The first view is shown first. */
  views: readonly ModelView[];
  stills: {light: string; dark: string};
  stillAlt: string;
  canvasLabel: (view: ModelView) => string;
  publishedFiles: readonly string[];
}

/** Every numbered label of the model: views in order, labels in order. */
export function allLabels(
  model: PrintModel,
): {view: string; n: number; anchor: Vec3}[] {
  return model.views.flatMap((v) =>
    v.labels.map(({n, anchor}) => ({view: v.id, n, anchor})),
  );
}

/** Indexes into allLabels(model) of the labels shown for a view. */
export function labelsFor(model: PrintModel, viewId: string): number[] {
  return allLabels(model).flatMap((l, i) => (l.view === viewId ? [i] : []));
}
