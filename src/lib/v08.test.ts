// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { seal, sessionCookieFor, unseal, SESSION_COOKIE, OAUTH_COOKIE } from '../../api/_lib/session'
import { callbackHandler, loginHandler, sessionHandler, type GoogleEnv } from '../../api/_lib/google'
import { applyChanges, foldHistory } from './gmail'
import { accountId, deleteAccount, listAccounts, loadAccount, saveAccount } from './store'
import { googleSession, serverTokenSource } from './account'
import type { MessageMeta } from './headers'

const env: GoogleEnv = { clientId: 'cid.apps.googleusercontent.com', clientSecret: 'shh', secret: 'test-secret' }
const ORIGIN = 'https://app.example'
const getCookie = (res: Response, name: string) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(';')[0]!.split('=').slice(1).join('=')

describe('sealed session cookies', () => {
  it('round-trips and rejects tampering or the wrong key', () => {
    const token = seal({ rt: 'r1', email: 'a@b.c' }, 'k1')
    expect(unseal(token, 'k1')).toEqual({ rt: 'r1', email: 'a@b.c' })
    expect(unseal(token, 'k2')).toBeNull()
    expect(unseal(token.slice(0, -2) + 'AA', 'k1')).toBeNull()
    expect(unseal(undefined, 'k1')).toBeNull()
  })
})

describe('Google sign-in (code flow + PKCE)', () => {
  it('redirects to Google with PKCE, offline access and a sealed state cookie', () => {
    const res = loginHandler(new Request(`${ORIGIN}/api/google/login?hint=me@gmail.com`), env)
    expect(res.status).toBe(302)
    const url = new URL(res.headers.get('location')!)
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(url.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/api/google/callback`)
    expect(url.searchParams.get('access_type')).toBe('offline')
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('scope')).toContain('gmail.modify')
    expect(url.searchParams.get('login_hint')).toBe('me@gmail.com')
    const cookie = res.headers.getSetCookie()[0]!
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/Secure/)
    expect(cookie).toMatch(/SameSite=Lax/)
    const saved = unseal<{ state: string; verifier: string }>(getCookie(res, OAUTH_COOKIE), env.secret!)
    expect(saved?.state).toBe(url.searchParams.get('state'))
    expect(loginHandler(new Request(`${ORIGIN}/api/google/login`), { secret: null }).status).toBe(501)
  })

  it('exchanges the code, checks state and scope, and seals the refresh token', async () => {
    const login = loginHandler(new Request(`${ORIGIN}/api/google/login`), env)
    const state = new URL(login.headers.get('location')!).searchParams.get('state')!
    const oauthCookie = `${OAUTH_COOKIE}=${getCookie(login, OAUTH_COOKIE)}`
    const idToken = `x.${Buffer.from(JSON.stringify({ email: 'me@gmail.com', name: 'Me' })).toString('base64url')}.y`
    let posted = ''
    const google = (async (_u: string, init: RequestInit) => {
      posted = String(init.body)
      return new Response(JSON.stringify({ access_token: 'at', refresh_token: 'rt', id_token: idToken, expires_in: 3600, scope: 'openid email https://www.googleapis.com/auth/gmail.modify' }))
    }) as unknown as typeof fetch
    const res = await callbackHandler(new Request(`${ORIGIN}/api/google/callback?code=c1&state=${state}`, { headers: { cookie: oauthCookie } }), env, google)
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('/?auth=google')
    expect(posted).toContain('code_verifier=')
    const session = unseal<{ rt: string; email: string }>(getCookie(res, sessionCookieFor('me@gmail.com')), env.secret!)
    expect(session).toMatchObject({ rt: 'rt', email: 'me@gmail.com' })

    const wrongState = await callbackHandler(new Request(`${ORIGIN}/api/google/callback?code=c1&state=nope`, { headers: { cookie: oauthCookie } }), env, google)
    expect(wrongState.headers.get('location')).toBe('/?auth=failed')
    const noGmail = (async () => new Response(JSON.stringify({ access_token: 'at', refresh_token: 'rt', scope: 'openid email' }))) as unknown as typeof fetch
    expect((await callbackHandler(new Request(`${ORIGIN}/api/google/callback?code=c1&state=${state}`, { headers: { cookie: oauthCookie } }), env, noGmail)).headers.get('location')).toBe('/?auth=scope')
    expect((await callbackHandler(new Request(`${ORIGIN}/api/google/callback?error=access_denied`), env, google)).headers.get('location')).toBe('/?auth=denied')
  })

  it('serves fresh access tokens, refreshes when stale, and logs out', async () => {
    const stale = `${SESSION_COOKIE}=${seal({ rt: 'rt', at: 'old', exp: Date.now() + 10_000, email: 'me@gmail.com' }, env.secret!)}`
    const headers = { cookie: stale, origin: ORIGIN, host: 'app.example' }
    const status = await sessionHandler(new Request(`${ORIGIN}/api/google/session`, { headers: { cookie: stale } }), env)
    expect(await status.json()).toEqual({ configured: true, signedIn: true, email: 'me@gmail.com', name: null, accounts: [{ email: 'me@gmail.com', name: null }] })

    const refresh = (async () => new Response(JSON.stringify({ access_token: 'new', expires_in: 3600 }))) as unknown as typeof fetch
    const res = await sessionHandler(new Request(`${ORIGIN}/api/google/session`, { method: 'POST', headers }), env, refresh)
    expect((await res.json()).accessToken).toBe('new')
    expect(getCookie(res, sessionCookieFor('me@gmail.com'))).toBeTruthy()
    expect(getCookie(res, SESSION_COOKIE)).toBe('') // moved from the old single cookie

    const revoked = (async () => new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })) as unknown as typeof fetch
    const gone = await sessionHandler(new Request(`${ORIGIN}/api/google/session`, { method: 'POST', headers }), env, revoked)
    expect(gone.status).toBe(401)
    expect(gone.headers.getSetCookie()[0]).toMatch(/Max-Age=0/)

    expect((await sessionHandler(new Request(`${ORIGIN}/api/google/session`, { method: 'POST', headers: { cookie: stale, origin: 'https://evil.example', host: 'app.example' } }), env)).status).toBe(403)

    let revokedToken = ''
    const revoke = (async (u: string, init: RequestInit) => {
      expect(u).not.toContain('rt') // never in the URL, which gets logged
      revokedToken = new URLSearchParams(String(init.body)).get('token') ?? ''
      return new Response('{}')
    }) as unknown as typeof fetch
    const out = await sessionHandler(new Request(`${ORIGIN}/api/google/session`, { method: 'DELETE', headers }), env, revoke)
    expect(out.status).toBe(200)
    expect(revokedToken).toBe('rt')
    expect(out.headers.getSetCookie()[0]).toMatch(/Max-Age=0/)
  })
})

describe('several Google accounts at once', () => {
  const jar = (...list: { email: string; ts?: number }[]) => list.map((s) => `${sessionCookieFor(s.email)}=${seal({ rt: `rt-${s.email}`, at: `at-${s.email}`, exp: Date.now() + 3_600_000, ...s }, env.secret!)}`).join('; ')
  const ask = (method: string, cookie: string, account?: string, f?: typeof fetch) => sessionHandler(new Request(`${ORIGIN}/api/google/session`, { method, headers: { cookie, origin: ORIGIN, host: 'app.example', ...(account ? { 'x-google-account': encodeURIComponent(account) } : {}) } }), env, f)
  const both = jar({ email: 'a@gmail.com', ts: 1 }, { email: 'b@gmail.com', ts: 2 })

  it('gives each account its own token, and never another one’s', async () => {
    expect(await (await ask('POST', both, 'A@gmail.com')).json()).toMatchObject({ accessToken: 'at-a@gmail.com', email: 'a@gmail.com' })
    expect(await (await ask('POST', both, 'b@gmail.com')).json()).toMatchObject({ accessToken: 'at-b@gmail.com' })
    expect((await ask('POST', both, 'c@gmail.com')).status).toBe(401)
    expect((await ask('POST', both, '%')).status).toBe(401)
    // without a name: the latest sign-in, with the list of all of them and no token in it
    const latest = await (await ask('GET', both)).json()
    expect(latest).toMatchObject({ email: 'b@gmail.com', accounts: [{ email: 'b@gmail.com' }, { email: 'a@gmail.com' }] })
    expect(JSON.stringify(latest)).not.toMatch(/[ar]t-/)
  })

  it('logs out of one account only', async () => {
    const revoked: string[] = []
    const f = (async (_: string, init: RequestInit) => (revoked.push(new URLSearchParams(String(init.body)).get('token')!), new Response('{}'))) as unknown as typeof fetch
    const res = await ask('DELETE', both, 'a@gmail.com', f)
    expect(revoked).toEqual(['rt-a@gmail.com'])
    expect(res.headers.getSetCookie().map((c) => c.split('=')[0])).toEqual([sessionCookieFor('a@gmail.com')])
    // an unknown account ends nobody's session
    expect((await ask('DELETE', both, 'c@gmail.com', f)).headers.getSetCookie()).toEqual([])
    expect(revoked).toHaveLength(1)
  })

  it('keeps the others when one is added, up to eight', async () => {
    const signIn = async (cookie: string) => {
      const login = loginHandler(new Request(`${ORIGIN}/api/google/login`), env)
      const state = new URL(login.headers.get('location')!).searchParams.get('state')
      const idToken = `x.${Buffer.from(JSON.stringify({ email: 'new@gmail.com' })).toString('base64url')}.y`
      const google = (async () => new Response(JSON.stringify({ access_token: 'at', refresh_token: 'rt', id_token: idToken, scope: 'https://www.googleapis.com/auth/gmail.modify' }))) as unknown as typeof fetch
      const res = await callbackHandler(new Request(`${ORIGIN}/api/google/callback?code=c&state=${state}`, { headers: { cookie: `${OAUTH_COOKIE}=${getCookie(login, OAUTH_COOKIE)}; ${cookie}` } }), env, google)
      return res.headers.getSetCookie().filter((c) => !c.startsWith(OAUTH_COOKIE)).map((c) => `${c.split('=')[0]} ${/Max-Age=0/.test(c) ? 'cleared' : 'set'}`)
    }
    expect(await signIn(both)).toEqual([`${sessionCookieFor('new@gmail.com')} set`])
    const full = jar(...Array.from({ length: 8 }, (_, i) => ({ email: `u${i}@gmail.com`, ts: i + 1 })))
    expect(await signIn(full)).toEqual([`${sessionCookieFor('u0@gmail.com')} cleared`, `${sessionCookieFor('new@gmail.com')} set`])
  })

  it('refuses a token that belongs to another account', async () => {
    const f = (async () => new Response(JSON.stringify({ accessToken: 'at', expiresAt: Date.now() + 3_600_000, email: 'b@gmail.com' }))) as unknown as typeof fetch
    await expect(serverTokenSource('a@gmail.com', undefined, f)()).rejects.toMatchObject({ code: 'expired' })
    expect(await googleSession('a@gmail.com', f)).toBeNull()
  })

  it('lists the accounts kept on the device', async () => {
    for (const [kind, email] of [['gmail', 'a@gmail.com'], ['outlook', 'b@outlook.example']] as const) await saveAccount({ id: accountId(kind, email), kind, email, limit: 1, messages: [], syncedAt: 1 })
    await deleteAccount(accountId('gmail', 'a@gmail.com'))
    expect(await listAccounts()).toEqual([{ id: 'outlook:b@outlook.example', kind: 'outlook', email: 'b@outlook.example' }])
    await deleteAccount('outlook:b@outlook.example')
  })
})

describe('getting to the map quickly after Google', () => {
  it('asks for consent without a second account choice once the account is known', () => {
    const prompt = (q: string) => new URL(loginHandler(new Request(`${ORIGIN}/api/google/login${q}`), env).headers.get('location')!).searchParams.get('prompt')
    expect(prompt('')).toBe('select_account')
    expect(prompt('?consent=1&hint=me%40gmail.com')).toBe('consent')
    expect(prompt('?consent=1')).toBe('consent select_account')
    expect(prompt('?consent=1&hint=nonsense')).toBe('consent select_account')
  })

  it('learns who is signed in and gets the token in one request', async () => {
    let calls = 0
    const f = (async () => {
      calls++
      return new Response(JSON.stringify({ accessToken: 'at', expiresAt: Date.now() + 3_600_000, email: 'me@gmail.com', name: null }))
    }) as unknown as typeof fetch
    const session = (await googleSession(undefined, f))!
    expect(session.email).toBe('me@gmail.com')
    expect(await serverTokenSource('me@gmail.com', session, f)()).toBe('at')
    expect(calls).toBe(1)
    expect(await googleSession(undefined, (async () => new Response('{}', { status: 401 })) as unknown as typeof fetch)).toBeNull()
    expect(await googleSession(undefined, (async () => Promise.reject(new Error('offline'))) as unknown as typeof fetch)).toBeNull()
  })
})

describe('incremental Gmail sync', () => {
  const m = (id: string, labels: string[]): MessageMeta => ({ id, fromName: 'S', fromEmail: 's@x.com', date: 1, subject: id, oneClick: false, bulk: false, labels })

  it('folds history into adds, removals and label changes', () => {
    const ch = foldHistory(
      [
        { messagesAdded: [{ message: { id: 'n1', labelIds: ['INBOX', 'UNREAD'] } }, { message: { id: 's1', labelIds: ['SENT'] } }] },
        { labelsRemoved: [{ message: { id: 'a' }, labelIds: ['UNREAD'] }] },
        { labelsAdded: [{ message: { id: 'b' }, labelIds: ['TRASH'] }] },
        { messagesDeleted: [{ message: { id: 'c' } }] },
        { labelsRemoved: [{ message: { id: 'd', labelIds: ['INBOX'] }, labelIds: ['SPAM'] }] },
      ],
      '99',
    )
    expect(ch.added.sort()).toEqual(['d', 'n1'])
    expect(ch.removed.sort()).toEqual(['b', 'c'])
    expect(ch.labels.get('a')).toEqual({ add: [], remove: ['UNREAD'] })
    expect(ch.historyId).toBe('99')
  })

  it('applies changes to cached headers', () => {
    const cached = [m('a', ['inbox', 'unread']), m('b', ['inbox', 'opened']), m('c', ['inbox', 'opened'])]
    const ch = foldHistory([{ labelsRemoved: [{ message: { id: 'a' }, labelIds: ['UNREAD'] }] }, { labelsAdded: [{ message: { id: 'b' }, labelIds: ['SPAM'] }] }], '5')
    const next = applyChanges(cached, ch, [m('n', ['inbox', 'unread'])])
    expect(next.map((x) => x.id)).toEqual(['n', 'a', 'c'])
    expect(next.find((x) => x.id === 'a')!.labels).toEqual(['inbox', 'opened'])
  })
})

describe('on-device cache', () => {
  it('saves, loads and forgets an account (memory fallback without IndexedDB)', async () => {
    const id = accountId('gmail', 'Me@Gmail.com')
    expect(id).toBe('gmail:me@gmail.com')
    await saveAccount({ id, kind: 'gmail', email: 'me@gmail.com', historyId: '7', limit: 2000, messages: [], syncedAt: 1 })
    expect((await loadAccount(id))?.historyId).toBe('7')
    await deleteAccount(id)
    expect(await loadAccount(id)).toBeNull()
  })
})

describe('whole-mailbox listing', () => {
  it('pages through every received message id when the limit is infinite', async () => {
    const urls: string[] = []
    const f = (async (url: string) => {
      urls.push(url)
      const page = Number(new URL(url).searchParams.get('pageToken') ?? 0)
      return new Response(JSON.stringify({ messages: Array.from({ length: 500 }, (_, i) => ({ id: `p${page}-${i}` })), nextPageToken: page < 2 ? String(page + 1) : undefined }))
    }) as unknown as typeof fetch
    const { listGmailIds, RECEIVED } = await import('./gmail')
    const ids = await listGmailIds('tok', Number.POSITIVE_INFINITY, { fetchImpl: f })
    expect(ids).toHaveLength(1500)
    expect(urls).toHaveLength(3)
    expect(new URL(urls[0]!).searchParams.get('q')).toBe(RECEIVED)
  })
})
