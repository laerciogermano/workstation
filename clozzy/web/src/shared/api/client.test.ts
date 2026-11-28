import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { endLocalSession, ensureSession } from '@/shared/auth/session'
import { clientUuidStore, tokenStore } from '@/shared/auth/stores'
import { errorResponse, server, sessionResponse } from '@/test/server'
import { apiFetch } from './client'
import { ApiError } from './http'

const ME = 'http://api.test/v1/me'
const SESSIONS = 'http://api.test/v1/sessions'

test('401 em paralelo renova a sessão uma vez e repete com o novo Bearer', async () => {
  tokenStore.set('expirado')
  let logins = 0
  server.use(
    http.post(SESSIONS, () => HttpResponse.json(sessionResponse(`jwt-${++logins}`))),
    http.get(ME, ({ request }) =>
      request.headers.get('Authorization') === 'Bearer jwt-1'
        ? HttpResponse.json({ ok: true })
        : errorResponse(401, 'unauthorized'),
    ),
  )

  await expect(Promise.all([apiFetch('/v1/me'), apiFetch('/v1/me')])).resolves.toEqual([{ ok: true }, { ok: true }])
  expect(logins).toBe(1)
})

test('quem saiu não renova e recebe o error.code', async () => {
  endLocalSession()
  server.use(http.get(ME, () => errorResponse(401, 'unauthorized')))

  const error = await apiFetch('/v1/me').catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status: 401, code: 'unauthorized' })
})

test('204 não tenta ler o corpo', async () => {
  server.use(http.delete(ME, () => new HttpResponse(null, { status: 204 })))
  await expect(apiFetch('/v1/me', { method: 'DELETE' })).resolves.toBeUndefined()
})

test('sair mantém o UUID; excluir gera outro', async () => {
  await ensureSession()
  const uuid = clientUuidStore.getOrCreate()

  endLocalSession()
  expect(tokenStore.get()).toBeNull()
  expect(clientUuidStore.getOrCreate()).toBe(uuid)

  endLocalSession({ forgetDevice: true })
  expect(clientUuidStore.getOrCreate()).not.toBe(uuid)
})
