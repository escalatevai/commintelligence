// Scrape history: lists recent scraped pages for this organisation.
// GET /api/scrape-history?limit=20&offset=0
import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';

export async function onRequestGet({ request, env, data }) {
    const orgId = data.auth.org.id;
    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20', 10) || 20, 100);
    const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);
    try {
        const { results } = await env.DB.prepare(
            'SELECT url, title, description, source, published_at AS publishedAt, fetched_at AS fetchedAt FROM scraped_sources ORDER BY fetched_at DESC LIMIT ? OFFSET ?'
        ).bind(limit, offset).all();
        const { results: countResult } = await env.DB.prepare('SELECT COUNT(*) AS total FROM scraped_sources').all();
        const total = countResult && countResult[0] ? countResult[0].total : 0;
        return json({ history: results || [], total, limit, offset });
    } catch (e) {
        return json({ error: 'Could not load scrape history.' }, 500);
    }
}