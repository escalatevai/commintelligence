import { betaForm } from '../content'

export function EarlyAccessForm({ withInvite = false }: { withInvite?: boolean }) {
  return (
    <div>
      <a
        href={withInvite ? '/workspace/?access=invite#invite' : '/workspace/?access=1'}
        className="inline-flex h-12 w-full items-center justify-center rounded-control-lg bg-accent px-6 text-[15px] font-medium text-on-accent shadow-[0_1px_2px_rgb(60_64_67/0.3)] transition-colors hover:bg-accent-2 sm:w-auto"
      >
        {withInvite ? 'Enter your invitation code' : betaForm.submit}
      </a>
      <p className="mt-3 text-[12.5px] leading-relaxed text-faint">
        Your request goes through PRVAIL’s existing early-access form and privacy checks.
      </p>
    </div>
  )
}
