import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { STRINGS } from './i18n'
import { PROVIDERS } from './lib/providers'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => vi.restoreAllMocks())

describe('sign-in choices', () => {
  it('has no button for a provider that is not proven yet', () => {
    render(<App />)
    const soon = screen.getByText('Coming soon:').parentElement!
    for (const p of PROVIDERS.filter((x) => x.soon)) {
      expect(soon).toHaveTextContent(p.name)
      expect(screen.queryByRole('button', { name: new RegExp(p.name) })).toBeNull()
    }
    expect(PROVIDERS.filter((p) => !p.soon).map((p) => p.id)).toEqual(['gmail', 'outlook', 'other'])
  })

  it('explains each way in one line, in each language, and keeps the testers-only button closed', async () => {
    render(<App />)
    for (const [label, lang] of [['English', 'en'], ['Français', 'fr'], ['العربية', 'ar']] as const) {
      await userEvent.click(screen.getByRole('radio', { name: label }))
      const t = STRINGS[lang]
      const box = within(screen.getByRole('heading', { name: t.connectInbox }).parentElement!)
      const button = (title: string) => box.getAllByRole('button').find((b) => b.textContent!.startsWith(title))!
      expect(button(t.ways.gmailApp)).toHaveTextContent(t.ways.gmailAppPlain)
      expect(button(t.ways.otherTitle)).toHaveTextContent(t.ways.other)
      expect(button(t.dropTitle)).toHaveTextContent(t.dropHint)
      expect(box.getByRole('button', { name: t.signInWith('Microsoft') }).querySelector('img')).toHaveAttribute('width', '21')
      expect(box.getByText(t.ways.outlook)).toBeInTheDocument()
      const testers = box.getByText(t.ways.testers).closest('details')!
      expect(testers).not.toHaveAttribute('open')
      expect(testers).toHaveTextContent(t.ways.googleHint)
      expect(within(testers).getByRole('button', { name: t.signInWith('Google'), hidden: true }).querySelector('img')).not.toBeNull()
    }
  })
})

describe('Gmail with an app password', () => {
  it('explains the steps, sends the password only to the relay and keeps no copy', async () => {
    const sent: { url: string; body: string }[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      if (init?.body) sent.push({ url: String(url), body: String(init.body) })
      return new Response(JSON.stringify({ error: 'auth' }), { status: 401 })
    })
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /Gmail with app password/ }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Gmail with app password', hidden: true }))
    expect(dialog.getByText('App passwords')).toHaveAttribute('href', 'https://myaccount.google.com/apppasswords')
    expect(dialog.getAllByRole('listitem', { hidden: true })).toHaveLength(3)
    await userEvent.type(dialog.getByLabelText('Email address'), 'me@gmail.com')
    await userEvent.type(dialog.getByLabelText('App password'), 'abcd efgh ijkl mnop')
    await userEvent.click(dialog.getByRole('button', { name: /Connect and build/, hidden: true }))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]!.url).toBe('/api/imap')
    expect(JSON.parse(sent[0]!.body)).toMatchObject({ host: 'imap.gmail.com', password: 'abcdefghijklmnop' })
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('mnop')

    await userEvent.click(dialog.getByRole('button', { name: 'Close', hidden: true }))
    await userEvent.click(screen.getByRole('button', { name: /Gmail with app password/ }))
    expect(screen.getByLabelText('App password')).toHaveValue('')
  })
})
