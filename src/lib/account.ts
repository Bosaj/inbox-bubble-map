/**
 * Client for the stay-signed-in Google session (api/google/*). The refresh
 * token never reaches the browser: it lives sealed in an httpOnly cookie, and
 * this module asks the server for short-lived access tokens when needed.
 */
import { AuthExpired } from './mailbox'

export interface GoogleAccount {
  email: string
  name: string | null
}

export interface GoogleStatus {
  configured: boolean
  signedIn: boolean
  email: string | null
  name: string | null
  /** Every Google account signed in on this browser. */
  accounts?: GoogleAccount[]
}

const BASE = '/api/google'
/** Names the account in a header: addresses in URLs end up in logs. */
const about = (email?: string): RequestInit => ({ credentials: 'same-origin', headers: email ? { 'x-google-account': encodeURIComponent(email) } : {} })
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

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
  accounts?: GoogleAccount[]
}

/** A first access token for this account (or the latest sign-in), in one request. Null when it isn't signed in. */
export async function googleSession(email?: string, f: typeof fetch = fetch): Promise<GoogleSession | null> {
  try {
    const res = await f(`${BASE}/session`, { method: 'POST', ...about(email) })
    const data = res.ok ? ((await res.json()) as GoogleSession) : null
    return data?.accessToken && data.email && (!email || same(data.email, email)) ? data : null
  } catch {
    return null
  }
}

/** Token source for one account, with an in-memory cache; the server refreshes behind the scenes. */
export function serverTokenSource(email: string, first?: AccessToken, f: typeof fetch = fetch): (force?: boolean) => Promise<string> {
  let token: string | null = first?.accessToken ?? null
  let exp = first?.expiresAt ?? 0
  let pending: Promise<string> | null = null
  return async (force = false) => {
    if (!force && token && exp - Date.now() > 60_000) return token
    pending ??= (async () => {
      try {
        const res = await f(`${BASE}/session`, { method: 'POST', ...about(email) })
        if (res.status === 401) throw new AuthExpired()
        if (!res.ok) throw new Error(`Session ${res.status}`)
        const data = (await res.json()) as GoogleSession
        if (!same(data.email, email)) throw new AuthExpired() // never act on another account's mailbox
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

/** Revoke Google's grant for this account and clear its session cookie. */
export async function googleLogout(email: string, f: typeof fetch = fetch): Promise<void> {
  await f(`${BASE}/session`, { method: 'DELETE', ...about(email) }).catch(() => undefined)
}
