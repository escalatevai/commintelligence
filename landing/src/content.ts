// Copy for the public site. PRVAIL is positioned as a security and
// verification SaaS for AI-era content, not a news or marketing tool.

export const brand = {
  name: 'PRVAiL',
  tagline: 'AI legitimacy and content security platform',
}

export const nav = {
  links: [
    { label: 'What it does', href: '#what-it-does' },
    { label: 'Security', href: '#trust' },
    { label: 'Beta tester', href: '#beta' },
  ],
  signIn: { label: 'Sign in', href: '/workspace/?signin=1' },
  cta: { label: 'Open the console', href: '/workspace/?signin=1' },
}

export const hero = {
  badge: 'Early access open · security and verification workspace',
  languages: [
    {
      code: 'EN',
      lines: ['Check the file.', 'Verify the content.', 'Keep the evidence.'],
    },
    {
      code: 'BM',
      lines: ['Semak fail.', 'Sahkan kandungan.', 'Simpan buktinya.'],
    },
    {
      code: '中文',
      lines: ['检查文件，', '核实内容，', '保留证据。'],
    },
    {
      code: 'தமிழ்',
      lines: ['கோப்பைச் சரிபார்க்கவும்.', 'உள்ளடக்கத்தை உறுதிப்படுத்தவும்.', 'சான்றைப் பாதுகாக்கவும்.'],
    },
  ],
  scriptWord: 'Verify',
  description:
    'PRVAIL is a security workspace for AI-era content. Read a file’s provenance and AI markers, run a multi-model visual review for signs of manipulation, read text for risk signals, analyse video and audio evidence, and record every finding in a case file. Every result is a lead for a person to check, not a verdict.',
  primary: { label: 'Open the console', href: '/workspace/?signin=1' },
  secondary: { label: 'See what it does', href: '#what-it-does' },
  footnote:
    'By invitation, for beta testers. PRVAIL is an AI-assisted verification tool, not proof: no tool here proves a file is real or a claim is false. Every result is a lead, and every AI estimate is labelled as one.',
}

export const whatItDoes = {
  title: 'What it does',
  description:
    'The Verification workspace puts the security checks in one place, and shows what counts as evidence. Every result is a lead for a person to check.',
  items: [
    {
      term: 'Image Check',
      body: 'Reads the file’s own provenance data: Content Credentials, metadata and AI markers. A multi-model visual review adds located signals in seven areas, but it cannot prove an image is real. A missing signal is not proof either.',
    },
    {
      term: 'Content Risk Check',
      body: 'Paste a message, post or statement for an AI reading of manipulation signals and sensitivity risk. It is an opinion to guide your next check, not a finding.',
    },
    {
      term: 'Video and audio evidence',
      body: 'Upload a clip for transcription and a frame-by-frame visual review. On-screen text, logos and risk signals are marked with the moment they were seen, so a person can go back to the source.',
    },
    {
      term: 'Case Files',
      body: 'Log the evidence you gather in order, keep observations and conclusions apart, and record a conclusion with links and file hashes. Corroborated or disputed needs an independent source.',
    },
    {
      term: 'What counts as evidence',
      body: 'Firm evidence: a valid signed Content Credential, an independent source with a link, or a second outlet that confirms the same fact on its own. Supporting signals: metadata markers, a named generator, camera data and a file hash. AI opinion: a visual review, text risk reading or video reading, labelled as an estimate.',
    },
    {
      term: 'Security controls',
      body: 'Each organisation gets a private workspace. Owners manage members, roles, MFA, API keys and signed webhooks. Every change is written to an audit log, and owners can export or erase the organisation’s data.',
    },
    {
      term: 'Three steps',
      body: 'Find the original. Check it with the verification tools. Record what you found, and export a report. A person makes the call at each step; the tools give leads, not verdicts.',
    },
  ],
}

export const trust = {
  title: 'Clear about what it knows, and what it doesn’t',
  items: [
    {
      term: 'Built by',
      body: 'M. Khaliff, a Malaysian communications practitioner who leads Ethics and Standards on a subcommittee of the Public Relations Practitioners Society of Malaysia. PRVAIL is his personal project, independent of the Society.',
    },
    {
      term: 'Sources',
      body: 'Every finding keeps the file, frame, text or source link behind it, so a person can open the original and check it.',
    },
    {
      term: 'AI-assisted, not proof',
      body: 'Image, video and text reviews are AI opinions from the file or frames given. They can be wrong in both directions. We label them, show where evidence is weak, and never present them as proof.',
    },
    {
      term: 'AI',
      body: 'AI output and estimates are always labelled as AI-assisted. An AI opinion can be wrong and never proves that a file is real or a claim is false.',
    },
    {
      term: 'Privacy and access',
      body: 'Each organisation’s data is separate, with Owner, Member and Viewer roles. MFA, an audit log, API keys and signed webhooks are built in.',
    },
    {
      term: 'Built on',
      body: 'Cloudflare for hosting, storage and AI, with Qwen, DeepSeek, Mistral, Meta and Google models, and GitHub for the code. So you know where your data is handled.',
    },
    {
      term: 'Retention',
      body: 'Audit entries are kept for 400 days and vision analyses for 180 days. Owners can export or erase their organisation’s data at any time.',
    },
  ],
  coverage: {
    covered: [
      'Image provenance and AI markers',
      'Multi-model visual review',
      'Text risk and manipulation signals',
      'Video and audio evidence review',
      'Case files with an evidence log',
      'Audit log, MFA, API keys and webhooks',
      'Face and expression analysis',
      'Lip-reading and lip-sync checks',
      'Batch file review',
      'SIEM and webhook integrations',
      'Custom retention rules',
      'Scheduled re-checks',
    ],
    coming: [] as string[],
    notes: [
      '* Results are leads, not proof. Check the original source before you act on them.',
    ],
  },
}

export const beta = {
  kicker: 'Beta tester',
  title: 'Join the early-access programme',
  intro:
    'PRVAIL is in early access and open to a limited group of security, trust and communications teams. Open a case, run a check on a real file, and tell us what is useful.',
  points: [
    {
      label: 'What you receive:',
      body: 'the full product, not a demonstration, and direct access to the team building it.',
    },
    {
      label: 'What we ask:',
      body: 'use it on one live review for a week and tell us what is useful and what is not. The Feedback button is available on every screen.',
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
      placeholder: 'One live review, a file type, or one question you want answered.',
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
  blurb: 'Verify files, video and text. Keep the evidence behind every finding.',
  cta: { label: 'Open the console', href: '/workspace/?signin=1' },
  columns: [
    {
      title: 'Explore',
      links: [
        { label: 'What it does', href: '#what-it-does' },
        { label: 'Security and safeguards', href: '#trust' },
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
    'AI results can be wrong and are not legal, financial or forensic advice. Every result, including image, video and text analysis, is a lead, not proof. Product names and logos belong to their owners; no endorsement is implied. Read the full notice.',
  legal: '© 2026 M. Khaliff. All rights reserved.',
}
