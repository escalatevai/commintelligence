/*
  Bayesian signal fusion, shared by the signal page and the Worker.
  Each tagged item is evidence: a sentiment score in [-1, 1] with a weight
  that follows how much we trust its channel. A Beta-Binomial model with a
  neutral prior (2, 2) turns the evidence into a posterior mean and a 95%
  credible interval. Weights are opinions, not votes: a hostile YouTube
  comment moves the number less than a hostile front-page story.
*/
import type { Channel } from '../data'

export const CHANNEL_WEIGHT: Record<Channel, number> = { news: 0.9, whatsapp: 0.8, youtube: 0.5, reddit: 0.45, bluesky: 0.4 }

export type Evidence = { channel: Channel; score: number }

export type ChannelBreakdown = { channel: Channel; mean: number; n: number }

export type Fusion = {
  /** Posterior mean in [-1, 1]. Multiply by 100 for the net sentiment figure. */
  mean: number
  /** 95% credible interval, also in [-1, 1]. */
  low: number
  high: number
  n: number
  alpha: number
  beta: number
  byChannel: ChannelBreakdown[]
}

const PRIOR = 2

export function fuse(evidence: Evidence[]): Fusion {
  let alpha = PRIOR
  let beta = PRIOR
  const buckets = new Map<Channel, number[]>()
  for (const e of evidence) {
    const w = CHANNEL_WEIGHT[e.channel]
    const p = Math.min(1, Math.max(0, (e.score + 1) / 2))
    alpha += w * p
    beta += w * (1 - p)
    const list = buckets.get(e.channel) ?? []
    list.push(e.score)
    buckets.set(e.channel, list)
  }
  const total = alpha + beta
  const mean = 2 * (alpha / total) - 1
  const sd = Math.sqrt((alpha * beta) / (total * total * (total + 1)))
  return {
    mean,
    low: 2 * Math.max(0, alpha / total - 1.96 * sd) - 1,
    high: 2 * Math.min(1, alpha / total + 1.96 * sd) - 1,
    n: evidence.length,
    alpha,
    beta,
    byChannel: [...buckets.entries()].map(([channel, scores]) => ({
      channel,
      mean: scores.reduce((n, s) => n + s, 0) / scores.length,
      n: scores.length,
    })),
  }
}

/** Net sentiment in [-1, 1] as a percent, for a single set of items. */
export function netSentiment(scores: number[]) {
  if (!scores.length) return 0
  return Math.round((scores.reduce((n, s) => n + s, 0) / scores.length) * 100)
}

/** Share of voice: this client's items as a percent of the whole desk. */
export function shareOfVoice(mine: number, all: number) {
  return all ? Math.round((mine / all) * 100) : 0
}

export const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`
