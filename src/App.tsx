import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BoxSelect, ChevronDown, Download, Ellipsis, FileCode2, Filter, Image as ImageIcon, Link2, Map as MapIcon, Moon, Palette, RotateCcw, Search, Sheet, SlidersHorizontal, Sun, SunMoon, Table2, Target, Undo2, X } from 'lucide-react'
import { activeFilterCount, NO_FILTERS, passes, selectPreset, type ColorBy, type Filters, type LayoutMode } from './lib/display'
import { DisplayMenu, FiltersMenu, GroupBar, Legend, Popover, SelectMenu, TopicControl } from './components/MapControls'
import { aggregate, CATEGORIES, cleanupScore, inRange, insights, summarize, toCsv, toGmailFilters, toSieve, type Category, type GroupBy } from './lib/aggregate'
import { TOPICS, type Topic } from './lib/topics'
import { fetchViaImap, imapMailbox, PROVIDERS, type Provider } from './lib/providers'
import { backFromMicrosoft, fetchOutlookMetadata, finishOutlookRedirect, msClientId, outlookLogout, outlookMailbox, outlookTokens, prepareOutlook, redirectToMicrosoft, requestOutlookToken, resumeOutlook, type TokenSource } from './lib/outlook'
import { svgToPng } from './lib/exportImage'
import { ConnectDialog, type ImapForm } from './components/ConnectDialog'
import { Insights } from './components/Insights'
import type { MessageMeta } from './lib/headers'
import { demoInbox, translateDemo } from './lib/demo'
import { applyChanges, fetchGmailMessages, fetchGmailMetadata, gmailChanges, gmailClientId, gmailMailbox, gmailProfile, gmailThrottle, listGmailIds, requestGmailToken, Throttle, type TokenFn } from './lib/gmail'
import { googleLogout, googleSession, googleStatus, serverTokenSource, startGoogleLogin, type GoogleStatus } from './lib/account'
import { countScreen } from './lib/stats'
import { accountId, accountRefOf, deleteAccount, lastAccountId, listAccounts, loadAccount, saveAccount, setLastAccount, type AccountRef, type CachedAccount } from './lib/store'
import { AccountMenu } from './components/AccountMenu'
import { applyToMessages, AuthExpired, cleanSender, demoMailbox, MailError, type MailAction, type Mailbox } from './lib/mailbox'
import type { WorkerOut } from './lib/parse.worker'
import { ImportScreen, OpeningScreen, type Progress } from './components/ImportScreen'
import { BubbleMap } from './components/BubbleMap'
import { CleanupIcon, SenderDetail, SenderList } from './components/SidePanel'
import { SenderTable } from './components/SenderTable'
import { Button, COMPACT, Dot, LAPTOP, minutes, num, pct, PHONE, setLocale, useMedia } from './components/ui'
import { LogosContext } from './components/Avatar'
import { ConfirmAction, errorText, type BulkAction } from './components/MailUI'
import { InstallButton, LangSwitch } from './components/LangSwitch'
import { I18nContext, initialLang, STRINGS, type Lang } from './i18n'

type Theme = 'system' | 'light' | 'dark'
const NEXT_THEME: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('ibm:theme') as Theme) || 'system'
    } catch {
      return 'system'
    }
  })
  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ibm:theme', theme)
    } catch {
      /* ignore */
    }
  }, [theme])
  return [theme, () => setTheme((t) => NEXT_THEME[t])]
}

const RANGES: (number | null)[] = [30, 90, 365, null]

/** Where the map came from, rendered in the current language. */
type Source = { kind: 'demo' } | { kind: 'file'; name: string } | { kind: 'live'; name: string; count: number }

function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    const { before, em, after } = STRINGS[lang].brand
    document.title = `${before}${em}${after}`
    try {
      localStorage.setItem('ibm:lang', lang)
    } catch {
      /* ignore */
    }
  }, [lang])
  return [lang, setLang]
}

function download(name: string, data: string | Blob, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

/** Senders below the size limit that a search may add to the map. */
const SEARCH_EXTRA = 60

interface OpenAccount extends AccountRef {
  name?: string
  mode: 'server' | 'popup'
  syncedAt: number
  /** The provider wants a new sign-in; the saved map stays readable. */
  expired?: boolean
}

interface Connection {
  getToken: TokenFn
  throttle: Throttle
  historyId?: string
  limit: number
  outlookToken?: TokenSource
  complete?: boolean
}

interface Opened {
  account: OpenAccount
  connection: Connection
  /** The import that is filling this map. */
  stream?: AbortController
}

export default function App() {
  const [theme, cycleTheme] = useTheme()
  const [lang, setLang] = useLang()
  setLocale(lang)
  const t = STRINGS[lang]
  const i18n = useMemo(() => ({ lang, t: STRINGS[lang], setLang }), [lang, setLang])
  const [messages, setMessages] = useState<MessageMeta[] | null>(null)
  const messagesRef = useRef<MessageMeta[]>([])
  messagesRef.current = messages ?? []
  const [source, setSource] = useState<Source>({ kind: 'demo' })
  const [mailbox, setMailbox] = useState<Mailbox | null>(null)
  const mailboxRef = useRef<Mailbox | null>(null)
  mailboxRef.current = mailbox
  const [notice, setNotice] = useState<string | null>(null)
  const [groupAction, setGroupAction] = useState<{ action: BulkAction; keys: string[] } | null>(null)
  const [groupBusy, setGroupBusy] = useState(false)
  const [groupProgress, setGroupProgress] = useState<string | null>(null)
  const [stream, setStream] = useState<{ done: number; total: number; eta?: number; all?: boolean } | null>(null)
  const streamRef = useRef<AbortController | null>(null)
  /** Signed-in Gmail account (stays signed in through the server session, or this tab only via a popup token). */
  const [account, setAccount] = useState<OpenAccount | null>(null)
  /** The open account's connection. Background work holds on to it and stops touching the map once another one is open. */
  const accountRef = useRef<Connection | null>(null)
  /** Accounts whose map is kept on this device. */
  const [saved, setSaved] = useState<AccountRef[]>([])
  /** Goes up when a map opens or is given up, so a slower one that was asked for earlier stays closed. */
  const openRun = useRef(0)
  const syncedOnce = useRef<string | null>(null)
  const backfillStarted = useRef<string | null>(null)
  const [googleCfg, setGoogleCfg] = useState<GoogleStatus | null>(null)
  const [resume, setResume] = useState<CachedAccount | null>(null)
  const [fromMicrosoft] = useState(() => Boolean(msClientId) && backFromMicrosoft())
  /** Opened through the demo's own link. */
  const [demoLink] = useState(() => new URLSearchParams(location.search).has('demo'))
  /** On the way to the map (back from a sign-in, or a return visit) or to a sign-in page: the start page stays hidden. */
  const [opening, setOpening] = useState<'map' | 'google' | 'microsoft' | null>(() => {
    if (fromMicrosoft) return 'map'
    const params = new URLSearchParams(location.search)
    if (params.has('start') || demoLink) return null
    const auth = params.get('auth')
    if (auth === 'google') return 'map'
    const last = lastAccountId()
    return last?.startsWith('gmail:') || (last?.startsWith('outlook:') && msClientId) ? 'map' : null
  })
  const [syncing, setSyncing] = useState(false)
  const [complete, setComplete] = useState(false)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const worker = useRef<Worker | null>(null)

  const [groupBy, setGroupBy] = useState<GroupBy>('domain')
  const [cats, setCats] = useState<Set<Category>>(new Set(CATEGORIES))
  const [query, setQuery] = useState('')
  const compact = useMedia(COMPACT)
  const laptop = useMedia(LAPTOP) && !compact // no room for every control: the rarer ones move into the Display menu
  const [topN, setTopN] = useState(() => (matchMedia(PHONE).matches ? 50 : 120))
  const [panelOpen, setPanelOpen] = useState(false) // bottom sheet on small screens
  const [view, setView] = useState<'map' | 'table'>('map')
  const [selected, setSelected] = useState<string | null>(null)
  const [cleanup, setCleanup] = useState<Set<string>>(new Set())
  const [tab, setTab] = useState<'candidates' | 'cleanup'>('candidates')
  const [range, setRange] = useState<number | null>(null)
  const [provider, setProvider] = useState<Provider | null>(null)
  const [withAppPassword, setWithAppPassword] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [cleaned, setCleaned] = useState<Set<string>>(new Set())
  const [popping, setPopping] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<{ key: string; label: string } | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [colorBy, setColorBy] = useState<ColorBy>('type')
  const [layout, setLayout] = useState<LayoutMode>('orbit')
  const [logos, setLogos] = useState(true)
  const [multi, setMulti] = useState<Set<string>>(new Set())
  const [tool, setTool] = useState<'pan' | 'select'>('pan')
  const [unpinToken, setUnpinToken] = useState(0)
  const [pinnedCount, setPinnedCount] = useState(0)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [menu, setMenu] = useState<'display' | 'filters' | 'select' | 'more' | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(null), 6000)
    return () => clearTimeout(id)
  }, [notice])

  /** Everything that belongs to one mailbox starts afresh: nothing may carry over to the next account. */
  const resetMap = useCallback((opened?: Opened) => {
    openRun.current++
    if (streamRef.current !== opened?.stream) streamRef.current?.abort()
    streamRef.current = opened?.stream ?? null
    accountRef.current = opened?.connection ?? null
    syncedOnce.current = null
    backfillStarted.current = null
    setAccount(opened?.account ?? null)
    setComplete(Boolean(opened?.connection.complete))
    setSyncing(false)
    setStream(null)
    setConnecting(false)
    setProgress(null)
    setError(null)
    setSelected(null)
    setPanelOpen(false)
    setCleanup(new Set())
    setCleaned(new Set())
    setMulti(new Set())
    setPopping(new Set())
    setQuery('')
    setFilters(NO_FILTERS)
    setToast(null)
    setPinnedCount(0)
  }, [])

  const load = useCallback((msgs: MessageMeta[], src: Source, box: Mailbox | null = null, opened?: Opened) => {
    if (!msgs.length) {
      setError('noSenders')
      setProgress(null)
      return
    }
    resetMap(opened)
    if (opened) setLastAccount(opened.account.id)
    setResume(null)
    setMessages(msgs)
    setSource(src)
    setMailbox(box)
    setProvider(null)
  }, [resetMap])

  const langRef = useRef(lang)
  const openDemo = () => load(demoInbox(lang), { kind: 'demo' }, demoMailbox(() => messagesRef.current, () => langRef.current))

  /** Back to the start page. Accounts stay signed in and their maps stay on the device. */
  const closeMap = () => {
    resetMap()
    setMailbox(null)
    setMessages(null)
  }

  /** A background read of the open account failed. */
  const readFailed = useCallback(
    (err: unknown) => {
      if (err instanceof AuthExpired) setAccount((a) => (a ? { ...a, expired: true } : a))
      setNotice(t.failed(errorText(err, t)))
    },
    [t],
  )

  const onFiles = useCallback(
    (files: File[]) => {
      setError(null)
      worker.current?.terminate()
      const w = new Worker(new URL('./lib/parse.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      const label = files.length === 1 ? files[0]!.name : t.nFiles(files.length)
      setProgress({ label: t.reading(label), done: 0, total: 1, messages: 0 })
      w.onmessage = (e: MessageEvent<WorkerOut>) => {
        const d = e.data
        if (d.type === 'progress') setProgress({ label: t.reading(label), done: d.bytes, total: d.total, messages: d.messages })
        else if (d.type === 'done') {
          load(d.messages, { kind: 'file', name: label })
          w.terminate()
        } else {
          setError(t.readFailed(d.message))
          setProgress(null)
          w.terminate()
        }
      }
      w.postMessage({ files })
    },
    [load, t],
  )

  /** Shared wrapper for every live connection: progress, errors, load. */
  const connect = useCallback(
    async (label: string, run: () => Promise<{ msgs: MessageMeta[]; box: Mailbox }>) => {
      setConnectError(null)
      setConnecting(true)
      try {
        const { msgs, box } = await run()
        if (!msgs.length) throw new MailError('empty')
        load(msgs, { kind: 'live', name: label, count: msgs.length }, box)
      } catch (err) {
        setConnectError(errorText(err, t))
        setProgress(null)
      } finally {
        setConnecting(false)
      }
    },
    [load, t],
  )

  /** Full import of the newest `limit` received messages, streamed into the map, then cached on this device. */
  const fullGmailImport = useCallback(
    async (email: string, name: string | undefined, getToken: TokenFn, box: Mailbox, throttle: Throttle, limit: number, mode: 'server' | 'popup') => {
      streamRef.current?.abort()
      const ctrl = new AbortController()
      streamRef.current = ctrl
      let shown = false
      const id = accountId('gmail', email)
      const connection: Connection = { getToken, throttle, limit, complete: false }
      const show = (msgs: MessageMeta[]) => {
        shown = true
        load(msgs, { kind: 'live', name: 'Gmail', count: msgs.length }, box, { account: { id, kind: 'gmail', email, name, mode, syncedAt: Date.now() }, connection, stream: ctrl })
        syncedOnce.current = id // just read
      }
      try {
        setProgress({ label: t.readingGmail, done: 0, total: 1, messages: 0 })
        // checkpoint first, so nothing that arrives during the import is missed by the next sync
        connection.historyId = (await gmailProfile(getToken, fetch, throttle)).historyId
        const all = await fetchGmailMetadata(getToken, {
          limit,
          throttle,
          signal: ctrl.signal,
          onProgress: (p) => {
            if (ctrl.signal.aborted) return
            if (shown) setStream(p)
            else setProgress({ label: t.readingGmail, done: p.done, total: p.total, messages: p.done })
          },
          onChunk: (msgs, p) => {
            if (ctrl.signal.aborted) return
            if (!shown) {
              show(msgs)
              setStream(p)
            } else setMessages((prev) => (prev ? [...prev, ...msgs] : msgs))
          },
        })
        if (ctrl.signal.aborted) return
        if (!all.length) throw new MailError('empty')
        if (!shown) show(all)
        connection.complete = all.length < limit
        setComplete(connection.complete)
        setSource({ kind: 'live', name: 'Gmail', count: all.length })
        await saveAccount({ id, kind: 'gmail', email, name, historyId: connection.historyId, limit, complete: connection.complete, messages: messagesRef.current, syncedAt: Date.now() })
      } catch (err) {
        if ((err as Error).name === 'AbortError' || ctrl.signal.aborted) return
        if (shown) setNotice(t.stoppedAt(num(messagesRef.current.length), errorText(err, t)))
        else {
          setConnectError(errorText(err, t))
          setError(errorText(err, t))
          setProgress(null)
          if (accountRef.current) readFailed(err)
        }
      } finally {
        if (streamRef.current === ctrl) {
          streamRef.current = null
          setConnecting(false)
          setStream(null)
        }
      }
    },
    [load, readFailed, t],
  )

  /** Only what changed since the last visit (Gmail history), merged into the cached map. */
  const syncGmail = useCallback(
    async (quiet = false) => {
      const ref = accountRef.current
      const acc = account
      if (!ref || !acc || syncing) return
      const open = () => accountRef.current === ref
      setSyncing(true)
      try {
        const changes = ref.historyId ? await gmailChanges(ref.getToken, ref.historyId, fetch, ref.throttle) : null
        if (!open()) return
        if (!changes) {
          // checkpoint expired (about a week without a visit): rebuild from scratch
          await fullGmailImport(acc.email, acc.name, ref.getToken, mailbox!, ref.throttle, ref.limit, acc.mode)
          return
        }
        const fresh = await fetchGmailMessages(ref.getToken, changes.added, { throttle: ref.throttle })
        if (!open()) return
        ref.historyId = changes.historyId
        setMessages((prev) => (prev ? applyChanges(prev, changes, fresh) : prev))
        setAccount((a) => (a ? { ...a, syncedAt: Date.now(), expired: false } : a))
        if (!quiet || fresh.length) setNotice(fresh.length ? t.account.newMail(num(fresh.length)) : t.account.upToDate)
      } catch (err) {
        if (open()) readFailed(err)
      } finally {
        if (open()) setSyncing(false)
      }
    },
    [account, syncing, fullGmailImport, mailbox, readFailed, t],
  )

  /** Open a Gmail account: cached map first (instant), then sync in the background; or a first full import. */
  const openGmail = useCallback(
    async (email: string, name: string | undefined, getToken: TokenFn, mode: 'server' | 'popup', reauth?: () => Promise<void>, known?: CachedAccount | null) => {
      const run = ++openRun.current
      const id = accountId('gmail', email)
      const throttle = gmailThrottle()
      const box = gmailMailbox({ getToken, reauth, throttle })
      const cached = known ?? (await loadAccount(id))
      if (run !== openRun.current) return
      if (cached?.messages.length) {
        load(cached.messages, { kind: 'live', name: 'Gmail', count: cached.messages.length }, box, {
          account: { id, kind: 'gmail', email, name: name ?? cached.name, mode, syncedAt: cached.syncedAt },
          connection: { getToken, throttle, historyId: cached.historyId, limit: cached.limit, complete: cached.complete },
        })
        return
      }
      setResume(null)
      setConnecting(true)
      await fullGmailImport(email, name, getToken, box, throttle, 2000, mode)
    },
    [load, fullGmailImport],
  )

  // background sync right after a cached map opens
  useEffect(() => {
    if (account?.kind === 'gmail' && mailbox && syncedOnce.current !== account.id && accountRef.current?.historyId) {
      syncedOnce.current = account.id
      void syncGmail(true)
    }
  }, [account, mailbox, syncGmail])

  // keep the on-device cache in step with the map (actions, syncs, backfill); while streaming, save after every chunk
  const streaming = stream !== null
  const saveOpen = useCallback(async () => {
    const ref = accountRef.current
    if (!account || !messages || !ref) return
    await saveAccount({ id: account.id, kind: account.kind, email: account.email, name: account.name, historyId: ref.historyId, limit: ref.limit, complete: ref.complete, messages, syncedAt: account.syncedAt })
  }, [messages, account])
  useEffect(() => {
    const ref = accountRef.current
    if (!ref) return
    // a map that was closed meanwhile was saved then, or erased by logging out
    const id = setTimeout(() => accountRef.current === ref && void saveOpen(), streaming ? 2000 : 800)
    return () => clearTimeout(id)
  }, [saveOpen, streaming])

  // the account menu and the start page list every account kept here
  const openId = account?.id
  useEffect(() => {
    let live = true
    void listAccounts().then((list) => live && setSaved(list))
    return () => {
      live = false
    }
  }, [openId])
  const accounts = useMemo(() => {
    const list = [...saved, ...(googleCfg?.accounts ?? []).map((a) => accountRefOf(accountId('gmail', a.email))), ...(account ? [accountRefOf(account.id)] : [])]
    return [...new Map(list.filter((a) => a.kind === 'gmail' || msClientId).map((a) => [a.id, a])).values()]
  }, [saved, googleCfg, account])

  const startup = useRef({ cancelled: false })
  /** Leave the opening screen by hand when Google or the network is too slow. */
  const cancelOpening = () => {
    startup.current.cancelled = true
    openRun.current++
    if (!messages) streamRef.current?.abort()
    setOpening(null)
    setConnecting(false)
    setProgress(null)
  }

  // Back from a sign-in page with the browser's Back button: this page is restored as it was left
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && (setOpening((o) => (o === 'map' ? o : null)), setProgress(null), setConnecting(false))
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  const goToGoogle = async (hint?: string) => {
    setOpening('google')
    await saveOpen()
    startGoogleLogin(hint)
  }

  /** Startup: stay signed in through the server session, or offer to resume a cached account. */
  useEffect(() => {
    let live = true
    const run = (startup.current = { cancelled: false })
    const active = () => live && !run.cancelled
    const params = new URLSearchParams(location.search)
    const auth = params.get('auth')
    let failure: string | null = null
    // the crash screen's way out: a saved map that breaks the page must not open again by itself
    if (params.has('start') || demoLink) {
      if (demoLink) openDemo()
      else history.replaceState(null, '', location.pathname)
      void googleStatus().then((status) => live && setGoogleCfg(status))
      return () => {
        live = false
      }
    }
    if (auth) {
      history.replaceState(null, '', location.pathname)
      if (auth !== 'google') setError((failure = t.authErrors[auth] ?? t.errors.generic!))
    }
    void (async () => {
      if (fromMicrosoft) {
        try {
          const session = await finishOutlookRedirect(msClientId!)
          if (!active()) return
          if (session) {
            void googleStatus().then((status) => live && setGoogleCfg(status)) // "Add account" and the switcher need it
            await openOutlook(session.email, session.name, session.getToken)
            return
          }
        } catch (err) {
          failure = errorText(err, t)
          if (!active()) return
        }
      }
      const last = lastAccountId()
      const lastRef = last ? accountRefOf(last) : null
      // probably signed in: ask for the account and its token at once instead of one after the other
      const session = auth === 'google' ? await googleSession() : lastRef?.kind === 'gmail' ? await googleSession(lastRef.email) : null
      if (!active()) return
      const google = session ? { configured: true, signedIn: true, ...session } : googleStatus()
      void Promise.resolve(google).then((status) => live && setGoogleCfg(status))
      const openServerGmail = (email: string, name: string | null) => openGmail(email, name ?? undefined, serverTokenSource(email, session ?? undefined), 'server', async () => startGoogleLogin(email))
      if (session) {
        await openServerGmail(session.email, session.name)
        return
      }
      if (lastRef?.kind === 'outlook' && msClientId) {
        const outlook = await resumeOutlook(msClientId, lastRef.email).catch(() => null)
        if (!active()) return
        if (outlook) {
          await openOutlook(outlook.email, outlook.name, outlook.getToken)
          return
        }
      }
      const status = await google
      if (!active()) return
      // the account that was open last, never another one in its place
      const known = auth === 'google' || !lastRef ? status : status.accounts?.find((a) => lastRef.kind === 'gmail' && a.email.toLowerCase() === lastRef.email)
      if (known?.email) {
        await openServerGmail(known.email, known.name)
        return
      }
      const cached = last ? await loadAccount(last) : null
      if (active() && cached) setResume(cached)
    })().finally(() => {
      if (!active()) return
      setOpening(null)
      if (failure && accountRef.current) setNotice(failure)
      else if (failure) setError(failure)
    })
    return () => {
      live = false
    }
    // once on startup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** "Sign in with Google": full-page server login when configured (stays signed in), popup otherwise (this tab only). */
  const onGoogle = gmailClientId
    ? async (limit: number, hint?: string) => {
        if (googleCfg?.configured) {
          goToGoogle(hint)
          return
        }
        setConnectError(null)
        setConnecting(true)
        try {
          setProgress({ label: t.waitGoogle, done: 0, total: 1, messages: 0 })
          let token = await requestGmailToken(gmailClientId!)
          const getToken: TokenFn = async () => token
          const reauth = async () => {
            token = await requestGmailToken(gmailClientId!, '')
          }
          const profile = await gmailProfile(getToken)
          const id = accountId('gmail', profile.emailAddress)
          const cached = await loadAccount(id)
          if (cached?.messages.length) await openGmail(profile.emailAddress, undefined, getToken, 'popup', reauth)
          else {
            const throttle = gmailThrottle()
            await fullGmailImport(profile.emailAddress, undefined, getToken, gmailMailbox({ getToken, reauth, throttle }), throttle, limit, 'popup')
          }
        } catch (err) {
          setConnectError(errorText(err, t))
          setProgress(null)
          setConnecting(false)
        }
      }
    : undefined

  /**
   * Load the whole mailbox in the background: list every message id, then fetch
   * only the ones not on the map yet. Progress is saved as it goes, so closing
   * the tab and coming back continues where it stopped.
   */
  const backfill = useCallback(async () => {
    const ref = accountRef.current
    const acc = account
    if (!ref || !acc || ref.complete || syncing) return
    streamRef.current?.abort()
    const ctrl = new AbortController()
    streamRef.current = ctrl
    try {
      if (acc.kind === 'outlook' && ref.outlookToken) {
        const all = await fetchOutlookMetadata(await ref.outlookToken(), { limit: Number.POSITIVE_INFINITY, onProgress: (p) => !ctrl.signal.aborted && setStream({ done: p.done, total: 0, all: true }) })
        if (ctrl.signal.aborted) return
        setMessages(all)
        ref.limit = all.length
      } else {
        setStream({ done: messagesRef.current.length, total: 0, all: true })
        const ids = await listGmailIds(ref.getToken, Number.POSITIVE_INFINITY, { throttle: ref.throttle, signal: ctrl.signal })
        const known = new Set(messagesRef.current.map((m) => m.id).filter((x): x is string => Boolean(x)))
        const missing = ids.filter((id) => !known.has(id))
        const started = Date.now()
        let lastTick = 0
        await fetchGmailMessages(ref.getToken, missing, {
          throttle: ref.throttle,
          signal: ctrl.signal,
          chunkEvery: 3000,
          onProgress: (p) => {
            if (ctrl.signal.aborted) return
            // re-render at most twice a second, not once per message
            if (Date.now() - lastTick < 500 && p.done < missing.length) return
            lastTick = Date.now()
            const rate = p.done / Math.max(1, (Date.now() - started) / 1000)
            setStream({ done: ids.length - missing.length + p.done, total: ids.length, eta: p.done > 30 ? (missing.length - p.done) / rate / 60 : undefined, all: true })
          },
          onChunk: (msgs) => !ctrl.signal.aborted && setMessages((prev) => (prev ? [...prev, ...msgs] : msgs)),
        })
        if (ctrl.signal.aborted) return
        ref.limit = ids.length
      }
      ref.complete = true
      setComplete(true)
      setSource({ kind: 'live', name: acc.kind === 'outlook' ? 'Outlook' : 'Gmail', count: messagesRef.current.length })
      setAccount((a) => (a ? { ...a, syncedAt: Date.now() } : a))
      setNotice(t.account.allLoaded(num(messagesRef.current.length)))
    } catch (err) {
      if ((err as Error).name !== 'AbortError' && !ctrl.signal.aborted) readFailed(err)
    } finally {
      if (streamRef.current === ctrl) {
        streamRef.current = null
        setStream(null)
      }
    }
  }, [account, syncing, readFailed, t])

  // after the first screen of mail (or a cached map and its sync), keep loading the rest
  useEffect(() => {
    if (!account || account.expired || !mailbox || syncing || stream || complete || connecting) return
    if (backfillStarted.current === account.id) return
    const id = setTimeout(() => {
      backfillStarted.current = account.id // only now: a sync that starts first cancels this timer
      void backfill()
    }, 1500)
    return () => clearTimeout(id)
  }, [account, mailbox, syncing, stream, complete, connecting, backfill])

  const loadOlder = () => {
    backfillStarted.current = account?.id ?? null
    void backfill()
  }

  /** Outlook has no list of changes to ask for: read the open mailbox again. */
  const syncOutlook = useCallback(
    async (quiet = false) => {
      const ref = accountRef.current
      if (!ref?.outlookToken) return
      const open = () => accountRef.current === ref
      // a complete mailbox is read in full again; stopping at the old size would count as incomplete and load everything twice
      const limit = ref.complete ? Number.POSITIVE_INFINITY : ref.limit
      setSyncing(true)
      try {
        const msgs = await fetchOutlookMetadata(await ref.outlookToken(), { limit, onProgress: (p) => open() && setStream(Number.isFinite(limit) ? p : { done: p.done, total: 0, all: true }) })
        if (!open()) return
        if (!msgs.length) throw new MailError('empty')
        ref.complete = msgs.length < limit
        if (ref.complete) ref.limit = msgs.length
        setComplete(ref.complete)
        setMessages(msgs)
        setSource({ kind: 'live', name: 'Outlook', count: msgs.length })
        setAccount((a) => (a ? { ...a, syncedAt: Date.now(), expired: false } : a))
        if (!quiet) setNotice(t.account.upToDate)
      } catch (err) {
        if (open()) readFailed(err)
      } finally {
        if (open()) {
          setSyncing(false)
          setStream(null)
        }
      }
    },
    [readFailed, t],
  )

  /** Open an Outlook account: cached map first, then a fresh read in the background. */
  const openOutlook = useCallback(
    async (email: string, name: string | undefined, getToken: TokenSource, known?: CachedAccount | null) => {
      const run = ++openRun.current
      const id = accountId('outlook', email)
      const cached = known ?? (await loadAccount(id))
      if (run !== openRun.current) return
      const box: Mailbox = { ...outlookMailbox(getToken), reauth: () => redirectToMicrosoft(msClientId!, email) }
      const show = (messages: MessageMeta[], limit: number, complete: boolean | undefined, syncedAt: number) =>
        load(messages, { kind: 'live', name: 'Outlook', count: messages.length }, box, {
          account: { id, kind: 'outlook', email, name: name ?? cached?.name, mode: 'server', syncedAt },
          connection: { getToken: async () => getToken(), throttle: new Throttle(30), limit, outlookToken: getToken, complete },
        })
      if (cached?.messages.length) {
        show(cached.messages, cached.limit, cached.complete, cached.syncedAt)
        await syncOutlook(true)
        return
      }
      setResume(null)
      setConnecting(true)
      try {
        const limit = 2000
        const msgs = await fetchOutlookMetadata(await getToken(), { limit, onProgress: (p) => run === openRun.current && setProgress({ label: t.readingOutlook, done: p.done, total: p.total, messages: p.done }) })
        if (run !== openRun.current) return
        if (!msgs.length) throw new MailError('empty')
        const all = msgs.length < limit
        show(msgs, all ? msgs.length : limit, all, Date.now())
      } catch (err) {
        if (run !== openRun.current) return
        setConnectError(errorText(err, t))
        setError(errorText(err, t))
        setProgress(null)
        setConnecting(false)
      }
    },
    [load, syncOutlook, t],
  )

  /** One click: the other account's map opens from this device, then syncs. */
  const switchTo = async (to: AccountRef) => {
    await saveOpen()
    if (to.kind === 'gmail' && googleCfg && !googleCfg.configured) {
      void onGoogle?.(2000, to.email)
      return
    }
    const cached = await loadAccount(to.id)
    if (!cached?.messages.length) {
      closeMap()
      setOpening('map')
    }
    if (to.kind === 'gmail') await openGmail(to.email, undefined, serverTokenSource(to.email), 'server', async () => startGoogleLogin(to.email), cached)
    else if (msClientId) await openOutlook(to.email, undefined, outlookTokens(msClientId, to.email), cached)
    setOpening((o) => (o === 'map' ? null : o))
  }

  /** Log out of the open account only: end its access, erase its mailbox from the device, then open the next account. */
  const logout = async () => {
    if (!account) return
    const gone = account
    const next = accounts.find((a) => a.id !== gone.id && (a.kind === 'outlook' || googleCfg?.configured))
    streamRef.current?.abort()
    accountRef.current = null // nothing may save this mailbox again
    if (gone.kind === 'outlook' && msClientId) await outlookLogout(msClientId, gone.email)
    else if (gone.mode === 'server') await googleLogout(gone.email)
    await deleteAccount(gone.id)
    setSaved((list) => list.filter((a) => a.id !== gone.id))
    if (gone.kind === 'gmail')
      setGoogleCfg((c) => {
        const left = (c?.accounts ?? []).filter((a) => a.email.toLowerCase() !== gone.email.toLowerCase())
        return c && { ...c, signedIn: left.length > 0, email: left[0]?.email ?? null, name: left[0]?.name ?? null, accounts: left }
      })
    if (next) {
      setNotice(t.account.loggedOut(gone.email))
      await switchTo(next)
    } else {
      setOpening(null)
      closeMap()
    }
  }

  const pickProvider = (p: Provider, appPassword = false) => {
    setConnectError(null)
    setWithAppPassword(appPassword)
    setProvider(p)
    if (p.id === 'outlook' && msClientId) prepareOutlook(msClientId)
  }

  const popupRef = useRef<AbortController | null>(null)
  const [popupOpen, setPopupOpen] = useState(false)
  /** Stop waiting for Microsoft's popup; whatever it still sends is ignored. */
  const leavePopup = () => {
    popupRef.current?.abort()
    setPopupOpen(false)
    setConnecting(false)
    setProgress(null)
  }
  const onMicrosoft = msClientId
    ? async () => {
        const ctrl = (popupRef.current = new AbortController())
        setConnectError(null)
        setConnecting(true)
        setPopupOpen(true)
        try {
          const session = await requestOutlookToken(msClientId!, ctrl.signal)
          if (ctrl.signal.aborted) return
          setPopupOpen(false)
          setProgress({ label: t.readingOutlook, done: 0, total: 1, messages: 0 })
          await openOutlook(session.email, session.name, session.getToken)
        } catch (err) {
          if (ctrl.signal.aborted) return
          setConnectError(errorText(err, t))
          leavePopup()
        }
      }
    : undefined
  /** Microsoft's sign-in page in this window, without a popup. */
  const goToMicrosoft = async (email?: string) => {
    leavePopup()
    setConnectError(null)
    setOpening('microsoft')
    try {
      await saveOpen()
      await redirectToMicrosoft(msClientId!, email)
    } catch (err) {
      setOpening(null)
      if (provider) setConnectError(errorText(err, t))
      else setError(errorText(err, t))
    }
  }

  const onImap = (f: ImapForm) =>
    connect((provider && (t.providerName[provider.id] ?? provider.name)) || f.host, async () => {
      setProgress({ label: t.readingHost(f.host), done: 0, total: 1, messages: 0 })
      const opts = { host: f.host, email: f.email, password: f.password, mailbox: f.mailbox }
      const msgs = await fetchViaImap({ ...opts, limit: f.limit })
      return { msgs, box: imapMailbox(opts) }
    })

  // the address bar shows the demo's own link while the demo is open, ready to share
  const inDemo = Boolean(messages) && source.kind === 'demo'
  useEffect(() => {
    if (inDemo) history.replaceState(null, '', `${location.pathname}?demo&lang=${lang}`)
    else if (new URLSearchParams(location.search).has('demo')) history.replaceState(null, '', location.pathname)
  }, [inDemo, lang])

  const screen = inDemo ? 'demo' : messages ? 'map' : opening ? null : 'start'
  useEffect(() => {
    if (screen) countScreen(screen)
  }, [screen])

  // the demo's mail follows the language switcher, without bringing back what was cleaned up
  useEffect(() => {
    if (langRef.current === lang) return
    langRef.current = lang
    if (source.kind === 'demo') setMessages((prev) => prev && translateDemo(prev, lang))
  }, [lang, source])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMulti(new Set())
        setMenu(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // a newly opened sender starts at its top, wherever the list was scrolled to
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    panel.scrollTop = 0 // the sheet scrolls here,
    panel.parentElement!.scrollTop = 0 // the desktop column scrolls its aside
  }, [selected])

  const select = (key: string | null) => {
    setSelected(key)
    setPanelOpen(key !== null)
  }

  const popSender = (key: string, label: string) => {
    setSelected(null)
    setPopping((p) => new Set(p).add(key))
    setTimeout(() => {
      if (mailboxRef.current !== mailbox) return // another account is open now
      setPopping((p) => {
        const n = new Set(p)
        n.delete(key)
        return n
      })
      setCleaned((c) => new Set(c).add(key))
      setToast({ key, label })
    }, 460)
  }
  /** After the provider confirmed an action: update the loaded headers, pop emptied senders. */
  const onApplied = (key: string, label: string, action: MailAction, emails: string[], count: number, ids?: string[]) => {
    setNotice(t.doneAction(action, num(count)))
    // finished after a switch: the other account's mail is not touched, and this one learns of it on its next sync
    if (mailboxRef.current !== mailbox) return
    const removes = action === 'archive' || action === 'trash' || action === 'spam'
    if (ids || !removes) {
      setMessages((prev) => (prev ? applyToMessages(prev, emails, action, ids ? new Set(ids) : undefined) : prev))
      return
    }
    void label
    setSelected((sel) => (sel === key ? null : sel))
    setPopping((p) => new Set(p).add(key))
    setTimeout(() => {
      if (mailboxRef.current !== mailbox) return
      setPopping((p) => {
        const n = new Set(p)
        n.delete(key)
        return n
      })
      setMessages((prev) => (prev ? applyToMessages(prev, emails, action) : prev))
    }, 460)
  }

  const runGroup = async () => {
    if (!groupAction || !mailbox) return
    const { action, keys } = groupAction
    setGroupBusy(true)
    let total = 0
    try {
      for (let i = 0; i < keys.length; i++) {
        const s = all.find((x) => x.key === keys[i])
        if (!s) continue
        setGroupProgress(t.groupWorking(i + 1, keys.length))
        const done = await cleanSender(mailbox, s.emails, action, (d, n) => setGroupProgress(`${t.groupWorking(i + 1, keys.length)} ${t.working(num(d), num(n))}`))
        total += done
        onApplied(s.key, s.label, action, s.emails, done)
      }
      setNotice(t.doneAction(action, num(total)))
      setMulti(new Set())
    } catch (err) {
      setNotice(t.failed(errorText(err, t)))
    } finally {
      setGroupBusy(false)
      setGroupProgress(null)
      setGroupAction(null)
    }
  }

  const undoPop = (key: string) => {
    setCleaned((c) => {
      const n = new Set(c)
      n.delete(key)
      return n
    })
    setToast(null)
  }

  const scoped = useMemo(() => (messages ? inRange(messages, range) : []), [messages, range])
  const all = useMemo(() => aggregate(scoped, groupBy), [scoped, groupBy])
  const summary = useMemo(() => summarize(all), [all])
  const counts = useMemo(() => {
    const c: Record<Category, number> = { bulk: 0, automated: 0, people: 0 }
    for (const s of all) c[s.category]++
    return c
  }, [all])
  const topicCounts = useMemo(() => {
    const c = Object.fromEntries(TOPICS.map((x) => [x, 0])) as Record<Topic, number>
    for (const s of all) for (const x of s.topics) c[x]++
    return c
  }, [all])
  const refTime = useMemo(() => all.reduce((m, s) => Math.max(m, s.last), 0), [all])
  const filtered = useMemo(() => all.filter((s) => cats.has(s.category) && !cleaned.has(s.key) && passes(s, filters, refTime)), [all, cats, cleaned, filters, refTime])
  const gmailTabs = useMemo(() => [...new Set(all.map((s) => s.gmailCategory).filter((x): x is string => Boolean(x)))].sort(), [all])
  const stats = useMemo(() => insights(all.filter((s) => !cleaned.has(s.key)), cleanup), [all, cleaned, cleanup])
  const q = query.trim().toLowerCase()
  const matches = useMemo(
    () => (q ? new Set(filtered.filter((s) => s.label.toLowerCase().includes(q) || s.domain.includes(q) || s.emails.some((e) => e.includes(q))).map((s) => s.key)) : null),
    [filtered, q],
  )
  /** The biggest senders, plus smaller ones the search finds: a match must never be missing from the map. */
  const shown = useMemo(() => {
    const top = filtered.slice(0, topN)
    return matches && q.length > 1 ? [...top, ...filtered.slice(topN).filter((s) => matches.has(s.key)).slice(0, SEARCH_EXTRA)] : top
  }, [filtered, topN, matches, q])
  const candidates = useMemo(() => [...filtered].filter((s) => s.category !== 'people').sort((a, b) => cleanupScore(b) - cleanupScore(a)).filter((s) => cleanupScore(s) > 0.5).slice(0, 12), [filtered])
  const cleanupList = useMemo(() => all.filter((s) => cleanup.has(s.key)), [all, cleanup])
  const selectedSender = selected ? all.find((s) => s.key === selected) ?? null : null

  const toggleCleanup = (key: string) =>
    setCleanup((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const toggleCat = (c: Category) =>
    setCats((prev) => {
      const next = new Set(prev)
      if (next.has(c) && next.size > 1) next.delete(c)
      else next.add(c)
      return next
    })

  const connectDialog = (
    <ConnectDialog
      staySignedIn={Boolean(googleCfg?.configured)}
      provider={provider}
      startWithAppPassword={withAppPassword}
      onClose={() => {
        if (popupOpen) leavePopup()
        if (popupOpen || !connecting) setProvider(null)
      }}
      onImap={onImap}
      onGoogle={onGoogle}
      onMicrosoft={onMicrosoft}
      onMicrosoftHere={popupOpen ? () => void goToMicrosoft() : undefined}
      busy={connecting}
      error={connectError ?? (connecting && progress ? `${progress.label} ${progress.messages ? t.soFar(num(progress.messages)) : ''}` : null)}
    />
  )

  if (opening === 'google' || opening === 'microsoft' || (!messages && (opening || (connecting && !provider)))) {
    return (
      <I18nContext.Provider value={i18n}>
        <OpeningScreen label={t.opening[opening ?? 'map']} progress={progress} onCancel={cancelOpening} />
      </I18nContext.Provider>
    )
  }

  const themeButton = (
    <button type="button" onClick={cycleTheme} aria-label={t.theme} title={`${t.theme}: ${t.themeName[theme]}`} className="press grid size-10 max-lg:size-11 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink">
      {theme === 'system' ? <SunMoon size={17} /> : theme === 'light' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
  if (!messages) {
    return (
      <I18nContext.Provider value={i18n}>
        <ImportScreen
          themeButton={themeButton}
          onFiles={onFiles}
          onDemo={openDemo}
          resume={
            resume
              ? {
                  email: resume.email,
                  count: resume.messages.length,
                  onContinue: () => (resume.kind === 'outlook' ? msClientId && void goToMicrosoft(resume.email) : googleCfg?.configured ? goToGoogle(resume.email) : onGoogle?.(resume.limit, resume.email)),
                  onForget: async () => {
                    await deleteAccount(resume.id)
                    setSaved((list) => list.filter((a) => a.id !== resume.id))
                    setResume(null)
                  },
                }
              : null
          }
          accounts={accounts.filter((a) => a.id !== resume?.id)}
          onAccount={(a) => void switchTo(a)}
          onProvider={pickProvider}
          progress={connecting ? null : progress}
          error={error === 'noSenders' ? t.noSenders : error}
        />
        {connectDialog}
      </I18nContext.Provider>
    )
  }

  const tableRows = q ? filtered.filter((s) => matches?.has(s.key)) : filtered

  const sourceText = source.kind === 'demo' ? t.demoInbox : source.kind === 'file' ? source.name : t.newest(source.name, num(source.count))

  // the toolbar shows these on a desktop; small screens have them inside the menus
  const rangeControl = (
    <div role="radiogroup" aria-label={t.timeRange} className="flex shrink-0 rounded-xl border border-line-strong p-0.5 text-[13px]">
      {RANGES.map((d) => (
        <button key={String(d)} type="button" role="radio" aria-checked={range === d} onClick={() => setRange(d)} className={`press min-h-10 max-lg:min-h-11 max-lg:flex-1 rounded-lg px-2.5 font-medium ${range === d ? 'bg-ink text-surface' : 'text-ink-2 hover:text-ink'}`}>
          {t.ranges[d === null ? 'all' : String(d)]}
        </button>
      ))}
    </div>
  )
  const typeControl = (
    <div role="group" aria-label={t.typeFilter} className="flex shrink-0 gap-1.5 flex-wrap">
      {CATEGORIES.map((c) => {
        const on = cats.has(c)
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            title={t.cat[c].hint}
            onClick={() => toggleCat(c)}
            className={`press inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-[13px] font-medium ${on ? 'border-line-strong bg-surface text-ink' : 'border-dashed border-line text-ink-3 line-through'}`}
          >
            <Dot category={c} size={9} />
            {t.cat[c].label}
            <span className="tabular text-ink-3">{counts[c]}</span>
          </button>
        )
      })}
    </div>
  )
  const topicControl = (className: string) => <TopicControl counts={topicCounts} value={filters.topic} onChange={(topic) => setFilters((f) => ({ ...f, topic }))} className={className} />
  const groupControl = (
    <div role="radiogroup" aria-label={t.groupBy} className="flex rounded-xl border border-line-strong p-0.5 text-[13px]">
      {(['domain', 'sender'] as const).map((g) => (
        <button key={g} type="button" role="radio" aria-checked={groupBy === g} onClick={() => setGroupBy(g)} className={`press min-h-10 max-lg:min-h-11 max-2xl:flex-1 whitespace-nowrap rounded-lg px-3 font-medium ${groupBy === g ? 'bg-ink text-surface' : 'text-ink-2 hover:text-ink'}`}>
          {g === 'domain' ? t.byCompany : t.byAddress}
        </button>
      ))}
    </div>
  )
  const topControl = (
    <label className="flex items-center gap-1.5 max-lg:justify-between max-lg:px-2.5 text-[13px] text-ink-2">
                  {t.show}
                  <select value={topN} onChange={(e) => setTopN(Number(e.target.value))} className="min-h-10 max-lg:min-h-11 rounded-lg border border-line-strong bg-surface px-2 text-[13px] text-ink">
                    <option value={50}>{t.top(50)}</option>
                    <option value={120}>{t.top(120)}</option>
                    <option value={250}>{t.top(250)}</option>
                    <option value={100000}>{t.all}</option>
                  </select>
                </label>
  )
  const section = (label: string, control: ReactNode) => (
    <div className="mb-4 px-2.5">
      <p className="mb-1.5 text-[13px] font-medium">{label}</p>
      {control}
    </div>
  )
  const filterCount = activeFilterCount(filters) + (compact ? Number(range !== null) + Number(cats.size < CATEGORIES.length) : 0)
  const partial = view === 'map' && !q && filtered.length > topN ? t.showing(num(topN), num(filtered.length)) : ''
  const statItems = [
    [t.stats.messages, num(summary.messages)],
    [t.stats.senders, num(summary.senders)],
    [t.stats.lists, pct(summary.bulkShare)],
    [t.stats.unsub, num(summary.unsubscribable)],
    [t.stats.unread, pct(summary.messages ? summary.unread / summary.messages : 0)],
  ]
  const status =
    syncing && !stream ? (
      <span role="status" className="inline-flex items-center gap-1.5 text-accent">
        <span className="inline-block size-2 shrink-0 animate-pulse rounded-full bg-accent" /> {t.account.syncing}
      </span>
    ) : stream ? (
      <span role="status" className="tabular inline-flex items-center gap-1.5 text-accent">
        <span className="inline-block size-2 shrink-0 animate-pulse rounded-full bg-accent" /> {stream.all ? t.account.backfill(num(stream.done), stream.total ? num(stream.total) : '', stream.eta ? minutes(stream.eta) : undefined) : t.loadingMore(num(stream.done), num(stream.total))}
      </span>
    ) : (
      sourceText
    )

  return (
    <I18nContext.Provider value={i18n}>
    <LogosContext.Provider value={logos}>
    <div className="aurora flex h-dvh flex-col overflow-hidden">
      <header className="glass relative z-20 flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-4 py-2 max-sm:gap-x-1.5 max-sm:px-3 sm:px-6 lg:gap-y-3 lg:py-3">
        <div className="flex min-w-0 items-center gap-3 max-sm:gap-2.5">
          <img src="/favicon.svg" alt="" className="size-9 rounded-xl max-sm:size-8" />
          <div className="min-w-0">
            <p className="font-display text-[22px] leading-none max-sm:whitespace-nowrap max-sm:text-[19px] max-sm:rtl:text-[clamp(13px,4vw,16px)]">
              {t.brand.before}
              <em className="text-accent">{t.brand.em}</em>
              {t.brand.after}
            </p>
            <p className="truncate text-[12px] text-ink-3 max-sm:hidden">
              {status}
              {compact && partial && ` · ${partial}`}
            </p>
          </div>
        </div>
        <dl className="tabular hidden gap-6 text-[13px] lg:flex">
          {statItems.map(([k, v]) => (
            <div key={k} className="shrink-0">
              <dt className="text-[11.5px] text-ink-3">{k}</dt>
              <dd className="text-[16px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="ms-auto flex items-center gap-1.5 max-sm:gap-0.5">
          <div className="relative">
            <Button size="sm" variant="ghost" onClick={() => setExportOpen((v) => !v)} aria-expanded={exportOpen} aria-haspopup="dialog" aria-label={t.export}>
              <Download size={16} /> <span className="hidden sm:inline">{t.export}</span> <ChevronDown size={14} className="max-sm:hidden" />
            </Button>
            {exportOpen && (
              <Popover onClose={() => setExportOpen(false)} width="w-80">
                {[
                  { icon: <Sheet size={15} />, label: t.exportItems.csv, hint: cleanupList.length ? t.exportItems.csvCleanup : t.exportItems.csvAll, disabled: false, run: () => download('inbox-senders.csv', toCsv(cleanupList.length ? cleanupList : filtered), 'text/csv;charset=utf-8') },
                  { icon: <Filter size={15} />, label: t.exportItems.gmail, hint: cleanupList.length ? t.exportItems.gmailHint : t.exportItems.needsCleanup, disabled: !cleanupList.length, run: () => download('gmail-filters.xml', toGmailFilters(cleanupList), 'application/xml') },
                  { icon: <FileCode2 size={15} />, label: t.exportItems.sieve, hint: cleanupList.length ? t.exportItems.sieveHint : t.exportItems.needsCleanup, disabled: !cleanupList.length, run: () => download('cleanup.sieve', toSieve(cleanupList)) },
                  { icon: <ImageIcon size={15} />, label: t.exportItems.png, hint: view === 'map' ? t.exportItems.pngHint : t.exportItems.pngNeedsMap, disabled: view !== 'map', run: async () => { if (svgRef.current) download('inbox-bubble-map.png', await svgToPng(svgRef.current)) } },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={item.disabled}
                    onClick={() => {
                      setExportOpen(false)
                      void item.run()
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-start hover:bg-surface-2 disabled:opacity-45 max-lg:py-3"
                  >
                    <span className="mt-0.5 text-accent">{item.icon}</span>
                    <span>
                      <span className="block text-[13.5px] font-medium">{item.label}</span>
                      <span className="block text-[12px] text-ink-3">{item.hint}</span>
                    </span>
                  </button>
                ))}
              </Popover>
            )}
          </div>
          {account ? (
            <AccountMenu
              account={account}
              others={accounts.filter((a) => a.id !== account.id)}
              busy={syncing || Boolean(stream)}
              complete={complete}
              onSync={() => void (account.kind === 'outlook' ? syncOutlook() : syncGmail())}
              onOlder={loadOlder}
              onSignIn={() => void (account.kind === 'outlook' ? goToMicrosoft(account.email) : googleCfg?.configured ? goToGoogle(account.email) : onGoogle?.(2000, account.email))}
              onSwitch={(a) => void switchTo(a)}
              onAdd={(id) => {
                if (id === 'other') void saveOpen().then(closeMap)
                else pickProvider(PROVIDERS.find((p) => p.id === id)!)
              }}
              onLogout={() => void logout()}
            />
          ) : (
            <>
              {inDemo && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t.landing.demoShare}
                  onClick={() => void navigator.clipboard?.writeText(location.href).then(() => setNotice(t.landing.demoCopied), () => {})}
                >
                  <Link2 size={16} /> <span className="max-2xl:sr-only">{t.landing.demoShare}</span>
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={closeMap} title={t.newImportHint}>
                <RotateCcw size={16} /> <span className="max-sm:sr-only">{t.newImport}</span>
              </Button>
            </>
          )}
          <span className="hidden md:inline-flex">
            <InstallButton />
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <LangSwitch />
            {themeButton}
          </span>
          <span className="sm:hidden">
            <Button size="sm" variant="ghost" className="w-11" onClick={() => setMenu(menu === 'more' ? null : 'more')} aria-expanded={menu === 'more'} aria-label={t.more}>
              <Ellipsis size={18} />
            </Button>
            {menu === 'more' && (
              <Popover onClose={() => setMenu(null)}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <LangSwitch />
                  {themeButton}
                </div>
                <div className="mt-3">
                  <InstallButton />
                </div>
              </Popover>
            )}
          </span>
        </div>
        <p className="w-full text-[12px] text-ink-3 sm:hidden [overflow-wrap:anywhere]">
          {status}
          {partial && ` · ${partial}`}
        </p>
      </header>

      <div className="glass relative z-10 flex flex-wrap items-center gap-2 border-b border-line px-4 py-2 sm:px-6 lg:py-2.5">
        <label className="relative flex min-w-0 flex-1 items-center max-md:basis-[calc(100%-120px)] lg:min-w-[180px] lg:max-w-xs">
          <Search size={15} className="pointer-events-none absolute start-3 text-ink-3" />
          <span className="sr-only">{t.searchLabel}</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="min-h-10 w-full rounded-xl border border-line-strong bg-surface-2 ps-9 pe-10 text-[13.5px] max-lg:min-h-11 outline-none focus:border-accent"
          />
          {query && (
            <button type="button" aria-label={t.clearSearch} onClick={() => setQuery('')} className="absolute end-1 grid size-10 max-lg:size-10 place-items-center rounded-lg text-ink-3 hover:text-ink">
              <X size={14} />
            </button>
          )}
        </label>

        {!compact && rangeControl}
        {!compact && typeControl}

        {/* on a desktop the topics fill the free space in front of the buttons */}
        <div className="flex min-w-0 items-center gap-2 max-md:contents max-lg:ms-auto lg:flex-1 lg:basis-[1180px] lg:max-xl:flex-wrap">
          {!compact && topicControl('me-auto min-w-0 overflow-x-auto [scrollbar-width:none] max-xl:basis-full')}
          <div className="ms-auto flex shrink-0 items-center gap-2 max-md:contents">
          <div className="relative max-md:order-2 max-md:flex-1">
            <button type="button" onClick={() => setMenu(menu === 'filters' ? null : 'filters')} aria-expanded={menu === 'filters'} className="press inline-flex min-h-11 max-md:w-full items-center justify-center gap-1.5 rounded-xl border border-line-strong px-3 text-[13px] font-medium hover:border-ink-3">
              <SlidersHorizontal size={15} /> {t.filters}
              {filterCount > 0 && <span className="tabular rounded-full bg-accent px-1.5 text-[11px] text-accent-ink">{filterCount}</span>}
            </button>
            {menu === 'filters' && (
              <FiltersMenu
                filters={filters}
                onChange={setFilters}
                tabs={gmailTabs}
                onClose={() => setMenu(null)}
                active={filterCount}
                onReset={() => {
                  setFilters(NO_FILTERS)
                  if (!compact) return
                  setRange(null)
                  setCats(new Set(CATEGORIES))
                }}
                extra={
                  compact && (
                    <>
                      {section(t.timeRange, rangeControl)}
                      {section(t.typeFilter, typeControl)}
                      {Object.values(topicCounts).some(Boolean) && section(t.topicFilter, topicControl('flex-wrap'))}
                      {section(t.groupBy, groupControl)}
                    </>
                  )
                }
              />
            )}
          </div>
          {view === 'map' && (
            <>
              <div className="relative max-md:order-2 max-md:flex-1">
                <button type="button" onClick={() => setMenu(menu === 'display' ? null : 'display')} aria-expanded={menu === 'display'} className="press inline-flex min-h-11 max-md:w-full items-center justify-center gap-1.5 rounded-xl border border-line-strong px-3 text-[13px] font-medium hover:border-ink-3">
                  <Palette size={15} /> {t.display}
                </button>
                {menu === 'display' && (
                  <DisplayMenu
                    colorBy={colorBy}
                    onColorBy={setColorBy}
                    layout={layout}
                    onLayout={setLayout}
                    logos={logos}
                    onLogos={setLogos}
                    pinned={pinnedCount}
                    onUnpinAll={() => setUnpinToken((n) => n + 1)}
                    onClose={() => setMenu(null)}
                    extra={
                      compact ? (
                        <div className="mb-4">{topControl}</div>
                      ) : (
                        laptop && (
                          <>
                            {section(t.groupBy, groupControl)}
                            <div className="mb-4 px-2.5">{topControl}</div>
                          </>
                        )
                      )
                    }
                  />
                )}
              </div>
              <div className="relative max-md:order-2 max-md:flex-1">
                <button
                  type="button"
                  onClick={() => setMenu(menu === 'select' ? null : 'select')}
                  aria-expanded={menu === 'select'}
                  className={`press inline-flex min-h-11 max-md:w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium ${tool === 'select' || multi.size ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-ink-3'}`}
                >
                  <BoxSelect size={15} /> {t.select}
                  {multi.size ? <span className="tabular rounded-full bg-accent px-1.5 text-[11px] text-accent-ink">{multi.size}</span> : null}
                </button>
                {menu === 'select' && (
                  <SelectMenu
                    tool={tool}
                    onTool={(x) => {
                      setTool(x)
                      setMenu(null)
                    }}
                    onPreset={(preset) => {
                      setMulti(selectPreset(shown, preset))
                      setMenu(null)
                    }}
                    onClear={() => setMulti(new Set())}
                    count={multi.size}
                    onClose={() => setMenu(null)}
                  />
                )}
              </div>
            </>
          )}
          {!compact && (!laptop || view === 'table') && groupControl}
          {!compact && !laptop && view === 'map' && topControl}
          <div role="radiogroup" aria-label={t.view} className="flex shrink-0 rounded-xl max-md:order-1 border border-line-strong p-0.5">
            <button type="button" role="radio" aria-checked={view === 'map'} aria-label={t.mapView} title={t.mapView} onClick={() => setView('map')} className={`press grid size-10 max-lg:h-10 max-lg:w-11 place-items-center rounded-lg ${view === 'map' ? 'bg-ink text-surface' : 'text-ink-2'}`}>
              <MapIcon size={16} />
            </button>
            <button type="button" role="radio" aria-checked={view === 'table'} aria-label={t.tableView} title={t.tableView} onClick={() => setView('table')} className={`press grid size-10 max-lg:h-10 max-lg:w-11 place-items-center rounded-lg ${view === 'table' ? 'bg-ink text-surface' : 'text-ink-2'}`}>
              <Table2 size={16} />
            </button>
          </div>
          </div>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_400px]">
        <main className="relative min-h-0 flex-1 border-line max-lg:mb-14 lg:border-e">
          {view === 'map' ? (
            <>
              <BubbleMap
                key={account?.id}
                senders={shown}
                selected={selected}
                onSelect={select}
                matches={matches}
                popping={popping}
                svgRef={svgRef}
                colorBy={colorBy}
                layout={layout}
                logos={logos}
                multi={multi}
                onMulti={setMulti}
                tool={tool}
                unpinToken={unpinToken}
                onPinned={setPinnedCount}
              />
              <div className={compact ? 'pointer-events-none absolute bottom-0 start-0 flex min-h-14 max-w-[calc(100%-156px)] flex-col justify-center ps-4 text-[11.5px] leading-tight text-ink-2' : 'glass pointer-events-none absolute bottom-3 start-3 max-w-[calc(100%-80px)] rounded-xl border border-line px-3 py-2 text-[11.5px] text-ink-2'}>
                <Legend colorBy={colorBy} />
                <p className="mt-1 hidden text-ink-3 lg:block">{t.mapFooter(layout === 'orbit')}</p>
              </div>
              {multi.size > 0 && (
                <GroupBar
                  count={multi.size}
                  onCleanup={() => {
                    setCleanup((c) => new Set([...c, ...multi]))
                    setTab('cleanup')
                    setMulti(new Set())
                  }}
                  onPop={() => {
                    const keys = [...multi]
                    setMulti(new Set())
                    keys.forEach((k, i) => setTimeout(() => popSender(k, keys.length > 1 ? t.nSenders(keys.length) : (all.find((x) => x.key === k)?.label ?? k)), i * 60))
                  }}
                  onMail={mailbox ? (action) => setGroupAction({ action, keys: [...multi] }) : undefined}
                  onClear={() => setMulti(new Set())}
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 bg-surface">
              <SenderTable senders={tableRows} selected={selected} onSelect={select} cleanup={cleanup} />
            </div>
          )}
          {matches?.size === 0 && (
            <p role="status" className="pointer-events-none absolute inset-x-0 top-1/4 z-10 mx-auto w-fit max-w-[calc(100%-32px)] rounded-2xl border border-line bg-surface-solid px-4 py-2.5 text-center text-[14px] font-medium [overflow-wrap:anywhere] shadow-card">
              {t.noMatch(query.trim())}
            </p>
          )}
          {!compact && view === 'map' && !q && filtered.length > topN && (
            <p className="pointer-events-none absolute end-3 top-3 rounded-lg bg-surface/85 px-2.5 py-1.5 text-[12px] text-ink-3 backdrop-blur">
              {t.showing(num(topN), num(filtered.length))}
            </p>
          )}
        </main>

        <aside
          className={
            compact
              ? `absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-[24px] border-t border-line bg-surface-solid shadow-pop transition-[height] duration-200 ${panelOpen ? 'h-[min(78%,640px)]' : 'h-14'}`
              : 'glass min-h-0 overflow-y-auto p-5'
          }
        >
          {compact && (
            <button type="button" aria-expanded={panelOpen} onClick={() => setPanelOpen((v) => !v)} className="press relative flex min-h-14 shrink-0 items-center gap-2 px-5 pt-1 text-start text-[14px] font-semibold active:scale-100">
              <span aria-hidden className="absolute inset-x-0 top-1.5 mx-auto h-1 w-9 rounded-full bg-line-strong" />
              <span className="min-w-0 flex-1 truncate">
                <bdi>{selectedSender ? selectedSender.label : t.sheetTitle}</bdi>
              </span>
              <ChevronDown size={18} className={`shrink-0 text-ink-3 transition-transform ${panelOpen ? '' : 'rotate-180'}`} />
            </button>
          )}
          <div ref={panelRef} className={compact ? `min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(24px+env(safe-area-inset-bottom))] sm:px-6 ${panelOpen ? '' : 'hidden'}` : ''}>
          {selectedSender ? (
            <SenderDetail
              key={selectedSender.key}
              sender={selectedSender}
              inCleanup={cleanup.has(selectedSender.key)}
              onToggleCleanup={() => toggleCleanup(selectedSender.key)}
              onCleaned={() => popSender(selectedSender.key, selectedSender.label)}
              onBack={() => setSelected(null)}
              refTime={summary.to || Date.now()}
              mailbox={mailbox}
              onApplied={(action, emails, count, ids) => onApplied(selectedSender.key, selectedSender.label, action, emails, count, ids)}
            />
          ) : (
            <>
              {compact && (
                <dl className="tabular mb-4 grid grid-cols-3 gap-x-3 gap-y-2.5 text-[13px] sm:grid-cols-5">
                  {statItems.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[12px] leading-tight text-ink-3">{k}</dt>
                      <dd className="text-[16px] font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <Insights data={stats} cleaned={cleaned.size} onSelect={(x) => setSelected(x.key)} />
              <div role="tablist" aria-label={t.panel} className="mb-4 flex rounded-xl bg-surface-2 p-1 text-[13px]">
                <button type="button" role="tab" aria-selected={tab === 'candidates'} onClick={() => setTab('candidates')} className={`press min-h-10 max-lg:min-h-11 flex-1 rounded-lg font-medium ${tab === 'candidates' ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}>
                  {t.tabPicks}
                </button>
                <button type="button" role="tab" aria-selected={tab === 'cleanup'} onClick={() => setTab('cleanup')} className={`press min-h-10 max-lg:min-h-11 flex-1 rounded-lg font-medium ${tab === 'cleanup' ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}>
                  {t.tabCleanup} {cleanup.size > 0 && <span className="tabular ms-1 rounded-full bg-accent px-1.5 text-[11px] text-accent-ink">{cleanup.size}</span>}
                </button>
              </div>
              {tab === 'candidates' ? (
                <SenderList
                  title={t.picksTitle}
                  icon={<Target size={16} className="text-accent" />}
                  senders={candidates}
                  empty={t.picksEmpty}
                  onSelect={select}
                  cleanup={cleanup}
                  onToggleCleanup={toggleCleanup}
                />
              ) : (
                <SenderList
                  title={t.cleanupTitle}
                  icon={<CleanupIcon size={16} className="text-accent" />}
                  senders={cleanupList}
                  empty={t.cleanupEmpty(<strong>+</strong>)}
                  onSelect={select}
                  cleanup={cleanup}
                  onToggleCleanup={toggleCleanup}
                />
              )}
            </>
          )}
          </div>
        </aside>
      </div>
      {toast && (
        <div role="status" className="enter fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-[13.5px] text-surface shadow-pop">
          <span className="truncate">{t.popped(toast.label)}</span>
          <button type="button" onClick={() => undoPop(toast.key)} className="press inline-flex min-h-10 max-lg:min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-[var(--c-people)] hover:bg-white/10">
            <Undo2 size={14} /> {t.undo}
          </button>
          <button type="button" aria-label={t.dismiss} onClick={() => setToast(null)} className="press grid size-10 max-lg:size-11 shrink-0 place-items-center rounded-lg opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
      {notice && !toast && (
        <div role="status" className="enter fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-[13.5px] text-surface shadow-pop">
          <span>{notice}</span>
          <button type="button" aria-label={t.dismiss} onClick={() => setNotice(null)} className="press grid size-10 max-lg:size-11 shrink-0 place-items-center rounded-lg opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
      <ConfirmAction
        open={groupAction !== null}
        title={groupAction ? t.groupConfirm(groupAction.action, groupAction.keys.length) : ''}
        body={t.groupBody}
        note={groupAction && groupAction.action !== 'read' ? t.confirmPopNote : undefined}
        confirmLabel={groupAction ? t.bulk[groupAction.action] : ''}
        danger={groupAction?.action === 'trash' || groupAction?.action === 'spam'}
        busy={groupBusy}
        progress={groupProgress}
        onConfirm={runGroup}
        onClose={() => setGroupAction(null)}
      />
      {connectDialog}
    </div>
    </LogosContext.Provider>
    </I18nContext.Provider>
  )
}
