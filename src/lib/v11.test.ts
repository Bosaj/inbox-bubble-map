// @vitest-environment node
import { readFileSync } from 'node:fs'
import type { ImapFlow } from 'imapflow'
import { describe, expect, it } from 'vitest'
import { runImap, type RelayRequest } from '../../api/imap'
import { callbackHandler, sessionHandler, type GoogleEnv } from '../../api/_lib/google'
import { isPrivateAddress } from '../../api/_lib/net'
import { recent, WINDOW, type Hits } from '../../api/_lib/rate'
import { OAUTH_COOKIE, seal, SESSION_COOKIE } from '../../api/_lib/session'
import { aggregate, toCsv } from './aggregate'
import type { MessageMeta } from './headers'
import { cleanSender, parseMailto, type Mailbox } from './mailbox'
import { parseMbox } from './mbox'
import { fetchOutlookMetadata, outlookMailbox } from './outlook'
import { fetchViaImap } from './providers'

const meta = (over: Partial<MessageMeta>): MessageMeta => ({ fromName: 'A', fromEmail: 'n@a.example', date: 1, subject: 's', oneClick: false, bulk: true, labels: [], ...over })
const act = (client: object, over: Partial<RelayRequest>) =>
  runImap({ connect: async () => {}, logout: async () => {}, close() {}, mailboxOpen: async () => {}, ...client } as unknown as ImapFlow, { mailbox: 'INBOX', ...over } as RelayRequest)

describe('IMAP relay acts only on the chosen sender', () => {
  // a server that matches FROM as a substring, as RFC 3501 says
  const mail = ['an@people.example', 'dan@people.example', 'An@People.example', 'an@people.example.org'].map((address, i) => ({ uid: i + 1, envelope: { subject: 's', from: [{ address }] }, internalDate: new Date(i), flags: new Set<string>() }))
  const server = {
    search: async () => mail.map((m) => m.uid),
    fetch: async function* (range: string) {
      for (const m of mail) if (range.split(',').includes(String(m.uid))) yield m
    },
  }

  it('drops substring matches from ids, list and total', async () => {
    expect(await act(server, { action: 'ids', emails: ['an@people.example'], limit: 50 })).toEqual({ ids: ['3', '1'] })
    const page = (await act(server, { action: 'list', emails: ['an@people.example'], limit: 1 })) as { items: unknown[]; total: number }
    expect(page.items).toHaveLength(1)
    expect(page.total).toBe(2)
  })

  it('reports nothing done when the server refuses', async () => {
    const refuse = { list: async () => [{ path: 'Trash', name: 'Trash' }], messageMove: async () => false, messageFlagsAdd: async () => false }
    expect(await act(refuse, { action: 'act', op: 'trash', uids: [1, 2] })).toMatchObject({ done: 0 })
    expect(await act(refuse, { action: 'act', op: 'read', uids: [1, 2] })).toEqual({ done: 0 })
  })

  it('leaves your own address off the map', async () => {
    const f = (async () => new Response(JSON.stringify({ messages: ['Me@x.example', 'a@y.example'].map((a) => ({ h: `From: ${a}\r\n`, seen: true })) }))) as unknown as typeof fetch
    const out = await fetchViaImap({ host: 'h', email: 'me@x.example', password: 'p', limit: 10 }, f)
    expect(out.map((m) => m.fromEmail)).toEqual(['a@y.example'])
  })
})

describe('actions that only partly succeed', () => {
  it('fail instead of clearing the sender from the map', async () => {
    const box = { ids: async () => ['1', '2'], act: async () => 1 } as unknown as Mailbox
    await expect(cleanSender(box, ['a@b.c'], 'trash')).rejects.toMatchObject({ code: 'partial' })
  })

  it('Outlook retries the throttled requests inside a batch, and only those', async () => {
    const sizes: number[] = []
    const f = (async (_url: string, init: RequestInit) => {
      const { requests } = JSON.parse(String(init.body)) as { requests: { id: string }[] }
      sizes.push(requests.length)
      return new Response(JSON.stringify({ responses: requests.map((r, i) => ({ id: r.id, status: sizes.length === 1 && i >= 4 ? 429 : 201 })).reverse() }))
    }) as unknown as typeof fetch
    expect(await outlookMailbox(async () => 't', f).act(Array.from({ length: 10 }, (_, i) => `m${i}`), 'trash')).toBe(10)
    expect(sizes).toEqual([10, 6])
  })
})

describe('Outlook reads received mail only', () => {
  // Graph's /me/messages covers the whole mailbox, Deleted Items included
  const value = [
    { id: '1', parentFolderId: 'inbox', from: { emailAddress: { address: 'a@x.example' } } },
    { id: '2', parentFolderId: 'bin', from: { emailAddress: { address: 'a@x.example' } } },
    { id: '3', parentFolderId: 'sent', from: { emailAddress: { address: 'me@x.example' } } },
  ]
  const f = (async (url: string) =>
    new Response(JSON.stringify(url.endsWith('$batch') ? { responses: [{ id: 'deleteditems', status: 200, body: { id: 'bin' } }, { id: 'sentitems', status: 200, body: { id: 'sent' } }, { id: 'drafts', status: 404 }] } : { value }))) as unknown as typeof fetch

  it('skips deleted and sent mail on the map, in the list and in bulk actions', async () => {
    expect((await fetchOutlookMetadata('t', { limit: 10, fetchImpl: f })).map((m) => m.id)).toEqual(['1'])
    const box = outlookMailbox(async () => 't', f)
    expect(await box.ids(['a@x.example'])).toEqual(['1'])
    expect(await box.list(['a@x.example'])).toMatchObject({ total: 1, items: [{ id: '1' }] })
  })
})

describe('data written by senders', () => {
  it('uses the newest unsubscribe link, with its own one-click flag', () => {
    const [s] = aggregate([meta({ date: 5, unsubHttp: 'https://a.example/new' }), meta({ date: 1, unsubHttp: 'https://a.example/old', oneClick: true }), meta({ date: 9 })])
    expect(s).toMatchObject({ unsubHttp: 'https://a.example/new', oneClick: false })
  })

  it('cannot put a formula in the CSV', () => {
    const row = (fromName: string) => toCsv(aggregate([meta({ fromName })])).split('\n')[1]!
    expect(row('=HYPERLINK("https://e.example")')).toMatch(/^"'=HYPERLINK/)
    expect(row('@SUM(1)')).toMatch(/^'@SUM/)
    expect(row('Souk Deals')).toMatch(/^Souk Deals,/)
  })

  it('cannot crash the page with a malformed mailto link', () => {
    expect(parseMailto('mailto:%E0%A4%A@x.example')).toBeNull()
  })

  it('Takeout: sent mail, drafts and trash stay off the map, also with encoded French labels', () => {
    const msg = (labels: string, from: string) => `From x\nX-Gmail-Labels: ${labels}\nFrom: ${from}\n\nbody\n\n`
    const out = parseMbox(msg('Sent', 'me@x.example') + msg('=?UTF-8?Q?Messages_envoy=C3=A9s,Ouvert?=', 'me@x.example') + msg('Trash,Unread', 'b@x.example') + msg('Inbox,Unread', 'c@x.example'))
    expect(out.map((m) => m.fromEmail)).toEqual(['c@x.example'])
    expect(out[0]!.labels).toEqual(['inbox', 'unread'])
  })
})

describe('relay guards', () => {
  it('refuses every private form of an address', () => {
    const bad = ['::ffff:7f00:1', '::ffff:10.0.0.1', '::127.0.0.1', '64:ff9b::a00:1', '2002:7f00:1::', '2001:db8::1', 'fec0::1', 'fe80::1%eth0', '192.0.2.1', '198.51.100.7', '203.0.113.5', '255.255.255.255', 'not-an-address']
    expect(bad.filter((a) => !isPrivateAddress(a))).toEqual([])
    expect(['8.8.8.8', '192.0.66.2', '::ffff:8.8.8.8', '::ffff:808:808', '2606:4700::1111', '2a00:1450:4001::6d'].filter(isPrivateAddress)).toEqual([])
  })

  it('forgets expired clients once the rate-limit map grows', () => {
    const map: Hits = new Map(Array.from({ length: 5000 }, (_, i) => [`ip${i}`, [0]]))
    recent(map, 'new', WINDOW + 1)
    expect(map.size).toBe(1)
  })

  it('answers cleanly when Google cannot be reached', async () => {
    const env: GoogleEnv = { clientId: 'c', clientSecret: 's', secret: 'k' }
    const down = (async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch
    const state = seal({ state: 'q', verifier: 'v', ts: Date.now() }, 'k')
    const back = await callbackHandler(new Request('https://app.example/api/google/callback?code=1&state=q', { headers: { cookie: `${OAUTH_COOKIE}=${state}` } }), env, down)
    expect(back.headers.get('location')).toBe('/?auth=failed')
    const headers = { cookie: `${SESSION_COOKIE}=${seal({ rt: 'r', email: 'a@b.c' }, 'k')}`, origin: 'https://app.example', host: 'app.example' }
    const res = await sessionHandler(new Request('https://app.example/api/google/session', { method: 'POST', headers }), env, down)
    expect(res.status).toBe(502)
    expect(res.headers.getSetCookie()).toEqual([]) // a network problem must not sign anyone out
  })
})

describe('security headers', () => {
  const rules = (JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }).headers
  const headersFor = (path: string) => Object.fromEntries(rules.filter((r) => new RegExp(`^${r.source}$`).test(path)).flatMap((r) => r.headers.map((h) => [h.key, h.value])))

  it('protect the app and allow no inline scripts', () => {
    for (const path of ['/', '/index.html', '/privacy.html', '/api/imap']) {
      const h = headersFor(path)
      expect(h['X-Frame-Options'], path).toBe('DENY')
      expect(h['Content-Security-Policy']!.match(/script-src [^;]*/)![0], path).not.toContain('unsafe')
    }
    expect(readFileSync('index.html', 'utf8')).not.toMatch(/<script>/)
  })

  it('let the Microsoft sign-in bridge load in a hidden frame of the app, without COOP', () => {
    const h = headersFor('/redirect.html')
    expect(h['Cross-Origin-Opener-Policy']).toBeUndefined()
    expect(h['X-Frame-Options']).toBe('SAMEORIGIN')
    expect(headersFor('/')['Content-Security-Policy']).toMatch(/frame-src 'self' /)
  })
})
