import type { Response } from 'express'

/** Prefixo `__Host-`: Secure, Path=/ e sem Domain. */
export const SESSION_COOKIE = '__Host-cz_session'
/** Prefixo `__Secure-`: Secure. Só vai nas rotas de entrada. */
export const DEVICE_COOKIE = '__Secure-cz_device'

const DEVICE_MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000

const base = { httpOnly: true, secure: true, sameSite: 'strict' as const }

export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    const key = part.slice(0, separator).trim()
    if (key !== name) continue
    return decodeURIComponent(part.slice(separator + 1).trim())
  }
  return null
}

export function setSessionCookies(res: Response, sessionToken: string, deviceToken: string): void {
  res.cookie(SESSION_COOKIE, sessionToken, { ...base, path: '/' })
  res.cookie(DEVICE_COOKIE, deviceToken, { ...base, path: '/v1/sessions', maxAge: DEVICE_MAX_AGE_MS })
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { ...base, path: '/' })
}

export function clearDeviceCookie(res: Response): void {
  res.clearCookie(DEVICE_COOKIE, { ...base, path: '/v1/sessions' })
}
