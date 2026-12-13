export const TELEGRAM_URL = 'https://t.me/+F3EjmkRNR8swZjhk';

export const quickStartSteps: {
  title: string;
  description: string;
  to: string;
  label: string;
}[] = [
  {
    title: 'Ετοίμασε τη συσκευή',
    description:
      'Βίδωσε την κεραία πριν ενεργοποιήσεις τη συσκευή και φόρτωσε νέο firmware, γιατί το εργοστασιακό είναι σχεδόν πάντα παλιό.',
    to: '/docs/get-started#βάλε-την-κεραία',
    label: 'Δες πώς την ετοιμάζεις',
  },
  {
    title: 'Σύνδεσε το κινητό',
    description: 'Σύνδεσε τη συσκευή με το Meshtastic app μέσω Bluetooth.',
    to: '/docs/get-started#σύνδεσε-το-κινητό',
    label: 'Δες πώς συνδέεσαι',
  },
  {
    title: 'Εφάρμοσε το προφίλ',
    description:
      'Διάλεξε το preset του mesh σου, εφάρμοσε το προφίλ από τη γεννήτρια και έλεγξε ότι το Ignore MQTT και το OK to MQTT είναι ενεργά.',
    to: '/docs/get-started#εφάρμοσε-τις-ρυθμίσεις',
    label: 'Δες πώς το εφαρμόζεις',
  },
  {
    title: 'Στείλε ένα «γεια»',
    description:
      'Συνεννοήσου με κάποιο μέλος, στείλε ένα «γεια» στο κύριο κανάλι και ζήτησε απάντηση.',
    to: '/docs/get-started#δοκίμασέ-το',
    label: 'Δες πώς γίνεται η δοκιμή',
  },
  {
    title: 'Έλα στην κοινότητα',
    description:
      'Πες μας από πού είσαι, γνώρισε τους υπόλοιπους και ρώτησε ό,τι σε δυσκολεύει.',
    to: TELEGRAM_URL,
    label: 'Μπες στο Telegram',
  },
];
