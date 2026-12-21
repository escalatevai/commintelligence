import { MARKDOWN_FOR, estimateTokens, prefersMarkdown } from './_lib/negotiate.js';

// A missing file under the app asset folder must not fall back to the app HTML. The host answers unknown paths with the
// app page (status 200) and caches it for 4 hours. A browser that asks for an old bundle would cache that HTML as a script.
// This route returns a plain 404 with no-store instead. Existing asset files pass through unchanged.
const ASSET_PREFIX = '/workspace/assets/';

function isAssetMissResponse(res) {
    if (res.status === 404 || res.status === 410) return true;
    return (res.headers.get('Content-Type') || '').toLowerCase().startsWith('text/html');
}

// Markdown for Agents. Only the public pages listed in public/_routes.json reach this function; everything else is served as static
// files without invoking it. A request with "Accept: text/markdown" gets the page as Markdown; every other request gets the HTML
// page exactly as before. Both answers say "Vary: Accept" so caches keep the two apart.
export async function onRequest({ request, env, next }) {
    const url = new URL(request.url);

    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith(ASSET_PREFIX)) {
        const res = await next();
        if (!isAssetMissResponse(res)) return res;
        return new Response(request.method === 'HEAD' ? null : 'Not found', {
            status: 404,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
            },
        });
    }
    const mdPath = MARKDOWN_FOR[url.pathname];
    if (!mdPath || (request.method !== 'GET' && request.method !== 'HEAD')) return next();

    if (!prefersMarkdown(request.headers.get('Accept'))) {
        const res = await next();
        const out = new Response(res.body, res);
        out.headers.append('Vary', 'Accept');
        return out;
    }

    const asset = await env.ASSETS.fetch(new URL(mdPath, url));
    if (!asset.ok) return next(); // no Markdown file: fall back to the HTML page
    const text = await asset.text();
    return new Response(request.method === 'HEAD' ? null : text, {
        status: 200,
        headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Vary': 'Accept',
            'Cache-Control': 'public, max-age=3600',
            'X-Content-Type-Options': 'nosniff',
            'x-markdown-tokens': String(estimateTokens(text)),
            'Content-Signal': 'ai-train=no, search=yes, ai-input=yes',
        },
    });
}
