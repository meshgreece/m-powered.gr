import {describe, expect, it} from 'vitest';

import {OG_CATEGORIES, contentTitleOf} from './content';

describe('contentTitleOf', () => {
  it('reads the heading below MDX imports', () => {
    expect(
      contentTitleOf("import X from 'y';\n\n# Τι είναι το Meshtastic\n"),
    ).toBe('Τι είναι το Meshtastic');
  });

  it('drops a heading id', () => {
    expect(contentTitleOf('# Πρώτα βήματα {#start}\n')).toBe('Πρώτα βήματα');
  });

  it('unwraps inline code', () => {
    expect(contentTitleOf('# Ρύθμιση `LongFast`\n')).toBe('Ρύθμιση LongFast');
  });

  it('reads a setext heading', () => {
    expect(contentTitleOf('Τίτλος\n===\n\nκείμενο')).toBe('Τίτλος');
  });

  it('ignores a # comment inside a code block', () => {
    expect(
      contentTitleOf('```bash\n# install\n```\n\n# Real title\n'),
    ).not.toBe('install');
  });
});

describe('OG_CATEGORIES', () => {
  it('indexes both sidebars', () => {
    expect(OG_CATEGORIES.docs.get('faq')).toBe('Monitoring και βοήθεια');
    expect(OG_CATEGORIES.community.get('nodes/junction-box-node')).toBe(
      'Κόμβοι',
    );
  });
});
