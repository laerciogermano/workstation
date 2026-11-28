import { Body, Controller, Get, HttpException, Post } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { IsString } from 'class-validator'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { configureApp } from '../src/common/configure-app'

class ProbeDto {
  @IsString()
  name!: string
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
    throw new HttpException({ code: 'account_deactivated', message: 'Conta desativada.' }, 403)
  }
}

describe('API (setup)', () => {
  const origin = 'http://localhost:5173'
  let app: NestExpressApplication

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    }).compile()
    app = module.createNestApplication<NestExpressApplication>({ logger: false })
    configureApp(app)
    await app.init()
  })

  afterAll(() => app.close())

  const http = () => request(app.getHttpServer())

  it('GET /health fica fora do prefixo', async () => {
    await http().get('/health').expect(200, { status: 'ok' })
    await http().get('/v1/health').expect(404)
  })

  it.each(['/nada', '/v1/nada'])('404 em %s usa o envelope', async (path) => {
    const res = await http().get(path).expect(404)
    expect(res.body).toEqual({ error: { code: 'not_found', message: 'Não encontrado.' } })
  })

  it('500 não vaza detalhes', async () => {
    const res = await http().get('/v1/probe/boom').expect(500)
    expect(res.body).toEqual({ error: { code: 'internal_error', message: 'Erro interno.' } })
  })

  it('respeita o código da exceção', async () => {
    const res = await http().get('/v1/probe/code').expect(403)
    expect(res.body).toEqual({ error: { code: 'account_deactivated', message: 'Conta desativada.' } })
  })

  it('recusa campo desconhecido', async () => {
    const res = await http().post('/v1/probe').send({ name: 'a', extra: 1 }).expect(400)
    expect(res.body).toEqual({
      error: { code: 'validation_error', message: 'property extra should not exist' },
    })
  })

  it('JSON quebrado não repete o body', async () => {
    const res = await http()
      .post('/v1/probe')
      .set('Content-Type', 'application/json')
      .send('{"clientUuid": segredo}')
      .expect(400)
    expect(res.body).toEqual({ error: { code: 'validation_error', message: 'Requisição inválida.' } })
  })

  it('body acima do limite responde 413', async () => {
    const res = await http()
      .post('/v1/probe')
      .send({ name: 'a'.repeat(200_000) })
      .expect(413)
    expect(res.body).toMatchObject({ error: { code: 'payload_too_large' } })
  })

  it('CORS libera só a origem da web, sem credentials', async () => {
    const allowed = await http()
      .options('/v1/probe')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .expect(204)
    expect(allowed.headers['access-control-allow-origin']).toBe(origin)
    expect(allowed.headers['access-control-allow-headers']).toBe('Authorization,Content-Type')
    expect(allowed.headers['access-control-allow-credentials']).toBeUndefined()

    const denied = await http().get('/health').set('Origin', 'http://evil.test')
    expect(denied.headers['access-control-allow-origin']).toBeUndefined()
  })
})
