// The «Φιλοξένησε κόμβο» page makes promises that must match the form's
// privacy notice and radio-basics.mdx. These tests fail if the page drifts.

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';

import {HOST_FORM_URL} from './hostANode';

import {getPositionPrecisionLabel} from '../components/MeshtasticConfigGenerator/precision';

const read = (path: string): string =>
  readFileSync(join(process.cwd(), path), 'utf8');

const page = read('src/pages/host-a-node.tsx');
const radioBasics = read('docs/radio-basics.mdx');

const expectInOrder = (strings: string[]) => {
  const at = strings.map((s) => page.indexOf(s));
  expect(at.every((i) => i > 0)).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
};

describe('host-a-node page', () => {
  it('lists the sections in layout-A order', () => {
    expectInOrder(
      [
        'Γιατί ζητάμε σημεία',
        'Τι κάνει ένα σημείο καλό',
        'Ποιος μπορεί να φιλοξενήσει',
        'Τι αναλαμβάνουμε εμείς',
        'Πώς προχωράει',
        'Τα στοιχεία σου',
        'Συχνές ερωτήσεις',
      ].map((title) => `title="${title}"`),
    );
  });

  it('names the five steps in order', () => {
    expectInOrder(['Φόρμα', 'Απάντηση', 'Επίσκεψη', 'Συμφωνία', 'Εγκατάσταση']);
  });

  it('states only the band limits radio-basics states', () => {
    for (const fact of ['500 mW', '10%']) {
      expect(radioBasics).toContain(fact);
      expect(page).toContain(fact);
    }
    expect(page).toContain('/docs/radio-basics#η-ζώνη-των-868-mhz');
  });

  it('keeps the privacy promises of the form notice', () => {
    for (const fact of [
      'μερικά μέλη της κοινότητας που συμβάλλουν',
      '6 μήνες',
      'privacy@m-powered.gr',
      'Google Forms',
      'χρειάζεσαι λογαριασμό Google',
    ]) {
      // JSX wraps long text, so compare with line breaks collapsed.
      expect(page.replace(/\s+/g, ' ')).toContain(fact);
    }
    expect(page).not.toContain('/privacy');
  });

  it('states the public-channel position cap the guides state', () => {
    // 15 bits is the cap configuration-generator.mdx states (pageFacts.test).
    const cap = getPositionPrecisionLabel(15).replace(/^περίπου /, '');
    expect(read('docs/configuration-generator.mdx')).toContain(`\`${cap}\``);
    expect(page.match(new RegExp(`>${cap}<`, 'g'))).toHaveLength(2);
    expect(page).toContain('ποτέ ακριβώς');
  });

  it('asks for sun, not power', () => {
    expect(page).toContain('Ήλιος');
    expect(page).not.toMatch(/πρίζα/);
  });

  it('links to the real Google Form, not a placeholder', () => {
    expect(HOST_FORM_URL).not.toContain('PLACEHOLDER');
    expect(HOST_FORM_URL).toMatch(
      /^https:\/\/(docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform|forms\.gle\/[A-Za-z0-9]+)$/,
    );
  });

  it('opens the form in a new tab safely', () => {
    const formLinks =
      page.match(/<Link[^>]*href=\{HOST_FORM_URL\}[^>]*>/g) ?? [];
    expect(formLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of formLinks) {
      expect(link).toContain('target="_blank"');
      expect(link).toContain('rel="noopener noreferrer"');
    }
    expect(page).toContain('εξωτερικός σύνδεσμος που ανοίγει σε νέα καρτέλα');
  });

  it('is linked from the navbar, footer, homepage and both guides', () => {
    const config = read('docusaurus.config.ts');
    expect(
      config.match(
        /to: '\/host-a-node', label: 'Φιλοξένησε κόμβο'|label: 'Φιλοξένησε κόμβο',\s*to: '\/host-a-node'/g,
      ),
    ).toHaveLength(2);
    expect(read('src/components/HomepageFeatures/index.tsx')).toContain(
      'to="/host-a-node"',
    );
    for (const doc of ['docs/backbone.mdx', 'docs/fixed-nodes.mdx']) {
      expect(read(doc)).toContain('](/host-a-node)');
    }
  });
});
