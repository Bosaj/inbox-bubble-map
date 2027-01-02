import { useSyncExternalStore } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// The browser makes its offer once, soon after the page opens. It is kept here, so a button
// that appears later (on the map, or in the phone's menu) can still use it.
let offer: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const set = (e: BeforeInstallPromptEvent | null) => {
  offer = e
  listeners.forEach((l) => l())
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    set(e as BeforeInstallPromptEvent)
  })
  window.addEventListener('appinstalled', () => set(null))
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

async function install() {
  const event = offer
  if (!event) return
  await event.prompt()
  await event.userChoice
  set(null)
}

/** "Install app" when the browser offers it (Chrome, Edge, Android); null otherwise. */
export function useInstallPrompt(): (() => Promise<void>) | null {
  return useSyncExternalStore(subscribe, () => offer, () => null) ? install : null
}
