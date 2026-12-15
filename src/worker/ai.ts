/*
  Workers AI helpers: tagging, drafting, embeddings and Vectorize upserts.
  Every call is guarded. Local dev has no Workers AI and no Vectorize, so each
  helper falls back to a deterministic rule set, and the page still works.
*/
import { sentimentLabel } from '../data'
import type { Risk, RiskFlag, Tag } from '../data'
import type { Env } from './env'

const TEXT_MODEL = '@cf/meta/llama-3.1-8b-instruct'
const EMBED_MODEL = '@cf/baai/bge-m3'

type ChatReply = { response?: string }

async function chat(env: Env, messages: { role: 'system' | 'user'; content: string }[]): Promise<string | null> {
  if (!env.AI) return null
  try {
    const out = (await env.AI.run(TEXT_MODEL as never, { messages, max_tokens: 700 } as never)) as ChatReply
    return typeof out?.response === 'string' ? out.response : null
  } catch (err) {
    console.warn('Workers AI unavailable, using the rule set:', err instanceof Error ? err.message : err)
    return null
  }
}

const jsonBlock = (text: string) => {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const raw = fenced?.[1] ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  try {
    return JSON.parse(raw) as Record<string, unknown>
  } catch {
    return null
  }
}

/* ---- Tags and risk ---- */

const NEGATIVE = ['fake', 'scam', 'fraud', 'refund', 'complain', 'angry', 'fail', 'leak', 'outage', 'hate', 'worst', 'busy', 'misread', 'misinformation', 'palsu', 'penipuan', 'rungut', 'naik', 'gangguan', 'tipu', 'bodoh', 'marah']
const POSITIVE = ['restored', 'award', 'growth', 'opens', 'hired', 'improved', 'praised', 'fast', 'helpful', 'excellent', 'pulih', 'bantuan', 'meningkat', 'baik', 'berjaya']
const HARM = [
  { flag: 'scam' as RiskFlag, words: ['refund link', 'scam', 'fake', 'penipuan', 'tipu', 'card number', 'otp', 'one-time password', 'rm180'] },
  { flag: 'impersonation' as RiskFlag, words: ['lookalike', 'impersonat', 'pretend', 'not from', 'account suspended', 'suspended sms'] },
  { flag: 'hate_racial' as RiskFlag, words: ['racial', 'religion', 'kaum', 'agama'] },
  { flag: 'other_harmful' as RiskFlag, words: ['misinformation', 'misleads', 'hostile', 'harms', 'hate'] },
]

export function heuristicTag(input: { title: string; excerpt: string; sector: string; channel: string }): { tags: Tag; risk: Risk } {
  const text = `${input.title} ${input.excerpt}`.toLowerCase()
  let score = 0
  NEGATIVE.forEach((w) => {
    if (text.includes(w)) score -= 0.18
  })
  POSITIVE.forEach((w) => {
    if (text.includes(w)) score += 0.16
  })
  if (input.channel === 'whatsapp') score -= 0.08
  score = Math.max(-0.95, Math.min(0.95, Number(score.toFixed(2))))
  if (!NEGATIVE.some((w) => text.includes(w)) && !POSITIVE.some((w) => text.includes(w))) score = 0

  let risk: Risk = { flag: 'none', confidence: 0 }
  for (const h of HARM) {
    const hits = h.words.filter((w) => text.includes(w)).length
    if (hits) {
      const confidence = Math.min(0.95, Number((0.55 + hits * 0.12).toFixed(2)))
      if (confidence > risk.confidence) risk = { flag: h.flag, confidence }
    }
  }
  const topics = [...new Set(NEGATIVE.concat(POSITIVE).filter((w) => text.includes(w)))].slice(0, 4)
  return {
    tags: { sector: input.sector, score, sentiment: sentimentLabel(score), audience: input.channel === 'whatsapp' ? 'Client customers' : 'Public audience', topics: topics.length ? topics : ['general'] },
    risk,
  }
}

export async function tagItem(env: Env, input: { title: string; excerpt: string; sector: string; channel: string; lang: string }): Promise<{ tags: Tag; risk: Risk; model: string }> {
  const fallback = heuristicTag(input)
  const answer = await chat(env, [
    {
      role: 'system',
      content:
        'You are a Malaysian media monitoring classifier. Answer with JSON only. score is net sentiment from -1 to 1. risk.flag is one of none, scam, impersonation, hate_racial, other_harmful. confidence is 0 to 1. Judge the text only.',
    },
    {
      role: 'user',
      content: `Sector: ${input.sector}\nChannel: ${input.channel}\nLanguage: ${input.lang}\nTitle: ${input.title}\nText: ${input.excerpt}\n\nReturn {"sector":"","score":0,"audience":"","topics":[""],"risk":{"flag":"none","confidence":0}}`,
    },
  ])
  const parsed = answer ? jsonBlock(answer) : null
  if (!parsed) return { ...fallback, model: 'heuristic' }
  const score = typeof parsed.score === 'number' ? Math.max(-1, Math.min(1, parsed.score)) : fallback.tags.score
  const riskRaw = (parsed.risk ?? {}) as Record<string, unknown>
  const flag = ['none', 'scam', 'impersonation', 'hate_racial', 'other_harmful'].includes(String(riskRaw.flag)) ? (String(riskRaw.flag) as RiskFlag) : 'none'
  const confidence = typeof riskRaw.confidence === 'number' ? Math.max(0, Math.min(1, riskRaw.confidence)) : 0
  return {
    tags: {
      sector: typeof parsed.sector === 'string' && parsed.sector.trim() ? parsed.sector.trim() : input.sector,
      score,
      sentiment: sentimentLabel(score),
      audience: typeof parsed.audience === 'string' && parsed.audience.trim() ? parsed.audience.trim() : fallback.tags.audience,
      topics: Array.isArray(parsed.topics) ? parsed.topics.filter((t): t is string => typeof t === 'string').slice(0, 5) : fallback.tags.topics,
    },
    risk: { flag, confidence },
    model: 'workers-ai',
  }
}

/* ---- Drafting ---- */

const LANG_NAME: Record<string, string> = { en: 'English', ms: 'Bahasa Malaysia', zh: 'Chinese', ta: 'Tamil' }

export function templateDrafts(client: { name: string }, brief: string, lang: string, holding: boolean, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const opener = holding
      ? ['We are aware of the reports', 'We have seen the coverage', 'We are looking into the reports', 'We can confirm we are aware'][i % 4]
      : ['We want to be clear about what happened', 'Here is what we know', 'A short update for our customers', 'The facts, plainly'][i % 4]
    const close = holding
      ? 'We will share a full update by 5pm today. Nothing in this statement should be read as an admission of liability.'
      : `We will publish the next update by 5pm today. Questions go to ${client.name} through the official channel only.`
    return `${opener}: ${brief.replace(/\s+/g, ' ').trim()}\n\nWritten in ${LANG_NAME[lang] ?? lang} for ${client.name}. ${close}`
  })
}

export async function draftVariants(
  env: Env,
  opts: { client: { name: string; brandVoice: string }; brief: string; lang: string; holding: boolean; count: number },
): Promise<{ variants: string[]; model: string }> {
  const answer = await chat(env, [
    {
      role: 'system',
      content: `You write statements for a Malaysian communications team. Follow the brand voice exactly. Use ${LANG_NAME[opts.lang] ?? opts.lang} only. ${opts.holding ? 'This is a holding statement: calm, non-committal, no liability, no speculation.' : 'This is a response: state the facts, then the next step.'} Answer with JSON only: {"variants":[""]}. Never invent facts that are not in the brief.`,
    },
    { role: 'user', content: `Client: ${opts.client.name}\nBrand voice: ${opts.client.brandVoice}\nBrief: ${opts.brief}\nWrite ${opts.count} variants.` },
  ])
  const parsed = answer ? jsonBlock(answer) : null
  const variants = Array.isArray(parsed?.variants) ? (parsed!.variants as unknown[]).filter((v): v is string => typeof v === 'string' && v.trim().length > 20) : []
  if (variants.length) return { variants: variants.slice(0, opts.count), model: 'workers-ai' }
  return { variants: templateDrafts(opts.client, opts.brief, opts.lang, opts.holding, opts.count), model: 'template' }
}

/* ---- Embeddings and search ---- */

export async function embed(env: Env, text: string): Promise<number[] | null> {
  if (!env.AI) return null
  try {
    const out = (await env.AI.run(EMBED_MODEL as never, { text: [text] } as never)) as { data?: number[][] }
    const vec = out?.data?.[0]
    return Array.isArray(vec) && vec.length ? vec : null
  } catch (err) {
    console.warn('Embedding unavailable:', err instanceof Error ? err.message : err)
    return null
  }
}

export async function indexText(env: Env, items: { id: string; text: string; clientId: string; channel: string; lang: string }[]): Promise<string[]> {
  if (!env.INDEX) return []
  const done: string[] = []
  for (const item of items) {
    const values = await embed(env, item.text)
    if (!values) continue
    try {
      await env.INDEX.upsert([{ id: item.id, values, metadata: { clientId: item.clientId, channel: item.channel, lang: item.lang } }])
      done.push(item.id)
    } catch (err) {
      console.warn('Vectorize upsert failed:', err instanceof Error ? err.message : err)
      break
    }
  }
  return done
}

/** Returns matching ids, or null when Vectorize cannot answer here (local dev). */
export async function searchIds(env: Env, query: string, topK = 20, clientId?: string): Promise<string[] | null> {
  if (!env.INDEX) return null
  const values = await embed(env, query)
  if (!values) return null
  try {
    const res = await env.INDEX.query(values, { topK, returnMetadata: 'all', filter: clientId ? { clientId } : undefined })
    return res.matches.map((m) => m.id)
  } catch (err) {
    console.warn('Vectorize query failed, falling back to D1 search:', err instanceof Error ? err.message : err)
    return null
  }
}
