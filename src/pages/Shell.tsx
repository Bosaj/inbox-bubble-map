import type { ReactNode } from 'react'
import { Moon, Sun, SunMoon } from 'lucide-react'
import { I18nContext, LANGS, STRINGS, type Lang } from '../i18n'
import { BrandName, Logo } from '../components/Logo'
import { SiteLinks } from '../components/Landing'

export const buttonLink = {
  primary: 'press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[14px] font-medium text-accent-ink shadow-card hover:bg-accent-hover',
  secondary: 'press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink shadow-card hover:border-ink-3',
}
export const card = 'rounded-[28px] border border-line bg-surface shadow-card'

/**
 * One language of a page outside the app: the start page's header and footer around the page's own text.
 * It is drawn at build time; page.ts adds the theme switch and remembers the language.
 */
export function Shell({ lang, page, title, children }: { lang: Lang; page: string; title: string; children: ReactNode }) {
  const t = STRINGS[lang]
  const icon = 'press min-h-10 max-lg:min-h-11'
  return (
    <I18nContext.Provider value={{ lang, t, setLang: () => {} }}>
      <div id={lang} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-title={`${title} | Inbox Bubble Map`} className="site aurora min-h-dvh flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-lg">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:px-5">
            <a href={`/?lang=${lang}`} className="press me-auto flex min-h-11 min-w-0 items-center gap-2 rounded-xl pe-2">
              <span className="size-9 shrink-0">
                <Logo />
              </span>
              <BrandName className="truncate text-[18px] max-[359px]:sr-only max-sm:rtl:text-[14.5px] sm:text-[21px]" />
            </a>
            {page !== 'guide' && (
              <a href={`/guide.html#${lang}`} className={`${icon} hidden items-center rounded-xl px-3 text-[13px] font-semibold text-ink-2 hover:text-ink md:inline-flex`}>
                {t.landing.guide}
              </a>
            )}
            <button type="button" data-theme-switch aria-label={t.theme} title={t.theme} className="press grid size-10 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink max-lg:size-11">
              <SunMoon size={17} className="theme-system" />
              <Sun size={17} className="theme-light" />
              <Moon size={17} className="theme-dark" />
            </button>
            <nav aria-label={t.lang} className="glass flex shrink-0 rounded-xl border border-line p-0.5">
              {LANGS.map((l) => (
                <a
                  key={l.id}
                  href={`#${l.id}`}
                  lang={l.id}
                  data-lang-link={l.id}
                  aria-label={l.label}
                  title={l.label}
                  aria-current={lang === l.id ? 'true' : undefined}
                  className={`${icon} grid min-w-10 place-items-center rounded-lg px-2 text-[12.5px] font-semibold max-lg:min-w-11 max-sm:px-1 ${lang === l.id ? 'bg-ink text-surface-solid' : 'text-ink-2 hover:text-ink'}`}
                >
                  {l.short}
                </a>
              ))}
            </nav>
            <a href={`/?lang=${lang}`} className={`${buttonLink.primary} whitespace-nowrap max-sm:hidden`}>
              {PAGE_TEXT[lang].open}
            </a>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-5 sm:pt-12">{children}</main>
        <footer className="mx-auto w-full max-w-5xl border-t border-line px-5 pb-6 pt-3 text-center text-[12px] leading-relaxed text-ink-2">
          <SiteLinks />
          <p className="mt-2">{t.trademarks}</p>
        </footer>
      </div>
    </I18nContext.Provider>
  )
}

export const PAGE_TEXT: Record<Lang, { open: string; demo: string; onPage: string; lost: { title: string; text: string; start: string } }> = {
  en: {
    open: 'Open the app',
    demo: 'Try the demo inbox',
    onPage: 'On this page',
    lost: { title: 'This page doesn’t exist', text: 'The link may be old or mistyped. Your mail and your map are not affected.', start: 'Go to the start page' },
  },
  fr: {
    open: 'Ouvrir l’application',
    demo: 'Essayer la démonstration',
    onPage: 'Sur cette page',
    lost: { title: 'Cette page n’existe pas', text: 'Le lien est peut-être ancien ou mal écrit. Votre courrier et votre carte ne sont pas touchés.', start: 'Aller à l’accueil' },
  },
  ar: {
    open: 'افتح التطبيق',
    demo: 'جرّب الصندوق التجريبي',
    onPage: 'في هذه الصفحة',
    lost: { title: 'هذه الصفحة غير موجودة', text: 'قد يكون الرابط قديمًا أو غير صحيح. بريدك وخريطتك لم يتأثرا.', start: 'اذهب إلى الصفحة الرئيسية' },
  },
}
