// Scheduled re-checks: watch a public web page and tell the organisation when its text changes.
// Each re-check stores the hash of the page text seen at its last run. A run that finds a different hash marks it changed
// and sends the recheck.changed webhook event (once per change, not once per run).
import { scrapePages, scrapeTarget } from './scraper.js';
import { emit } from './webhooks.js';

export const MAX_RECHECKS = 20;
export const DEFAULT_INTERVAL_HOURS = 24;
export const MIN_INTERVAL_HOURS = 1;
export const MAX_INTERVAL_HOURS = 720; // 30 days

const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Validates a new re-check. Returns { url, label, intervalHours } or { error }. */
export function validateRecheck(input) {
    const b = input && typeof input === 'object' ? input : {};
    const t = scrapeTarget(b.url);
    if (t.error) return { error: t.error };
    const label = clip(b.label, 80) || t.host;
    const hours = b.intervalHours === undefined || b.intervalHours === null || b.intervalHours === '' ? DEFAULT_INTERVAL_HOURS : Number(b.intervalHours);
    if (!Number.isInteger(hours) || hours < MIN_INTERVAL_HOURS || hours > MAX_INTERVAL_HOURS) {
        return { error: `The interval must be a whole number of hours from ${MIN_INTERVAL_HOURS} to ${MAX_INTERVAL_HOURS}.` };
    }
    return { url: t.url, label, intervalHours: hours };
}

/** SHA-256 hex of the normalised page text. Uses Web Crypto (available in Workers and Node 24). */
export async function hashText(text) {
    const norm = String(text ?? '').replace(/\s+/g, ' ').trim();
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Runs one re-check row now. Returns { changed, status, title, hash, error? }.
 * The first successful run stores the hash and never counts as a change.
 */
export async function runOneRecheck(env, row, { fetchFn = fetch, now = Math.floor(Date.now() / 1000), useCache = false } = {}) {
    let page;
    try {
        page = await scrapePages(env, row.url, { maxPages: 1, fetchFn, now, useCache });
    } catch (e) {
        const note = clip((e && e.message) || 'The page could not be read.', 200);
        await env.DB.prepare('UPDATE rechecks SET last_run_at = ?, last_status = ?, last_note = ?, last_changed = 0, next_at = ? WHERE id = ? AND org_id = ?')
            .bind(now, 'error', note, now + row.interval_hours * 3600, row.id, row.org_id).run();
        return { changed: false, status: 'error', error: note };
    }
    const hash = await hashText(page.text || '');
    const changed = !!row.content_hash && row.content_hash !== hash;
    const title = clip(page.title, 200) || null;
    const note = changed ? `Text changed since ${new Date((row.last_run_at || now) * 1000).toISOString().slice(0, 10)}.` : row.content_hash ? 'No change since the last run.' : 'First run: saved as the starting point.';
    await env.DB.prepare('UPDATE rechecks SET last_run_at = ?, last_status = ?, last_note = ?, last_changed = ?, content_hash = ?, title = ?, next_at = ? WHERE id = ? AND org_id = ?')
        .bind(now, 'ok', note, changed ? 1 : 0, hash, title, now + row.interval_hours * 3600, row.id, row.org_id).run();
    return { changed, status: 'ok', title, hash, note };
}

/** Runs every active re-check that is due. Emits recheck.changed when the text changed. */
export async function runDueRechecks(env, { now = Math.floor(Date.now() / 1000), fetchFn = fetch, limit = 20, waitUntil = null } = {}) {
    const { results } = await env.DB.prepare('SELECT * FROM rechecks WHERE active = 1 AND next_at <= ? ORDER BY next_at LIMIT ?').bind(now, limit).all();
    let changedCount = 0, errors = 0;
    for (const row of results) {
        const r = await runOneRecheck(env, row, { fetchFn, now, useCache: false });
        if (r.status === 'error') { errors++; continue; }
        if (r.changed) {
            changedCount++;
            await emit(env, row.org_id, 'recheck.changed', {
                recheck: { id: row.id, label: row.label, url: row.url },
                previousTitle: row.title || null, title: r.title, changedAt: new Date(now * 1000).toISOString(),
            }, { fetchFn, now, waitUntil });
        }
    }
    return { due: results.length, checked: results.length - errors, changed: changedCount, errors };
}
