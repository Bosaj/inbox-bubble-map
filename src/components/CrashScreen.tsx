import { Component, type ReactNode } from 'react'
import { initialLang, STRINGS } from '../i18n'
import { Button } from './ui'

/** Shown instead of a blank page when drawing the app fails. */
export class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const t = STRINGS[initialLang()].crash
    return (
      <main role="alert" className="aurora grid min-h-dvh place-content-center justify-items-center gap-5 px-6 text-center">
        <img src="/favicon.svg" alt="" className="size-16 rounded-2xl" />
        <div>
          <h1 className="font-display text-[30px] leading-tight rtl:text-[26px]">{t.title}</h1>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink-2">{t.body}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => location.reload()}>
            {t.reload}
          </Button>
          {/* ?start: the account that was open does not open again by itself */}
          <Button onClick={() => location.assign('/?start')}>{t.start}</Button>
        </div>
      </main>
    )
  }
}
