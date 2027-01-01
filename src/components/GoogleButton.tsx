import '@fontsource/google-sans/latin-500.css'
import googleG from '../assets/google-g.png'

/**
 * "Sign in with Google" as Google's branding guidelines describe it (light theme, rectangular, in both app themes):
 * unmodified "G" on white, #747775 outline, #1F1F1F Google Sans Medium 14/20, 12 px and 10 px around the "G".
 * https://developers.google.com/identity/branding-guidelines
 */
export function GoogleButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex min-h-11 w-full items-center justify-center gap-[10px] rounded-[4px] border border-[#747775] bg-white px-3 text-[14px] font-medium leading-[20px] text-[#1f1f1f] hover:bg-[#f8f8f8] disabled:opacity-60"
      style={{ fontFamily: "'Google Sans', 'IBM Plex Sans Arabic', arial, sans-serif" }}
    >
      <img src={googleG} alt="" width={22} height={22} className="-m-px shrink-0" />
      <span>{label}</span>
    </button>
  )
}
