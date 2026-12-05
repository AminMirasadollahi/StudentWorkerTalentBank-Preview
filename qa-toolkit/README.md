# SWTB QA Toolkit — bounded Pages186 assessment

Purpose: assess the released Student Worker Talent Bank as one connected application. This is a support tool, not a separate product.

## Current target

- Published release: Pages186
- Published commit: `fc0cb05dcd640dd0f6ad4ed3bde88fa94b4f2bdf`
- Exact `src` tree: `feb97c71c92d82a3a8b4216ee3edac97bfd18f08`
- This QA branch starts from published `main` and contains no product-source edits.
- Earlier M4 captures made against candidate tree `6786211785e2562f77ed6d27d734fa77b8044f6e` are candidate evidence, not proof of the deployed UI. This branch reruns the same bounded suite against the published source.

## Two complementary evidence paths

1. **Synthetic visual and interaction suite** — 10 existing runner groups, 315 expected captures, desktop/mobile RTL, representative forms, navigation, reports, presence, work-pool and guidance states. It uses fixtures and fake/in-memory transports; it does not access hosted accounts or write business data. The workflow produces `receipt.json` and an offline `index.html` gallery.
2. **Owner-local Pages186 capture V1.0.5** — Windows + Chrome, manual sign-in with the owner's authorized account, exact reviewed route and request guard, private local screenshots and a shareable non-sensitive receipt. The previous owner run recorded 23 PASS and one INCONCLUSIVE (batch tab-return); overall `REVIEW_REQUIRED`, not a product FAIL. The owner package's narrowly approved manager discovery can initialize an internal cursor and take locks; no assignment, report, approval, cancellation or other business write is admitted. See [owner instructions](owner/README.md).

The hosted M3 Staging lifecycle receipt is separate accepted evidence. It must not be confused with this synthetic suite or the genuine Production R4 pilot.

## Run and outputs

The visual workflow runs on this review branch with Node 22, the repository lockfile, Playwright 1.56.1 and Chrome. It verifies the exact published source and runtime pins before starting any runner. A missing capture, failed assertion or mismatched source is not PASS.

For a clean local checkout, install dependencies with `npm ci --no-audit --no-fund`, install the pinned Playwright version without changing the app lockfile, set `SWTB23_BROWSER_TOOL_DIR` to the directory containing its `package.json`, then run:

```sh
node --test qa-toolkit/visual-report.test.mjs
node qa-toolkit/visual-review.mjs
```

Outputs: `test-results/qa-visual-review/receipt.json` and `index.html` with the expected PNG files under `images/`. Keep owner screenshots private; do not upload raw images containing personal information.

## Fixed scope and stop rule

- Assess the manager panel, student-worker panel and representative handoffs together; internal runner separation is an implementation detail.
- Reuse the existing 10 runners and the declared 38-row traceability matrix. The matrix is not a completion percentage or a backlog to close row by row.
- No public-registration expansion, formal charter-consent testing, production business writes, blind click crawler, exhaustive state Cartesian product, full WCAG certification, pixel-diff engine, load testing or new framework.
- Do not add surfaces or runners for completeness. Add one only when a frequent, real user workflow is materially untested or a confirmed defect requires it.
- Close this QA iteration after the single published-source run is adjudicated, existing owner evidence is retained, and findings are classified for practical impact. If a real defect is found, fix only that defect and rerun its affected job plus the necessary regression gate.

No merge, deployment, backend change, Auth change or Production release is authorized by this toolkit.
