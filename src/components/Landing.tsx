import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Check, Play } from 'lucide-react'
import { useI18n } from '../i18n'
import { demoMessages } from '../lib/demo'
import { aggregate } from '../lib/aggregate'
import { BubbleMap } from './BubbleMap'
import { Button } from './ui'

const NONE = new Set<string>()
const noop = () => {}

/** The real map with the demo's mail. It only runs while it is on screen, and never catches the page's scroll. */
function LiveMap({ onOpen }: { onOpen: () => void }) {
  const { t, lang } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  const senders = useMemo(() => (seen ? aggregate(demoMessages(undefined, lang), 'domain') : []), [seen, lang])
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { rootMargin: '120px' })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={box} className="relative h-[340px] overflow-hidden rounded-[28px] border border-line bg-surface shadow-card sm:h-[460px]">
      {seen && (
        <div inert className="absolute inset-0">
          <BubbleMap senders={senders} selected={null} onSelect={noop} matches={null} popping={NONE} colorBy="type" layout="orbit" logos multi={NONE} onMulti={noop} tool="pan" unpinToken={0} preview />
        </div>
      )}
      <Button variant="primary" onClick={onOpen} className="absolute bottom-4 start-1/2 -translate-x-1/2 whitespace-nowrap shadow-pop rtl:translate-x-1/2">
        <Play size={16} /> {t.landing.demoOpen}
      </Button>
    </div>
  )
}

/** Below the sign-in card: what the app does, the live demo and privacy in plain words. */
export function Landing({ onDemo }: { onDemo: () => void }) {
  const { t } = useI18n()
  const l = t.landing
  return (
    <div className="mx-auto max-w-5xl space-y-16 px-5 py-14 sm:space-y-20 sm:py-20">
      <section aria-labelledby="how">
        <h2 id="how" className="font-display text-[30px] leading-tight rtl:text-[26px] sm:text-[38px] sm:rtl:text-[32px]">
          {l.howTitle}
        </h2>
        <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {l.how.map(([title, text], i) => (
            <li key={i} className="border-t border-line-strong pt-4">
              <h3 className="text-[16px] font-semibold">
                <span className="tabular text-accent">{i + 1}.</span> {title}
              </h3>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="live">
        <h2 id="live" className="font-display text-[30px] leading-tight rtl:text-[26px] sm:text-[38px] sm:rtl:text-[32px]">
          {l.demoTitle}
        </h2>
        <p className="mb-6 mt-2 text-[15px] text-ink-2">{l.demoText}</p>
        <LiveMap onOpen={onDemo} />
      </section>

      <section aria-labelledby="plain">
        <h2 id="plain" className="font-display text-[30px] leading-tight rtl:text-[26px] sm:text-[38px] sm:rtl:text-[32px]">
          {l.privacyTitle}
        </h2>
        <ul className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {l.privacy.map((text, i) => (
            <li key={i} className="flex items-start gap-3 text-[14.5px] leading-relaxed text-ink-2">
              <Check size={18} className="mt-0.5 shrink-0 text-people" /> {text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/** Pages outside the app, in the chosen language. */
export function SiteLinks({ className = '' }: { className?: string }) {
  const { t, lang } = useI18n()
  const item = 'inline-flex min-h-11 items-center gap-1 font-medium text-ink hover:text-accent'
  return (
    <nav aria-label={t.landing.links} className={`flex flex-wrap items-center justify-center gap-x-6 text-[13.5px] ${className}`}>
      <a className={item} href={`/guide.html#${lang}`}>
        {t.landing.guide}
      </a>
      <a className={item} href={`/privacy.html#${lang}`}>
        {t.privacyLink}
      </a>
      <a className={item} href={`/terms.html#${lang}`}>
        {t.landing.terms}
      </a>
      <a className={item} href={`/privacy.html#${lang}-contact`}>
        {t.landing.contact}
      </a>
      <a className={item} href="https://bosaj.vercel.app/" target="_blank" rel="noopener">
        {t.landing.projects} <ArrowUpRight size={14} />
      </a>
    </nav>
  )
}
