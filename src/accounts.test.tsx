import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { deleteAccount, listAccounts, loadAccount, saveAccount, setLastAccount } from './lib/store'

/** Two Gmail accounts, each with its own mail; the server tells them apart by the account header. */
const A = 'a@gmail.com'
const B = 'b@gmail.com'
const mail = (who: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${who}${i}`, fromName: `${who} sender ${i}`, fromEmail: `hi@${who}${i}.example`, date: Date.now() - i * 86_400_000, subject: 's', oneClick: false, bulk: true, labels: [] }))
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } })

let signedIn: string[] = []
let ended: string[] = []
/** Mail on the server that is not on the device yet. */
let older: string[] = []
/** Holds back the answer to A's sync. */
let gate: Promise<void> | null = null

beforeEach(async () => {
  localStorage.clear()
  signedIn = [A, B]
  ended = []
  gate = null
  older = []
  await saveAccount({ id: `gmail:${A}`, kind: 'gmail', email: A, historyId: '1', limit: 2000, complete: true, messages: mail('alpha', 3), syncedAt: 1 })
  await saveAccount({ id: `gmail:${B}`, kind: 'gmail', email: B, historyId: '1', limit: 2000, complete: true, messages: mail('beta', 5), syncedAt: 1 })
  setLastAccount(`gmail:${A}`)
  vi.stubGlobal('fetch', async (u: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers)
    if (u.startsWith('/api/google/session')) {
      const email = decodeURIComponent(headers.get('x-google-account') ?? signedIn[0] ?? '')
      if (init.method === 'DELETE') {
        ended.push(email)
        signedIn = signedIn.filter((x) => x !== email)
        return json({ ok: true })
      }
      const accounts = signedIn.map((x) => ({ email: x, name: null }))
      if (init.method === 'POST') return signedIn.includes(email) ? json({ accessToken: `at-${email}`, expiresAt: Date.now() + 3_600_000, email, name: null, accounts }) : json({ error: 'expired' }, 401)
      return json({ configured: true, signedIn: signedIn.length > 0, email: signedIn[0] ?? null, name: null, accounts })
    }
    const token = headers.get('authorization')
    if (u.includes('/history')) {
      if (token !== `Bearer at-${A}`) return json({ historyId: '2' })
      await gate
      return json({ historyId: '2', history: [{ messagesAdded: [{ message: { id: 'late', labelIds: ['INBOX'] } }] }] })
    }
    if (u.includes('/messages?')) return json({ messages: older.map((id) => ({ id })) })
    if (u.includes('/messages/old')) return json({ id: u.split('/messages/')[1]!.split('?')[0], internalDate: '1600000000000', payload: { headers: [{ name: 'From', value: 'Old <old@old.example>' }] } })
    if (u.includes('/messages/late')) return json({ id: 'late', internalDate: '1700000000000', payload: { headers: [{ name: 'From', value: 'Late <late@late.example>' }] } })
    return json({})
  })
})

afterEach(async () => {
  vi.unstubAllGlobals()
  for (const a of await listAccounts()) await deleteAccount(a.id)
})

const map = (n: number) => screen.findByRole('img', { name: new RegExp(`Bubble map of ${n} senders`) })
const openMenu = async (email: string) => {
  await userEvent.click(await screen.findByRole('button', { name: `Account ${email}` }))
  return screen.getByRole('dialog')
}

// several sign-ins and maps in one test: slow on a busy machine
vi.setConfig({ testTimeout: 15_000 })

describe('account switcher', () => {
  it('switches in one click, and a late answer for the first account never lands on the second map', async () => {
    let release = () => {}
    gate = new Promise((r) => (release = r))
    render(<App />)
    await map(3)
    await userEvent.type(screen.getByLabelText('Search senders'), 'alpha')
    await userEvent.click(within(await openMenu(A)).getByRole('button', { name: `Open ${B} (Gmail)` }))
    await map(5)
    expect(screen.getByLabelText('Search senders')).toHaveValue('')
    release()
    await new Promise((r) => setTimeout(r, 1200)) // longer than the delay before a map is saved
    await map(5)
    expect((await loadAccount(`gmail:${B}`))!.messages.map((m) => m.id)).toEqual(mail('beta', 5).map((m) => m.id))
    expect((await loadAccount(`gmail:${A}`))!.messages).toHaveLength(3)

    // back again: the new mail arrives where it belongs
    await userEvent.click(within(await openMenu(B)).getByRole('button', { name: `Open ${A} (Gmail)` }))
    await map(4)
  })

  it('goes on loading a mailbox that was left before it was complete', async () => {
    older = ['old1', 'old2']
    await saveAccount({ id: `gmail:${B}`, kind: 'gmail', email: B, historyId: '1', limit: 2000, complete: false, messages: mail('beta', 5), syncedAt: 1 })
    setLastAccount(`gmail:${A}`)
    render(<App />)
    await map(4)
    await userEvent.click(within(await openMenu(A)).getByRole('button', { name: `Open ${B} (Gmail)` }))
    await map(5)
    await screen.findByRole('img', { name: /Bubble map of 6 senders/ }, { timeout: 4000 })
  })

  it('logs out of the open account only and opens the other one', async () => {
    render(<App />)
    await map(4)
    const menu = await openMenu(A)
    expect(menu).toHaveTextContent('Your other accounts stay signed in.')
    await userEvent.click(within(menu).getByRole('button', { name: /Log out/ }))
    await map(5)
    expect(ended).toEqual([A])
    await new Promise((r) => setTimeout(r, 1000))
    expect((await listAccounts()).map((a) => a.email)).toEqual([B])
    expect(within(await openMenu(B)).queryByRole('button', { name: /Open a@gmail/ })).toBeNull()
  })

  it('opens the saved map of an account whose sign-in ended, and asks for a new sign-in', async () => {
    signedIn = [A]
    render(<App />)
    await map(4)
    await userEvent.click(within(await openMenu(A)).getByRole('button', { name: `Open ${B} (Gmail)` }))
    await map(5)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Your sign-in expired.'))
    expect(within(await openMenu(B)).getByRole('button', { name: 'Sign in again' })).toBeInTheDocument()
  })

  it('adds an account over the open map, or from the start page without logging out', async () => {
    render(<App />)
    await map(4)
    const menu = await openMenu(A)
    await userEvent.click(within(menu).getByRole('button', { name: 'Add account' }))
    await userEvent.click(within(menu).getByRole('button', { name: 'Gmail' }))
    const dialog = await screen.findByRole('dialog', { name: /Gmail/ })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await map(4)

    const again = await openMenu(A)
    await userEvent.click(within(again).getByRole('button', { name: 'Add account' }))
    await userEvent.click(within(again).getByRole('button', { name: /Another mail service/ }))
    expect(await screen.findByText('Your accounts')).toBeInTheDocument()
    expect(ended).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: `Open ${B} (Gmail)` }))
    await map(5)
  })
})
