# Contributing to LLM-JP-Bench

Thanks for considering a contribution. The maintainers review every pull request. Pull requests that skip the rules below may be closed without merge.

## Before you write code

Open or claim an issue before any non-trivial pull request. A typo or formatting fix in documentation can go straight to a pull request. Anything else — behavior, schema, scoring, UI, dependencies, CI — needs an issue you opened or that a maintainer assigned to you. Say in the issue what you intend to change.

## Pull requests

- One focused change per pull request. Split unrelated edits.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`. Types used here: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`. The subject is imperative and stays on one line.
- Branch names are lowercase: `type/short-description`. Examples: `fix/seed-run-name`, `docs/evaluation-notes`.
- All pull requests need maintainer review before merge. Do not merge your own pull request.

## Checks

There is no test script. From a clean install, run:

```bash
npm install
npm run typecheck
npm run build
npm run lint
```

`npm run typecheck` and `npm run build` must pass. `npm run build` imports `src/db/index.ts`, which throws if `DATABASE_URL` is unset. Set it to a PostgreSQL URL. The build does not connect: pages and route handlers are dynamic.

`npm run lint` must not report new problems. On the current tree it already fails with two `eslint-config-next` errors:

- `src/components/export-buttons.tsx` — `react-hooks/immutability` on `window.location.href`
- `src/context/LanguageContext.tsx` — `react-hooks/set-state-in-effect`

Leave those files alone unless your issue is to fix them. Do not disable rules to hide new findings.

CI (`.github/workflows/ci.yml`) runs `npm run typecheck` and `npm run build` on pull requests and on pushes to `main`. It does not run `npm run lint` while those two errors remain.

## Dependencies and generated code

- Do not add or upgrade a dependency without discussing it in the issue first. Prefer the libraries already in `package.json`.
- Do not commit secrets, credentials, `.env`, API keys, or personal data. Environment variables are documented by name in `.env.example`.
- Do not commit generated dumps or bulk model output that nobody has read. If you used an AI assistant, you still review every line and you can explain the change in the pull request.

## Project notes

Benchmark runs are sandbox simulations. `src/lib/bench/engine.ts` always calls `simulateOutput`. Do not describe a change as live model evaluation unless you also wire the endpoint path and tests for it.

Scoring rules are part of the public contract. A rubric change needs the matching update in `docs/evaluation.md` and a note in the pull request on how existing stored scores should be read.

UI strings go in both `src/i18n/ja.ts` and `src/i18n/en.ts`. `en.ts` is typed as `Record<I18nKey, string>`, so a missing English key fails `npm run typecheck`.
