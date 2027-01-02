# Inbox Bubble Map

> See your email as a living map: you in the centre, every newsletter, service and person that writes to you as a floating bubble. Spot the lists you never open, unsubscribe, and pop them off the map.

[![CI](https://github.com/Bosaj/inbox-bubble-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Bosaj/inbox-bubble-map/actions/workflows/ci.yml)
[![License: proprietary](https://img.shields.io/badge/license-proprietary-555)](LICENSE)
[![Privacy](https://img.shields.io/badge/privacy-no%20server%20storage%2C%20no%20tracking-4a3aa7)](https://inboxbubble.vercel.app/privacy.html)

**Live:** https://inboxbubble.vercel.app · **Demo, no sign-in:** [English](https://inboxbubble.vercel.app/?demo&lang=en), [français](https://inboxbubble.vercel.app/?demo&lang=fr), [العربية](https://inboxbubble.vercel.app/?demo&lang=ar) · [How to use](https://inboxbubble.vercel.app/guide.html) · **Status:** v0.10 — installable, reads emails aloud, Gmail and Outlook stay signed in, your **whole mailbox** loads in the background (newest first), the map opens instantly from this device and only new mail syncs. Read and clean mail from the map, in Arabic, French or English.
**Author:** Oussama Elhadji (`@Bosaj`) <oussousselhadji@gmail.com>.

<p align="center"><img src="docs/map-logos-dark.webp" alt="Premium dark theme: glossy bubbles with company logos (GitHub, LinkedIn, Medium, Booking.com…) and inbox insights" width="820" /></p>
<p align="center">
  <img src="docs/clusters-unread.webp" alt="Clusters layout coloured by unread rate, with a pinned bubble" width="520" />
  &nbsp;
  <img src="docs/connect.webp" alt="Connect Gmail with an app password" width="300" />
</p>

---

## Problem

People lose track of which newsletters and services email them. Bulk-unsubscribe tools show long lists. A living bubble map makes the mess visible at a glance, and popping a bubble when you unsubscribe makes cleaning up feel good.

## How to read the map

| Encoding | Meaning |
|---|---|
| **Bubble size** | number of messages from that sender (area ∝ count) |
| **Distance from "You"** | how long ago they last wrote (log scale; rings at 7 days, 30 days, 1 year) |
| **Colour** | 🟠 newsletters & promos (has `List-Unsubscribe` / `List-Id` / bulk) · 🔵 automated (no-reply, alerts, receipts) · 🟢 people |

Only three colours are used on purpose. In an all-pairs chart like this, three hues are the most that stay distinguishable for every reader, colour-blind included (validated with OKLab ΔE checks). The legend chips double as filters, every bubble has a label or tooltip, and a full **table view** is one click away.

## Connect any inbox

| Provider | How | What is read |
|---|---|---|
| **Gmail** | Google sign-in (`gmail.modify`) or an app password | map, read, archive, trash, spam, mark read, unsubscribe by email |
| **Outlook / Hotmail / Microsoft 365** | Microsoft sign-in (`Mail.ReadWrite`) | map, read, archive, trash, junk, mark read |
| **Other (any IMAP server over SSL)** | app password through the relay | map, read, archive, trash, spam, mark read |
| **Any export** | drop a `.mbox` (Google Takeout, Thunderbird, Apple Mail) or `.eml` | map only (read-only) |
| **Demo** | fictional inbox | — |

Outlook.com switched off IMAP app passwords in September 2024, which is why Outlook uses Microsoft sign-in.

> **Coming soon:** Yahoo, iCloud, GMX, Zoho, Fastmail and AOL are listed without a button until each one has been tested with a real account. The relay itself is tested against GreenMail and Dovecot (`src/lib/imap.e2e.test.ts`).

> **Google sign-in is limited for now.** `gmail.modify` is a restricted scope, and until Google verifies the app only invited test users can sign in with Google. Everyone else can connect Gmail with an app password, or open a Google Takeout export.

## Features

- **Premium look.** Geist and Instrument Serif type, an aurora background, glass panels, and glossy 3D bubbles with depth. Each company bubble carries its **logo** on a white plate. Personal addresses (Gmail, Yahoo, Outlook, iCloud…) get the person's initials with a small provider badge.
- **Logos without leaking who emails you.** Icons load through this site's `/api/logo` proxy (kept 30 days at the CDN and in the browser, fixed icon sources only), so no icon service ever sees your sender list tied to your IP. Logos can be switched off in *Display*.
- **Colour classes.** Colour by type, unread rate (sequential), last seen (sequential) or "can unsubscribe", each with a matching legend.
- **Filters.** Only unsubscribable, minimum unread %, minimum messages, last wrote within, and Gmail tab, with an active-filter count and a reset.
- **Arrange it your way.** Drag a bubble and it stays where you drop it (double-click to release; *Unpin all* in *Display*). Layouts: **Orbit** (recency), **Clusters** (by type) or **Free**.
- **Select and move groups.** Shift/Ctrl-click, lasso (Shift-drag or the *Select* tool), or select all newsletters / automated / people / unsubscribable / never-opened. Dragging any selected bubble moves the whole group. The group bar can add the group to your cleanup list or pop them all.
- **Bubbles that move.** A live d3-force simulation with a gentle idle drift. Drag and fling any bubble and the others make room. Bubbles burst out of "You" on load and pop with particles when you clean a sender up (with undo). Motion pauses in background tabs and respects `prefers-reduced-motion`.
- **Time range.** 30 days, 90 days, 1 year or everything, measured from your newest message.
- **Insights.** Share of mail from lists, list emails per week, senders you never open, top-5 concentration, and how many emails a year your cleanup list will save you.
- **Sender detail.** Messages, unread %, last/first seen, a 12-month activity chart, recent subjects and addresses.
- **Stay signed in.** Gmail sign-in uses the OAuth code flow with PKCE; the refresh token is sealed into an httpOnly cookie in your browser, and the server stores nothing. Next visit the map opens straight away.
- **Several accounts.** Add Gmail and Outlook accounts from the account menu and switch between them in one click. Each account keeps its own map on this device, and logging out ends only the open one. App-password (IMAP) accounts are not kept, because their password is never stored.
- **Your whole mailbox.** The newest 2,000 messages appear in seconds; the rest of the mailbox keeps loading in the background with a live counter and time estimate, saved as it goes, so closing the tab resumes where it stopped. Gmail is paced under its ~50 reads/second limit; Outlook pages through Graph 250 at a time.
- **Instant map, incremental sync.** Headers are cached on this device (IndexedDB). On return only what changed is fetched through the Gmail History API (new mail, read state, trash, spam). *Load older mail* reaches further back. *Log out* revokes Google's grant for that account and erases its cache.
- **Read mail from the map.** The sender panel lists that sender's newest messages. Open one in a reader that blocks remote images and fonts (no tracking pixel ever fires), runs no scripts and opens links in a new tab.
- **Act on it.** Per message: mark read/unread, archive, trash, spam. Per sender or per selection: *Mark all read*, *Archive all*, *Move all to trash*, *Report spam*, with a confirmation that shows the count. Trash stays recoverable; nothing is ever permanently deleted. Emptied senders pop off the map, and if the provider changes only part of the messages the app says so and keeps the bubble.
- **Unsubscribe properly.** One-click RFC 8058 unsubscribe through `/api/unsubscribe` when the sender supports it; otherwise Gmail sends the `mailto:` unsubscribe email for you, or the sender's page opens. *Top cleanup picks* ranks by volume × unread × unsubscribable.
- **Install it like an app.** Add it to your phone's home screen or your desktop (PWA, works offline for the app shell).
- **Listen to an email.** The reader reads the email aloud in its own language (Arabic, French or English voices).
- **Arabic, French, English.** A language switcher on every screen, right-to-left layout and an Arabic typeface for Arabic, and local number and date formats.
- **Exports.** CSV, **Gmail filters** (`.xml`: skip inbox and mark read), **Sieve** rules (Fastmail, Proton, Posteo, cPanel…), and the **map as a PNG**.
- Search, grouping by company or address, zoom/pan, light/dark/system theme, responsive layout, strict CSP.

## Privacy

- The map is built from headers only: From, Date, Subject, List-Unsubscribe(-Post), List-Id, Precedence and read state. A message body is fetched only when you open that message, and your mailbox changes only after you confirm an action.
- Gmail stays signed in through `/api/google/*`: the code exchange runs on the server with PKCE, and the refresh token is sealed with AES-256-GCM into an httpOnly, Secure, SameSite=Lax cookie scoped to `/api/google`. The browser only receives short-lived access tokens and calls the Gmail API directly. Nothing is stored server-side. Without `GOOGLE_CLIENT_SECRET` the app falls back to the popup sign-in for the current tab.
- Gmail and Outlook headers are cached on this device in IndexedDB so the map opens instantly. *Log out* deletes the cache and, for Google, revokes access. Microsoft tokens live in the browser's localStorage (MSAL). Imported files and IMAP connections are not cached.
- Browsers can't open IMAP connections, so app-password providers go through `/api/imap`, a Vercel Function. Per request it connects over TLS, does one thing (read headers, list a sender, open one message, or apply one confirmed action), returns and disconnects. IMAP servers match senders as substrings, so the relay checks the exact address before a message is listed or moved. Your password stays in the tab and is sent with each request; the relay **never stores or logs** credentials or mail.
- **Relay hardening.** Port 993/TLS only; public hostnames only (DNS checked, private ranges refused, connection pinned to the checked address); same-origin requests only; 64 KB body limit; strict validation of sender lists and message ids; separate rate limits for full reads and for actions, plus a lockout after failed logins (kept in the memory of each warm instance, so add a Vercel Firewall rule on `/api` for a global limit); `Cache-Control: no-store`. Trash and archive use the account's special-use folders (RFC 6154); nothing is expunged.
- **One-click unsubscribe relay** (`/api/unsubscribe`): POSTs only the standard `List-Unsubscribe=One-Click` body to an https URL from your own headers, on port 443, to a public address it checked and pinned. No cookies, no referrer, no redirects followed, 8-second timeout, rate-limited, nothing logged.
- **Reading mail.** HTML is shown in a sandboxed iframe (no scripts, no same-origin) with its own CSP (`default-src 'none'; img-src data: cid:`), so remote images, fonts and forms are blocked.
- No tracking cookies. Vercel Web Analytics counts how often the start page, the demo and a map are opened: no cookies, fixed page names only, and nothing for browsers that send Do Not Track or Global Privacy Control (`src/lib/stats.ts`). The only cookies are Microsoft's sign-in library key, one sealed session per signed-in Google account (up to 180 days, eight accounts at most) and a 10-minute one during sign-in. The language and theme are kept in localStorage.
- Unsubscribe links come from the emails and open only when you click them. Only web (`http:`/`https:`) and `mailto:` links are accepted, and one-click requests go to `https:` only. The newest message's link wins, because older ones expire.
- The full policy, in English, French and Arabic, is at [`/privacy.html`](https://inboxbubble.vercel.app/privacy.html).
- **Company logos** are requested from this site (`/api/logo?d=domain`), which fetches them from fixed icon services and caches them. Your browser never contacts an icon service, and the proxy never connects to the sender's own server, so it can't be used for SSRF. People and personal addresses never get logo requests.

## Architecture

```
api/imap.ts             IMAP relay (Vercel Function): headers / list / ids / body (postal-mime) / act; SSRF guard, rate limits, imapflow
api/unsubscribe.ts      RFC 8058 one-click unsubscribe relay (https only, pinned address, no redirects)
api/google/*.ts         stay-signed-in Google OAuth: login (PKCE), callback, session (token / log out)
api/_lib/session.ts     AES-256-GCM sealed cookies, origin checks
api/logo.ts             company icon proxy (fixed sources, type/size checks, 30-day CDN cache)
api/_lib/net.ts         shared hostname / private-address guards (not a route)
api/_lib/rate.ts        per-instance rate-limit counters
src/lib/topics.ts       topics (shopping, finance, travel…) from the sender and the subject, in three languages
src/lib/display.ts      colour modes, filters, selection presets, logo domains, initials
src/lib/headers.ts      RFC 2047 decoding, From / List-Unsubscribe / Date parsing
src/lib/mbox.ts         streaming mbox reader (header blocks only, folding, CRLF)
src/lib/parse.worker.ts Web Worker: File.stream() → parser, progress events
src/lib/store.ts        IndexedDB cache of a signed-in mailbox (memory fallback)
src/lib/account.ts      client for the server session (status, tokens, log out)
src/lib/mailbox.ts      Mailbox interface, reader document (sandbox + CSP), demo mailbox, map updates after actions
src/lib/gmail.ts        Gmail API client (GIS token, paging, retry), read bodies, batchModify / trash / send
src/lib/outlook.ts      Microsoft Graph client (MSAL v5, silent refresh), read bodies, JSON $batch moves
src/lib/providers.ts    provider presets + IMAP relay client and mailbox
src/i18n.tsx            English, French and Arabic strings, plural rules, locale formats
src/lib/aggregate.ts    grouping, categories, months, insights, CSV / Gmail filters / Sieve
guide, privacy, terms, 404 (.html)  pages outside the app; drawn at build time by src/pages with the app’s own header, footer and styles
redirect.html           Microsoft sign-in bridge; has its own headers in vercel.json (framed by the app, no COOP)
src/lib/layout.ts       scales + shared d3-force setup (static layout for tests and first frame)
src/components/         BubbleMap (physics, pins, lasso, group drag), MapControls, MailUI (messages, reader, bulk actions, unsubscribe), LangSwitch, ConnectDialog, Insights…
```

135 Vitest tests cover colour modes, filters, selection presets, the logo proxy, header decoding, chunk-independent mbox parsing, aggregation and insights, exports, the layout, the Gmail and Graph clients (paging, retries, body decoding, batchModify / trash / $batch moves, throttled batch items, skipped folders, expired tokens), the IMAP relay (validation, SSRF, rate limits, origin check, special-use folders, exact senders, refused moves), the unsubscribe relay (URL checks, pinning, private targets, origin, rate limit), the reader CSP, the response headers in `vercel.json`, the demo mailbox, translations (every key in all three languages) and the app flows (read a message, archive a sender, switch to Arabic). `GREENMAIL=1 npm test` also runs the relay's real imapflow code (list, open, mark read, move to Trash/Archive) against a local GreenMail IMAP server, and `DOVECOT=1` checks sender matching against Dovecot (the Docker commands are at the top of `src/lib/imap.e2e.test.ts`).

## Getting started

Needs Node.js 24 (what CI and Vercel use).

```bash
npm install
npm run dev        # http://localhost:5173 (the dev server also serves /api/*)
npm test
npm run build
```

Optional sign-ins: copy `.env.example` to `.env` and set `VITE_GOOGLE_CLIENT_ID` and/or `VITE_MS_CLIENT_ID`. Every step is in that file. Without them, Gmail still works through an app password, and Outlook users are guided to an `.mbox` export.

## Roadmap

- [x] v0.1 — sender aggregation table, mbox import + Gmail metadata connect — [#1](https://github.com/Bosaj/inbox-bubble-map/issues/1)
- [x] v0.2 — force-directed bubble graph — [#2](https://github.com/Bosaj/inbox-bubble-map/issues/2)
- [x] v0.3 — unsubscribe links, Gmail search for bulk archive, cleanup list + CSV — [#3](https://github.com/Bosaj/inbox-bubble-map/issues/3)
- [x] v0.4 — live physics, any provider (IMAP relay + Outlook), insights, filter exports — [#4](https://github.com/Bosaj/inbox-bubble-map/issues/4), [#7](https://github.com/Bosaj/inbox-bubble-map/issues/7)–[#10](https://github.com/Bosaj/inbox-bubble-map/issues/10)
- [x] v0.6 — premium design with company logos, colour classes and filters, free placement and group selection — [#12](https://github.com/Bosaj/inbox-bubble-map/issues/12)–[#14](https://github.com/Bosaj/inbox-bubble-map/issues/14)
- [x] v0.7 — read and act on mail (archive, trash, spam, mark read, bulk clean), one-click unsubscribe, Arabic and French, Google sign-in on — [#5](https://github.com/Bosaj/inbox-bubble-map/issues/5), [#17](https://github.com/Bosaj/inbox-bubble-map/issues/17)–[#20](https://github.com/Bosaj/inbox-bubble-map/issues/20)
- [x] v0.8 — stay signed in (server OAuth + sealed cookie), on-device cache, incremental Gmail sync, account menu with log out — [#27](https://github.com/Bosaj/inbox-bubble-map/issues/27)
- [x] v0.9 — whole-mailbox backfill, Outlook stays signed in (MSAL localStorage) with the same cache and account menu, Microsoft sign-in switched on — [#22](https://github.com/Bosaj/inbox-bubble-map/issues/22), [#29](https://github.com/Bosaj/inbox-bubble-map/issues/29)
- [x] v0.10 — installable app (PWA), listen to an email, preloaded fonts — [#31](https://github.com/Bosaj/inbox-bubble-map/issues/31)
- [ ] Next — Google verification for public (non-test) Gmail users (Testing-mode refresh tokens last 7 days)

---

## For LLM agents & contributors continuing this project

- Keep the client-side paths client-side. The relays must stay stateless: no storage, no logs of credentials, URLs or mail.
- Scopes are `gmail.modify` and `Mail.ReadWrite` because the app archives, trashes and marks mail. Fetch a body only when the user opens that message, change mail only after a confirmation, and never delete permanently.
- Every user-facing string lives in `src/i18n.tsx` in all three languages; the translation test fails if a key is missing. `privacy.html` and `terms.html` hold the three languages themselves: update it when data handling changes.
- Don't add categorical colours to the map: three categories are the validated maximum for this chart form. Sequential modes use a single hue, light to dark.
- An action counts as done only when the provider confirmed every message (`actOnAll`). Never remove a sender from the map on a partial result.
- Don't serve `redirect.html` with COOP, `X-Frame-Options: DENY` or from the service worker: Microsoft's silent token renewal loads it in a hidden frame.
- Parser or relay changes need tests (`src/lib/lib.test.ts`, `src/lib/v04.test.ts`, `src/lib/v11.test.ts`).

**Ground rules:** keep this README in sync with reality; write tests for anything correctness-critical; never commit secrets; follow Conventional Commits (see `CONTRIBUTING.md`).

## 📄 License
**Proprietary & Commercial Software License** — All Rights Reserved © 2026 Oussama Elhadji (`@Bosaj`) <[oussousselhadji@gmail.com](mailto:oussousselhadji@gmail.com)>.

Unauthorized copying, distribution, resale, or reverse engineering is strictly prohibited. See [LICENSE](LICENSE) for full legal terms.
