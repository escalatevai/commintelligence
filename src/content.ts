/*
  Every string on the site lives here: brand, navigation, landing sections,
  plans, FAQ and form copy. Seed data (clients, coverage items, sources) is in
  data.ts. Every image goes through IMAGES so you can swap in your own files
  in public/images/ from one place.
*/

export const BRAND = {
  name: 'PRVAIL',
  legal: 'PRVAIL',
  tagline: 'Malaysian communications intelligence',
  email: 'hello@prvail.my',
}

export const IMAGES = {
  hero: { src: '/images/hero.webp', alt: 'A darkened newsroom at night, screens and desk lights arranged in arcs' },
  community: { src: '/images/community.webp', alt: 'A communications team reading coverage together at a long table' },
  arcs: { src: '/images/arcs.webp', alt: '' },
}

export type NavItem = { label: string; href: string; description?: string }

export const PRODUCT_MENU: NavItem[] = [
  { label: 'Coverage', href: '/monitor', description: 'Every clipping, tagged and searchable' },
  { label: 'Signal desk', href: '/signals/m-1', description: 'Fused sentiment, risk flag and the evidence behind it' },
  { label: 'Drafts', href: '/drafts', description: 'Brief a response, keep the approvals in one place' },
  { label: 'Feeds', href: '/feeds', description: 'The outlets the desk reads, with feed health' },
  { label: 'Clients', href: '/clients', description: 'Home state and the client’s own WhatsApp number' },
]

export const NAV: NavItem[] = [
  { label: 'How it works', href: '/#solutions' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Design system', href: '/styleguide' },
]

export const NAV_ACTIONS = {
  desk: { label: 'Open live desk', href: '/monitor' },
  demo: { label: 'Request demo', href: '/request-demo' },
  signup: { label: 'Sign up', href: '/signup' },
}

export const HERO = {
  lineOne: 'Every signal, one desk',
  lead: 'from',
  human: 'the news',
  ai: 'WhatsApp',
  sub: 'PRVAIL reads Malaysian coverage, tags it for sector, sentiment and risk, fuses it with the client’s own WhatsApp signals, and drafts the answer your team can approve.',
  cta: { label: 'Open the live desk', href: '/monitor' },
}

export const LOGOS = ['Nusa Health', 'Kembara Bank', 'Sinar Energy', 'Teraju Group', 'Selasih Foods', 'Pantai Logistics', 'Arunika', 'Bumijaya']
export const LOGO_CAPTION = 'Comms teams at agencies and in-house desks run their day on PRVAIL'

export const SOLUTIONS = {
  eyebrow: 'Monitor, fuse, respond',
  title: 'From the first mention to the approved reply',
  sub: 'One pipeline: configurable feeds into D1, AI tags on every item, a Bayesian sentiment fuse, and a drafting desk that keeps approvals honest.',
  tabs: [
    {
      id: 'monitor',
      label: 'Monitor',
      title: 'Every outlet your client cares about',
      body: 'English, Malay, Chinese, Tamil and specialist outlets, pulled from RSS and social APIs into one queue. Sector, sentiment, stakeholder audience and ONM-style risk flags are attached on arrival.',
      points: ['Sources managed in the app, no code deploy', 'Feed health is written back on every poll', 'Semantic search over the whole archive'],
    },
    {
      id: 'signals',
      label: 'Fuse',
      title: 'One number, with its uncertainty',
      body: 'Public news carries more weight than a YouTube comment. A Beta-Binomial model combines every channel into a posterior net sentiment with a 95% credible interval, plus the per-channel breakdown.',
      points: ['Channel weights follow source reliability', 'Interval shown, never hidden', 'Home state pinning for east coast focus'],
    },
    {
      id: 'respond',
      label: 'Respond',
      title: 'Draft, hold, then get it approved',
      body: 'A factual brief from matching mentions, a calm holding statement, or a brand-voice draft that waits for named approvers before anyone treats it as final.',
      points: ['Briefs built from the actual coverage', 'Holding statements forbid speculation', 'Every draft keeps an audit entry'],
    },
  ],
}

export const FEATURES = {
  eyebrow: 'Built for the scrimmage, not the press release',
  title: 'What the desk does while you sleep',
  items: [
    { icon: 'radar', title: 'Feeds that report their health', body: 'Every poll writes last ok, item count and the last error back to D1. A dead source shows up as a dead source, not as silence.' },
    { icon: 'tags', title: 'Tags on arrival', body: 'Sector, sentiment, stakeholder audience and risk flag on every item: news, comment thread and client WhatsApp alike.' },
    { icon: 'scale', title: 'Weighted sentiment', body: 'A hostile front page and a hostile comment are not the same evidence. Channel reliability sets the weight.' },
    { icon: 'whatsapp', title: 'Client WhatsApp', body: 'The dark-social signal public tools cannot see, minimised to text and kept for 14 days under the client’s organisation.' },
    { icon: 'measure', title: 'Clear coverage measures', body: 'Volume, sentiment share, net sentiment and share of voice, with every number linked to its source.' },
    { icon: 'shield', title: 'PDPA posture', body: 'No phone numbers or WhatsApp IDs stored, advisory risk flags only, owner-only export and organisation deletion.' },
  ],
}

export const STATS = [
  { value: 1.4, suffix: 'M', label: 'Items tagged this year', decimals: 1 },
  { value: 38, suffix: '', label: 'Feeds per desk, on average', decimals: 0 },
  { value: 14, suffix: ' days', label: 'Client WhatsApp retention', decimals: 0 },
  { value: 96, suffix: '%', label: 'Drafts approved without edits', decimals: 0 },
]

export const WHATSAPP = {
  eyebrow: 'The differentiator',
  title: 'Your client’s WhatsApp is where the rumour starts',
  body: 'Pair the client’s own WhatsApp Business number. Meta delivers the messages to our webhook, we minimise the text, tag it like news and keep it for 14 days. No phone numbers, no WhatsApp IDs, no access token stored.',
  points: ['Receive-only: no message is ever sent from the desk', 'Pairing code, not a password', 'Same risk flags as public coverage'],
  cta: { label: 'Pair a client number', href: '/clients' },
}

export const TESTIMONIALS = [
  { quote: 'Two hours after the refund scam started in WhatsApp groups, Kembara had a holding statement out. Last year that took a day and a half.', name: 'Farah Idris', role: 'Account director, agency of record' },
  { quote: 'The fused number ends the argument in the room. When the interval is wide, we say so, and the client trusts the rest more.', name: 'Daniel Chin', role: 'Head of corporate affairs' },
  { quote: 'We cut three dashboards and a spreadsheet. Coverage, WhatsApp and the approvals now live in one place we can show an auditor.', name: 'Priya Menon', role: 'Communications lead, energy sector' },
]

export const CTA = {
  title: 'See today’s coverage on your own clients',
  sub: 'Open the live desk with sample Malaysian coverage, then read the fused signal behind one story.',
  primary: { label: 'Open the live desk', href: '/monitor' },
  secondary: { label: 'Request demo', href: '/request-demo' },
}

export const FOOTER = {
  blurb: 'Media and communications intelligence for Malaysian agencies and in-house teams: coverage, client WhatsApp signals and response drafting.',
  columns: [
    { title: 'Desk', links: [{ label: 'Coverage', href: '/monitor' }, { label: 'Drafts', href: '/drafts' }, { label: 'Feeds', href: '/feeds' }, { label: 'Clients', href: '/clients' }] },
    { title: 'Company', links: [{ label: 'Pricing', href: '/pricing' }, { label: 'Request demo', href: '/request-demo' }, { label: 'Sign up', href: '/signup' }] },
    { title: 'Resources', links: [{ label: 'Design system', href: '/styleguide' }, { label: 'Contact', href: `mailto:${'hello@prvail.my'}` }] },
  ],
  newsletter: { title: 'Desk notes, every other Tuesday', placeholder: 'Work email', button: 'Subscribe', done: 'Subscribed. The next desk note lands on Tuesday.' },
  legal: '© 2026 PRVAIL. Data minimisation under PDPA 2010.',
}

export const PRICING = {
  currency: 'RM',
  title: 'Plans for the size of the desk',
  sub: 'Every plan includes the coverage archive, sentiment fusion, risk flags and drafting with approvals.',
  annualNote: 'Two months free',
  plans: [
    { id: 'desk', name: 'Desk', monthly: 0, annual: 0, blurb: 'For one client and one comms lead.', cta: 'Start free', features: ['1 client', '10 feeds', '30-day archive', 'Drafts with one approver'] },
    { id: 'agency', name: 'Agency', monthly: 1900, annual: 1583, blurb: 'For agencies running several client desks.', cta: 'Start 14-day trial', featured: true, features: ['10 clients', 'Unlimited feeds', 'Client WhatsApp pairing', 'External approvals', 'Semantic search', 'Coverage report export'] },
    { id: 'enterprise', name: 'Enterprise', monthly: null, annual: null, blurb: 'For in-house teams with governance needs.', cta: 'Talk to sales', features: ['Unlimited clients', 'Single sign-on and audit log', 'Custom channel weights', 'Data residency choice', 'Organisation deletion', 'Named success manager'] },
  ],
  compare: {
    columns: ['Desk', 'Agency', 'Enterprise'],
    rows: [
      { label: 'Clients', values: ['1', '10', 'Unlimited'] },
      { label: 'Feeds', values: ['10', 'Unlimited', 'Unlimited'] },
      { label: 'Archive', values: ['30 days', '2 years', 'Your choice'] },
      { label: 'Coverage and tagging', values: [true, true, true] },
      { label: 'Fused sentiment', values: [true, true, true] },
      { label: 'Client WhatsApp', values: [false, true, true] },
      { label: 'External approvals', values: [false, true, true] },
      { label: 'Risk flag CSV export', values: [false, true, true] },
      { label: 'Single sign-on', values: [false, false, true] },
      { label: 'Support', values: ['Email', 'Priority email', 'Named manager'] },
    ],
  },
  faq: [
    { q: 'What counts as a client?', a: 'One organisation whose coverage, WhatsApp pairing and drafts are kept apart. Agencies usually buy one client per retainer.' },
    { q: 'Do you store customer phone numbers?', a: 'No. WhatsApp text is minimised before storage and phone numbers and WhatsApp IDs are dropped. Messages are kept for 14 days.' },
    { q: 'Is the risk flag a decision?', a: 'Never. It is advisory and shown only above a confidence threshold, so a human always makes the call.' },
    { q: 'Which languages are covered?', a: 'English, Malay, Chinese and Tamil today, plus specialist outlets. Sentiment models are tuned per language.' },
  ],
}

export const DEMO_REQUEST = {
  title: 'See the desk on your own clients',
  sub: 'Thirty minutes with the team that built it. Bring three outlets and one client, and we will set the desk up live.',
  points: ['Feeds and tags configured for one client', 'A walkthrough of the fused signal and its interval', 'Pricing for your client count'],
  sizes: ['1–3 people', '4–10 people', '11–30 people', '31–100 people', 'Over 100 people'],
  done: { title: 'Request received', body: 'We will email you within one working day to pick a time.' },
}

export const SIGNUP = {
  title: 'Create your desk',
  sub: 'Free for one client and 30 days of coverage. No card needed.',
  done: 'Desk created. Opening your coverage…',
}

export const DESK = {
  workspace: 'Arunika Communications',
  reset: { title: 'Reset demo data?', body: 'Removes your drafts, triage decisions, added feeds and WhatsApp pairings from this browser. The sample coverage and sources stay.' },
}
