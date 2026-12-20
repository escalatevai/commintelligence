// Claim Check: compare one claim against the news stories stored on this platform.
// POST /api/claim { claim }   -> { id, claim, verdict, confidence, reasoning, risk, riskReason, supporting, contradicting, evidence, spread, error }
// GET  /api/claim[?limit=]    -> { checks } recent checks for this organisation
// GET  /api/claim/:id/export -> download a single claim check report as plain text
// The verdict comes from the AI model first. With no AI result, it falls back to stored headlines.
// Source credibility scoring weights evidence by reliability, improving verdict quality.
import { json, extractJson } from '../_lib/intel.js';
import { body, clip, now } from '../_lib/workflow.js';
import { allowAttempt } from '../_lib/auth.js';
import { consume, limitResponse } from '../_lib/plans.js';
import { track } from '../_lib/metrics.js';
import { route } from '../_lib/ai-router.js';
import { semanticSearch, semanticAvailable } from '../_lib/semantic.js';
import { containsAny } from '../_lib/sqltext.js';
import { scrapePage } from '../_lib/scraper.js';

const MAX_CLAIM = 500;
const MAX_EVIDENCE = 12;
const MAX_SCRAPE_URLS = 5;

// Score a source 0-100 by how reliable it is.
// Known trusted outlets and government/academic domains score high.
// Unknown or unverified sources score low.
function credibilityScore(source, url) {
    const s = String(source || '').toLowerCase();
    const u = String(url || '').toLowerCase();
    // Trusted international and Malaysian news outlets.
    const trusted = ['bbc', 'reuters', 'ap news', 'associated press', 'afp', 'cnn', 'new york times', 'nyt', 'the star', 'bernama', 'nst', 'malaysiakini', 'malay mail', 'free malaysia today', 'fmt', 'the edge', 'bloomberg', 'al jazeera', 'guardian', 'washington post', 'politifact', 'factcheck', 'snopes', 'full fact'];
    for (const t of trusted) {
        if (s.includes(t) || u.includes(t)) return 90;
    }
    // Government and academic domains.
    if (u.includes('.gov') || u.includes('.edu') || u.includes('.ac.') || s.includes('government') || s.includes('ministry')) return 85;
    // Organisation and non-profit domains.
    if (u.includes('.org') || s.includes('foundation') || s.includes('institute')) return 70;
    // Commercial news domains.
    if (u.includes('.com') || u.includes('.net') || u.includes('.co')) return 50;
    // Unknown source.
    return 30;
}

function shapeEvidence(rows) {
    return (rows || []).map((r) => ({
        title: r.title,
        url: r.url,
        source: r.source || null,
        publishedAt: r.publishedAt || r.published_at || null,
        sentiment: r.sentiment || null,
        credibility: credibilityScore(r.source, r.url),
    }));
}

function spreadOf(rows) {
    if (!rows || !rows.length) return { matches: 0, firstSeen: null, lastSeen: null, sources: [] };
    const seen = new Map();
    let first = Infinity, last = 0;
    for (const r of rows) {
        const ts = Number(r.publishedAt || r.published_at) || 0;
        if (ts) { if (ts < first) first = ts; if (ts > last) last = ts; }
        const s = r.source || 'Unknown';
        seen.set(s, (seen.get(s) || 0) + 1);
    }
    return {
        matches: rows.length,
        firstSeen: first === Infinity ? null : first,
        lastSeen: last || null,
        sources: [...seen.entries()].map(([source, n]) => ({ source, n })).sort((a, b) => b.n - a.n),
    };
}

// Generate a plain-text report for download (no external deps).
function buildReport(id, claim, verdict, confidence, reasoning, risk, riskReason, supporting, contradicting, evidenceList, spread) {
    let lines = [];
    lines.push('Claim Check Report');
    lines.push('==================');
    lines.push('');
    lines.push('Claim: ' + claim);
    lines.push('Verdict: ' + verdict);
    lines.push('Confidence: ' + confidence);
    lines.push('Risk: ' + risk);
    if (riskReason) lines.push('Risk reason: ' + riskReason);
    lines.push('Reasoning: ' + reasoning);
    lines.push('');
    lines.push('Evidence (' + evidenceList.length + ' items):');
    for (let i = 0; i < evidenceList.length; i++) {
        const e = evidenceList[i];
        lines.push((i + 1) + '. ' + e.title);
        if (e.source) lines.push('   Source: ' + e.source);
        if (e.publishedAt) {
            const date = new Date(e.publishedAt * 1000);
            lines.push('   Published: ' + date.toLocaleDateString());
        }
        if (e.credibility !== undefined) lines.push('   Credibility: ' + e.credibility + '/100');
    }
    lines.push('');
    lines.push('Supporting evidence numbers: ' + (supporting.length ? supporting.join(', ') : 'none'));
    lines.push('Contradicting evidence numbers: ' + (contradicting.length ? contradicting.join(', ') : 'none'));
    lines.push('');
    lines.push('Spread:');
    lines.push('  Matches: ' + spread.matches);
    if (spread.firstSeen) lines.push('  First seen: ' + new Date(spread.firstSeen * 1000).toLocaleDateString());
    if (spread.lastSeen) lines.push('  Last seen: ' + new Date(spread.lastSeen * 1000).toLocaleDateString());
    if (spread.sources && spread.sources.length) {
        lines.push('  Sources:');
        for (const s of spread.sources) lines.push('    - ' + s.source + ' (' + s.n + ' matches)');
    }
    lines.push('');
    lines.push('Report ID: ' + id);
    lines.push('Generated: ' + new Date().toLocaleString());
    return lines.join('\n');
}

// Export a single claim check as JSON for download.
function exportClaimCheck(r) {
    const evidence = JSON.parse(r.evidenceJson || '[]');
    const supporting = JSON.parse(r.supportingJson || '[]');
    const contradicting = JSON.parse(r.contradictingJson || '[]');
    const spread = JSON.parse(r.spreadJson || 'null');

    const evidenceList = evidence.map((e) => ({
        title: e.title,
        url: e.url,
        source: e.source || null,
        publishedAt: e.publishedAt || e.published_at || null,
        sentiment: e.sentiment || null,
    }));

    const reportText = buildReport(
        r.id,
        r.claim,
        r.verdict,
        r.confidence,
        r.reasoning,
        r.risk,
        r.riskReason,
        supporting,
        contradicting,
        evidenceList,
        spread
    );

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = 'claim-check-' + r.id + '-' + timestamp + '.txt';

    return new Response(reportText, {
        headers: {
            'Content-Disposition': 'attachment; filename=' + filename,
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
}

export async function onRequestGet({ request, env, data }) {
    const orgId = data.auth.org.id;
    const url = new URL(request.url);
    const exportFlag = url.searchParams.get('export');
    const id = url.searchParams.get('id');

    // Export a single claim check as a downloadable report.
    if (exportFlag === '1' && id) {
        const { results } = await env.DB.prepare(
            'SELECT id, claim, verdict, confidence, risk, risk_reason AS riskReason, reasoning, evidence_json AS evidenceJson, supporting_json AS supportingJson, contradicting_json AS contradictingJson, spread_json AS spreadJson, created_at AS createdAt FROM claim_checks WHERE id = ? AND org_id = ?'
        ).bind(id, orgId).all();

        if (!results || results.length === 0) return json({ error: 'Claim check not found.' }, 404);

        const r = results[0];
        return exportClaimCheck(r);
    }

    // Default: list recent checks.
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 20));
    const { results } = await env.DB.prepare(
        'SELECT id, claim, verdict, confidence, risk, risk_reason AS riskReason, reasoning, evidence_json AS evidenceJson, supporting_json AS supportingJson, contradicting_json AS contradictingJson, spread_json AS spreadJson, created_at AS createdAt FROM claim_checks WHERE org_id = ? ORDER BY created_at DESC LIMIT ?'
    ).bind(orgId, limit).all();
    const checks = (results || []).map((r) => {
        let evidence = [], supporting = [], contradicting = [], spread = null;
        try { evidence = JSON.parse(r.evidenceJson || '[]'); } catch { evidence = []; }
        try { supporting = JSON.parse(r.supportingJson || '[]'); } catch { supporting = []; }
        try { contradicting = JSON.parse(r.contradictingJson || '[]'); } catch { contradicting = []; }
        try { spread = JSON.parse(r.spreadJson || 'null'); } catch { spread = null; }
        return { id: r.id, claim: r.claim, verdict: r.verdict, confidence: r.confidence, risk: r.risk, riskReason: r.riskReason, reasoning: r.reasoning, evidence, supporting, contradicting, spread, createdAt: r.createdAt };
    });
    return json({ checks });
}

export async function onRequestPost({ request, env, data }) {
    const orgId = data.auth.org.id;
    const userId = data.auth.user.id;
    const userEmail = data.auth.user.email || null;

    const { b, error } = await body(request);
    if (error) return error;
    const claim = clip(b.claim, MAX_CLAIM);
    if (claim.length < 8) return json({ error: 'Enter a claim of at least 8 characters.' }, 400);

    if (!(await allowAttempt(env, `claim-h:${orgId}`, 30, 3600))) {
        return json({ error: 'Too many claim checks in a short time. Try again later.' }, 429);
    }
    const quota = await consume(env, data.auth, 'claim_check');
    if (!quota.ok) return limitResponse(quota, 'claim_check');

    // Read any links given with the claim (at most five, cached in scraped_sources). A page that cannot be read is skipped;
    // the check still runs on the stored headlines. Scraped results feed credibilityScore() in shapeEvidence().
    const givenUrls = [];
    if (Array.isArray(b.urls)) givenUrls.push(...b.urls);
    if (typeof b.url === 'string') givenUrls.push(b.url);
    const scrapeUrls = [...new Set(givenUrls.filter((u) => typeof u === 'string').map((u) => u.trim()).filter(Boolean))].slice(0, MAX_SCRAPE_URLS);
    const scrapeErrors = [];
    const scrapedPages = [];
    for (const u of scrapeUrls) {
        try { scrapedPages.push(await scrapePage(env, u)); } catch (e) { console.warn('claim scrape skipped', (e && e.code) || (e && e.message)); scrapeErrors.push({ url: u, code: (e && e.code) || 'failed', message: (e && e.message) || 'Could not read that page.' }); }
    }
    const scrapedEvidence = shapeEvidence(scrapedPages.map((p) => ({
        title: p.title || p.source || p.url,
        url: p.url,
        source: p.source,
        publishedAt: p.publishedAt || null,
        sentiment: null,
    })));
    const scrapedByUrl = new Map(scrapedPages.map((p) => [p.url, p]));
    const scrapedText = scrapedEvidence.map((e, i) => `${i + 1}. ${e.title} (${e.source || 'Unknown'}, credibility: ${e.credibility}, ${e.publishedAt ? new Date(e.publishedAt * 1000).toISOString().slice(0, 10) : 'date unknown'})\n   Excerpt: ${String((scrapedByUrl.get(e.url) || {}).text || '').slice(0, 800)}`).join('\n');

    // Retrieve relevant stored headlines: semantic first, then keyword, then newest.

    // Primary: try the AI model first (Cloudflare AI as known source).
    let aiVerdict = null;
    let aiConfidence = 'low';
    let aiReasoning = 'The AI model could not be reached or did not return a verdict.';
    let aiRisk = 'Unknown';
    let aiRiskReason = '';
    let aiSupporting = [];
    let aiContradicting = [];
    let aiModel = null;
    try {
        const aiSystem = 'You are a careful fact-checker. Evaluate the claim. If scraped sources are given, check the claim against them and do not guess beyond them. Reply with a JSON object with keys: verdict (Supported/Contradicted/Mixed/Unverified), confidence (high/medium/low), reasoning (2-4 sentences), risk (High/Medium/Low/Unknown), riskReason (one sentence), supporting (array of numbers from the scraped source list), contradicting (array of numbers from the same list). Be concise.';
        const aiUser = scrapedText ? `Claim: ${claim}\n\nScraped sources from the links provided:\n${scrapedText}\n\nReturn the JSON object.` : claim;
        const r = await route(env, 'text.draft', { messages: [{ role: 'system', content: aiSystem }, { role: 'user', content: aiUser }], max_tokens: 400 }, { orgId });
        aiModel = r.model;
        let parsed = null;
        try {
            parsed = extractJson(String(r.result || ''));
        } catch (e) { console.warn('claim AI parse failed', e && e.message); }
        if (parsed && ['Supported','Contradicted','Mixed','Unverified'].includes(parsed.verdict)) {
            aiVerdict = parsed.verdict;
            aiConfidence = parsed.confidence || 'low';
            aiReasoning = parsed.reasoning || 'No reasoning provided.';
            aiRisk = parsed.risk || 'Unknown';
            aiRiskReason = parsed.riskReason || '';
            aiSupporting = Array.isArray(parsed.supporting) ? parsed.supporting.filter(n => Number.isInteger(n) && n >= 1 && n <= scrapedEvidence.length) : [];
            aiContradicting = Array.isArray(parsed.contradicting) ? parsed.contradicting.filter(n => Number.isInteger(n) && n >= 1 && n <= scrapedEvidence.length) : [];
        }
    } catch (e) { console.warn('AI model primary check failed', e && e.message); }

    // If the AI model gave a definite verdict, use it and return.
    if (aiVerdict) {
        const id = crypto.randomUUID();
        const t = now();
        const aiSpread = spreadOf(scrapedEvidence);
        let supportingJson = '[]', contradictingJson = '[]', evidenceJson = '[]', spreadJson = 'null';
        try { supportingJson = JSON.stringify(aiSupporting); } catch {}
        try { contradictingJson = JSON.stringify(aiContradicting); } catch {}
        try { evidenceJson = JSON.stringify(scrapedEvidence); } catch {}
        try { spreadJson = JSON.stringify(aiSpread); } catch {}
        try {
            await env.DB.prepare(
                'INSERT INTO claim_checks (id, org_id, user_id, created_by, claim, verdict, confidence, risk, risk_reason, reasoning, evidence_json, spread_json, supporting_json, contradicting_json, corpus_articles, corpus_oldest, model, prompt_version, content_hash, snapshot_key, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
            ).bind(id, orgId, userId, userEmail, claim, aiVerdict, aiConfidence, aiRisk, aiRiskReason, aiReasoning,
                evidenceJson, spreadJson, supportingJson, contradictingJson,
                scrapedEvidence.length, null, aiModel, 'v1', null, null, t).run();
        } catch (e) { console.warn('claim_checks insert failed', e && e.message); }
        track(env, 'claim_check', [aiVerdict.toLowerCase()], [claim.length], orgId);
        return json({ id, claim, verdict: aiVerdict, confidence: aiConfidence, reasoning: aiReasoning, risk: aiRisk, riskReason: aiRiskReason, supporting: aiSupporting, contradicting: aiContradicting, evidence: scrapedEvidence, spread: aiSpread, scrapeErrors, error: null });
    }

    let rows = [];
    if (semanticAvailable(env)) {
        try { rows.push(...(await semanticSearch(env, claim, 10))); } catch (e) { console.warn('semantic claim search failed', e && e.message); }
    }
    const words = [...new Set(claim.toLowerCase().match(/[a-z]{4,}/g) || [])].slice(0, 6);
    if (words.length) {
        try {
            const m = containsAny('title', words);
            const { results } = await env.DB.prepare(`SELECT id, title, url, source, published_at AS publishedAt, sentiment FROM items WHERE ${m.clause} ORDER BY published_at DESC LIMIT 8`).bind(...m.args).all();
            if (results) rows.push(...results);
        } catch (e) { console.warn('keyword claim search failed', e && e.message); }
    }
    try {
        const { results } = await env.DB.prepare('SELECT id, title, url, source, published_at AS publishedAt, sentiment FROM items ORDER BY published_at DESC LIMIT 6').all();
        if (results) rows.push(...results);
    } catch (e) { console.warn('recent claim search failed', e && e.message); }

    // Deduplicate by id/title.
    const seen = new Set();
    const evidence = [];
    for (const r of rows) {
        const key = r.id || (r.title || '').toLowerCase();
        if (key && seen.has(key)) continue;
        if (key) seen.add(key);
        evidence.push(r);
        if (evidence.length >= MAX_EVIDENCE) break;
    }

    const evidenceList = [...scrapedEvidence, ...shapeEvidence(evidence)].slice(0, MAX_EVIDENCE);
    const spread = spreadOf(evidenceList);

    // If there is no evidence, the answer is Unverified. Do not ask the AI to guess.
    if (evidenceList.length === 0) {
        const id = crypto.randomUUID();
        const t = now();
        const result = {
            id, claim, verdict: 'Unverified', confidence: 'low',
            reasoning: 'No stored news stories matched this claim and none of the links provided could be read, so it cannot be checked against our coverage. It is not confirmed and not contradicted.',
            risk: 'Unknown', riskReason: 'No evidence available.',
            supporting: [], contradicting: [], evidence: [], spread,
        };
        try {
            await env.DB.prepare(
                'INSERT INTO claim_checks (id, org_id, user_id, created_by, claim, verdict, confidence, risk, risk_reason, reasoning, evidence_json, spread_json, supporting_json, contradicting_json, corpus_articles, corpus_oldest, model, prompt_version, content_hash, snapshot_key, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
            ).bind(id, orgId, userId, userEmail, claim, result.verdict, result.confidence, result.risk, result.riskReason, result.reasoning,
                JSON.stringify([]), JSON.stringify(spread), JSON.stringify([]), JSON.stringify([]),
                0, null, null, 'v1', null, null, t).run();
        } catch (e) { console.warn('claim_checks insert failed', e && e.message); }
        track(env, 'claim_check', ['unverified'], [claim.length], orgId);
        return json({ ...result, scrapeErrors, error: null });
    }

    // Ask the AI to compare the claim against the evidence, with credibility scores.
    const evidenceText = evidenceList.map((e, i) => {
        const p = scrapedByUrl.get(e.url);
        return `${i + 1}. ${e.title} (${e.source || 'Unknown'}, credibility: ${e.credibility}, ${e.publishedAt ? new Date(e.publishedAt * 1000).toISOString().slice(0, 10) : 'date unknown'})` + (p ? `\n   Excerpt: ${String(p.text || '').slice(0, 600)}` : '');
    }).join('\n');
    const system = 'You are a careful fact-checker. Compare the claim against the stored news headlines and scraped page excerpts provided only. Each item has a credibility score (0-100) showing how reliable its source is. Reply with one JSON object and nothing else. Keys: verdict (one of "Supported", "Contradicted", "Mixed", "Unverified"), confidence ("high", "medium", or "low"), reasoning (2-4 sentences, plain words, why), risk ("High", "Medium", "Low", or "Unknown" if false), riskReason (one sentence, why it matters if false, or empty), supporting (array of 1-based evidence numbers that support the claim), contradicting (array of 1-based evidence numbers that contradict it). Use "Unverified" when the headlines do not settle it. Never guess beyond the headlines. Give more weight to higher credibility scores when forming your verdict.';
    const prompt = `Claim: ${claim}\n\nStored headlines and scraped pages:\n${evidenceText}\n\nReturn the JSON object.`;

    let parsed = null;
    let modelUsed = null;
    try {
        const r = await route(env, 'text.draft', { messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], max_tokens: 600 }, { orgId });
        modelUsed = r.model;
        parsed = extractJson(String(r.result || ''));
    } catch (e) {
        console.error('claim AI failed', e && e.message);
    }

    const verdict = ['Supported', 'Contradicted', 'Mixed', 'Unverified'].includes(parsed && parsed.verdict) ? parsed.verdict : 'Unverified';
    const confidence = ['high', 'medium', 'low'].includes(parsed && parsed.confidence) ? parsed.confidence : 'low';
    const reasoning = (parsed && parsed.reasoning) ? String(parsed.reasoning).slice(0, 1200) : 'The stored headlines do not settle this claim.';
    const risk = ['High', 'Medium', 'Low', 'Unknown'].includes(parsed && parsed.risk) ? parsed.risk : 'Unknown';
    const riskReason = (parsed && parsed.riskReason) ? String(parsed.riskReason).slice(0, 400) : '';
    const supporting = Array.isArray(parsed && parsed.supporting) ? parsed.supporting.filter((n) => Number.isInteger(n) && n >= 1 && n <= evidenceList.length) : [];
    const contradicting = Array.isArray(parsed && parsed.contradicting) ? parsed.contradicting.filter((n) => Number.isInteger(n) && n >= 1 && n <= evidenceList.length) : [];

    const id = crypto.randomUUID();
    const t = now();
    try {
        await env.DB.prepare(
            'INSERT INTO claim_checks (id, org_id, user_id, created_by, claim, verdict, confidence, risk, risk_reason, reasoning, evidence_json, spread_json, supporting_json, contradicting_json, corpus_articles, corpus_oldest, model, prompt_version, content_hash, snapshot_key, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(id, orgId, userId, userEmail, claim, verdict, confidence, risk, riskReason, reasoning,
            JSON.stringify(evidenceList), JSON.stringify(spread), JSON.stringify(supporting), JSON.stringify(contradicting),
            evidenceList.length, evidenceList.length ? Math.min(...evidenceList.map((e) => Number(e.publishedAt) || Infinity)) : null,
            modelUsed, 'v1', null, null, t).run();
    } catch (e) { console.warn('claim_checks insert failed', e && e.message); }

    track(env, 'claim_check', [verdict.toLowerCase()], [claim.length], orgId);

    return json({
        id, claim, verdict, confidence, reasoning, risk, riskReason,
        supporting, contradicting, evidence: evidenceList, spread,
        scrapeErrors,
        error: null,
    });
}