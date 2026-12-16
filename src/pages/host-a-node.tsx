import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import {PageMetadata} from '@docusaurus/theme-common';
import {HOST_CARD} from '@site/src/lib/ogCards';
import {HOST_FORM_URL} from '@site/src/lib/hostANode';
import {TELEGRAM_URL} from '@site/src/components/HomepageFeatures/quickStartSteps';
import styles from './host-a-node.module.css';

const iconProps = {
  width: 28,
  height: 28,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

const spotQualities: {title: string; text: string; icon: ReactNode}[] = [
  {
    title: 'Ύψος',
    text: 'Πιο ψηλά από τα κτίρια γύρω, όχι απαραίτητα πολύ ψηλά. Μια ταράτσα που ξεπερνά τις διπλανές, ένα καμπαναριό ή ένα σπίτι σε πλαγιά είναι καλά σημεία.',
    icon: (
      <>
        <path d="M4 20h16" />
        <path d="M7 20V11h4v9M13 20V5h4v15" />
      </>
    ),
  },
  {
    title: 'Ανοιχτή θέα',
    text: 'Ανοιχτός ορίζοντας προς μία τουλάχιστον κατεύθυνση, πάνω από την πόλη ή προς τα βουνά. Αν από εκεί βλέπεις ψηλά βουνά ή κορυφές λόφων, είναι καλό σημάδι.',
    icon: (
      <>
        <path d="m3 18 6-8 4 5 3-3 5 6z" />
        <path d="M3 21h18" />
      </>
    ),
  },
  {
    title: 'Ήλιος',
    text: 'Ο κόμβος δουλεύει με ηλιακό πάνελ, οπότε θέλει ήλιο το μεγαλύτερο μέρος της μέρας, χωρίς σκιά από ψηλότερα κτίρια, ηλιακούς θερμοσίφωνες ή δέντρα.',
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
  },
  {
    title: 'Ασφαλής πρόσβαση',
    text: 'Ένα μέλος της κοινότητας πρέπει να μπορεί να ανέβει με ασφάλεια για την εγκατάσταση και για έναν έλεγχο πού και πού.',
    icon: (
      <>
        <path d="M8 3v18M16 3v18" />
        <path d="M8 7h8M8 12h8M8 17h8" />
      </>
    ),
  },
];

const hostTypes = [
  'Ενορίες, με το καμπαναριό τους',
  'Σχολεία',
  'Δήμοι και κοινοτικά κτίρια',
  'Σύλλογοι',
  'Επιχειρήσεις με ταράτσα',
  'Πολυκατοικίες',
  'Σπίτια σε πλαγιά',
];

const promises: {title: string; text: string}[] = [
  {
    title: 'Ένα μικρό ηλιακό κουτί',
    text: 'Τον κόμβο τον φτιάχνουμε εμείς, μέλη της κοινότητας, με προσοχή στην ασφάλεια σε κάθε λεπτομέρεια. Είναι ένα μικρό στεγανό κουτί με ηλιακό πάνελ, μπαταρία και κεραία. Κανένα καλώδιο μέσα στο κτίριο, καμία επιβάρυνση στον λογαριασμό του ρεύματος.',
  },
  {
    title: 'Καμία τρύπα χωρίς την άδειά σου',
    text: 'Ο κόμβος είναι πολύ ελαφρύς, οπότε συνήθως απλώς τον δένουμε όπου βολεύει: σε έναν ιστό κεραίας, ένα κάγκελο ή έναν σωλήνα. Αν κάπου χρειαστεί τρύπα, το συζητάμε πρώτα μαζί σου. Αν θέλεις να μπει ένας ιστός για να ανέβει πιο ψηλά, το συζητάμε ευχαρίστως.',
  },
  {
    title: 'Στερεώνεται σε έναν ιστό',
    text: 'Ο κόμβος στερεώνεται με σφιγκτήρες σε έναν ιστό που ήδη υπάρχει, όπως αυτός μιας κεραίας τηλεόρασης. Δικό μας ιστό βάζουμε μόνο αν το θέλεις κι εσύ. Όσο πιο ψηλά, τόσο καλύτερα.',
  },
  {
    title: 'Επισκέψεις μόνο με ραντεβού',
    text: 'Ερχόμαστε μόνο όταν το έχουμε κανονίσει μαζί σου. Πού και πού μπορεί να χρειαστεί μια σύντομη επίσκεψη για μια ενημέρωση του λογισμικού. Στόχος μας είναι να μπορείς να την κάνεις εύκολα χωρίς τη βοήθειά μας, ακόμη κι αν δεν έχεις σχετική εμπειρία.',
  },
  {
    title: 'Αφαίρεση όποτε το ζητήσεις',
    text: 'Αν αλλάξεις γνώμη, πες μας. Για να έρθουμε να τον αφαιρέσουμε χρειαζόμαστε συνήθως λίγες μέρες, αλλά από απόσταση μπορούμε να σταματήσουμε την εκπομπή του σχεδόν αμέσως.',
  },
  {
    title: 'Δεν αγγίζει το Wi-Fi σου',
    text: "Ο κόμβος δεν συνδέεται με το Wi-Fi ή το internet του κτιρίου. Τις ρυθμίσεις του τις αλλάζουμε από απόσταση, μέσα από το ίδιο το δίκτυο, οπότε δεν χρειάζεται να ανεβαίνουμε στην ταράτσα γι' αυτό.",
  },
];

const steps: {title: string; text: ReactNode}[] = [
  {
    title: 'Φόρμα',
    text: 'Συμπληρώνεις τη φόρμα. Θέλει περίπου δύο λεπτά.',
  },
  {
    title: 'Απάντηση',
    text: 'Ένα από τα μέλη που αναλαμβάνουν τις εγκαταστάσεις σού απαντά. Δεν έχουμε σταθερό χρόνο απάντησης, αλλά απαντάμε σε όλους. Δεν στήνουμε κόμβο σε κάθε σημείο, και όταν δεν προχωράμε σου λέμε γιατί.',
  },
  {
    title: 'Επίσκεψη',
    text: 'Αν το σημείο φαίνεται κατάλληλο, ένα μέλος έρχεται σε ώρα που σε βολεύει και ελέγχει ύψος, θέα, ήλιο και πρόσβαση, και πού θα μπει ο κόμβος.',
  },
  {
    title: 'Συμφωνία',
    text: 'Συμφωνούμε γραπτώς για τον εξοπλισμό, τη συντήρηση, την αφαίρεση, το όνομα και τη θέση στον χάρτη.',
  },
  {
    title: 'Εγκατάσταση',
    text: (
      <>
        Στήνουμε τον κόμβο σε μέρα και ώρα που συμφωνούμε. Αν γίνει ένας από
        τους κεντρικούς κόμβους της κοινότητας, θα τον βλέπεις στη{' '}
        <Link to="/status">σελίδα κατάστασης</Link>.
      </>
    ),
  },
];

const faqs: {question: string; answer: ReactNode}[] = [
  {
    question: 'Πόση ισχύ εκπέμπει ο κόμβος;',
    answer: (
      <>
        Ο κόμβος εκπέμπει στη ζώνη{' '}
        <span className={styles.nowrap}>869,4–869,65 MHz</span>, που έχει δύο
        όρια: η ισχύς που ακτινοβολεί η κεραία επιτρέπεται να φτάσει έως{' '}
        <span className={styles.nowrap}>500 mW</span>, και κάθε κόμβος εκπέμπει
        έως το 10% του χρόνου. Ρυθμίζουμε τον κόμβο μέσα σε αυτά τα όρια, όπως
        ορίζουν η νομοθεσία και η ΕΕΤΤ. Περισσότερα για{' '}
        <Link to="/docs/radio-basics#η-ζώνη-των-868-mhz">
          τη ζώνη των 868 MHz
        </Link>
        .
      </>
    ),
  },
  {
    question: 'Ποιος πρέπει να συμφωνήσει;',
    answer:
      'Σε πολυκατοικία, συνήθως ο διαχειριστής ή η γενική συνέλευση. Σε οργανισμό, η διοίκηση ή η διεύθυνσή του. Αν δεν ξέρεις ποιος αποφασίζει, σημείωσέ το στη φόρμα.',
  },
  {
    question: 'Σε ποιον ανήκει ο εξοπλισμός;',
    answer:
      'Το συμφωνούμε πριν από την εγκατάσταση, μαζί με τους υπόλοιπους όρους της γραπτής συμφωνίας.',
  },
  {
    question: 'Κι αν αλλάξω γνώμη;',
    answer: 'Πες μας και αφαιρούμε τον κόμβο.',
  },
  {
    question: 'Θα φαίνεται η διεύθυνσή μου;',
    answer: (
      <>
        Η διεύθυνση από τη φόρμα δεν δημοσιεύεται. Ο κόμβος φαίνεται στον χάρτη
        μόνο κατά προσέγγιση, με ακρίβεια όχι καλύτερη από περίπου{' '}
        <span className={styles.nowrap}>729 m</span>, οπότε δείχνει την περιοχή
        και όχι το κτίριο. Δες{' '}
        <Link to="#τα-στοιχεία-σου">τι γίνεται με τα στοιχεία σου</Link>.
      </>
    ),
  },
  {
    question: 'Χρειάζεται internet ή ρεύμα;',
    answer:
      'Όχι. Ο κόμβος έχει δικό του ηλιακό πάνελ και μπαταρία, και δεν συνδέεται με το internet σου.',
  },
  {
    question: 'Μπορώ να στήσω κόμβο μόνος μου;',
    answer: (
      <>
        Ναι. Δες πώς στήνεις <Link to="/docs/fixed-nodes">σταθερό κόμβο</Link>{' '}
        και <Link to="/docs/backbone">πώς συνεννοείσαι με την κοινότητα</Link>{' '}
        πριν τον βάλεις σε ψηλό σημείο.
      </>
    ),
  },
  {
    question: 'Τι γίνεται με τον καιρό και τους κεραυνούς;',
    answer:
      'Συνήθως δεν τον βάζουμε πιο ψηλά από τις κεραίες τηλεόρασης που υπάρχουν ήδη στην ταράτσα, οπότε το κτίριο δεν εκτίθεται περισσότερο στους κεραυνούς. Αν κάποιο σημείο θέλει κάτι παραπάνω, το συζητάμε στην επίσκεψη.',
  },
];

function SectionHead({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.sectionHead}>
      <Heading as="h2" id={id} className={styles.sectionTitle}>
        {title}
      </Heading>
      {children && <p className={styles.sectionLead}>{children}</p>}
    </div>
  );
}

/** The node up close: a small box clamped on a TV antenna mast, its panel facing the sun. */
function NodeSketch() {
  return (
    <svg
      className={styles.sketch}
      viewBox="0 0 520 300"
      role="img"
      aria-label="Ένα μικρό κουτί με ηλιακό πάνελ και κεραία, δεμένο στον ιστό μιας κεραίας τηλεόρασης"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        className={styles.sketchFaint}
        d="M24 246v-44h30v44M62 246v-66h26v66M96 246v-30h34v30M392 246v-56h30v56M430 246v-34h44v34M482 246v-20h20v20"
      />
      <g className={styles.sketchInk}>
        <path d="M14 246h492M14 246v24M506 246v24" />
        <path d="M300 246V54M252 70h96" />
        <path d="M262 60v20M278 56v28M294 52v36M310 52v36M326 56v28M340 60v20" />
        <rect
          className={styles.sketchBox}
          x="256"
          y="160"
          width="36"
          height="52"
          rx="3"
        />
        <path d="M254 172h50M254 200h50M268 160v-36M300 150h8" />
        <path className={styles.sketchPanel} d="M308 142l48-16v48l-48 16z" />
        <path d="M324 137v48M340 131v48" />
      </g>
      <path
        className={styles.sketchSignal}
        d="M258 116a14 14 0 0 1 20 0M251 108a24 24 0 0 1 34 0"
      />
      <g className={styles.sketchSun}>
        <circle cx="440" cy="72" r="18" />
        <path d="M440 40v-10M440 114v-10M408 72h-10M482 72h-10M417 49l-7-7M463 95l7 7M417 95l-7 7M463 49l7-7" />
      </g>
    </svg>
  );
}

/**
 * A pale skyline along the bottom of the header, behind everything. It repeats
 * as a tile at a fixed size, so the buildings keep their shape at any width.
 */
function Skyline() {
  return (
    <svg className={styles.skyline} aria-hidden="true" focusable="false">
      <defs>
        <pattern
          id="host-a-node-skyline"
          width="1342"
          height="90"
          patternUnits="userSpaceOnUse"
          patternTransform="scale(0.6222)"
        >
          <path
            className={styles.skylineShape}
            d="M0 90V60h40V44h36v46h10V30h44v60h20V52h50v38h14V20h40v70h30V58h60v32h10V40h34v50h40V64h70v26h20V36h46v54h16V54h44v36h30V28h38v62h26V50h56v40h14V60h40v30h20V34h44v56h30V48h60v42h16V62h70v28h24V40h36v50h30V56h54v34h20V30h40v60h40V52h30v38z"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#host-a-node-skyline)" />
    </svg>
  );
}

export default function HostANode() {
  return (
    <Layout
      title="Φιλοξένησε κόμβο"
      description="Αν έχεις ταράτσα, στέγη ή άλλο ψηλό σημείο με ανοιχτή θέα, πρότεινέ το για έναν κόμβο του Meshtastic Greece Community."
    >
      <PageMetadata image={HOST_CARD.url} />
      <div className={styles.page}>
        <header className={styles.hero}>
          <Skyline />
          <div className={clsx(styles.inner, styles.heroInner)}>
            <div className={styles.heroText}>
              <Heading as="h1" className={styles.heroTitle}>
                Έχεις ψηλό σημείο με ανοιχτή θέα;
              </Heading>
              <p className={styles.heroLead}>
                Ένας κόμβος σε ψηλό σημείο μπορεί να ενώσει γειτονιές που σήμερα
                δεν ακούγονται μεταξύ τους. Αν έχεις ψηλή ταράτσα, σπίτι σε
                πλαγιά ή ένα κτίριο που ξεχωρίζει από τα γύρω, πρότεινέ το στο
                Meshtastic Greece Community.
              </p>
              <div className={styles.actions}>
                <Link
                  className={styles.primaryButton}
                  href={HOST_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Πρότεινε ένα σημείο
                  <span className={styles.visuallyHidden}>
                    (εξωτερικός σύνδεσμος που ανοίγει σε νέα καρτέλα)
                  </span>
                </Link>
                <Link className={styles.secondaryButton} to="#πώς-προχωράει">
                  Πώς προχωράει
                </Link>
              </div>
            </div>
            <NodeSketch />
          </div>
        </header>

        <main className={styles.inner}>
          <section className={clsx(styles.section, styles.prose)}>
            <SectionHead title="Γιατί ζητάμε σημεία" />
            <p>
              Το <Link to="/docs/what-is-meshtastic">Meshtastic</Link> είναι
              ανοιχτό λογισμικό για μικρές ασύρματες συσκευές, που ανταλλάσσουν
              σύντομα μηνύματα χωρίς internet και χωρίς δίκτυο κινητής. Κάθε
              συσκευή είναι ένας κόμβος του δικτύου. Όταν ένας κόμβος εκπέμπει
              ένα μήνυμα, άλλοι κόμβοι που το ακούν το επαναλαμβάνουν, ώσπου να
              φτάσει στον παραλήπτη.
            </p>
            <p>
              Ένας κόμβος στην τσέπη ή μέσα σε ένα σπίτι συνήθως δεν φτάνει
              μακριά, γιατί τα κτίρια εμποδίζουν το σήμα του. Ένας κόμβος ψηλά,
              με ανοιχτή θέα, μπορεί να μεταφέρει μηνύματα από τη μια άκρη της
              πόλης στην άλλη, ή και πιο μακριά. Η κοινότητα έχει ήδη μερικούς
              τέτοιους κόμβους, που φαίνονται στη{' '}
              <Link to="/status">σελίδα κατάστασης</Link>. Τα καλύτερα σημεία
              όμως δεν ανήκουν πάντα σε μέλη της κοινότητας, γι' αυτό ζητάμε τη
              βοήθειά σου.
            </p>
          </section>

          <section className={styles.section}>
            <SectionHead title="Τι κάνει ένα σημείο καλό">
              Αν το σημείο σου έχει τα περισσότερα από αυτά, πρότεινέ το. Τα
              υπόλοιπα τα συζητάμε.
            </SectionHead>
            <ul className={styles.qualityGrid}>
              {spotQualities.map((quality) => (
                <li className={styles.quality} key={quality.title}>
                  <span className={styles.qualityIcon}>
                    <svg {...iconProps}>{quality.icon}</svg>
                  </span>
                  <Heading as="h3" className={styles.itemTitle}>
                    {quality.title}
                  </Heading>
                  <p className={styles.itemText}>{quality.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.section}>
            <SectionHead title="Ποιος μπορεί να φιλοξενήσει">
              Όποιος έχει ψηλό σημείο και μπορεί να το διαθέσει. Για παράδειγμα:
            </SectionHead>
            <ul className={styles.hostList}>
              {hostTypes.map((host) => (
                <li className={styles.hostItem} key={host}>
                  {host}
                </li>
              ))}
            </ul>
            <div className={styles.prose}>
              <p>
                <strong>Ποιος αποφασίζει;</strong> Σε πολυκατοικία η ταράτσα
                είναι κοινόχρηστη, οπότε συνήθως αποφασίζει ο διαχειριστής ή η
                γενική συνέλευση. Σε οργανισμό αποφασίζει η διοίκηση ή η
                διεύθυνσή του. Αν δεν ξέρεις ποιος αποφασίζει, πρότεινε το
                σημείο και σημείωσέ το στη φόρμα.
              </p>
              <p>
                Η φόρμα είναι και για μέλη της κοινότητας που έχουν καλό σημείο,
                αλλά δεν θέλουν να στήσουν μόνα τους τον κόμβο.
              </p>
            </div>
          </section>

          <section className={clsx(styles.section, styles.promiseBox)}>
            <SectionHead title="Τι αναλαμβάνουμε εμείς" />
            <ul className={styles.promiseGrid}>
              {promises.map((promise) => (
                <li className={styles.promise} key={promise.title}>
                  <Heading as="h3" className={styles.itemTitle}>
                    {promise.title}
                  </Heading>
                  <p className={styles.itemText}>{promise.text}</p>
                </li>
              ))}
            </ul>
            <p className={styles.agreement}>
              <strong>Γραπτή συμφωνία πριν από οτιδήποτε.</strong> Πριν στήσουμε
              οτιδήποτε, συμφωνούμε γραπτώς ποιος διαθέτει τον κόμβο, σε ποιον
              ανήκει, ποιος τον συντηρεί, πώς αφαιρείται, τι όνομα έχει και με
              πόση ακρίβεια φαίνεται η θέση του στον χάρτη.
            </p>
          </section>

          <section className={styles.section}>
            <SectionHead id="πώς-προχωράει" title="Πώς προχωράει" />
            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li className={styles.step} key={step.title}>
                  <Heading as="h3" className={styles.itemTitle}>
                    {index + 1}. {step.title}
                  </Heading>
                  <p className={styles.itemText}>{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className={clsx(styles.section, styles.split)}>
            <div className={styles.privacyBox}>
              <SectionHead id="τα-στοιχεία-σου" title="Τα στοιχεία σου" />
              <ul className={styles.privacyList}>
                <li>
                  Τις απαντήσεις της φόρμας τις βλέπουν μόνο ο διαχειριστής του
                  m-powered.gr και μερικά μέλη της κοινότητας που συμβάλλουν
                  ενεργά στις εγκαταστάσεις.
                </li>
                <li>
                  Για να συμπληρώσεις τη φόρμα χρειάζεσαι λογαριασμό Google.
                  Μαζί με τις απαντήσεις σου καταγράφεται και το email του
                  λογαριασμού σου.
                </li>
                <li>Τίποτα από τη φόρμα δεν δημοσιεύεται.</li>
                <li>
                  Αν στηθεί κόμβος, η θέση του φαίνεται στον χάρτη, στο Meshview
                  και στη σελίδα κατάστασης μόνο κατά προσέγγιση, ποτέ ακριβώς.
                  Στο κανάλι της κοινότητας το Meshtastic δεν στέλνει τη θέση με
                  ακρίβεια καλύτερη από περίπου{' '}
                  <span className={styles.nowrap}>729 m</span>. Αν θέλεις να
                  φαίνεται με ακόμη μικρότερη ακρίβεια, το συμφωνούμε μαζί σου,
                  όπως και το όνομά του.
                </li>
                <li>
                  Αν η πρόταση δεν προχωρήσει, κρατάμε τα στοιχεία σου έως 6
                  μήνες, σε περίπτωση που ξαναδούμε την πρόταση και θελήσουμε να
                  επικοινωνήσουμε ξανά μαζί σου. Μετά τα διαγράφουμε. Αν στηθεί
                  κόμβος, τα διαγράφουμε όταν αφαιρεθεί.
                </li>
                <li>
                  Η φόρμα λειτουργεί στο Google Forms και οι απαντήσεις
                  αποθηκεύονται σε ένα Google Sheet.
                </li>
                <li>
                  Για να διαγραφούν νωρίτερα, γράψε στο{' '}
                  <a href="mailto:privacy@m-powered.gr">privacy@m-powered.gr</a>
                  .
                </li>
              </ul>
            </div>
            <div className={styles.faqColumn}>
              <SectionHead title="Συχνές ερωτήσεις" />
              <div className={styles.faq}>
                {faqs.map((faq) => (
                  <details className={styles.faqItem} key={faq.question}>
                    <summary className={styles.faqQuestion}>
                      {faq.question}
                    </summary>
                    <p className={styles.faqAnswer}>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className={clsx(styles.section, styles.closing)}>
            <Link
              className={styles.primaryButton}
              href={HOST_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Πρότεινε ένα σημείο
              <span className={styles.visuallyHidden}>
                (εξωτερικός σύνδεσμος που ανοίγει σε νέα καρτέλα)
              </span>
            </Link>
            <p className={styles.closingNote}>
              Ερωτήσεις; Γράψε μας στο <Link to={TELEGRAM_URL}>Telegram</Link>.
            </p>
          </section>
        </main>
      </div>
    </Layout>
  );
}
