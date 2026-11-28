import { JwtService } from '@nestjs/jwt'
import { TOKEN_TTL_SECONDS, TokenService, type TokenPayload } from './token.service'

describe('TokenService', () => {
  const jwt = new JwtService({ secret: 'x'.repeat(32), signOptions: { algorithm: 'HS256', expiresIn: TOKEN_TTL_SECONDS } })
  const tokens = new TokenService(jwt)

  it('assina sub e sid com validade de 30 dias', async () => {
    const payload = jwt.verify<Required<TokenPayload>>(await tokens.sign('conta', 'sessao'))
    expect(payload).toMatchObject({ sub: 'conta', sid: 'sessao' })
    expect(payload.exp - payload.iat).toBe(30 * 24 * 60 * 60)
  })
})
