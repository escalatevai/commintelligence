import { json } from '../_lib/intel.js';
import { allowAttempt } from '../_lib/auth.js';
import { consume } from '../_lib/plans.js';
import { track } from '../_lib/metrics.js';
import { MAX_REVIEW_BYTES, MODEL_READABLE, runVisualReview, sniffProvenance, verdictFor } from '../_lib/detector.js';
import { sniffImageMime } from '../_lib/imagetype.js';
import { imageCheckEnabled } from './detect.js';

export const MAX_BATCH_FILES = 10;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

const BATCH_LIMITATIONS = 'Each file is checked on its own. Provenance markers come from the file itself; the AI visual review is an opinion and can be wrong in both directions. A clean result is not proof a file is real. Check the source before you act on a result.';

// POST /api/batch   multipart/form-data with one or more `files` fields (up to 10 images)
// -> { id, total, flagged, results: [{ name, type, size, verdict, reviewError, provenance, review }], limitations }
// Runs the same provenance check and (when IMAGE_CHECK is on) the same AI visual review as /api/detect, for each file.
// The batch summary is stored for the organisation in batch_reviews; the files themselves are not stored.
export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    let form;
    try { form = await request.formData(); } catch { return json({ error: 'Send the images as multipart form data in "files" fields.' }, 400); }
    const files = form.getAll('files').filter((f) => f && typeof f !== 'string');
    if (!files.length) return json({ error: 'Attach at least one image in the "files" field.' }, 400);
    if (files.length > MAX_BATCH_FILES) return json({ error: `A batch can hold up to ${MAX_BATCH_FILES} files.` }, 400);
    if (!(await allowAttempt(env, `batch-h:${orgId}`, 10, 3600))) return json({ error: 'Batch limit reached (10 batches an hour). Try again later.' }, 429);

    const checkOn = imageCheckEnabled(env);
    const results = [];
    for (const file of files) {
        const row = { name: String(file.name || 'file').slice(0, 120), type: file.type || '', size: file.size || 0, verdict: 'not_checked', reviewError: null, provenance: null, review: null };
        if (!file.size) { row.error = 'This file is empty.'; results.push(row); continue; }
        if (file.size > MAX_FILE_BYTES) { row.error = `This file is too large (limit ${MAX_FILE_BYTES / 1048576} MB).`; results.push(row); continue; }
        const bytes = new Uint8Array(await file.arrayBuffer());
        const mime = sniffImageMime(bytes) || String(file.type || '').toLowerCase();
        if (!mime.startsWith('image/')) { row.error = 'Not an image. Batch review accepts images only.'; results.push(row); continue; }
        row.type = mime;
        const quota = await consume(env, data.auth, 'detect');
        if (!quota.ok) { row.error = 'The monthly image check limit for your plan is reached.'; results.push(row); continue; }

        const provenance = sniffProvenance(bytes);
        const review = { ai: null, indicators: [], reasoning: '' };
        let reviewError = null;
        if (!checkOn) reviewError = 'The AI visual check is switched off on this site; only the file metadata was checked.';
        else if (!env.AI) reviewError = 'Workers AI is not bound, so only the file metadata was checked.';
        else if (!MODEL_READABLE.includes(mime) || bytes.length > MAX_REVIEW_BYTES) reviewError = `No usable review copy of this image (needs JPEG, PNG or WebP up to ${MAX_REVIEW_BYTES / 1048576} MB), so only the file metadata was checked.`;
        else {
            try {
                let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
                Object.assign(review, await runVisualReview(env, btoa(bin), mime, { orgId }));
            } catch (e) { reviewError = 'The AI visual review could not be completed. The file metadata was still checked.'; }
        }
        row.verdict = verdictFor({ ai: review.ai, indicators: review.indicators }, provenance);
        row.reviewError = reviewError;
        row.provenance = { c2pa: !!provenance.c2pa, aiDeclared: !!provenance.aiDeclared, exif: !!provenance.exif, camera: !!provenance.camera, generator: provenance.generator || null, markers: ['c2pa', 'aiDeclared', 'exif', 'camera', 'generator'].filter((k) => provenance[k]) };
        row.review = { aiLikelihood: review.ai, indicators: review.indicators, reasoning: review.reasoning, models: review.models || [], modelsFailed: review.failedModels || [], modelsDisagree: !!review.disagreement };
        results.push(row);
    }
    const flagged = results.filter((r) => r.verdict === 'likely_ai' || r.verdict === 'declared_ai').length;
    const id = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    try {
        await env.DB.prepare('INSERT INTO batch_reviews (id, org_id, created_by, total, flagged, results, created_at) VALUES (?,?,?,?,?,?,?)')
            .bind(id, orgId, data.auth.user.id, results.length, flagged, JSON.stringify(results), now).run();
    } catch (e) { console.warn('batch review save failed', e && e.message); }
    track(env, 'batch_review', [flagged ? 'flagged' : 'clear'], [results.length], orgId);
    return json({ id, total: results.length, flagged, results, limitations: BATCH_LIMITATIONS }, 200, { 'Cache-Control': 'no-store' });
}
