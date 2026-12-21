// Scheduled maintenance for the security workspace: a daily backup and a service health check.
// Collection of news, RSS, social posts and marketing jobs has been removed.
import { callCron, jobFor } from './jobs.js';
import { checkSite } from './sitecheck.js';
import { handleEmail } from './email.js';
// Durable Object classes kept from the deployed Worker so its live bindings stay valid.
export { LiveHub } from './hub.js';
export { LiveStream } from './stream.js';

const errorText = (e) => String((e && e.message) || e).slice(0, 300);
const logError = (consoleFn, message, fields = {}) => consoleFn(JSON.stringify({ ...fields, level: consoleFn === console.error ? 'error' : 'warn', message }));

export default {
    // Fires on the schedules in wrangler.jsonc: every five minutes (site check) and once a day (backup).
    async scheduled(controller, env, ctx) {
        if (jobFor(controller) === 'backup') {
            ctx.waitUntil(callCron(env, '/api/cron/backup').then(
                (r) => console.log(JSON.stringify({ level: 'info', message: 'daily backup', result: JSON.stringify(r).slice(0, 300) })),
                (e) => logError(console.error, 'daily backup failed', { error: errorText(e) }),
            ));
            return;
        }
        if (jobFor(controller) === 'site') {
            // Scheduled re-checks of watched pages run on the five-minute tick alongside the site check.
            ctx.waitUntil(callCron(env, '/api/cron/rechecks').then(
                (r) => { if (r && r.changed) console.log(JSON.stringify({ level: 'info', message: 'scheduled re-checks changed', result: r })); },
                (e) => logError(console.warn, 'scheduled re-checks failed', { error: errorText(e) }),
            ));
            ctx.waitUntil(checkSite(env).then(
                (r) => {
                    if (!r.ok) console.error(JSON.stringify({ level: 'error', message: 'site check failed', hosts: r.results.filter((h) => !h.ok), alerted: r.alerted, ...(r.emailError ? { emailError: r.emailError } : {}) }));
                    else if (r.recovered) console.log(JSON.stringify({ level: 'info', message: 'site check recovered' }));
                },
                (e) => logError(console.error, 'site check failed', { error: errorText(e) }),
            ));
        }
    },
    // The deployed Worker is still a consumer of the old commet-tasks queue. Acknowledge and drop any old jobs.
    async queue(batch) { for (const msg of batch.messages) msg.ack(); },
    // No public endpoints.
    async fetch() { return new Response('Not found.', { status: 404 }); },
    // Inbound email handler (Cloudflare Email Routing). Triages and extracts coverage.
    async email(message, env, ctx) {
        ctx.waitUntil(handleEmail(message, env).catch((e) => console.error(JSON.stringify({ level: 'error', message: 'email handling failed', error: String((e && e.message) || e).slice(0, 300) }))));
    },
};
