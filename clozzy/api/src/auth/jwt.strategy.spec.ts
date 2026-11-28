import { UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { Repository } from 'typeorm'
import type { Session } from '../accounts/entities/session.entity'
import type { Env } from '../common/env'
import { JwtStrategy } from './jwt.strategy'

const sub = '0199f000-0000-7000-8000-000000000001'
const sid = '0199f000-0000-7000-8000-000000000002'

describe('JwtStrategy', () => {
  const findOne = jest.fn()
  const strategy = new JwtStrategy(
    { get: () => 'x'.repeat(32) } as unknown as ConfigService<Env, true>,
    { findOne } as unknown as Repository<Session>,
  )

  beforeEach(() => findOne.mockReset())

  it('devolve os ids internos da sessão válida', async () => {
    findOne.mockResolvedValue({ id: '7', accountId: '3' })
    await expect(strategy.validate({ sub, sid, exp: 1 })).resolves.toEqual({ accountId: '3', sessionId: '7' })
    expect(findOne).toHaveBeenCalledWith({
      where: expect.objectContaining({ publicId: sid, account: { publicId: sub, status: 'active' } }) as unknown,
    })
  })

  it('401 quando a sessão foi revogada ou a conta não está ativa', async () => {
    findOne.mockResolvedValue(null)
    await expect(strategy.validate({ sub, sid, exp: 1 })).rejects.toThrow(UnauthorizedException)
  })

  it.each([{ sid, exp: 1 }, { sub, exp: 1 }, { sub, sid }, { sub: '1', sid, exp: 1 }])(
    '401 sem consultar o banco: %o',
    async (payload) => {
      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException)
      expect(findOne).not.toHaveBeenCalled()
    },
  )
})
