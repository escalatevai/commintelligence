import test from 'node:test';
import assert from 'node:assert/strict';
import { compareNegativeShare, MIN_SENTIMENT_SAMPLE, MIN_SENTIMENT_SHIFT_PP } from '../src/dashboard/sentiment-comparison.ts';

test('sentiment comparison requires the minimum sample in both periods', () => {
    assert.equal(MIN_SENTIMENT_SAMPLE, 10);
    assert.equal(compareNegativeShare({ tagged: 9, negative: 9 }, { tagged: 10, negative: 0 }).status, 'insufficient');
    assert.equal(compareNegativeShare({ tagged: 10, negative: 10 }, { tagged: 9, negative: 0 }).status, 'insufficient');
    assert.deepEqual(compareNegativeShare({ tagged: 10, negative: 10 }, { tagged: 10, negative: 0 }), {
        status: 'shift', currentPct: 100, previousPct: 0, shift: 100,
    }, 'exactly 10 tagged articles in each period is enough');
});

test('sentiment comparison reports a shift at exactly 15 percentage points in either direction', () => {
    assert.equal(MIN_SENTIMENT_SHIFT_PP, 15);
    assert.deepEqual(compareNegativeShare({ tagged: 100, negative: 15 }, { tagged: 100, negative: 0 }), {
        status: 'shift', currentPct: 15, previousPct: 0, shift: 15,
    });
    assert.deepEqual(compareNegativeShare({ tagged: 100, negative: 0 }, { tagged: 100, negative: 15 }), {
        status: 'shift', currentPct: 0, previousPct: 15, shift: -15,
    });
});

test('sentiment comparison hides changes below 15 percentage points without rounding them up', () => {
    assert.equal(compareNegativeShare({ tagged: 100, negative: 14 }, { tagged: 100, negative: 0 }).status, 'stable');
    assert.equal(compareNegativeShare({ tagged: 200, negative: 29 }, { tagged: 200, negative: 0 }).status, 'stable', '14.5 points rounds to 15 for display but remains below the threshold');
});
