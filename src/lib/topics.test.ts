import { describe, expect, it } from 'vitest'
import { aggregate } from './aggregate'
import { NO_FILTERS, passes } from './display'
import type { MessageMeta } from './headers'
import { topicOf, topicsOf } from './topics'

const msg = (fromEmail: string, subject: string, extra: Partial<MessageMeta> = {}): MessageMeta => ({ fromName: '', fromEmail, subject, date: 1, oneClick: false, bulk: false, labels: [], ...extra })
const about = (email: string, subject: string, labels: string[] = []) => topicOf({ fromEmail: email, subject, labels }, false)

describe('topics', () => {
  it('knows common senders by their domain, in any country', () => {
    expect(about('news@mail.jumia.ma', 'Hello')).toBe('shopping')
    expect(about('auto@amazon.co.uk', 'Hello')).toBe('shopping')
    expect(about('noreply@paypal.com', 'Hello')).toBe('finance')
    expect(about('noreply@booking.com', 'Hello')).toBe('travel')
    expect(about('notifications@github.com', 'Hello')).toBe('work')
    expect(about('notify@facebookmail.com', 'Hello')).toBe('social')
    expect(about('hi@notjumia.ma', 'Hello')).toBeNull()
  })

  it.each([
    ['security', 'Your verification code is 482913', 'Votre code de vérification : 482913', 'رمز التحقق الخاص بك 482913'],
    ['security', 'Security alert: new sign-in', 'Alerte de sécurité : nouvelle connexion', 'تنبيه أمني: تسجيل دخول جديد'],
    ['finance', 'Your invoice for December', 'Votre facture de décembre', 'فاتورتك لشهر دجنبر'],
    ['finance', 'Card payment alert', 'Votre relevé est disponible', 'كشف حسابك جاهز'],
    ['travel', 'Your flight to Paris: check-in is open', 'Votre vol pour Paris : enregistrement ouvert', 'رحلتك إلى باريس: بطاقة الصعود جاهزة'],
    ['shopping', 'Your order has shipped', 'Votre commande est expédiée', 'تم شحن طلبك'],
    ['shopping', 'Weekend sale: 40% off', 'Soldes du week-end', 'تخفيضات نهاية الأسبوع'],
    ['social', 'Someone mentioned you', 'Quelqu’un vous a mentionné', 'أشار إليك أحدهم'],
    ['work', 'Interview on Monday', 'Entretien lundi', 'مقابلة يوم الاثنين'],
  ])('reads %s from the subject in three languages', (topic, ...subjects) => {
    for (const s of subjects) expect([s, about('no-reply@unknown.example', s)]).toEqual([s, topic])
  })

  it('leaves ordinary mail without a topic', () => {
    for (const s of ['This week in tech', 'Hello again', '', 'Votre résumé de la semaine', 'ملخصك الأسبوعي', 'Evolution of the volcano', 'La reçue et le volant', 'Nouveautés et choix de la communauté']) expect(about('a@unknown.example', s)).toBeNull()
  })

  it('a security code from a bank is security, not finance', () => {
    expect(about('no-reply@paypal.com', 'Your verification code')).toBe('security')
  })

  it('keeps friends out of the topics, and puts people at an organisation under work', () => {
    expect(topicOf(msg('friend@gmail.com', 'Your flight tomorrow'), true)).toBeNull()
    expect(topicOf(msg('nadia@company.example', 'Quick question'), true)).toBe('work')
  })

  it('needs more than a stray subject, except for security codes', () => {
    expect(topicsOf({ shopping: 1 }, 10)).toEqual([])
    expect(topicsOf({ shopping: 8, security: 1 }, 10)).toEqual(['shopping', 'security'])
    expect(topicsOf({ security: 1 }, 100)).toEqual([])
  })

  it('a sender carries its topics and the filter uses them', () => {
    const [bank] = aggregate([...Array.from({ length: 9 }, () => msg('no-reply@bank.example', 'Your statement is ready')), msg('no-reply@bank.example', 'Your verification code')])
    expect(bank!.topics).toEqual(['finance', 'security'])
    const only = (topic: 'finance' | 'security' | 'travel' | null) => passes(bank!, { ...NO_FILTERS, topic }, 1)
    expect([only('finance'), only('security'), only('travel'), only(null)]).toEqual([true, true, false, true])
  })
})
