import { json } from '../../_lib/intel.js';
import { runDueRechecks } from '../../_lib/rechecks.js';

// POST /api/cron/rechecks   (header X-Cron-Secret)
// Runs the scheduled re-checks that are due and sends recheck.changed webhooks when a watched page's text changed.
export async function onRequestPost({ env }) {
    return json({ ok: true, ...(await runDueRechecks(env)) });
}
