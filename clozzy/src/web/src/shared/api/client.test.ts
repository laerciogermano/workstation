import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { endLocalSession, ensureSession, signIn } from '@/shared/auth/session'
import { noContent, problem, server, sessionResponse } from '@/test/server'
import { apiFetch } from './client'
import { ApiError } from './http'

test('envia o Bearer e grava só o token do aparelho', async () => {
  let sent: Request | undefined
  server.use(
    http.get('*/v1/me', ({ request }) => {
      sent = request
      return HttpResponse.json({ ok: true })
    }),
  )
  await signIn()
  await expect(apiFetch('/v1/me')).resolves.toEqual({ ok: true })

  expect(sent?.headers.get('authorization')).toBe('Bearer access-1')
  expect({ ...localStorage }).toEqual({ 'clozzy.deviceToken': 'device-1' })
})

test('manda o token do aparelho só no corpo da rota de sessão', async () => {
  const bodies: unknown[] = []
  server.use(
    http.post('*/v1/sessions', async ({ request }) => {
      bodies.push(await request.json())
      return HttpResponse.json(sessionResponse())
    }),
  )
  localStorage.setItem('clozzy.deviceToken', 'guardado')
  await signIn()
  expect(bodies).toEqual([{ reactivate: false, deviceToken: 'guardado' }])
})

test('chamadas pendentes dividem a mesma sessão', async () => {
  let opened = 0
  server.use(
    http.post('*/v1/sessions', () => {
      opened += 1
      return HttpResponse.json(sessionResponse())
    }),
  )
  localStorage.clear()
  const [first, second] = await Promise.all([signIn(), ensureSession()])
  expect(second).toEqual(first)
  expect(first).not.toHaveProperty('accessToken')
  expect(opened).toBe(1)
})

test('em 401 abre outra sessão uma vez, mesmo com chamadas paralelas', async () => {
  let opened = 0
  server.use(
    http.post('*/v1/sessions', () => HttpResponse.json(sessionResponse({ accessToken: `access-${++opened}` }))),
    http.get('*/v1/me', ({ request }) =>
      request.headers.get('authorization') === 'Bearer access-2' ? HttpResponse.json({}) : problem(401, 'unauthorized'),
    ),
  )
  await signIn()
  await Promise.all([apiFetch('/v1/me'), apiFetch('/v1/me'), apiFetch('/v1/me')])
  expect(opened).toBe(2)
})

test('401 de novo não vira laço', async () => {
  let calls = 0
  server.use(
    http.get('*/v1/me', () => {
      calls += 1
      return problem(401, 'unauthorized')
    }),
  )
  await signIn()
  await expect(apiFetch('/v1/me')).rejects.toMatchObject({ status: 401 })
  expect(calls).toBe(2)
})

test('quem saiu não renova e recebe o code do erro', async () => {
  server.use(http.get('*/v1/me', () => problem(401, 'unauthorized')))
  await signIn()
  endLocalSession()

  const error = await apiFetch('/v1/me').catch((caught: unknown) => caught)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status: 401, code: 'unauthorized' })
})

test('204 não tenta ler o corpo', async () => {
  server.use(http.delete('*/v1/me', noContent))
  await expect(apiFetch('/v1/me', { method: 'DELETE' })).resolves.toBeUndefined()
})
