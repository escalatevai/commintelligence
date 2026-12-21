// Lip-reading and lip-sync checks: compare what a speaker is said to have said (the transcript) with the visible mouth movement
// in still frames taken at the same moments. This is an AI opinion from a few frames, never a finding.
import { extractJson } from './intel.js';
import { askModels, visionModels } from './vision-models.js';

export const LIPSYNC_LIMITATIONS = 'Lip-sync checks read a few still frames, not the moving video. Mouth shapes are ambiguous, a profile or covered mouth gives nothing, and the models can be wrong. A "mismatch" is a lead to watch the clip yourself, never proof of a fake.';

export const VERDICTS = ['match', 'mismatch', 'unclear'];

export const lipsyncPrompt = (said) => `You are checking whether a speaker's mouth movement fits the words they are said to be saying at this moment in a video.
The transcript at this moment says: "${said}".
Look at the pictured frame only. Do not guess who the person is. Do not decide whether the video is real or AI-made.
Return only JSON: {"mouthVisible": true or false, "lipRead": "the word or short sound the mouth shape looks like, or an empty string", "verdict": "match" | "mismatch" | "unclear", "note": "one short sentence on what the mouth and face show"}.
Use "unclear" when no mouth is clearly visible, the face is turned or covered, or the frame does not settle it. Use "match" when the mouth shape is consistent with the words, "mismatch" when it clearly does not fit.`;

const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const segStart = (s) => Number(s?.startSec ?? s?.start ?? 0) || 0;
const segEnd = (s) => Number(s?.endSec ?? s?.end ?? NaN);
const segText = (s) => clean(typeof s === 'string' ? s : s?.text, 200);

/** Tidies one model answer into a fixed shape. */
export function normaliseLip(obj) {
    const o = obj && typeof obj === 'object' ? obj : {};
    const verdict = VERDICTS.includes(String(o.verdict ?? '').toLowerCase()) ? String(o.verdict).toLowerCase() : 'unclear';
    const mouth = o.mouthVisible === true || /^(true|yes|1)$/i.test(String(o.mouthVisible ?? ''));
    return {
        mouthVisible: mouth,
        lipRead: clean(o.lipRead ?? o.lip_read ?? o.reading, 120),
        verdict: mouth ? verdict : 'unclear',
        note: clean(o.note ?? o.notes ?? o.details, 240) || (mouth ? '' : 'No mouth is clearly visible at this frame.'),
    };
}

/**
 * Pairs each transcript segment with the nearest frame taken inside or closest to that segment.
 * Returns [{ startSec, said, frameAt, frame }] for at most `max` segments, in time order.
 */
export function pairFramesWithSegments(frames, segments, max = 6) {
    const cleanFrames = (Array.isArray(frames) ? frames : [])
        .map((f) => ({ t: Number(f?.t), uri: f?.uri || f?.frame?.uri || null }))
        .filter((f) => Number.isFinite(f.t) && f.uri)
        .sort((a, b) => a.t - b.t);
    const list = (Array.isArray(segments) ? segments : [])
        .map((s) => ({ startSec: segStart(s), endSec: segEnd(s), said: segText(s) }))
        .filter((s) => s.said)
        .sort((a, b) => a.startSec - b.startSec)
        .slice(0, max);
    return list.map((s) => {
        const mid = Number.isFinite(s.endSec) && s.endSec > s.startSec ? (s.startSec + s.endSec) / 2 : s.startSec + 0.75;
        let best = null, gap = Infinity;
        for (const f of cleanFrames) {
            const d = Math.abs(f.t - mid);
            if (d < gap) { gap = d; best = f; }
        }
        return { startSec: s.startSec, said: s.said, frameAt: best ? best.t : null, frame: best ? best.uri : null };
    });
}

/** Runs the check over paired frames. Returns { segments, summary, limitations }. Throws when no frame is available. */
export async function analyzeLipSync(env, frames, segments, orgId, { ask = askModels } = {}) {
    const pairs = pairFramesWithSegments(frames, segments);
    if (!pairs.length) throw new Error('No transcript segments to check.');
    if (!pairs.some((p) => p.frame)) throw new Error('No usable frames were found for this clip.');
    const out = [];
    for (const p of pairs) {
        if (!p.frame) {
            out.push({ startSec: p.startSec, said: p.said, frameAt: p.frameAt, mouthVisible: false, lipRead: '', verdict: 'unclear', note: 'No frame was taken near this moment.' });
            continue;
        }
        let got = null;
        for (const model of visionModels(env).slice(0, 2)) {
            try {
                const r = await ask(env, { prompt: lipsyncPrompt(p.said), image: p.frame, task: 'lipsync', orgId, maxTokens: 700, expectJson: true, only: [model] });
                const a = r.answers[0];
                const obj = a && (a.json || (() => { try { return extractJson(a.text); } catch { return null; } })());
                if (obj && typeof obj === 'object') { got = normaliseLip(obj); break; }
            } catch (e) { console.warn('lip-sync model failed', model, String((e && e.message) || e).slice(0, 120)); }
        }
        out.push({
            startSec: p.startSec, said: p.said, frameAt: p.frameAt,
            ...(got || { mouthVisible: false, lipRead: '', verdict: 'unclear', note: 'The models could not read this frame.' }),
        });
    }
    const summary = { checked: out.length, match: out.filter((x) => x.verdict === 'match').length, mismatch: out.filter((x) => x.verdict === 'mismatch').length, unclear: out.filter((x) => x.verdict === 'unclear').length };
    return { segments: out, summary, limitations: LIPSYNC_LIMITATIONS };
}
