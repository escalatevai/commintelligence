// Page scraper for Claim Check: reads public web pages and caches them in D1 (scraped_sources), keyed by address.
// The address comes from a user, and the server fetches it, so the same rules as client websites apply (functions/_lib/site.js):
// public http/https addresses only (no IP addresses, local names or unusual ports), redirects followed by hand and re-checked,
// a short timeout, a size cap and HTML only. In addition, robots.txt is honoured, the reader says who it is, and a page that answers with a block or a challenge is left alone: nothing here tries to get around one.
import { SiteError, isPublicHost, extractSignals, readCapped } from './site.js';
import { READER_UA, robotsOk } from './pagereader.js';

export const SCRAPED_CACHE_TTL = 24 * 3600; // seconds; a cached page older than this is read again
export const MAX_PAGES = 5; // upper limit for one multi-page scrape
const MAX_URL_CHARS = 300;
const MAX_BYTES = 400 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 1000;

/** Checks a URL to scrape. Returns { url, host } (fragment removed) or { error, code }. */
export function scrapeTarget(input) {
    let raw = String(input ?? '').trim();
    if (!raw) return { error: 'Enter a web address to scrape, for example https://www.example.com/article.', code: 'invalid' };
    if (raw.length > MAX_URL_CHARS) return { error: 'That web address is too long.', code: 'invalid' };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'https://' + raw.replace(/^\/\//, '');
    if (!/^https?:\/\//i.test(raw)) return { error: 'Use a web address (http or https).', code: 'invalid' };
    let u;
    try { u = new URL(raw); } catch { return { error: 'That is not a valid web address.', code: 'invalid' }; }
    if (u.username || u.password) return { error: 'The web address must not contain a user name or password.', code: 'invalid' };
    if (u.port && u.port !== '80' && u.port !== '443') return { error: 'Use the normal web address without a port number.', code: 'invalid' };
    if (!isPublicHost(u.hostname)) return { error: 'Enter a public web address. Local and internal addresses are not allowed.', code: 'invalid' };
    u.hash = '';
    const host = u.hostname.toLowerCase();
    return { url: u.toString(), host };
}

const blockedHtml = (html) => /cf-chl|captcha|are you human|enable javascript and cookies/i.test(String(html || '').slice(0, 6000));

/** The page's own published time (og:published_time or article:published_time), in Unix seconds, or null. */
function publishedAtOf(html) {
    const tag = String(html || '').match(/<meta\b[^>]*\b(?:property|name)\s*=\s*["'](?:og:published_time|article:published_time)["'][^>]*>/i);
    if (!tag) return null;
    const m = tag[0].match(/\bcontent\s*=\s*["']([^"']+)["']/i);
    if (!m) return null;
    const ms = Date.parse(m[1]);
    return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}

const NEXT_LABEL = /^(next|next page|next\s*[»›>]+|older|older posts|continue|[»›])$/i;
const NEXT_REL = /(^|\s)next(\s|$)/i;

/** Same-host links that point to the next page of a series (rel="next", text "Next", "Older", "›"), in page order. */
export function extractPaginationLinks(html, baseUrl, host) {
    const out = [];
    const source = String(html || '');
    const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = re.exec(source))) {
        const attrs = m[1];
        const href = (attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i) || attrs.match(/\bhref\s*=\s*([^\s>]+)/i) || [])[1];
        if (!href) continue;
        const rel = (attrs.match(/\brel\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
        const aria = (attrs.match(/\baria-label\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
        const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const isNext = NEXT_REL.test(rel) || NEXT_LABEL.test(text) || NEXT_LABEL.test(aria.trim());
        if (!isNext) continue;
        let u;
        try { u = new URL(href, baseUrl); } catch { continue; }
        if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
        if (u.hostname.toLowerCase() !== String(host || '').toLowerCase()) continue;
        u.hash = '';
        const next = u.toString();
        if (next !== baseUrl && !out.includes(next)) out.push(next);
    }
    return out;
}

/** Fetches the page as our reader, re-checking every redirect. Returns the HTML. Throws SiteError. */
async function fetchHtml(url, fetchFn) {
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const check = scrapeTarget(current);
        if (check.error) throw new SiteError(check.code, 'The page redirects somewhere that is not allowed.');
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
        let res;
        try {
            res = await fetchFn(current, { redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': READER_UA, Accept: 'text/html,application/xhtml+xml' } });
        } catch (e) {
            throw new SiteError('unreachable', e && e.name === 'AbortError' ? 'The page took too long to answer.' : 'Could not reach that page.');
        } finally { clearTimeout(timer); }

        if ([301, 302, 303, 307, 308].includes(res.status)) {
            const loc = res.headers.get('Location');
            if (!loc) throw new SiteError('unreachable', 'The page redirected without saying where.');
            try { current = new URL(loc, current).toString(); } catch { throw new SiteError('blocked', 'The page redirects somewhere that is not valid.'); }
            continue;
        }
        if (res.status === 401 || res.status === 403 || res.status === 429) throw new SiteError('blocked', 'The site asked not to be read.');
        if (res.status === 404 || res.status === 410) throw new SiteError('not_found', 'That page was not found.');
        if (!res.ok) throw new SiteError('unreachable', `The site answered with an error (HTTP ${res.status}).`);
        const type = String(res.headers.get('Content-Type') || '').toLowerCase();
        if (!type.includes('text/html') && !type.includes('application/xhtml')) throw new SiteError('not_html', 'That address is not a web page.');
        const html = await readCapped(res, MAX_BYTES);
        if (blockedHtml(html)) throw new SiteError('blocked', 'The site asked not to be read.');
        return html;
    }
    throw new SiteError('unreachable', 'The page redirected too many times.');
}

/** Reads one page and returns { page, links } where links are same-host next-page links (empty for PDFs). */
async function scrapePageOnce(env, url, host, fetchFn, now) {
    // PDF support: if the URL ends with .pdf, fetch and extract text.
    if (url.toLowerCase().endsWith('.pdf')) {
        let pdfText = '';
        let pdfTitle = host;
        try {
            const res = await fetchFn(url, { headers: { 'User-Agent': READER_UA } });
            if (!res.ok) throw new SiteError('unreachable', `The site answered with an error (HTTP ${res.status}).`);
            const buf = await res.arrayBuffer();
            const raw = new TextDecoder('latin1').decode(buf);
            const textMatches = raw.match(/\(([^)]{3,})\)/g) || [];
            pdfText = textMatches.map(m => m.slice(1, -1)).join(' ').replace(/\\[rn]/g, ' ').slice(0, 20000);
            const titleMatch = raw.match(/\/Title\s*\(([^)]+)\)/);
            if (titleMatch) pdfTitle = titleMatch[1];
        } catch (e) {
            if (e instanceof SiteError) throw e;
            throw new SiteError('unreachable', 'Could not read that PDF file.');
        }
        const title = pdfTitle.slice(0, 200);
        const description = pdfText.slice(0, 400);
        const source = host.replace(/^www\d?\./, '');
        try {
            await env.DB.prepare(
                'INSERT INTO scraped_sources (url, title, description, text, source, published_at, fetched_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title = excluded.title, description = excluded.description, text = excluded.text, source = excluded.source, published_at = excluded.published_at, fetched_at = excluded.fetched_at'
            ).bind(url, title, description, pdfText, source, null, now).run();
        } catch (e) { console.warn('scraped_sources write failed', e && e.message); }
        return { page: { url, title, description, text: pdfText, source, publishedAt: null, cached: false }, links: [] };
    }

    const html = await fetchHtml(url, fetchFn);
    const sig = extractSignals(html);
    const title = (sig.title || sig.siteName || host).slice(0, 200);
    const description = (sig.description || sig.headings[0] || '').slice(0, 400);
    const source = host.replace(/^www\d?\./, '');
    const publishedAt = publishedAtOf(html);

    try {
        await env.DB.prepare(
            'INSERT INTO scraped_sources (url, title, description, text, source, published_at, fetched_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title = excluded.title, description = excluded.description, text = excluded.text, source = excluded.source, published_at = excluded.published_at, fetched_at = excluded.fetched_at'
        ).bind(url, title, description, sig.text, source, publishedAt, now).run();
    } catch (e) { console.warn('scraped_sources write failed', e && e.message); }

    return {
        page: { url, title, description, text: sig.text, source, publishedAt, cached: false },
        links: extractPaginationLinks(html, url, host),
    };
}

/** Reads one page: cache check, robots check, retry on transient errors. Returns { page, links }. */
async function scrapePageDetailed(env, input, { fetchFn = fetch, now = Math.floor(Date.now() / 1000), ttl = SCRAPED_CACHE_TTL, useCache = true } = {}) {
    const target = scrapeTarget(input);
    if (target.error) throw new SiteError(target.code, target.error);
    const { url, host } = target;

    if (useCache) {
        try {
            const row = await env.DB.prepare(
                'SELECT url, title, description, text, source, published_at AS publishedAt, fetched_at AS fetchedAt FROM scraped_sources WHERE url = ?'
            ).bind(url).first();
            if (row && row.fetchedAt && now - row.fetchedAt < ttl) {
                return { page: { url: row.url, title: row.title, description: row.description, text: row.text, source: row.source, publishedAt: row.publishedAt, cached: true }, links: [] };
            }
        } catch (e) { console.warn('scraped_sources read failed', e && e.message); }
    }

    if (!(await robotsOk(env, url, fetchFn))) throw new SiteError('robots', 'That site does not allow automatic reading of this page.');

    // Retry with backoff: retry once on transient errors (unreachable, 5xx).
    let lastError = null;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
        try {
            return await scrapePageOnce(env, url, host, fetchFn, now);
        } catch (e) {
            lastError = e;
            if (!(e instanceof SiteError) || e.code !== 'unreachable') break;
        }
    }
    throw lastError;
}

/**
 * Reads one public page, using the scraped_sources cache when it is fresh. Returns { url, title, description, text, source,
 * publishedAt, cached }. Throws SiteError in error cases: invalid, blocked, not_found, not_html, unreachable.
 */
export async function scrapePage(env, input, opts = {}) {
    const { page } = await scrapePageDetailed(env, input, opts);
    return page;
}

/**
 * Reads a page and up to maxPages - 1 more pages linked by "next" links on the same host.
 * Returns { url, title, description, text, source, publishedAt, cached, pages, pageCount } where `text` joins all pages
 * and `pages` lists each page read. Multi-page reads are not cached across calls so that the links are fresh.
 * A failed next page ends the chain early; pages already read are still returned.
 */
export async function scrapePages(env, input, { maxPages = 1, fetchFn = fetch, now = Math.floor(Date.now() / 1000), ttl = SCRAPED_CACHE_TTL, useCache = true } = {}) {
    const wanted = Math.min(Math.max(1, Math.floor(Number(maxPages) || 1)), MAX_PAGES);
    if (wanted <= 1) {
        const page = await scrapePage(env, input, { fetchFn, now, ttl, useCache });
        return { ...page, pages: [page], pageCount: 1 };
    }

    const target = scrapeTarget(input);
    if (target.error) throw new SiteError(target.code, target.error);
    const opts = { fetchFn, now, ttl, useCache: false };

    const visited = new Set([target.url]);
    const first = await scrapePageDetailed(env, target.url, opts);
    const pages = [first.page];
    const queue = [...first.links];

    while (pages.length < wanted && queue.length) {
        const next = queue.shift();
        if (visited.has(next)) continue;
        visited.add(next);
        try {
            const more = await scrapePageDetailed(env, next, opts);
            pages.push(more.page);
            for (const link of more.links) if (!visited.has(link)) queue.push(link);
        } catch (e) {
            console.warn('multi-page scrape stopped', next, (e && e.code) || (e && e.message));
            break;
        }
    }

    const firstPage = pages[0];
    const text = pages.map((p) => p.text || '').filter(Boolean).join('\n\n');
    return { ...firstPage, text, pages, pageCount: pages.length };
}
