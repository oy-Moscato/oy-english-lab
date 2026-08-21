# Oy English Lab — P0 Work Handoff

Status: **architecture proposal for Work implementation**

This document defines the first implementation round for the real ChatGPT Work / Sites project. It is intentionally written as an execution contract rather than a product brainstorm.

## 0. Collaboration / gate protocol

The delivery loop for this project is:

1. Architecture lead defines a scoped P0.
2. Work implements the accepted scope in the **real Sites project**.
3. Work runs Preview and tests. **Do not deploy.**
4. Work reports what was implemented, what was not implemented, and any deviations.
5. Work exports the **real implementation diff / source snapshot** back to GitHub.
6. Architecture lead performs a second code-level gate review.
7. Deployment happens only after an explicit release decision.

For this round, Work should implement P0 and stop at step 4/5. No production deployment is authorized by this document.

---

## 1. Current baseline

The repository already contains a working prototype rather than an empty scaffold.

Observed baseline on `main`:

- Next/Vinext/React Sites starter is already present.
- `app/page.tsx` is currently a large client-side single-page dashboard.
- Vocabulary and speaking phrase content are hard-coded in the page.
- Notes and several progress flags are saved in browser `localStorage`.
- `db/schema.ts` is still empty.
- Drizzle + D1 support already exists in the starter.
- `app/chatgpt-auth.ts` already provides optional ChatGPT sign-in helpers.
- The current UI should be treated as a visual/product prototype that can be reused, not as the final architecture.

P0 should therefore **upgrade the prototype into a real personal learning product**, not restart the visuals for their own sake.

---

## 2. P0 product outcome

At the end of P0, Oy English Lab should be a cloud-hosted personal English learning workspace that works on desktop and mobile and preserves learning data across devices.

The minimum product loop is:

> open the site → see what is due today → review vocabulary → complete one speaking prompt → write/save a short note → see today's progress reflected from real stored data.

The P0 experience must feel like a small personal learning operating system, not a static landing page.

---

## 3. P0 scope

### P0-A — identity + persistent cloud data

Use the existing ChatGPT/Sites identity mechanism for user-scoped data.

Required behavior:

- signed-in user receives their own data;
- data persists across browsers/devices;
- anonymous/public visitors must not be able to mutate another user's records;
- all user-specific reads/writes are server-side scoped by authenticated identity;
- do not trust a client-supplied email/user id for authorization.

Use D1 + Drizzle unless there is a concrete Sites limitation that prevents it.

Suggested minimal tables:

#### `vocabulary_items`

- `id`
- `user_key`
- `word`
- `phonetic`
- `meaning`
- `example`
- `part_of_speech`
- `notes`
- `review_stage` integer
- `next_review_at`
- `created_at`
- `updated_at`
- `archived_at` nullable

#### `review_events`

- `id`
- `user_key`
- `vocabulary_item_id`
- `rating` (`again | hard | good | easy`)
- `previous_stage`
- `new_stage`
- `reviewed_at`

#### `speaking_sessions`

- `id`
- `user_key`
- `prompt`
- `reflection` nullable
- `completed_at`

P0 does **not** require cloud audio recording/storage.

#### `daily_notes`

- `id`
- `user_key`
- `note_date`
- `content`
- `updated_at`

Use one note per user per day unless the implementation has a clearly better simple model.

### P0-B — vocabulary library

Create a real vocabulary surface instead of a fixed demo list.

Required capabilities:

- list vocabulary;
- search vocabulary;
- add a word;
- edit an existing word;
- archive/remove a word without destroying review history;
- show due / new / learned state;
- review due words in a focused card flow.

The five existing demo words can be used as seed/example content, but the product must no longer depend on hard-coded vocabulary.

### P0-C — simple spaced review loop

Do not build a research-grade SRS in P0. Use a deterministic, explainable review model.

Suggested stage intervals:

- stage 0: new / due now
- stage 1: +1 day
- stage 2: +3 days
- stage 3: +7 days
- stage 4: +14 days
- stage 5: +30 days

Suggested rating behavior:

- `again`: back to stage 0
- `hard`: keep the same stage or advance conservatively
- `good`: advance one stage
- `easy`: advance two stages, capped at stage 5

The exact formula may be adjusted if Work has a cleaner implementation, but it must remain deterministic and testable.

Important: review state must be saved in cloud data. The visible due count and progress must come from stored records rather than fake constants.

### P0-D — speaking practice

Keep speaking deliberately lightweight.

Required capabilities:

- show one useful speaking prompt/phrase;
- provide English + Chinese meaning / short usage note where appropriate;
- allow browser text-to-speech playback if already supported cleanly;
- allow the learner to mark a prompt as completed;
- optionally save a short typed reflection such as “what was hard to say?”;
- completion appears in today's progress.

Do not add speech recognition, cloud audio upload, pronunciation scoring, or model-based feedback in P0.

### P0-E — daily note / reflection

Replace device-only note storage with cloud persistence.

Required capabilities:

- edit today's note;
- save automatically or with an explicit save action;
- re-open the site on another device and retrieve the same note;
- clearly show saved / saving / error state.

### P0-F — dashboard based on real data

The dashboard should answer only a few useful questions:

- What should I do today?
- How many vocabulary items are due?
- Have I completed speaking practice today?
- Have I written today's note?
- How much of today's small plan is complete?

Remove or replace demo metrics that are not backed by stored data. No fake streaks, fake minutes, or hard-coded completion percentages in the final P0.

A small streak may be shown only if it is computed from real dated activity.

---

## 4. Navigation / information architecture

Keep the interface small.

Recommended primary areas:

1. **Today / Dashboard** — due work and today's progress.
2. **Vocabulary** — searchable library + add/edit/archive.
3. **Review** — focused spaced-review session.
4. **Speaking** — prompt practice and completion.
5. **Notes** — today's reflection, with recent notes if easy to include.

Desktop can retain the existing left sidebar pattern. Mobile should use a compact top/bottom navigation rather than squeezing the desktop sidebar.

Do not spend P0 on decorative redesign. Reuse the existing visual language where practical.

---

## 5. Recommended code architecture

The current `app/page.tsx` is too large for the next stage. Split responsibilities while keeping the project simple.

A reasonable target shape:

```text
app/
  page.tsx
  vocabulary/
    page.tsx
  review/
    page.tsx
  speaking/
    page.tsx
  notes/
    page.tsx
  api/ or server actions for mutations
  components/
    AppShell.tsx
    Sidebar.tsx
    TodaySummary.tsx
    VocabularyCard.tsx
    VocabularyEditor.tsx
    ReviewCard.tsx
    SpeakingCard.tsx
    DailyNote.tsx
  lib/
    auth.ts
    review-schedule.ts
    dates.ts

db/
  index.ts
  schema.ts

drizzle/
  <generated migration>
```

This is guidance, not a mandatory filename contract. Prefer the smallest clean structure that makes data boundaries and testable logic obvious.

Key architecture rule:

> business logic for review scheduling must not live only inside React event handlers.

Put review-stage calculation in a pure function so it can be unit tested.

---

## 6. UX requirements

P0 must include real states, not only the happy path.

Required:

- loading state;
- empty vocabulary state;
- no-due-items state;
- save success/error state;
- database/network error handling that does not destroy unsaved text;
- mobile layout usable at typical phone widths;
- keyboard-focus visibility for primary controls;
- buttons use meaningful labels, not unexplained icon-only actions for core tasks.

The tone should remain calm, personal, and low-pressure.

---

## 7. Data integrity / product rules

1. Never derive authorization from a form field supplied by the browser.
2. Never overwrite review history when a word is edited.
3. Archive instead of hard-delete unless there is a compelling reason.
4. Dates used for “today” should be handled consistently; avoid accidental UTC date rollover in the UI.
5. Repeated clicks on a review action should not create obviously duplicated state transitions if the UI can cheaply prevent them.
6. Dashboard statistics must be computed from stored activity, not hard-coded demo numbers.
7. Keep migrations in source control.

---

## 8. Tests / verification required before handoff

Work should run the project's supported checks and add targeted tests where appropriate.

Minimum automated checks:

- existing project test command remains passing;
- lint passes;
- review scheduling pure function has tests for `again`, `hard`, `good`, `easy`, including stage cap/floor;
- a basic data-layer or route test verifies one user cannot request another user's data through a client-supplied identifier, if the chosen architecture exposes such a path.

Minimum manual Preview smoke test:

1. Open dashboard.
2. Add a vocabulary item.
3. Confirm it appears in Vocabulary.
4. Review it and choose a rating.
5. Reload and confirm state persists.
6. Save today's note.
7. Reload and confirm note persists.
8. Complete one speaking prompt.
9. Confirm dashboard progress updates from stored data.
10. Test the same signed-in account in a second browser/device session if Sites Preview supports it.
11. Test a narrow mobile viewport.
12. Confirm no production deployment occurred.

---

## 9. Explicit P0 non-goals

Do **not** spend the first round on:

- AI tutor chat;
- LLM-generated study plans;
- pronunciation scoring;
- speech recognition;
- cloud audio recording;
- file/PDF ingestion;
- OCR;
- full Anki import/export;
- complex grammar curriculum;
- gamification economy;
- leaderboards/social features;
- push notifications;
- offline-first sync;
- advanced SM-2/FSRS tuning;
- analytics dashboards with fake or weak data;
- production deployment.

These can become P1/P2 after the core learning loop is proven.

---

## 10. P0 Definition of Done

P0 is complete only when all of the following are true:

- [ ] the site uses authenticated user-scoped cloud persistence;
- [ ] vocabulary is editable and no longer hard-coded as the source of truth;
- [ ] due vocabulary can be reviewed and rescheduled;
- [ ] speaking practice completion is persisted;
- [ ] today's note is persisted;
- [ ] dashboard counts/progress come from real data;
- [ ] desktop and mobile Preview are usable;
- [ ] empty/loading/error states exist;
- [ ] tests/checks pass;
- [ ] no production deployment has been performed;
- [ ] Work has reported deviations and known limitations;
- [ ] Work has exported the real source diff/snapshot to GitHub for the second gate.

---

## 11. Required Work handoff report

When implementation is finished, Work should reply with this exact information:

### Implemented

- concise list of completed P0 items

### Changed architecture

- important files/modules added or split
- database tables and migrations
- authentication/data-scoping approach

### Validation

- commands/checks run and results
- Preview smoke-test results
- mobile test result

### Deviations from this proposal

For each deviation:

- what changed;
- why;
- risk/impact.

### Known limitations

- anything intentionally deferred or still fragile

### GitHub export

- branch/commit/PR containing the **actual implementation code**;
- include the full real diff, not a prose reconstruction.

### Deployment state

Must explicitly state: **Preview only; production not deployed**.

---

## 12. Second gate criteria

The architecture lead will review the exported diff primarily for:

1. auth boundary correctness;
2. D1 schema and migration quality;
3. review scheduling correctness;
4. whether dashboard metrics are real or cosmetic;
5. client/server separation;
6. accidental data loss / destructive mutations;
7. mobile usability;
8. unnecessary P0 scope creep;
9. test quality;
10. whether the implementation is safe to deploy.

Work should optimize for a clean, auditable P0 rather than maximum feature count.
