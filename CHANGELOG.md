# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: [SemVer](https://semver.org/).

## [Unreleased]
### Added
- A screen that explains what happened, in the chosen language, when the page breaks. It used to stay blank. *Go to the start page* does not open the last account again by itself.
- The start page explains how the app works, shows the demo map live, says what happens to your mail in plain words, and links to the author's other projects.
- The demo has its own link to share, `/?demo&lang=en` (or `fr`, `ar`). It opens without signing in.
- A *How to use* page (`/guide.html`) with short steps and screenshots in English, French and Arabic.
- The full video tutorial on the *How to use* page, in English, French and Arabic, with a list of its 18 chapters to jump to. It loads only when you play it. The fifth step of that page has its screenshot too.
- Terms of use (`/terms.html`), and a privacy policy that starts with a short summary, lists every cookie and says how to delete your data. Both are drafts, in English, French and Arabic, and follow Moroccan law (law 09-08 for personal data).
- Anonymous counts of how often the start page, the demo and a map are opened (Vercel Web Analytics: no cookies, no addresses, no mail data). Browsers that ask not to be tracked are not counted.
- Topics next to the three types: Shopping, Finance, Travel, Work, Social and Security. They are worked out on the device from the sender and the subject, in English, French and Arabic, and filter the map and the table.
- The demo inbox is dated back from today and its mail is in English, French or Arabic, following the language switcher.

### Changed
- Topic buttons show their names on every laptop, not only on wide screens. To make room below 1536 pixels, *By company / By address* and *Show top…* are in the *Display* menu there. Menus scroll when the window is low.
- Sender names in bubbles are never cut with “…”. A name is written in full, on one line or two, as soon as it fits; zooming in brings out the others.
- The map fills the screen. On phones it used about half of the space; now it follows the shape of the screen and shows all bubbles as large as they fit. *Reset view* goes back to that. Zooming or panning yourself keeps your view.
- The sign-in box is shorter and uses plain words. IMAP, app passwords and Google Takeout are each explained in one line. Google sign-in, for invited testers only, opens from a line below.
- The guide, privacy policy, terms and error page share the app's design: its header with the language and theme switches, its fonts, cards, buttons and footer. Each guide step is a card with numbered actions and its picture, long pages have a table of contents, and a language or theme chosen there is kept in the app.
- Links inside text use the accent colour without the browser's underline. The small window that finishes a Microsoft sign-in has the app's colours and language.
- Start page: the demo is the main button, the light and dark switch is there too, and the footer has a contact link. A wrong address shows a page in English, French and Arabic instead of the host's error.
- The app has a shorter address, https://inboxbubble.vercel.app. The first address leads there, so old links keep working. Signing in again is needed once, because a browser keeps sign-ins per address.
- The demo inbox is believable: each made-up company has its own logo and its own subjects, in the three languages. Its people no longer use addresses at real mail providers.
- People with a Gmail, Outlook or iCloud address get a plain envelope as their badge on the map, because those companies allow their icons only with approval.
- The start page says who can use each way in: Outlook, Gmail with an app password, other IMAP mailboxes and Google Takeout exports are open to everyone; Google sign-in is for invited testers for now. Yahoo, iCloud, GMX, Zoho, Fastmail and AOL are marked *Coming soon*, without a button, until each is tested with a real account.
- Connecting Gmail with an app password now lists the steps. The password is wiped from the form when the dialog closes, and the browser is asked not to save it.
- Logos stay 30 days in the browser (they were asked for again every day), and all addresses of one company share one logo request.
- The offline copy of the app holds only what the app needs: icons and rarely used alphabets are no longer downloaded in advance.
- From 31 March 2027 Gmail is read at 270 messages a minute, because Google then holds every app to 300. The map still appears after the first 100 messages, and long trash jobs keep to the same speed.
- Buttons in the desktop toolbar and panels are at least 40 pixels high.

### Fixed
- Cards and bars of glass blur what is behind them again in Chrome, Edge and Firefox. The card next to a bubble was hard to read over other bubbles.
- Escape closes the Export and account menus too.
- *Install app* also shows on the map and in the phone's menu. The browser offers it once, before those buttons exist, so they missed it.
- Letting go of the lasso no longer opens a sender as well.
- *By company* stays on one line in the table view on laptops.
- The start page shows the official *Sign in with Google* and *Sign in with Microsoft* buttons. Google's was a plain envelope there, and Microsoft's had the app's own colours in the connect dialog.
- The map saved as a picture had empty circles where the logos were.
- Ring labels on the map (last 7 days, last 30 days…) were hidden behind bubbles. They now move to a free spot on their ring.
- **IMAP actions could reach other senders' mail.** IMAP servers match `FROM` as a substring, so cleaning up `an@example.com` also moved mail from `dan@example.com`. The relay now checks the exact address before listing or moving a message.
- **Cleaned-up Outlook senders came back.** Microsoft Graph lists the whole mailbox, Deleted Items included. Deleted, junk, sent, draft and outbox mail no longer counts on the map, in the sender's list or in bulk actions.
- Actions that the provider refused or only partly applied were reported as complete. IMAP refusals now count as not done, throttled requests inside an Outlook batch are retried, and a partial result shows an error and keeps the bubble.
- Outlook lost its sign-in once Microsoft's refresh token expired: `redirect.html` could not load in the hidden frame used for silent renewal. It now has its own headers and is never served from the service-worker cache.
- A fully loaded Outlook mailbox was read twice on every visit. Microsoft's `Retry-After` is now waited out in full.
- Unsubscribe used the oldest link found; it now uses the newest one, and one-click only when that same link supports it. A malformed `mailto:` link no longer breaks the sender panel.
- Google Takeout imports leave out sent mail, drafts, chats, spam and trash, and decode label lists written in other languages. IMAP maps leave out your own address.
- Google sign-in answers with a clear error when Google can't be reached, instead of a server error.
- The map's ring labels, "You" and the page title follow the chosen language.
- Most bubbles had no logo: small bubbles drew nothing, and one sender with thousands of messages shrank all others below that size. Bubbles now start at a readable size, every bubble shows a logo or initials, and people who write from a company address show the company's logo.
- A logo source that timed out was remembered as "no logo" for a week. Now it is asked again.
- On phones and tablets the Filters, Display and Select menus were cut off and part of the toolbar was off-screen. See *Changed*.
- A sender opened from a scrolled list started halfway down.
- Microsoft sign-in failed with a raw `timed_out` code when its popup was blocked, lost or took longer than a minute. It now continues in the same window, a button offers that at any time, and the popup has three minutes.
- Microsoft's sign-in library loads before the button is pressed, so browsers no longer treat its popup as unrequested.
- Error messages never show raw codes or developer text.
- Searching the map found only the 120 biggest senders. Smaller matches now join the map while searching, and a message says when nobody matches.
- After Google sign-in the start page stayed on screen, without any progress, until the first messages were read (7.8 s measured on a first visit). An opening screen now shows until the map appears.
- The first map waits for 100 messages instead of 200, reading starts before the full list is known, and the first 150 reads are no longer held back to 30 per second.
- People who had signed in before could be asked to choose their Google account twice.
- After a deployment the installed app showed the old version for one or more visits. The page now comes from the network, with the stored copy as fallback when offline or after 3 seconds.
- Menus that open from the header let the text behind them show through on a desktop, and the Arabic header took an extra line on phones.
- After signing in to Outlook on Microsoft's page, adding a Gmail account signed in for that tab only, and Google accounts without a saved map were missing from the switcher.
- A mailbox that was left before it had loaded completely did not go on loading on the next visit.
- The connect dialog said the token "stays in this tab"; it stays in the browser.

### Security
- Scripts no longer run inline: the CSP drops `'unsafe-inline'` for scripts and adds `frame-ancestors 'none'`.
- The relay's private-address check covers every IPv6 form that embeds an IPv4 address, documentation ranges, and anything outside global unicast.
- Google's refresh token is revoked in the request body, not in a URL.
- CSV exports neutralise sender names that a spreadsheet would run as a formula.
- Rate-limit counters no longer grow without bound.
- Updated vulnerable dependencies (Vite, undici, parse5, ip-address and others).

### Added
- **Several accounts at once.** Add Gmail and Outlook accounts from the account menu and switch in one click. Each account keeps its own map, logging out ends only the open one, and the start page lists the accounts kept on the device. Google accounts each have their own sealed session cookie; people who are signed in stay signed in.
- An account whose sign-in ended keeps its saved map and offers *Sign in again* in the account menu, for Outlook too.
- Privacy policy in English, French and Arabic (`/privacy.html`), linked from the start screen.
- Link previews (Open Graph image and tags), canonical URL, `robots.txt` and `sitemap.xml`.
- Senders in the table can be opened with the keyboard.
- The Gmail dialog explains what to do when Google blocks the sign-in.
- The Gmail dialog says that Google sign-in is in testing and open to invited testers only, and points everyone else to the demo inbox or Outlook.
- A line on the start page and the privacy page that credits the owners of the names and logos.
- Logos of the mail services on the start screen, bundled with the app (`docs/BRAND-ASSETS.md`).
- Sender logos in the list, the table and the sender panel. Personal addresses show initials and a small provider badge.

### Changed
- New layout below 1024 px: menus and the sender panel are bottom sheets, all controls fit without sideways scrolling, and touch targets are at least 44 px. Tapping next to a small bubble opens it. Works right-to-left.
- "Sign in with Google" follows Google's button guidelines.
- Gmail and Zoho Mail show a plain envelope instead of their logos, whose owners ask for approval first. The names stay as text, and the account menu now names the service of each account.
- `/api/logo` asks Google's icon service first (larger icons) and DuckDuckGo second.
- `package.json` and the README badge now name the proprietary license that `LICENSE` already states.
- The repository checks test real facts (one version, one license, working links, documented environment variables) instead of only that files exist.

## [0.10.1] - 2026-10-17
### Fixed
- The latin Geist and Instrument Serif fonts are preloaded (a small build plugin adds <link rel=preload> tags for the hashed files), so the start screen's headline no longer reflows when the web font arrives (mobile CLS 0.19).

## [0.10.0] - 2026-10-17
### Added
- Installable app (PWA): web manifest, icons (any + maskable + Apple touch), and a service worker that keeps the app shell available offline. Mail, sign-in and the relays always go to the network (`/api/*` and `redirect.html` are excluded from the navigation fallback). An *Install app* button appears when the browser offers it (Chrome, Edge, Android); iPhone users can use Share → Add to Home Screen. (#31)
- Listen to an email: the reader's *Listen* button reads the subject and text aloud (HTML, styles and links stripped). The voice is chosen from the email's own language (Arabic script, otherwise French vs English by common words), with a Stop button. In Arabic, French and English. (#31)

## [0.9.0] - 2026-10-17
### Added
- Whole mailbox, not just the newest 5,000: after the first 2,000 messages appear, the rest loads in the background (every message id is listed, only missing ones are fetched) with a live counter and time estimate. Progress is cached as it goes and resumes on the next visit. *Load all my mail* in the account menu until it is complete. (#29)
- Outlook stays signed in: MSAL keeps its cache in localStorage, the map is cached on the device like Gmail, opens instantly and refreshes in the background; *Log out* clears the Microsoft session and the cache. (#29)
- Microsoft sign-in is on: an Entra ID app in the owner's personal directory (personal and work accounts, single-page app redirects, delegated `Mail.ReadWrite`), with `VITE_MS_CLIENT_ID` set in Vercel. (#22)

### Changed
- The connect dialog only asks how many messages to read for app-password (IMAP) accounts; Google and Microsoft load everything.

## [0.8.0] - 2026-10-11
### Added
- Stay signed in: Gmail sign-in through `/api/google/login` → `/callback` (OAuth code flow with PKCE). The refresh token is sealed (AES-256-GCM, HKDF key) into an httpOnly, Secure, SameSite=Lax cookie; `/api/google/session` hands out short-lived access tokens and logs out (revokes at Google). Nothing is stored on the server. Falls back to the popup sign-in when `GOOGLE_CLIENT_SECRET` is not set. (#27)
- On-device cache (IndexedDB) of the signed-in mailbox: the map opens instantly on return. (#27)
- Incremental sync with the Gmail History API: only new mail, read-state changes, trash and spam since the last visit; a full rebuild when the checkpoint is too old. (#27)
- Account menu: who is signed in, last sync, *Sync now*, *Load 2,000 older messages*, *Log out* (revokes access and erases the cache). A "Welcome back" card resumes a cached account. All in Arabic, French and English. (#27)

### Changed
- The Gmail map only counts received mail (`-in:sent -in:draft -in:chats`), so your own address no longer shows up as a sender.

## [0.7.2] - 2026-10-11
### Fixed
- Opening a sender while a Gmail import was still streaming hit `403 rateLimitExceeded`: the import and the sender panel had separate throttles, so together they went over Gmail's per-user limit. They now share one throttle; clicks jump the queue and the background import slows to make room. The import starts at 30 reads/s and slows down once per burst of rate-limit answers instead of once per failed request. (#25)

## [0.7.1] - 2026-10-11
### Fixed
- Gmail import no longer fails on large mailboxes. Gmail answers `403 rateLimitExceeded` once an app reads more than about 50 messages a second; requests are now paced (40/s), every worker pauses and slows down on a rate-limit answer, and a single message that keeps failing is skipped instead of aborting the import. (#23)
- The map opens after the first ~200 Gmail messages and keeps growing while the rest load, with a live counter in the header. (#23)
- The CSP now allows small font files that the build inlines as `data:` URIs (Arabic subsets were blocked).

## [0.7.0] - 2026-10-11
### Added
- Read mail inside the app: the sender panel lists that sender's newest messages, and a reader shows them in a sandboxed iframe with its own CSP, so remote images, fonts, forms and scripts are blocked. Works for Gmail, Outlook, IMAP and the demo inbox. (#17)
- Act on mail: mark read/unread, archive, trash and report spam per message, per sender or for a whole selection, with confirmations and progress. Emptied senders pop off the map. Gmail uses `batchModify` and `messages.trash`, Outlook uses JSON `$batch` moves, IMAP uses flags and `MOVE` to the special-use Archive / Trash / Junk folders. (#18)
- `POST /api/unsubscribe`: RFC 8058 one-click unsubscribe relay (https on 443 only, DNS-checked and pinned public address, no redirects, rate-limited). Gmail can send the `mailto:` unsubscribe email itself. (#5)
- IMAP relay actions `list`, `ids`, `body` (parsed with postal-mime) and `act`, with separate rate limits for reads and actions. (#18)
- Arabic (right to left, IBM Plex Sans Arabic) and French interface with a language switcher, local number/date formats and error messages mapped from relay codes. (#19)
- Google sign-in switched on: `VITE_GOOGLE_CLIENT_ID` set in Vercel for a Testing-mode Google Auth Platform app. (#20)

### Changed
- Scopes are now `gmail.modify` and `Mail.ReadWrite` (needed for the actions above). Bodies are fetched only when a message is opened.

## [0.6.0] - 2026-10-10
### Added
- Premium redesign: Geist and Instrument Serif type, aurora background, glass panels, glossy 3D bubbles with depth, and company logos on white plates with a monogram fallback. (#12)
- `/api/logo`: same-origin icon proxy. It uses fixed sources (DuckDuckGo, Google), checks type and size, caches for 30 days at the CDN, and never connects to sender hosts. Shared network guards moved to `api/_lib/net.ts`. (#12)
- Colour classes (type, unread rate, last seen, can unsubscribe) with legends, and a filters panel (unsubscribable, unread %, volume, recency, Gmail tab). (#13)
- Free placement: drag to pin anywhere, double-click to release, unpin all; Orbit / Clusters / Free layouts. Multi-select by Shift-click, lasso or presets; group drag; group bar to add to cleanup or pop all. (#14)

### Changed
- The PNG export bakes in computed colours, so colour modes and gradients render correctly in the image.

## [0.4.0] - 2026-10-10
### Added
- Live physics map: a continuous d3-force simulation with idle drift, rendered by direct DOM updates. Drag and fling bubbles, burst-out entrance, hover wobble, and a pop-with-particles animation (with undo) when a sender is cleaned. Pauses in background tabs and respects reduced motion. (#7)
- Connect any provider. Microsoft sign-in for Outlook / Hotmail / Microsoft 365 (MSAL v5 popup, Graph Mail.ReadBasic, paging, header fallback). (#8) An IMAP header relay (`api/imap.ts`) with presets for Gmail, Yahoo, iCloud, AOL, GMX, Zoho, Fastmail and custom servers, plus per-provider app-password steps. (#4)
- Relay hardening: TLS on port 993 only, a public-DNS SSRF guard with a pinned address, same-origin check, body limit, per-IP rate limit and failed-login lockout. No storage or logging.
- Time range filter (30 days / 90 days / 1 year / all), insight tiles, and a 12-month activity chart per sender. (#9)
- Export menu: CSV, Gmail filters (.xml), Sieve rules (.sieve) and the map as a PNG. (#10)

### Changed
- Import screen redesigned around provider tiles; the privacy notice now describes the relay.
- The map toolbar is a single scrollable row on phones.

## [0.3.0] - 2026-10-10
First working release: roadmap milestones v0.1–v0.3.

### Added
- Streaming Google Takeout `.mbox` and `.eml` import in a Web Worker. It reads header blocks only, handles folding, RFC 2047 encoded words and CRLF, and uses constant memory. (#1)
- Optional Gmail import using the `gmail.metadata` scope: Google Identity Services token, paging, 429/5xx retry with backoff, bounded concurrency. Turned on with `VITE_GOOGLE_CLIENT_ID`. (#1)
- Sender aggregation by company (mail subdomains merged) or by address. Senders are sorted into three validated categories: newsletters & promos, automated, people. Sortable table view. (#1)
- Deterministic d3-force bubble map: area ∝ messages, distance ∝ time since last message (log scale, labelled rings), category sectors. Includes zoom/pan, search highlight, top-N cap, tooltips and pop-in animation. (#2)
- Sender detail panel. Unsubscribe actions use `List-Unsubscribe` (https or mailto), "Find in Gmail" opens a search for bulk archive, and "Top cleanup picks" ranks senders by volume × unread × unsubscribable. Cleanup list with CSV export. (#3)
- Fictional demo inbox; light/dark/system theme; responsive layout.
- CI (type-check, 19 tests, build) and Vercel config with a strict Content-Security-Policy.

### Changed
- Replaced the local Python prototype with the client-side web app described in the architecture.

## [0.0.0] - 2026-10-04
### Added
- Initial repository scaffold: README (with architecture, roadmap and an LLM-handoff section), LICENSE, .gitignore, CONTRIBUTING, issue/PR templates, and wiki pages.

[Unreleased]: https://github.com/Bosaj/inbox-bubble-map/compare/v0.10.1...HEAD
[0.10.1]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.10.1
[0.10.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.10.0
[0.9.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.9.0
[0.8.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.8.0
[0.7.2]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.7.2
[0.7.1]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.7.1
[0.7.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.7.0
[0.6.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.6.0
[0.4.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.4.0
[0.3.0]: https://github.com/Bosaj/inbox-bubble-map/releases/tag/v0.3.0
