import symbol from '../assets/providers/microsoft.svg'

/**
 * "Sign in with Microsoft" with the measures of Microsoft's own light button (in both app themes):
 * unmodified 21 px symbol, 12 px around it, #8C8C8C outline, #5E5E5E Segoe UI Semibold 15, square corners.
 * https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps
 */
export function MicrosoftButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex min-h-11 w-full items-center justify-center gap-3 border border-[#8c8c8c] bg-white px-3 text-[15px] font-semibold leading-[20px] text-[#5e5e5e] hover:bg-[#f8f8f8] disabled:opacity-60"
      style={{ fontFamily: "'Segoe UI', 'IBM Plex Sans Arabic', arial, sans-serif" }}
    >
      <img src={symbol} alt="" width={21} height={21} className="shrink-0" />
      <span>{label}</span>
    </button>
  )
}
