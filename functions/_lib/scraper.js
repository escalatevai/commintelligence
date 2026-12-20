// Page scraper for Claim Check: reads one public web page and caches it in D1 (scraped_sources), keyed by its address.
// The address comes from a user, and the server fetches it, so the same rules as client websites apply (functions/_lib/site.js):
// public http/https addresses only (no IP addresses, local names or unusual ports), redirects followed by hand and re-checked,
// a short timeout, a size cap and HTML only. In addition, robots.txt is honoured, the reader says who it is, social-network
// addresses are refused, and a page that answers with a block or a challenge is left alone: nothing here tries to get around one.
import { SiteError, isPublicHost, extractSignals, readCapped } from './site.js';
import { READER_UA, robotsOk } from './pagereader.js';

export const SCRAPED_CACHE_TTL = 24 * 3600; // seconds; a cached page older than this is read again
const MAX_URL_CHARS = 300;
const MAX_BYTES = 400 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

// Social networks and forums are not scraped: their terms forbid it and the product reads them through official APIs instead.
const SOCIAL_DOMAINS = [
    'facebook.com', 'fb.com', 'fb.me', 'instagram.com', 'threads.net', 'threads.com',
    'twitter.com', 'x.com', 'tiktok.com', 'linkedin.com', 'lnkd.in', 'youtube.com', 'youtu.be',
    'reddit.com', 'redd.it', 'pinterest.com', 'snapchat.com', 't.me', 'telegram.me', 'telegram.org',
    'whatsapp.com', 'wa.me', 'weibo.com', 'xiaohongshu.com', 'vimeo.com', 'mastodon.social', 'bsky.app',
];

/** True when the host is a social network or forum we never scrape (including any sub-domain). */
export function isSocialHost(host) {
    const h = String(host || '').toLowerCase().replace(/\.$/, '');
    return SOCIAL_DOMAINS.some((d) => h === d || h.endsWith('.' + d));
}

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
    if (isSocialHost(host)) return { error: 'Social network posts are not scraped. Add a news page or an official page instead.', code: 'social' };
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

/**
 * Reads one public page, using the scraped_sources cache when it is fresh. Returns { url, title, description, text, source,
 * publishedAt, cached }. Throws SiteError in error cases: invalid, social, blocked, not_found, not_html, unreachable.
 */
export async function scrapePage(env, input, { fetchFn = fetch, now = Math.floor(Date.now() / 1000), ttl = SCRAPED_CACHE_TTL, useCache = true } = {}) {
    const target = scrapeTarget(input);
    if (target.error) throw new SiteError(target.code, target.error);
    const { url, host } = target;

    if (useCache) {
        try {
            const row = await env.DB.prepare(
                'SELECT url, title, description, text, source, published_at AS publishedAt, fetched_at AS fetchedAt FROM scraped_sources WHERE url = ?'
            ).bind(url).first();
            if (row && row.fetchedAt && now - row.fetchedAt < ttl) {
                return { url: row.url, title: row.title, description: row.description, text: row.text, source: row.source, publishedAt: row.publishedAt, cached: true };
            }
        } catch (e) { console.warn('scraped_sources read failed', e && e.message); }
    }

    if (!(await robotsOk(env, url, fetchFn))) throw new SiteError('robots', 'That site does not allow automatic reading of this page.');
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

    return { url, title, description, text: sig.text, source, publishedAt, cached: false };
}
