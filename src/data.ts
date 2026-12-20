/*
  Types, labels and limits shared by the app and the Worker. The seed rows now
  live in D1 (migrations/0002_seed.sql); this file holds no data of its own.
*/

export type Channel = 'news' | 'whatsapp' | 'youtube' | 'reddit' | 'bluesky'
export type RiskFlag = 'none' | 'scam' | 'impersonation' | 'hate_racial' | 'other_harmful'
export type Lang = 'en' | 'ms' | 'zh' | 'ta'
export type SentimentLabel = 'positive' | 'neutral' | 'negative'

export const CHANNELS: Channel[] = ['news', 'whatsapp', 'youtube', 'reddit', 'bluesky']
export const LANGS: Lang[] = ['en', 'ms', 'zh', 'ta']
export const RISK_FLAGS: RiskFlag[] = ['none', 'scam', 'impersonation', 'hate_racial', 'other_harmful']

export const CHANNEL_LABEL: Record<Channel, string> = { news: 'News', whatsapp: 'Client WhatsApp', youtube: 'YouTube', reddit: 'Reddit', bluesky: 'Bluesky' }
export const LANG_LABEL: Record<Lang, string> = { en: 'English', ms: 'Malay', zh: 'Chinese', ta: 'Tamil' }
export const RISK_LABEL: Record<RiskFlag, string> = {
  none: 'No flag',
  scam: 'Scam',
  impersonation: 'Impersonation',
  hate_racial: 'Racial or religious hate',
  other_harmful: 'Other harmful',
}

/** A flag is advisory: it is shown only when confidence clears this line. */
export const RISK_THRESHOLD = 0.6

export const sentimentLabel = (score: number): SentimentLabel => (score > 0.15 ? 'positive' : score < -0.15 ? 'negative' : 'neutral')

export type Client = {
  id: string
  name: string
  sector: string
  homeState: string
  whatsapp: { status: 'paired' | 'unpaired'; phoneNumberId?: string; pairedAt?: string }
  brandVoice: string
  objectives: string[]
}

export type Tag = {
  sector: string
  /** -1 (hostile) to 1 (warm). The model score for this one item. */
  score: number
  sentiment: SentimentLabel
  audience: string
  topics: string[]
}

export type Risk = { flag: RiskFlag; confidence: number }

export type Mention = {
  id: string
  clientId: string
  channel: Channel
  outlet: string
  title: string
  excerpt: string
  url: string
  lang: Lang
  publishedAt: string
  reach: number
  state?: string
  tags: Tag
  risk: Risk
}

export type Triage = { status: 'new' | 'escalated' | 'dismissed'; note: string }

export type MentionRow = Mention & { triage: Triage; indexed: boolean }

export type Source = {
  id: string
  name: string
  url: string
  lang: Lang
  active: boolean
  lastOk: string | null
  lastItems: number
  lastError: string | null
}

export type DraftStatus = 'draft' | 'pending' | 'approved'

export type DraftItem = {
  id: string
  clientId: string
  brief: string
  language: Lang
  holding: boolean
  external: boolean
  approvers: string[]
  text: string
  variants: string[]
  status: DraftStatus
  model: string
  createdAt: string
}

/* The brief composer's starting points. */
export const BRIEF_STARTERS: { label: string; brief: string }[] = [
  { label: 'Scam alert', brief: 'Confirm the refund message is fake, tell customers the official channel, and ask them not to share the link.' },
  { label: 'Billing complaint', brief: 'Acknowledge the price change, explain the notice we sent, and offer a review of the last bill for affected patients.' },
  { label: 'Outage update', brief: 'State the restoration percentage, the cause, the crew count and the next update time. No blame.' },
]
