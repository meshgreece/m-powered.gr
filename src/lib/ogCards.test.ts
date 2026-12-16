import {describe, expect, it} from 'vitest';

import sidebars from '../../sidebars';
import sidebarsCommunity from '../../sidebarsCommunity';
import {
  HOST_CARD,
  OG_TEMPLATE_VERSION,
  PAGE_CARDS,
  STATUS_CARD,
  buildCategoryIndex,
  cardForFile,
  cardHash,
  greekDate,
  resolveTitle,
} from './ogCards';

const categories = {
  docs: buildCategoryIndex(sidebars),
  community: buildCategoryIndex(sidebarsCommunity),
};

function card(
  path: string,
  frontMatter: Record<string, unknown> = {},
  contentTitle: string | null = 'Τίτλος', // null: the page has no heading
) {
  return cardForFile({
    siteDir: '/site',
    filePath: `/site/${path}`,
    frontMatter,
    contentTitle: contentTitle ?? undefined,
    categories,
  });
}

describe('buildCategoryIndex', () => {
  it('maps guides to their sidebar category', () => {
    expect(categories.docs.get('configuration-generator')).toBe('Ξεκίνα');
    expect(categories.docs.get('faq')).toBe('Βοήθεια');
  });

  it('reads shorthand string items as doc ids', () => {
    const index = buildCategoryIndex({
      s: [{type: 'category', label: 'Κόμβοι', items: ['personal-node']}],
    });
    expect(index.get('personal-node')).toBe('Κόμβοι');
  });

  it('maps community pages and leaves the uncategorised index out', () => {
    expect(categories.community.get('nodes/junction-box-node')).toBe('Κόμβοι');
    expect(categories.community.has('index')).toBe(false);
  });
});

describe('resolveTitle', () => {
  it('falls back to the content title', () => {
    expect(resolveTitle({}, 'Τι είναι το Meshtastic')).toBe(
      'Τι είναι το Meshtastic',
    );
  });

  it('prefers the front matter title', () => {
    expect(resolveTitle({title: 'A'}, 'B')).toBe('A');
  });

  it('returns null without a title', () => {
    expect(resolveTitle({}, undefined)).toBeNull();
  });
});

describe('greekDate', () => {
  it('writes the month in the genitive without a leading zero', () => {
    expect(greekDate(new Date('2026-11-11'))).toBe('11 Νοεμβρίου 2026');
    expect(greekDate(new Date('2026-02-14'))).toBe('14 Φεβρουαρίου 2026');
  });
});

describe('cardForFile', () => {
  it('gives guides the section and sidebar category', () => {
    const spec = card(
      'docs/configuration-generator.mdx',
      {},
      'Προφίλ ρυθμίσεων LongFast και NarrowSlow',
    );
    expect(spec?.sectionLine).toBe('Οδηγοί · Ξεκίνα');
    expect(spec?.title).toBe('Προφίλ ρυθμίσεων LongFast και NarrowSlow');
    expect(spec?.url).toMatch(
      /^\/img\/og\/docs\/configuration-generator-[0-9a-f]{8}\.png$/,
    );
    expect(spec?.source).toBe('docs/configuration-generator.mdx');
  });

  it('shows only the section for the community index', () => {
    expect(card('community/index.mdx')?.sectionLine).toBe('Από την κοινότητα');
  });

  it('keeps community subfolders in the key and url', () => {
    const spec = card('community/nodes/junction-box-node.mdx');
    expect(spec?.sectionLine).toBe('Από την κοινότητα · Κόμβοι');
    expect(spec?.key).toBe('nodes/junction-box-node');
    expect(spec?.url).toMatch(
      /^\/img\/og\/community\/nodes\/junction-box-node-[0-9a-f]{8}\.png$/,
    );
  });

  it('uses the front matter date of a blog post over the file name', () => {
    expect(
      card('blog/2026-02-04-welcome.md', {date: new Date('2026-02-14')})
        ?.sectionLine,
    ).toBe('Ενημερώσεις · 14 Φεβρουαρίου 2026');
  });

  it('falls back to the date in the blog file name', () => {
    expect(card('blog/2026-02-04-welcome.md')?.sectionLine).toBe(
      'Ενημερώσεις · 4 Φεβρουαρίου 2026',
    );
  });

  it('accepts a front matter date written as a string', () => {
    expect(
      card('blog/2026-02-04-welcome.md', {date: '2026-02-14'})?.sectionLine,
    ).toBe('Ενημερώσεις · 14 Φεβρουαρίου 2026');
  });

  it('shows only the section for a guide outside the sidebar', () => {
    expect(card('docs/not-in-sidebar.md')?.sectionLine).toBe('Οδηγοί');
  });

  it('skips files that are not cards', () => {
    expect(card('src/pages/privacy.md')).toBeNull();
    expect(card('docs/_partial.mdx')).toBeNull();
    expect(card('docs/_snippets/warning.mdx', {}, null)).toBeNull();
    expect(card('community/nodes/_parts/bom.mdx')).toBeNull();
    expect(card('blog/authors.yml')).toBeNull();
  });

  it('falls back to the doc id for a guide without a title, like Docusaurus', () => {
    expect(card('docs/02-untitled.md', {}, null)?.title).toBe('untitled');
  });

  it('falls back to the blog file name without its date, like Docusaurus', () => {
    expect(card('blog/2026-12-05-neos-kombos.md', {}, null)?.title).toBe(
      'neos-kombos',
    );
  });

  it('strips number prefixes from the doc id when finding the category', () => {
    expect(card('docs/01-configuration-generator.mdx')?.sectionLine).toBe(
      'Οδηγοί · Ξεκίνα',
    );
    expect(
      card('community/01-nodes/02-junction-box-node.mdx')?.sectionLine,
    ).toBe('Από την κοινότητα · Κόμβοι');
  });

  it('keeps number prefixes when the page turns them off', () => {
    expect(
      card('docs/01-configuration-generator.mdx', {
        parse_number_prefixes: false,
      })?.sectionLine,
    ).toBe('Οδηγοί');
  });

  it('reads the date from blog date folders', () => {
    expect(card('blog/2026/12/05/neos-kombos.md')?.sectionLine).toBe(
      'Ενημερώσεις · 5 Δεκεμβρίου 2026',
    );
    expect(card('blog/news/2026-12-05-neos-kombos/index.md')?.sectionLine).toBe(
      'Ενημερώσεις · 5 Δεκεμβρίου 2026',
    );
  });
});

describe('cardHash', () => {
  it('is pinned for a known card', () => {
    expect(OG_TEMPLATE_VERSION).toBe(1);
    expect(
      cardHash('Οδηγοί · Ξεκίνα', 'Προφίλ ρυθμίσεων LongFast και NarrowSlow'),
    ).toBe('5867e58b');
  });

  it('changes when the title changes', () => {
    expect(cardHash('Οδηγοί', 'A')).not.toBe(cardHash('Οδηγοί', 'B'));
  });
});

describe('STATUS_CARD', () => {
  it('lives under pages with the status title', () => {
    expect(STATUS_CARD.url).toMatch(
      /^\/img\/og\/pages\/status-[0-9a-f]{8}\.png$/,
    );
    expect(STATUS_CARD.sectionLine).toBe('Κατάσταση');
    expect(STATUS_CARD.title).toBe('Κατάσταση backbone κόμβων της κοινότητας');
  });
});

describe('HOST_CARD', () => {
  it('lives under pages with the host-a-node title', () => {
    expect(HOST_CARD.url).toMatch(
      /^\/img\/og\/pages\/host-a-node-[0-9a-f]{8}\.png$/,
    );
    expect(HOST_CARD.sectionLine).toBe('Φιλοξένησε κόμβο');
    expect(HOST_CARD.title).toBe('Έχεις ψηλό σημείο με ανοιχτή θέα;');
    expect(HOST_CARD.source).toBe('src/pages/host-a-node.tsx');
  });

  it('is drawn with the other page cards', () => {
    expect(PAGE_CARDS).toEqual([STATUS_CARD, HOST_CARD]);
  });
});
