import { createHash } from 'node:crypto'
import { hashClientUuid } from './client-uuid.hash'

const uuid = '550e8400-e29b-41d4-a716-446655440000'

describe('hashClientUuid', () => {
  it('é o SHA-256 do UUID', () => {
    expect(hashClientUuid(uuid)).toEqual(createHash('sha256').update(uuid).digest())
  })

  it('ignora maiúsculas', () => {
    expect(hashClientUuid(uuid.toUpperCase())).toEqual(hashClientUuid(uuid))
  })
})
