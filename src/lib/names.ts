/** Width of a text in em, measured once per text with the app's font. */
const widths = new Map<string, number>()
let canvas: CanvasRenderingContext2D | null | undefined
export function emWidth(text: string): number {
  const known = widths.get(text)
  if (known !== undefined) return known
  if (canvas === undefined) {
    try {
      canvas = document.createElement('canvas').getContext('2d') ?? null
      if (canvas) canvas.font = "600 100px 'Geist Variable', 'IBM Plex Sans Arabic', system-ui, sans-serif"
    } catch {
      canvas = null // no canvas (tests)
    }
  }
  const width = canvas ? canvas.measureText(text).width / 100 : text.length * 0.56
  widths.set(text, width)
  return width
}

const MIN = 9.5
const MAX = 15

export interface NameFit {
  lines: string[]
  font: number
  /** middle of each line, measured from the middle of the bubble */
  at: number[]
}

/** Where a name may be split: after a space, or after a mark inside an address. */
function splits(label: string): [string, string][] {
  const out: [string, string][] = []
  for (let i = 1; i < label.length; i++) if (/[\s@._/-]/.test(label[i - 1]!)) out.push([label.slice(0, i).trim(), label.slice(i).trim()])
  return out.filter(([a, b]) => a && b)
}

/**
 * The whole name inside the lower half of a bubble with radius `r` (CSS pixels), on one line or two,
 * as large as it fits. Null when it doesn't fit: a cut name says less than the logo alone.
 */
export function fitName(label: string, r: number, width: (text: string) => number = emWidth): NameFit | null {
  if (width !== emWidth) return compute(label, r, width)
  // every bubble asks again on each step of a zoom
  const key = `${Math.round(r * 2)} ${label}`
  let fit = fits.get(key)
  if (fit === undefined) {
    if (fits.size > 5000) fits.clear()
    fits.set(key, (fit = compute(label, Math.round(r * 2) / 2, width)))
  }
  return fit
}
const fits = new Map<string, NameFit | null>()

function compute(label: string, r: number, width: (text: string) => number): NameFit | null {
  const room = (bottom: number) => (bottom < r * 0.95 ? 2 * Math.sqrt(r * r - bottom * bottom) - 5 : 0)
  const pairs = splits(label)
  for (let font = Math.min(MAX, r * 0.34); font >= MIN; font -= 0.5) {
    const one = r * 0.44
    if (width(label) * font <= room(one + font * 0.5)) return { lines: [label], font, at: [one] }
    const first = r * 0.3 + font * 0.25
    const second = first + font * 1.08
    let best: [string, string] | null = null
    for (const pair of pairs) {
      if (width(pair[0]) * font > room(first + font * 0.5) || width(pair[1]) * font > room(second + font * 0.45)) continue
      // the most even split reads best
      if (!best || Math.abs(width(pair[0]) - width(pair[1])) < Math.abs(width(best[0]) - width(best[1]))) best = pair
    }
    if (best) return { lines: best, font, at: [first, second] }
  }
  return null
}
