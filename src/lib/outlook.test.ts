import { beforeEach, describe, expect, it, vi } from 'vitest'
import { errorText } from '../components/MailUI'
import { STRINGS } from '../i18n'
import { MailError } from './mailbox'

const account = { username: 'me@outlook.example', name: 'Me' }
const pca = {
  getAllAccounts: vi.fn(() => [] as unknown[]),
  acquireTokenSilent: vi.fn(),
  loginPopup: vi.fn(),
  loginRedirect: vi.fn(),
  handleRedirectPromise: vi.fn(),
  clearCache: vi.fn(() => Promise.resolve()),
}
const create = vi.fn((_: unknown) => Promise.resolve(pca))
vi.mock('@azure/msal-browser', () => ({ createStandardPublicClientApplication: (c: unknown) => create(c) }))

/** What MSAL throws: a code, and a message with a link for developers. */
const msal = (errorCode: string) => Object.assign(new Error(`${errorCode}: See https://aka.ms/msal.js.errors#${errorCode} for details`), { errorCode })
const load = async () => {
  vi.resetModules()
  return import('./outlook')
}
const settled = (p: Promise<unknown>) => Promise.race([p.then(() => 'done', () => 'failed'), new Promise((r) => setTimeout(() => r('waiting'), 30))])

beforeEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
  pca.getAllAccounts.mockReturnValue([])
  pca.loginRedirect.mockResolvedValue(undefined)
})

describe('Microsoft sign-in', () => {
  it('uses the popup, with more than MSAL’s one minute', async () => {
    const m = await load()
    pca.loginPopup.mockResolvedValue({ account, accessToken: 'at' })
    expect((await m.requestOutlookToken('cid')).email).toBe('me@outlook.example')
    expect(pca.loginRedirect).not.toHaveBeenCalled()
    expect((create.mock.calls[0]![0] as { system: { popupBridgeTimeout: number } }).system.popupBridgeTimeout).toBeGreaterThan(60_000)
  })

  it.each(['popup_window_error', 'empty_window_error', 'timed_out'])('goes on in this window after %s', async (code) => {
    const m = await load()
    pca.loginPopup.mockRejectedValue(msal(code))
    sessionStorage.setItem('msal.interaction.status', 'left behind by the popup')
    expect(await settled(m.requestOutlookToken('cid'))).toBe('waiting') // the page is being left
    expect(pca.loginRedirect).toHaveBeenCalledOnce()
    expect(sessionStorage.getItem('msal.interaction.status')).toBeNull()
    expect(m.backFromMicrosoft()).toBe(true)

    pca.handleRedirectPromise.mockResolvedValue({ account, accessToken: 'at' })
    expect((await m.finishOutlookRedirect('cid'))?.token).toBe('at')
    expect(m.backFromMicrosoft()).toBe(false)
  })

  it('does not leave the page for a sign-in the person called off', async () => {
    const m = await load()
    const ctrl = new AbortController()
    pca.loginPopup.mockImplementation(async () => {
      ctrl.abort()
      throw msal('timed_out')
    })
    await expect(m.requestOutlookToken('cid', ctrl.signal)).rejects.toMatchObject({ code: 'msFailed' })
    expect(pca.loginRedirect).not.toHaveBeenCalled()
  })

  it('returns quietly when the person came back without signing in', async () => {
    const m = await load()
    sessionStorage.setItem('ibm:ms-redirect', '1')
    pca.handleRedirectPromise.mockResolvedValue(null)
    expect(await m.finishOutlookRedirect('cid')).toBeNull()
    expect(m.backFromMicrosoft()).toBe(false)
  })

  it('never shows a raw error code, in any language', async () => {
    const m = await load()
    const caught = async (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e)
    pca.loginPopup.mockRejectedValueOnce(msal('user_cancelled')).mockRejectedValueOnce(msal('some_new_code')).mockRejectedValueOnce(msal('timed_out'))
    pca.loginRedirect.mockRejectedValueOnce(msal('timed_out'))
    const errors = [await caught(m.requestOutlookToken('cid')), await caught(m.requestOutlookToken('cid')), await caught(m.requestOutlookToken('cid'))]
    for (const t of [STRINGS.en, STRINGS.fr, STRINGS.ar]) {
      expect(errors.map((e) => errorText(Object.assign(new MailError((e as MailError).code)), t))).toEqual([t.errors.msCancelled, t.errors.msFailed, t.errors.msBlocked])
      expect(errorText(msal('timed_out'), t)).toBe(t.errors.generic)
      expect(errorText(new TypeError('Failed to fetch'), t)).toBe(t.errors.generic)
    }
    expect(m.backFromMicrosoft()).toBe(false)
  })

  it('keeps several Microsoft accounts apart', async () => {
    const m = await load()
    const other = { username: 'Second@outlook.example' }
    pca.getAllAccounts.mockReturnValue([account, other])
    pca.acquireTokenSilent.mockImplementation(async ({ account: a }: { account: { username: string } }) => ({ accessToken: `at-${a.username}` }))
    expect(await m.outlookTokens('cid', 'second@outlook.example')()).toBe('at-Second@outlook.example')
    await expect(m.outlookTokens('cid', 'third@outlook.example')()).rejects.toMatchObject({ code: 'expired' })

    // adding one always asks which account, even though another is signed in
    pca.loginPopup.mockResolvedValue({ account: other, accessToken: 'at' })
    expect((await m.requestOutlookToken('cid')).email).toBe('Second@outlook.example')
    expect(pca.loginPopup.mock.calls[0]![0]).toMatchObject({ prompt: 'select_account' })

    await m.outlookLogout('cid', 'second@outlook.example')
    expect(pca.clearCache.mock.calls).toEqual([[{ account: other }]])
    await m.outlookLogout('cid', 'third@outlook.example') // unknown: nobody is signed out
    expect(pca.clearCache).toHaveBeenCalledTimes(1)
  })
})
