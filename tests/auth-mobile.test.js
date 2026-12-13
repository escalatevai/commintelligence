import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// the last block of rules for the account form: the one that wins
const block = css.slice(css.lastIndexOf('/* ==========================================================================\n   SIGN-UP ON A PHONE'));

test('on a phone the sign-up card starts at the top, so all of it can be reached', () => {
    assert.match(block, /@media \(max-width: 640px\) \{\s*#auth-overlay \{\s*align-items: flex-start;/);
    assert.match(block, /#auth-overlay \{\s*align-items: flex-start;\s*padding: 0\.75rem 0\.75rem calc\(1rem \+ env\(safe-area-inset-bottom\)\);/);
    assert.match(block, /@media \(max-height: 560px\) \{\s*#auth-overlay \{ align-items: flex-start; \}/, 'a short screen also starts at the top');
});

test('the phone form is compact: 46px fields, tight gaps, smaller consent words', () => {
    assert.match(block, /#auth-overlay \.auth-card input:not\(\[type="checkbox"\]\) \{ min-height: 46px;/);
    assert.match(block, /#auth-overlay \.auth-card #auth-submit \{ min-height: 48px; \}/);
    assert.match(block, /#auth-overlay \.form-control \{ margin-bottom: 0\.7rem !important; \}/);
    assert.match(block, /#auth-overlay \.auth-consent label \{ font-size: 0\.8125rem; line-height: 1\.4; \}/);
    assert.match(block, /#auth-overlay \.auth-consent \.text-secondary\[lang="ms"\] \{ font-size: 0\.75rem;/);
});
