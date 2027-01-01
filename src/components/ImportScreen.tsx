import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, FileUp, Lock, LogIn, Sparkles, Trash2 } from 'lucide-react'
import { PROVIDERS, type Provider, type ProviderId } from '../lib/providers'
import { Button, num } from './ui'
import { InstallButton, LangSwitch } from './LangSwitch'
import { useI18n } from '../i18n'
import { GoogleButton } from './GoogleButton'
import { MicrosoftButton } from './MicrosoftButton'
import { ProviderLogo } from './ProviderLogo'
import { AccountList } from './AccountMenu'
import { Landing, SiteLinks } from './Landing'
import type { AccountRef } from '../lib/store'

export interface Progress {
  label: string
  done: number
  total: number
  messages: number
}

export interface Resume {
  email: string
  count: number
  onContinue: () => void
  onForget: () => void
}

interface Props {
  themeButton?: ReactNode
  resume?: Resume | null
  /** Accounts kept on this device, to go back to. */
  accounts: AccountRef[]
  onAccount: (a: AccountRef) => void
  onFiles: (files: File[]) => void
  onDemo: () => void
  onProvider: (p: Provider, appPassword?: boolean) => void
  progress: Progress | null
  error: string | null
}

function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="size-full" aria-hidden>
      <g stroke="var(--surface)" strokeWidth="2">
        <circle cx="25" cy="27" r="13" fill="var(--c-bulk)" />
        <circle cx="44" cy="22" r="8" fill="var(--c-automated)" />
        <circle cx="42" cy="42" r="10" fill="var(--c-people)" />
        <circle cx="22" cy="46" r="6" fill="var(--accent)" />
      </g>
      <circle cx="33" cy="33" r="4.5" fill="var(--ink)" />
    </svg>
  )
}

/** Shown between a sign-in (or a return visit) and the map, so the start page never flashes in between. */
export function OpeningScreen({ label, progress, onCancel }: { label: string; progress: Progress | null; onCancel?: () => void }) {
  const { t } = useI18n()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 10_000)
    return () => clearTimeout(id)
  }, [])
  const share = progress?.messages ? Math.min(100, (progress.done / Math.max(1, progress.total)) * 100) : null
  return (
    <main className="aurora grid min-h-dvh place-content-center justify-items-center gap-5 px-6 text-center">
      <span className="size-20 animate-pulse">
        <Logo />
      </span>
      <div role="status" aria-live="polite">
        <h1 className="font-display text-[30px] leading-tight rtl:text-[26px]">{label}</h1>
        <p className="mt-1.5 text-[14px] text-ink-2">{progress?.label ?? t.opening.wait}</p>
      </div>
      <div className="h-1.5 w-56 overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full bg-accent ${share === null ? 'w-1/3 animate-pulse' : 'transition-[width] duration-200'}`} style={share === null ? undefined : { width: `${Math.max(4, share)}%` }} />
      </div>
      {slow && onCancel && (
        <Button variant="ghost" onClick={onCancel} className="enter border border-line">
          {t.opening.back}
        </Button>
      )}
    </main>
  )
}

const byId = (id: ProviderId) => PROVIDERS.find((p) => p.id === id)!

function WayGroup({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <section className={open ? '' : 'mt-3'}>
      <h2 className="mb-1.5 flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
        <span className={`size-2 rounded-full ${open ? 'bg-people' : 'border border-ink-3'}`} /> {title}
      </h2>
      <div className="grid gap-2">{children}</div>
    </section>
  )
}

function Way({ id, title, hint, onClick }: { id: ProviderId; title: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-line bg-surface-2 px-2.5 py-2 text-start hover:border-ink-3">
      <ProviderLogo id={id} />
      <span className="min-w-0">
        <span className="block text-[13.5px] font-semibold leading-tight">{title}</span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-2">{hint}</span>
      </span>
    </button>
  )
}

export function ImportScreen({ themeButton, resume, accounts, onAccount, onFiles, onDemo, onProvider, progress, error }: Props) {
  const { t, lang } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  return (
    <div
      className={`aurora relative min-h-dvh ${drag ? 'drop-active' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        const files = [...e.dataTransfer.files]
        if (files.length) onFiles(files)
      }}
    >
      <div className="absolute end-4 top-4 z-10 flex items-center gap-2 sm:end-6 sm:top-5">
        <a href={`/guide.html#${lang}`} className="press hidden min-h-10 items-center rounded-xl px-3 text-[13px] font-semibold text-ink-2 hover:text-ink sm:inline-flex">
          {t.landing.guide}
        </a>
        <InstallButton />
        {themeButton}
        <LangSwitch />
      </div>
      <main className="mx-auto grid min-h-[calc(100dvh-4.5rem)] max-w-5xl content-center gap-y-7 px-5 pb-10 pt-20 sm:pt-24 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-16 lg:pb-12">
        <section className="enter lg:self-end">
          <div className="mb-6 flex items-center gap-3">
            <span className="size-12">
              <Logo />
            </span>
            <span className="font-display text-[22px]">
              {t.brand.before}
              <em className="text-accent">{t.brand.em}</em>
              {t.brand.after}
            </span>
          </div>
          <h1 className="font-display text-[44px] leading-[0.98] rtl:text-[36px] rtl:leading-[1.25] sm:text-[72px] sm:rtl:text-[60px]">
            {t.hero.before}
            <em className="text-accent">{t.hero.em}</em>
            {t.hero.after}
          </h1>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">{t.intro}</p>
          <Button variant="primary" onClick={onDemo} className="mt-5">
            <Sparkles size={16} /> {t.demo}
          </Button>
          <ul className="mt-6 hidden space-y-2 text-[14px] text-ink-2 lg:block">
            <li className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-bulk" /> {t.bullets[0]}
            </li>
            <li className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-automated" /> {t.bullets[1]}
            </li>
            <li className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-people" /> {t.bullets[2]}
            </li>
          </ul>
        </section>

        {/* after the sign-in card on small screens, so the buttons come first */}
        <section className="enter max-lg:order-1 lg:col-start-1 lg:self-start">
          <p className="flex max-w-md items-start gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-[13.5px] text-ink-2 shadow-card">
            <Lock size={16} className="mt-0.5 shrink-0 text-accent" />
            <span>
              <strong className="font-semibold text-ink">{t.privacyTitle}</strong> {t.privacy}{' '}
              <a href={`/privacy.html#${lang}`} target="_blank" rel="noopener" className="font-medium text-accent underline underline-offset-2">
                {t.privacyLink}
              </a>
            </span>
          </p>
        </section>

        <section className="enter w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" style={{ animationDelay: '80ms' }}>
          <div className="glass rounded-[28px] border border-line p-5 sm:p-6">
            {progress ? (
              <div aria-live="polite" className="py-6">
                <p className="text-[15px] font-semibold">{progress.label}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${progress.total ? Math.min(100, (progress.done / progress.total) * 100) : 5}%` }} />
                </div>
                <p className="tabular mt-3 text-[13px] text-ink-3">{t.messagesRead(num(progress.messages))}</p>
              </div>
            ) : (
              <>
                {resume && (
                  <div className="enter mb-4 rounded-[20px] border border-accent/40 bg-accent-soft p-4">
                    <p className="text-[14px] font-semibold">{t.account.welcomeBack}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-2">{t.account.resumeHint(num(resume.count))}</p>
                    <Button variant="primary" className="mt-3 w-full" onClick={resume.onContinue}>
                      <LogIn size={16} /> <span className="truncate">{t.account.continueAs(resume.email)}</span>
                    </Button>
                    <button type="button" onClick={resume.onForget} className="mt-2 inline-flex min-h-10 max-lg:min-h-11 items-center gap-1.5 text-[12.5px] font-medium text-ink-3 hover:text-ink">
                      <Trash2 size={13} /> {t.account.forget}
                    </button>
                  </div>
                )}
                {accounts.length > 0 && (
                  <div className="mb-4 rounded-[20px] border border-line p-2">
                    <p className="px-2.5 pb-1 pt-1.5 text-[14px] font-semibold">{t.account.yours}</p>
                    <AccountList accounts={accounts} onPick={onAccount} />
                  </div>
                )}
                <p className="text-[14px] font-semibold">{t.connectInbox}</p>
                <p className="mb-3 mt-1 text-[12.5px] leading-relaxed text-ink-2">{t.ways.note}</p>

                <WayGroup title={t.ways.open} open>
                  <div>
                    <MicrosoftButton label={t.signInWith('Microsoft')} onClick={() => onProvider(byId('outlook'))} />
                    <p className="mb-1 mt-1 px-1 text-[12.5px] leading-snug text-ink-2">{t.ways.outlook}</p>
                  </div>
                  <Way id="gmail" title={t.ways.gmailApp} hint={t.ways.gmailAppHint} onClick={() => onProvider(byId('gmail'), true)} />
                  <Way id="other" title={t.providerName.other!} hint={t.ways.other} onClick={() => onProvider(byId('other'))} />
                </WayGroup>

                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="press mt-2 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line-strong bg-surface-2 px-2.5 py-3 text-start hover:border-accent"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-ink shadow-card">
                    <FileUp size={20} />
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">{t.dropTitle}</span>
                    <span className="block text-[12.5px] text-ink-3">{t.dropFormats}</span>
                  </span>
                </button>
                <input
                  ref={input}
                  type="file"
                  accept=".mbox,.eml,.txt,application/mbox,message/rfc822"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = [...(e.target.files ?? [])]
                    if (files.length) onFiles(files)
                    e.target.value = ''
                  }}
                />

                <details className="group mt-1 rounded-xl px-1 text-[13px] text-ink-2">
                  <summary className="flex min-h-10 max-lg:min-h-11 cursor-pointer list-none items-center gap-1.5 font-medium text-ink-2 hover:text-ink">
                    <ChevronDown size={15} className="transition-transform group-open:rotate-180" /> {t.howMbox}
                  </summary>
                  <ol className="mt-1 list-decimal space-y-1 ps-6 pb-2">
                    {t.mboxSteps.map((step, i) => (
                      <li key={i}>
                        {step(
                          <a href="https://takeout.google.com/" target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
                            Google Takeout
                          </a>,
                        )}
                      </li>
                    ))}
                  </ol>
                </details>

                <WayGroup title={t.ways.testers}>
                  <div>
                    <GoogleButton label={t.signInWith('Google')} onClick={() => onProvider(byId('gmail'))} />
                    <p className="mt-1 px-1 text-[12.5px] leading-snug text-ink-2">{t.ways.googleHint}</p>
                  </div>
                </WayGroup>

                <WayGroup title={t.ways.soon}>
                  <ul className="flex flex-wrap gap-x-4 gap-y-2.5 px-1 text-[12.5px] text-ink-2">
                    {PROVIDERS.filter((p) => p.soon).map((p) => (
                      <li key={p.id} className="flex items-center gap-2">
                        <span className="opacity-70">
                          <ProviderLogo id={p.id} size={24} />
                        </span>
                        {p.name}
                      </li>
                    ))}
                  </ul>
                </WayGroup>
              </>
            )}
            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-[color-mix(in_srgb,var(--c-bulk)_14%,transparent)] px-3 py-2 text-[13px] text-ink">
                {error}
              </p>
            )}
          </div>
        </section>
      </main>
      <Landing onDemo={onDemo} />
      <footer className="mx-auto max-w-5xl border-t border-line px-5 pb-6 pt-3 text-center text-[12px] leading-relaxed text-ink-2">
        <SiteLinks />
        <p className="mt-2">{t.trademarks}</p>
      </footer>
    </div>
  )
}
