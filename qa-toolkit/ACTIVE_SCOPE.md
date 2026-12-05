# SWTB active QA scope — panels first

**Effective date:** 2026-12-05  
**Status:** Active review direction for the Pages186 QA workstream.

This scope narrows the active QA effort to the two operational panels and the workflows that connect them. It does not replace or delete earlier project documentation, test records, or evidence.

## Priority 1 — Student-worker panel

The student-worker panel receives the highest priority, especially for UI/UX. Review the current released panel in desktop and mobile layouts, including:

- Navigation, page hierarchy, clarity of labels, and ease of reaching common actions.
- My tasks, task details, task states, and available opportunities/work pool.
- Presence schedule, calendar, date selection, and relevant colleague/availability information.
- Work reports, report receipts, correction requests, deadlines, and visible status changes.
- History, profile details, profile correction, account settings, and mobile navigation.
- Empty, loading, success, validation, permission, and network-error states.
- RTL layout, responsive behavior, keyboard/focus behavior, readable content density, and touch-target usability.

The goal is not merely to capture screenshots: identify concrete friction, confusing states, unnecessary steps, inconsistent controls, and functional mismatches, then prioritize and retest them.

## Priority 2 — Manager panel

Review the manager panel for functional correctness and UI/UX across desktop and mobile, including:

- Manager inbox, approvals, report review, correction, and decision feedback.
- Individual and batch task assignment, selection retention, prerequisites, and recovery.
- Presence calendar, schedule editing, and worker-level views.
- Student-worker directory, profiles, membership and account lifecycle.
- Opportunities, terms, capacity/quota controls, and activation.
- History, reports, filters, exports, settings, and error/empty states.

Functional review must verify that the interface state, action result, and subsequent read-back agree. A visually correct form alone is not evidence that an operation completed correctly.

## Priority 3 — Cross-panel workflows

Verify the end-to-end handoffs between the two panels:

1. A manager assigns work and the correct student-worker can see it.
2. The student-worker submits a report and it appears in the manager's review queue.
3. The manager approves, rejects, or requests correction and the student-worker sees the corresponding result.
4. Schedule, approved hours, and history remain consistent after the relevant actions and read-backs.

Use isolated synthetic fixtures for repeatable UI-state coverage. Any hosted or real-account validation remains a separate, explicitly authorized activity with its own exact scope. Do not infer Production acceptance from synthetic results.

## Deferred — Public registration form

The public registration form is **outside the active QA scope for now**. Do not add new registration-form jobs, expand its test coverage, or spend the current review cycle re-evaluating its 18-step flow.

Keep all existing registration documentation, prior test records, and evidence intact for possible later use. The `public-registration` row in `visual-surfaces.mjs` remains as a `NOT_TESTED` inventory/traceability entry only; it is not an active task and does not represent a missing job that must be added now.

## Execution order

1. Student-worker panel: UI/UX first, then functional behavior and state consistency.
2. Manager panel: functional correctness and operational UI/UX.
3. Cross-panel lifecycle: verify handoffs and read-back consistency.
4. Fix only confirmed issues within the approved scope, then rerun the smallest relevant tests plus the necessary regression gates.

Keep QA synthetic/read-only by default. No Production writes, deployment, release, or scope expansion is implied by this document.
