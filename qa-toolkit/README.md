# SWTB QA Toolkit — bounded Pages186 assessment

Purpose: assess the released Student Worker Talent Bank as one connected application. This is a support tool, not a separate product.

## Current target

- Published release: Pages186
- Published commit: `fc0cb05dcd640dd0f6ad4ed3bde88fa94b4f2bdf`
- Exact `src` tree: `feb97c71c92d82a3a8b4216ee3edac97bfd18f08`
- QA-only branch: `review/qa-toolkit-pages186-final-20261205` (commit `33a7ba0f2dcf54f6f9dd81e4d3cb1567a4d2e34d)); it contains no product-source edits.
- Earlier M4 captures against candidate tree `6786211785e2562f77ed6d27d734fa77b8044f6e` are candidate evidence, not proof of the deployed UI.

## Evidence paths

1. **Synthetic visual and interaction suite** — 10 existing runner groups, 315 expected captures, desktop/mobile RTL, representative forms, navigation, reports, presence, work-pool and guidance states. Fixtures and fake/in-memory transports only; no hosted account or business writes. Output: `receipt.json` and offline `index.html` gallery.
2. **Owner-local Pages186 capture V1.0.5** — Windows + Chrome, manual sign-in with the owner's authorized account, exact reviewed route/request guard, private local screenshots and a non-sensitive receipt. The previous owner run recorded 23 PASS and one INCONCLUSIVE (batch tab-return); overall `REVIEW_REQUIRED`, not a product FAIL. The narrowly approved manager discovery may initialize an internal cursor and take locks; no assignment, report, approval, cancellation or other business write is admitted. See [owner instructions](owner/README.md).

The hosted M3 Staging lifecycle receipt is separate accepted evidence. It is not the synthetic suite or the genuine Production R4 pilot.

## Published-source result — 2026-12-05

- [Run 47499252317](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47499252317): `REVIEW_REQUIRED`; 9/10 runner groups PASS; 209/315 expected images; 206 unique hashes.
- Artifact ID: `15923612418`; SHA-256: `7a4ea1ac03735fd18a71e1bdc45a0828f7a29bf76304159d52b4861739637d0c`.
- One runner stopped at the published-source worker guide's global step 5 (`work-pool-list`) before the target became visible. Six of 112 images were captured in that job; the remaining 106 are missing because the runner stops at its first failed assertion. They are not 106 separate defects.
- The same existing suite on the candidate UI source passed [run 47492694216](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47492694216): 10/10 groups, 315/315 captures, 310 unique hashes. The four targeted UI changes are isolated in [draft PR #118](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/pull/118); it is not merged.

See [VISUAL_REVIEW.md](VISUAL_REVIEW.md) for the exact job results, finding and evidence boundaries.

## Run and outputs

The visual workflow uses Node 22, the repository lockfile, Playwright 1.56.1 and Chrome. It verifies exact source/runtime pins before starting any runner.

For a clean local checkout, install dependencies with `npm ci --no-audit --no-fund`, install pinned Playwright without changing the app lockfile, set `SWTB23_BROWSER_TOOL_DIR` to the directory containing its `package.json`, then run:

```sh
node --test qa-toolkit/visual-report.test.mjs
node qa-toolkit/visual-review.mjs
```

Outputs: `test-results/qa-visual-review/receipt.json` and `index.html`, with PNG files under `images/`. Keep owner screenshots private; do not upload raw images containing personal information.

## Fixed scope and stop rule

- One combined assessment of manager and student-worker panels, representative handoffs, UI/UX and common functional states.
- Reuse the existing 10 runners and 38-row traceability matrix. The matrix is not a completion percentage or a backlog to close row by row.
- No public-registration expansion, formal charter-consent testing, Production business writes, blind click crawler, exhaustive state Cartesian product, full WCAG certification, pixel-diff engine, load testing or new framework.
- Do not add surfaces or runners for completeness. Add one only when a frequent real user workflow is materially untested or a confirmed defect requires it.
- This bounded QA iteration is adjudicated. Reopen only for the separate decision on PR #118 or a confirmed high-impact defect; after an authorized merge, run the affected job and necessary regression only. Do not restart a full assessment without a concrete risk.

No merge, deployment, backend change, Auth change or Production release is authorized by this toolkit.
