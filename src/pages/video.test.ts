import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { LANGS } from '../i18n'
import { renderSitePage } from './render'
import { TUTORIAL } from './tutorial'

const film = (lang: string) => document.getElementById(`${lang}-film`) as HTMLVideoElement
const chapters = (lang: string) => [...document.querySelectorAll<HTMLAnchorElement>(`[data-film="${lang}-film"]`)]

beforeAll(async () => {
  const doc = new DOMParser().parseFromString(renderSitePage('guide', readFileSync('guide.html', 'utf8')), 'text/html')
  document.body.innerHTML = doc.body.innerHTML
  document.documentElement.dataset.lang = 'en'
  HTMLMediaElement.prototype.play = vi.fn(async () => {})
  HTMLMediaElement.prototype.pause = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia ??= (() => ({ matches: false })) as never
  await import('./page')
})
afterEach(() => vi.clearAllMocks())

it('has the tutorial, its first picture and 18 chapters in every language', () => {
  for (const { id } of LANGS) {
    for (const src of [film(id).poster, film(id).querySelector('source')!.src]) expect(existsSync(join('public', new URL(src, 'http://localhost').pathname)), src).toBe(true)
    const starts = TUTORIAL[id].chapters.map(([at]) => at)
    expect(starts).toHaveLength(18)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(starts.at(-1)).toBeLessThan(TUTORIAL[id].seconds)
    expect(film(id).preload).toBe('none')
  }
})

it('shows a picture with each of the five steps', () => {
  for (const { id } of LANGS) {
    const pictures = [...document.querySelectorAll<HTMLImageElement>(`img[src^="/guide/"][src$="-${id}.webp"]`)].map((i) => new URL(i.src, 'http://localhost').pathname)
    expect(new Set(pictures).size).toBe(5)
    for (const src of pictures) expect(existsSync(join('public', src)), src).toBe(true)
  }
})

it('plays from the chapter that is clicked, and marks it', () => {
  const third = chapters('en')[2]!
  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  third.dispatchEvent(click)
  expect(click.defaultPrevented).toBe(true)
  expect(film('en').currentTime).toBe(Number(third.dataset.at))
  expect(film('en').play).toHaveBeenCalledOnce()
  film('en').dispatchEvent(new Event('timeupdate'))
  expect(chapters('en').filter((a) => a.getAttribute('aria-current') === 'true')).toEqual([third])
})

it('stops the film when the language changes', () => {
  location.hash = '#fr'
  dispatchEvent(new HashChangeEvent('hashchange'))
  expect(document.documentElement.dataset.lang).toBe('fr')
  expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.contexts.map((f) => (f as HTMLVideoElement).id).sort()).toEqual(['ar-film', 'en-film'])
})
