import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { endLocalSession } from '@/shared/auth/session'
import { signedOutStore } from '@/shared/auth/stores'
import { errorResponse, server } from '@/test/server'
import { apiFetch } from './client'
import { ApiError } from './http'

test('quem saiu não renova e recebe o error.code', async () => {
  endLocalSession()
  server.use(http.get('*/v1/me', () => errorResponse(401, 'unauthorized')))

  const error = await apiFetch('/v1/me').catch((caught: unknown) => caught)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status: 401, code: 'unauthorized' })
  signedOutStore.clear()
})

test('204 não tenta ler o corpo', async () => {
  server.use(http.delete('*/v1/me', () => new HttpResponse(null, { status: 204 })))
  await expect(apiFetch('/v1/me', { method: 'DELETE' })).resolves.toBeUndefined()
})
