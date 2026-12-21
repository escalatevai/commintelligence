import { json } from '../_lib/intel.js';
import { requireOwner } from '../_lib/roles.js';
import { formatSiem } from '../_lib/siem.js';

// GET /api/siem?format=ndjson|cef&since=<unix seconds>&limit=1000
// Owner only: this organisation's audit log as NDJSON (one JSON object per line) or CEF lines, for a SIEM to pull.
// `since` returns entries with created_at > since (pass the newest `at` value you received on the next call).
export async function onRequestGet({ request, env, data }) {
    const denied = requireOwner(data);
    if (denied) return denied;
    const orgId = data.auth.org.id;
    const u = new URL(request.url);
    const format = (u.searchParams.get('format') || 'ndjson').toLowerCase();
    if (!['ndjson', 'cef'].includes(format)) return json({ error: 'Format must be ndjson or cef.' }, 400);
    const since = Math.max(0, Math.floor(Number(u.searchParams.get('since')) || 0));
    const limit = Math.min(2000, Math.max(1, Math.floor(Number(u.searchParams.get('limit')) || 1000)));
    const { results } = await env.DB.prepare('SELECT id, actor, action, target, detail, ip, created_at, user_agent FROM audit_log WHERE org_id = ? AND created_at > ? ORDER BY created_at ASC LIMIT ?')
        .bind(orgId, since, limit).all();
    const out = formatSiem(results, format);
    return new Response(out.body, {
        status: 200,
        headers: {
            'Content-Type': out.type,
            'Cache-Control': 'no-store',
            'Content-Disposition': `inline; filename="prvail-audit.${format === 'cef' ? 'cef' : 'ndjson'}"`,
            'X-PRVAIL-Format': out.format,
        },
    });
}
