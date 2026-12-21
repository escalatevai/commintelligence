import { BookOpen, Loader2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Textarea } from '../components/ui/textarea'
import { ClientSelect, ErrorNote, PageHead } from '../components/Bits'

/* AMEC Guide: the AI measurement guide (POST /api/amec-guide). It explains
   the AMEC framework in plain words and gives steps for this app. It never
   invents results, numbers or outcomes, and never suggests AVE. */

type Step = { title: string; where: string; how: string; example: string }
type GuideData = { answer: string; steps: Step[]; gap: string; model?: string | null }

export function Guide() {
  const [question, setQuestion] = useState('')
  const [clientId, setClientId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<GuideData | null>(null)

  const ask = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setResult(await post<GuideData>('/api/amec-guide', { question: question.trim(), ...(clientId ? { clientId } : {}) }))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The guide could not answer right now.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <PageHead title="AMEC Guide" sub="Ask how to measure communication with the AMEC Barcelona Principles 4.0 and the Integrated Evaluation Framework. The guide works from your evaluation gaps and points to screens in this desk.">
        <ClientSelect value={clientId || 'all'} onChange={(v) => setClientId(v === 'all' ? '' : v)} allowAll allLabel="All coverage" />
      </PageHead>

      <form onSubmit={ask} className="mt-5 rounded-card border border-line bg-surface p-4">
        <label htmlFor="guide-q" className="text-[13px] text-muted">
          Your question
        </label>
        <Textarea
          id="guide-q"
          rows={3}
          maxLength={600}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Example: Our client has media coverage but no results. What should we add first?"
          className="mt-1.5"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] text-faint">Leave empty for the first step to take. Answers take about 10 seconds.</span>
          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
            {busy ? 'Thinking…' : 'Ask the guide'}
          </Button>
        </div>
      </form>

      <ErrorNote message={error} />

      {result && (
        <div className="mt-5 grid gap-3">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-brand-text">
              <BookOpen className="size-4" aria-hidden />
              <span className="text-[12px] uppercase tracking-[0.08em]">The guide says</span>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-fg">{result.answer}</p>
            {result.gap && <p className="mt-3 rounded-control border border-brand/25 bg-brand/10 px-3 py-2 text-[13.5px] text-fg">Fill first: {result.gap}</p>}
          </Card>

          {result.steps.length > 0 && (
            <Card className="p-5">
              <h2 className="text-[15px] font-medium text-fg">Steps</h2>
              <ol className="mt-3 grid gap-4">
                {result.steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-control bg-brand/12 text-[12px] font-medium text-brand-text">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium text-fg">{s.title}</p>
                      {s.where && <p className="mt-0.5 text-[12.5px] text-brand-text">Where: {s.where}</p>}
                      {s.how && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{s.how}</p>}
                      {s.example && <p className="mt-1 text-[12.5px] italic leading-relaxed text-faint">Example: {s.example}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          <p className="text-[12px] text-faint">The guide explains the method and never invents a result. Enter your own figures in Objectives and Outcomes &amp; Impact.</p>
        </div>
      )}
    </section>
  )
}
