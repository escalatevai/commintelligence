// Copy for the public site. PRVAIL is positioned as a verification and
// content security workspace for AI-era content, not a news or marketing tool.

export const brand = {
  name: 'PRVAiL',
  tagline: 'AI-era verification and content security workspace',
}

export const nav = {
  links: [
    { label: 'Tools', href: '#what-it-does' },
    { label: 'Method', href: '#evidence' },
    { label: 'Security', href: '#trust' },
    { label: 'Enterprise', href: '#enterprise' },
    { label: 'Beta tester', href: '#beta' },
  ],
  signIn: { label: 'Sign in', href: '/workspace/?signin=1' },
  cta: { label: 'Open the console', href: '/workspace/?signin=1' },
}

export const hero = {
  badge: 'Early access open · AI-era verification workspace',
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
    'PRVAIL brings provenance checks, AI-assisted review and case files into one private workspace. Check an image, video, audio clip or text, see the source behind every finding, and keep the evidence in order.',
  primary: { label: 'Open the console', href: '/workspace/?signin=1' },
  secondary: { label: 'Explore the tools', href: '#what-it-does' },
  footnote:
    'By invitation, for beta testers. PRVAIL is an AI-assisted verification tool, not proof: no tool here proves a file is real or a claim is false. Every result is a lead, and every AI estimate is labelled as one.',
}

export const whatItDoes = {
  kicker: 'The workspace',
  title: 'Everything a review needs, in one place',
  description:
    'Six checks, a case file and the controls around them. Use one tool or run the whole review. Each result points to the file, frame or source behind it, so a person can check it.',
  items: [
    {
      icon: 'image',
      term: 'Image Check',
      body: 'Reads the file’s own provenance data: Content Credentials, metadata and AI markers. A multi-model visual review adds located signals, but it cannot prove an image is real.',
    },
    {
      icon: 'text',
      term: 'Content Risk Check',
      body: 'Paste a message, post or statement for an AI reading of manipulation signals and sensitivity risk. An opinion to guide your next check.',
    },
    {
      icon: 'video',
      term: 'Video and audio',
      body: 'Transcribe a clip and review sampled frames. On-screen text, logos and risk signals are marked with the moment they were seen.',
    },
    {
      icon: 'face',
      term: 'Face and expression',
      body: 'An AI opinion on face, expression and lip-sync cues from a stored clip or a new upload. It is a lead, not an identification.',
    },
    {
      icon: 'batch',
      term: 'Batch Review',
      body: 'Upload up to ten files and review the results in one pass. Each file keeps its own result and source.',
    },
    {
      icon: 'cases',
      term: 'Case Files',
      body: 'Log evidence in order, keep observations and conclusions apart, and record a conclusion with links and file hashes.',
    },
    {
      icon: 'rechecks',
      term: 'Scheduled re-checks',
      body: 'Re-run chosen checks on a schedule and keep a record of what changed since the last look.',
    },
    {
      icon: 'shield',
      term: 'Security controls',
      body: 'A private workspace per organisation, with roles, MFA, API keys, signed webhooks, an audit log and data export or erase.',
    },
  ],
  evidenceTitle: 'What counts as evidence',
  evidenceDescription:
    'Every finding sits at one of three levels. The label stays visible, so an estimate never reads like proof.',
  levels: [
    {
      level: 'Firm evidence',
      tone: 'good',
      body: 'A valid signed Content Credential, an independent source with a link, or a second outlet that confirms the same fact on its own.',
    },
    {
      level: 'Supporting signals',
      tone: 'watch',
      body: 'Metadata markers, a named generator, camera data, or a file hash. Useful leads that still need a check.',
    },
    {
      level: 'AI opinion',
      tone: 'note',
      body: 'A visual review, text risk reading, face or video reading. Labelled as an estimate, and it never proves a file is real or a claim is false.',
    },
  ],
  stepsTitle: 'How a review runs',
  steps: [
    {
      title: 'Find the original',
      body: 'Who published it first? Look for Content Credentials and the earliest copy.',
    },
    {
      title: 'Check it with the tools',
      body: 'Run the relevant check, then open the source behind each finding.',
    },
    {
      title: 'Record what holds up',
      body: 'Keep observations and conclusions apart in a Case File, then export a report.',
    },
  ],
  methodNote: 'No tool here proves a file is real. A person makes the call at each step.',
}

export const trust = {
  kicker: 'Trust and safeguards',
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
      body: 'Image, video, face and text reviews are AI opinions from the file or frames given. They can be wrong in both directions. We label them, show where evidence is weak, and never present them as proof.',
    },
    {
      term: 'Privacy and access',
      body: 'Each organisation’s data is separate, with Owner, Member and Viewer roles. MFA, an audit log, API keys and signed webhooks are built in.',
    },
    {
      term: 'Built on',
      body: 'Cloudflare for hosting, storage and AI, with Qwen, DeepSeek, Mistral, Meta and Google models. Each organisation’s workspace is separate, so you know where your data is handled.',
    },
    {
      term: 'Retention',
      body: 'Audit entries are kept for 400 days and vision analyses for 180 days by default. Owners can change retention rules and export or erase their organisation’s data at any time.',
    },
  ],
  coverageTitle: 'Included in the console today',
  coverageKicker: 'Coverage',
  coverage: {
    covered: [
      'Image provenance and AI markers',
      'Multi-model visual review',
      'Text risk and manipulation signals',
      'Video and audio evidence review',
      'Face and expression analysis',
      'Lip-reading and lip-sync checks',
      'Batch file review',
      'Case files with an evidence log',
      'Scheduled re-checks',
      'SIEM and webhook integrations',
      'Custom retention rules',
      'Audit log, MFA, API keys and webhooks',
    ],
    notes: ['* Results are leads, not proof. Check the original source before you act on them.'],
  },
}

export const enterprise = {
  kicker: 'Enterprise readiness',
  title: 'Built for teams that must show their work',
  description:
    'PRVAIL gives security, trust and communications teams one controlled workspace. Access, records and data stay under your organisation’s rules.',
  cards: [
    {
      icon: 'isolation',
      term: 'A separate workspace per organisation',
      body: 'Each organisation keeps its own data, members and settings. Owner, Member and Viewer roles separate who can change, review or only read.',
    },
    {
      icon: 'access',
      term: 'Access under your control',
      body: 'Require MFA, issue API keys for your own tools, and review every sensitive action in the audit log.',
    },
    {
      icon: 'evidence',
      term: 'Records you can export',
      body: 'Case files keep observations, sources and file hashes in order. Owners can export or erase all organisation data at any time.',
    },
    {
      icon: 'integrations',
      term: 'Fits your monitoring stack',
      body: 'Send signed webhooks and SIEM events to the tools your security team already uses. Set your own retention rules.',
    },
  ],
  facts: [
    { label: 'Hosting', value: 'Cloudflare' },
    { label: 'Audit log kept', value: '400 days' },
    { label: 'Analysis kept', value: '180 days by default' },
    { label: 'Roles', value: 'Owner · Member · Viewer' },
  ],
  asideTitle: 'Bring us your review process',
  asideBody:
    'Tell us how your team handles sensitive files, approvals and records. We will show how PRVAIL fits on a real review.',
  cta: { label: 'Talk to the team', href: 'mailto:hello@prvail.my?subject=PRVAIL%20enterprise' },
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
  intro: 'Tell us where to reach you. We only use this address to reply about early access.',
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
  blurb: 'Check files, video, audio and text. Keep the evidence behind every finding.',
  cta: { label: 'Open the console', href: '/workspace/?signin=1' },
  columns: [
    {
      title: 'Explore',
      links: [
        { label: 'Tools', href: '#what-it-does' },
        { label: 'What counts as evidence', href: '#evidence' },
        { label: 'Security and safeguards', href: '#trust' },
        { label: 'Enterprise readiness', href: '#enterprise' },
        { label: 'Become a beta tester', href: '#beta' },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'Muhammad Khaliff on LinkedIn', href: 'https://www.linkedin.com/' },
        { label: 'YouTube @mkh5839', href: 'https://www.youtube.com/@mkh5839' },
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
