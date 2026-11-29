export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type Problem = { code?: string; title?: string }
type Envelope<T> = { body?: T }

export function codeOf(error: unknown): string {
  return error instanceof ApiError ? error.code : 'network_error'
}

async function toApiError(response: Response) {
  const json = (await response.json().catch(() => null)) as Envelope<Problem> | null
  return new ApiError(response.status, json?.body?.code ?? 'unknown', json?.body?.title ?? response.statusText)
}

/** Mesma origem. O cookie HttpOnly vai sozinho. O retorno é o `body` do envelope. */
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  const response = await fetch(path, { ...init, headers, credentials: 'include' })
  if (response.status === 204) return undefined as T
  if (!response.ok) throw await toApiError(response)
  const json = (await response.json()) as Envelope<T>
  return json.body as T
}
