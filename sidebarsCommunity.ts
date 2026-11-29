import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const sidebars: SidebarsConfig = {
  communitySidebar: [
    {
      type: 'doc',
      id: 'index',
      label: 'Αρχική',
    },
    {
      type: 'category',
      label: 'Κεραίες',
      collapsed: false,
      items: [
        {
          type: 'doc',
          id: 'antennas/antenna-comparison-868',
          label: 'Σύγκριση κεραιών 868 MHz',
        },
      ],
    },
  ],
};

export default sidebars;
