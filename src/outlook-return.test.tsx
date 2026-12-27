import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

const OUTLOOK = 'me@outlook.example'
const GMAIL = 'a@gmail.com'

vi.mock('./lib/outlook', async (load) => ({
  ...(await load<typeof import('./lib/outlook')>()),
  msClientId: 'test-client',
  backFromMicrosoft: () => true,
  prepareOutlook: async () => {},
  finishOutlookRedirect: async () => ({ email: OUTLOOK, name: null, token: 'at', getToken: async () => 'at' }),
  fetchOutlookMetadata: async () => [{ id: 'o1', fromName: 'Shop', fromEmail: 'hi@shop.example', date: Date.now(), subject: 's', oneClick: false, bulk: true, labels: [] }],
}))

import App from './App'
import { deleteAccount, listAccounts } from './lib/store'

afterEach(async () => {
  vi.unstubAllGlobals()
  for (const a of await listAccounts()) await deleteAccount(a.id)
})

it('still knows the signed-in Google accounts after coming back from the Microsoft sign-in page', async () => {
  vi.stubGlobal('fetch', async (u: string) => {
    const body = String(u).startsWith('/api/google/session') ? { configured: true, signedIn: true, email: GMAIL, name: null, accounts: [{ email: GMAIL, name: null }] } : {}
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
  })
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: `Account ${OUTLOOK}` }))
  expect(await within(screen.getByRole('dialog')).findByRole('button', { name: `Open ${GMAIL} (Gmail)` })).toBeInTheDocument()
})
