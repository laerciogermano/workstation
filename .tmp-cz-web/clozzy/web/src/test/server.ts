import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { SessionResponse } from '@/shared/api/types'

const account = {
  id: 'account-1',
  handle: null,
  displayName: null,
  status: 'active' as const,
  avatar: null,
  createdAt: '2026-11-28T19:00:00.000Z',
}

export const sessionResponse = (created = false): SessionResponse => ({
  account,
  session: {
    id: 'session-1',
    createdAt: '2026-11-28T19:00:00.000Z',
    lastSeenAt: '2026-11-28T19:00:00.000Z',
    expiresAt: '2026-12-28T19:00:00.000Z',
  },
  created,
})

export const errorResponse = (status: number, code: string) =>
  HttpResponse.json({ meta: { requestId: 'test' }, body: { type: 'about:blank', title: 'Error', status, code } }, { status })

export const server = setupServer(
  http.post('*/v1/sessions', () => HttpResponse.json({ meta: {}, body: sessionResponse() })),
)
