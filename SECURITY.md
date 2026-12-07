# Security reporting and scope

This repository documents architecture and retained QA observations. It is not the deployable Mi-Cast application, a production health monitor or an independent security audit.

Use [Security → Advisories → Report a vulnerability](https://github.com/williamgchehayeb-collab/mi-cast-atlas/security/advisories/new) in the separate reporting-only repository. Share the affected component/revision, expected boundary, a minimal synthetic reproduction and the impact. Do not send provider keys, session cookies, signed download URLs, real recordings or account data. You can also contact the project owner privately.

Current status, verified 7 December 2026: private vulnerability reporting is enabled on the owner-approved public `williamgchehayeb-collab/mi-cast-atlas` reporting repository. It initially contained three reporting documents; the later reviewed atlas publication retains its private reporting policy and form. Public issues and the wiki are disabled. The user later authorized the reviewed atlas source and approved silent site assets for publication; the existing application repository remains private. No existing repository's visibility was changed. GitHub's built-in private reporting is [a public-repository feature](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).

The reporting form in `.github/VULNERABILITY_REPORT.yml` was uploaded and its bytes verified against the approved local document. The reporting setting was verified by a separate API readback; no synthetic advisory was submitted. An administrator can recheck with `node scripts/private-reporting.mjs --repo williamgchehayeb-collab/mi-cast-atlas`. The helper requires an explicit target, refuses a private repository, and never creates a repository or changes visibility. Without `--enable`, it is read-only.

Do not use public issues for vulnerabilities. If the private reporting route is unavailable, contact the project owner privately. No security email address is invented or exposed here. The later explicit publication request authorizes only the reviewed atlas package, not the private application or media.

Only use disposable accounts and synthetic media for reproduction. Do not probe another user's resources or invoke paid generation without separate approval. The atlas browser itself makes no external requests or model calls.

Supported review target: the revision identified in `data/inventory.json`, with the scope recorded in the evidence. Source-reviewed controls and retained test outcomes do not establish that all production configuration, retention, tenant-isolation or provider-failure tests have passed.

The critical-route contracts and threat table identify controls and remaining validation. Report sensitive findings privately even if a source guard or provider setting is listed in this documentation.
