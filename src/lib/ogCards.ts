// Decides each page's share card: section line, title and the hashed URL.
// Used by `markdown.parseFrontMatter` in docusaurus.config.ts (to set
// `image`), by the og-cards plugin (to draw the same cards in postBuild) and
// by status.tsx in the browser, so it stays pure JS with no Node imports.

export type CardSection = 'docs' | 'community' | 'blog' | 'pages';

export type CardSpec = {
  key: string;
  sectionLine: string;
  title: string;
  hash: string;
  url: string;
  source: string;
};

export type CategoryIndex = Map<string, string>;

/** Bump whenever the drawing changes, so every card gets a new URL. */
export const OG_TEMPLATE_VERSION = 1;

const SEPARATOR = ' · ';

const SECTIONS: Record<'docs' | 'community' | 'blog', string> = {
  docs: 'Οδηγοί',
  community: 'Από την κοινότητα',
  blog: 'Ενημερώσεις',
};

export function buildCategoryIndex(
  sidebars: Record<string, unknown>,
): CategoryIndex {
  const index: CategoryIndex = new Map();
  const walk = (items: unknown, category: string | undefined) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      // Shorthand: a bare string is a doc id.
      if (typeof item === 'string') {
        if (category) index.set(item, category);
        continue;
      }
      if (typeof item !== 'object' || item === null) continue;
      const entry = item as {
        type?: string;
        id?: string;
        label?: string;
        items?: unknown;
      };
      if (entry.type === 'category') {
        walk(entry.items, entry.label);
      } else if (entry.type === 'doc' && entry.id && category) {
        index.set(entry.id, category);
      }
    }
  };
  for (const items of Object.values(sidebars)) walk(items, undefined);
  return index;
}

/**
 * Front matter `title`, else the content title as Docusaurus parses it
 * (callers pass parseMarkdownContentTitle's result; see og-cards/content.ts).
 */
export function resolveTitle(
  frontMatter: Record<string, unknown>,
  contentTitle: string | undefined,
): string | null {
  if (typeof frontMatter.title === 'string' && frontMatter.title.trim()) {
    return frontMatter.title.trim();
  }
  return contentTitle?.trim() || null;
}

const GREEK_DATE = new Intl.DateTimeFormat('el-GR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function greekDate(date: Date): string {
  return GREEK_DATE.format(date);
}

/** FNV-1a 32-bit over the UTF-16 code units of the drawn content. */
export function cardHash(sectionLine: string, title: string): string {
  const input = JSON.stringify([OG_TEMPLATE_VERSION, sectionLine, title]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function makeCard(
  section: CardSection,
  key: string,
  sectionLine: string,
  title: string,
  source: string,
): CardSpec {
  const hash = cardHash(sectionLine, title);
  return {
    key,
    sectionLine,
    title,
    hash,
    url: `/img/og/${section}/${key}-${hash}.png`,
    source,
  };
}

export const STATUS_CARD: CardSpec = makeCard(
  'pages',
  'status',
  'Κατάσταση',
  'Κατάσταση backbone κόμβων της κοινότητας',
  'src/pages/status.tsx',
);

export const HOST_CARD: CardSpec = makeCard(
  'pages',
  'host-a-node',
  'Φιλοξένησε κόμβο',
  'Έχεις ψηλό σημείο με ανοιχτή θέα;',
  'src/pages/host-a-node.tsx',
);

export const PAGE_CARDS: CardSpec[] = [STATUS_CARD, HOST_CARD];

// The same rules as Docusaurus (plugin-content-docs numberPrefix.js):
// «01-intro» → «intro», but «2021-11-foo» and «7.0-foo» stay as they are.
const IGNORED_PREFIX = /^\d+[-_.]\d+/;
const NUMBER_PREFIX = /^\d+\s*[-_.]+\s*([^-_.\s].*)$/;

function stripNumberPrefix(segment: string): string {
  if (IGNORED_PREFIX.test(segment)) return segment;
  return NUMBER_PREFIX.exec(segment)?.[1] ?? segment;
}

// Docusaurus's DATE_FILENAME_REGEX (plugin-content-blog blogUtils.js), applied
// to the key: the date may sit in a folder or the file name, with - or /.
const BLOG_DATE =
  /^(?:.*?)(\d{4})[-/](\d{1,2})[-/](\d{1,2})[-/]?(.*?)(?:\/index)?$/;

function blogFileName(key: string): {date: Date | null; text: string} {
  const match = BLOG_DATE.exec(key);
  if (!match) return {date: null, text: key.replace(/\/index$/, '')};
  const [, year, month, day, text] = match;
  return {date: new Date(Date.UTC(+year, +month - 1, +day)), text};
}

function frontMatterDate(frontMatter: Record<string, unknown>): Date | null {
  const {date} = frontMatter;
  if (date instanceof Date && !Number.isNaN(date.getTime())) return date;
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date)) {
    return new Date(date.slice(0, 10));
  }
  return null;
}

export function cardForFile(args: {
  siteDir: string;
  filePath: string;
  frontMatter: Record<string, unknown>;
  contentTitle: string | undefined;
  categories: {docs: CategoryIndex; community: CategoryIndex};
}): CardSpec | null {
  const {siteDir, filePath, frontMatter, contentTitle, categories} = args;
  const slashes = (p: string) => p.replace(/\\/g, '/');
  const root = slashes(siteDir).replace(/\/+$/, '') + '/';
  const path = slashes(filePath);
  const source = path.startsWith(root) ? path.slice(root.length) : path;

  const match = /^(docs|community|blog)\/(.+)\.mdx?$/.exec(source);
  if (!match) return null;
  const section = match[1] as 'docs' | 'community' | 'blog';
  const key = match[2];
  // Partials: Docusaurus excludes `_*` files and anything inside `_*` folders.
  if (key.split('/').some((segment) => segment.startsWith('_'))) return null;

  // Titles fall back the way Docusaurus does: docs to their id, blog posts to
  // the file name without its date.
  let fallbackTitle: string;
  let detail: string | undefined;
  if (section === 'blog') {
    const parsed = blogFileName(key);
    fallbackTitle = parsed.text;
    const date = frontMatterDate(frontMatter) ?? parsed.date;
    detail = date ? greekDate(date) : undefined;
  } else {
    const strip = frontMatter.parse_number_prefixes !== false;
    const segments = key
      .split('/')
      .map((segment) => (strip ? stripNumberPrefix(segment) : segment));
    const fileName = segments.pop() ?? key;
    const baseId =
      typeof frontMatter.id === 'string' ? frontMatter.id : fileName;
    fallbackTitle = baseId;
    detail = categories[section].get([...segments, baseId].join('/'));
  }
  const title = resolveTitle(frontMatter, contentTitle) ?? fallbackTitle;
  const sectionLine = detail
    ? SECTIONS[section] + SEPARATOR + detail
    : SECTIONS[section];

  return makeCard(section, key, sectionLine, title, source);
}
