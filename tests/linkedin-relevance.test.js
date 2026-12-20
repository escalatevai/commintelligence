import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLinkedInPost } from '../functions/_lib/linkedin-relevance.js';
import { shapeCandidates } from '../functions/_lib/watchlist.js';

test('LinkedIn company relevance excludes link and platform chatter', () => {
    assert.equal(classifyLinkedInPost('https://www.linkedin.com/posts/example'), 'link_only');
    assert.equal(classifyLinkedInPost('I shared my article on LinkedIn today.'), 'platform');
    assert.equal(classifyLinkedInPost('LinkedIn is mentioned in this post.'), 'incidental');
    assert.equal(classifyLinkedInPost('LinkedIn is trending after Microsoft announced layoffs.'), 'incidental');
    assert.equal(classifyLinkedInPost('My LinkedIn profile was used while Microsoft cut jobs.'), 'platform');
});

test('LinkedIn company events count as relevant coverage', () => {
    assert.equal(classifyLinkedInPost('LinkedIn lays off workers as Microsoft cuts jobs.'), 'company');
    assert.equal(classifyLinkedInPost('LinkedIn CEO Ryan Roslansky announces a new company policy.'), 'company');
    assert.equal(classifyLinkedInPost('The latest layoffs at LinkedIn affect its Singapore office.'), 'company');
});

test('LinkedIn coverage totals keep only company posts and preserve the Bluesky source label', () => {
    const watchlist = { include: ['LinkedIn'], exclude: [], competitors: [] };
    const rows = [
        { id: 'company', title: 'LinkedIn lays off workers', source: 'Bluesky', url: 'https://bsky.app/post/1', publishedAt: 3 },
        { id: 'link', title: 'https://linkedin.com/posts/example', source: 'Bluesky', url: 'https://bsky.app/post/2', publishedAt: 2 },
        { id: 'platform', title: 'I shared my article on LinkedIn today', source: 'Bluesky', url: 'https://bsky.app/post/3', publishedAt: 1 },
    ];
    const coverage = shapeCandidates([], rows, { clientName: 'LinkedIn', watchlist });
    assert.deepEqual(coverage.map((row) => [row.id, row.source]), [['company', 'Bluesky']]);
    assert.deepEqual(coverage.linkedinRelevance, { company: 1, link_only: 1, platform: 1, incidental: 0, capped: false });
});
