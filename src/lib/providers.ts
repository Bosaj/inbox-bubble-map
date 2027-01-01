import { parseEml } from './mbox'
import type { MessageMeta } from './headers'
import { BULK_CAP, chunk, MailError, type MailAction, type MailBody, type Mailbox } from './mailbox'

export type ProviderId = 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'gmx' | 'zoho' | 'fastmail' | 'aol' | 'other'

export interface Provider {
  id: ProviderId
  name: string
  hint: string
  host?: string // IMAP host for app-password providers
  mailboxes?: { value: string; label: string }[]
  appPasswordUrl?: string
  appPasswordSteps?: string
  /** Not proven with a real account yet: listed as "coming soon", without a button. */
  soon?: true
}

export const PROVIDERS: Provider[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    hint: 'Google sign-in, or an app password',
    host: 'imap.gmail.com',
    mailboxes: [
      { value: 'INBOX', label: 'Inbox' },
      { value: '[Gmail]/All Mail', label: 'All Mail (includes archived)' },
    ],
    appPasswordUrl: 'https://myaccount.google.com/apppasswords',
    appPasswordSteps: 'Turn on 2-Step Verification, then create an app password named “Bubble Map”.',
  },
  { id: 'outlook', name: 'Outlook / Hotmail', hint: 'Microsoft sign-in (Outlook.com, Hotmail, Live, Microsoft 365)' },
  {
    id: 'yahoo',
    soon: true,
    name: 'Yahoo Mail',
    hint: 'App password',
    host: 'imap.mail.yahoo.com',
    appPasswordUrl: 'https://login.yahoo.com/account/security',
    appPasswordSteps: 'Account security → Generate app password.',
  },
  {
    id: 'icloud',
    soon: true,
    name: 'iCloud Mail',
    hint: 'App-specific password',
    host: 'imap.mail.me.com',
    appPasswordUrl: 'https://account.apple.com/account/manage',
    appPasswordSteps: 'Sign-In and Security → App-Specific Passwords → +.',
  },
  {
    id: 'gmx',
    soon: true,
    name: 'GMX',
    hint: 'Enable IMAP, then your password',
    host: 'imap.gmx.com',
    appPasswordSteps: 'In GMX settings, enable “POP3 & IMAP access” first. For gmx.de / gmx.net use imap.gmx.net in “Other”.',
  },
  {
    id: 'zoho',
    soon: true,
    name: 'Zoho Mail',
    hint: 'App password',
    host: 'imap.zoho.com',
    appPasswordUrl: 'https://accounts.zoho.com/home#security/app_password',
    appPasswordSteps: 'Security → App passwords → Generate. EU accounts: imap.zoho.eu in “Other”.',
  },
  {
    id: 'fastmail',
    soon: true,
    name: 'Fastmail',
    hint: 'App password',
    host: 'imap.fastmail.com',
    appPasswordUrl: 'https://app.fastmail.com/settings/security/apps',
    appPasswordSteps: 'Settings → Privacy & Security → App passwords → New (mail, IMAP).',
  },
  {
    id: 'aol',
    soon: true,
    name: 'AOL Mail',
    hint: 'App password',
    host: 'imap.aol.com',
    appPasswordUrl: 'https://login.aol.com/account/security',
    appPasswordSteps: 'Account security → Generate app password.',
  },
  { id: 'other', name: 'Other (IMAP)', hint: 'Any provider with IMAP over SSL (port 993)' },
]

export interface ImapOptions {
  host: string
  email: string
  password: string
  limit: number
  mailbox?: string
  signal?: AbortSignal
}

interface RelayMessage {
  h: string
  seen: boolean
  date?: number
  uid?: number
}

async function relay<T>(payload: Record<string, unknown>, fetchImpl: typeof fetch, signal?: AbortSignal): Promise<T> {
  const res = await fetchImpl('/api/imap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string }
  // the firewall answers 429 in plain text, before the relay runs
  if (!res.ok) throw new MailError(data.error ?? (res.status === 429 ? 'rate' : 'generic'), data.message ?? `The mail relay failed (${res.status}).`)
  return data
}

/** Ask this site's relay function to read message headers over IMAP. */
export async function fetchViaImap(opts: ImapOptions, fetchImpl: typeof fetch = fetch): Promise<MessageMeta[]> {
  const data = await relay<{ messages?: RelayMessage[] }>({ host: opts.host, email: opts.email, password: opts.password, limit: opts.limit, mailbox: opts.mailbox }, fetchImpl, opts.signal)
  // "All Mail" folders also hold what you sent; you are not one of your senders
  const self = opts.email.toLowerCase()
  return relayToMeta(data.messages ?? []).filter((m) => m.fromEmail !== self)
}

/**
 * IMAP mailbox through the relay. The credentials stay in this closure (tab
 * memory) and are sent with each request, because the relay keeps nothing.
 */
export function imapMailbox(opts: Omit<ImapOptions, 'limit' | 'signal'>, fetchImpl: typeof fetch = fetch): Mailbox {
  const auth = { host: opts.host, email: opts.email, password: opts.password, mailbox: opts.mailbox }
  return {
    kind: 'imap',
    async list(emails, limit = 20) {
      return relay<{ items: { id: string; subject: string; from: string; date: number; unread: boolean }[]; total: number }>({ ...auth, action: 'list', emails, limit }, fetchImpl)
    },
    async ids(emails, cap = BULK_CAP) {
      const data = await relay<{ ids: string[] }>({ ...auth, action: 'ids', emails, limit: cap }, fetchImpl)
      return data.ids
    },
    async body(id) {
      return relay<MailBody>({ ...auth, action: 'body', uid: Number(id) }, fetchImpl)
    },
    async act(ids, action: MailAction, onProgress) {
      let done = 0
      for (const part of chunk(ids, 1000)) {
        const data = await relay<{ done: number }>({ ...auth, action: 'act', op: action, uids: part.map(Number) }, fetchImpl)
        done += data.done
        onProgress?.(done)
      }
      return done
    },
  }
}

export function relayToMeta(messages: RelayMessage[]): MessageMeta[] {
  const out: MessageMeta[] = []
  for (const m of messages) {
    const meta = parseEml(m.h.replace(/\r\n/g, '\n').trimEnd() + '\n\n')
    if (!meta) continue
    if (!meta.date && m.date) meta.date = m.date
    meta.labels = m.seen ? ['opened'] : ['unread']
    if (m.uid) meta.id = String(m.uid)
    out.push(meta)
  }
  return out
}
