import { inject, pageview } from '@vercel/analytics'

/**
 * Anonymous audience counts through Vercel Web Analytics: no cookie, and only
 * these three fixed names are ever sent as the page. Real addresses are never
 * passed on, so nothing about a mailbox can end up in the counts.
 */
export type Screen = 'start' | 'demo' | 'map'
const PATH: Record<Screen, string> = { start: '/', demo: '/demo', map: '/map' }

/** Only the public site counts, and not for people whose browser asks not to be tracked. */
export function mayCount(host = location.hostname, nav: Navigator & { globalPrivacyControl?: boolean } = navigator): boolean {
  return host === 'inbox-bubble-map.vercel.app' && nav.doNotTrack !== '1' && !nav.globalPrivacyControl
}

/** Rewrites the page address to the bare name of the screen, whatever the address bar holds. */
export function scrub<T extends { url: string }>(event: T, screen: Screen): T {
  return { ...event, url: `https://inbox-bubble-map.vercel.app${PATH[screen]}` }
}

let started = false
let current: Screen = 'start'

export function countScreen(screen: Screen) {
  if (!mayCount()) return
  current = screen
  if (!started) {
    started = true
    inject({ mode: 'production', disableAutoTrack: true, beforeSend: (e) => scrub(e, current) })
  }
  pageview({ route: PATH[screen], path: PATH[screen] })
}
