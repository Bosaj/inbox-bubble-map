import { Cloud, Mail } from 'lucide-react'
import type { ProviderId } from '../lib/providers'
import aol from '../assets/providers/aol.svg'
import fastmail from '../assets/providers/fastmail.svg'
import gmail from '../assets/providers/gmail.svg'
import gmx from '../assets/providers/gmx.svg'
import microsoft from '../assets/providers/microsoft.svg'
import yahoo from '../assets/providers/yahoo.svg'
import zoho from '../assets/providers/zoho.svg'

/**
 * Marks that name the mail service behind each button. Sources and terms: docs/BRAND-ASSETS.md.
 * Microsoft and Apple do not license their product icons, so Outlook uses the Microsoft
 * sign-in symbol and iCloud a generic cloud.
 */
const LOGO: Partial<Record<ProviderId, { src: string; scale: number }>> = {
  gmail: { src: gmail, scale: 0.68 },
  outlook: { src: microsoft, scale: 0.6 },
  yahoo: { src: yahoo, scale: 0.72 },
  gmx: { src: gmx, scale: 0.82 },
  zoho: { src: zoho, scale: 0.84 },
  fastmail: { src: fastmail, scale: 0.68 },
  aol: { src: aol, scale: 0.8 },
}

/** Always on a light plate: the marks keep their own colours, in the dark theme too. */
export function ProviderLogo({ id, size = 34 }: { id: ProviderId; size?: number }) {
  const logo = LOGO[id]
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ width: size, height: size }}>
      {logo ? (
        <img src={logo.src} alt="" className="object-contain" style={{ width: size * logo.scale, height: size * logo.scale }} />
      ) : id === 'icloud' ? (
        <Cloud size={size * 0.62} strokeWidth={2} color="#2f7fd1" fill="#d6e9fb" />
      ) : (
        <Mail size={size * 0.56} strokeWidth={2} color="#55544f" />
      )}
    </span>
  )
}
