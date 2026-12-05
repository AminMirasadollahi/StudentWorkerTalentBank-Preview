# SWTB QA — bounded active scope

**Target:** published Pages186 (`fc0cb05dcd640dd0f6ad4ed3bde88fa94b4f2bdf`; source tree `feb97c71c92d82a3a8b4216ee3edac97bfd18f08`).

**Purpose:** one combined assessment of the manager panel, student-worker panel, their UI/UX and representative functional handoffs.

## Included

- Common manager and worker navigation and high-use pages.
- Representative task assignment, batch form, opportunity, report/review, presence, work-pool, history and profile states.
- Validation, empty/disabled states, dialogs, calendar overlays and scroll-to-action reachability.
- Desktop/mobile RTL captures and functional assertions against synthetic fixtures.
- Existing owner-local Pages186 capture V1.0.5 and accepted M3 Staging evidence, kept distinct from synthetic results.

## Excluded

- Exhaustive coverage of every route, field permutation or theoretical state combination.
- Public registration, held formal charter acceptance, real Production business writes and the genuine R4 pilot.
- Blind click crawling, full WCAG certification, pixel-diff infrastructure, load testing or another test framework.
- Expanding the 38-row traceability matrix into a mandatory completion backlog.

## Closeout — 2026-12-05

The single bounded run against the published source is adjudicated: 9/10 runner groups passed; one worker-guide timing issue was reproduced at global step 5. A candidate fix is isolated in draft PR #118 and has a separate 315/315 candidate-source run. No more surfaces or runner groups are planned.

**Stop rule:** keep this QA iteration closed. Reopen only for the separate PR decision or a confirmed high-impact defect. If PR #118 is authorized and merged, rerun the affected job plus the necessary regression gate only. Do not add coverage merely to turn every PARTIAL inventory row into PASS.
