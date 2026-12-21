import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';
import { track } from '../_lib/metrics.js';
import { MODEL_READABLE } from '../_lib/detector.js';
import { sniffImageMime } from '../_lib/imagetype.js';
import { loadImage, ImageError } from '../_lib/vision-models.js';
import { analyzeFaces, FACE_LIMITATIONS } from '../_lib/face.js';

const MAX_BYTES = 8 * 1024 * 1024;

// POST /api/face
//   multipart/form-data: file  (an image file)
//   or JSON: { image }         (a public https image address or a base64 data URI)
// -> { count, faces: [{ expression, confidence, details }], summary, limitations }
// The analysis describes visible expressions only. It never identifies a person and is an AI estimate.
export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    const type = String(request.headers.get('Content-Type') || '').toLowerCase();
    let loaded;
    try {
        if (type.startsWith('multipart/form-data')) {
            const form = await request.formData();
            const file = form.get('file');
            if (!file || typeof file === 'string') return json({ error: 'Attach an image in the "file" field.' }, 400);
            if (file.size < 1) return json({ error: 'That file is empty.' }, 400);
            if (file.size > MAX_BYTES) return json({ error: `That image is too large (limit ${MAX_BYTES / 1048576} MB).` }, 413);
            const bytes = new Uint8Array(await file.arrayBuffer());
            const mime = sniffImageMime(bytes) || String(file.type || '').toLowerCase();
            if (!mime.startsWith('image/')) return json({ error: 'That file is not an image.' }, 415);
            if (!MODEL_READABLE.includes(mime)) return json({ error: `The vision models cannot read ${mime.replace('image/', '').toUpperCase()} files. Send a JPEG, PNG or WebP copy.` }, 415);
            let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            loaded = { dataUri: `data:${mime};base64,${btoa(bin)}` };
        } else {
            let b; try { b = await request.json(); } catch { return json({ error: 'Body must be JSON or multipart form data.' }, 400); }
            loaded = await loadImage(b.image);
        }
    } catch (e) {
        if (e instanceof ImageError) return json({ error: e.message }, e.status);
        return json({ error: 'Send an image as multipart form data or as { "image": "https://..." }.' }, 400);
    }
    if (!env.AI) return json({ error: 'Workers AI is not bound on this site.' }, 503);
    if (!(await allowAttempt(env, `face-h:${orgId}`, 20, 3600))) return json({ error: 'Face check limit reached (20 an hour). Try again later.' }, 429);
    try {
        const out = await analyzeFaces(env, loaded.dataUri, orgId);
        track(env, 'face_check', [out.count ? `faces:${Math.min(out.count, 10)}` : 'no_face'], [out.count], orgId);
        return json({ ...out, limitations: FACE_LIMITATIONS }, 200, { 'Cache-Control': 'no-store' });
    } catch (e) {
        console.error('face analysis failed', (e && e.message) || e);
        return json({ error: 'The faces could not be analysed right now. Please try again.' }, 502);
    }
}
