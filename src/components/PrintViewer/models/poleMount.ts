import type {ModelView, PrintModel, Vec3} from '../model';

/** ¾ view from above at the scallop end on the +X side, so the scallop and both cages face the reader. Three.js Y-up (STL +Y is −Z). */
const TRAY_DIRECTION: Vec3 = [0.9, 1.6, -1.1];
/** From the pole side, so the V and a strap tunnel mouth on the +X wing face show. */
const BRACKET_DIRECTION: Vec3 = [1, 1, 1.2];
/** Starting distance as a share of the bounding-sphere fit, per view: the flat bracket needs more room than the trays. */
const TRAY_FRAMING = 0.85;
const BRACKET_FRAMING = 1;

function single(
  id: string,
  label: string,
  direction: Vec3,
  framing: number,
  labels: ModelView['labels'],
): ModelView {
  return {
    id,
    label,
    parts: [{id}],
    frame: id,
    direction,
    framing,
    labels,
  };
}

const PARTS: PrintModel['parts'] = [
  {
    id: 'tray',
    label: 'Βάση στήριξης',
    file: 'tiewrap-tray.stl',
    triangles: 74580,
    sizeMm: [107.5, 148.5, 32.19],
    color: {light: '#d8d4cc', dark: '#a9a59c'},
  },
  {
    id: 'bracket',
    label: 'Στήριγμα για κοντάρι',
    file: 'pole-bracket.stl',
    triangles: 21616,
    sizeMm: [110, 150, 26],
    color: {light: '#4f7a99', dark: '#7fa8c8'},
  },
  {
    id: 'fit',
    label: 'Βάση δοκιμής',
    file: 'fit-test-tray.stl',
    triangles: 39352,
    sizeMm: [107.5, 148.5, 3],
    color: {light: '#c9d0c4', dark: '#9aa395'},
  },
];

const label = (id: string) => PARTS.find((p) => p.id === id)!.label;

export const POLE_MOUNT: PrintModel = {
  filesBase: '/files/pole-mount-node/',
  stlHeader: 'Meshtastic Greece Community pole-mount node - CC BY-NC-SA 4.0',
  parts: PARTS,
  views: [
    // Anchors are in the STL frame (centred on X/Y, z up from the print bed, +Y is the scallop end), each on the
    // visible top surface of its feature. The page explains each number in «Πώς δένει»; the viewer shows only the numbers.
    single('tray', label('tray'), TRAY_DIRECTION, TRAY_FRAMING, [
      {n: 1, anchor: [50, 22.75, 7.5]}, // screw boss, on its top ring beside the countersink
      {n: 2, anchor: [0, 66.5, 3]}, // antenna scallop, on the solid rim of the top edge
      {n: 3, anchor: [42.5, -7, 3]}, // one tie-wrap slot of a battery belt
      {n: 4, anchor: [41.75, -60, 9.99]}, // battery bay, on its corner locator
      {n: 5, anchor: [33.75, 51.75, 32.19]}, // charger cage, on a corner post
      {n: 6, anchor: [-37.7, 40.2, 25.59]}, // XIAO cage, on a corner post
    ]),
    single('bracket', label('bracket'), BRACKET_DIRECTION, BRACKET_FRAMING, [
      {n: 7, anchor: [55, -57, 4.3]}, // nut trap, where its slot opens at the plate edge
      {n: 8, anchor: [0, 19, 7.5]}, // V-saddle floor, between two strap planes
      {n: 9, anchor: [55, 0, 3]}, // strap tunnel mouth, on the wing face
    ]),
    single('fit', label('fit'), TRAY_DIRECTION, TRAY_FRAMING, []),
  ],
  stills: {light: 'tray-light.png', dark: 'tray-dark.png'},
  stillAlt:
    'Τρισδιάστατη απεικόνιση της βάσης στήριξης: μια διάτρητη πλάκα με θέση για θήκη τεσσάρων μπαταριών 18650, δύο ψηλά κλουβιά για τον φορτιστή του ηλιακού πάνελ και το XIAO, καθώς και σχισμές για δεματικά.',
  canvasLabel: (view) =>
    `Τρισδιάστατη προβολή: ${view.label}. Οι αριθμοί των προβολών «Βάση στήριξης» και «Στήριγμα για κοντάρι» αντιστοιχούν στις επεξηγήσεις της ενότητας «Πώς δένει» παρακάτω.`,
  publishedFiles: [
    'fit-test-tray.stl',
    'node-bracket-front.jpg',
    'node-bracket-side.jpg',
    'node-inside.jpg',
    'node-panel-lid.jpg',
    'pole-bracket.stl',
    'tiewrap-tray.stl',
    'tray-dark.png',
    'tray-light.png',
  ],
};
