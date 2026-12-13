import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('../index.css'), app = read('../index.tsx');
// the last block of rules for the side navigation: the one that wins
const block = css.slice(css.lastIndexOf('/* ==========================================================================\n   SIDEBAR: SUBTLE BLACK GLASS'));

test('the sidebar is subtle black glass: a see-through black, a blur behind it, one hairline edge', () => {
    assert.match(block, /#app-container \.sidebar \{\s*background: linear-gradient\(180deg, rgba\(24, 24, 27, 0\.82\), rgba\(9, 9, 11, 0\.72\)\) !important;/);
    assert.match(block, /#app-container \.sidebar \{[^}]*backdrop-filter: blur\(20px\) saturate\(140%\) !important;/);
    assert.match(block, /#app-container \.sidebar \{[^}]*border-right: 1px solid rgba\(255, 255, 255, 0\.09\) !important/);
    // where blur is unsupported the panel is simply dark and solid
    assert.match(block, /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\) \{\s*html\[data-theme\] body #app-container \.sidebar \{\s*background: linear-gradient\(180deg, #18181b, #0b0b0d\) !important;/);
});

test('it is responsive: 16rem, 13.5rem on a small desktop, a 4rem rail folded, and the page column follows', () => {
    assert.match(block, /@media \(min-width: 769px\) \{\s*html\[data-theme\] body #app-container \{\s*--rail-w: 16rem;\s*grid-template-columns: var\(--rail-w\) minmax\(0, 1fr\);/);
    assert.match(block, /body\.sidebar-collapsed #app-container \{ --rail-w: 4rem; \}/);
    assert.match(block, /@media \(min-width: 769px\) and \(max-width: 1024px\) \{\s*html\[data-theme\] body:not\(\.sidebar-collapsed\) #app-container \{ --rail-w: 13\.5rem; \}/);
    // the same rail width sets the panel and the page column, so they never disagree
    assert.match(block, /html\[data-theme\] body #app-container \.sidebar \{\s*width: var\(--rail-w\);/);
    assert.match(block, /html\[data-theme\] body:not\(\.sidebar-collapsed\) #app-container \.sidebar \{ width: var\(--rail-w\); \}/);
    assert.match(block, /@media \(max-width: 768px\) \{[^}]*\.sidebar \{[^}]*box-shadow: 0 24px 60px -20px rgba\(0, 0, 0, 0\.75\) !important;/);
    assert.match(block, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.sidebar \{ transition: none; \}/);
});

test('the logo sits in a white badge and the caption stays on one line', () => {
    assert.match(block, /body:not\(\.sidebar-collapsed\) #app-container \.sidebar__logo-wrapper \{[^}]*background: #ffffff;/);
    assert.match(block, /#app-container \.sidebar__logo \{[^}]*height: 48px !important;/);
    assert.match(block, /#app-container \.sidebar__tagline \{[^}]*white-space: nowrap;/);
    assert.match(block, /#app-container \.sidebar__collapse \{[^}]*position: absolute;/);
    assert.match(block, /sidebar-collapsed #app-container \.sidebar__header::before \{\s*background: #ffffff url\('\/logo\.png\?v=1'\) center \/ 78% no-repeat !important;/);
});

test('folded to the rail, every section icon keeps its name as a tooltip', () => {
    assert.match(app, /if \(label\) \{ item\.setAttribute\('aria-label', label\); item\.title = label; \}/);
});
