/**
 * Client for the stay-signed-in Google session (api/google/*). The refresh
 * token never reaches the browser: it lives sealed in an httpOnly cookie, and
 * this module asks the server for short-lived access tokens when needed.
 */
import { AuthExpired } from './mailbox'

export interface GoogleStatus {
  configured: boolean
  signedIn: boolean
  email: string | null
  name: string | null
}

const BASE = '/api/google'

export async function googleStatus(f: typeof fetch = fetch): Promise<GoogleStatus> {
  try {
    const res = await f(`${BASE}/session`, { credentials: 'same-origin' })
    if (!res.ok) return { configured: false, signedIn: false, email: null, name: null }
    return (await res.json()) as GoogleStatus
  } catch {
    return { configured: false, signedIn: false, email: null, name: null }
  }
}

/** Full-page redirect to Google's consent screen (no popup). */
export function startGoogleLogin(hint?: string) {
  location.assign(`${BASE}/login${hint ? `?hint=${encodeURIComponent(hint)}` : ''}`)
}

interface AccessToken {
  accessToken: string
  expiresAt: number
}

export interface GoogleSession extends AccessToken {
  email: string
  name: string | null
}

/** Who is signed in and a first access token, in one request. Null when nobody is. */
export async function googleSession(f: typeof fetch = fetch): Promise<GoogleSession | null> {
  try {
    const res = await f(`${BASE}/session`, { method: 'POST', credentials: 'same-origin' })
    const data = res.ok ? ((await res.json()) as GoogleSession) : null
    return data?.accessToken && data.email ? data : null
  } catch {
    return null
  }
}

/** Token source with an in-memory cache; the server refreshes behind the scenes. */
export function serverTokenSource(f: typeof fetch = fetch, first?: AccessToken): (force?: boolean) => Promise<string> {
  let token: string | null = first?.accessToken ?? null
  let exp = first?.expiresAt ?? 0
  let pending: Promise<string> | null = null
  return async (force = false) => {
    if (!force && token && exp - Date.now() > 60_000) return token
    pending ??= (async () => {
      try {
        const res = await f(`${BASE}/session`, { method: 'POST', credentials: 'same-origin' })
        if (res.status === 401) throw new AuthExpired()
        if (!res.ok) throw new Error(`Session ${res.status}`)
        const data = (await res.json()) as AccessToken
        token = data.accessToken
        exp = data.expiresAt
        return token
      } finally {
        pending = null
      }
    })()
    return pending
  }
}

/** Revoke Google's grant and clear the session cookie. */
export async function googleLogout(f: typeof fetch = fetch): Promise<void> {
  await f(`${BASE}/session`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => undefined)
}
