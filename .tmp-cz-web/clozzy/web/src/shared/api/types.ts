export type Account = {
  id: string
  handle: string | null
  displayName: string | null
  status: 'active'
  avatar: { id: string; url: string } | null
  createdAt: string
}

export type SessionInfo = {
  id: string
  createdAt: string
  lastSeenAt: string
  expiresAt: string
}

export type SessionResponse = {
  account: Account
  session: SessionInfo
  created: boolean
}

export type BadgeResponse = { code: string }
