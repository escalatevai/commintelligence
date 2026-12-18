// The translations are written to read aloud well. In BM, sahkan stays
// attached to its object (kesan sebenar...), which reads more naturally here
// than breaking the line; on the live site EN keeps "verify" in script.

export const brand = {
  name: 'PRVAiL',
  tagline: 'Validation and verification for AI-era content',
}

export const nav = {
  links: [
    { label: 'What it does', href: '#what-it-does' },
    { label: 'Trust', href: '#trust' },
    { label: 'Beta tester', href: '#beta' },
  ],
  signIn: { label: 'Sign in', href: '/workspace/?signin=1' },
  cta: { label: 'Open the app', href: '/workspace/?signin=1' },
}

export const ticker = {
  label: 'LIVE',
  newest: 'newest 13 min ago',
  items: [
    { source: 'Utusan Malaysia', title: 'FWD C-Defender menyokong rakyat Malaysia dengan perlindungan penyakit kritikal', when: '13 min ago' },
    { source: 'New Straits Times', title: 'Police: Kuala Kangsar temple ceremony application failed to meet requirements', when: '54 min ago' },
    { source: 'Harian Metro', title: 'Kebijaksanaan pemimpin cetus kebangkitan, legasi Heydar Aliyev dikenang', when: '58 min ago' },
    { source: 'Berita Harian', title: 'Polis nafi halang upacara keagamaan di Kuala Kangsar', when: '58 min ago' },
    { source: 'SoyaCincau', title: 'Vivo V80 FE lands in Malaysia with three 50MP ZEISS cameras for RM2,399', when: '1 h ago' },
    { source: 'Free Malaysia Today', title: 'Saya dah maafkan DAP tetapi mereka serang GPS lagi, kata Abang Jo', when: '1 h ago' },
    { source: 'Dayak Daily', title: '2GW power boost for Kuching, Samajaya and upcoming Tanjung Embang aerotropolis', when: '1 h ago' },
    { source: '东方日报', title: '网传私人诊所拒救患者 卫部：将进行调查', when: '1 h ago' },
  ],
}

export const hero = {
  badge: 'Early access open · verification workspace',
  languages: [
    {
      code: 'EN',
      lines: ['Check the image.', 'Verify the claim.', 'Keep the evidence.'],
    },
    {
      code: 'BM',
      lines: ['Semak imej.', 'Sahkan dakwaan.', 'Simpan buktinya.'],
    },
    {
      code: '中文',
      lines: ['检查图片，', '核实说法，', '保留证据。'],
    },
    {
      code: 'தமிழ்',
      lines: ['படத்தைச் சரிபார்க்கவும்.', 'கூற்றை உறுதிப்படுத்தவும்.', 'சான்றைப் பாதுகாக்கவும்.'],
    },
  ],
  scriptWord: 'Verify',
  description:
    'PRVAIL is a verification workspace for AI-era content. Check an image for its provenance data and AI markers, compare a claim with stored Malaysian news in four languages, read a text for risk signals, and record the evidence in order. Every result is a lead for a person to check, not a verdict.',
  primary: { label: 'Open the app', href: '/workspace/?signin=1' },
  secondary: { label: 'See what it does', href: '#what-it-does' },
  footnote:
    'By invitation, for beta testers. PRVAIL is not a deepfake detector: no tool here proves an image is real or a claim is false. Every result is a lead, not proof, and every AI estimate is labelled as one.',
}

export const whatItDoes = {
  title: 'What it does',
  description:
    'The Verification workspace puts four checks in one place, and shows what counts as evidence. Every result is a lead for a person to check. PRVAIL is not a deepfake detector.',
  items: [
    {
      term: 'Image Check',
      body: 'Reads the file’s own provenance data: Content Credentials, metadata and AI markers. An optional AI visual review adds signals, but it cannot prove an image is real. A missing signal is not proof either.',
    },
    {
      term: 'Claim Check',
      body: 'Compares a claim or rumour in English, Bahasa Melayu, 中文 or தமிழ் with the Malaysian news PRVAIL has stored. Every point links to its source.',
    },
    {
      term: 'Content Risk Check',
      body: 'Paste a message, post or statement for an AI reading of manipulation signals and sensitivity risk. It is an opinion to guide your next check, not a finding.',
    },
    {
      term: 'Case Files',
      body: 'Log the evidence you gather in order, keep observations and conclusions apart, and record a conclusion with links and file hashes. Corroborated or disputed needs an independent source.',
    },
    {
      term: 'What counts as evidence',
      body: 'Firm evidence: a valid signed Content Credential, an independent source with a link, or a second outlet that confirms the same fact on its own. Supporting signals: metadata markers, a named generator, camera data and a file hash. AI opinion: a visual review, text risk reading or claim assessment, labelled as an estimate.',
    },
    {
      term: 'Sources',
      body: 'Claim Check draws on Malaysian news in English, Bahasa Melayu, 中文 and தமிழ், collected every 5 minutes, plus the channels your organisation connects. Every mention keeps a link to its source, so you can open the story behind every number.',
    },
    {
      term: 'Three steps',
      body: 'Find the original. Check it against independent sources. Record what you found, and export a report. A person makes the call at each step; the tools give leads, not verdicts.',
    },
  ],
}

export const trust = {
  title: 'Clear about what it knows, and what it doesn’t',
  items: [
    {
      term: 'Built by',
      body: 'M. Khaliff, a Malaysian PR practitioner who leads Ethics and Standards on a subcommittee of the Public Relations Practitioners Society of Malaysia. PRVAIL is his personal project, independent of the Society.',
    },
    { term: 'Sources', body: 'Every figure links to the stored article behind it.' },
    {
      term: 'Not a deepfake detector',
      body: 'PRVAIL does not detect deepfakes. We tested AI review of images for signs of manipulation and it gave false results in both directions, so we do not offer it. To judge an image, check who first published it and whether trusted outlets carry it.',
    },
    {
      term: 'AI',
      body: 'AI output and estimates are always labelled as AI-assisted. An AI opinion can be wrong and never proves an image is real or a claim is false.',
    },
    { term: 'Privacy', body: 'Each organisation’s data is separate, with Owner, Member and Viewer roles.' },
    {
      term: 'Built on',
      body: 'Cloudflare for hosting and storage, with Claude, Qwen, DeepSeek, Meta and Google models, and GitHub for the code. So you know where your data is handled.',
    },
    {
      term: 'Retention',
      body: 'Social, WhatsApp, Facebook, Threads and Telegram text is deleted after 14 days. No author names or IDs are stored.',
    },
  ],
  coverage: {
    covered: [
      'Malaysian news outlets',
      'Google News Malaysia',
      'Public Bluesky posts, labelled Bluesky',
      'Telegram public channels and bot groups (live)',
      'WhatsApp Business (client-paired)§',
      'Broadcast, podcast and video clips you add‡',
    ],
    coming: [
      'Facebook Page mentions',
      'Threads mentions',
      'YouTube comments',
      'Reddit posts',
      'Instagram',
      'X / TikTok social buzz',
      'Live broadcast capture',
    ],
    notes: [
      '* When connected.',
      '§ Only the client’s own paired WhatsApp Business number; private groups are never scraped.',
      '¶ Pages and profiles your organisation owns and connects, and Telegram groups where the bot has been added; private chats are never read.',
      'Worldwide counts and mood, checked on demand: a small local brand may show little or nothing.',
      '‡ Transcribed from clips you upload, with mentions and sentiment found in them; PRVAIL does not record live broadcasts.',
      'Results are not the whole conversation. Anything under Coming soon is being built and is not monitored today.',
    ],
  },
}

export const beta = {
  kicker: 'Beta tester',
  title: 'Join the early-access programme',
  intro:
    'PRVAIL is in early access and open to a limited group of Malaysian communications and PR professionals. Add a client’s website and its coverage begins to populate within minutes.',
  points: [
    {
      label: 'What you receive:',
      body: 'the full product, not a demonstration, and direct access to the team building it.',
    },
    {
      label: 'What we ask:',
      body: 'use it on one live client for a week and tell us what is useful and what is not. The Feedback button is available on every screen.',
    },
    {
      label: 'What you influence:',
      body: 'our roadmap. Your invitation states the length of your trial.',
    },
  ],
  contact: {
    lead: 'Questions or feedback:',
    email: 'hello@prvail.my',
    phone: '+60 17-236 2137',
  },
  invite: { label: 'I have an invite code', prompt: 'Already invited?' },
  primary: { label: 'Request early access', href: '#beta' },
}

export const betaForm = {
  title: 'Request early access',
  intro:
    'Tell us where to reach you. We only use this address to reply about early access.',
  fields: {
    name: { label: 'Your name', placeholder: 'e.g. Aina Rahman', autoComplete: 'name' },
    email: { label: 'Work email', placeholder: 'you@company.com.my', autoComplete: 'email' },
    org: { label: 'Organisation', placeholder: 'Company or agency', autoComplete: 'organization' },
    note: {
      label: 'What will you try it on?',
      placeholder: 'One live client, a sector, or one question you want answered.',
    },
    invite: { label: 'Do you have an invitation code?', hint: 'Optional. Add it here if you received one.' },
  },
  submit: 'Send request',
  sending: 'Sending…',
  sent: {
    title: 'Request received',
    body: 'Thank you. We will reply to your email shortly.',
  },
  errors: {
    fallback: 'We could not send your request just now. Please email hello@prvail.my instead.',
    network: 'We could not send your request because the connection failed. Please email hello@prvail.my instead.',
    invalid: {
      email: 'Enter a valid email address.',
      org: 'Tell us your organisation or agency.',
      note: 'Tell us, in a few words, what you will try it on.',
    },
  },
}

export const footer = {
  blurb: 'Validate images, claims and text. Verify the evidence behind them.',
  cta: { label: 'Open the app', href: '/workspace/?signin=1' },
  columns: [
    {
      title: 'Explore',
      links: [
        { label: 'What it does', href: '#what-it-does' },
        { label: 'Trust and safeguards', href: '#trust' },
        { label: 'Become a beta tester', href: '#beta' },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'Muhammad Khaliff on LinkedIn', href: 'https://www.linkedin.com/' },
        { label: 'YouTube @mkh5839', href: '#' },
        { label: 'hello@prvail.my', href: 'mailto:hello@prvail.my' },
        { label: '+60 17-236 2137', href: 'tel:+60172362137' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Terms of Service', href: '/terms' },
        { label: 'Privacy Policy', href: '/privacy' },
        { label: 'Responsible AI and Legal Notice', href: '/responsible-ai.html' },
      ],
    },
  ],
  laws: {
    title: 'Built for Malaysia, with the law in mind',
    items: [
      { code: 'PDPA 2010', name: 'Personal Data Protection Act 2010' },
      { code: 'CMA 1998', name: 'Communications and Multimedia Act 1998' },
      { code: 'CSA 2024', name: 'Cyber Security Act 2024' },
    ],
    note: 'The laws we design around. Not a certification or a statement of compliance, and not legal advice.',
  },
  disclaimer:
    'AI results can be wrong and are not legal, financial or forensic advice. PRVAIL is not a deepfake detector: every result is a lead, not proof. Product names and logos belong to their owners; no endorsement is implied. Read the full notice.',
  legal: '© 2026 M. Khaliff. All rights reserved.',
}
