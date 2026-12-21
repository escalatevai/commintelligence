import { json } from '../_lib/intel.js';
import { auditAs } from '../_lib/audit.js';
import { allowAttempt } from '../_lib/auth.js';
import { MAX_RECHECKS, validateRecheck, runOneRecheck } from '../_lib/rechecks.js';

const shape = (r) => ({
    id: r.id, url: r.url, label: r.label, intervalHours: r.interval_hours, active: !!r.active,
    nextAt: r.next_at, lastRunAt: r.last_run_at, lastStatus: r.last_status, lastChanged: !!r.last_changed, lastNote: r.last_note,
    title: r.title, createdAt: r.created_at,
});

// GET    /api/rechecks            -> { rechecks, limit }
// POST   /api/rechecks { url, label?, intervalHours? } -> create a scheduled re-check; runs the first read now
// POST   /api/rechecks?id=...     -> run this re-check now
// PATCH  /api/rechecks?id=... { active?, intervalHours?, label? } -> change it
// DELETE /api/rechecks?id=...     -> remove it
// A re-check reads a public page on its interval, stores a hash of its text, and marks it changed when the text differs.
export async function onRequestGet({ env, data }) {
    const orgId = data.auth.org.id;
    const { results } = await env.DB.prepare('SELECT * FROM rechecks WHERE org_id = ? ORDER BY created_at DESC LIMIT 100').bind(orgId).all();
    return json({ rechecks: results.map(shape), limit: MAX_RECHECKS, minIntervalHours: 1, maxIntervalHours: 720 }, 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    const id = new URL(request.url).searchParams.get('id');
    if (id) {
        const row = await env.DB.prepare('SELECT * FROM rechecks WHERE id = ? AND org_id = ?').bind(id, orgId).first();
        if (!row) return json({ error: 'Not found.' }, 404);
        if (!(await allowAttempt(env, `recheck-run:${orgId}`, 30, 3600))) return json({ error: 'Too many re-checks in a short time. Try again later.' }, 429);
        const r = await runOneRecheck(env, row, { useCache: false });
        const fresh = await env.DB.prepare('SELECT * FROM rechecks WHERE id = ? AND org_id = ?').bind(id, orgId).first();
        return json({ ok: r.status === 'ok', ...r, recheck: shape(fresh) }, r.status === 'ok' ? 200 : 502);
    }
    let b; try { b = await request.json(); } catch { return json({ error: 'Body must be JSON.' }, 400); }
    const v = validateRecheck(b);
    if (v.error) return json({ error: v.error }, 400);
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM rechecks WHERE org_id = ?').bind(orgId).first();
    if (count.n >= MAX_RECHECKS) return json({ error: `Limit of ${MAX_RECHECKS} re-checks reached.` }, 400);
    const dup = await env.DB.prepare('SELECT id FROM rechecks WHERE org_id = ? AND url = ?').bind(orgId, v.url).first();
    if (dup) return json({ error: 'You already watch that address.' }, 409);
    if (!(await allowAttempt(env, `recheck-new:${orgId}`, 20, 3600))) return json({ error: 'Too many new re-checks in a short time. Try again later.' }, 429);
    const now = Math.floor(Date.now() / 1000), rid = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO rechecks (id, org_id, url, label, interval_hours, active, next_at, created_by, created_at) VALUES (?,?,?,?,?,1,?,?,?)')
        .bind(rid, orgId, v.url, v.label, v.intervalHours, now, data.auth.user.id, now).run();
    const row = await env.DB.prepare('SELECT * FROM rechecks WHERE id = ? AND org_id = ?').bind(rid, orgId).first();
    const first = await runOneRecheck(env, row, { useCache: false });
    const fresh = await env.DB.prepare('SELECT * FROM rechecks WHERE id = ? AND org_id = ?').bind(rid, orgId).first();
    await auditAs(env, data, request, 'recheck.create', rid, v.url);
    return json({ ok: true, id: rid, firstRun: first.status === 'ok' ? 'ok' : first.error || 'error', recheck: shape(fresh) });
}

export async function onRequestPatch({ request, env, data }) {
    const orgId = data.auth.org.id;
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return json({ error: 'Missing id.' }, 400);
    let b; try { b = await request.json(); } catch { return json({ error: 'Body must be JSON.' }, 400); }
    const row = await env.DB.prepare('SELECT * FROM rechecks WHERE id = ? AND org_id = ?').bind(id, orgId).first();
    if (!row) return json({ error: 'Not found.' }, 404);
    let active = row.active, interval = row.interval_hours, label = row.label;
    if (b.active !== undefined) active = b.active ? 1 : 0;
    if (b.intervalHours !== undefined) {
        const h = Number(b.intervalHours);
        if (!Number.isInteger(h) || h < 1 || h > 720) return json({ error: 'The interval must be a whole number of hours from 1 to 720.' }, 400);
        interval = h;
    }
    if (b.label !== undefined) label = String(b.label ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || row.label;
    await env.DB.prepare('UPDATE rechecks SET active = ?, interval_hours = ?, label = ? WHERE id = ? AND org_id = ?').bind(active, interval, label, id, orgId).run();
    await auditAs(env, data, request, active ? 'recheck.update' : 'recheck.pause', id, `${interval}h`);
    return json({ ok: true });
}

export async function onRequestDelete({ request, env, data }) {
    const orgId = data.auth.org.id;
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return json({ error: 'Missing id.' }, 400);
    const row = await env.DB.prepare('SELECT id, url FROM rechecks WHERE id = ? AND org_id = ?').bind(id, orgId).first();
    if (!row) return json({ error: 'Not found.' }, 404);
    await env.DB.prepare('DELETE FROM rechecks WHERE id = ? AND org_id = ?').bind(id, orgId).run();
    await auditAs(env, data, request, 'recheck.delete', id, row.url);
    return json({ ok: true });
}
