import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { CrashScreen } from './components/CrashScreen'
import { demoInbox, demoMessages, translateDemo } from './lib/demo'
import { FIRST_BURST, gmailThrottle } from './lib/gmail'
import { labelAngle } from './lib/layout'
import { saveAccount } from './lib/store'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  history.replaceState(null, '', '/')
})

describe('crash screen', () => {
  const Broken = () => {
    throw new Error('boom')
  }
  it('explains the problem in the chosen language instead of leaving a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem('ibm:lang', 'ar')
    render(
      <CrashScreen>
        <Broken />
      </CrashScreen>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('لم يتغير أي شيء في بريدك')
    expect(screen.getByRole('button', { name: 'إعادة التحميل' })).toBeInTheDocument()
    expect(screen.getByText('العودة إلى الصفحة الرئيسية')).toBeInTheDocument()
  })

  it('its way out does not open the last account again', async () => {
    await saveAccount({ id: 'gmail:me@gmail.com', kind: 'gmail', email: 'me@gmail.com', limit: 2000, messages: demoMessages().slice(0, 50), syncedAt: Date.now() })
    history.replaceState(null, '', '/?start')
    render(<App />)
    expect(screen.getByRole('heading', { name: /See who’s filling your inbox/ })).toBeInTheDocument()
    expect(location.search).toBe('')
    expect(await screen.findByRole('button', { name: /me@gmail.com/ })).toBeInTheDocument()
  })
})

describe('demo inbox', () => {
  it('ends today, whenever it is opened', () => {
    const now = Date.UTC(2031, 2, 5)
    const newest = Math.max(...demoMessages(now).map((m) => m.date))
    expect(newest).toBeLessThanOrEqual(now)
    expect(now - newest).toBeLessThan(2 * 86_400_000)
  })

  it('has every subject in each language and keeps cleaned-up mail away when the language changes', () => {
    const en = demoInbox('en', 1e12)
    for (const lang of ['fr', 'ar'] as const) {
      const other = demoInbox(lang, 1e12)
      expect(other.map((m) => [m.id, m.date, m.fromEmail])).toEqual(en.map((m) => [m.id, m.date, m.fromEmail]))
      expect(other.every((m) => m.subject)).toBe(true)
      expect(other.filter((m, i) => m.subject === en[i]!.subject)).toEqual([])
    }
    expect(translateDemo(en.slice(5), 'fr')).toHaveLength(en.length - 5)
  })

  it('follows the language switcher while it is open', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /Explore a demo inbox/ }))
    await userEvent.click(screen.getAllByRole('button', { name: /Souk Deals/ })[0]!)
    await userEvent.click(screen.getByRole('radio', { name: 'Français' }))
    await waitFor(() => expect(screen.getAllByText(/Vente flash du week-end|Votre offre réservée aux membres/).length).toBeGreaterThan(0))
    expect(screen.queryByText(/Weekend flash sale|Your exclusive member offer/)).toBeNull()
  })
})

describe('ring labels', () => {
  const size = { w: 30, h: 8 }
  const box = (a: number) => ({ x: Math.cos(a) * 200, y: Math.sin(a) * 200 })
  it('stay where they are while nothing covers them', () => {
    expect(labelAngle(200, size, [{ x: 0, y: 0, r: 40 }], -Math.PI / 4, 500)).toBe(-Math.PI / 4)
  })
  it('move off a bubble, inside the map and clear of another label', () => {
    const at = box(-Math.PI / 4)
    const dots = [{ ...at, r: 40 }]
    const a = labelAngle(200, size, dots, -Math.PI / 4, 500)
    const p = box(a)
    expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(40)
    const taken = [{ ...p, ...size }]
    const q = box(labelAngle(200, size, dots, -Math.PI / 4, 500, taken))
    expect(Math.abs(q.x - p.x) > 60 || Math.abs(q.y - p.y) > 16).toBe(true)
    const inside = box(labelAngle(200, size, [], 0, 190))
    expect(Math.abs(inside.x) + 30).toBeLessThanOrEqual(190)
  })
})

describe('Gmail reading speed', () => {
  afterEach(() => vi.useRealTimers())
  /** Most reads that start within any one minute, for an import that never stops. */
  const busiestMinute = async (start: number, minutes: number) => {
    vi.useFakeTimers({ now: start })
    const throttle = gmailThrottle(start)
    const at: number[] = []
    let on = true
    void (async () => {
      while (on) {
        await throttle.take()
        at.push(Date.now())
      }
    })()
    await vi.advanceTimersByTimeAsync(minutes * 60_000)
    on = false
    return { first: at.filter((t) => t - start < 1000).length, max: Math.max(...at.map((t) => at.filter((x) => x >= t && x < t + 60_000).length)) }
  }

  it('stays under 300 a minute once the published limits apply, and still opens with a burst', async () => {
    const { first, max } = await busiestMinute(Date.UTC(2027, 3, 2), 4)
    expect(first).toBeGreaterThanOrEqual(FIRST_BURST)
    expect(max).toBeLessThanOrEqual(290)
  })

  it('keeps today’s speed until then', async () => {
    const { max } = await busiestMinute(Date.UTC(2027, 0, 5), 1)
    expect(max).toBeGreaterThan(1500)
  })
})
