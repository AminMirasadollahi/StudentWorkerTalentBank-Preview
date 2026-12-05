# Pages186 published-source visual review

## Target and run

- Published release: Pages186
- Published commit: `fc0cb05dcd640dd0f6ad4ed3bde88fa94b4f2bdf`
- Published `src` tree: `feb97c71c92d82a3a8b4216ee3edac97bfd18f08`
- QA-only commit: `33a7ba0f2dcf54f6f9dd81e4d3cb1567a4d2e34d`; no product-source files changed.
- [GitHub Actions run 47499252317](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47499252317): `REVIEW_REQUIRED`, 9/10 jobs PASS.
- Artifact [15923612418](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47499252317/artifacts/15923612418), 30,907,933 bytes, SHA-256 `7a4ea1ac03735fd18a71e1bdc45a0828f7a29bf76304159d52b4861739637d0c`; retained through 2026-12-12.

## Runner results

| Runner | Result | Captures |
|---|---:|---:|
| Manager current V4 shell/forms | PASS | 81/81 |
| Manager broader surfaces | PASS | 36/36 |
| Term management | PASS | 4/4 |
| Library desk | PASS | 4/4 |
| Batch assignment | PASS | 3/3 |
| Manager V4 window actions | PASS | 8/8 |
| Worker pages | PASS | 11/11 |
| Worker states | PASS | 17/17 |
| Worker V4 window/report/presence | PASS | 39/39 |
| Worker help, guidance and work pool | FAIL | 6/112 |
| **Total** | **9/10 PASS** | **209/315** |

The 209 PNG files were extracted and independently checked against the receipt: all 209 SHA-256 hashes, PNG signatures and dimensions match; 206 hashes are unique. The 106 missing images are downstream of the single failed worker-help runner, which stops at its first assertion; they are not 106 independent product defects.

## Finding

The published-source worker guide fails at desktop global guide step 5, anchor `work-pool-list`. Step 4 (the work-pool navigation control) is captured. At step 5, the work-pool panel is still mounting/being revealed, but the published `WorkerGuide.jsx` immediately treats an absent or not-yet-visible target as unavailable. The test stops at the corresponding `swtb-guide-error` assertion.

This is a reproducible synthetic timing/UI issue, not evidence of a failed backend or a broken work-pool business operation. The candidate implementation waits briefly for the target and observes its visibility before deciding it is unavailable.

## Candidate confirmation and product separation

- Candidate run [47492694216](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47492694216): `CAPTURE_SCOPE_PASS`, 10/10 jobs, 315/315 images, 310 unique hashes; candidate `src` tree `6786211785e2562f77ed6d27d734fa77b8044f6e`.
- Candidate artifact [15921875488](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/actions/runs/47492694216/artifacts/15921875488), 44,764,703 bytes, SHA-256 `7533da351842436573c6cb6ac9cf704dc917f64a80c0918200cbde848b7c3e4e`. Its 315 PNG files were independently checked against the receipt.
- Four UI-only files are isolated in [draft PR #118](https://github.com/AminMirasadollahi/StudentWorkerTalentBank-Preview/pull/118): WorkerGuide anchor timing, WorkerInfoHint viewport clamping, mobile guide-menu/focus behavior and a small CSS constraint. No backend, Auth, data or release changes. PR is not merged.

## Inventory and limitations

The declared traceability matrix has 38 rows: 9 declared-evidence scope rows, 25 partial rows, 3 not tested and 1 held. In this published-source run, the computed evidence statuses are 6 evidence captured for declared scope, 21 partial, 7 failed/missing, 3 not tested and 1 held. The seven failed/missing statuses are the cascading result of the one early worker-help runner stop, not seven independent defects. The 38-row matrix is traceability only, not a backlog.

Human visual acceptance was not performed. This run is synthetic-only and does not prove hosted backend behavior, Production lifecycle acceptance, comprehensive accessibility or R4. The separate M3 Staging lifecycle receipt remains valid evidence; the genuine Production R4 pilot remains independent.

## Closeout

The bounded QA iteration is adjudicated. Do not add runners or expand the inventory. Review PR #118 separately; only after an authorized merge should the affected worker-help job and necessary regression gate be rerun. No merge, deployment or Production action is performed here.
