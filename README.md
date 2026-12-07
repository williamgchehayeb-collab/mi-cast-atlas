# Mi-Cast System Atlas

An interactive architecture atlas for technical review, separate from the deployable Mi-Cast application. The app and recordings remain untouched. The repository contains sanitized receipts, four selected source excerpts, archived screenshots and a silent derivative of one synthetic QA export; no service credentials, customer accounts, user media, private transcripts or environment files are bundled. Evaluation-only reuse terms are in LICENSE.

**Hosted review:** https://williamgchehayeb-collab.github.io/mi-cast-atlas/

The site is hosted by GitHub Pages and stays available while the author’s PC is off. The opening now plays the actual Mi-Cast arrival animation. A real, publicly listed CC BY 3.0 podcast excerpt replaces the synthetic product placeholders, with source credit and demonstration scope beside the players. The historical QA video stays silent; private local listening files are not uploaded.

## Real product demonstration and connected backend map

The guide follows a two-minute excerpt of **N1 Fitness Podcast 131 · Becoming a Critical Thinker**, by Marcus Sidhu – N1Fitness. It shows the raw input, local automatic transcript, candidate-review screen, approved cut, Mi-Cast editor playback and both native 1080p exports with the original conversation. It processed an excerpt, not the entire 62-minute episode. See [asset provenance](ASSET-PROVENANCE.md) for attribution, changes and the source page’s pending license-review flag.

The recorded test used the current public frontend with all account/data API requests redirected to a disposable local backend. Cached faster-whisper small.en handled transcription. Across the two evaluation passes, 15 model requests were verified zero-price with a zero-price provider cap; no production cloud writes or paid speech/generation calls occurred. Both native outputs preserve the original conversation; audio correlation with the source passage is approximately 0.99994. The input file’s SHA-256 stayed unchanged. This is a captured functional demonstration, not a production latency, speaker-identification or cloud-isolation benchmark.

**Backend map** is visible in the guide header and has its own stop. Nine connected groups contain all 20 indexed components. Select Upload, Transcribe, Find clips, Edit, Export or Recover to highlight the handoffs; click a group for its role, scope and source links. Reveal all component names when needed. The 13 logical handoffs emphasize the end-to-end route; the original full component map retains all 27 indexed connections. The browser, server and storage stops show recorded UI, sanitized request responses and file fingerprints rather than icon placeholders. No replay control calls a provider.

## Open locally

Requires Node.js 22 or newer. There are **no packages to install**.

```sh
npm start
```

Open **http://127.0.0.1:43990**. The server binds only to the local machine. Set `ATLAS_PORT` to use another port. Keep the local server running while viewing the site.

Run `npm run check` from a fresh checkout without installing packages or supplying private files. `npm run check:clean` creates and validates an isolated local Git checkout with no remote. Optional browser tests have separate tooling requirements, documented in [CONTRIBUTING.md](CONTRIBUTING.md).

## CTO review path

The opening is a quiet, 16-stop guide: one concept, one visual and one short explanation at a time. **Next / Back** move at the reader’s pace; **Choose a stop** opens an optional outline. The experience, browser/server/cloud split, connected services, evidence and pilot brief each have their own stop. Nothing advances automatically.

**Explore freely** opens the complete atlas, including its original five-chapter briefing and all eight technical areas. **Guide** returns to the reader’s last stop. Existing expert deep links still open directly. Guide links such as `#tour?stop=server` survive reload and browser history. Optional details start closed, and motion respects reduced-motion settings.

Evidence shows three observed UI-stage intervals from each retained QA run. The method disclosure states the workload, offline speech/local ASR scope, missing hardware identity and one-run sample size. Representative podcast cost, response distributions, concurrency and real-phone baselines stay pending. No new performance or cost claim is inferred from the 780 application checks.

The final chapter includes four pilot gates with proposed responsibility, experiments and pass criteria, followed by one bounded technical request: help define a representative-device benchmark for browser transcription and native export. It does not imply Dell participation, hardware access or accelerator support. Basic sanitized diagnostics and budget/failure checks belong before a pilot.

### Optional local listening

The shareable package keeps its silent QA fixture. An operator can explicitly enable a separate localhost-only listening view with `ATLAS_LOCAL_REVIEW=1` plus absolute `ATLAS_REVIEW_CONVERSATION` and `ATLAS_REVIEW_EXPORT` paths to authorized synthetic QA files. No private media path is bundled or returned to the browser. Both files must be regular MP4/WebM files of at most 64 MiB. The server stays bound to localhost and denies cross-site, mismatched-origin and unexpected-host private-media requests.

With that opt-in, Product offers **Conversation with sound** and **Finished clip with sound** from the same retained QA journey. They are separate saved artifacts, not one continuous screen recording. Audio redistribution rights remain unverified; the audio is excluded from publication manifests and clean checkouts. Default startup disables private playback. The original source and exports are read without modification.

### Voice-request hardening proposal

`proposals/voice-request-cap.patch` adds an 8 KiB streaming byte cap before parsing the voice JSON, using the existing request-body helper. `data/voice-cap-proof.json` records 12 isolated tests with stubbed authentication/synthesis and zero provider calls. Its source fingerprint matches the indexed handler. The patch is not applied to that application snapshot or deployed. These fixture tests do not establish global budgets, production tenant isolation or a Next server integration result.

## Guided visual walkthrough

Within **Explore freely → CTO briefing**, the original five chapters remain available. Use **Next / Back** or the numbered chapter strip. Each starts with an explanation and an interactive visual:

- **The product:** six selectable stages with actual archived application screenshots.
- **The architecture:** six choices, each with a visual flow and a short tradeoff.
- **The data flow:** four workloads; select a compute boundary or follow individual data handoffs.
- **The evidence:** inspect both output formats, original integrity and the five remaining validation gaps. The silent QA clip opens in a focused player.
- **What comes next:** select the current alpha, validation or conditional scaling phase; reveal each completion gate as needed.

The **Technical reference** disclosure in each chapter retains the full explanations, source links, screenshots, measurements and evidence. Hover over a card for system details; click to pin them open. Keyboard focus also reveals details, Enter pins them and Escape closes them. On phones, tap to open a readable detail sheet. Implementation links open the corresponding source record.

Details occupy a reserved reader column on wide screens and an inline reader on smaller desktops, keeping headings and diagrams unobstructed. Phones open a compact summary with expandable technical details and keep the selected step visible. Keyboard focus uses a dashed outline; the inspected step uses a blue fill. Cost quotes use a receipt icon.

Directional light trails and timed icon highlights illustrate the flow. Approval and experimental-generation illustrations stop at the approval gate until **Confirm in demo** is clicked; **Replay illustration** starts again. These buttons control the illustration only. Motion starts unless reduced motion is requested, and **Pause motion** stops it. Motion never advances sections or makes a model request. Larger, darker text and shorter phone navigation labels improve readability. Deep links, search and the complete atlas navigation remain available.

## Explore the full atlas

- **CTO briefing (start here):** five sections covering product purpose and a six-step demonstrated journey, six architecture decisions with tradeoffs, four compute/data scenarios, bounded release evidence and a three-stage production roadmap. Every proposed milestone has a validation gate. The retained QA video is synthetic test material, not customer footage or a product-quality showcase.
- **System overview:** start with the six-stage recording/upload → transcription → approval → editing → preview → export workflow, or switch to all 20 components. The complete system has five purpose groups: workspace/access, recording/conversation, media/recovery, clips/visuals and preview/delivery. Each card still identifies its runtime. Filter to one group or select a component to reveal only its direct connections; journey traces show relevant relationships. The map starts at full width; selecting a component opens a short summary. Expand technical details for implementation/source references, or hide the panel to reclaim the space. On phones, groups stack vertically inside a scrollable board. Zoom and full-screen remain available.
- **User journeys:** recording/live co-host, upload/recovery, clip approval/edit/export, optional backgrounds and interruptions.
- **API explorer:** nine source-reviewed critical contracts with access, limits, retry/failure behavior and fictional examples, plus all 32 indexed routes. This is documentation, not a live API client.
- **Backend & APIs:** 22 named integrations/engines, including OpenRouter, Google Gemini, ElevenLabs, Anthropic, OpenAI, fal, experimental Gemini Omni Flash, Supabase Auth/database/storage, Render, Resend, Commons, NASA, Mixkit and the local/browser paths. Inspect inputs, outputs, endpoints, credential ownership, costs, fallback behaviour, internal routes and source references. Includes request-flow diagrams, observed public model/capability values, source defaults and a classified external-host audit.
- **Data & security:** media lifecycle, SQL declarations, identity boundaries, a threat/control/residual-risk table and configuration **names only**.
- **Source inventory:** modules, screens, migrations and operations scripts. Search static imports/exports and inspect file fingerprints.
- **Runtime & readiness:** deployment/build flow, browser/server/cloud/worker boundaries, dependencies, source coverage and explicitly dated release evidence.

Use **Ctrl K** (or **/**) to search. Source references open the matching metadata record. The download icon exports a sanitized architecture JSON snapshot. The page can also be printed.

Briefing tabs, decisions, compute scenarios, screenshot selection, backend views/service contracts, data tabs and critical API contracts have shareable URL state. For example: `/#briefing?tab=evidence`, `/#providers?tab=models`, `/#api?contract=voice`. Phone tables show a scroll cue and can receive keyboard focus when wider than the viewport.

## Accuracy and scope

The site represents the code snapshot identified in `data/inventory.json`. It is **not a live health, credit, billing or production-configuration monitor**. Optional provider/worker implementations do not imply those services are deployed. Source model identifiers and package ranges are not independently verified current offers.

The metadata inventory covers `src/**`, scripts, SQL migrations, designed screens and the public app shell. Four exact, fingerprinted source excerpts are separately included in `data/review-bundle.json`; the remaining source index is metadata. Dependencies, vendor assets, generated bundles, private fixtures/runtime data and environment files are excluded. Extraction does not resolve every dynamic import or endpoint. SQL columns show recognized base declarations, not an introspected production schema. Diagram connections are major relationships, not a full call graph.

Retained release evidence is labelled as prior verification. A physically interrupted iPhone was not tested in that release. No universal first-preview or voice latency guarantee is implied. The evidence section separates source-backed design, retained measurements, current documentation and proposed validation. The stage timings are single UI-run observations, not isolated provider latencies or performance percentiles. Zero-price QA requests do not establish representative podcast costs. No Dell hardware, accelerator or NPU performance is claimed.

The provider display name is **Gemini Omni Flash**, verified against [Google's model documentation](https://aistudio.google.com/docs/models/gemini-omni-flash) on 7 December 2026, model `gemini-omni-1.2-flash`. The Mi-Cast integration remains experimental; this documentation check did not generate video, validate prices or retest identity preservation. Internal `omni` route and configuration identifiers are preserved.

`data/briefing-evidence.json` contains bounded retained measurements. `data/review-bundle.json` contains all 780 recorded application case titles, commands, scope, source revision and display categories. `data/atlas-validation.json` records the separate local atlas checks. Original private reports are omitted; their hashes alone do not let an outsider rerun application tests. Public checks validate the bundled contracts, receipts and media hashes. Optional `npm run verify:private -- /path/to/reports` verifies the original private evidence locally. See CONTRIBUTING.md for explicit generator arguments.

## Refresh the inventory

```sh
node scripts/inventory.mjs "C:/path/to/mi-cast-checkout"
npm run check
```

The generator reads only explicitly scoped source files and `package.json`, records Git HEAD, extracts metadata and hashes, and writes `data/inventory.json`. It never loads `.env` or executes application/provider code. After an inventory refresh, review curated explanations in `architecture.js` against changed source. Automatically extracted names do not guarantee the explanations are still current.

## Repository preparation

`publication.json` lists the exact site and prospective repository file sets. The user authorized publishing the reviewed atlas source and approved silent assets to the existing public repository and GitHub Pages on 7 December 2026. Work notes/artifacts and the voiced QA export are excluded. Use the listed set for any later handover; do not copy the whole working folder. [PUBLICATION.md](PUBLICATION.md), [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md), LICENSE and [ASSET-PROVENANCE.md](ASSET-PROVENANCE.md) define the boundaries. The candidate video has no audio because Windows voice-output redistribution was not established.

The [GitHub repository](https://github.com/williamgchehayeb-collab/mi-cast-atlas) was first created with three security-reporting documents. Private reporting was enabled and read back as enabled on 7 December 2026. The later explicit publication request authorizes the reviewed atlas package; raw private media and the Mi-Cast application are excluded; the separately approved finished Omni sample is explicitly listed. The existing application repository remains private. See SECURITY.md for the private reporting route.

The page uses bundled same-origin assets and system fonts; it makes no provider or cross-origin requests. It uses no analytics, paid model calls or external JS/CDN runtime. GitHub Pages serves the listed site files from the gh-pages branch. The included local server uses an allowlist to avoid serving scripts, work notes or review artifacts.

## Backend evidence

`backend.js` contains curated source-backed integration contracts. `data/backend-audit.json` indexes quoted HTTP(S) host references and source model defaults; SDK/computed destinations are documented by the curated contracts. References are classified so licence URLs, setup links, SVG namespaces, local/QA addresses and legacy origins are not presented as production APIs.

`data/public-status.json` is a dated, allowlisted snapshot of public capability endpoints. It reports names/booleans only. A capability flag is not an end-to-end test; an unavailable provider probe remains unknown. Models routed through OpenRouter do not establish a direct provider API connection. Source defaults and experimental identifiers are not independently verified current product offers. No credentials, recordings, account records, balances or private deployment settings were read.

Optional refresh commands (the generated JSON is already included for viewing):

```sh
node scripts/backend-inventory.mjs "C:/path/to/mi-cast-checkout"
node scripts/collect-public-status.mjs
```

The source auditor uses the TypeScript compiler already installed in the Mi-Cast checkout to inspect string/template literals without executing application code. The public-status collector makes only GET capability/version requests; it never generates voice/video or invokes a model. The atlas browser itself reads only the bundled snapshot files.


## Editing-style review

At `#tour?stop=edit`, Visual Storytelling and IRL visual editor are labelled **Refining**, and the Gemini Omni Flash panel **Experimental**. The same public-podcast cut shows Clean clips, three illustrated moments, and two sequences of three climate-topic photographs. Both native formats retain the original conversation. Matching is still being refined; camera remains where no complete photo sequence passed. These outputs demonstrate a pending local engine revision, not a new production-app deployment.

The Omni panel replays the owner-approved finished 10-second silent webcam test from28November. It uses separate footage and makes no generation request. The raw webcam original and full recordings stay private; source/result comparison is localhost-only. A later circuit-light request returnedHTTP429 and is documented separately, not claimed as this successful saved sample.
