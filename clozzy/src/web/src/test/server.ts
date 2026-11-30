import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { Account, SessionResponse } from '@/shared/api/types'

export const account: Account = {
  id: '0199f000-0000-7000-8000-0000a1b2c3d4',
  handle: null,
  displayName: null,
  status: 'active',
  avatar: null,
  createdAt: '2026-11-28T19:00:00.000Z',
}

export const sessionResponse = (extra: Partial<SessionResponse> = {}): SessionResponse => ({
  account,
  session: {
    id: 'session-1',
    createdAt: '2026-11-28T19:00:00.000Z',
    lastSeenAt: '2026-11-28T19:00:00.000Z',
    expiresAt: '2026-12-28T19:00:00.000Z',
  },
  created: false,
  accessToken: 'access-1',
  deviceToken: 'device-1',
  ...extra,
})

export const problem = (status: number, code: string) =>
  HttpResponse.json(
    { type: 'about:blank', title: 'Error', status, code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )

export const noContent = () => new HttpResponse(null, { status: 204 })

export const server = setupServer(
  http.post('*/v1/sessions', () => HttpResponse.json(sessionResponse())),
  http.get('*/v1/me', () => HttpResponse.json(account)),
)
