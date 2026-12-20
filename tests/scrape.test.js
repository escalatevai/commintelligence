import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeEnv, signUp, load } from './helpers.js';

const ARTICLE_URL = 'https://www.bernama.com/en/news/fuel-subsidy';
const ARTICLE_HTML = '<!doctype html><html><head><title>Fuel subsidy story | Bernama</title>'
    + '<meta name="description" content="Malaysia keeps fuel subsidies in 2027.">'
    + '<meta property="article:published_time" content="2026-12-01T08:00:00Z">'
    + '</head><body><h1>Fuel subsidy story</h1><p>Malaysia will keep fuel subsidies in 2027, the ministry said.</p></body></html>';

const page = (body, { status = 200, type = 'text/html; charset=utf-8' } = {}) => new Response(body, { status, headers: { 'Content-Type': type } });

/** Replaces global fetch for one test with a small route table; /robots.txt answers 404 unless listed. Returns the call log. */
function mockFetch(routes) {
    const real = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
        const u = String(url);
        calls.push({ url: u, ua: init && init.headers && init.headers['User-Agent'] });
        if (routes[u]) { const r = routes[u]; return typeof r === 'function' ? r() : r; }
        if (u.endsWith('/robots.txt')) return new Response('', { status: 404 });
        throw new Error('unexpected fetch ' + u);
    };
    return { calls, restore: () => { globalThis.fetch = real; } };
}

test('scraper: refuses addresses that are not public', async () => {
    const { scrapeTarget } = await load('functions/_lib/scraper.js');
    assert.deepEqual(scrapeTarget('https://www.bernama.com/en/news/fuel-subsidy?x=1#top'), { url: 'https://www.bernama.com/en/news/fuel-subsidy?x=1', host: 'www.bernama.com' });
    assert.equal(scrapeTarget('not a url').error !== undefined, true);
    assert.equal(scrapeTarget('').code, 'invalid');
    for (const bad of ['https://127.0.0.1/admin', 'http://localhost:8787/', 'https://169.254.169.254/latest/meta-data', 'ftp://example.com/a', 'https://user:pass@example.com/', 'https://example.com:8080/']) {
        assert.ok(scrapeTarget(bad).error, bad);
    }
});

test('scrape endpoint: needs a session, checks the address, reads the page once and caches it in scraped_sources', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Scrape Agency' });
    assert.equal((await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(ARTICLE_URL) })).status, 401);

    const bad = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent('https://127.0.0.1/x'), cookie: u.cookie });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.code, 'invalid');

    const m = mockFetch({ [ARTICLE_URL]: () => page(ARTICLE_HTML) });
    try {
        const first = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(ARTICLE_URL), cookie: u.cookie });
        assert.equal(first.status, 200);
        assert.equal(first.body.title, 'Fuel subsidy story | Bernama');
        assert.equal(first.body.description, 'Malaysia keeps fuel subsidies in 2027.');
        assert.equal(first.body.source, 'bernama.com');
        assert.match(first.body.text, /keep fuel subsidies/);
        assert.equal(first.body.cached, false);
        assert.equal(first.body.publishedAt, Math.floor(Date.parse('2026-12-01T08:00:00Z') / 1000));
        assert.ok(m.calls.some((c) => c.url === ARTICLE_URL && /PRVAiL-PageReader/.test(c.ua)), 'the reader says who it is');

        const row = env.sql.prepare('SELECT * FROM scraped_sources WHERE url = ?').get(ARTICLE_URL);
        assert.equal(row.title, 'Fuel subsidy story | Bernama');
        assert.equal(row.source, 'bernama.com');

        const pageCalls = () => m.calls.filter((c) => c.url === ARTICLE_URL).length;
        assert.equal(pageCalls(), 1);
        const second = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(ARTICLE_URL), cookie: u.cookie });
        assert.equal(second.status, 200);
        assert.equal(second.body.cached, true);
        assert.equal(pageCalls(), 1, 'a cached page is not fetched again');

        // POST works too, and is audited as a change.
        const posted = await api(env, 'scrape', 'POST', { cookie: u.cookie, body: { url: ARTICLE_URL } });
        assert.equal(posted.status, 200);
        assert.equal(posted.body.cached, true);
        const audit = env.sql.prepare("SELECT detail FROM audit_log WHERE org_id = ? AND action = 'scrape.create'").all(u.org.id);
        assert.equal(audit.length, 1);
    } finally { m.restore(); }
});

test('scrape endpoint: leaves robots-disallowed, blocked and non-HTML pages alone', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Cautious Agency' });
    const secretUrl = 'https://example.com/private/page';
    const captchaUrl = 'https://example.com/captcha';
    const jsonUrl = 'https://example.com/data.json';
    const m = mockFetch({
        'https://example.com/robots.txt': () => new Response('User-agent: *\nDisallow: /private', { status: 200, headers: { 'Content-Type': 'text/plain' } }),
        [secretUrl]: () => page('<p>should not be read</p>'),
        [captchaUrl]: () => page('<html><body>Please complete the captcha to continue</body></html>'),
        [jsonUrl]: () => page('{"a":1}', { type: 'application/json' }),
    });
    try {
        const robots = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(secretUrl), cookie: u.cookie });
        assert.equal(robots.status, 422);
        assert.equal(robots.body.code, 'robots');
        assert.ok(!m.calls.some((c) => c.url === secretUrl), 'a robots-disallowed URL is not fetched');

        const captcha = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(captchaUrl), cookie: u.cookie });
        assert.equal(captcha.status, 422);
        assert.equal(captcha.body.code, 'blocked');

        const json = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(jsonUrl), cookie: u.cookie });
        assert.equal(json.status, 422);
        assert.equal(json.body.code, 'not_html');

        assert.equal(env.sql.prepare('SELECT COUNT(*) AS n FROM scraped_sources').get().n, 0, 'failed reads are not cached');
    } finally { m.restore(); }
});

test('claim check: URLs in the request are scraped, scored and stored with the claim check', async () => {
    const prompts = [];
    const env = makeEnv({
        extra: { CACHE: undefined },
        ai: { run: async (_model, input) => { prompts.push(JSON.stringify(input)); return { response: JSON.stringify({ verdict: 'Supported', confidence: 'high', reasoning: 'The page confirms it.', risk: 'Low', riskReason: '', supporting: [1], contradicting: [] }) }; } },
    });
    const u = await signUp(env, { orgName: 'Checker Agency' });
    const m = mockFetch({ [ARTICLE_URL]: () => page(ARTICLE_HTML) });
    try {
        const claim = 'Malaysia will keep fuel subsidies in 2027.';
        const r = await api(env, 'claim', 'POST', { cookie: u.cookie, body: { claim, urls: [ARTICLE_URL] } });
        assert.equal(r.status, 200);
        assert.equal(r.body.verdict, 'Supported');
        assert.equal(r.body.evidence.length, 1, 'the scraped page is evidence');
        assert.equal(r.body.evidence[0].title, 'Fuel subsidy story | Bernama');
        assert.equal(r.body.evidence[0].source, 'bernama.com');
        assert.equal(r.body.evidence[0].credibility, r.body.evidence[0].credibility | 0);
        assert.ok(r.body.evidence[0].credibility > 0 && r.body.evidence[0].credibility <= 100);
        assert.deepEqual(r.body.supporting, [1]);

        const prompt = prompts.map((p) => JSON.parse(p).messages.map((x) => x.content).join('\n')).join('\n');
        assert.match(prompt, /Scraped sources from the links provided/);
        assert.match(prompt, /Excerpt:.*keep fuel subsidies/);

        const stored = env.sql.prepare('SELECT evidence_json, corpus_articles FROM claim_checks WHERE org_id = ? ORDER BY created_at DESC').get(u.org.id);
        const evidence = JSON.parse(stored.evidence_json);
        assert.equal(evidence.length, 1);
        assert.equal(evidence[0].url, ARTICLE_URL);
        assert.equal(stored.corpus_articles, 1);
        const row = env.sql.prepare('SELECT title FROM scraped_sources WHERE url = ?').get(ARTICLE_URL);
        assert.equal(row.title, 'Fuel subsidy story | Bernama');
    } finally { m.restore(); }
});

test('claim check: an unreadable link does not stop the check', async () => {
    let calls = 0;
    const env = makeEnv({
        extra: { CACHE: undefined },
        ai: { run: async () => { calls++; throw new Error('AI is down'); } },
    });
    const u = await signUp(env, { orgName: 'Resilient Agency' });
    const m = mockFetch({ 'https://example.com/gone': () => page('nope', { status: 404 }) });
    try {
        const r = await api(env, 'claim', 'POST', { cookie: u.cookie, body: { claim: 'A claim with a dead link.', urls: ['https://example.com/gone'] } });
        assert.equal(r.status, 200);
        assert.equal(r.body.verdict, 'Unverified');
        assert.deepEqual(r.body.evidence, []);
        assert.ok(calls >= 1);
        const stored = env.sql.prepare('SELECT evidence_json FROM claim_checks WHERE org_id = ? ORDER BY created_at DESC').get(u.org.id);
        assert.equal(stored.evidence_json, '[]');
    } finally { m.restore(); }
});

test('scrape endpoint: POST refuses unsafe addresses without fetching', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Post Guard Agency' });
    const m = mockFetch({});
    try {
        const unsafe = await api(env, 'scrape', 'POST', { cookie: u.cookie, body: { url: 'https://127.0.0.1/x' } });
        assert.equal(unsafe.status, 400);
        assert.equal(unsafe.body.code, 'invalid');
        const local = await api(env, 'scrape', 'POST', { cookie: u.cookie, body: { url: 'http://localhost:8080/x' } });
        assert.equal(local.status, 400);
        assert.equal(local.body.code, 'invalid');
        assert.equal(m.calls.length, 0, 'nothing is fetched for refused addresses');
    } finally { m.restore(); }
});

test('claim check: an unsafe link is skipped like a social one', async () => {
    const prompts = [];
    const env = makeEnv({
        extra: { CACHE: undefined },
        ai: { run: async (_model, input) => { prompts.push(JSON.stringify(input)); return { response: JSON.stringify({ verdict: 'Supported', confidence: 'high', reasoning: 'The page confirms it.', risk: 'Low', riskReason: '', supporting: [1], contradicting: [] }) }; } },
    });
    const u = await signUp(env, { orgName: 'Unsafe Skip Agency' });
    const m = mockFetch({ [ARTICLE_URL]: () => page(ARTICLE_HTML) });
    try {
        const r = await api(env, 'claim', 'POST', { cookie: u.cookie, body: { claim: 'Malaysia will keep fuel subsidies in 2027.', urls: [ARTICLE_URL, 'http://localhost/x', 'https://127.0.0.1/y'] } });
        assert.equal(r.status, 200);
        assert.equal(r.body.verdict, 'Supported');
        assert.equal(r.body.evidence.length, 1, 'only the readable page is evidence; unsafe links are skipped');
        assert.equal(r.body.evidence[0].title, 'Fuel subsidy story | Bernama');
        assert.ok(!m.calls.some((c) => /localhost|127\.0\.0\.1/.test(c.url)), 'unsafe addresses are not fetched');
        const stored = env.sql.prepare('SELECT evidence_json FROM claim_checks WHERE org_id = ? ORDER BY created_at DESC').get(u.org.id);
        assert.equal(JSON.parse(stored.evidence_json).length, 1);
    } finally { m.restore(); }
});

test('scrape endpoint: a redirect to an unsafe host is rejected', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Redirect Guard Agency' });
    const unsafeStart = 'https://example.com/to-unsafe';
    const m = mockFetch({
        [unsafeStart]: () => new Response('', { status: 302, headers: { Location: 'https://127.0.0.1/secret' } }),
    });
    try {
        const unsafe = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(unsafeStart), cookie: u.cookie });
        assert.equal(unsafe.status, 400, 'unsafe redirect target makes the read fail');
        assert.equal(unsafe.body.code, 'invalid');

        assert.ok(!m.calls.some((c) => c.url === 'https://127.0.0.1/secret'), 'the unsafe redirect target is never fetched');
    } finally { m.restore(); }
});

const pagedHtml = (n, next) => '<!doctype html><html><head><title>Story page ' + n + '</title></head><body><h1>Story page ' + n + '</h1>'
    + '<p>Body text of page ' + n + '.</p>'
    + (next ? '<a rel="next" href="' + next + '">Next</a>' : '') + '</body></html>';

test('scrape endpoint: pages option follows next links on the same host up to the limit', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Multi Page Agency' });
    const p1 = 'https://example.com/news/story';
    const p2 = 'https://example.com/news/story?page=2';
    const p3 = 'https://example.com/news/story?page=3';
    const p4 = 'https://example.com/news/story?page=4';
    const m = mockFetch({
        [p1]: () => page(pagedHtml(1, p2)),
        [p2]: () => page(pagedHtml(2, p3)),
        [p3]: () => page(pagedHtml(3, p4)),
        [p4]: () => page(pagedHtml(4, null)),
    });
    try {
        const r = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(p1) + '&pages=3', cookie: u.cookie });
        assert.equal(r.status, 200);
        assert.equal(r.body.pageCount, 3);
        assert.deepEqual(r.body.pages.map((p) => p.url), [p1, p2, p3]);
        assert.equal(r.body.title, 'Story page 1');
        assert.match(r.body.text, /page 1/);
        assert.match(r.body.text, /page 2/);
        assert.match(r.body.text, /page 3/);
        assert.doesNotMatch(r.body.text, /page 4/);
        assert.ok(!m.calls.some((c) => c.url === p4), 'the page after the limit is not fetched');
        assert.equal(env.sql.prepare('SELECT COUNT(*) AS n FROM scraped_sources').get().n, 3, 'each page is cached');

        // POST accepts pages too.
        const posted = await api(env, 'scrape', 'POST', { cookie: u.cookie, body: { url: p1, pages: 2 } });
        assert.equal(posted.status, 200);
        assert.equal(posted.body.pageCount, 2);
    } finally { m.restore(); }
});

test('scrape endpoint: default pages is 1 and a bad pages value is refused', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Page Limit Agency' });
    const p1 = 'https://example.com/news/story';
    const p2 = 'https://example.com/news/story?page=2';
    const m = mockFetch({ [p1]: () => page(pagedHtml(1, p2)), [p2]: () => page(pagedHtml(2, null)) });
    try {
        const one = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(p1), cookie: u.cookie });
        assert.equal(one.status, 200);
        assert.equal(one.body.pageCount, 1);
        assert.ok(!m.calls.some((c) => c.url === p2), 'next page is not fetched when pages is not set');

        for (const bad of ['0', '6', 'abc', '1.5']) {
            const r = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(p1) + '&pages=' + bad, cookie: u.cookie });
            assert.equal(r.status, 400, bad);
            assert.equal(r.body.code, 'invalid', bad);
        }
        const badPost = await api(env, 'scrape', 'POST', { cookie: u.cookie, body: { url: p1, pages: 10 } });
        assert.equal(badPost.status, 400);
        assert.equal(badPost.body.code, 'invalid');
    } finally { m.restore(); }
});

test('scrape endpoint: a next link to another host is ignored', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Host Guard Agency' });
    const p1 = 'https://example.com/news/story';
    const otherHost = 'https://other.example.net/news/story?page=2';
    const m = mockFetch({ [p1]: () => page(pagedHtml(1, otherHost)) });
    try {
        const r = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(p1) + '&pages=3', cookie: u.cookie });
        assert.equal(r.status, 200);
        assert.equal(r.body.pageCount, 1);
        assert.ok(!m.calls.some((c) => c.url === otherHost), 'links on another host are never followed');
    } finally { m.restore(); }
});

test('scrape endpoint: a failed next page ends the chain and keeps the pages already read', async () => {
    const env = makeEnv({ extra: { CACHE: undefined } });
    const u = await signUp(env, { orgName: 'Broken Chain Agency' });
    const p1 = 'https://example.com/news/story';
    const p2 = 'https://example.com/news/story?page=2';
    const m = mockFetch({
        [p1]: () => page(pagedHtml(1, p2)),
        [p2]: () => page('not found', { status: 404 }),
    });
    try {
        const r = await api(env, 'scrape', 'GET', { qs: '?url=' + encodeURIComponent(p1) + '&pages=3', cookie: u.cookie });
        assert.equal(r.status, 200);
        assert.equal(r.body.pageCount, 1);
        assert.equal(r.body.title, 'Story page 1');
    } finally { m.restore(); }
});
