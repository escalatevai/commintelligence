import { json } from '../_lib/intel.js';
import { requireOwner } from '../_lib/roles.js';
import { auditAs } from '../_lib/audit.js';
import { RETENTION, ORG_LIMITS, getOrgRetention } from '../_lib/retention.js';

// GET /api/retention -> { defaults, limits, current: { auditDays, visionDays, webhookDays, custom } }
// PUT /api/retention { auditDays, visionDays, webhookDays } -> owner only: set this organisation's own retention periods.
// DELETE /api/retention -> owner only: go back to the platform defaults.
// Ranges are bounded so a typo cannot erase everything or keep data forever. Audit entries cannot go below 30 days.
const DEFAULTS = { auditDays: RETENTION.auditLogDays, visionDays: RETENTION.visionAnalysesDays, webhookDays: RETENTION.webhookDeliveriesDays };

export async function onRequestGet({ env, data }) {
    const orgId = data.auth.org.id;
    const row = await getOrgRetention(env, orgId);
    const current = row
        ? { auditDays: row.audit_days, visionDays: row.vision_days, webhookDays: row.webhook_days, custom: true }
        : { auditDays: DEFAULTS.auditDays, visionDays: DEFAULTS.visionDays, webhookDays: DEFAULTS.webhookDays, custom: false };
    return json({ defaults: DEFAULTS, limits: ORG_LIMITS, current }, 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestPut({ request, env, data }) {
    const denied = requireOwner(data);
    if (denied) return denied;
    let b; try { b = await request.json(); } catch { return json({ error: 'Body must be JSON.' }, 400); }
    const values = { auditDays: Number(b.auditDays), visionDays: Number(b.visionDays), webhookDays: Number(b.webhookDays) };
    for (const [key, range] of Object.entries(ORG_LIMITS)) {
        if (!Number.isInteger(values[key]) || values[key] < range[0] || values[key] > range[1]) {
            return json({ error: `${key} must be a whole number from ${range[0]} to ${range[1]}.` }, 400);
        }
    }
    const orgId = data.auth.org.id;
    await env.DB.prepare('INSERT INTO org_retention (org_id, audit_days, vision_days, webhook_days, updated_by, updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(org_id) DO UPDATE SET audit_days = excluded.audit_days, vision_days = excluded.vision_days, webhook_days = excluded.webhook_days, updated_by = excluded.updated_by, updated_at = excluded.updated_at')
        .bind(orgId, values.auditDays, values.visionDays, values.webhookDays, data.auth.user.id, Math.floor(Date.now() / 1000)).run();
    await auditAs(env, data, request, 'retention.update', orgId, `audit ${values.auditDays}d, vision ${values.visionDays}d, webhook ${values.webhookDays}d`);
    return json({ ok: true, current: { ...values, custom: true } });
}

export async function onRequestDelete({ request, env, data }) {
    const denied = requireOwner(data);
    if (denied) return denied;
    const orgId = data.auth.org.id;
    await env.DB.prepare('DELETE FROM org_retention WHERE org_id = ?').bind(orgId).run();
    await auditAs(env, data, request, 'retention.reset', orgId, 'back to platform defaults');
    return json({ ok: true, current: { ...DEFAULTS, custom: false } });
}
