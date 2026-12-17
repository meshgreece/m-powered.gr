import type {ModelView, PrintModel, Vec3} from '../model';

/** ¾ view from above, from the XIAO side and behind the charger wall, so the strip and both fitted parts show */
const DIRECTION: Vec3 = [-1, 0.9, -1.2];
/** At the ¾ view the parts fill the 4:3 box unclipped. */
const FRAMING = 0.75;

export interface Fit {
  /** Centre of the part, in the base plate's STL frame (mm). */
  position: Vec3;
  /** Euler XYZ rotation (rad) from the part's STL frame. */
  rotation: Vec3;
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

function single(id: string, label: string): ModelView {
  return {
    id,
    label,
    parts: [{id}],
    frame: id,
    direction: DIRECTION,
    framing: FRAMING,
    labels: [],
  };
}

const PARTS: PrintModel['parts'] = [
  {
    id: 'tray',
    label: 'Βάση στήριξης',
    file: 'base-plate.stl',
    triangles: 16106,
    sizeMm: [99, 99, 32],
    color: {light: '#d8d4cc', dark: '#a9a59c'},
  },
  {
    id: 'cap',
    label: 'Καπάκι USB-C',
    file: 'usb-c-cap.stl',
    triangles: 596,
    sizeMm: [19, 10, 2],
    color: {light: '#3d7bc4', dark: '#58a6ff'},
  },
  {
    id: 'bar',
    label: 'Μπάρα φορτιστή',
    file: 'charger-bar.stl',
    triangles: 596,
    sizeMm: [30, 4.5, 2],
    color: {light: '#c97a1e', dark: '#e8a75a'},
  },
];

export const JUNCTION_BOX: PrintModel = {
  filesBase: '/files/junction-box-node/',
  stlHeader: 'Meshtastic Greece Community junction-box node - CC BY-NC-SA 4.0',
  parts: PARTS,
  views: [
    {
      id: 'all',
      label: 'Όλα μαζί',
      parts: [{id: 'tray'}, {id: 'cap', ...FITS.cap}, {id: 'bar', ...FITS.bar}],
      frame: 'tray',
      direction: DIRECTION,
      framing: FRAMING,
      // In the order the page text walks the base: the battery bay, the side strip from its USB-C end, then the wall.
      // The page explains each number in «Πώς δένει»; the viewer shows only the numbers.
      labels: [
        {n: 1, anchor: [9, -6, -5]},
        {n: 2, anchor: [-40, -17, -4.5]},
        {n: 3, anchor: [-40.5, 8.5, -9]},
        {n: 4, anchor: [-40, 28.5, -10.5]},
        {n: 5, anchor: [-20, 35.5, 1]},
        {n: 6, anchor: [-5.59, 40.5, 1]},
      ],
    },
    ...PARTS.map((p) => single(p.id, p.label)),
  ],
  stills: {light: 'node-light.png', dark: 'node-dark.png'},
  stillAlt:
    'Τρισδιάστατη απεικόνιση της βάσης στήριξης με θήκη για τέσσερις μπαταρίες 18650. Το μπλε καπάκι USB-C βρίσκεται οριζόντια στη στενή πλαϊνή λωρίδα. Η πορτοκαλί μπάρα φορτιστή είναι όρθια στην εξωτερική πλευρά του ψηλού τοίχου της θήκης.',
  canvasLabel: (view) =>
    `Τρισδιάστατη προβολή: ${view.label}. Οι αριθμοί της προβολής «Όλα μαζί» αντιστοιχούν στις επεξηγήσεις της ενότητας «Πώς δένει» παρακάτω.`,
  publishedFiles: [
    'base-plate.stl',
    'charger-bar.stl',
    'node-dark.png',
    'node-light.png',
    'usb-c-cap.stl',
  ],
};
