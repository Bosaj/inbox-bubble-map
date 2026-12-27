/** Network guards shared by the relay functions. Files under api/_lib are not routes. */
import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

export const HOSTNAME = /^(?=.{4,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/i

export function isPublicHostname(host: string): boolean {
  return HOSTNAME.test(host) && !isIP(host)
}

const blocked4 = new BlockList()
for (const [net, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24], // documentation
  ['192.168.0.0', 16],
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 3], // multicast, reserved, broadcast
] as const)
  blocked4.addSubnet(net, prefix, 'ipv4')

const mapped = new BlockList() // ::ffff:a.b.c.d
mapped.addSubnet('::ffff:0:0', 96, 'ipv6')
const global6 = new BlockList() // the only range handed out for public use
global6.addSubnet('2000::', 3, 'ipv6')
const blocked6 = new BlockList()
for (const [net, prefix] of [
  ['2001::', 23], // Teredo and other protocol assignments
  ['2001:db8::', 32], // documentation
  ['2002::', 16], // 6to4, embeds an IPv4 address
  ['3fff::', 20], // documentation
] as const)
  blocked6.addSubnet(net, prefix, 'ipv6')

/** Dotted form of an IPv4-mapped IPv6 address (::ffff:7f00:1 is 127.0.0.1). */
function mappedV4(addr: string): string {
  const tail = new URL(`http://[${addr}]`).hostname.slice(1, -1).split(':').slice(-2)
  const [hi, lo] = tail.map((x) => parseInt(x || '0', 16)) as [number, number]
  return [hi >> 8, hi & 255, lo >> 8, lo & 255].join('.')
}

/** True for addresses a public server can't have (SSRF guard). Anything that isn't an address counts as private. */
export function isPrivateAddress(addr: string): boolean {
  const family = isIP(addr)
  if (family === 4) return blocked4.check(addr, 'ipv4')
  if (family !== 6 || addr.includes('%')) return true
  if (mapped.check(addr, 'ipv6')) return blocked4.check(mappedV4(addr), 'ipv4')
  return !global6.check(addr, 'ipv6') || blocked6.check(addr, 'ipv6')
}

export type Resolver = (host: string) => Promise<{ address: string; family: number }[]>
const defaultResolver: Resolver = (host) => lookup(host, { all: true, verbatim: true })

/** First address of `host` if every address it resolves to is public, else null. */
export async function resolvePublic(host: string, resolve: Resolver = defaultResolver): Promise<string | null> {
  try {
    const addrs = await resolve(host)
    if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) return null
    return addrs[0]!.address
  } catch {
    return null
  }
}
