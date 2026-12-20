import { betaForm } from '../content'

export function EarlyAccessForm({ withInvite = false }: { withInvite?: boolean }) {
  return (
    <div className="mt-8 border-t border-line pt-8">
      <a
        href={withInvite ? '/workspace/?access=invite#invite' : '/workspace/?access=1'}
        className="inline-flex h-12 items-center justify-center rounded-control-lg bg-accent px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-14px_rgb(14_107_98/0.9)] transition-colors hover:bg-[#0a5c54]"
      >
        {withInvite ? 'Enter your invitation code' : betaForm.submit}
      </a>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        Your request goes through PRVAIL’s existing early-access form and privacy checks.
      </p>
    </div>
  )
}
