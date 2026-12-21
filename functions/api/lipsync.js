import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';
import { track } from '../_lib/metrics.js';
import { analyzeLipSync, LIPSYNC_LIMITATIONS } from '../_lib/lipsync.js';

const MAX_SEGMENTS = 6;
const parse = (s) => { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

/** Takes one JPEG frame at time t from the stored video bytes, or null. */
async function frameAt(bytes, mime, t) {
    try {
        const { default: Worker } = await import('cloudflare:workers');
        if (!Worker || typeof Worker.MediaQuery !== 'function') return null;
        const frame = await Worker.MediaQuery({ url: bytes, type: mime }).extractFrame(t);
        if (!frame || !frame.bytes) return null;
        return 'data:image/jpeg;base64,' + Buffer.from(frame.bytes).toString('base64');
    } catch { return null; }
}

// POST /api/lipsync?id=<audio transcript id>   -> { id, lipsync: { segments, summary, limitations } }
// Compares the stored transcript of a video clip with the mouth movement in frames taken from the same clip.
// The result is cached on the clip (column lipsync) and returned by GET /api/audio?id=...
export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return json({ error: 'Missing clip id.' }, 400);
    const t = await env.DB.prepare('SELECT id, kind, segments, lipsync, video_key, audio_key FROM audio_transcripts WHERE id = ? AND org_id = ?').bind(id, orgId).first();
    if (!t) return json({ error: 'Not found.' }, 404);
    if (t.kind !== 'video') return json({ error: 'A lip-sync check needs a video clip.' }, 400);
    const segments = parse(t.segments).filter((s) => s && (s.text || s.said)).slice(0, MAX_SEGMENTS);
    if (!segments.length) return json({ error: 'This clip has no transcript to compare.' }, 422);
    const key = t.video_key || t.audio_key;
    if (!key || !env.REPORTS) return json({ error: 'The video file is no longer stored, so frames cannot be taken.' }, 422);
    if (!env.AI) return json({ error: 'Workers AI is not bound on this site.' }, 503);
    if (!(await allowAttempt(env, `lipsync-h:${orgId}`, 15, 3600))) return json({ error: 'Lip-sync limit reached (15 an hour). Try again later.' }, 429);

    const obj = await env.REPORTS.get(key);
    if (!obj) return json({ error: 'The video file is no longer stored, so frames cannot be taken.' }, 422);
    const bytes = new Uint8Array(await obj.arrayBuffer());
    const mime = (obj.httpMetadata && obj.httpMetadata.contentType) || 'video/mp4';
    const frames = [];
    for (const s of segments) {
        const start = Number(s.startSec ?? s.start ?? 0) || 0;
        const end = Number(s.endSec ?? s.end ?? NaN);
        const mid = Number.isFinite(end) && end > start ? (start + end) / 2 : start + 0.75;
        const uri = await frameAt(bytes, mime, Math.round(mid * 10) / 10);
        frames.push({ t: mid, uri });
    }
    if (!frames.some((f) => f.uri)) return json({ error: 'Frames could not be taken from this video. Lip-sync checks need a video the server can read.' }, 422);
    try {
        const result = await analyzeLipSync(env, frames, segments, orgId);
        await env.DB.prepare('UPDATE audio_transcripts SET lipsync = ? WHERE id = ? AND org_id = ?').bind(JSON.stringify(result), id, orgId).run();
        track(env, 'lipsync_check', [result.summary.mismatch ? 'mismatch' : result.summary.match ? 'match' : 'unclear'], [result.summary.checked], orgId);
        return json({ id, lipsync: result }, 200, { 'Cache-Control': 'no-store' });
    } catch (e) {
        console.error('lipsync failed', (e && e.message) || e);
        return json({ error: 'The lip-sync check could not be completed. Please try again.' }, 502);
    }
}

export const GET_LIMITATIONS = LIPSYNC_LIMITATIONS;
