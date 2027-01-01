import { describe, expect, it } from 'vitest'
import { aggregate } from './aggregate'
import { demoInbox, demoMessages, translateDemo } from './demo'
import { logoDomain, logoUrl, plainBadge, providerDomain } from './display'
import { isPersonalMail } from './headers'
import { TOPICS } from './topics'

const NOW = Date.UTC(2027, 0, 15, 12)
const senders = aggregate(demoMessages(NOW))

describe('the demo inbox', () => {
  it('uses reserved addresses only, so no real person or company is shown', () => {
    for (const m of demoMessages(NOW)) expect(m.fromEmail).toMatch(/@[a-z.-]+\.example$/)
  })

  it('every company has a drawn logo, and nobody is looked up online', () => {
    for (const s of senders) {
      const personal = isPersonalMail(s.domain)
      const organisation = ['univ.example', 'company.example'].includes(s.domain)
      expect([s.label, logoDomain(s)]).toEqual([s.label, personal || organisation ? null : s.domain])
      if (logoDomain(s)) expect(logoUrl(s.domain)).toMatch(/^data:image\/svg\+xml,/)
      expect(providerDomain(s)).toBeNull()
    }
  })

  it.each(['en', 'fr', 'ar'] as const)('covers every topic in %s, with the same senders', (lang) => {
    const all = aggregate(demoMessages(NOW, lang))
    expect(new Set(all.flatMap((s) => s.topics))).toEqual(new Set(TOPICS))
    expect(Object.fromEntries(all.map((s) => [s.key, s.topics[0] ?? null]))).toEqual(Object.fromEntries(senders.map((s) => [s.key, s.topics[0] ?? null])))
  })

  it('never repeats a subject in two neighbouring mails of a sender', () => {
    const souk = demoMessages(NOW).filter((m) => m.fromName === 'Souk Deals')
    expect(souk.length).toBeGreaterThan(50)
    souk.slice(1).forEach((m, i) => expect(m.subject).not.toBe(souk[i]!.subject))
  })

  it('translates every subject', () => {
    const en = demoInbox('en', NOW)
    const ar = translateDemo(en, 'ar')
    expect(ar.every((m, i) => m.subject !== en[i]!.subject && /[\u0600-\u06ff]/.test(m.subject))).toBe(true)
  })
})

describe('badges', () => {
  it('providers that need approval for their icon get a plain envelope', () => {
    for (const d of ['gmail.com', 'outlook.com', 'hotmail.fr', 'live.com', 'icloud.com']) expect([d, plainBadge(d)]).toEqual([d, true])
    for (const d of ['yahoo.com', 'proton.me', 'gmx.de']) expect([d, plainBadge(d)]).toEqual([d, false])
  })
})
