import { metaFromHeaders, type MessageMeta } from './headers'
import type { FetchProgress } from './gmail'
import { AuthExpired, BULK_CAP, chunk, MailError, type MailAction, type Mailbox } from './mailbox'

/**
 * Outlook / Hotmail / Microsoft 365, entirely in the browser.
 * - MSAL popup sign-in, loaded only when the user picks Outlook. When no popup
 *   can be used, the same sign-in continues in this window.
 * - Delegated scope Mail.ReadWrite: headers build the map, a body is read only
 *   when the user opens a message, and mail moves only after a confirmation.
 * Needs VITE_MS_CLIENT_ID (an Entra ID "Single-page application" registration
 * whose redirect URI is <origin>/redirect.html).
 */
export const msClientId: string | undefined = import.meta.env.VITE_MS_CLIENT_ID || undefined
export const MS_SCOPES = ['Mail.ReadWrite']
const ME = 'https://graph.microsoft.com/v1.0/me'
const GRAPH = `${ME}/messages`

export type TokenSource = () => Promise<string>

export interface OutlookSession {
  token: string
  getToken: TokenSource
  email: string
  name?: string
}

/**
 * How long the popup may take. MSAL allows one minute, which a password, a code from a phone
 * and the consent page easily exceed. It cannot see a popup being closed or lost, only silence.
 */
const POPUP_WAIT_MS = 180_000
/** Set while this window is away at Microsoft's sign-in page. */
const AWAY_KEY = 'ibm:ms-redirect'
/** MSAL's lock against two sign-ins at once; a lost popup leaves it behind. */
const MSAL_LOCK = 'msal.interaction.status'

type Pca = Awaited<ReturnType<typeof import('@azure/msal-browser').createStandardPublicClientApplication>>
let pcaPromise: Promise<Pca> | null = null

/** One MSAL instance; its cache lives in localStorage so the sign-in survives reloads. */
function getPca(clientId: string): Promise<Pca> {
  pcaPromise ??= import('@azure/msal-browser').then(({ createStandardPublicClientApplication }) =>
    createStandardPublicClientApplication({
      auth: { clientId, authority: 'https://login.microsoftonline.com/common', redirectUri: `${location.origin}/redirect.html` },
      cache: { cacheLocation: 'localStorage' },
      system: { popupBridgeTimeout: POPUP_WAIT_MS },
    }),
  )
  return pcaPromise
}

function sessionFor(pca: Pca, account: NonNullable<ReturnType<Pca['getAllAccounts']>[number]>, token: string): OutlookSession {
  const getToken: TokenSource = async () => {
    try {
      return (await pca.acquireTokenSilent({ scopes: MS_SCOPES, account })).accessToken
    } catch {
      throw new AuthExpired()
    }
  }
  return { token, getToken, email: account.username, name: account.name || undefined }
}

const accountOf = (pca: Pca, email: string) => pca.getAllAccounts().find((a) => a.username.toLowerCase() === email.toLowerCase())

/** Silent resume of this account from MSAL's cache (no popup), or null when a sign-in is needed. */
export async function resumeOutlook(clientId: string, email: string): Promise<OutlookSession | null> {
  const pca = await getPca(clientId)
  const account = accountOf(pca, email)
  if (!account) return null
  try {
    const token = (await pca.acquireTokenSilent({ scopes: MS_SCOPES, account })).accessToken
    return sessionFor(pca, account, token)
  } catch {
    return null
  }
}

/** Tokens for an account whose map is already open: MSAL loads when the first one is needed. */
export function outlookTokens(clientId: string, email: string): TokenSource {
  let session: OutlookSession | null = null
  return async () => {
    session ??= await resumeOutlook(clientId, email)
    if (!session) throw new AuthExpired()
    return session.getToken()
  }
}

/** Load MSAL before the sign-in button is pressed: browsers block a popup that opens too long after the click. */
export function prepareOutlook(clientId: string): void {
  getPca(clientId).catch(() => {
    pcaPromise = null // try again on the click
  })
}

/** MSAL's errors carry codes and links for developers; people get one of our own messages. */
function signInError(err: unknown): MailError {
  if (err instanceof MailError) return err
  const code = (err as { errorCode?: string })?.errorCode
  return new MailError(code === 'user_cancelled' || code === 'access_denied' ? 'msCancelled' : 'msFailed')
}

/** The popup was blocked, or nothing came back from it. */
const POPUP_LOST = new Set(['popup_window_error', 'empty_window_error', 'timed_out', 'block_nested_popups'])

/**
 * Sign in with a popup; the person picks the account there.
 * Without a usable popup it goes on in this window; the promise then never settles, because the page is left.
 */
export async function requestOutlookToken(clientId: string, signal?: AbortSignal): Promise<OutlookSession> {
  let pca: Pca
  try {
    pca = await getPca(clientId)
  } catch (err) {
    pcaPromise = null
    throw signInError(err)
  }
  try {
    const result = await pca.loginPopup({ scopes: MS_SCOPES, prompt: 'select_account', overrideInteractionInProgress: true })
    return sessionFor(pca, result.account, result.accessToken)
  } catch (err) {
    if (!signal?.aborted && POPUP_LOST.has((err as { errorCode?: string })?.errorCode ?? '')) return redirectToMicrosoft(clientId)
    throw signInError(err)
  }
}

/** Sign in on Microsoft's page in this window; finishOutlookRedirect() picks it up on the way back. */
export async function redirectToMicrosoft(clientId: string, email?: string): Promise<never> {
  try {
    const pca = await getPca(clientId)
    sessionStorage.removeItem(MSAL_LOCK)
    sessionStorage.setItem(AWAY_KEY, '1')
    await pca.loginRedirect({ scopes: MS_SCOPES, ...(email ? { loginHint: email } : { prompt: 'select_account' }) })
  } catch {
    try {
      sessionStorage.removeItem(AWAY_KEY)
    } catch {
      // no session storage: neither way can work here
    }
    throw new MailError('msBlocked')
  }
  return new Promise<never>(() => {})
}

/** True on the page load that follows redirectToMicrosoft(). */
export function backFromMicrosoft(): boolean {
  try {
    return sessionStorage.getItem(AWAY_KEY) !== null
  } catch {
    return false
  }
}

/** The session after redirectToMicrosoft(), or null when the person came back without signing in. */
export async function finishOutlookRedirect(clientId: string): Promise<OutlookSession | null> {
  try {
    const pca = await getPca(clientId)
    const result = await pca.handleRedirectPromise()
    return result ? sessionFor(pca, result.account, result.accessToken) : null
  } catch (err) {
    throw signInError(err)
  } finally {
    sessionStorage.removeItem(AWAY_KEY)
  }
}

/** Forget this Microsoft account in this browser (MSAL cache); others stay signed in. */
export async function outlookLogout(clientId: string, email: string): Promise<void> {
  const pca = await getPca(clientId)
  const account = accountOf(pca, email)
  if (account) await pca.clearCache({ account }).catch(() => undefined)
}

interface GraphMessage {
  id?: string
  parentFolderId?: string
  subject?: string
  receivedDateTime?: string
  isRead?: boolean
  bodyPreview?: string
  inferenceClassification?: 'focused' | 'other'
  from?: { emailAddress?: { name?: string; address?: string } }
  toRecipients?: { emailAddress?: { name?: string; address?: string } }[]
  internetMessageHeaders?: { name: string; value: string }[]
  body?: { contentType?: 'html' | 'text'; content?: string }
}

/** Map a Graph message to our shape. */
export function metaFromGraph(m: GraphMessage): MessageMeta | null {
  const address = m.from?.emailAddress?.address
  if (!address) return null
  const h: Record<string, string> = {}
  for (const { name, value } of m.internetMessageHeaders ?? []) {
    const k = name.toLowerCase()
    if (!(k in h)) h[k] = value
  }
  const name = m.from?.emailAddress?.name
  h['from'] = name && name !== address ? `"${name.replace(/"/g, '')}" <${address}>` : address
  if (m.subject !== undefined) h['subject'] = m.subject
  if (m.receivedDateTime) h['date'] = new Date(m.receivedDateTime).toUTCString()
  const labels = [m.isRead ? 'opened' : 'unread']
  // Outlook's "Other" tab is where bulk and automated mail lands
  if (m.inferenceClassification === 'other') labels.push('category updates')
  const meta = metaFromHeaders(h, labels)
  if (m.id) meta.id = m.id
  return meta
}

type Fetch = typeof fetch

/** Wait as long as Graph asks (seconds), or 0.4 s doubling with each attempt. */
const backOff = (retryAfter: string | number | null | undefined, attempt: number) => new Promise((r) => setTimeout(r, (Number(retryAfter) || 0.4 * 2 ** attempt) * 1000))

async function call<T>(url: string, token: string, f: Fetch, init: RequestInit = {}, attempt = 0): Promise<T> {
  const res = await f(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers } })
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    await backOff(res.headers.get('retry-after'), attempt)
    return call(url, token, f, init, attempt + 1)
  }
  if (res.status === 401) throw new AuthExpired()
  if (!res.ok) throw Object.assign(new Error(`Microsoft Graph ${res.status}`), { status: res.status })
  const text = await res.text()
  return (text ? JSON.parse(text) : {}) as T
}

const BATCH = 'https://graph.microsoft.com/v1.0/$batch'
/** `/me/messages` covers the whole mailbox. Mail in these folders was not received, or was already cleaned up. */
const SKIPPED = ['deleteditems', 'junkemail', 'sentitems', 'drafts', 'outbox']

/** Folder ids of SKIPPED. If Graph refuses the lookup nothing is skipped, because a full map beats none. */
async function skippedFolders(token: string, f: Fetch): Promise<Set<string>> {
  const requests = SKIPPED.map((name) => ({ id: name, method: 'GET', url: `/me/mailFolders/${name}?$select=id` }))
  try {
    const res = await call<{ responses?: { status: number; body?: { id?: string } }[] }>(BATCH, token, f, { method: 'POST', body: JSON.stringify({ requests }) })
    return new Set((res.responses ?? []).flatMap((r) => (r.status === 200 && r.body?.id ? [r.body.id] : [])))
  } catch (err) {
    if (err instanceof AuthExpired) throw err
    return new Set()
  }
}

/** Newest `limit` messages across the mailbox. Retries without headers if the tenant refuses them. */
export async function fetchOutlookMetadata(
  token: string,
  { limit = 2000, onProgress, fetchImpl = fetch }: { limit?: number; onProgress?: (p: FetchProgress) => void; fetchImpl?: Fetch } = {},
): Promise<MessageMeta[]> {
  const skip = await skippedFolders(token, fetchImpl)
  const fields = ['id', 'parentFolderId', 'from', 'subject', 'receivedDateTime', 'isRead', 'inferenceClassification']
  let withHeaders = true
  const out: MessageMeta[] = []
  const firstUrl = (headers: boolean) => {
    const u = new URL(GRAPH)
    u.searchParams.set('$top', String(Math.min(250, limit)))
    u.searchParams.set('$select', (headers ? [...fields, 'internetMessageHeaders'] : fields).join(','))
    u.searchParams.set('$orderby', 'receivedDateTime desc')
    return u.toString()
  }
  let url: string | undefined = firstUrl(true)
  while (url && out.length < limit) {
    let page: { value?: GraphMessage[]; '@odata.nextLink'?: string }
    try {
      page = await call(url, token, fetchImpl)
    } catch (err) {
      if (withHeaders && out.length === 0 && [400, 403].includes((err as { status?: number }).status ?? 0)) {
        withHeaders = false
        url = firstUrl(false)
        continue
      }
      throw err
    }
    for (const m of page.value ?? []) {
      if (skip.has(m.parentFolderId ?? '')) continue
      const meta = metaFromGraph(m)
      if (meta) out.push(meta)
      if (out.length >= limit) break
    }
    onProgress?.({ done: out.length, total: limit })
    url = page['@odata.nextLink']
  }
  return out
}

/* ---------- reading and acting ---------- */

export function fromFilter(emails: string[]): string {
  return emails.map((e) => `from/emailAddress/address eq '${e.replace(/'/g, "''")}'`).join(' or ')
}

const fmtAddr = (a?: { name?: string; address?: string }) => (a?.address ? (a.name && a.name !== a.address ? `${a.name} <${a.address}>` : a.address) : '')

/** Graph JSON batching: up to 20 requests per call. */
function batchRequests(ids: string[], action: MailAction) {
  return ids.map((id, i) =>
    action === 'read' || action === 'unread'
      ? { id: String(i), method: 'PATCH', url: `/me/messages/${id}`, headers: { 'content-type': 'application/json' }, body: { isRead: action === 'read' } }
      : { id: String(i), method: 'POST', url: `/me/messages/${id}/move`, headers: { 'content-type': 'application/json' }, body: { destinationId: { archive: 'archive', trash: 'deleteditems', spam: 'junkemail' }[action] } },
  )
}

export function outlookMailbox(getToken: TokenSource, fetchImpl: Fetch = fetch): Mailbox {
  const api = async <T,>(url: string, init?: RequestInit) => call<T>(url.startsWith('http') ? url : `${ME}${url}`, await getToken(), fetchImpl, init)
  let skipped: Promise<Set<string>> | null = null
  const skip = () => (skipped ??= getToken().then((token) => skippedFolders(token, fetchImpl)))
  return {
    kind: 'outlook',
    async list(emails, limit = 20) {
      const u = new URL(GRAPH)
      u.searchParams.set('$filter', fromFilter(emails))
      u.searchParams.set('$select', 'id,parentFolderId,subject,from,receivedDateTime,isRead,bodyPreview')
      u.searchParams.set('$top', String(limit))
      u.searchParams.set('$count', 'true')
      const page = await api<{ value?: GraphMessage[]; '@odata.count'?: number }>(u.toString(), { headers: { ConsistencyLevel: 'eventual' } })
      const hidden = await skip()
      const raw = page.value ?? []
      const items = raw
        .filter((m) => !hidden.has(m.parentFolderId ?? ''))
        .map((m) => ({ id: m.id!, subject: m.subject ?? '', from: fmtAddr(m.from?.emailAddress), date: Date.parse(m.receivedDateTime ?? '') || 0, unread: !m.isRead, snippet: m.bodyPreview }))
        .sort((a, b) => b.date - a.date)
      // the count also covers skipped folders: exact once everything fits on this page
      return { items, total: raw.length < limit ? items.length : Math.max(items.length, (page['@odata.count'] ?? 0) - (raw.length - items.length)) }
    },
    async ids(emails, cap = BULK_CAP) {
      const out: string[] = []
      const hidden = await skip()
      const u = new URL(GRAPH)
      u.searchParams.set('$filter', fromFilter(emails))
      u.searchParams.set('$select', 'id,parentFolderId')
      u.searchParams.set('$top', '1000')
      let next: string | undefined = u.toString()
      while (next && out.length < cap) {
        const page: { value?: { id: string; parentFolderId?: string }[]; '@odata.nextLink'?: string } = await api(next)
        for (const m of page.value ?? []) if (!hidden.has(m.parentFolderId ?? '')) out.push(m.id)
        next = page['@odata.nextLink']
      }
      return out.slice(0, cap)
    },
    async body(id) {
      const m = await api<GraphMessage>(`/messages/${id}?$select=subject,from,toRecipients,receivedDateTime,body`, { headers: { Prefer: 'outlook.body-content-type="html"' } })
      const html = m.body?.contentType === 'html' ? m.body.content : undefined
      return {
        subject: m.subject,
        from: fmtAddr(m.from?.emailAddress),
        to: (m.toRecipients ?? []).map((r) => fmtAddr(r.emailAddress)).join(', '),
        date: Date.parse(m.receivedDateTime ?? '') || undefined,
        html,
        text: html ? undefined : m.body?.content,
      }
    },
    async act(ids, action, onProgress) {
      let done = 0
      for (const part of chunk(ids, 20)) {
        // the batch answers 200 while single requests inside it are throttled: retry only those
        let left = part
        for (let attempt = 0; left.length && attempt < 5; attempt++) {
          const res = await api<{ responses?: { id?: string; status: number; headers?: Record<string, string> }[] }>(BATCH, { method: 'POST', body: JSON.stringify({ requests: batchRequests(left, action) }) })
          const retry: string[] = []
          let wait = 0
          for (const [i, r] of (res.responses ?? []).entries()) {
            if (r.status === 401) throw new AuthExpired()
            if (r.status === 429 || r.status >= 500) {
              retry.push(left[Number(r.id ?? i)]!)
              wait = Math.max(wait, Number(r.headers?.['Retry-After'] ?? r.headers?.['retry-after']) || 0)
            } else if (r.status < 300 || r.status === 404) done++ // 404: already moved or deleted
          }
          onProgress?.(done)
          left = retry
          if (left.length) await backOff(wait, attempt)
        }
      }
      return done
    },
    webUrl(emails) {
      return `https://outlook.live.com/mail/0/search?q=${encodeURIComponent(`from:${emails[0] ?? ''}`)}`
    },
  }
}
