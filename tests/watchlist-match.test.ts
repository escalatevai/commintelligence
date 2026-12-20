import { describe, expect, test } from 'bun:test'
import { matchesWatchlist, withClientName } from '../src/shared/watchlist-match'

describe('live client watchlist matching', () => {
  test('matches any included term without case sensitivity', () => {
    expect(matchesWatchlist('Maybank reports strong growth', JSON.stringify({ include: ['Maybank', 'Malayan Banking'] }))).toBe(true)
  })

  test('honors excluded terms even when an included term matches', () => {
    expect(matchesWatchlist('Maybank and CIMB launch a product', { include: ['Maybank'], exclude: ['CIMB'] })).toBe(false)
  })

  test('matches short terms as whole words', () => {
    expect(matchesWatchlist('IR launches a new campaign', { include: ['IR'] })).toBe(true)
    expect(matchesWatchlist('First nature festival opens', { include: ['IR'] })).toBe(false)
  })

  test('matches longer English terms as whole words and Han terms as substrings', () => {
    expect(matchesWatchlist('LinkedIn adds a new feature', { include: ['LinkedIn'] })).toBe(true)
    expect(matchesWatchlist('LinkedInJobs adds a new feature', { include: ['LinkedIn'] })).toBe(false)
    expect(matchesWatchlist('今日LinkedIn发布新功能', { include: ['发布新'] })).toBe(true)
  })

  test('adds the client name and useful shortened forms', () => {
    expect(matchesWatchlist('Public Relations Practitioners Society hosts a forum', { include: ['PRPM'] }, 'Public Relations Practitioners Society of Malaysia')).toBe(true)
    expect(withClientName({ include: ['PRactitioners Malaysia'] }, 'Public Relations Practitioners Society of Malaysia').include).toContain('Public Relations Practitioners Society')
  })

  test('does not match malformed or empty watchlists', () => {
    expect(matchesWatchlist('Maybank news', '{')).toBe(false)
    expect(matchesWatchlist('Maybank news', { include: [] })).toBe(false)
  })
})
