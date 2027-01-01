import { createContext, useContext, useState } from 'react'
import type { Sender } from '../lib/aggregate'
import { Mail } from 'lucide-react'
import { initials, logoDomain, logoUrl, plainBadge, providerDomain } from '../lib/display'
import { CATEGORY_META } from './ui'

/** Whether logos are switched on under Display. */
export const LogosContext = createContext(true)

/** Sender mark: company logo, or initials (with a small mail-provider badge for personal addresses). */
export function SenderAvatar({ sender: s, size = 36 }: { sender: Sender; size?: number }) {
  const logos = useContext(LogosContext)
  const [state, setState] = useState<Record<string, 'ok' | 'failed'>>({})
  const domain = logos ? logoDomain(s) : null
  const provider = logos ? providerDomain(s) : null
  const mark = (d: string, v: 'ok' | 'failed') => setState((x) => ({ ...x, [d]: v }))
  const badge = Math.round(size * 0.42)
  return (
    <span aria-hidden className="relative inline-grid shrink-0 place-items-center rounded-full bg-[var(--plate)] font-bold" style={{ width: size, height: size, fontSize: size * 0.36, color: `color-mix(in srgb, ${CATEGORY_META[s.category].color} 75%, black)`, boxShadow: `0 0 0 2px ${CATEGORY_META[s.category].color}` }}>
      {!(domain && state[domain] === 'ok') && <span>{initials(s.label)}</span>}
      {domain && state[domain] !== 'failed' && (
        <img src={logoUrl(domain)} alt="" loading="lazy" decoding="async" onLoad={() => mark(domain, 'ok')} onError={() => mark(domain, 'failed')} className="absolute inset-0 m-auto rounded-[22%] object-contain" style={{ width: size * 0.68, height: size * 0.68 }} />
      )}
      {provider && plainBadge(provider) && (
        <span className="absolute -bottom-1 -end-1 grid place-items-center rounded-full bg-[var(--plate)] text-neutral-600 shadow-card" style={{ width: badge, height: badge }}>
          <Mail style={{ width: badge * 0.66, height: badge * 0.66 }} />
        </span>
      )}
      {provider && !plainBadge(provider) && state[provider] !== 'failed' && (
        <span className={`absolute -bottom-1 -end-1 grid place-items-center rounded-full bg-[var(--plate)] ${state[provider] === 'ok' ? 'shadow-card' : 'opacity-0'}`} style={{ width: badge, height: badge }}>
          <img src={logoUrl(provider)} alt="" loading="lazy" decoding="async" onLoad={() => mark(provider, 'ok')} onError={() => mark(provider, 'failed')} className="object-contain" style={{ width: badge * 0.72, height: badge * 0.72 }} />
        </span>
      )}
    </span>
  )
}
