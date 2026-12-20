// On-demand page scrape: reads one public web page and caches it in scraped_sources.
// GET  /api/scrape?url=...    -> { url, title, description, text, source, publishedAt, cached }
// POST /api/scrape { url }    -> the same
// Public addresses only; robots.txt is honoured; social-network addresses are refused. See functions/_lib/scraper.js.
import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';
import { SiteError } from '../_lib/site.js';
import { scrapePage } from '../_lib/scraper.js';

const PER_ORG_PER_HOUR = 60;
const TOO_MANY = { error: 'Too many page reads in a short time. Try again later.', code: 'rate_limited' };

async function scrapeAndReply(env, url, orgId) {
    try {
        const page = await scrapePage(env, url);
        // Include remaining quota in the response.
        let remaining = null;
        try {
            const now = Math.floor(Date.now() / 1000);
            const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM auth_attempts WHERE key = ? AND ts > ?').bind(`scrape-h:${orgId}`, now - 3600).first();
            remaining = Math.max(0, 60 - (n || 0));
        } catch {}
        return json({ ...page, remaining }, 200, { 'Cache-Control': 'no-store' });
    } catch (e) {
        if (e instanceof SiteError) {
            // invalid and social are problems with the address the person typed (400); the rest are the site's answer (422).
            const status = e.code === 'invalid' || e.code === 'social' ? 400 : 422;
            return json({ error: e.message, code: e.code }, status);
        }
        console.error('scrape failed', e && e.message, e && e.code);
        return json({ error: e.message || 'Could not read that page.', code: e && e.code || 'failed' }, 500);
    }
}

export async function onRequestGet({ request, env, data }) {
    const orgId = data.auth.org.id;
    if (!(await allowAttempt(env, `scrape-h:${orgId}`, PER_ORG_PER_HOUR, 3600))) return json(TOO_MANY, 429);
    return scrapeAndReply(env, new URL(request.url).searchParams.get('url'), orgId);
}

export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    let b;
    try { b = await request.json(); } catch { return json({ error: 'Body must be JSON.' }, 400); }
    if (!(await allowAttempt(env, `scrape-h:${orgId}`, PER_ORG_PER_HOUR, 3600))) return json(TOO_MANY, 429);
    return scrapeAndReply(env, b && b.url, orgId);
}