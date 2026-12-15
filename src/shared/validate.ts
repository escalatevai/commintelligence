/*
  Form rules shared by the page and the Worker, so the browser shows the same
  errors the server would return. Each validator returns the cleaned value or
  a map of field errors. Existence checks (does this client exist?) belong to
  the route, because only D1 can answer them.
*/
import { CHANNELS, LANGS } from '../data'
import type { Channel, Lang } from '../data'

export type Errors = Record<string, string>
export type Result<T> = { ok: true; value: T } | { ok: false; errors: Errors }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const FREE_MAIL = /@(gmail|yahoo|hotmail|outlook|icloud|proton)\./i

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const done = <T>(errors: Errors, value: T): Result<T> => (Object.keys(errors).length ? { ok: false, errors } : { ok: true, value })

export const isEmail = (v: string) => EMAIL.test(v)

/** WhatsApp Business sends the phone number ID, a run of digits, not the number itself. */
export function validatePairing(input: Record<string, unknown>) {
  const clientId = str(input.clientId)
  const phoneNumberId = str(input.phoneNumberId).replace(/\s+/g, '')
  const errors: Errors = {}
  if (!clientId) errors.clientId = 'Choose a client.'
  if (!/^\d{6,20}$/.test(phoneNumberId)) errors.phoneNumberId = 'Enter the phone number ID from Meta, digits only.'
  return done(errors, { clientId, phoneNumberId })
}

export type DraftInput = {
  clientId: string
  brief: string
  language: Lang
  variants: number
  holding: boolean
  external: boolean
  approverIds: string[]
}

export function validateDraft(input: Record<string, unknown>): Result<DraftInput> {
  const clientId = str(input.clientId)
  const brief = str(input.brief)
  const language = str(input.language) as Lang
  const variants = Number(input.variants)
  const external = input.external === true
  const rawApprovers = Array.isArray(input.approverIds) ? input.approverIds : []
  const approverIds = [...new Set(rawApprovers.map((a) => str(a)).filter(Boolean))]
  const errors: Errors = {}
  if (!clientId) errors.clientId = 'Choose a client.'
  if (brief.length < 10) errors.brief = 'Give the desk at least a short brief.'
  else if (brief.length > 2000) errors.brief = 'Keep the brief under 2,000 characters.'
  if (!LANGS.includes(language)) errors.language = 'Choose English, Malay, Chinese or Tamil.'
  if (!Number.isInteger(variants) || variants < 1 || variants > 4) errors.variants = 'Ask for one to four variants.'
  if (external && approverIds.length === 0) errors.approverIds = 'Name at least one approver before the draft can go external.'
  return done(errors, { clientId, brief, language, variants, holding: input.holding === true, external, approverIds })
}

export function validateFeed(input: Record<string, unknown>) {
  const name = str(input.name)
  const url = str(input.url)
  const lang = str(input.lang) as Lang
  const errors: Errors = {}
  if (name.length < 2) errors.name = 'Name the outlet.'
  else if (name.length > 60) errors.name = 'Keep the name under 60 characters.'
  if (!/^https:\/\/[^\s]+\.[^\s]+$/.test(url)) errors.url = 'Use the full https feed address.'
  if (!LANGS.includes(lang)) errors.lang = 'Choose the feed language.'
  return done(errors, { name, url, lang })
}

export type CoverageInput = {
  clientId: string
  channel: Channel
  outlet: string
  title: string
  excerpt: string
  url: string
  lang: Lang
  reach: number
  publishedAt: string
  state?: string
}

/** A feed item or a WhatsApp capture on its way into D1. */
export function validateCoverage(input: Record<string, unknown>): Result<CoverageInput> {
  const clientId = str(input.clientId)
  const channel = str(input.channel) as Channel
  const outlet = str(input.outlet)
  const title = str(input.title)
  const excerpt = str(input.excerpt)
  const url = str(input.url)
  const lang = str(input.lang) as Lang
  const reach = Number(input.reach ?? 0)
  const publishedAt = str(input.publishedAt) || new Date().toISOString()
  const state = str(input.state) || undefined
  const errors: Errors = {}
  if (!clientId) errors.clientId = 'Choose a client.'
  if (!CHANNELS.includes(channel)) errors.channel = 'Choose news, WhatsApp, YouTube, Reddit or Bluesky.'
  if (outlet.length < 2) errors.outlet = 'Name the outlet.'
  if (title.length < 5) errors.title = 'The item needs a title.'
  else if (title.length > 300) errors.title = 'Keep the title under 300 characters.'
  if (excerpt.length < 10) errors.excerpt = 'Add the text the classifier should read.'
  else if (excerpt.length > 5000) errors.excerpt = 'Keep the text under 5,000 characters.'
  if (!/^https?:\/\/[^\s]+$/.test(url)) errors.url = 'Add the source link.'
  if (!LANGS.includes(lang)) errors.lang = 'Choose the item language.'
  if (!Number.isFinite(reach) || reach < 0 || reach > 100_000_000) errors.reach = 'Reach must be a number of 0 or more.'
  if (Number.isNaN(Date.parse(publishedAt))) errors.publishedAt = 'Use an ISO date and time.'
  return done(errors, { clientId, channel, outlet, title, excerpt, url, lang, reach: Math.round(reach), publishedAt, state })
}

export function validateTriage(input: Record<string, unknown>) {
  const status = str(input.status)
  const note = str(input.note)
  const errors: Errors = {}
  if (!['new', 'escalated', 'dismissed'].includes(status)) errors.status = 'Choose new, escalated or dismissed.'
  if (note.length > 2000) errors.note = 'Keep notes under 2,000 characters.'
  return done(errors, { status: status as 'new' | 'escalated' | 'dismissed', note })
}

export function validateDemoRequest(input: Record<string, unknown>) {
  const name = str(input.name)
  const email = str(input.email).toLowerCase()
  const company = str(input.company)
  const size = str(input.size)
  const message = str(input.message)
  const errors: Errors = {}
  if (name.length < 2) errors.name = 'Enter your name.'
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  else if (FREE_MAIL.test(email)) errors.email = 'Use your work email so we can find your team.'
  if (company.length < 2) errors.company = 'Enter your agency or organisation.'
  if (!size) errors.size = 'Choose your team size.'
  if (message.length > 1000) errors.message = 'Keep it under 1,000 characters.'
  return done(errors, { name, email, company, size, message })
}

export function validateSignup(input: Record<string, unknown>) {
  const name = str(input.name)
  const email = str(input.email).toLowerCase()
  const company = str(input.company)
  const password = typeof input.password === 'string' ? input.password : ''
  const errors: Errors = {}
  if (name.length < 2) errors.name = 'Enter your name.'
  if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  if (company.length < 2) errors.company = 'Enter your agency or team name.'
  if (password.length < 10) errors.password = 'Use at least 10 characters.'
  else if (!/[0-9]/.test(password) || !/[a-z]/i.test(password)) errors.password = 'Mix letters and numbers.'
  if (input.terms !== true) errors.terms = 'Accept the terms to continue.'
  return done(errors, { name, email, company })
}

export function validateSubscribe(input: Record<string, unknown>) {
  const email = str(input.email).toLowerCase()
  return done(isEmail(email) ? {} : { email: 'Enter a valid email address.' }, { email })
}
