// The guides state some numbers that the widgets also hold as constants.
// These tests fail when one side changes and the other doesn't.

import {readFileSync} from 'node:fs';

import {describe, expect, it} from 'vitest';

import {
  COMMUNITY_BAND,
  COMMUNITY_PRESETS,
} from '../components/AntennaSwrChart/chart';
import {
  DEFAULT_HOP_LIMIT,
  DEFAULT_POSITION_PRECISION,
  PROFILES,
} from '../components/MeshtasticConfigGenerator/config';
import {getPositionPrecisionLabel} from '../components/MeshtasticConfigGenerator/precision';

const page = (id: string): string =>
  readFileSync(new URL(`../../docs/${id}`, import.meta.url), 'utf8');

/** Greek decimal comma, as the guides write numbers. */
const el = (value: number): string => String(value).replace('.', ',');

/** «περίπου 1,5 km» → «1,5 km». */
const distance = (precision: Parameters<typeof getPositionPrecisionLabel>[0]) =>
  getPositionPrecisionLabel(precision).replace(/^περίπου /, '');

describe('guides and widgets state the same numbers', () => {
  it('best-practices states the community hop limit', () => {
    expect(page('best-practices.mdx')).toContain(
      `ξεκινά από \`${DEFAULT_HOP_LIMIT}\``,
    );
  });

  it('how-messages-travel states the community hop limit', () => {
    expect(page('how-messages-travel.mdx')).toContain(
      `ξεκινά από \`${DEFAULT_HOP_LIMIT}\``,
    );
  });

  it('radio-basics states the community band', () => {
    const {startMHz, endMHz} = COMMUNITY_BAND;
    expect(page('radio-basics.mdx')).toContain(
      `\`${el(startMHz)}–${el(endMHz)} MHz\``,
    );
  });

  it('radio-basics states the LongFast frequency', () => {
    const longFast = COMMUNITY_PRESETS.find((p) => p.name === 'LongFast')!;
    expect(page('radio-basics.mdx')).toContain(`\`${el(longFast.mhz)} MHz\``);
  });

  it('network-settings states the NarrowSlow parameters for firmware 2.7', () => {
    const lora = PROFILES.NarrowSlow.channelSet.loraConfig!;
    const text = page('network-settings.mdx');
    expect(text).toContain(`bandwidth \`${lora.bandwidth}\``);
    expect(text).toContain(`spreading factor \`${lora.spreadFactor}\``);
    expect(text).toContain(`coding rate \`${lora.codingRate}\``);
    expect(text).toContain(
      `\`${el(Math.round(lora.overrideFrequency * 1000) / 1000)} MHz\``,
    );
  });

  it('best-practices states the default position precision', () => {
    expect(page('best-practices.mdx')).toContain(
      `\`${distance(DEFAULT_POSITION_PRECISION)}\``,
    );
  });

  it('configuration-generator states the suggested precisions', () => {
    const text = page('configuration-generator.mdx');
    expect(text).toContain(`\`${distance(DEFAULT_POSITION_PRECISION)}\``);
    expect(text).toContain(`\`${distance(15)}\``);
  });
});
