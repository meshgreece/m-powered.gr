// Node-side helpers shared by docusaurus.config.ts and the og-cards plugin.
// Kept apart from render.ts so loading the config never loads satori/resvg
// (the plugin itself imports render.ts only inside postBuild).

import {parseMarkdownContentTitle} from '@docusaurus/utils';

import sidebars from '../../../sidebars';
import sidebarsCommunity from '../../../sidebarsCommunity';
import {buildCategoryIndex} from '../../lib/ogCards';

export const OG_CATEGORIES = {
  docs: buildCategoryIndex(sidebars),
  community: buildCategoryIndex(sidebarsCommunity),
};

/** The page's first heading exactly as Docusaurus reads it for the title. */
export function contentTitleOf(content: string): string | undefined {
  return parseMarkdownContentTitle(content).contentTitle;
}
