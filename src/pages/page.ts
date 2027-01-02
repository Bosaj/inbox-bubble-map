// Guide, privacy, terms and error page: the app's fonts and styles, the theme switch and the language choice.
import '@fontsource-variable/geist'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '../index.css'
import './site.css'

const root = document.documentElement
const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage blocked */
  }
}

// the same order as in the app: system, light, dark
for (const button of document.querySelectorAll('[data-theme-switch]')) {
  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : root.dataset.theme === 'dark' ? 'system' : 'light'
    if (next === 'system') delete root.dataset.theme
    else root.dataset.theme = next
    save('ibm:theme', next)
  })
}

// a chapter plays in the page; without scripts its link opens the film at that second
for (const film of document.querySelectorAll('video')) {
  const chapters = [...document.querySelectorAll<HTMLAnchorElement>(`[data-film="${film.id}"]`)]
  for (const link of chapters) {
    link.addEventListener('click', (e) => {
      e.preventDefault()
      film.currentTime = Number(link.dataset.at)
      void film.play().catch(() => {})
      film.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }
  film.addEventListener('timeupdate', () => {
    const now = chapters.findLast((link) => Number(link.dataset.at) <= film.currentTime + 0.3)
    for (const link of chapters) link.setAttribute('aria-current', String(link === now && !film.ended))
  })
}
// the film of a language that is no longer shown must not keep talking
const quiet = () => document.querySelectorAll('video').forEach((film) => film.closest('.site')?.id !== root.dataset.lang && film.pause())

// /lang.js chose the language before the first paint; from here on it follows the address (#fr, #fr-contact)
function follow() {
  const [, asked, part = ''] = /^#(en|fr|ar)(-.+)?$/.exec(location.hash) ?? []
  if (asked && asked !== root.dataset.lang) {
    root.dataset.lang = asked
    document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }
  const lang = root.dataset.lang ?? 'en'
  root.lang = lang
  root.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = document.getElementById(lang)?.dataset.title ?? document.title
  // the other languages open at the same part of the page
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
    const to = link.dataset.langLink + part
    link.hash = document.getElementById(to) ? to : link.dataset.langLink!
  }
}
addEventListener('hashchange', () => {
  follow()
  quiet()
  save('ibm:lang', root.dataset.lang ?? 'en')
})
follow()
