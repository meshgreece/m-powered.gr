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
        {
          type: 'doc',
          id: 'antennas/ziisor-tx868-blg-40',
          label: 'ZIISOR TX868-BLG-40',
        },
      ],
    },
    {
      type: 'category',
      label: 'Κόμβοι',
      collapsed: false,
      items: [
        {
          type: 'doc',
          id: 'nodes/junction-box-node',
          label: 'Κόμβος σε κουτί διακλάδωσης',
        },
        {
          type: 'doc',
          id: 'nodes/pole-mount-node',
          label: 'Κόμβος σε κουτί με στήριγμα για κοντάρι',
        },
      ],
    },
  ],
};

export default sidebars;
