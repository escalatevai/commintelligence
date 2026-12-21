import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeEnv, signUp, load } from './helpers.js';

// A small but valid-looking JPEG: the first bytes are the JPEG signature, so the image sniffers accept it.
const jpeg = (extra = '') => new TextEncoder().encode('\xff\xd8\xff\xe0\x00\x10JFIF\x00' + extra);
const jpegFile = (name, extra = '') => new File([jpeg(extra)], name, { type: 'image/jpeg' });

function fakeAI(answer) {
    return { run: async () => ({ choices: [{ message: { content: typeof answer === 'string' ? answer : JSON.stringify(answer) } }] }) };
}

// ---- Face and expression analysis ----

test('face: tidy answer clamps values and never invents a face', async () => {
    const { normaliseFaces } = await load('functions/_lib/face.js');
    const r = normaliseFaces({ count: 5, faces: [{ expression: 'happy', confidence: 'high', details: '  smiling  ' }, { expression: 'thinking', confidence: '99%' }, null], summary: 'x' });
    assert.equal(r.count, 2);
    assert.deepEqual(r.faces[0], { expression: 'Happy', confidence: 'High', details: 'smiling' });
    assert.deepEqual(r.faces[1], { expression: 'Other', confidence: 'Low', details: '' });
    assert.equal(normaliseFaces({ faces: [] }).summary, 'No face is clearly visible.');
});

test('face endpoint: needs a session, reads an uploaded image and returns the expressions', async () => {
    const env = makeEnv({ ai: fakeAI({ count: 1, faces: [{ expression: 'Happy', confidence: 'High', details: 'smiling, relaxed eyes' }], summary: 'One happy face.' }) });
    const u = await signUp(env, { orgName: 'Face Co' });
    const form = new FormData();
    form.append('file', jpegFile('a.jpg'));
    assert.equal((await api(env, 'face', 'POST', { formData: form })).status, 401);
    const r = await api(env, 'face', 'POST', { cookie: u.cookie, formData: form });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.count, 1);
    assert.equal(r.body.faces[0].expression, 'Happy');
    assert.match(r.body.limitations, /does not identify/i);

    const bad = new FormData();
    bad.append('file', new File([new TextEncoder().encode('not an image')], 'a.txt', { type: 'text/plain' }));
    assert.equal((await api(env, 'face', 'POST', { cookie: u.cookie, formData: bad })).status, 415);
});

// ---- Lip-reading and lip-sync ----

test('lipsync: frames pair with the nearest transcript segment, verdicts are clamped, no frame gives unclear', async () => {
    const { normaliseLip, pairFramesWithSegments, analyzeLipSync } = await load('functions/_lib/lipsync.js');
    assert.deepEqual(normaliseLip({ mouthVisible: true, verdict: 'MATCH', lipRead: 'hello', note: 'fits' }), { mouthVisible: true, lipRead: 'hello', verdict: 'match', note: 'fits' });
    assert.equal(normaliseLip({ mouthVisible: false, verdict: 'match' }).verdict, 'unclear');
    const pairs = pairFramesWithSegments(
        [{ t: 1.2, uri: 'data:image/jpeg;base64,AAA' }, { t: 4.4, uri: 'data:image/jpeg;base64,BBB' }],
        [{ startSec: 0.5, endSec: 1.5, text: 'first words' }, { startSec: 3.5, endSec: 5, text: 'second words' }, { startSec: 9, endSec: 9.5, text: 'no frame' }],
    );
    assert.equal(pairs.length, 3);
    assert.equal(pairs[0].frameAt, 1.2);
    assert.equal(pairs[1].frameAt, 4.4);
    assert.equal(pairs[2].frameAt, 4.4, 'the nearest frame is used even when none was taken at that moment');

    const env = makeEnv({ ai: fakeAI({ mouthVisible: true, verdict: 'mismatch', lipRead: 'banana', note: 'mouth does not fit' }) });
    const res = await analyzeLipSync(env, [{ t: 1, uri: 'data:image/jpeg;base64,AAA' }], [{ startSec: 0.5, endSec: 1.5, text: 'hello there' }], 'org1');
    assert.equal(res.summary.mismatch, 1);
    assert.equal(res.segments[0].lipRead, 'banana');
    assert.match(res.limitations, /still frames/i);
});

test('lipsync endpoint: needs a clip id, refuses non-video clips, hides other organisations\' clips', async () => {
    const env = makeEnv();
    const a = await signUp(env, { orgName: 'Lip A' });
    const b = await signUp(env, { orgName: 'Lip B' });
    assert.equal((await api(env, 'lipsync', 'POST', { cookie: a.cookie })).status, 400);
    const now = Math.floor(Date.now() / 1000);
    env.sql.prepare("INSERT INTO audio_transcripts (id, org_id, source, kind, language, segments, created_at) VALUES ('t1', ?, 'TV', 'audio', 'en', '[]', ?)").run(a.org.id, now);
    env.sql.prepare("INSERT INTO audio_transcripts (id, org_id, source, kind, language, segments, created_at) VALUES ('t2', ?, 'TV', 'video', 'en', ?, ?)").run(a.org.id, JSON.stringify([{ start: 0, end: 1, text: 'hello' }]), now);
    assert.equal((await api(env, 'lipsync', 'POST', { cookie: a.cookie, qs: '?id=nope' })).status, 404);
    assert.equal((await api(env, 'lipsync', 'POST', { cookie: a.cookie, qs: '?id=t1' })).status, 400);
    assert.equal((await api(env, 'lipsync', 'POST', { cookie: b.cookie, qs: '?id=t2' })).status, 404, 'another organisation cannot reach the clip');
    assert.equal((await api(env, 'lipsync', 'POST', { cookie: a.cookie, qs: '?id=t2' })).status, 422, 'no stored video file: clear refusal');
});

// ---- Batch file review ----

test('batch review: several images in one call, declared AI is flagged, non-images reported per file', async () => {
    const env = makeEnv(); // no AI binding: provenance still checked, review says why
    const u = await signUp(env, { orgName: 'Batch Co' });
    const form = new FormData();
    form.append('files', jpegFile('ai.jpg', 'trainedAlgorithmicMedia'));
    form.append('files', jpegFile('plain.jpg'));
    form.append('files', new File([new TextEncoder().encode('hello')], 'notes.txt', { type: 'text/plain' }));
    const r = await api(env, 'batch', 'POST', { cookie: u.cookie, formData: form });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.total, 3);
    assert.equal(r.body.flagged, 1);
    assert.equal(r.body.results[0].verdict, 'declared_ai');
    assert.ok(r.body.results[0].provenance.aiDeclared);
    assert.equal(r.body.results[2].error, 'Not an image. Batch review accepts images only.');
    assert.match(r.body.limitations, /not proof/i);
    const saved = env.sql.prepare('SELECT COUNT(*) AS n FROM batch_reviews WHERE org_id = ?').get(u.org.id);
    assert.equal(saved.n, 1);
    assert.equal((await api(env, 'batch', 'POST', { cookie: u.cookie, formData: new FormData() })).status, 400);
    assert.equal((await api(env, 'batch', 'POST', { formData: form })).status, 401);
});

// ---- Custom retention rules ----

test('retention: owners set bounded rules, and the cleanup applies them per organisation', async () => {
    const env = makeEnv();
    const { runRetention } = await load('functions/_lib/retention.js');
    const a = await signUp(env, { orgName: 'Ret A' });
    const b = await signUp(env, { orgName: 'Ret B' });
    assert.equal((await api(env, 'retention', 'GET', { cookie: a.cookie })).body.current.custom, false);
    const bad = await api(env, 'retention', 'PUT', { cookie: a.cookie, body: { auditDays: 5, visionDays: 30, webhookDays: 5 } });
    assert.equal(bad.status, 400, 'audit entries cannot be kept under 30 days');
    const ok = await api(env, 'retention', 'PUT', { cookie: a.cookie, body: { auditDays: 60, visionDays: 30, webhookDays: 2 } });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal((await api(env, 'retention', 'PUT', { cookie: a.cookie, body: { auditDays: 60, visionDays: 30, webhookDays: 2 } })).status, 200);

    const now = Date.now();
    const sec = (daysAgo) => Math.floor(now / 1000) - daysAgo * 86400;
    const iso = (daysAgo) => new Date(now - daysAgo * 86400000).toISOString();
    const insAudit = env.sql.prepare("INSERT INTO audit_log (id, org_id, action, created_at) VALUES (?, ?, 'test.event', ?)");
    insAudit.run('a1', a.org.id, sec(100)); insAudit.run('a2', a.org.id, sec(10)); insAudit.run('b1', b.org.id, sec(100));
    const insVision = env.sql.prepare("INSERT INTO vision_analyses (id, org_id, mode, result, created_at) VALUES (?, ?, 'full', '{}', ?)");
    insVision.run('v1', a.org.id, iso(40)); insVision.run('v2', a.org.id, iso(5)); insVision.run('v3', b.org.id, iso(40));
    const insDel = env.sql.prepare("INSERT INTO webhook_deliveries (id, webhook_id, org_id, event, payload, status, attempts, created_at) VALUES (?, 'w', ?, 'ai_detected', '{}', 'success', 1, ?)");
    insDel.run('d1', a.org.id, sec(5)); insDel.run('d2', b.org.id, sec(5));

    const out = await runRetention(env, { now });
    assert.equal(out.orgRetention.organisations, 1);
    const auditLeft = env.sql.prepare('SELECT id FROM audit_log ORDER BY id').all().map((r) => r.id);
    assert.ok(!auditLeft.includes('a1'), 'org A: 100 days old is past its 60 day rule');
    assert.ok(auditLeft.includes('a2'), 'org A: 10 days old stays');
    assert.ok(auditLeft.includes('b1'), 'org B keeps the platform default of 400 days');
    const visionLeft = env.sql.prepare('SELECT id FROM vision_analyses ORDER BY id').all().map((r) => r.id);
    assert.deepEqual(visionLeft, ['v2', 'v3']);
    const delLeft = env.sql.prepare('SELECT id FROM webhook_deliveries ORDER BY id').all().map((r) => r.id);
    assert.deepEqual(delLeft, ['d2']);
    assert.equal((await api(env, 'retention', 'DELETE', { cookie: a.cookie })).status, 200);
    assert.equal((await api(env, 'retention', 'GET', { cookie: a.cookie })).body.current.auditDays, 400);
});

// ---- SIEM export and CEF webhooks ----

test('siem: NDJSON and CEF lines are escaped correctly', async () => {
    const { formatSiem, toCef } = await load('functions/_lib/siem.js');
    const row = { id: 'e1', actor: 'a@b.co', action: 'org.rename', target: null, detail: 'x=1 | y\nz', ip: '10.0.0.x', created_at: 1700000000, user_agent: null };
    const cef = toCef(row);
    assert.match(cef, /^CEF:0\|PRVAIL\|PRVAIL\|1\.0\|org\.rename\|org\.rename\|3\|/);
    assert.ok(cef.includes('x\\=1 | y z'));
    const nd = formatSiem([row], 'ndjson');
    assert.equal(JSON.parse(nd.body.trim()).action, 'org.rename');
    assert.equal(formatSiem([row], 'cef').type, 'text/plain; charset=utf-8');
});

test('siem endpoint: owner only, returns this organisation\'s audit entries as lines', async () => {
    const env = makeEnv();
    const owner = await signUp(env, { orgName: 'Siem Co' });
    assert.equal((await api(env, 'siem', 'GET', {})).status, 401);
    await api(env, 'org', 'PATCH', { cookie: owner.cookie, body: { name: 'Siem Renamed' } });
    const mw = await load('functions/api/_middleware.js');
    const handler = await load('functions/api/siem.js');
    async function raw(qs) {
        const request = new Request(`https://app.example.com/api/siem${qs}`, { headers: { 'CF-Connecting-IP': '10.3.3.3', Cookie: owner.cookie } });
        const data = {};
        const res = await mw.onRequest({ request, env, data, next: () => handler.onRequestGet({ request, env, data }) });
        return { status: res.status, type: res.headers.get('Content-Type') || '', text: await res.text() };
    }
    const nd = await raw('?format=ndjson');
    assert.equal(nd.status, 200);
    assert.match(nd.type, /ndjson/);
    assert.ok(nd.text.trim().split('\n').some((l) => JSON.parse(l).action === 'org.rename'));
    const cef = await raw('?format=cef');
    assert.match(cef.text, /^CEF:0\|PRVAIL\|/);
    assert.equal((await raw('?format=xml')).status, 400);
});

test('webhooks: a CEF webhook posts one CEF line and signs the body it sends', async () => {
    const env = makeEnv({ extra: { MFA_ENCRYPTION_KEY: 'k'.repeat(40) } });
    const u = await signUp(env, { orgName: 'Cef Co' });
    const created = await api(env, 'webhooks', 'POST', { cookie: u.cookie, body: { url: 'https://hooks.receiver-test.com/cef', events: ['recheck.changed'], format: 'cef' } });
    assert.equal(created.status, 200, JSON.stringify(created.body));
    assert.equal((await api(env, 'webhooks', 'GET', { cookie: u.cookie })).body.webhooks[0].format, 'cef');
    assert.equal((await api(env, 'webhooks', 'POST', { cookie: u.cookie, body: { url: 'https://hooks.receiver-test.com/bad', events: ['recheck.changed'], format: 'xml' } })).status, 400);

    const { emit } = await load('functions/_lib/webhooks.js');
    const calls = [];
    const fetchFn = async (url, init) => { calls.push({ url, init }); return { status: 200, ok: true }; };
    await emit(env, u.org.id, 'recheck.changed', { recheck: { url: 'https://example.com' } }, { fetchFn, now: 1700000000 });
    assert.equal(calls.length, 1, 'delivered once');
    assert.match(calls[0].init.body, /^CEF:0\|PRVAIL\|PRVAIL\|1\.0\|recheck\.changed\|/);
    assert.match(calls[0].init.headers['Content-Type'], /^text\/plain/);
});

// ---- Scheduled re-checks ----

const PAGE = (title, text) => new Response(`<html><head><title>${title}</title></head><body><h1>${title}</h1><p>${text}</p></body></html>`, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

test('rechecks: add a watched page, the first read sets the baseline, a later change is marked', async () => {
    const env = makeEnv();
    const u = await signUp(env, { orgName: 'Watch Co' });
    let text = 'Version one of the notice.';
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
        const s = String(url);
        if (s.startsWith('https://notice.example.com/')) return PAGE('Notice', text);
        if (s.endsWith('/robots.txt')) return new Response('', { status: 404 });
        throw new Error('unexpected fetch ' + s);
    };
    try {
        assert.equal((await api(env, 'rechecks', 'POST', { cookie: u.cookie, body: { url: 'http://localhost/x' } })).status, 400);
        assert.equal((await api(env, 'rechecks', 'POST', { cookie: u.cookie, body: { url: 'https://notice.example.com/page', intervalHours: 0 } })).status, 400);
        const made = await api(env, 'rechecks', 'POST', { cookie: u.cookie, body: { url: 'https://notice.example.com/page', label: 'Notice', intervalHours: 6 } });
        assert.equal(made.status, 200, JSON.stringify(made.body));
        assert.equal(made.body.firstRun, 'ok');
        assert.equal(made.body.recheck.lastChanged, false, 'the first read is the baseline, not a change');
        const id = made.body.id;
        assert.equal((await api(env, 'rechecks', 'POST', { cookie: u.cookie, body: { url: 'https://notice.example.com/page' } })).status, 409);

        text = 'Version two of the notice.';
        const run = await api(env, 'rechecks', 'POST', { cookie: u.cookie, qs: `?id=${id}` });
        assert.equal(run.status, 200, JSON.stringify(run.body));
        assert.equal(run.body.changed, true);
        const list = await api(env, 'rechecks', 'GET', { cookie: u.cookie });
        assert.equal(list.body.rechecks[0].lastChanged, true);
        assert.equal(list.body.rechecks[0].active, true);

        assert.equal((await api(env, 'rechecks', 'PATCH', { cookie: u.cookie, qs: `?id=${id}`, body: { active: false } })).status, 200);
        assert.equal((await api(env, 'rechecks', 'GET', { cookie: u.cookie })).body.rechecks[0].active, false);
        assert.equal((await api(env, 'rechecks', 'DELETE', { cookie: u.cookie, qs: `?id=${id}` })).status, 200);
        assert.equal((await api(env, 'rechecks', 'GET', { cookie: u.cookie })).body.rechecks.length, 0);
    } finally { globalThis.fetch = realFetch; }
});

test('rechecks cron: runs only due watches and reports what changed', async () => {
    const SECRET = 'cron-secret-0123456789abcdef-long';
    const env = makeEnv({ extra: { CRON_SECRET: SECRET } });
    const u = await signUp(env, { orgName: 'Cron Watch' });
    const { runDueRechecks } = await load('functions/_lib/rechecks.js');
    const now = 1800000000;
    env.sql.prepare('INSERT INTO rechecks (id, org_id, url, label, interval_hours, active, next_at, content_hash, created_at) VALUES (?,?,?,?,?,1,?,?,?)')
        .run('r1', u.org.id, 'https://notice.example.com/page', 'Notice', 6, now - 10, 'oldhash', now - 100);
    env.sql.prepare('INSERT INTO rechecks (id, org_id, url, label, interval_hours, active, next_at, created_at) VALUES (?,?,?,?,?,1,?,?)')
        .run('r2', u.org.id, 'https://notice.example.com/later', 'Later', 6, now + 9999, now - 100);
    const fetchFn = async (url) => (String(url).endsWith('/robots.txt') ? new Response('', { status: 404 }) : PAGE('Notice', 'Changed text.'));
    const out = await runDueRechecks(env, { now, fetchFn });
    assert.deepEqual([out.due, out.checked, out.changed, out.errors], [1, 1, 1, 0]);
    const row = env.sql.prepare("SELECT last_changed, next_at, last_status FROM rechecks WHERE id = 'r1'").get();
    assert.deepEqual([row.last_changed, row.next_at, row.last_status], [1, now + 6 * 3600, 'ok']);

    const r = await api(env, 'cron/rechecks', 'POST', { headers: { 'X-Cron-Secret': SECRET } });
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
});
