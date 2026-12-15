export type ClientWatchlist = { include?: unknown; exclude?: unknown }

const terms = (value: unknown) => Array.isArray(value)
  ? [...new Set(value.filter((term): term is string => typeof term === 'string').map((term) => term.replace(/\s+/g, ' ').trim()).filter((term) => term.length >= 2 && term.length <= 60))]
  : []

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const hasHan = (value: string) => /\p{Script=Han}/u.test(value)
const matchesTerm = (title: string, term: string) => {
  const pattern = hasHan(term) ? escapeRegex(term) : `(?<![\\p{L}\\p{N}\\p{M}])${escapeRegex(term)}(?![\\p{L}\\p{N}\\p{M}])`
  return new RegExp(pattern, 'iu').test(title)
}

/** Add the client's full and shortened name forms, following the live app's watchlist rule. */
export function withClientName(rawWatchlist: string | ClientWatchlist | null | undefined, name: string) {
  let watchlist: ClientWatchlist
  try {
    watchlist = typeof rawWatchlist === 'string' ? JSON.parse(rawWatchlist) as ClientWatchlist : rawWatchlist ?? {}
  } catch {
    watchlist = {}
  }
  const base = terms(watchlist.include)
  const full = name.replace(/\s+/g, ' ').trim()
  const short = full.replace(/\s+(of\s+Malaysia|Malaysia|Berhad|Bhd\.?|Sdn\.?\s*Bhd\.?)$/i, '').trim()
  const bracket = full.match(/^(.*?)\s*[([]([^\])]{2,40})[)\]]\s*$/)
  const plain = bracket?.[1].trim() ?? ''
  const abbreviation = bracket?.[2].trim() ?? ''
  const plainShort = plain.replace(/\s+(of\s+Malaysia|Malaysia|Berhad|Bhd\.?|Sdn\.?\s*Bhd\.?)$/i, '').trim()
  const existing = new Set(base.map((term) => term.toLocaleLowerCase()))
  const extra = [full, short.split(' ').length >= 3 ? short : '', plain, plainShort.split(' ').length >= 3 ? plainShort : '', abbreviation]
    .filter((term) => term.length >= 2 && term.length <= 60 && !existing.has(term.toLocaleLowerCase()))
  return { include: [...new Set([...extra, ...base])], exclude: terms(watchlist.exclude) }
}

/** Match a news headline exactly as the live app does: Unicode whole words, with substring matching for Han. */
export function matchesWatchlist(title: string, rawWatchlist: string | ClientWatchlist | null | undefined, clientName = '') {
  let watchlist: ClientWatchlist
  try {
    watchlist = typeof rawWatchlist === 'string' ? JSON.parse(rawWatchlist) as ClientWatchlist : rawWatchlist ?? {}
  } catch {
    watchlist = {}
  }
  const effective = withClientName(watchlist, clientName)
  const include = terms(effective.include)
  return include.some((term) => matchesTerm(title, term)) && !terms(effective.exclude).some((term) => matchesTerm(title, term))
}
