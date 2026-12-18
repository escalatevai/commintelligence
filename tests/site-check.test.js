import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkSite, redirectIsGood, appIsGood, PUBLIC_ORIGIN, HOSTS } from '../cron-worker/src/sitecheck.js';

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const HOUR = 3600000;
const redirect = (loc) => new Response(null, { status: 308, headers: loc ? { location: loc } : {} });
const app = () => new Response('<!doctype html><title>PRVAIL</title>', { status: 200, headers: { 'Content-Type': 'text/html' } });
const fakeKv = () => {
    const m = new Map();
    return { m, get: async (k, type) => (m.has(k) ? (type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } };
};
const envWith = (extra = {}) => {
    const env = { CACHE: fakeKv(), EMAIL: { send: async (m) => { env.outbox.push(m); } }, EMAIL_FROM: 'welcome@prvail.my', ALERT_EMAIL: 'owner@example.com', outbox: [], ...extra };
    return env;
};
/** Fake fetch: each host answers from the map, a function result lets a test change it between runs. */
const fetchByHost = (map, seen = []) => async (url, init) => {
    seen.push([url, init && init.redirect]);
    const host = new URL(url).hostname;
    const answer = map[host];
    if (answer instanceof Error) throw answer;
    return typeof answer === 'function' ? answer() : answer;
};

test('redirectIsGood: only HTTP 308 to the root of prvail.my is good; the app needs HTTP 200', () => {
    assert.equal(redirectIsGood(308, `${PUBLIC_ORIGIN}/`), true);
    for (const [status, loc] of [[200, `${PUBLIC_ORIGIN}/`], [308, 'https://commet-148.pages.dev/'], [308, 'http://prvail.my/'], [308, 'https://prvail.khaliffhaned.workers.dev/'], [308, `${PUBLIC_ORIGIN}/workspace/`], [308, `${PUBLIC_ORIGIN}/?x=1`], [308, '/'], [308, '']]) {
        assert.equal(redirectIsGood(status, loc), false, `${status} ${loc}`);
    }
    assert.equal(appIsGood(200), true);
    assert.equal(appIsGood(308), false);
    assert.equal(appIsGood(500), false);
});

test('apex serves the app and www redirects to it: no email is sent and redirects are not followed', async () => {
    const env = envWith();
    const seen = [];
    const good = { 'prvail.my': app(), 'www.prvail.my': redirect(`${PUBLIC_ORIGIN}/`) };
    const r = await checkSite(env, { fetchFn: fetchByHost(good, seen), now: NOW });
    assert.equal(r.ok, true);
    assert.equal(r.alerted, false);
    assert.equal(env.outbox.length, 0);
    assert.deepEqual(seen.sort(), HOSTS.map((h) => [`https://${h}/`, 'manual']).sort());
    assert.deepEqual(JSON.parse(env.CACHE.m.get('sitecheck:state')), { ok: true, since: NOW });
});

test('one broken host: one email at once, no repeat for six hours, then a repeat; recovery sends one more email', async () => {
    const env = envWith();
    const answers = { 'prvail.my': app(), 'www.prvail.my': new Response('ok', { status: 200 }) };
    const fetchFn = fetchByHost(answers);

    const first = await checkSite(env, { fetchFn, now: NOW });
    assert.equal(first.ok, false);
    assert.equal(first.alerted, true);
    assert.equal(env.outbox.length, 1);
    assert.equal(env.outbox[0].to, 'owner@example.com');
    assert.equal(env.outbox[0].from, 'welcome@prvail.my');
    assert.match(env.outbox[0].subject, /not serving the app/);
    assert.match(env.outbox[0].text, /www\.prvail\.my: got HTTP 200/);
    assert.match(env.outbox[0].text, /expected HTTP 308 with Location https:\/\/prvail\.my\//);

    const quiet = await checkSite(env, { fetchFn, now: NOW + 60 * 1000 });
    assert.equal(quiet.ok, false);
    assert.equal(quiet.alerted, false);
    assert.equal(env.outbox.length, 1, 'no second email inside six hours');

    const again = await checkSite(env, { fetchFn, now: NOW + 6 * HOUR });
    assert.equal(again.alerted, true);
    assert.equal(env.outbox.length, 2, 'still broken after six hours: tell the owner again');

    answers['www.prvail.my'] = redirect(`${PUBLIC_ORIGIN}/`);
    const fixed = await checkSite(env, { fetchFn, now: NOW + 7 * HOUR });
    assert.equal(fixed.ok, true);
    assert.equal(fixed.recovered, true);
    assert.equal(env.outbox.length, 3);
    assert.match(env.outbox[2].subject, /works again/);
    const after = await checkSite(env, { fetchFn, now: NOW + 8 * HOUR });
    assert.equal(after.ok, true);
    assert.equal(after.recovered, false);
    assert.equal(env.outbox.length, 3, 'no more recovery emails after the first');
});

test('the apex answering with an error or a redirect counts as broken', async () => {
    const env = envWith();
    const answers = { 'prvail.my': new Response('bad gateway', { status: 502 }), 'www.prvail.my': redirect(`${PUBLIC_ORIGIN}/`) };
    const r = await checkSite(env, { fetchFn: fetchByHost(answers), now: NOW });
    assert.equal(r.ok, false);
    assert.equal(r.alerted, true);
    assert.match(env.outbox[0].text, /prvail\.my: got HTTP 502/);
});

test('a host that does not answer at all counts as broken', async () => {
    const env = envWith();
    const answers = { 'prvail.my': new Error('connection timed out'), 'www.prvail.my': redirect(`${PUBLIC_ORIGIN}/`) };
    const r = await checkSite(env, { fetchFn: fetchByHost(answers), now: NOW });
    assert.equal(r.ok, false);
    assert.equal(r.alerted, true);
    assert.match(env.outbox[0].text, /prvail\.my: got no answer \(connection timed out\)/);
});

test('if the alert email fails, the next run tries again instead of waiting six hours', async () => {
    let attempts = 0;
    const env = envWith({ EMAIL: { send: async (m) => { attempts++; if (attempts === 1) throw new Error('send failed'); env.outbox.push(m); } } });
    const answers = { 'prvail.my': new Response('bad gateway', { status: 502 }), 'www.prvail.my': redirect(`${PUBLIC_ORIGIN}/`) };
    const fetchFn = fetchByHost(answers);
    const first = await checkSite(env, { fetchFn, now: NOW });
    assert.equal(first.alerted, false);
    assert.equal(first.emailError, 'send failed');
    assert.equal(env.outbox.length, 0);
    const second = await checkSite(env, { fetchFn, now: NOW + 60 * 1000 });
    assert.equal(second.alerted, true);
    assert.equal(env.outbox.length, 1);
});

test('the cron Worker holds the email binding and the alert settings, and the one-minute trigger calls the check', () => {
    const cfg = JSON.parse(fs.readFileSync(new URL('../cron-worker/wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
    assert.deepEqual(cfg.send_email, [{ name: 'EMAIL' }]);
    assert.equal(cfg.vars.EMAIL_FROM, 'welcome@prvail.my');
    assert.equal(cfg.vars.APP_URL, 'https://prvail.my');
    assert.match(cfg.vars.ALERT_EMAIL, /^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    const src = fs.readFileSync(new URL('../cron-worker/src/index.js', import.meta.url), 'utf8');
    assert.match(src, /checkSite\(env\)/);
});
