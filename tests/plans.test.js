import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeEnv, signUp } from './helpers.js';
import { consume, effectivePlan, limitFor, PLANS } from '../functions/_lib/plans.js';

const NOW = () => Math.floor(Date.now() / 1000);
const setPlan = (env, orgId, plan) => env.sql.prepare('UPDATE orgs SET plan = ? WHERE id = ?').run(plan, orgId);

test('plans: new organisations start on Free, existing ones are grandfathered, trials get trial limits', async () => {
    const env = makeEnv();
    env.sql.prepare("INSERT INTO orgs (id, name, created_at) VALUES ('old', 'Old Org', 1)").run();
    env.sql.exec('UPDATE orgs SET plan = \'business\''); // what the migration does for rows that already exist
    const fresh = await signUp(env, { orgName: 'Fresh Agency' });
    assert.equal(env.sql.prepare('SELECT plan FROM orgs WHERE id = ?').get(fresh.org.id).plan, 'free');
    assert.equal(effectivePlan({ plan: 'pro' }), 'pro');
    assert.equal(effectivePlan({ plan: 'pro', trialEndsAt: NOW() + 100 }), 'trial');
    assert.equal(effectivePlan({ plan: 'nonsense' }), 'free');
    assert.equal(limitFor('business', 'claim_check'), Infinity);
});

test('plans: the monthly limit stops further use, per organisation and per metric', async () => {
    const env = makeEnv();
    const a = await signUp(env, { orgName: 'Alpha Agency' });
    const b = await signUp(env, { orgName: 'Beta Agency' });
    const authA = { org: { id: a.org.id, plan: 'free' } };
    const authB = { org: { id: b.org.id, plan: 'free' } };
    const limit = PLANS.free.limits.claim_check;
    for (let i = 1; i <= limit; i++) assert.equal((await consume(env, authA, 'claim_check')).ok, true, 'use ' + i);
    const over = await consume(env, authA, 'claim_check');
    assert.equal(over.ok, false);
    assert.equal(over.used, limit, 'the counter stops at the limit');
    assert.equal((await consume(env, authB, 'claim_check')).ok, true, 'another organisation is unaffected');
    assert.equal((await consume(env, authA, 'detect')).ok, true, 'another metric is unaffected');
});

test('plans: parallel requests cannot overshoot the limit', async () => {
    const env = makeEnv();
    const a = await signUp(env, { orgName: 'Race Agency' });
    const auth = { org: { id: a.org.id, plan: 'free' } };
    const results = await Promise.all(Array.from({ length: PLANS.free.limits.detect + 6 }, () => consume(env, auth, 'detect')));
    assert.equal(results.filter((r) => r.ok).length, PLANS.free.limits.detect);
    assert.equal(env.sql.prepare("SELECT n FROM usage WHERE metric = 'detect'").get().n, PLANS.free.limits.detect);
});

test('plans: /api/plan shows the plan and this month\'s usage; Business is unmetered', async () => {
    const env = makeEnv();
    const a = await signUp(env, { orgName: 'Plan Agency' });
    assert.equal((await api(env, 'plan', 'GET', {})).status, 401, 'signed out');
    await consume(env, { org: { id: a.org.id, plan: 'free' } }, 'claim_check');
    const p = (await api(env, 'plan', 'GET', { cookie: a.cookie })).body;
    assert.equal(p.plan, 'free');
    const m = p.metrics.find((x) => x.metric === 'claim_check');
    assert.deepEqual([m.used, m.limit], [1, PLANS.free.limits.claim_check]);
    setPlan(env, a.org.id, 'business');
    const biz = (await api(env, 'plan', 'GET', { cookie: a.cookie })).body;
    assert.equal(biz.plan, 'business');
    assert.equal(biz.metrics.find((x) => x.metric === 'claim_check').limit, null, 'null means unlimited');
});

