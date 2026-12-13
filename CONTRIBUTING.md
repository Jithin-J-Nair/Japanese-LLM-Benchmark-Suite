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

From a clean install, run:

```bash
npm install
npm run typecheck
npm run lint
npm run test
npm run build
```

`npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` must pass. `npm run build` imports `src/db/index.ts`, which throws if `DATABASE_URL` is unset. Set it to a PostgreSQL URL. The build does not connect: pages and route handlers are dynamic.

`npm run test` runs Vitest unit tests for scoring, the optional judge blend helpers, dataset import parsing, and the sandbox simulator.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, test, and build on pull requests and on pushes to `main`.

## Dependencies and generated code

- Do not add or upgrade a dependency without discussing it in the issue first. Prefer the libraries already in `package.json`.
- Do not commit secrets, credentials, `.env`, API keys, or personal data. Environment variables are documented by name in `.env.example`.
- Do not commit generated dumps or bulk model output that nobody has read. If you used an AI assistant, you still review every line and you can explain the change in the pull request.

## Project notes

Default runs stay in sandbox mode (`simulateOutput`). Endpoint mode (`RunConfig.mode === "endpoint"`) calls `src/lib/bench/adapters.ts` when the model has an endpoint; models without one still simulate. Do not describe a change as live evaluation unless the path you touched is the endpoint path and you tested it with a real server.

Scoring rules are part of the public contract. A rubric change needs the matching update in `docs/evaluation.md`, a Vitest assertion when the behavior is pin-able, and a note in the pull request on how existing stored scores should be read.

Optional judge blend (`judgeWeight` > 0) needs `JUDGE_ENDPOINT` (and usually `JUDGE_API_KEY`). Heuristics remain the default when weight is 0 or the judge call fails.

UI strings go in both `src/i18n/ja.ts` and `src/i18n/en.ts`. `en.ts` is typed as `Record<I18nKey, string>`, so a missing English key fails `npm run typecheck`.
