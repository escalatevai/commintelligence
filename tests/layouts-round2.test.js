import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const block = (from, to) => css.slice(css.indexOf(from), to ? css.indexOf(to, css.indexOf(from)) : undefined);
const today = block('LAYOUTS ROUND 2: TODAY', 'LAYOUTS ROUND 2: CONTENT CALENDAR');
const calendar = block('LAYOUTS ROUND 2: CONTENT CALENDAR', 'LAYOUTS ROUND 2: CAMPAIGN PERFORMANCE');
const perf = block('LAYOUTS ROUND 2: CAMPAIGN PERFORMANCE');

test('round 2 keeps the round 1 blocks that came before it', () => {
    const iSimple = css.indexOf('SIMPLE, CRISP LAYOUTS');
    const iCanvas = css.indexOf('APP CANVAS: DEEP TECH BACKGROUND');
    const iToday = css.indexOf('LAYOUTS ROUND 2: TODAY');
    assert.ok(iSimple > 0 && iCanvas > iSimple && iToday > iCanvas, 'SIMPLE, canvas, then round 2');
});

test('today: one column on a phone, gap of one rem between cards', () => {
    assert.match(today, /#attention-view \.today-grid \{[^}]*gap: 1rem/);
    assert.match(today, /@media \(max-width: 640px\) \{[\s\S]*#attention-view \.today-grid \{ grid-template-columns: 1fr; \}/);
    assert.match(today, /#attention-view \.today-head p \{[^}]*max-width: 68ch/);
});

test('content calendar: phone lists days instead of crushing seven columns', () => {
    assert.match(calendar, /\.mk-cal-nav \{[^}]*grid-template-columns: auto 1fr auto auto/);
    assert.match(calendar, /@media \(max-width: 640px\) \{[\s\S]*\.mk-cal \{ grid-template-columns: 1fr;/);
    assert.match(calendar, /\.mk-chip \{ flex: 1 1 10rem;[^}]*white-space: normal/);
});

test('campaign performance: picker width, one rem gaps, bars stay on screen', () => {
    assert.match(perf, /#marketing-performance-view > \.form-control \{ max-width: 28rem/);
    assert.match(perf, /\.mk-kpis \{[^}]*gap: 1rem/);
    assert.match(perf, /@media \(max-width: 640px\) \{[\s\S]*\.mk-bar-row \{ grid-template-columns: minmax\(5\.5rem, 1fr\) 1fr auto; \}/);
});

test('campaign performance: bars keep one readable width and the export action sits in the header', () => {
    assert.match(perf, /#marketing-performance-view \.mk-bars \{ max-width: 42rem; \}/);
    assert.match(perf, /@media \(max-width: 640px\) \{[\s\S]*\.mk-bars \{ max-width: none; \}/);
    const view = fs.readFileSync(new URL('../marketing-view.ts', import.meta.url), 'utf8');
    assert.match(view, /head\.querySelectorAll\('\.mk-export'\)/);
    assert.match(view, /head\.appendChild\(exportBtn\)/);
});
