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
    const soon = within(screen.getByRole('heading', { name: 'Coming soon' }).parentElement!)
    for (const p of PROVIDERS.filter((x) => x.soon)) {
      expect(soon.getByText(p.name)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: new RegExp(p.name) })).toBeNull()
    }
    expect(soon.queryAllByRole('button')).toEqual([])
    expect(PROVIDERS.filter((p) => !p.soon).map((p) => p.id)).toEqual(['gmail', 'outlook', 'other'])
  })

  it('says, in each language, who can use what', async () => {
    render(<App />)
    for (const [label, lang] of [['English', 'en'], ['Français', 'fr'], ['العربية', 'ar']] as const) {
      await userEvent.click(screen.getByRole('radio', { name: label }))
      const { ways } = STRINGS[lang]
      expect(screen.getByText(ways.note)).toBeInTheDocument()
      const open = within(screen.getByRole('heading', { name: ways.open }).parentElement!)
      expect(open.getByRole('button', { name: new RegExp(ways.gmailApp) })).toBeInTheDocument()
      const microsoft = open.getByRole('button', { name: STRINGS[lang].signInWith('Microsoft') })
      expect(microsoft.querySelector('img')).toHaveAttribute('width', '21')
      expect(open.getByText(ways.outlook)).toBeInTheDocument()
      const testers = within(screen.getByRole('heading', { name: ways.testers }).parentElement!)
      expect(testers.getByRole('button', { name: STRINGS[lang].signInWith('Google') }).querySelector('img')).not.toBeNull()
      expect(testers.getByText(ways.googleHint)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: new RegExp(STRINGS[lang].dropTitle) })).toBeInTheDocument()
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
