import { Body, Controller, Get, HttpException, Post } from '@nestjs/common'
import { IsString } from 'class-validator'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type Api } from './support/api.js'

class ProbeDto {
  @IsString()
  name: string
}

// rotas só do teste, para exercitar o pipe e o filtro globais
@Controller('probe')
class ProbeController {
  @Post()
  create(@Body() dto: ProbeDto) {
    return dto
  }

  @Get('boom')
  boom() {
    throw new Error('segredo interno')
  }

  @Get('code')
  code() {
    throw new HttpException({ code: 'account_deactivated' }, 403)
  }
}

const problem = (status: number, title: string, code: string) => ({ type: 'about:blank', title, status, code })

describe('API (base)', () => {
  let api: Api
  beforeAll(async () => (api = await startApp({ controllers: [ProbeController] })))
  afterAll(() => api.close())

  it('saúde fica fora do prefixo', async () => {
    await api.http().get('/health/live').expect(200, { status: 'ok' })
    await api.http().get('/health/ready').expect(200, { status: 'ok' })
    await api.http().get('/v1/health/live').expect(404)
  })

  it('resposta sem envelope, com X-Request-Id', async () => {
    const res = await api.http().post('/v1/probe').send({ name: 'a' }).expect(201)
    expect(res.body).toEqual({ name: 'a' })
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it.each(['/nada', '/v1/nada'])('404 em %s no formato RFC 9457', async (path) => {
    const res = await api.http().get(path).expect(404)
    expect(res.headers['content-type']).toContain('application/problem+json')
    expect(res.body).toEqual(problem(404, 'Not Found', 'not_found'))
  })

  it('500 não vaza detalhes', async () => {
    const res = await api.http().get('/v1/probe/boom').expect(500)
    expect(res.body).toEqual(problem(500, 'Internal Server Error', 'internal_error'))
  })

  it('respeita o código da exceção', async () => {
    const res = await api.http().get('/v1/probe/code').expect(403)
    expect(res.body).toEqual(problem(403, 'Forbidden', 'account_deactivated'))
  })

  it('campo desconhecido sai em errors', async () => {
    const res = await api.http().post('/v1/probe').send({ name: 'a', extra: 1 }).expect(400)
    expect(res.body).toEqual({
      ...problem(400, 'Bad Request', 'validation_error'),
      errors: ['property extra should not exist'],
    })
  })

  it('JSON quebrado não repete o corpo', async () => {
    const res = await api
      .http()
      .post('/v1/probe')
      .set('Content-Type', 'application/json')
      .send('{"deviceToken": segredo}')
      .expect(400)
    expect(res.body).toEqual(problem(400, 'Bad Request', 'validation_error'))
  })

  it('corpo acima do limite responde 413', async () => {
    const res = await api
      .http()
      .post('/v1/probe')
      .send({ name: 'a'.repeat(200_000) })
      .expect(413)
    expect(res.body).toMatchObject({ code: 'payload_too_large' })
  })

  it('não habilita CORS nem usa cookie (D3 · D36)', async () => {
    const res = await api.http().post('/v1/sessions').set('Origin', 'http://evil.test').send({}).expect(200)
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
    expect(res.headers['set-cookie']).toBeUndefined()
  })
})
