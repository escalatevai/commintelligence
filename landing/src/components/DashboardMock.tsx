import { motion } from 'motion/react'
import { ArrowRight, ClipboardList, FileText, Image, Search, ShieldCheck } from 'lucide-react'

import { LogoMark } from './Logo'
import { cx } from '../lib/cx'

// A still of the Verification workspace: the four checks, and the evidence
// guide. Every card states what it does and what it cannot prove, because
// PRVAIL is a lead for a person to check, not a deepfake detector.

const tracks = [
  {
    kicker: 'Validate a file',
    title: 'Image Check',
    body: "Reads the file's own provenance data (Content Credentials, metadata and AI markers), then adds an optional AI visual review.",
    note: 'Cannot prove an image is real.',
    icon: Image,
    action: 'Check an image',
    tone: 'note',
  },
  {
    kicker: 'Verify a claim',
    title: 'Claim Check',
    body: 'Compares a claim or rumour with stored Malaysian news in four languages.',
    note: 'Every point links to its source.',
    icon: Search,
    action: 'Check a claim',
    tone: 'good',
  },
  {
    kicker: 'Read a text',
    title: 'Content Risk Check',
    body: 'Reads a message or post for manipulation signals and sensitivity risk.',
    note: 'An opinion to guide your next check.',
    icon: FileText,
    action: 'Check a text',
    tone: 'watch',
  },
  {
    kicker: 'Record the review',
    title: 'Case Files',
    body: 'Keeps observations and conclusions apart, with links and file hashes.',
    note: 'Corroborated or disputed needs an independent source.',
    icon: ClipboardList,
    action: 'Open Case Files',
    tone: 'note',
  },
] as const

const levels = [
  {
    level: 'Firm evidence',
    body: 'A valid signed Content Credential, an independent source with a link, or a second outlet that confirms the same fact.',
  },
  {
    level: 'Supporting signals',
    body: 'Metadata markers, a named generator, camera data, several stored headlines, or a file hash.',
  },
  {
    level: 'AI opinion',
    body: 'A visual review, text risk reading or claim assessment. Labelled as an estimate, and it never proves an image is real.',
  },
]

export function DashboardMock() {
  return (
    <div className="depth relative w-full overflow-hidden rounded-window bg-surface text-left shadow-glow">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
        <div className="flex items-center gap-2.5">
          <LogoMark className="h-4" />
          <span className="text-[13px] font-semibold">Verification workspace</span>
          <span className="hidden text-[12px] text-faint sm:inline">Sample view</span>
        </div>
        <span className="rounded-[6px] border border-line bg-surface-2 px-2 py-1 text-[11px] text-muted">Snapshot</span>
      </div>

      <div className="px-4 pt-4 sm:px-5">
        <div className="flex flex-col gap-2 rounded-[10px] border border-line border-l-[3px] border-l-fg/25 bg-surface px-4 py-3 text-[12px] sm:flex-row sm:items-center sm:gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-[5px] bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
            <ShieldCheck className="size-3" />
            LEAD, NOT PROOF
          </span>
          <p className="text-muted">
            Validate what you are shown, verify it against independent sources, then record the evidence. PRVAIL is not a deepfake detector.
          </p>
        </div>
      </div>

      <div className="grid gap-3 p-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))] sm:px-5">
        {tracks.map((m, i) => (
          <motion.article
            key={m.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 + i * 0.08, duration: 0.5 }}
            className="depth relative flex flex-col rounded-[12px] bg-surface p-4 shadow-[0_1px_2px_rgb(56_44_26/0.05)]"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-faint">{m.kicker}</p>
              <m.icon className="size-3.5 shrink-0 text-faint" />
            </div>
            <p className="mt-2 text-[17px] font-semibold leading-tight tracking-[-0.01em]">{m.title}</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{m.body}</p>

            <div
              className={cx(
                'mt-3 flex items-start gap-2 rounded-[8px] border px-2.5 py-2 text-[11px] leading-snug',
                m.tone === 'watch'
                  ? 'border-[#ecd6a8] bg-[#fdf4e2] text-[#7a5210]'
                  : m.tone === 'good'
                    ? 'border-[#cfe0e8] bg-[#eef6f9] text-[#265b70]'
                    : 'border-line bg-surface-2 text-muted',
              )}
            >
              <span>{m.note}</span>
            </div>

            <p className="mt-auto pt-3 text-[11px] font-medium text-warm">
              {m.action} <span aria-hidden>→</span>
            </p>
          </motion.article>
        ))}
      </div>

      <div className="grid gap-3 px-4 pb-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))] sm:px-5">
        <div className="depth relative rounded-[12px] bg-surface p-4 shadow-[0_1px_2px_rgb(56_44_26/0.05)]">
          <div className="flex items-center gap-2">
            <p className="text-[12px] font-medium">What counts as evidence</p>
            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#e6f2ec] px-1.5 py-0.5 text-[10px] font-medium text-[#2c6b4f]">
              Guide
            </span>
          </div>
          <dl className="mt-3 flex flex-col gap-2.5">
            {levels.map((l) => (
              <div key={l.level}>
                <dt className="text-[11px] font-semibold text-fg">{l.level}</dt>
                <dd className="text-[11px] leading-relaxed text-muted">{l.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="depth relative rounded-[12px] bg-surface p-4 shadow-[0_1px_2px_rgb(56_44_26/0.05)]">
          <div className="flex items-center gap-2">
            <p className="text-[12px] font-medium">How to validate in three steps</p>
            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#efe9fb] px-1.5 py-0.5 text-[10px] font-medium text-[#5b3ba8]">
              Method
            </span>
          </div>
          <ol className="mt-3 flex flex-col gap-2 text-[11px] leading-relaxed text-muted">
            <li>
              <span className="font-semibold text-fg">1. Find the original.</span> Who published it first? Look for Content
              Credentials in the file.
            </li>
            <li>
              <span className="font-semibold text-fg">2. Check it against independent sources.</span> Run the claim through
              Claim Check, then open the stored headlines and the original outlet.
            </li>
            <li>
              <span className="font-semibold text-fg">3. Record what you found.</span> Keep observations and conclusions apart
              in Case Files, then export a report.
            </li>
          </ol>
          <p className="mt-auto flex items-center gap-1.5 pt-3 text-[11px] font-medium text-warm">
            No tool here proves an image is real or a claim is false <ArrowRight className="size-3" />
          </p>
        </div>
      </div>
    </div>
  )
}
