# Local handover and publication boundary

Current authorization: on 7 December 2026 the user requested publishing the reviewed atlas on GitHub so it remains viewable with their PC off. The existing public williamgchehayeb-collab/mi-cast-atlas repository now hosts the sanitized source package; GitHub Pages serves the explicit site-file set from gh-pages. The original security-reporting documents and private reporting are retained. The live Mi-Cast application stays private and is not deployed by this atlas update. Raw recordings, local listening audio, credentials, work notes and runtime data remain excluded. The specifically approved finished 10-second Omni demonstration is the sole owner-provided webcam-media exception.

`publication.json` explicitly lists the website assets and the separate repository files. `npm run check` validates the list, references, receipt structure and credential patterns. `npm run check:clean` uses only the listed repository files in a new local Git checkout. The site server exposes only the site list. Work notes, artifacts, private QA inputs and application/runtime data are excluded.

The subsequent product-demo update adds a publicly listed CC BY podcast excerpt, its actual Mi-Cast outputs with original conversation, source attribution and captured product intro/editor visuals. This does not authorize publishing any customer recording, private listening fixture, QA authentication helper or local runtime. All real-podcast replay controls read bundled evidence; they do not call production APIs or providers. The cloud path is source-backed architecture, distinguished from the test’s disposable local persistence.

## Publication controls

- Confirm the chosen evaluation/reuse statement with the owner; public visibility does not itself grant an open-source licence.
- Review `ASSET-PROVENANCE.md`. Unverified Windows speech output has been omitted from the candidate package; the silent derivative preserves the video and the full voiced original remains local.
- Retain the verified private reporting route in SECURITY.md. Recheck it before any later full-atlas publication; the user’s later publication request authorizes adding this reviewed atlas package.
- Review the final tracked files and credential scan results, including documentation and screenshots. Ignore rules alone are not a disclosure audit.
- Run the dependency-free checks and browser tests from the proposed tracked snapshot. Treat retained application results separately from fresh atlas validation.
- Publish only after explicit owner authorization. GitHub Pages does not run the local Node server or its private media endpoints. The HTML carries a same-origin CSP and no-referrer policy; host-level headers are supplied by GitHub Pages.

## Proposed technical-review agenda

1. Is the browser/server compute split appropriate for the expected device class?
2. Are source identity and owner-scoped recovery boundaries sufficiently explicit?
3. Which latency, cost and interruption baselines should be established next?
4. What deployment, lifecycle and security requirements would an enterprise pilot add?

These are discussion questions, not claims of Dell affiliation, endorsement or verified hardware acceleration.

Optional listening is explicitly a local-review feature. Neither the conversation audio nor voiced export is in the repository/site manifest. Default startup disables their routes; no local environment values or paths may be published. The voice-request patch and sanitized fixture receipt are proposed engineering evidence, not an applied/deployed application change.


## Editing-style review release · 7 December 2026

The owner asked to label Visual Storytelling and IRL visual editor Refining, Google Omni Experimental, and share the reviewed atlas with their brother. Publish those labels and retained demonstration exports to the existing public GitHub Pages link. Only the finished, previously reviewed 10-second silent Omni result (`assets/omni-saved-webcam-demo.mp4`) and its poster are included from owner-provided webcam material. The raw original, full recordings and local Original/Omni source switch remain private. No credentials, private authentication, source application code or new generation action are published. The local engine changes are not deployed to the live Mi-Cast app by this release.
