import { Paperclip } from 'lucide-react'

/** Google-style file picker: a pill button and the chosen file name. */
export function FileField({
  id,
  accept,
  multiple = false,
  selected,
  onFiles,
  className,
}: {
  id: string
  accept?: string
  multiple?: boolean
  selected?: string
  onFiles: (files: File[]) => void
  className?: string
}) {
  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-2.5 ${className ?? ''}`}>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="peer sr-only"
        onChange={(e) => onFiles(Array.from(e.target.files ?? []))}
      />
      <label
        htmlFor={id}
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13.5px] font-medium text-brand-text transition-colors hover:border-[#d2e3fc] hover:bg-[#f8fbff] peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40"
      >
        <Paperclip className="size-4" aria-hidden />
        {selected ? (multiple ? 'Change files' : 'Change file') : multiple ? 'Choose files' : 'Choose file'}
      </label>
      <span className={`min-w-0 truncate text-[13px] ${selected ? 'text-fg' : 'text-faint'}`}>{selected || 'No file chosen'}</span>
    </div>
  )
}
