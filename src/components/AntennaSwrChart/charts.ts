import {COMPARISON_AXES, ZIISOR_AXES} from './chart';
import type {AntennaCurve, ChartAxes} from './chart';
import {ANTENNA_CURVES} from './curves';
import {ZIISOR_CURVES} from './ziisorCurves';

export type ChartId = 'comparison' | 'ziisor';

interface Chart {
  axes: ChartAxes;
  curves: readonly AntennaCurve[];
  label: string;
  note: string;
  /** The SWR limit the seller promises, over the range they promise it for. */
  sellerLimit?: {fromMHz: number; toMHz: number; swr: number};
}

export const CHARTS: Record<ChartId, Chart> = {
  comparison: {
    axes: COMPARISON_AXES,
    curves: ANTENNA_CURVES,
    label:
      'SWR των τεσσάρων κεραιών από 850 έως 890 MHz. Οι τιμές στα 869,442 MHz (NarrowSlow) είναι στον πίνακα. Στα 869,525 MHz (LongFast), το SWR κάθε κεραίας διαφέρει από την αντίστοιχη τιμή του πίνακα κατά λιγότερο από 0,02.',
    note: 'Η σκιασμένη λωρίδα δείχνει τη ζώνη 869,4–869,65 MHz, με τις συχνότητες εκπομπής του NarrowSlow (869,442 MHz) και του LongFast (869,525 MHz).',
  },
  ziisor: {
    axes: ZIISOR_AXES,
    curves: ZIISOR_CURVES,
    label:
      'SWR των δύο κεραιών ZIISOR από 820 έως 900 MHz. Οι τιμές στα 869,442 MHz (NarrowSlow) είναι στον πίνακα. Σε όλο το εύρος 826–898 MHz το SWR είναι πάνω από το 1,5 που δηλώνει ο πωλητής.',
    note: 'Η οριζόντια διακεκομμένη γραμμή δείχνει το όριο που δηλώνει ο πωλητής: SWR έως 1,5 στα 826–898 MHz. Η σκιασμένη λωρίδα δείχνει τη ζώνη 869,4–869,65 MHz.',
    sellerLimit: {fromMHz: 826, toMHz: 898, swr: 1.5},
  },
};
