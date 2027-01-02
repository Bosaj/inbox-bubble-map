import { useI18n } from '../i18n'

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="size-full" aria-hidden>
      <g stroke="var(--surface)" strokeWidth="2">
        <circle cx="25" cy="27" r="13" fill="var(--c-bulk)" />
        <circle cx="44" cy="22" r="8" fill="var(--c-automated)" />
        <circle cx="42" cy="42" r="10" fill="var(--c-people)" />
        <circle cx="22" cy="46" r="6" fill="var(--accent)" />
      </g>
      <circle cx="33" cy="33" r="4.5" fill="var(--ink)" />
    </svg>
  )
}

/** The name as it is written next to the logo. */
export function BrandName({ className = '' }: { className?: string }) {
  const { brand } = useI18n().t
  return (
    <span className={`font-display ${className}`}>
      {brand.before}
      <em className="text-accent">{brand.em}</em>
      {brand.after}
    </span>
  )
}
