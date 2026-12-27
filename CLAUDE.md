# Handball Mega Spiel

Handball action game for children aged 7 to 10. iPhone, landscape. The goal is in `docs/goal.md`.

## Verify every change

    npm ci
    npm test

## Rules

- `docs/architecture.md` is the contract between the parts. Change it together with the code.
- `src/sim` has no DOM, no `Math.random` and no clock. The same seed gives the same match.
- A new feature needs a test. A bug fix needs a test that fails before the fix.
- Raise the version for every release: `npm version minor --no-git-tag-version`. The menu shows it.
- `dist/` is generated. Do not edit it.
- Documentation, comments and commit messages are in English. Commits may credit Claude, but never contain session links.
- Every text needs German and English in `src/shared/i18n.js`. Short words. German uses "du".
- No remote resources, no ads, no tracking, no accounts. The players are children.
- three.js stays at r128. The code uses its old colour handling.
