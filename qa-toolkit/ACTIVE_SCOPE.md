# SWTB active QA scope — integrated manager and student-worker panels

**Effective date:** 2026-12-05  
**Status:** CLOSED for this iteration — Pages186 M4 synthetic assessment completed on 2026-12-05. This is not a Production or release acceptance.

## Goal

Evaluate the Student Worker Talent Bank as **one connected application**, covering both the manager panel and the student-worker panel, their UI/UX, functional behavior, and the workflows that pass information and actions between them.

This is one QA workstream and one combined assessment/report. Do not organize the work as separate manager and student-worker projects or as a fixed sequence of "finish one panel, then start the other". Internal test jobs may target a particular screen or component where that keeps a test small and reliable, but findings and acceptance are assessed together at application/workflow level.

## What the assessment covers

### UI/UX across both panels

- Navigation, page hierarchy, labels, terminology, clarity of actions, and consistency.
- Desktop and mobile layouts, RTL behavior, responsive breakpoints, and content density.
- Forms, dialogs, calendars, tables, filters, selection states, and action placement.
- Loading, empty, validation, success, permission, network-error, and recovery feedback.
- Keyboard/focus behavior, readable content, and practical touch-target usability.

### Functional behavior across both panels

- Manager-side task assignment, batch assignment, opportunities, schedules, approvals, reports, profiles, terms, quotas, history, and settings.
- Student-worker-side task and opportunity visibility, task actions, presence schedule, reports, correction requests, history, profile, and account settings.
- Correct role access, data ownership, state transitions, validation, receipts, retries, and read-back after an action.
- Consistency between what one panel submits or changes and what the other panel subsequently displays.

### Connected workflows — first-class assessment scenarios

Evaluate a workflow end to end whenever it crosses the two panels. Representative scenarios include:

1. Manager creates/assigns a task or publishes an opportunity → the intended student-worker sees the correct item and details.
2. Student-worker takes the permitted action or submits a work report → the manager sees the corresponding item in the correct queue.
3. Manager approves, rejects, or requests correction → the student-worker sees the correct resulting state and can take the next permitted action.
4. Schedule, reported/approved hours, task status, and history remain consistent after the workflow and subsequent reads.
5. Failed, delayed, retried, or resumed actions do not create duplicate work or leave contradictory states.

These are examples of connected application behavior, not a requirement to create a large scenario catalogue. Start with the common, important workflows and expand only when a real coverage gap or defect justifies it.

## One simple execution and reporting model

- Keep one QA Toolkit, one combined run for the selected assessment profile, and one consolidated report.
- Reuse existing reviewed tests and fixtures. Do not create a second test framework, separate role-specific toolkits, or unnecessary infrastructure.
- Individual runner jobs may remain internally separated by screen/component for reliability. That is an implementation detail; it must not turn into separate role-by-role assessment or acceptance.
- Do not create another framework or expand this iteration to close every inventory gap. The complete cross-panel browser lifecycle remains an explicit limitation in the final report; it can be addressed later as one separately scoped, authorized acceptance check if required.
- Record findings by user-visible workflow and affected panel(s), with evidence, impact, and retest result. Prioritize by user impact, frequency, and functional risk — not by which panel is being tested first.
- A PASS from a component fixture or screenshot does not establish that the connected workflow passed.

## Current evidence limitation

The current visual pack contains useful manager and student-worker synthetic jobs, and existing tests cover several component and integration behaviors. However, the inspected evidence does **not yet establish one complete manager-to-student-worker-to-manager lifecycle in a single connected browser scenario**. Track that as a specific, bounded coverage gap; do not describe it as already tested or build a broad new framework to address it.

All synthetic results must remain clearly distinguished from hosted/Staging/Production acceptance. Any live-account or hosted validation requires its own exact authorization and reviewed scope.

## Deferred — public registration form

The public registration form is outside the active QA scope for now. Do not add new registration-form jobs or spend this review cycle expanding its coverage.

Keep all existing registration documentation, prior test records, and evidence intact for possible later use. The public-registration row in visual-surfaces.mjs remains as a NOT_TESTED inventory/traceability entry only; it is not an active task and does not represent a missing job that must be added now.

## Closeout decision

The Pages186 M4 synthetic assessment is closed at its agreed lightweight scope. The dedicated visual suite passed all 10 jobs and captured all 315 expected images. Existing manager and student-worker component/integration fixtures were reused; no new application code, runtime dependency, or deployment was introduced. The 38-surface inventory and nine remaining gap statements are retained as transparent limitations, not an open-ended backlog. The cross-panel manager → student-worker → manager lifecycle is still PARTIAL and must not be described as proven by this synthetic run. Human visual acceptance and live/Staging/Production acceptance were not performed. See [FINAL_ASSESSMENT.md](FINAL_ASSESSMENT.md).

## Boundaries

Keep QA synthetic/read-only by default. No Production writes, deployment, release, broad redesign, or scope expansion is implied by this document. Fix confirmed issues within the approved application scope, then rerun the smallest relevant tests plus the necessary regression gates.
