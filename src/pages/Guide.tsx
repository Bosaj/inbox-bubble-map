import type { ReactNode } from 'react'
import { ArrowUpRight, Info, Sparkles } from 'lucide-react'
import type { Lang } from '../i18n'
import { GUIDE, type Step } from './guideText'
import { buttonLink, card, PAGE_TEXT, Shell } from './Shell'

/** **bold** and [text](address) */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (!link) return part
    return (
      <a key={i} href={link[2]} target="_blank" rel="noopener" className="link">
        {link[1]}
        <ArrowUpRight size={13} className="ms-0.5 inline align-baseline" aria-hidden />
      </a>
    )
  })
}

function StepCard({ step, lang, number }: { step: Step; lang: Lang; number?: number }) {
  const picture = step.picture && `/guide/${step.picture}-${lang}.webp`
  return (
    <article id={`${lang}-${step.id}`} className={`scroll-mt-24 overflow-hidden ${card} ${picture ? 'grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : ''} ${step.wide && !number ? 'lg:col-span-2' : ''}`}>
      <div className="p-5 sm:p-7">
        {number && <span className="tabular grid size-10 place-items-center rounded-2xl bg-accent text-[16px] font-semibold text-accent-ink shadow-card">{number}</span>}
        <h3 className={`text-[20px] font-semibold leading-snug sm:text-[22px] ${number ? 'mt-4' : ''}`}>{step.title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{step.text}</p>
        {step.points.length > 0 && (
          <ol className="prose-site mt-4 space-y-2.5">
            {step.points.map((p, i) => (
              <li key={i} className="flex items-start gap-3 text-[14.5px] leading-relaxed text-ink-2">
                <span className="tabular mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent">{i + 1}</span>
                <span>{rich(p)}</span>
              </li>
            ))}
          </ol>
        )}
        {step.note && (
          <p className="mt-4 flex items-start gap-2.5 rounded-2xl bg-surface-2 p-3.5 text-[13.5px] leading-relaxed text-ink-2">
            <Info size={16} className="mt-0.5 shrink-0 text-accent" /> {step.note}
          </p>
        )}
      </div>
      {picture && (
        <a href={picture} className="block border-line bg-surface-2 p-3 max-lg:border-t sm:p-5 lg:border-s lg:self-stretch lg:place-content-center lg:grid">
          <img src={picture} alt={step.alt} width="1280" height="800" loading="lazy" className="h-auto w-full rounded-2xl border border-line shadow-pop" />
        </a>
      )}
    </article>
  )
}

export function Guide({ lang }: { lang: Lang }) {
  const g = GUIDE[lang]
  const heading = 'font-display text-[30px] leading-tight rtl:text-[26px] sm:text-[38px] sm:rtl:text-[32px]'
  const calls = (
    <div className="mt-6 flex flex-wrap gap-2.5">
      <a href={`/?demo&lang=${lang}`} className={buttonLink.primary}>
        <Sparkles size={16} /> {PAGE_TEXT[lang].demo}
      </a>
      <a href={`/?lang=${lang}`} className={buttonLink.secondary}>
        {PAGE_TEXT[lang].open}
      </a>
    </div>
  )
  return (
    <Shell lang={lang} page="guide" title={g.title}>
      <h1 className="font-display text-[44px] leading-tight rtl:text-[36px] sm:text-[64px] sm:rtl:text-[52px]">{g.title}</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">{g.intro}</p>
      {calls}

      <nav aria-label={PAGE_TEXT[lang].onPage} className={`mt-8 p-4 sm:p-6 ${card}`}>
        <p className="px-2 text-[14px] font-semibold">{PAGE_TEXT[lang].onPage}</p>
        <ol className="mt-2 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...g.steps, ...g.ways].map((s, i) => (
            <li key={s.id}>
              <a href={`#${lang}-${s.id}`} className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-[14px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
                <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent">{i + 1}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <h2 className={`mt-14 ${heading}`}>{g.stepsTitle}</h2>
      <div className="mt-6 space-y-5">
        {g.steps.map((s, i) => (
          <StepCard key={s.id} step={s} lang={lang} number={i + 1} />
        ))}
      </div>

      <h2 className={`mt-14 ${heading}`}>{g.waysTitle}</h2>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {g.ways.map((s) => (
          <StepCard key={s.id} step={s} lang={lang} />
        ))}
      </div>

      <section className={`mt-14 p-6 sm:p-10 ${card}`}>
        <h2 className={heading}>{g.endTitle}</h2>
        <p className="mt-2 text-[15px] text-ink-2">{g.endText}</p>
        {calls}
      </section>
    </Shell>
  )
}
