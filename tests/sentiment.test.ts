import { describe, expect, test } from 'bun:test'

import { fuse, netSentiment, shareOfVoice, pct, CHANNEL_WEIGHT } from '../src/shared/sentiment'

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps

describe('fuse', () => {
  test('an empty desk stays neutral and certain about it', () => {
    const f = fuse([])
    expect(f.n).toBe(0)
    expect(close(f.mean, 0)).toBe(true)
    expect(close(f.alpha, 2)).toBe(true)
    expect(close(f.beta, 2)).toBe(true)
    expect(f.byChannel).toEqual([])
  })

  test('a single positive news item moves the mean up but not to one', () => {
    const f = fuse([{ channel: 'news', score: 1 }])
    expect(f.mean).toBeGreaterThan(0)
    expect(f.mean).toBeLessThan(0.5)
    expect(f.high).toBeGreaterThan(f.mean)
  })

  test('the interval brackets the mean and stays inside -1..1', () => {
    const f = fuse([
      { channel: 'news', score: -0.6 },
      { channel: 'whatsapp', score: -0.9 },
      { channel: 'reddit', score: 0.4 },
    ])
    expect(f.low).toBeLessThan(f.mean)
    expect(f.high).toBeGreaterThan(f.mean)
    expect(f.low).toBeGreaterThanOrEqual(-1)
    expect(f.high).toBeLessThanOrEqual(1)
  })

  test('news weighs more than a Reddit comment with the same score', () => {
    const news = fuse([{ channel: 'news', score: -0.8 }])
    const reddit = fuse([{ channel: 'reddit', score: -0.8 }])
    expect(news.mean).toBeLessThan(reddit.mean)
    expect(CHANNEL_WEIGHT.news).toBeGreaterThan(CHANNEL_WEIGHT.reddit)
  })

  test('every channel carries its own item count and mean', () => {
    const f = fuse([
      { channel: 'news', score: 0.5 },
      { channel: 'news', score: -0.5 },
      { channel: 'whatsapp', score: -0.9 },
    ])
    const news = f.byChannel.find((c) => c.channel === 'news')!
    const whatsapp = f.byChannel.find((c) => c.channel === 'whatsapp')!
    expect(news.n).toBe(2)
    expect(close(news.mean, 0)).toBe(true)
    expect(whatsapp.n).toBe(1)
    expect(close(whatsapp.mean, -0.9)).toBe(true)
  })

  test('more evidence of the same sign narrows the interval', () => {
    const one = fuse([{ channel: 'news', score: -0.5 }])
    const many = fuse(Array.from({ length: 8 }, () => ({ channel: 'news' as const, score: -0.5 })))
    expect(many.high - many.low).toBeLessThan(one.high - one.low)
  })
})

describe('measurement helpers', () => {
  test('netSentiment averages a score list as a percent', () => {
    expect(netSentiment([1, 0])).toBe(50)
    expect(netSentiment([-1, -0.5])).toBe(-75)
    expect(netSentiment([])).toBe(0)
  })

  test('shareOfVoice rounds and never divides by zero', () => {
    expect(shareOfVoice(15, 15)).toBe(100)
    expect(shareOfVoice(1, 3)).toBe(33)
    expect(shareOfVoice(0, 0)).toBe(0)
  })

  test('pct prints a signed whole number', () => {
    expect(pct(0.421)).toBe('+42')
    expect(pct(-0.62)).toBe('-62')
    expect(pct(0)).toBe('0')
  })
})
