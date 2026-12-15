// Main address for PRVAIL: https://prvail.khaliffhaned.workers.dev
// This Worker forwards every request to the current app on the Cloudflare Pages project `commet`, so the app, API, D1 data and
// secrets stay in one place. The old domain answers with a permanent redirect to the main address.

const MAIN_ORIGIN = 'https://prvail.khaliffhaned.workers.dev';
const APP_ORIGIN = 'https://commet-148.pages.dev';
const REDIRECT_HOSTS = new Set(['prvail.my', 'www.prvail.my']);

export default {
    async fetch(request) {
        const url = new URL(request.url);

        if (REDIRECT_HOSTS.has(url.hostname)) {
            return Response.redirect(MAIN_ORIGIN + url.pathname + url.search, 308);
        }

        const target = new URL(url.pathname + url.search, APP_ORIGIN);
        const headers = new Headers(request.headers);
        headers.delete('host');

        // The Pages app checks that a live-update request comes from its own host, and verifies bot-check tokens against its
        // host. Present this Worker address as the Pages address for those checks. The app uses APP_ORIGIN for links.
        const origin = headers.get('Origin');
        if (origin) {
            try {
                if (new URL(origin).hostname === url.hostname) headers.set('Origin', APP_ORIGIN);
            } catch { /* keep an unusual Origin as sent */ }
        }

        const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
        const upstream = await fetch(target, {
            method: request.method,
            headers,
            body: hasBody ? request.body : undefined,
            redirect: 'manual',
        });

        // Keep WebSocket upgrades intact (the live-update socket).
        if (upstream.status === 101 || upstream.webSocket) return upstream;

        const res = new Response(upstream.body, upstream);
        // Pages adds noindex on its pages.dev address. The workers.dev address is the main site, so it must be indexable.
        res.headers.delete('x-robots-tag');

        const location = res.headers.get('location');
        if (location) {
            try {
                const loc = new URL(location, target);
                if (loc.hostname === new URL(APP_ORIGIN).hostname) {
                    res.headers.set('location', MAIN_ORIGIN + loc.pathname + loc.search + loc.hash);
                }
            } catch { /* leave an unreadable Location alone */ }
        }
        return res;
    },

    // The old landing Worker had a cron trigger. Keep a no-op handler so the trigger does nothing until it is removed.
    async scheduled() {},
};
