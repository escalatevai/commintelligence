// Checks that the public site works on prvail.my: the apex serves the app (HTTP 200) and www.prvail.my
// redirects to it with a 308. The one-minute trigger in index.js calls this. When a check fails, the Worker
// emails ALERT_EMAIL at once, repeats the alert at most every six hours while it stays broken, and emails again when it recovers.

export const PUBLIC_ORIGIN = 'https://prvail.my';
export const HOSTS = ['prvail.my', 'www.prvail.my'];
const STATE_KEY = 'sitecheck:state';
const REALERT_MS = 6 * 60 * 60 * 1000;

/** True when the answer is a 308 redirect to the root of the public address. */
export function redirectIsGood(status, location) {
    if (status !== 308 || !location) return false;
    try {
        const u = new URL(location);
        return u.origin === PUBLIC_ORIGIN && u.pathname === '/' && !u.search && !u.hash;
    } catch { return false; }
}

/** True when the apex answers with the app page. */
export function appIsGood(status) { return status === 200; }

const expectedFor = (host) => (host === 'prvail.my' ? 'HTTP 200 (the app)' : `HTTP 308 with Location ${PUBLIC_ORIGIN}/`);

async function checkHost(host, fetchFn) {
    const expected = expectedFor(host);
    try {
        const res = await fetchFn(`https://${host}/`, { method: 'GET', redirect: 'manual' });
        const location = res.headers.get('location') || '';
        const ok = host === 'prvail.my' ? appIsGood(res.status) : redirectIsGood(res.status, location);
        return { host, ok, status: res.status, location: location.slice(0, 200), expected };
    } catch (e) {
        return { host, ok: false, status: 0, location: '', expected, error: String((e && e.message) || e).slice(0, 200) };
    }
}

const readState = async (env) => {
    try { return (env.CACHE && (await env.CACHE.get(STATE_KEY, 'json'))) || null; } catch { return null; }
};

const writeState = async (env, state) => {
    try { if (env.CACHE) await env.CACHE.put(STATE_KEY, JSON.stringify(state)); } catch { /* the next run still checks */ }
};

const describe = (r) => `${r.host}: got ${r.status ? `HTTP ${r.status}` : 'no answer'}${r.location ? ` with Location ${r.location}` : ''}${r.error ? ` (${r.error})` : ''} (expected ${r.expected})`;

function alertMessage(failed, when) {
    return {
        subject: '[PRVAiL] prvail.my is not serving the app',
        text: [
            'The public site is not answering as expected.',
            '',
            ...failed.map(describe),
            '',
            `Checked at ${new Date(when).toISOString()} (UTC).`,
            '',
            'Fix: redeploy the gateway Worker (it is named prvail): cd gateway && npx wrangler deploy',
            'Also check that the routes prvail.my/* and www.prvail.my/* exist on the prvail Worker.',
        ].join('\n'),
    };
}

async function sendAlert(env, message) {
    if (!env.EMAIL || typeof env.EMAIL.send !== 'function' || !env.EMAIL_FROM || !env.ALERT_EMAIL) return { sent: false, reason: 'not_configured' };
    try {
        await env.EMAIL.send({ to: env.ALERT_EMAIL, from: env.EMAIL_FROM, subject: message.subject, text: message.text });
        return { sent: true };
    } catch (e) {
        return { sent: false, reason: String((e && e.message) || e).slice(0, 200) };
    }
}

/**
 * Checks both hosts and sends an email alert when one fails. `alerted` is true only when an alert email
 * was really sent. While a host stays broken, the alert repeats at most every REALERT_MS.
 */
export async function checkSite(env, { fetchFn = fetch, now = Date.now() } = {}) {
    const results = await Promise.all(HOSTS.map((host) => checkHost(host, fetchFn)));
    const ok = results.every((r) => r.ok);
    const prev = await readState(env);
    const out = { ok, results, alerted: false, recovered: false };

    if (ok) {
        if (prev && prev.ok === false) {
            const sent = await sendAlert(env, {
                subject: '[PRVAiL] prvail.my works again',
                text: `prvail.my serves the app, and www.prvail.my redirects to ${PUBLIC_ORIGIN}/ again.\n\nChecked at ${new Date(now).toISOString()} (UTC).`,
            });
            out.recovered = sent.sent;
            if (!sent.sent) { out.emailError = sent.reason; return out; } // keep the broken state so the recovery email is tried again
        }
        if (!prev || prev.ok !== true) await writeState(env, { ok: true, since: now });
        return out;
    }

    const brokenSince = prev && prev.ok === false && prev.since ? prev.since : now;
    const lastAlertAt = prev && prev.ok === false && prev.lastAlertAt ? prev.lastAlertAt : 0;
    const due = !prev || prev.ok !== false || now - lastAlertAt >= REALERT_MS;
    if (!due) {
        await writeState(env, { ok: false, since: brokenSince, lastAlertAt });
        return out;
    }
    const sent = await sendAlert(env, alertMessage(results.filter((r) => !r.ok), now));
    out.alerted = sent.sent;
    if (!sent.sent) out.emailError = sent.reason;
    // When the email failed, keep lastAlertAt unset so the next run tries again in a minute.
    const state = { ok: false, since: brokenSince };
    if (sent.sent) state.lastAlertAt = now;
    else if (lastAlertAt) state.lastAlertAt = lastAlertAt;
    await writeState(env, state);
    return out;
}
