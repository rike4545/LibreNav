# CONTEXT

Short working state for the next session (person or AI). Read this first, then `README.md`.
Keep it under ~40 lines. Update it at the end of every working session. This repo is public: keep this file technical — no credentials, business plans or private notes.

## Current focus
- Browser-based navigation on OpenStreetMap, with an iOS wrapper in `ios/`. Live on GitHub Pages.

## Decisions locked
- No account, no API keys, no tracking; saved data stays in the browser.

## Verify (run before calling anything done)
```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build
# iOS wrapper (ios/)
xcodebuild -project ios/LibreNav.xcodeproj -scheme LibreNav \
  -sdk iphonesimulator -destination "generic/platform=iOS Simulator" \
  CODE_SIGNING_ALLOWED=NO build
```
Expected: all four npm steps exit 0 (same as `ci.yml`) and `** BUILD SUCCEEDED **`.

## Open questions / deferred
- Issues #13, #16, #17, #18 (community, accessibility, data-service failures, EV range package).
- Open PRs: #50 (validate shared-trip coordinates), #47 (license wording), #48 (Dependabot auto-merge) and dependency bumps (#41, #45, #46, #52–#55).

## Pick up here
Get PR #50 ready for the owner to merge, then work the accessibility audit (issue #16).

_Last updated: 2026-12-06_
