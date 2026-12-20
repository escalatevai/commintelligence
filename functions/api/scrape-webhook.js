// Scrape webhook: notify an external URL when a scrape completes.
// POST /api/scrape-webhook { url, webhookUrl }
import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';

export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    let b;
    try { b = await request.json(); } catch { return json({ error: 'Body must be JSON.' }, 400); }
    const url = b && b.url;
    const webhookUrl = b && b.webhookUrl;
    if (!url || !webhookUrl) return json({ error: 'url and webhookUrl are required.' }, 400);
    if (!/^https?:\/\//i.test(webhookUrl)) return json({ error: 'webhookUrl must be an http(s) URL.' }, 400);

    // Rate limit: 20 webhook triggers per hour per org.
    if (!(await allowAttempt(env, `scrape-wh:${orgId}`, 20, 3600))) return json({ error: 'Too many webhook triggers. Try again later.' }, 429);

    // Trigger the scrape first.
    const { scrapePage } = await import('../_lib/scraper.js');
    let page;
    try {
        page = await scrapePage(env, url);
    } catch (e) {
        page = { error: e.message || 'Scrape failed', code: e.code || 'failed' };
    }

    // Fire the webhook (best-effort, don't block on failure).
    try {
        await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ event: 'scrape.completed', url, result: page, orgId, ts: Math.floor(Date.now() / 1000) }),
        });
    } catch (e) {
        console.warn('scrape webhook failed', e && e.message);
    }

    return json({ ok: true, result: page });
}