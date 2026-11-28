import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { SessionResponse } from '@/shared/api/types'

export const sessionResponse = (accessToken = 'jwt-1'): SessionResponse => ({
  accessToken,
  tokenType: 'Bearer',
  expiresIn: 2592000,
  account: {
    id: 'account-1',
    handle: null,
    displayName: null,
    status: 'active',
    avatar: null,
    createdAt: '2026-11-28T19:00:00.000Z',
  },
  session: { id: 'session-1', createdAt: '2026-11-28T19:00:00.000Z', lastSeenAt: '2026-11-28T19:00:00.000Z' },
  created: true,
})

export const errorResponse = (status: number, code: string) =>
  HttpResponse.json({ error: { code, message: code } }, { status })

export const server = setupServer(
  http.post('http://api.test/v1/sessions', () => HttpResponse.json(sessionResponse())),
)
