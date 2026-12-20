import { ArrowUpRight, CheckCircle2, Loader2, SearchCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Textarea } from '../components/ui/textarea'
import { ErrorNote, PageHead, day, when } from '../components/Bits'

/* Claim Check: compare one claim with stored news coverage
   (POST /api/claim { claim }). The verdict comes only from the stored
   headlines. With no evidence, the answer is "Unverified", never a guess. */

type Evidence = { title: string; url?: string | null; source?: string | null; publishedAt?: number; sentiment?: string | null }
type Result = {
  id?: string
  claim: string
  verdict: string | null
  confidence: string
  reasoning: string
  risk: string
  riskReason?: string
  supporting: number[]
  contradicting: number[]
  evidence: Evidence[]
  spread?: { matches: number; firstSeen?: number | null; lastSeen?: number | null; sources?: { source: string; n: number }[] }
  error?: string
  scrapeErrors?: { url: string; code: string; message: string }[]
}

const verdictVariant = (v: string | null): 'positive' | 'negative' | 'warning' | 'default' =>
  v === 'Supported' ? 'positive' : v === 'Contradicted' ? 'negative' : v === 'Mixed' ? 'warning' : 'default'

export function ClaimCheck() {
    const [claim, setClaim] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (claim.trim().length < 8) {
      setError('Enter a claim of at least 8 characters.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const r = await post<Result & { remaining?: number }>('/api/claim', { claim: claim.trim() })
      setResult(r)
      if (r.remaining !== undefined) setRemaining(r.remaining)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not check the claim.')
    } finally {
      setBusy(false)
    }
  }

  const ev = result?.evidence ?? []
  const scrapeErrors = result?.scrapeErrors ?? []

  return (
    <section>
      <PageHead title="Claim Check" sub="Check one claim against the Malaysian news stories stored on this platform. The tool reads headlines only and never uses outside knowledge." />

      <form onSubmit={submit} className="mt-5 rounded-card border border-line bg-surface p-4">
        <label className="text-[13px] text-muted" htmlFor="claim-text">
          The claim
        </label>
        <Textarea
          id="claim-text"
          rows={3}
          maxLength={500}
          value={claim}
          onChange={(e) => setClaim(e.target.value)}
          placeholder="Example: Bank X stopped all transfers to new accounts in December 2026."
          className="mt-1.5"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[12px] text-faint">{claim.length}/500 characters</span>
          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <SearchCheck className="size-4" aria-hidden />}
            {busy ? 'Checking stored coverage…' : 'Check claim'}
          </Button>
        </div>
      </form>

                  <ErrorNote message={error} />
      {result?.error && <ErrorNote message={result.error} />}

      {remaining !== null && (
        <p className="mt-2 text-[12px] text-muted">Scrapes remaining this hour: {remaining}</p>
      )}

      {scrapeErrors.length > 0 && (
        <div className="mt-3 rounded-card border border-line bg-danger/10 p-4 mb-4">
          <p className="text-[12px] text-danger">{scrapeErrors.length} scrape{scrapeErrors.length > 1 ? 's' : ''} failed</p>
          <ul className="mt-2 grid gap-2 text-[12px] text-danger">
            {scrapeErrors.map((se, i) => (
              <li key={i} className="flex items-start gap-1">
                <strong>{se.url}</strong>: {se.message}
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => postFeedback(scrapeErrors)}>Give feedback on failed scrapes</Button>
        </div>
      )}

      {result && (
        <div className="mt-5 grid gap-3">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={verdictVariant(result.verdict)}>{result.verdict ?? 'No verdict'}</Badge>
              <span className="text-[12.5px] text-muted">Confidence: {result.confidence}</span>
              <span className="text-[12.5px] text-muted">Risk if false: {result.risk}</span>
            </div>
            <p className="mt-3 text-[14.5px] leading-relaxed text-fg">{result.reasoning}</p>
                        {result.riskReason && <p className="mt-2 text-[13px] text-muted">{result.riskReason}</p>}
            {result.supporting?.length > 0 && (
              <p className="mt-2 text-[12.5px] text-muted">Supporting sources: {result.supporting.map((n) => n).join(', ')}</p>
            )}
            {result.contradicting?.length > 0 && (
              <p className="mt-2 text-[12.5px] text-muted">Contradicting sources: {result.contradicting.map((n) => n).join(', ')}</p>
            )}
            {result.spread && (
              <p className="mt-3 border-t border-line pt-3 text-[12.5px] text-muted">
                {result.spread.matches} matching {result.spread.matches === 1 ? 'story' : 'stories'}
                {result.spread.sources?.length ? ` from ${result.spread.sources.length} sources` : ''}
                {result.spread.firstSeen ? ` · first seen ${day(result.spread.firstSeen)}` : ''}
                {result.spread.lastSeen ? ` · last seen ${when(result.spread.lastSeen)}` : ''}
              </p>
            )}
          </Card>

          {ev.length > 0 && (
            <Card className="p-5">
              <h2 className="text-[15px] font-medium text-fg">Evidence used ({ev.length})</h2>
              <ul className="mt-3 grid gap-3">
                {ev.map((it, i) => {
                  const mark = result.supporting?.includes(i) ? 'Supports' : result.contradicting?.includes(i) ? 'Contradicts' : null
                  return (
                    <li key={i} className="flex items-start gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
                      <span className="mt-0.5 text-[12px] tabular-nums text-faint">{i + 1}.</span>
                      <div className="min-w-0 flex-1">
                        {it.url ? (
                          <a href={it.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 text-[14px] leading-snug text-fg hover:text-brand-text hover:underline">
                            {it.title}
                            <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          </a>
                        ) : (
                          <p className="text-[14px] leading-snug text-fg">{it.title}</p>
                        )}
                        <p className="mt-0.5 text-[12px] text-muted">{[it.source, when(it.publishedAt)].filter(Boolean).join(' · ')}</p>
                      </div>
                      {mark && <Badge variant={mark === 'Supports' ? 'positive' : 'negative'}>{mark}</Badge>}
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}
        </div>
      )}

      {!result && !busy && !error && (
        <div className="mt-5 rounded-card border border-line bg-surface/60 p-6 text-center">
          <CheckCircle2 className="mx-auto size-5 text-faint" aria-hidden />
          <p className="mt-2 text-[13.5px] text-muted">No result yet. Enter a claim to check it against stored headlines.</p>
        </div>
      )}
    </section>
  )
}

async function postFeedback(errors: { url: string; code: string; message: string }[]) {
  if (!errors.length) return;
  const selected = errors[0];
  try {
    await post('/api/feedback', { message: `Scrape failed for ${selected.url}: ${selected.message}`, rating: null })
  } catch (err) {
    // silently ignore feedback errors
  }
}
