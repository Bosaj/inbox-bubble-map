// MSAL v5 popup bridge: hands the Microsoft sign-in response back to the app window.
import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge'

const TEXT = {
  en: ['Finishing sign-in…', 'Sign-in could not be completed. You can close this window.'],
  fr: ['Connexion en cours…', 'La connexion n’a pas abouti. Vous pouvez fermer cette fenêtre.'],
  ar: ['جارٍ إكمال تسجيل الدخول…', 'تعذّر إكمال تسجيل الدخول. يمكنك إغلاق هذه النافذة.'],
}

let lang: keyof typeof TEXT = 'en'
try {
  const saved = localStorage.getItem('ibm:lang')
  if (saved === 'fr' || saved === 'ar') lang = saved
} catch {
  /* storage blocked */
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
const say = (text: string) => (document.getElementById('status')!.textContent = text)
say(TEXT[lang][0]!)

broadcastResponseToMainFrame().catch(() => say(TEXT[lang][1]!))
