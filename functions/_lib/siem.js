// SIEM export helpers: turn audit entries into NDJSON or CEF (Common Event Format) lines for a customer's SIEM.
// One line per entry, no customer content beyond the audit fields already stored (values are escaped for CEF).

const cefEscape = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/=/g, '\\=').replace(/[\r\n]+/g, ' ').slice(0, 400);
const extEscape = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/=/g, '\\=').replace(/[\r\n]+/g, ' ').slice(0, 400);

/** One audit row -> one line in CEF:0|PRVAIL|PRVAIL|1.0|<action>|<action>|<severity>|...extensions */
export function toCef(row) {
    const action = cefEscape(row.action || 'audit');
    const severity = /fail|denied|error|deleted|delete/i.test(action) ? 7 : /create|update|grant|rename|login/i.test(action) ? 3 : 5;
    const ms = Number(row.created_at || row.createdAt || 0) * 1000;
    const ext = [
        `rt=${ms}`,
        `cat=${extEscape(row.org_id || row.orgId || '')}`,
        `suser=${extEscape(row.actor || 'system')}`,
        `act=${extEscape(action)}`,
        `outcome=${extEscape(row.outcome || 'success')}`,
        row.target ? `cs1=${extEscape(row.target)}` : null,
        row.detail ? `msg=${extEscape(row.detail)}` : null,
        row.ip ? `src=${extEscape(row.ip)}` : null,
    ].filter(Boolean).join(' ');
    return `CEF:0|PRVAIL|PRVAIL|1.0|${action}|${action}|${severity}|${ext}`;
}

/** Audit rows shaped for export, newest selection first from the query, written oldest first. */
export const shapeAuditRow = (r) => ({
    id: r.id, at: Number(r.created_at || 0), actor: r.actor || 'system', action: r.action,
    target: r.target || null, detail: r.detail || null, ip: r.ip || null,
    userAgent: r.user_agent || null,
});

/** `rows` are audit rows from audit_log (column names as stored). Returns the text body and its content type. */
export function formatSiem(rows, format = 'ndjson') {
    const shaped = (Array.isArray(rows) ? rows : []).map(shapeAuditRow);
    if (format === 'cef') return { body: shaped.map(toCef).join('\n') + (shaped.length ? '\n' : ''), type: 'text/plain; charset=utf-8', format: 'cef' };
    return { body: shaped.map((r) => JSON.stringify(r)).join('\n') + (shaped.length ? '\n' : ''), type: 'application/x-ndjson; charset=utf-8', format: 'ndjson' };
}
