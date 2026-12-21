/* JSON calls to the commintelligence Pages Functions.

   The Functions check a session cookie and, for writes, the X-Requested-With
   header. Every call here sends both, so a signed-in browser works unchanged. */

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code?: string,
  ) {
    super(message)
  }
}

async function request<T>(method: string, path: string, data?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'fetch',
        ...(data === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  } catch {
    throw new ApiError('Could not reach the desk. Check your connection and try again.')
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string }
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status}).`, res.status, body.code)
  return body as T
}

export const get = <T>(path: string) => request<T>('GET', path)
export const post = <T>(path: string, data?: unknown) => request<T>('POST', path, data)
export const put = <T>(path: string, data?: unknown) => request<T>('PUT', path, data)
export const patch = <T>(path: string, data?: unknown) => request<T>('PATCH', path, data)
export const del = <T>(path: string) => request<T>('DELETE', path)
