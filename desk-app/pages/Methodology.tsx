import { ArrowUpRight, BookOpen } from 'lucide-react'

import { Card } from '../components/ui/card'
import { PageHead } from '../components/Bits'

/* Methodology: a short reference for the AMEC evaluation chain used across
   the desk. It links to the screens that hold each part. The full reference
   lives in the full app. */

const STAGES = [
  { key: 'Objectives', text: 'What change do you want, for whom, by when? Set a measurable target first.', where: 'Objectives & Report' },
  { key: 'Inputs', text: 'What you put in: budget, staff hours, tools.', where: 'Outcomes & Impact (stage: Inputs)' },
  { key: 'Activities', text: 'What you did: releases, events, posts, pitches.', where: 'Outcomes & Impact (stage: Activities)' },
  { key: 'Outputs', text: 'What went out: coverage, mentions, reach. Coverage is an output, not a result.', where: 'Coverage, Clippings, Reports' },
  { key: 'Out-takes', text: 'What people took out: awareness, recall, understanding. Usually a survey.', where: 'Outcomes & Impact (stage: Out-takes)' },
  { key: 'Outcomes', text: 'What people did: enquiries, sign-ups, visits, changed behaviour.', where: 'Outcomes & Impact (stage: Outcomes)' },
  { key: 'Impact', text: 'What changed for the organisation: sales, share, reputation score.', where: 'Outcomes & Impact (stage: Organisational impact)' },
]

export function Methodology() {
  return (
    <section>
      <PageHead title="Methodology" sub="How the desk turns stored coverage into an evaluation chain based on the AMEC Barcelona Principles 4.0 and the Integrated Evaluation Framework." />

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <Card className="p-4">
          <h2 className="text-[15px] font-medium text-fg">Coverage is an output</h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">Mentions, reach and tone show that a message went out. They do not show that anything changed. Pair them with out-takes, outcomes and impact that you measured yourself.</p>
        </Card>
        <Card className="p-4">
          <h2 className="text-[15px] font-medium text-fg">No AVEs</h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">The desk does not put a money value on coverage. Advertising value equivalents are not a measure of communication results.</p>
        </Card>
        <Card className="p-4">
          <h2 className="text-[15px] font-medium text-fg">Real figures only</h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">The AI guide explains the method and never invents a result. Tone and risk tags are estimates with a confidence, not facts. Enter only values you can source.</p>
        </Card>
      </div>

      <h2 className="mt-6 text-[12px] uppercase tracking-[0.08em] text-faint">The evaluation chain</h2>
      <div className="mt-2 grid gap-2">
        {STAGES.map((s, i) => (
          <Card key={s.key} className="flex items-start gap-3 p-4">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand/15 text-[12px] font-medium text-brand-text">{i + 1}</span>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-medium text-fg">{s.key}</h3>
              <p className="mt-0.5 text-[13.5px] leading-relaxed text-muted">{s.text}</p>
              <p className="mt-1 text-[12px] text-brand-text">Where: {s.where}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-5 p-4">
        <div className="flex items-center gap-2 text-brand-text">
          <BookOpen className="size-4" aria-hidden />
          <h2 className="text-[14px] font-medium">Next steps</h2>
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">Set one objective, add the outcomes and impact you can measure, then read the gap with the AMEC Guide. The full reference and sources are in the full app.</p>
        <a href="/workspace/" target="_top" className="mt-2 inline-flex items-center gap-1 text-[13px] text-brand-text hover:underline">
          Open the full app
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </Card>
    </section>
  )
}
