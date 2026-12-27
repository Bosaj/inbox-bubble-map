# Contributing to Inbox Bubble Map

Thanks for helping build this. The app is live, so the biggest help is a clear bug report, or a fix that comes with a test. The code is proprietary (see `LICENSE`): open an issue and agree on the change before you write it.

## Workflow
1. Branch from `main`: `feat/<short-name>` or `fix/<short-name>`.
2. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`.
3. Open a PR; fill the template; link an issue.

## Rules
- Keep the README's architecture/roadmap sections honest and up to date.
- Put every user-facing string in `src/i18n.tsx` in English, French and Arabic.
- Run `npm run typecheck`, `npm test` and `npm run build` before opening a PR; CI runs the same.
- Write tests for anything correctness-critical.
- Never commit secrets. Use `.env` (git-ignored) and add keys to `.env.example`.
