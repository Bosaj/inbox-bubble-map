/**
 * A live mailbox the user connected (Gmail, Outlook, IMAP) or the demo inbox.
 * It reads one sender's messages on demand and applies actions the user
 * confirmed. Tokens and IMAP credentials live only inside these closures,
 * in this tab's memory.
 */
import type { Lang } from '../i18n'
import { domainOf, isPersonalMail, type MessageMeta } from './headers'
import { topicOf, type Topic } from './topics'

export type MailAction = 'read' | 'unread' | 'archive' | 'trash' | 'spam'
export type MailKind = 'gmail' | 'outlook' | 'imap' | 'demo'

export interface MailItem {
  id: string
  subject: string
  from: string
  date: number
  unread: boolean
  snippet?: string
}

export interface MailBody {
  subject?: string
  from?: string
  to?: string
  date?: number
  html?: string
  text?: string
}

export interface MailPage {
  items: MailItem[]
  total: number
}

export interface Mailbox {
  kind: MailKind
  /** Newest messages from any of these addresses. */
  list(emails: string[], limit?: number): Promise<MailPage>
  /** Every message id from these addresses (capped), for bulk actions. */
  ids(emails: string[], cap?: number): Promise<string[]>
  body(id: string): Promise<MailBody>
  act(ids: string[], action: MailAction, onProgress?: (done: number) => void): Promise<number>
  /** Send an unsubscribe email (Gmail only). */
  sendMail?(to: string, subject: string, body: string): Promise<void>
  /** Link to the sender in the provider's web app. */
  webUrl?(emails: string[]): string
  /** Get a fresh token after it expired (must run inside a click handler). */
  reauth?(): Promise<void>
}

/** Thrown when the provider rejects the token; the UI offers "Sign in again". */
export class AuthExpired extends Error {
  code = 'expired'
  constructor() {
    super('Sign-in expired')
  }
}

/** An error the UI can translate (relay error codes such as "auth", "folder"). */
export class MailError extends Error {
  constructor(
    public code: string,
    message = code,
  ) {
    super(message)
  }
}

export const BULK_CAP = 5000

export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

/** Run `fn` over `items`, `concurrency` at a time. */
export async function pool<T>(items: T[], concurrency: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const worker = async () => {
    while (next < items.length) await fn(items[next++]!)
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker))
}

/** Parse `mailto:` into address, subject and body (RFC 6068). */
export function parseMailto(href: string): { to: string; subject: string; body: string } | null {
  if (!/^mailto:/i.test(href)) return null
  const [addr, query = ''] = href.slice(7).split('?')
  let to: string
  try {
    to = decodeURIComponent(addr ?? '').split(',')[0]!.trim()
  } catch {
    return null // malformed %-escapes; the header is written by the sender
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return null
  const params = new URLSearchParams(query)
  return { to, subject: params.get('subject') || 'unsubscribe', body: params.get('body') || 'unsubscribe' }
}

/**
 * Wrap untrusted email HTML for a sandboxed iframe: no scripts (sandbox),
 * no remote images, fonts, frames or forms (own CSP), links open in a new tab.
 */
export function readerDocument(body: MailBody, dark: boolean): string {
  const csp = "default-src 'none'; img-src data: cid:; style-src 'unsafe-inline'; font-src data:; form-action 'none'"
  const base = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><meta name="referrer" content="no-referrer">`
  const theme = dark ? 'color-scheme: light; background:#fff;' : ''
  if (body.html) {
    const html = body.html.replace(/<meta[^>]+http-equiv[^>]*>/gi, '').replace(/<base[^>]*>/gi, '')
    return `<!doctype html><html><head>${base}<style>html{${theme}}body{margin:12px;font:14px/1.5 system-ui,sans-serif;word-wrap:break-word}img{max-width:100%;height:auto}</style></head><body>${html}</body></html>`
  }
  const text = (body.text ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  const linked = text.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u.replace(/"/g, '&quot;')}" rel="noreferrer noopener">${u}</a>`)
  return `<!doctype html><html><head>${base}<style>html{${theme}}body{margin:12px;font:14px/1.55 system-ui,sans-serif;white-space:pre-wrap;word-wrap:break-word;color:#1d1d1b}a{color:#b45309}</style></head><body>${linked}</body></html>`
}

/** Remove what an action took away from the loaded headers, so the map updates. */
export function applyToMessages(messages: MessageMeta[], emails: string[], action: MailAction, ids?: Set<string>): MessageMeta[] {
  const from = new Set(emails.map((e) => e.toLowerCase()))
  const hit = (m: MessageMeta) => (ids ? m.id !== undefined && ids.has(m.id) : from.has(m.fromEmail.toLowerCase()))
  if (action === 'archive' || action === 'trash' || action === 'spam') return messages.filter((m) => !hit(m))
  return messages.map((m) => {
    if (!hit(m)) return m
    const rest = m.labels.filter((l) => l !== 'unread' && l !== 'opened')
    return { ...m, labels: [...rest, action === 'read' ? 'opened' : 'unread'] }
  })
}

/** Apply an action to every id. Fails with "partial" when the provider confirmed fewer, so the map never hides mail that is still there. */
export async function actOnAll(mb: Mailbox, ids: string[], action: MailAction, onProgress?: (done: number) => void): Promise<number> {
  const done = await mb.act(ids, action, onProgress)
  if (done < ids.length) throw new MailError('partial', `Only ${done} of ${ids.length} messages changed.`)
  return done
}

/** Count a sender's messages, then apply one action to all of them. */
export async function cleanSender(mb: Mailbox, emails: string[], action: MailAction, onProgress?: (done: number, total: number) => void): Promise<number> {
  const ids = await mb.ids(emails)
  if (!ids.length) return 0
  onProgress?.(0, ids.length)
  return actOnAll(mb, ids, action, (d) => onProgress?.(d, ids.length))
}

/* ---------- demo mailbox: generated mail, actions simulated in memory ---------- */

/** An opening line that fits the message: by topic, else a friend or a newsletter. */
const demoLine = (m: MessageMeta, lang: Lang): string => {
  const person = !m.bulk && isPersonalMail(domainOf(m.fromEmail))
  return DEMO_TEXT[lang].body[person ? 'people' : (topicOf(m, false) ?? (m.bulk ? 'news' : 'work'))]
}

const DEMO_TEXT: Record<Lang, { body: Record<Topic | 'people' | 'news', string>; note: (from: string) => string; blocked: string; view: string }> = {
  en: {
    body: {
      shopping: 'Thank you for shopping with us. Everything you need is below, and returns are free for 14 days.',
      finance: 'You can find the details in your account. We never ask for your code by e-mail or phone.',
      travel: 'Here are your times and references. Please arrive a little early, and keep this message with you.',
      work: 'Here is a short summary. Open it to see the full details and to reply.',
      social: 'See what people are saying, and answer when you have a moment.',
      security: 'If this was you, there is nothing to do. If not, change your password now.',
      people: 'Hi! Tell me what you think when you have a minute. See you soon.',
      news: 'Good morning. Here is what we picked for you this week, in five minutes of reading.',
    },
    note: (from) => `This is a demo message from ${from}. Nothing here is real.`,
    blocked: '(remote image blocked)',
    view: 'View in browser',
  },
  fr: {
    body: {
      shopping: 'Merci pour votre confiance. Tout est détaillé ci-dessous, et les retours sont gratuits pendant 14 jours.',
      finance: 'Les détails sont dans votre espace client. Nous ne demandons jamais votre code par e-mail ou par téléphone.',
      travel: 'Voici vos horaires et vos références. Arrivez un peu en avance et gardez ce message sur vous.',
      work: 'Voici un court résumé. Ouvrez-le pour voir les détails et répondre.',
      social: 'Découvrez ce qui se dit et répondez quand vous avez un moment.',
      security: 'Si c’était vous, il n’y a rien à faire. Sinon, changez votre mot de passe maintenant.',
      people: 'Salut ! Dis-moi ce que tu en penses quand tu as une minute. À bientôt.',
      news: 'Bonjour. Voici notre sélection de la semaine, en cinq minutes de lecture.',
    },
    note: (from) => `Ceci est un message de démonstration de ${from}. Rien ici n’est réel.`,
    blocked: '(image distante bloquée)',
    view: 'Voir dans le navigateur',
  },
  ar: {
    body: {
      shopping: 'شكرًا لتسوقك معنا. كل التفاصيل أدناه، والإرجاع مجاني خلال 14 يومًا.',
      finance: 'تجد التفاصيل في حسابك. لا نطلب رمزك أبدًا عبر البريد أو الهاتف.',
      travel: 'إليك المواعيد والأرقام المرجعية. احضر مبكرًا قليلًا واحتفظ بهذه الرسالة معك.',
      work: 'إليك ملخصًا قصيرًا. افتحه لترى التفاصيل كاملة ولتردّ.',
      social: 'اطّلع على ما يقوله الآخرون، وردّ عندما يتاح لك الوقت.',
      security: 'إن كنت أنت، فلا داعي لأي إجراء. وإلا فغيّر كلمة المرور الآن.',
      people: 'مرحبًا! أخبرني برأيك عندما تجد دقيقة. أراك قريبًا.',
      news: 'صباح الخير. إليك ما اخترناه لك هذا الأسبوع في خمس دقائق من القراءة.',
    },
    note: (from) => `هذه رسالة تجريبية من ${from}. لا شيء هنا حقيقي.`,
    blocked: '(حُجبت صورة خارجية)',
    view: 'عرض في المتصفح',
  },
}

export function demoMailbox(getMessages: () => MessageMeta[], getLang: () => Lang = () => 'en'): Mailbox {
  const gone = new Set<string>()
  const read = new Set<string>()
  const itemsFor = (emails: string[]) => {
    const from = new Set(emails)
    return getMessages()
      .map((m, i) => ({ m, id: m.id ?? `demo-${i}` }))
      .filter(({ m, id }) => from.has(m.fromEmail) && !gone.has(id))
      .sort((a, b) => b.m.date - a.m.date)
  }
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  return {
    kind: 'demo',
    async list(emails, limit = 20) {
      await wait(250)
      const all = itemsFor(emails)
      return {
        total: all.length,
        items: all.slice(0, limit).map(({ m, id }) => ({
          id,
          subject: m.subject,
          from: m.fromName ? `${m.fromName} <${m.fromEmail}>` : m.fromEmail,
          date: m.date,
          unread: m.labels.includes('unread') && !read.has(id),
          snippet: demoLine(m, getLang()),
        })),
      }
    },
    async ids(emails, cap = BULK_CAP) {
      return itemsFor(emails)
        .slice(0, cap)
        .map(({ id }) => id)
    },
    async body(id) {
      await wait(200)
      const all = getMessages()
      const m = all.find((x, k) => (x.id ?? `demo-${k}`) === id)
      if (!m) return { text: '' }
      const lang = getLang()
      const text = DEMO_TEXT[lang]
      return {
        subject: m.subject,
        from: m.fromName ? `${m.fromName} <${m.fromEmail}>` : m.fromEmail,
        to: 'you@example.com',
        date: m.date,
        html: `<div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="max-width:560px;margin:auto"><h2 style="font-family:Georgia,serif">${m.subject.replace(/</g, '&lt;')}</h2><p>${demoLine(m, lang)}</p><p><img src="https://tracker.example/pixel.gif" alt="${text.blocked}" width="1" height="1">${text.note(`<b>${(m.fromName || m.fromEmail).replace(/</g, '&lt;')}</b>`)}</p><p><a href="https://example.com/">${text.view}</a></p></div>`,
      }
    },
    async act(ids, action, onProgress) {
      let done = 0
      for (const part of chunk(ids, 50)) {
        await wait(120)
        for (const id of part) {
          if (action === 'read') read.add(id)
          else if (action === 'unread') read.delete(id)
          else gone.add(id)
        }
        done += part.length
        onProgress?.(done)
      }
      return done
    },
    async sendMail() {
      await wait(300)
    },
  }
}
