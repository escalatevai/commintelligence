export const MIN_SENTIMENT_SAMPLE = 10;
export const MIN_SENTIMENT_SHIFT_PP = 15;

export interface SentimentSample { tagged: number; negative: number }

export type SentimentComparison =
    | { status: 'insufficient'; currentTagged: number; previousTagged: number }
    | { status: 'stable'; currentPct: number; previousPct: number; shift: number }
    | { status: 'shift'; currentPct: number; previousPct: number; shift: number };

export function compareNegativeShare(current: SentimentSample, previous: SentimentSample): SentimentComparison {
    if (current.tagged < MIN_SENTIMENT_SAMPLE || previous.tagged < MIN_SENTIMENT_SAMPLE) {
        return { status: 'insufficient', currentTagged: current.tagged, previousTagged: previous.tagged };
    }
    const currentShare = (current.negative / current.tagged) * 100;
    const previousShare = (previous.negative / previous.tagged) * 100;
    const currentPct = Math.round(currentShare);
    const previousPct = Math.round(previousShare);
    const shift = Math.round(currentShare - previousShare);
    return Math.abs(currentShare - previousShare) >= MIN_SENTIMENT_SHIFT_PP
        ? { status: 'shift', currentPct, previousPct, shift }
        : { status: 'stable', currentPct, previousPct, shift };
}
