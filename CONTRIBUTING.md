# Maintaining and reviewing the atlas

This is the architecture atlas repository. It contains documentation, UI, sanitized receipts and selected implementation excerpts. It does not contain a deployable copy of the Mi-Cast application.

## Dependency-free public checks

Use Node.js 22 or newer. From a clean checkout:

```sh
npm run check
npm start
```

Open `http://127.0.0.1:43990`. The ordinary checks read only files in this repository. No accounts, application checkout, private reports, network access or npm install are needed. The optional `npm run check:clean` also needs Git on PATH; it creates a local Git seed/clone under ignored artifacts, checks the tracked file set and runs the same public checks there. It never contacts a remote.

## Optional browser checks

Browser testing is a separate development tool requirement. Install Playwright in a suitable development environment, including its Chromium browser, or provide an existing installation. The atlas has no runtime dependency on Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

Alternatively set `ATLAS_PLAYWRIGHT` to the module/path of an existing Playwright or Playwright Core installation and `ATLAS_CHROME` to a compatible existing Chromium executable (Chrome or Edge). Nothing is installed automatically. `ATLAS_BASE` chooses a running local preview; `test:browser` starts its own local preview when unset. Eight portable browser suites cover the guided tour, plus the original atlas, briefing references, backend, handover, guided walkthrough and hover/motion polish. Guided checks exercise chapter progression, visual choices, handoffs, video close/keyboard behavior, preserved detail, compact text, 320–1600px layouts and reduced motion. The polish suite checks reserved detail-reader placement, hover/pinning, source links, distinct keyboard focus, compact touch summaries, expandable technical details, selected-step visibility and approval-gated animation including pause/replay. Run a focused suite with `npm run test:browser -- --only check-guided-polish-ui.mjs`. The runner requires fresh passing assertion receipts; if a test browser stalls during shutdown, it closes only that spawned test's process tree and records the forced cleanup separately. Phone tests use Chromium touch emulation; they do not certify physical iPhone Safari.

## Guided tour checks

The default opening is the 16-stop guided tour. The portable `check-tour.mjs` validates route handling, publication membership and one-active-visual markup. `npm run test:browser -- --only check-tour-ui.mjs` covers the default opening, all stops, individual services, illustrative interactions, video cleanup, history, return navigation, responsive widths and reduced motion. The existing suites still cover the full atlas. No tour interaction calls a provider or edits media.

## Optional private evidence verification

```sh
npm run verify:private -- /path/to/retained-release-reports
```

This checks original report/media fingerprints against the bundled sanitized extract. It is not part of `npm run check`. Do not add raw private reports, QA identities, auth helpers or application data to the repository.

Inventory and receipt generators require explicit input paths. They never read environment/key files or invoke inference:

```sh
npm run inventory -- /path/to/mi-cast-checkout
npm run inventory:backend -- /path/to/mi-cast-checkout
npm run evidence:briefing -- /path/to/retained-release-reports
node scripts/collect-review-bundle.mjs /path/to/reports /path/to/indexed-app /path/to/fictional-qa-screenshot.jpg
```

The source auditor requires the application's existing TypeScript compiler. Refreshing the source snapshot also requires reviewing curated claims and reconciling the retained release. Never silently relabel old tests as new validation.

Media refresh also needs existing local FFmpeg and FFprobe (or `FFMPEG_PATH` / `FFPROBE_PATH`). `npm run demo:shareable` stream-copies the synthetic QA video without audio and verifies that video packets and the voiced original are unchanged. The voiced file is ignored and excluded from the publication manifest; ordinary public checks require no media tools.

## GitHub reporting setup (explicit target only)

GitHub's built-in private reporting requires a public repository. The separately approved reporting-only repository `williamgchehayeb-collab/mi-cast-atlas` was initially created with three reporting documents, and its reporting setting was read back as enabled on 7 December 2026. The user later authorized the reviewed public atlas package; the application repository remains private. No command below publishes files or changes repository visibility:

```sh
npm run reporting:check -- --repo OWNER/REPOSITORY
npm run reporting:check -- --repo OWNER/REPOSITORY --enable
```

This optional operation needs authenticated GitHub CLI and administrator access to enable. A private target returns an ineligible result without a write. The approved form has been uploaded and byte-verified in the reporting-only repository. Do not create a fake advisory or expose a vulnerability in a public issue. The user’s later publication request authorizes the reviewed atlas push; it does not authorize private application/media publication.

## Changes and review

1. Keep source implementation, reported deployment settings, observed tests and proposed work separate.
2. Supply a source reference or a bounded receipt for factual claims. Examples must use synthetic payloads.
3. Run public checks and the affected browser tests. Inspect desktop and phone screenshots.
4. Update the relevant docs and evidence scope. Do not change the application or user media through this repository.
5. Inspect `publication.json`, the tracked set and asset provenance before any publication. No publish or deploy command is part of these checks.

## CTO presentation checks

Seven dependency-free groups include the pilot-gate, retained-timing and proposed voice-patch receipt checks. The explicitly selected `check-cto-review-ui.mjs` browser suite is excluded from the default six-suite run and expects enabled synthetic local listening fixtures and verifies compact navigation, early product imagery, local audio decoding, evidence scope, pilot disclosures and localhost-only access controls. Run it against an opted-in localhost preview; it makes no provider calls. Private audio is not part of a clean checkout. The default preview must return disabled listening status and 404 for private media. The patch receipt records fixture tests, not a production or full Next server validation.

`check-product-map.mjs` verifies all 20 component assignments, clear logical connection routes, recorded product metadata and every new media hash without dependencies. `npm run test:browser -- --only check-product-map-ui.mjs` tests every map group/path, the actual podcast players and both export formats on desktop/phone Chromium layouts. Recorded source/ASR/account scope and licensing evidence remain in the bundled demo metadata.
