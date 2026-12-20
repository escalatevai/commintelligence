import type { Errors } from '../shared/validate'

/** JSON calls to the Worker. Resolves to the data, or throws with field errors. */
export class ApiError extends Error {
  constructor(
    message: string,
    public fields: Errors = {},
    public status = 0,
  ) {
    super(message)
  }
}

async function request<T>(method: string, path: string, data?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      headers: data === undefined ? undefined : { 'content-type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  } catch {
    throw new ApiError('Could not reach the desk. Check your connection and try again.')
  }
  const json = (await res.json().catch(() => ({}))) as { error?: string; fields?: Errors }
  if (!res.ok) throw new ApiError(json.error ?? `Request failed (${res.status}).`, json.fields ?? {}, res.status)
  return json as T
}

export const get = <T>(path: string) => request<T>('GET', path)
export const post = <T>(path: string, data: unknown) => request<T>('POST', path, data)
export const patch = <T>(path: string, data: unknown) => request<T>('PATCH', path, data)
export const del = <T>(path: string) => request<T>('DELETE', path)
