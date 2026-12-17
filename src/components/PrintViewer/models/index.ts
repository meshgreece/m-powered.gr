import type {PrintModel} from '../model';
import {JUNCTION_BOX} from './junctionBox';
import {POLE_MOUNT} from './poleMount';

/** Every published model; the tests check each one's consistency and files. */
export const MODELS: readonly PrintModel[] = [JUNCTION_BOX, POLE_MOUNT];
