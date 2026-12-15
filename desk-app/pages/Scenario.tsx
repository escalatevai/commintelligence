import { Check, Copy, Loader2, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'

import { ApiError, post } from '../lib/api'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { ErrorNote, PageHead } from '../components/Bits'

/* Scenario Planner: write a possible crisis and get a three-stage response
   plan from the AI (POST /api/ai, same prompt as the full app). The plan is
   an AI suggestion for a person to review. It is not a fact or a forecast. */

type Plan = { immediate: string[]; shortTerm: string[]; longTerm: string[] }
type AiReply = { result?: unknown; grounded?: number; error?: string }

const STAGES: { key: keyof Plan; label: string; long: string }[] = [
  { key: 'immediate', label: 'Immediate', long: 'Immediate actions (first 24 hours)' },
  { key: 'shortTerm', label: 'Short-term', long: 'Short-term strategy (week 1)' },
  { key: 'longTerm', label: 'Long-term', long: 'Long-term recovery' },
]

const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : typeof v === 'string' && v.trim() ? [v.trim()] : []

const normalise = (raw: unknown): Plan => {
  let r: Record<string, unknown> = {}
  if (typeof raw === 'string') {
    try {
      r = JSON.parse(raw) as Record<string, unknown>
    } catch {
      r = {}
    }
  } else if (raw && typeof raw === 'object') {
    r = raw as Record<string, unknown>
  }
  return { immediate: asList(r.immediate), shortTerm: asList(r.shortTerm), longTerm: asList(r.longTerm) }
}

export function Scenario() {
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [planTitle, setPlanTitle] = useState('')
  const [stage, setStage] = useState<'all' | keyof Plan>('all')
  const [copied, setCopied] = useState(false)

  const generate = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !details.trim()) {
      setError('Enter a scenario title and details first.')
      return
    }
    setBusy(true)
    setError('')
    setCopied(false)
    const prompt = `You are a crisis communications expert. Create a strategic response plan for the following scenario:
Title: "${title.trim()}"
Details: "${details.trim()}"

Structure the plan into three phases.
Return a single valid JSON object with three keys:
1. "immediate": An array of 3-4 strings detailing actions for the first 24 hours.
2. "shortTerm": An array of 3-4 strings for actions during the first week.
3. "longTerm": An array of 3-4 strings for recovery and reputation rebuilding actions.`
    try {
      const res = await post<AiReply>('/api/ai', { prompt })
      const next = normalise(res.result)
      if (!next.immediate.length && !next.shortTerm.length && !next.longTerm.length) {
        throw new Error('The AI reply did not contain a plan. Try again.')
      }
      setPlan(next)
      setPlanTitle(title.trim())
      setStage('all')
    } catch (err) {
      setPlan(null)
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Could not generate the plan.')
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!plan) return
    const text =
      `Response plan: ${planTitle}\n\n` +
      STAGES.filter((s) => plan[s.key].length)
        .map((s) => `${s.long}\n` + plan[s.key].map((x) => `- ${x}`).join('\n'))
        .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Could not copy to the clipboard.')
    }
  }

  const empty = plan && STAGES.every((s) => plan[s.key].length === 0)
  const shown = STAGES.filter((s) => plan && plan[s.key].length && (stage === 'all' || stage === s.key))

  return (
    <section>
      <PageHead title="Scenario Planner" sub="Describe a possible crisis and get a three-stage response plan: first 24 hours, week 1, and long-term recovery. The plan is an AI suggestion for a person to review. It is not a fact or a forecast." />

      <form onSubmit={generate} className="mt-5 rounded-card border border-line bg-surface p-4">
        <div className="grid gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] text-muted" htmlFor="sc-title">
            Scenario title
            <Input
              id="sc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Example: Product contamination allegation"
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted" htmlFor="sc-details">
            Scenario details
            <Textarea
              id="sc-details"
              rows={5}
              maxLength={3000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the exposure, who is affected, and what has been said publicly so far."
              required
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-faint">Answers take about 10 seconds. The run uses one AI request.</span>
            <Button type="submit" disabled={busy || !title.trim() || !details.trim()}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ShieldAlert className="size-4" aria-hidden />}
              {busy ? 'Generating…' : 'Generate response plan'}
            </Button>
          </div>
        </div>
      </form>

      <ErrorNote message={error} />

      {busy && !plan && (
        <div className="mt-5 rounded-card border border-line bg-surface/60 p-8 text-center" aria-busy="true">
          <Loader2 className="mx-auto size-5 animate-spin text-brand-text" aria-hidden />
          <p className="mt-2 text-[13.5px] text-muted">AI is building the response plan…</p>
        </div>
      )}

      {!plan && !busy && !error && (
        <div className="mt-5 rounded-card border border-line bg-surface/60 p-8 text-center">
          <ShieldAlert className="mx-auto size-6 text-faint" aria-hidden />
          <p className="mt-2 text-[15px] text-fg">Define a scenario</p>
          <p className="mx-auto mt-1 max-w-[560px] text-[13.5px] leading-relaxed text-muted">Fill in the title and details to generate a strategic response plan.</p>
        </div>
      )}

      {plan && !empty && (
        <div className="mt-5 grid gap-3">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-medium text-fg">Response plan: {planTitle}</h2>
                <p className="mt-1 text-[12px] text-faint">AI suggestion. Check each action with your team before you use it.</p>
              </div>
              <Button type="button" variant="outline" onClick={copy}>
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {copied ? 'Copied' : 'Copy plan'}
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Plan stages">
              {(['all', ...STAGES.filter((s) => plan[s.key].length).map((s) => s.key)] as const).map((k) => {
                const label = k === 'all' ? 'All' : STAGES.find((s) => s.key === k)!.label
                const on = stage === k
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setStage(k as 'all' | keyof Plan)}
                    className={
                      on
                        ? 'rounded-control border border-brand/40 bg-brand/12 px-3 py-1.5 text-[12.5px] text-brand-text'
                        : 'rounded-control border border-line px-3 py-1.5 text-[12.5px] text-muted hover:text-fg'
                    }
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </Card>

          {shown.map((s) => (
            <Card key={s.key} className="p-5">
              <h3 className="text-[15px] font-medium text-fg">{s.long}</h3>
              <ol className="mt-3 grid gap-2.5">
                {plan[s.key].map((item, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-relaxed text-fg">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand/15 text-[11px] font-medium text-brand-text">{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
