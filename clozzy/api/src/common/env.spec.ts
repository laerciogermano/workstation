import { validateEnv } from './env'

describe('validateEnv', () => {
  it('aplica os padrões do lab', () => {
    expect(validateEnv({})).toMatchObject({
      PORT: 3000,
      WEB_ORIGIN: 'http://localhost:5173',
      TRUST_PROXY: false,
      LOG_LEVEL: 'info',
    })
  })

  it.each([
    ['true', true],
    ['false', false],
    ['2', 2],
  ])('TRUST_PROXY=%s', (value, expected) => {
    expect(validateEnv({ TRUST_PROXY: value }).TRUST_PROXY).toBe(expected)
  })

  it.each([
    { PORT: 'abc' },
    { WEB_ORIGIN: 'http://localhost:5173/' },
    { WEB_ORIGIN: '*' },
    { TRUST_PROXY: 'sim' },
    { LOG_LEVEL: 'alto' },
  ])('recusa %o', (raw) => {
    expect(() => validateEnv(raw)).toThrow()
  })
})
