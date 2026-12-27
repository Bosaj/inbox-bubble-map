import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { saveAccount } from './lib/store'
import { STRINGS } from './i18n'
import { demoMessages } from './lib/demo'
import privacyPage from '../public/privacy.html?raw'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dir = 'ltr'
})

afterEach(() => {
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

async function openDemo() {
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: /Explore a demo inbox/ }))
}

describe('App', () => {
  it('starts on the private import screen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /See who’s filling your inbox/ })).toBeInTheDocument()
    expect(screen.getByText(/Private by design/)).toBeInTheDocument()
  })

  it('opens the demo inbox with a map, summary and cleanup picks', async () => {
    await openDemo()
    expect(screen.getByRole('img', { name: /Bubble map of 29 senders/ })).toBeInTheDocument()
    expect(screen.getByText('Senders').nextSibling).toHaveTextContent('29')
    expect(screen.getByRole('heading', { name: /Lots of mail, mostly unread/ })).toBeInTheDocument()
  })

  it('shows sender details with unsubscribe actions and builds a cleanup list', async () => {
    await openDemo()
    await userEvent.click(screen.getAllByRole('button', { name: /Souk Deals/ })[0]!)
    expect(screen.getByRole('button', { name: /Unsubscribe in one click/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Add to cleanup list/ }))
    await userEvent.click(screen.getByRole('button', { name: /All senders/ }))
    await userEvent.click(screen.getByRole('tab', { name: /Cleanup list/ }))
    expect(screen.getByRole('heading', { name: /Senders to unsubscribe from/ }).parentElement).toHaveTextContent('Souk Deals')
  })

  it('filters by type and offers an accessible table view', async () => {
    await openDemo()
    await userEvent.click(screen.getByRole('button', { name: /People/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Table view' }))
    const table = screen.getByRole('table')
    expect(within(table).queryByText('Yassine B.')).toBeNull()
    expect(within(table).getByText('Souk Deals')).toBeInTheDocument()
  })

  it('reads a message in a sandboxed frame and marks it read', async () => {
    await openDemo()
    await userEvent.click(screen.getAllByRole('button', { name: /Souk Deals/ })[0]!)
    const section = screen.getByRole('region', { name: /Emails from this sender/ })
    await waitFor(() => expect(within(section).getAllByRole('listitem').length).toBeGreaterThan(0))
    await userEvent.click(within(section).getAllByRole('listitem')[0]!.querySelector('button')!)
    const frame = await screen.findByTitle('Email')
    expect(frame).toHaveAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox')
    expect(frame.getAttribute('srcdoc')).toContain("img-src data: cid:")
    expect(screen.getByText(/tracking pixels never fire/)).toBeInTheDocument()
  })

  it('archives every email from a sender after a confirmation and pops the bubble', async () => {
    await openDemo()
    await userEvent.click(screen.getAllByRole('button', { name: /Souk Deals/ })[0]!)
    const section = screen.getByRole('region', { name: /Emails from this sender/ })
    await waitFor(() => expect(within(section).getAllByRole('listitem').length).toBeGreaterThan(0))
    await userEvent.click(within(section).getByRole('button', { name: 'Archive all' }))
    const dialog = await screen.findByRole('dialog', { name: /Archive these emails/ })
    await waitFor(() => expect(dialog).toHaveTextContent(/emails from Souk Deals will leave your inbox/))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Archive all' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/emails archived/), { timeout: 4000 })
    await waitFor(() => expect(screen.getByRole('img', { name: /Bubble map of 28 senders/ })).toBeInTheDocument(), { timeout: 4000 })
  })

  it('finds senders on the map that are too small to be drawn, and says when nobody matches', async () => {
    const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
    history.replaceState(null, '', '/?auth=google')
    const from = (i: number) => (i < 260 ? `S${i % 130} <a@big${i % 130}.example>` : 'Tiny Shop <hi@tiny.example>')
    vi.stubGlobal('fetch', async (u: string) => {
      if (u.startsWith('/api/google/session')) return json({ accessToken: 'at', expiresAt: Date.now() + 3_600_000, email: 'crowded@gmail.com', name: 'Me' })
      if (u.includes('/profile')) return json({ emailAddress: 'crowded@gmail.com', messagesTotal: 261, historyId: '1' })
      if (u.includes('/messages?')) return json({ messages: Array.from({ length: 261 }, (_, i) => ({ id: `m${i}` })) })
      if (u.includes('/messages/')) {
        const id = u.split('/messages/')[1]!.split('?')[0]!
        return json({ id, internalDate: '1700000000000', payload: { headers: [{ name: 'From', value: from(Number(id.slice(1))) }] } })
      }
      return json({})
    })
    render(<App />)
    await screen.findAllByText(/Showing the 120 biggest of 131 senders/, undefined, { timeout: 15_000 })
    const drawn = () => document.querySelectorAll('[data-bubble]').length
    expect(drawn()).toBe(120)
    const box = screen.getByLabelText('Search senders')
    await userEvent.type(box, 'tiny')
    await waitFor(() => expect(drawn()).toBe(121))
    await userEvent.clear(box)
    await userEvent.type(box, 'nobody here')
    expect(screen.getByText('No sender matches “nobody here”.')).toBeInTheDocument()
  }, 20_000)

  it('switches to Arabic (right to left) and French', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('radio', { name: 'العربية' }))
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(screen.getByRole('heading', { name: /اكتشف من يملأ صندوق بريدك/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Français' }))
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByRole('heading', { name: /Voyez qui remplit votre boîte/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Explorer une boîte de démonstration/ }))
    expect(screen.getByRole('img', { name: /Carte de 29 expéditeurs/ })).toBeInTheDocument()
    expect(localStorage.getItem('ibm:lang')).toBe('fr')
  })

  it('goes from Google straight to the map, never showing the start page', async () => {
    history.replaceState(null, '', '/?auth=google')
    const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
    let release = () => {}
    const gate = new Promise<void>((r) => (release = r))
    vi.stubGlobal('fetch', async (u: string) => {
      if (u.startsWith('/api/google/session')) return json({ accessToken: 'at', expiresAt: Date.now() + 3_600_000, email: 'me@gmail.com', name: 'Me' })
      if (u.includes('/profile')) return json({ emailAddress: 'me@gmail.com', messagesTotal: 3, historyId: '1' })
      if (u.includes('/messages?')) return json({ messages: ['a', 'b', 'c'].map((id) => ({ id })) })
      if (u.includes('/messages/')) {
        await gate
        return json({ id: u.split('/messages/')[1]!.split('?')[0], internalDate: '1700000000000', payload: { headers: [{ name: 'From', value: 'Shop <news@shop.example>' }] } })
      }
      return json({})
    })
    render(<App />)
    const startPage = () => screen.queryByText('Connect your inbox')
    expect(screen.getByRole('heading', { name: 'Opening your map…' })).toBeInTheDocument()
    expect(startPage()).toBeNull()
    expect(await screen.findByText('Reading headers from Gmail…')).toBeInTheDocument()
    expect(startPage()).toBeNull()
    release()
    expect(await screen.findByRole('img', { name: /Bubble map of 1 sender/ })).toBeInTheDocument()
    expect(location.search).toBe('')
  })

  it('credits the trademark owners on the start page and the privacy page, in every language', () => {
    render(<App />)
    expect(within(screen.getByRole('contentinfo')).getByText(STRINGS.en.trademarks)).toBeInTheDocument()
    const page = new DOMParser().parseFromString(privacyPage, 'text/html')
    for (const lang of ['en', 'fr', 'ar'] as const) expect(page.getElementById(lang)?.textContent).toContain(STRINGS[lang].trademarks)
  })

  it('returns to the start page with the reason when Google refuses', async () => {
    history.replaceState(null, '', '/?auth=denied')
    render(<App />)
    expect(screen.getByText('Connect your inbox')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('offers to resume a cached account and can remove it from the device', async () => {
    await saveAccount({ id: 'gmail:me@gmail.com', kind: 'gmail', email: 'me@gmail.com', historyId: '1', limit: 2000, messages: demoMessages().slice(0, 50), syncedAt: Date.now() })
    render(<App />)
    expect(await screen.findByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continue as me@gmail.com/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Remove from this device/ }))
    await waitFor(() => expect(screen.queryByText('Welcome back')).toBeNull())
  })

  it('puts range, type and grouping in the Filters sheet on a phone, and opens senders in a bottom sheet', async () => {
    const desktop = window.matchMedia
    window.matchMedia = ((q: string) => ({ ...desktop(q), matches: q.includes('max-width'), addEventListener() {}, removeEventListener() {} })) as typeof window.matchMedia
    try {
      await openDemo()
      expect(screen.queryByRole('radiogroup', { name: 'Time range' })).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: /^Filters/ }))
      const sheet = screen.getByRole('dialog')
      await userEvent.click(within(sheet).getByRole('radio', { name: 'By address' }))
      await userEvent.click(within(sheet).getByRole('button', { name: /People/ }))
      expect(screen.getByRole('button', { name: /^Filters/ })).toHaveTextContent('1')
      await userEvent.click(within(sheet).getByRole('button', { name: 'Reset' }))
      expect(screen.getByRole('button', { name: /^Filters/ })).not.toHaveTextContent('1')
      await userEvent.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      expect(screen.getByRole('button', { name: 'Insights and cleanup picks' })).toHaveAttribute('aria-expanded', 'false')
      await userEvent.click(screen.getAllByRole('button', { name: /Souk Deals/ })[0]!)
      expect(screen.getByRole('button', { name: 'Souk Deals', expanded: true })).toBeInTheDocument()
    } finally {
      window.matchMedia = desktop
    }
  })
})
