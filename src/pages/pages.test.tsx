import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STRINGS, type Lang } from '../i18n'
import { GUIDE } from './guideText'
import { renderSitePage } from './render'

const LANGUAGES: Lang[] = ['en', 'fr', 'ar']
const PAGES = ['guide', 'privacy', 'terms', '404']
const open = (page: string) => new DOMParser().parseFromString(renderSitePage(page, readFileSync(`${page}.html`, 'utf8')), 'text/html')

describe.each(PAGES)('%s.html', (page) => {
  const doc = open(page)

  it('has the app’s header and footer in every language', () => {
    for (const lang of LANGUAGES) {
      const site = doc.getElementById(lang)!
      expect(site.getAttribute('dir')).toBe(lang === 'ar' ? 'rtl' : 'ltr')
      expect(site.querySelector(`header a[href="/?lang=${lang}"]`)).not.toBeNull()
      expect(site.querySelector('header [data-theme-switch]')?.getAttribute('aria-label')).toBe(STRINGS[lang].theme)
      expect([...site.querySelectorAll('header [data-lang-link]')].map((a) => a.textContent)).toEqual(['ع', 'FR', 'EN'])
      expect(site.querySelectorAll('h1')).toHaveLength(1)
      const footer = site.querySelector('footer')!
      for (const text of [STRINGS[lang].landing.guide, STRINGS[lang].privacyLink, STRINGS[lang].landing.terms, STRINGS[lang].landing.contact, STRINGS[lang].trademarks]) expect(footer.textContent).toContain(text)
    }
  })

  it('has no browser-styled link, no dead anchor and no id twice', () => {
    for (const a of doc.querySelectorAll('a')) expect(a.className, a.outerHTML.slice(0, 120)).not.toBe('')
    for (const a of doc.querySelectorAll('a[href^="#"]')) expect(doc.getElementById(a.getAttribute('href')!.slice(1)), a.outerHTML.slice(0, 120)).not.toBeNull()
    const ids = [...doc.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('shows only pictures that exist, with a description', () => {
    for (const img of doc.querySelectorAll('img')) {
      expect(existsSync(join('public', img.getAttribute('src')!)), img.getAttribute('src')!).toBe(true)
      expect(img.alt).not.toBe('')
    }
  })
})

it('keeps every word of the legal texts, and the contact part the footer links to', () => {
  const words = (s: string) => s.replace(/\s+/g, '')
  for (const page of ['privacy', 'terms']) {
    const raw = new DOMParser().parseFromString(readFileSync(`${page}.html`, 'utf8'), 'text/html')
    const done = open(page)
    for (const lang of LANGUAGES) {
      const site = words(done.querySelector(`#${lang} main`)!.textContent!)
      for (const part of raw.querySelectorAll(`#${lang} :is(h1, h2, p, li)`)) expect(site).toContain(words(part.textContent!))
      if (page === 'privacy') expect(done.getElementById(`${lang}-contact`)).not.toBeNull()
    }
  }
})

it('has the same guide in the three languages', () => {
  const shape = (lang: Lang) => [...GUIDE[lang].steps, ...GUIDE[lang].ways].map((s) => [s.id, s.points.length, Boolean(s.note), s.picture])
  expect(shape('fr')).toEqual(shape('en'))
  expect(shape('ar')).toEqual(shape('en'))
})
