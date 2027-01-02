import { renderToStaticMarkup } from 'react-dom/server'
import { LANGS, type Lang } from '../i18n'
import { Guide } from './Guide'
import { Legal } from './Legal'
import { NotFound } from './NotFound'

const ORDER: Lang[] = ['en', 'fr', 'ar']

/** The written text of one language: the inside of <section id="fr" lang="fr">. */
function sectionOf(html: string, lang: Lang): string {
  const section = new RegExp(`<section id="${lang}"[^>]*>([^]*?)</section>`).exec(html)?.[1]
  if (!section) throw new Error(`No ${LANGS.find((l) => l.id === lang)!.label} text in this page`)
  return section
}

/** Fills <main> of guide.html, privacy.html, terms.html and 404.html with the finished page, in the three languages. */
export function renderSitePage(page: string, html: string): string {
  const body = ORDER.map((lang) =>
    renderToStaticMarkup(page === 'guide' ? <Guide lang={lang} /> : page === '404' ? <NotFound lang={lang} /> : <Legal lang={lang} page={page} section={sectionOf(html, lang)} />),
  ).join('\n')
  return html.replace(/<main>[^]*<\/main>/, () => body)
}
