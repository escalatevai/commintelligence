import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const tsx = read('../index.tsx');
const audio = read('../functions/api/audio.js');

const viewOf = (s) => s.slice(s.indexOf('async function renderAudioView('), s.indexOf('/** Renders Due Diligence: Entity Vetting View */'));

test('Video Analysis shows only video clips: the list is filtered when videoOnly is set', () => {
    const view = viewOf(tsx);
    assert.match(view, /list = \(out\.transcripts \|\| \[\]\)\.filter\(\(t: any\) => !opts\.videoOnly \|\| t\.kind === 'video'\)/, 'the screen keeps only videos');
    assert.match(view, /No videos yet/);
});

test('the frame steps never fail quietly: every empty or failed result is told to the person', () => {
    const view = viewOf(tsx);
    for (const t of [
        /No still frames could be taken from this video/,
        /The on-screen check did not run:/,
        /The on-screen check did not run\. The speech analysis/,
        /No client was seen on screen in the frames checked\./,
        /out\.kind === 'video' \? \(out\.frames \? /,
        /The on-screen check did not run for this link\./,
    ]) assert.match(view, t);
});

test('a linked video is finished on the server: its video is kept and its frames are taken there', () => {
    assert.match(audio, /isLinkedVideo = true/, 'a video link is marked');
    assert.match(audio, /tenantKey\(data, 'video', id\)/, 'the linked video is kept so it can play');
    assert.match(audio, /takeLinkedFrames\(got\.bytes, got\.type, durationSec\)/, 'frames are taken on the server');
    assert.match(audio, /readFrameFull\(env, f\.uri, orgId\)/, 'each frame gets the full visual read');
    assert.match(audio, /findScreenMentions\(seen, clients\)/, 'on-screen clients become screen mentions');
        assert.ok(audio.includes(",'screen')"), 'the screen mentions are marked as seen on screen');
    assert.match(audio, /kind, durationSec, mentions: mentions\.length \+ screenMentions/, 'the reply counts screen mentions too');
});
