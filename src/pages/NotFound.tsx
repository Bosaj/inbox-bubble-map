import { STRINGS, type Lang } from '../i18n'
import { buttonLink, PAGE_TEXT, Shell } from './Shell'

export function NotFound({ lang }: { lang: Lang }) {
  const t = PAGE_TEXT[lang].lost
  return (
    <Shell lang={lang} page="404" title={t.title}>
      <div className="grid min-h-[60dvh] place-content-center justify-items-center text-center">
        <svg viewBox="0 0 220 120" className="w-56" aria-hidden>
          <circle cx="58" cy="62" r="38" fill="var(--c-bulk)" />
          <circle cx="166" cy="62" r="30" fill="var(--c-people)" />
          <circle cx="116" cy="58" r="23" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round" />
          <g fill="var(--accent)">
            <circle cx="116" cy="22" r="3.5" />
            <circle cx="142" cy="30" r="2.5" />
            <circle cx="92" cy="26" r="2.5" />
            <circle cx="120" cy="96" r="3" />
          </g>
          <circle cx="196" cy="24" r="8" fill="var(--c-automated)" />
        </svg>
        <p className="tabular mt-5 text-[13px] font-semibold text-ink-3">404</p>
        <h1 className="mt-1 font-display text-[40px] leading-tight rtl:text-[32px] sm:text-[56px] sm:rtl:text-[44px]">{t.title}</h1>
        <p className="mt-3 max-w-md text-[16px] leading-relaxed text-ink-2">{t.text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <a href={`/?lang=${lang}`} className={buttonLink.primary}>
            {t.start}
          </a>
          <a href={`/guide.html#${lang}`} className={buttonLink.secondary}>
            {STRINGS[lang].landing.guide}
          </a>
        </div>
      </div>
    </Shell>
  )
}
