// Search within cached scraped pages.
// GET /api/scrape-search?q=keyword&limit=20
import { json } from '../_lib/intel.js';

export async function onRequestGet({ request, env, data }) {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim();
    if (!q) return json({ error: 'Enter a search term.' }, 400);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20', 10) || 20, 100);
    try {
        const { results } = await env.DB.prepare(
            'SELECT url, title, description, source, published_at AS publishedAt, fetched_at AS fetchedAt FROM scraped_sources WHERE title LIKE ? OR description LIKE ? OR text LIKE ? ORDER BY fetched_at DESC LIMIT ?'
        ).bind(`%${q}%`, `%${q}%`, `%${q}%`, limit).all();
        return json({ results: results || [], query: q });
    } catch (e) {
        return json({ error: 'Could not search scraped pages.' }, 500);
    }
}