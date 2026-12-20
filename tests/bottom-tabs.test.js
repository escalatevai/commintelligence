import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { transformSync } from 'esbuild';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const B = await import('data:text/javascript;base64,' + Buffer.from(transformSync(read('../bottom-tabs.ts'), { loader: 'ts', format: 'esm' }).code).toString('base64'));

test('four daily destinations and a More button; a view outside them highlights More', () => {
    assert.deepEqual(B.TABS.map((t) => t.label), ['Today', 'Monitor', 'Verify', 'V.Ai']);
    assert.equal(B.tabFor('signal-feed-view'), 'signal-feed-view');
    assert.equal(B.tabFor('measure-objectives-view'), null, 'Measure is under More');
    assert.equal(B.tabFor(null), null);
});

test('the bar only forwards to what exists, clears the home indicator, and More opens the screen sheet', () => {
    const src = read('../bottom-tabs.ts'), css = read('../index.css');
    assert.match(src, /more\.addEventListener\('click', \(\) => sheet\.open\(\)\)/, 'More opens the sheet');
    assert.match(src, /data-sheet-settings/, 'the sheet keeps a way into the account settings');
    assert.match(css, /\.phone-sheet \{ position: fixed; inset: auto 0 0 0;/, 'the sheet sits at the bottom');
    assert.match(css, /padding: 0\.25rem 0\.25rem calc\(0\.25rem \+ env\(safe-area-inset-bottom\)\)/, 'clears the home indicator');
    assert.match(css, /\.bottom-tabs, \.mobile-strip \{ display: none; \}/, 'not on a wide screen');
    assert.match(src, /banner\.hidden = !DESKTOP_ONLY\.includes/, 'a laptop-first screen says so on a phone');
    assert.match(css, /\.desk-banner:not\(\[hidden\]\) \{ display: block; \}/);
    assert.match(read('../index.tsx'), /initBottomTabs\(\(view\) => switchView\(view\)\)/);
});

test('the chips under the header list the screens in the current menu group', () => {
    const src = read('../bottom-tabs.ts'), css = read('../index.css');
    assert.match(src, /export function sectionsFor/, 'the chips are read from the menu');
    assert.match(src, /chips\.hidden = sections\.length < 2/, 'one screen needs no chip row');
    assert.match(src, /header\.after\(chips\)/, 'the row sits under the header');
    assert.match(css, /\.phone-chips__chip\.is-current/, 'the current screen is marked');
    assert.match(css, /--phone-accent: #0f766e/, 'the shell has one teal accent');
    assert.match(read('../index.tsx'), /initBottomTabs\(\(view\) => switchView\(view\)\)/);
});

test('the phone offers fewer screens: desktop-only entries exist in the menu, and the daily ones are never hidden', async () => {
    const { DESKTOP_ONLY } = await import('../bottom-tabs.ts');
    const { readFileSync } = await import('node:fs');
    const app = readFileSync(new URL('../index.tsx', import.meta.url), 'utf8');
    for (const v of DESKTOP_ONLY) assert.match(app, new RegExp(`class="sub-nav-item[^"]*" data-view="${v}"`), v + ' is not a menu entry');
    for (const v of ['attention-view', 'dashboard-overview-view', 'client-coverage-view', 'signal-feed-view', 'veritas-claim-view', 'aegis-3r-view', 'aegis-reputation-view', 'signal-audio-view', 'signal-image-analysis-view']) assert.ok(!DESKTOP_ONLY.includes(v), v + ' must stay on the phone');
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
    assert.match(css, /\[data-desk\]\) \{ display: none; \}/);
});
