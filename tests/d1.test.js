import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeEnv, signUp } from './helpers.js';

const NOW = Math.floor(Date.now() / 1000);
let n = 0;
const seed = (env, title, sentiment = 'Neutral') => env.sql.prepare('INSERT INTO items (id,title,url,source,published_at,fetched_at,query,classified,sentiment) VALUES (?,?,?,?,?,?,?,?,?)')
    .run('t' + ++n, title, 'https://news.my/' + n, 'FMT', NOW - 600 * n, NOW, 'f', 1, sentiment);

test('the test database enforces the limits Cloudflare D1 enforces', async () => {
    const env = makeEnv();
    await assert.rejects(env.DB.prepare("SELECT 1 WHERE 'a' LIKE ?").bind('%' + 'x'.repeat(60) + '%').first(), /pattern too complex/);
    await assert.rejects(env.DB.prepare(`SELECT ${Array(101).fill('?').join(',')}`).bind(...Array(101).fill(1)).first(), /too many SQL variables/);
    assert.ok(await env.DB.prepare("SELECT 1 WHERE 'a' LIKE ?").bind('%a%').first(), 'short patterns are fine');
    assert.ok(await env.DB.prepare(`SELECT ${Array(100).fill('?').join(',')}`).bind(...Array(100).fill(1)).first(), 'exactly 100 variables is fine');
});

test('AI drafts are grounded in real stored headlines (the grounding query used a table that does not exist)', async () => {
    let seen;
    const env = makeEnv({ ai: { run: async (_m, input) => { seen = input; return { response: { ok: true } }; } } });
    const u = await signUp(env);
    seed(env, 'Maybank reports record quarterly profit');
    seed(env, 'Palm oil exports rise in October');
    const r = await api(env, 'ai', 'POST', { cookie: u.cookie, body: { prompt: 'Write a statement about the Maybank profit announcement' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.grounded > 0, true, 'headlines were found');
    const system = seen.messages[0].content;
    assert.match(system, /Maybank reports record quarterly profit/);
    assert.match(system, /Palm oil exports rise in October/, 'the newest headlines are included too');
});
