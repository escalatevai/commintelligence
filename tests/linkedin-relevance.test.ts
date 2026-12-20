import { describe, expect, test } from 'bun:test'

import { classifyLinkedInPost } from '../src/shared/linkedin-relevance'
import { CHANNEL_LABEL, CHANNELS } from '../src/data'

describe('LinkedIn Bluesky relevance', () => {
  test('keeps bare LinkedIn article links out of company coverage', () => {
    expect(classifyLinkedInPost('www.linkedin.com/pulse/powder...')).toBe('link_only')
    expect(classifyLinkedInPost('https://www.linkedin.com/pulse/example-article')).toBe('link_only')
  })

  test('separates use of LinkedIn as a platform', () => {
    expect(classifyLinkedInPost('I shared my new article on LinkedIn today.')).toBe('platform')
    expect(classifyLinkedInPost('Here is a LinkedIn profile for the new role.')).toBe('platform')
  })

  test('counts clear company news as LinkedIn coverage', () => {
    expect(classifyLinkedInPost('LinkedIn lays off workers as Microsoft cuts jobs.')).toBe('company')
    expect(classifyLinkedInPost('LinkedIn CEO Ryan Roslansky announces a new company policy.')).toBe('company')
  })

  test('leaves ambiguous name matches out of company coverage', () => {
    expect(classifyLinkedInPost('LinkedIn is mentioned in this post.')).toBe('incidental')
  })

  test('uses Bluesky as its own source channel', () => {
    expect(CHANNELS).toContain('bluesky')
    expect(CHANNEL_LABEL.bluesky).toBe('Bluesky')
  })
})
