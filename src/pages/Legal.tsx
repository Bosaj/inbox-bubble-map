import { ChevronDown } from 'lucide-react'
import type { Lang } from '../i18n'
import { card, PAGE_TEXT, Shell } from './Shell'

interface Part {
  id: string
  title: string
  html: string
}

/** Splits the written page (h1, date, draft note, then h2 parts) without changing its words. */
export function readLegal(section: string, lang: Lang): { title: string; date: string; note: string; parts: Part[] } {
  const [head = '', ...rest] = section.split(/(?=<h2)/)
  const find = (re: RegExp) => re.exec(head)?.[1] ?? ''
  return {
    title: find(/<h1>([^]*?)<\/h1>/),
    date: find(/<\/h1>\s*<p>([^]*?)<\/p>/),
    note: find(/<p class="note">([^]*?)<\/p>/),
    parts: rest.map((part, i) => {
      const [, id, title = '', html = ''] = /<h2(?: id="([\w-]+)")?>([^]*?)<\/h2>([^]*)/.exec(part) ?? []
      return { id: id ?? `${lang}-${i + 1}`, title, html }
    }),
  }
}

export function Legal({ lang, page, section }: { lang: Lang; page: string; section: string }) {
  const { title, date, note, parts } = readLegal(section, lang)
  const contents = (
    <ol className="space-y-0.5 text-[13.5px]">
      {parts.map((p) => (
        <li key={p.id}>
          <a href={`#${p.id}`} className="block rounded-lg px-3 py-2 font-medium leading-snug text-ink-2 hover:bg-surface-2 hover:text-ink">
            {p.title}
          </a>
        </li>
      ))}
    </ol>
  )
  return (
    <Shell lang={lang} page={page} title={title}>
      <h1 className="font-display text-[40px] leading-tight rtl:text-[32px] sm:text-[56px] sm:rtl:text-[44px]">{title}</h1>
      <p className="mt-3 inline-flex rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-medium text-ink-2">{date}</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <details className={`group self-start px-2 py-1 lg:hidden ${card}`}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-[14px] font-semibold">
            {PAGE_TEXT[lang].onPage} <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <nav aria-label={PAGE_TEXT[lang].onPage} className="pb-2">
            {contents}
          </nav>
        </details>
        <nav aria-label={PAGE_TEXT[lang].onPage} className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto lg:block">
          <p className="mb-2 px-3 text-[12.5px] font-semibold text-ink-3">{PAGE_TEXT[lang].onPage}</p>
          {contents}
        </nav>
        <div className="max-w-3xl space-y-4">
          <p className="prose-site rounded-[20px] border border-accent/40 bg-accent-soft px-5 py-4 text-[14px] text-ink-2" dangerouslySetInnerHTML={{ __html: note }} />
          {parts.map((p) => (
            <section key={p.id} id={p.id} className={`scroll-mt-24 p-5 sm:p-7 ${card}`}>
              <h2 className="text-[18px] font-semibold leading-snug sm:text-[20px]">{p.title}</h2>
              <div className="prose-site mt-2.5" dangerouslySetInnerHTML={{ __html: p.html }} />
            </section>
          ))}
        </div>
      </div>
    </Shell>
  )
}
