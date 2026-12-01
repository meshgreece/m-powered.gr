export const STL_HEADER =
  'Meshtastic Greece Community junction-box node - CC BY-NC-SA 4.0';
export const FILES_BASE = '/files/junction-box-node/';

export type PartId = 'tray' | 'cap' | 'bar';

export interface PrintPart {
  id: PartId;
  label: string;
  file: string;
  triangles: number;
  sizeMm: readonly [number, number, number];
}

export const PRINT_PARTS: readonly PrintPart[] = [
  {
    id: 'tray',
    label: 'Βάση στήριξης',
    file: 'base-plate.stl',
    triangles: 16106,
    sizeMm: [99, 99, 32],
  },
  {
    id: 'cap',
    label: 'Καπάκι USB-C',
    file: 'usb-c-cap.stl',
    triangles: 596,
    sizeMm: [19, 10, 2],
  },
  {
    id: 'bar',
    label: 'Μπάρα φορτιστή',
    file: 'charger-bar.stl',
    triangles: 596,
    sizeMm: [30, 4.5, 2],
  },
];

/** What the viewer shows: every part fitted on the base plate, or one part on its own. */
export type ViewId = 'all' | PartId;

export const VIEWS: readonly {id: ViewId; label: string}[] = [
  {id: 'all', label: 'Όλα μαζί'},
  ...PRINT_PARTS.map((p) => ({id: p.id, label: p.label})),
];

/** Views that show the numbered labels on the model. */
export const LABELLED_VIEWS: readonly ViewId[] = ['all'];

/** Each part keeps its colour in every view, so the fitted parts read as the separate prints they are. */
export const PART_COLORS: Readonly<
  Record<PartId, {light: string; dark: string}>
> = {
  tray: {light: '#d8d4cc', dark: '#a9a59c'},
  cap: {light: '#3d7bc4', dark: '#58a6ff'},
  bar: {light: '#c97a1e', dark: '#e8a75a'},
};

export interface Fit {
  /** Centre of the part, in the base plate's STL frame (mm). */
  position: readonly [number, number, number];
  /** Euler XYZ rotation (rad) from the part's STL frame. */
  rotation: readonly [number, number, number];
}

/** Where the extra parts sit on the base plate, measured from the STL geometry. */
export const FITS: Readonly<Record<'cap' | 'bar', Fit>> = {
  // Flat, its two holes over the two posts by the USB-C pocket at (−47.45 | −32.55, −14.8),
  // on their tops at z −6.5.
  cap: {position: [-40, -17, -5.5], rotation: [0, 0, 0]},
  // Upright behind the charger wall, its two holes over the posts at x −5.59, z 13.76 | −11.76,
  // whose tips end at y 38.5.
  bar: {position: [-5.59, 39.5, 1], rotation: [-Math.PI / 2, 0, -Math.PI / 2]},
};

export const STILLS = {light: 'node-light.png', dark: 'node-dark.png'} as const;

export const PUBLISHED_FILES: readonly string[] = [
  'base-plate.stl',
  'charger-bar.stl',
  'node-dark.png',
  'node-light.png',
  'usb-c-cap.stl',
];

export interface PartLabel {
  n: 1 | 2 | 3 | 4 | 5 | 6;
  /** Point on the base plate, in its STL frame (mm). */
  anchor: readonly [number, number, number];
  text: string;
}

/** In the order the page text walks the base: the battery bay, the side strip from its USB-C end, then the wall. */
export const LABELS: readonly PartLabel[] = [
  {
    n: 1,
    anchor: [9, -6, -5],
    text: 'Θήκη για 4 μπαταρίες 18650 σε παράλληλη σύνδεση, με ελατήρια επαφής στις δύο άκρες.',
  },
  {
    n: 2,
    anchor: [-40, -17, -4.5],
    text: 'Το καπάκι USB-C βιδώνεται στις δύο κολόνες πάνω από την υποδοχή USB-C και τη συγκρατεί στην εσοχή της.',
  },
  {
    n: 3,
    anchor: [-40.5, 8.5, -9],
    text: 'Υποδοχή για το XIAO nRF52840 και τη μονάδα LoRa Wio-SX1262 σε στοίβα.',
  },
  {
    n: 4,
    anchor: [-40, 28.5, -10.5],
    text: 'Σχισμή για τον διακόπτη τροφοδοσίας SS12D00.',
  },
  {
    n: 5,
    anchor: [-20, 35.5, 1],
    text: 'Ο φορτιστής CN3791 μπαίνει στη σχισμή στην εξωτερική πλευρά του ψηλού τοίχου.',
  },
  {
    n: 6,
    anchor: [-5.59, 40.5, 1],
    text: 'Η μπάρα φορτιστή βιδώνεται όρθια στις δύο κολόνες του ψηλού τοίχου και συγκρατεί τον CN3791 στη σχισμή.',
  },
];
