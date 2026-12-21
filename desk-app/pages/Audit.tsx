import { RefreshCw, ScrollText } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { EmptyNote, ErrorNote, LoadingRows, PageHead, when } from '../components/Bits'
import { useLoad } from '../lib/useLoad'

/* Audit log: recent security-relevant actions by people in this
   organisation (GET /api/audit). Owners only. Network addresses are masked. */

type Entry = { id: string; actor: string; action: string; target?: string | null; detail?: string | null; ip?: string | null; createdAt: number }

export function Audit() {
  const { data, error, loading, reload } = useLoad<{ entries: Entry[]; hasMore: boolean }>('/api/audit')
  const [query, setQuery] = useState('')
  const entries = data?.entries ?? []
  const q = query.trim().toLowerCase()
  const shown = q ? entries.filter((e) => `${e.actor} ${e.action} ${e.target ?? ''} ${e.detail ?? ''}`.toLowerCase().includes(q)) : entries

  return (
    <section>
      <PageHead title="Audit Log" sub="Recent actions by people in your organisation: sign-ins, changes to objects, exports and team changes. Owners only. Network addresses are masked.">
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by person or action" aria-label="Filter audit log" className="w-[230px]" />
        <Button type="button" variant="outline" onClick={reload}>
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
          Refresh
        </Button>
      </PageHead>

      <ErrorNote message={error} />
      {loading && !data && <LoadingRows count={4} />}

      {!loading && !error && data && shown.length === 0 && (
        <EmptyNote icon={ScrollText} title={entries.length ? 'No entry matches that filter.' : 'No audit entries yet.'} text={entries.length ? 'Clear the search to see every entry.' : 'Actions appear here as people use the workspace.'} />
      )}

      {shown.length > 0 && (
        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow className="border-0">
                <TableHead>When</TableHead>
                <TableHead>Person</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.slice(0, 100).map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap text-muted">{when(e.createdAt)}</TableCell>
                  <TableCell className="text-fg">{e.actor}</TableCell>
                  <TableCell className="text-muted">{e.action}</TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted">{e.target || '—'}</TableCell>
                  <TableCell className="max-w-[320px] truncate text-[12.5px] text-faint">{e.detail || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-2 text-[12.5px] text-faint">
            Showing {Math.min(shown.length, 100)} of {shown.length} recent entries{data?.hasMore ? ' (older entries exist)' : ''}. Entries older than the retention period are removed automatically.
          </p>
        </div>
      )}
    </section>
  )
}
