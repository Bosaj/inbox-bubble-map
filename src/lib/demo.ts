import type { Lang } from '../i18n'
import type { MessageMeta } from './headers'

/** Fictional senders only — the demo must never look like anyone's real inbox. */
const BULK = [
  ['Souk Deals', 'news@mail.soukdeals.example', 'promotions'],
  ['Atlas Airways', 'offers@atlasairways.example', 'promotions'],
  ['PixelPost Weekly', 'digest@pixelpost.example', 'updates'],
  ['CodeCraft Digest', 'hello@codecraft.example', 'updates'],
  ['Medina Fashion', 'newsletter@medinafashion.example', 'promotions'],
  ['Sahara Streaming', 'picks@sahara-stream.example', 'promotions'],
  ['Daily Dev Brief', 'brief@dailydev.example', 'updates'],
  ['Argan Beauty', 'club@arganbeauty.example', 'promotions'],
  ['Kasbah Books', 'stories@kasbahbooks.example', 'promotions'],
  ['Startup Radar', 'radar@startupradar.example', 'updates'],
  ['Mint Grocery', 'save@mintgrocery.example', 'promotions'],
  ['Open Source Forum', 'forum@osf.example', 'forums'],
  ['Travel Hacks', 'go@travelhacks.example', 'promotions'],
  ['Design Notes', 'notes@designnotes.example', 'updates'],
  ['Gadget Hub', 'deals@gadgethub.example', 'promotions'],
] as const

const AUTOMATED = [
  ['Medina Bank', 'no-reply@alerts.medinabank.example', 'updates'],
  ['ParcelGo', 'notifications@parcelgo.example', 'updates'],
  ['CloudBox', 'noreply@cloudbox.example', 'updates'],
  ['RideNow', 'receipts@ridenow.example', 'updates'],
  ['GitForge', 'notifications@gitforge.example', 'updates'],
  ['Calendar', 'calendar-notification@calendar.example', 'updates'],
  ['Social Circle', 'notify@socialcircle.example', 'social'],
  ['TelecomPlus', 'billing@telecomplus.example', 'updates'],
] as const

const PEOPLE = [
  ['Yassine B.', 'yassine.b@gmail.com'],
  ['Salma El Idrissi', 'salma.idrissi@outlook.com'],
  ['Prof. Amrani', 'amrani@univ.example'],
  ['Karim', 'karim.dev@proton.me'],
  ['Hiking Club Oujda', 'club.hiking.oujda@gmail.com'],
  ['Nadia (HR)', 'nadia@company.example'],
] as const

/** Subjects per language. Every language needs the same number of lines, so a translated demo keeps its messages. */
const SUBJECTS: Record<Lang, Record<string, string[]>> = {
  en: {
    promotions: ['Weekend flash sale — up to 60% off', 'Your exclusive member offer', 'New arrivals you will love', 'Last chance: free delivery ends tonight', 'We miss you! Here is 15% off'],
    updates: ['This week in tech', 'Your weekly digest', '5 things you missed', 'Release notes and community picks'],
    forums: ['[osf] Re: build fails on Windows', '[osf] Weekly roundup'],
    social: ['You have 3 new connections', 'Someone mentioned you'],
    people: ['Re: weekend plans', 'Notes from today', 'Quick question', 'Photos from the trip', 'Re: project update'],
    bank: ['Your statement is ready', 'Card payment alert'],
  },
  fr: {
    promotions: ['Vente flash du week-end : jusqu’à -60 %', 'Votre offre réservée aux membres', 'Des nouveautés qui vont vous plaire', 'Dernière chance : livraison gratuite jusqu’à ce soir', 'Vous nous manquez ! Voici -15 %'],
    updates: ['Cette semaine dans la tech', 'Votre résumé de la semaine', '5 choses à ne pas manquer', 'Nouveautés et choix de la communauté'],
    forums: ['[osf] Re : la compilation échoue sous Windows', '[osf] Résumé de la semaine'],
    social: ['Vous avez 3 nouvelles relations', 'Quelqu’un vous a mentionné'],
    people: ['Re : programme du week-end', 'Notes du jour', 'Petite question', 'Photos du voyage', 'Re : avancement du projet'],
    bank: ['Votre relevé est disponible', 'Alerte de paiement par carte'],
  },
  ar: {
    promotions: ['تخفيضات نهاية الأسبوع حتى 60%', 'عرضك الخاص بالأعضاء', 'وصل حديثًا وسيعجبك', 'آخر فرصة: التوصيل المجاني ينتهي الليلة', 'اشتقنا إليك! إليك خصم 15%'],
    updates: ['هذا الأسبوع في عالم التقنية', 'ملخصك الأسبوعي', '5 أشياء فاتتك', 'جديد الإصدار ومختارات المجتمع'],
    forums: ['[osf] رد: فشل البناء على Windows', '[osf] ملخص الأسبوع'],
    social: ['لديك 3 جهات اتصال جديدة', 'أشار إليك أحدهم'],
    people: ['رد: خطط نهاية الأسبوع', 'ملاحظات اليوم', 'سؤال سريع', 'صور الرحلة', 'رد: مستجدات المشروع'],
    bank: ['كشف حسابك جاهز', 'تنبيه دفع بالبطاقة'],
  },
}

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Dated back from now, so the demo always looks like a mailbox in use. */
export function demoMessages(now = Date.now(), lang: Lang = 'en'): MessageMeta[] {
  const r = rng(42)
  const subjects = SUBJECTS[lang]
  const out: MessageMeta[] = []
  const day = 86_400_000
  const add = (name: string, email: string, n: number, opts: { tab?: string; unsub?: boolean; unreadP: number; spanDays: number; quietDays?: number; subjects: string[] }) => {
    for (let i = 0; i < n; i++) {
      const date = now - (opts.quietDays ?? 0) * day - Math.floor(r() ** 1.6 * opts.spanDays * day)
      const labels = [opts.tab ? `category ${opts.tab}` : 'category personal', r() < opts.unreadP ? 'unread' : 'opened', 'inbox']
      const host = email.split('@')[1]
      out.push({
        fromName: name,
        fromEmail: email,
        date,
        subject: opts.subjects[Math.floor(r() * opts.subjects.length)]!,
        unsubHttp: opts.unsub ? `https://${host}/unsubscribe?u=demo` : undefined,
        unsubMailto: opts.unsub ? `mailto:unsubscribe@${host}` : undefined,
        oneClick: Boolean(opts.unsub),
        listId: opts.unsub ? `<list.${host}>` : undefined,
        bulk: Boolean(opts.unsub),
        labels,
      })
    }
  }
  // days since each sender last wrote, so the demo shows the whole recency range
  const BULK_QUIET = [0, 0, 1, 2, 4, 9, 0, 21, 40, 3, 75, 130, 12, 220, 6]
  const AUTO_QUIET = [0, 1, 0, 14, 0, 2, 35, 18]
  const PEOPLE_QUIET = [0, 3, 26, 60, 9, 150]
  BULK.forEach(([name, email, tab], i) => {
    const n = Math.round(260 / (i + 1.4) + r() * 25)
    add(name, email, n, { tab, unsub: true, unreadP: 0.55 + r() * 0.4, spanDays: 360, quietDays: BULK_QUIET[i], subjects: subjects[tab]! })
  })
  AUTOMATED.forEach(([name, email, tab], i) => {
    const n = Math.round(110 / (i + 1.2) + r() * 12)
    add(name, email, n, { tab, unreadP: 0.25 + r() * 0.4, spanDays: 300, quietDays: AUTO_QUIET[i], subjects: name === 'Medina Bank' ? subjects.bank! : subjects[tab]! })
  })
  PEOPLE.forEach(([name, email], i) => {
    const n = Math.round(48 / (i + 1) + r() * 6)
    add(name, email, n, { unreadP: 0.05, spanDays: 200, quietDays: PEOPLE_QUIET[i], subjects: subjects.people! })
  })
  return out
}

/** The demo as the app opens it: each message has an id, so actions and translation can find it. */
export const demoInbox = (lang: Lang, now?: number): MessageMeta[] => demoMessages(now, lang).map((m, i) => ({ ...m, id: `demo-${i}` }))

/** The same demo messages with their subjects in another language. */
export function translateDemo(messages: MessageMeta[], lang: Lang): MessageMeta[] {
  const subject = new Map(demoInbox(lang).map((m) => [m.id, m.subject]))
  return messages.map((m) => ({ ...m, subject: subject.get(m.id) ?? m.subject }))
}
