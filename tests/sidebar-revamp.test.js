import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('../index.css'), app = read('../index.tsx');
const block = css.slice(css.lastIndexOf('/* ---- Side navigation, revamped ----'));

test('the sidebar has a search box that opens the command palette, and three labelled groups', () => {
    assert.match(app, /<button type="button" class="sidebar__search" data-open-palette aria-label="Search and jump">/);
    assert.match(read('../command-palette.ts'), /closest\?\.\('\[data-open-palette\]'\)/, 'anything marked data-open-palette opens it');
    const groups = [...app.matchAll(/<div class="nav-group" role="presentation">([^<]+)<\/div>/g)].map((m) => m[1]);
    assert.deepEqual(groups, ['Intelligence', 'Act &amp; measure', 'Team']);
    // the labels sit before the right sections: Monitor, Engage and Workspace
    for (const [label, parent] of [['Intelligence', 'signal'], ['Act &amp; measure', 'amplify'], ['Team', 'workspace']])
        assert.match(app, new RegExp('nav-group" role="presentation">' + label + '</div>\\s*<div class="nav-pillar">\\s*<div class="nav-item" data-parent="' + parent + '">'), label);
});

test('every section row has its icon, expanded and collapsed', () => {
    assert.match(block, /\.sidebar \.nav-item__content > svg \{ display: block; flex: none; \}/);
    assert.ok(!/nav-item__content > svg \{ display: none; \}[^]*Side navigation, revamped/.test(css.slice(css.lastIndexOf('/* ---- Side navigation, revamped ----'))), 'nothing in the revamp hides them again');
    assert.equal((app.match(/<div class="nav-pillar">/g) || []).length, 7, 'seven sections');
});

test('the sidebar is black in both themes with a yellow active mark', () => {
    assert.match(css, /html\[data-theme\] body #app-container \.sidebar \{\s*background: #09090b !important;/);
    assert.match(css, /\.sub-nav-item\.active \{\s*background: rgba\(250, 204, 21, 0\.14\) !important;/);
    assert.match(css, /\.nav-item\.active \{ box-shadow: inset 4px 0 0 var\(--app-accent\) !important; \}/, 'the active mark is a yellow bar');
});

test('collapsed, the rail is icons with the search as an icon', () => {
    assert.ok(css.includes('background: #09090b !important'), 'the collapsed rail stays black');
    assert.match(block, /body\.sidebar-collapsed #app-container \.sidebar :is\(\.sidebar__search-text, \.sidebar__search kbd, \.nav-group\) \{ display: none; \}/);
});

test('the dark theme keeps the black rail: the light rules apply to the light theme only', () => {
    const lightRules = block.split('\n').filter((l) => /^html\[data-theme="light"\]/.test(l.trim()));
    assert.ok(lightRules.length > 15);
    assert.match(css, /html\[data-theme\] body #app-container \.sidebar \{ background: #000000; border-right: 1px solid #1f1f1f; \}/);
});
