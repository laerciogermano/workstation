/** Contrato de `clozzy/src/api` (gere com `npm run openapi`). */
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
  accessToken: string
  deviceToken: string
}

/** A sessão que o app enxerga: os tokens ficam em `shared/auth`. */
export type Session = Omit<SessionResponse, 'accessToken' | 'deviceToken'>

export type Badge = { code: string }

/** `POST /v1/random-call/reports` */
export type Report = { id: string }

/** `GET /v1/random-call/reports` (RN-20) */
export type ReportItem = { id: string; createdAt: string; displayName: string | null; photoUrl: string | null }
