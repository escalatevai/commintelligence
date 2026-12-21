// Face and expression analysis: an AI reading of the visible faces in one picture.
// It describes expressions and visible cues only. It never names or identifies a person, and it is an estimate, not proof.
import { extractJson } from './intel.js';
import { askModels, visionModels } from './vision-models.js';

export const FACE_LIMITATIONS = 'Face and expression analysis is an AI opinion from how the picture looks. Expressions are often ambiguous, faces can be small, turned, covered or edited, and the models can be wrong. It does not identify anyone and is not a lie detector or a finding about a person.';

export const FACE_PROMPT = `You are a visual analyst. Look at this picture and describe the faces that are clearly visible.
Never name or guess who a person is. Do not estimate age, gender, ethnicity or identity.
For each face give the most likely expression from: Neutral, Happy, Sad, Angry, Surprised, Fearful, Disgusted, Other.
Return only JSON with these keys: {"count": number of clearly visible faces, "faces": [{"expression": "Neutral" | "Happy" | "Sad" | "Angry" | "Surprised" | "Fearful" | "Disgusted" | "Other", "confidence": "Low" | "Medium" | "High", "details": "one short sentence on the visible cues (eyes, mouth, brows)"}], "summary": "one or two sentences on what the faces show, or say no face is clearly visible"}.
If no face is clearly visible, return {"count": 0, "faces": [], "summary": "No face is clearly visible."}. Do not guess.`;

const EXPRESSIONS = ['Neutral', 'Happy', 'Sad', 'Angry', 'Surprised', 'Fearful', 'Disgusted', 'Other'];
const CONFIDENCES = ['Low', 'Medium', 'High'];
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const pick = (v, list) => list.find((x) => x.toLowerCase() === String(v ?? '').trim().toLowerCase()) || null;

/** Tidies one model answer into a fixed shape. Never invents a face the model did not name. */
export function normaliseFaces(obj) {
    const o = obj && typeof obj === 'object' ? obj : {};
    const raw = Array.isArray(o.faces) ? o.faces : [];
    const faces = raw.filter((f) => f && typeof f === 'object').slice(0, 20).map((f) => ({
        expression: pick(f.expression, EXPRESSIONS) || 'Other',
        confidence: pick(f.confidence, CONFIDENCES) || 'Low',
        details: clean(f.details ?? f.cue ?? f.note, 200),
    }));
    return {
        count: faces.length,
        faces,
        summary: clean(o.summary, 400) || (faces.length ? `${faces.length} face${faces.length === 1 ? '' : 's'} found.` : 'No face is clearly visible.'),
    };
}

/** Asks the vision models in turn for the faces in one image; the first usable JSON answer wins. */
export async function analyzeFaces(env, dataUri, orgId) {
    for (const model of visionModels(env).slice(0, 2)) {
        try {
            const r = await askModels(env, { prompt: FACE_PROMPT, image: dataUri, task: 'face', orgId, maxTokens: 1200, expectJson: true, only: [model] });
            const a = r.answers[0];
            const obj = a && (a.json || (() => { try { return extractJson(a.text); } catch { return null; } })());
            if (obj && typeof obj === 'object') {
                const out = normaliseFaces(obj);
                if (Array.isArray(obj.faces) || typeof obj.summary === 'string' || Number.isFinite(Number(obj.count))) return out;
            }
        } catch (e) { console.warn('face analysis failed', model, String((e && e.message) || e).slice(0, 120)); }
    }
    throw new Error('No vision model could analyse the faces in this image.');
}
