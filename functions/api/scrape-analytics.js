// Scrape analytics: basic stats about scraping activity.
// GET /api/scrape-analytics
import { json } from '../_lib/intel.js';

export async function onRequestGet({ request, env, data }) {
    const orgId = data.auth.org.id;
    try {
        const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM scraped_sources').first();
        const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM scraped_sources WHERE fetched_at > ?').bind(Math.floor(Date.now() / 1000) - 86400).first();
        const cached = await env.DB.prepare('SELECT COUNT(*) AS n FROM scraped_sources WHERE fetched_at > ?').bind(Math.floor(Date.now() / 1000) - 3600).first();
        return json({
            totalScraped: total ? total.n : 0,
            scrapedLast24h: recent ? recent.n : 0,
            scrapedLastHour: cached ? cached.n : 0,
        });
    } catch (e) {
        return json({ error: 'Could not load analytics.' }, 500);
    }
}