import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as stats from './lib/stats'

beforeEach(() => localStorage.clear())

describe('anonymous counts', () => {
  const nav = (x: object) => x as Navigator
  it('only run on the public site, and not when the browser asks for privacy', () => {
    const site = 'inbox-bubble-map.vercel.app'
    expect(stats.mayCount(site, nav({ doNotTrack: null }))).toBe(true)
    expect(stats.mayCount('localhost', nav({}))).toBe(false)
    expect(stats.mayCount('inbox-bubble-map-git-x.vercel.app', nav({}))).toBe(false)
    expect(stats.mayCount(site, nav({ doNotTrack: '1' }))).toBe(false)
    expect(stats.mayCount(site, nav({ globalPrivacyControl: true }))).toBe(false)
  })

  it('never pass on the real address', () => {
    expect(stats.scrub({ type: 'pageview', url: 'https://inbox-bubble-map.vercel.app/?auth=google&x=me@example.com#y' }, 'map')).toEqual({ type: 'pageview', url: 'https://inbox-bubble-map.vercel.app/map' })
  })

  it('count the start page and the demo once each', async () => {
    const count = vi.spyOn(stats, 'countScreen').mockImplementation(() => {})
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: /Explore a demo inbox/ }))
    await waitFor(() => expect(count.mock.calls.map((c) => c[0])).toEqual(['start', 'demo']))
    await userEvent.click(screen.getByRole('radio', { name: 'Français' }))
    expect(count).toHaveBeenCalledTimes(2)
  })
})
