/**
 * Logos for the made-up companies of the demo inbox, drawn for this project.
 * Real senders get theirs from /api/logo; `.example` addresses have no website to ask.
 */
const line = (d: string) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
const solid = (d: string) => `<path d="${d}" fill="#fff"/>`
const dot = (x: number, y: number, r: number, fill = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

const MARKS: Record<string, [background: string, drawing: string]> = {
  'soukdeals.example': ['#d9480f', solid('M12 13h13l12 12-12 12-13-13z') + dot(18, 19, 2.4, '#d9480f')],
  'atlasairways.example': ['#1864ab', solid('M9 29 39 12 30 38l-7-9z')],
  'pixelpost.example': ['#862e9c', [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ((r + c) % 2 ? '' : `<rect x="${12 + c * 8.5}" y="${12 + r * 8.5}" width="7" height="7" rx="1.5" fill="#fff"/>`))).join('')],
  'codecraft.example': ['#087f5b', line('M19 15 10 24l9 9M29 15l9 9-9 9')],
  'medinafashion.example': ['#a61e4d', line('M21 15a3.5 3.5 0 1 1 3.5 3.5V22L10 32h28L24.5 22')],
  'sahara-stream.example': ['#c92a2a', solid('M19 14v20l16-10z')],
  'dailydev.example': ['#212529', line('M13 17l7 7-7 7M24 32h11')],
  'arganbeauty.example': ['#b7791f', solid('M24 9c7 9 10.5 14 10.5 19a10.5 10.5 0 0 1-21 0c0-5 3.5-10 10.5-19z')],
  'kasbahbooks.example': ['#5f3dc4', line('M24 16c-4-3-8-3-12-2v19c4-1 8-1 12 2 4-3 8-3 12-2V14c-4-1-8-1-12 2zv19')],
  'startupradar.example': ['#0b7285', line('M24 12a12 12 0 1 1-12 12M24 19a5 5 0 1 1-5 5') + dot(24, 24, 1.8)],
  'mintgrocery.example': ['#2b8a3e', solid('M36 12c-16 0-24 7-23 18 1 4 4 6 7 6 11 0 16-9 16-24z') + `<path d="M13 37c4-8 9-13 15-17" fill="none" stroke="#2b8a3e" stroke-width="2.6" stroke-linecap="round"/>`],
  'osf.example': ['#364fc7', line('M24 15v9M24 24l-8 7M24 24l8 7') + dot(24, 14, 4) + dot(15, 32, 4) + dot(33, 32, 4)],
  'weekendtrips.example': ['#0c8599', solid('M8 35 20 16l7 11 4-5 9 13z') + dot(34, 15, 3)],
  'designnotes.example': ['#e03131', `<rect x="12" y="12" width="11" height="24" fill="#fff"/><path d="M26 12a12 12 0 0 1 0 24z" fill="#fff"/>`],
  'gadgethub.example': ['#495057', solid('M27 9 13 27h9l-2 12 15-19h-9z')],
  'medinabank.example': ['#0b3d66', solid('M24 10 10 18v3h28v-3zM13 23h4v10h-4zM22 23h4v10h-4zM31 23h4v10h-4zM10 35h28v3H10z')],
  'parcelgo.example': ['#9c6b30', line('M24 11l12 6v14l-12 6-12-6V17zM12 17l12 6 12-6M24 23v14')],
  'cloudbox.example': ['#1c7ed6', solid('M17 34a7 7 0 0 1-1-13.9A9.5 9.5 0 0 1 34 19.5 7.3 7.3 0 0 1 33 34z')],
  'rihlaride.example': ['#111827', solid('M24 10a9 9 0 0 1 9 9c0 6-9 18-9 18s-9-12-9-18a9 9 0 0 1 9-9z') + dot(24, 19, 3.6, '#111827')],
  'gitforge.example': ['#3b2f63', line('M17 17v14M17 27c0-4 14-2 14-9') + dot(17, 14, 3.6) + dot(17, 34, 3.6) + dot(31, 15, 3.6)],
  'calendar.example': ['#2f6f4f', `<rect x="12" y="14" width="24" height="22" rx="3" fill="#fff"/><path d="M12 21h24" stroke="#2f6f4f" stroke-width="2.6"/><rect x="26" y="25" width="6" height="6" fill="#2f6f4f"/>` + line('M18 11v5M30 11v5')],
  'socialcircle.example': ['#c2255c', `<circle cx="19" cy="24" r="8" fill="none" stroke="#fff" stroke-width="3.6"/><circle cx="29" cy="24" r="8" fill="none" stroke="#fff" stroke-width="3.6"/>`],
  'nourtelecom.example': ['#e8590c', solid('M11 29h5v7h-5zM18.5 24h5v12h-5zM26 18h5v18h-5zM33.5 12h5v24h-5z')],
}

export function demoLogo(domain: string): string | null {
  const mark = MARKS[domain]
  return mark ? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${mark[0]}"/>${mark[1]}</svg>`)}` : null
}
