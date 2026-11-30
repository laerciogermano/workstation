export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, title: string) {
    super(title)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function codeOf(error: unknown): string {
  return error instanceof ApiError ? error.code : 'network_error'
}

/** Erro em RFC 9457 (`application/problem+json`). */
type Problem = { code?: string; title?: string }

async function toApiError(response: Response) {
  const problem = (await response.json().catch(() => null)) as Problem | null
  return new ApiError(response.status, problem?.code ?? 'unknown', problem?.title ?? response.statusText)
}

export type RequestOptions = RequestInit & { accessToken?: string | null }

/** Mesma origem, sem cookie. O corpo da resposta é o payload da rota. */
export async function request<T>(path: string, { accessToken, ...init }: RequestOptions = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const response = await fetch(path, { ...init, headers, credentials: 'omit' })
  if (!response.ok) throw await toApiError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
