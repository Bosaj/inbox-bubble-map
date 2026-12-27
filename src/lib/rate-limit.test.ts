import { expect, it } from 'vitest'
import { fetchViaImap } from './providers'

it("explains the firewall's plain-text 429 instead of showing a general error", async () => {
  const blocked = async () => new Response('Too Many Requests', { status: 429 })
  await expect(fetchViaImap({ host: 'imap.example.com', email: 'me@example.com', password: 'x', limit: 10 } as never, blocked as never)).rejects.toMatchObject({ code: 'rate' })
})
