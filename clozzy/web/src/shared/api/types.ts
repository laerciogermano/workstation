// Espelha docs/backend/endpoints-conta-simplificada.md
export type Account = {
  id: string
  handle: string | null
  displayName: string | null
  status: 'active'
  avatar: { id: string; url: string } | null
  createdAt: string
}

export type Session = { id: string; createdAt: string; lastSeenAt: string }

export type SessionResponse = {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  account: Account
  session: Session
  created: boolean
}
