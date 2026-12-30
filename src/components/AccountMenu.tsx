import { useState } from 'react'
import { ChevronDown, ChevronRight, History, LogIn, LogOut, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { useI18n, type Strings } from '../i18n'
import { PROVIDERS, type ProviderId } from '../lib/providers'
import type { AccountRef } from '../lib/store'
import { Popover } from './MapControls'
import { ProviderLogo } from './ProviderLogo'
import { ago } from './ui'

const item = 'press flex w-full min-h-10 max-lg:min-h-12 items-center gap-2.5 rounded-xl px-2.5 text-start text-[13.5px] hover:bg-surface-2 disabled:opacity-50'

const serviceName = (id: ProviderId, t: Strings) => t.providerName[id] ?? PROVIDERS.find((p) => p.id === id)!.name

/** One row per account; a click opens its map. */
export function AccountList({ accounts, onPick }: { accounts: AccountRef[]; onPick: (a: AccountRef) => void }) {
  const { t } = useI18n()
  return (
    <ul className="grid gap-0.5">
      {accounts.map((a) => (
        <li key={a.id}>
          <button type="button" className={item} onClick={() => onPick(a)} aria-label={`${t.account.open(a.email)} (${serviceName(a.kind, t)})`}>
            <ProviderLogo id={a.kind} size={28} />
            <span className="min-w-0 flex-1 text-start">
              <span className="block truncate font-medium">
                <bdi dir="ltr">{a.email}</bdi>
              </span>
              <span className="block text-[11.5px] text-ink-3">{serviceName(a.kind, t)}</span>
            </span>
            <ChevronRight size={15} className="shrink-0 text-ink-3 rtl:rotate-180" />
          </button>
        </li>
      ))}
    </ul>
  )
}

interface Props {
  account: AccountRef & { name?: string; mode: 'server' | 'popup'; syncedAt: number; expired?: boolean }
  others: AccountRef[]
  busy: boolean
  complete: boolean
  onSync: () => void
  onOlder: () => void
  onSignIn: () => void
  onSwitch: (a: AccountRef) => void
  /** A service that stays signed in, or 'other' for the start page. */
  onAdd: (id: ProviderId) => void
  onLogout: () => void
}

/** The open account (who, last sync, log out), the other ones to switch to, and adding one more. */
export function AccountMenu({ account, others, busy, complete, onSync, onOlder, onSignIn, onSwitch, onAdd, onLogout }: Props) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const { email, name } = account
  const initial = (name || email).trim().charAt(0).toUpperCase()
  const close = () => {
    setOpen(false)
    setAdding(false)
  }
  const then = (run: () => void) => () => {
    close()
    run()
  }
  return (
    <div className="relative">
      <button type="button" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} aria-haspopup="dialog" aria-label={t.account.menu(email)} className="press inline-flex min-h-10 max-lg:min-h-11 items-center gap-2 max-sm:gap-1 rounded-xl border border-line-strong px-1.5 pe-2 hover:border-ink-3">
        <span className="relative grid size-7 place-items-center rounded-lg bg-accent text-[13px] font-bold text-accent-ink">
          {initial}
          {account.expired && <span role="img" aria-label={t.errors.expired} className="absolute -end-1 -top-1 size-3 rounded-full border-2 border-surface-solid bg-[var(--danger)]" />}
        </span>
        <span className="hidden max-w-[160px] truncate text-[13px] font-medium md:inline" dir="ltr">
          {email}
        </span>
        <ChevronDown size={14} className="text-ink-3" />
      </button>
      {open && (
        <Popover onClose={close} width="w-80 max-h-[calc(100dvh-84px)] overflow-y-auto">
          <div className="flex items-center gap-2.5">
            <ProviderLogo id={account.kind} />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">
                <bdi>{name || email}</bdi>
              </p>
              {name && (
                <p className="truncate text-[12.5px] text-ink-3">
                  <bdi dir="ltr">{email}</bdi>
                </p>
              )}
              <p className="text-[12px] text-ink-3">
                <bdi>{serviceName(account.kind, t)}</bdi> · {t.account.synced(ago(account.syncedAt))}
              </p>
            </div>
          </div>
          {account.expired ? (
            <div className="mt-2.5 rounded-xl bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] px-2.5 py-2 text-[12.5px]">
              <p>{t.errors.expired}</p>
              <button type="button" className="press mt-1.5 inline-flex min-h-10 max-lg:min-h-11 items-center gap-1.5 rounded-lg bg-accent px-3 font-semibold text-accent-ink" onClick={then(onSignIn)}>
                <LogIn size={14} /> {t.signInAgain}
              </button>
            </div>
          ) : (
            <p className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-surface-2 px-2.5 py-2 text-[12px] text-ink-2">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-people" /> {account.mode === 'server' ? t.account.staySignedIn : t.account.tabOnly}
            </p>
          )}
          <div className="mt-2 grid gap-0.5">
            <button type="button" className={item} disabled={busy} onClick={then(onSync)}>
              <RefreshCw size={15} className={`text-accent ${busy ? 'animate-spin' : ''}`} /> {busy ? t.account.syncing : t.account.syncNow}
            </button>
            {!complete && (
              <button type="button" className={item} disabled={busy} onClick={then(onOlder)}>
                <History size={15} className="text-accent" /> {t.account.loadAll}
              </button>
            )}
            <button type="button" className={item} onClick={then(onLogout)}>
              <LogOut size={15} className="shrink-0 text-[var(--danger)]" />
              <span className="py-1.5">
                <span className="block">{t.account.logout}</span>
                <span className="block text-[11.5px] text-ink-3">
                  {t.account.logoutHint}
                  {others.length > 0 && `. ${t.account.othersStay}`}
                </span>
              </span>
            </button>
          </div>
          <div className="mt-2 border-t border-line pt-2">
            {others.length > 0 && (
              <section aria-label={t.account.switch}>
                <p className="px-2.5 pb-1 pt-1 text-[12px] font-semibold text-ink-3">{t.account.switch}</p>
                <AccountList accounts={others} onPick={(a) => then(() => onSwitch(a))()} />
              </section>
            )}
            <button type="button" className={item} aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-dashed border-line-strong text-accent">
                <Plus size={15} />
              </span>
              <span className="flex-1 font-medium">{t.account.add}</span>
              <ChevronDown size={15} className={`text-ink-3 transition-transform ${adding ? 'rotate-180' : ''}`} />
            </button>
            {adding && (
              <div className="grid gap-0.5 ps-3">
                {(['gmail', 'outlook', 'other'] as const).map((id) => (
                  <button key={id} type="button" className={item} onClick={then(() => onAdd(id))}>
                    <ProviderLogo id={id} size={28} />
                    <span className={id === 'other' ? 'py-1.5' : 'font-medium'}>
                      <span className="block">{id === 'other' ? t.account.addOther : serviceName(id, t)}</span>
                      {id === 'other' && <span className="block text-[11.5px] text-ink-3">{t.account.addOtherHint}</span>}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Popover>
      )}
    </div>
  )
}
