import {useRef} from 'react';
import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import HomepageLiveMap from '@site/src/components/HomepageLiveMap';

import styles from './index.module.css';

function HomepageHeader() {
  const copyRef = useRef<HTMLDivElement>(null);

  return (
    <header className={styles.hero}>
      <HomepageLiveMap copyRef={copyRef} />
      <div className={styles.heroInner}>
        <div className={styles.heroCopy} ref={copyRef}>
          <Heading as="h1" className={styles.heroTitle}>
            Ένα δίκτυο που το στήνουμε μαζί
          </Heading>
          <p className={styles.heroLead}>
            Με το <Link to="/docs/what-is-meshtastic">Meshtastic</Link> μικρές
            συσκευές ανταλλάσσουν σύντομα μηνύματα χωρίς internet και χωρίς
            δίκτυο κινητής. Στον ανεξάρτητο ιστότοπο του Meshtastic Greece
            Community θα βρεις οδηγίες, προφίλ ρυθμίσεων και εργαλεία
            monitoring.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.primaryButton} href="#quick-start">
              Ξεκίνα σε 5 βήματα
            </a>
            <Link
              className={styles.secondaryButton}
              to="/docs/recommended-hardware"
            >
              Βρες τη σωστή συσκευή
            </Link>
          </div>
          <p className={styles.heroTertiary}>
            <Link
              className={styles.tertiaryLink}
              href="https://meshview.m-powered.gr/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Δες πρόσφατα πακέτα στο Meshview
              <span aria-hidden="true">↗</span>
              <span className={styles.visuallyHidden}>
                (εξωτερικός σύνδεσμος που ανοίγει σε νέα καρτέλα)
              </span>
            </Link>
          </p>
        </div>
      </div>
    </header>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="Meshtastic Greece Community"
      description="Το Meshtastic Greece Community είναι μια ανεξάρτητη κοινότητα χρηστών Meshtastic στην Ελλάδα. Οδηγοί και εργαλεία monitoring στο m-powered.gr, με προφίλ LongFast και NarrowSlow."
    >
      <HomepageHeader />
      <main>
        <HomepageFeatures />
      </main>
    </Layout>
  );
}
