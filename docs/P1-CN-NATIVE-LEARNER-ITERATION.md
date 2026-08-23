# P1 — Chinese-native learner iteration plan

Status: **Proposal / stacked on P0**  
Target executor: **ChatGPT Work / Sites**  
Repository: `oy-Moscato/oy-english-lab`  
Base implementation: PR #1 head `3b0f324f3bd27d6f4d0b6dcf30d3c8eec3ecdc52`  
Deployment permission: **Preview only — do not deploy production**

---

## 0. Why this iteration exists

P0 turns Oy English Lab from a local single-page demo into a user-scoped cloud learning workspace. P1 should not spend the next cycle on another cosmetic redesign or simple UI translation.

The next product problem is more specific:

> Build an English-learning loop for a **Chinese-native learner** who can use Chinese as a scaffold, but whose actual goal is to understand, recall, and produce natural English.

The design must avoid two bad extremes:

1. an English-only interface that adds unnecessary comprehension friction before learning even starts;
2. a Chinese-only translation tool that lets the learner stay dependent on Chinese and never build direct English access.

The desired model is **progressive bilingual scaffolding**: Chinese explains the difficult part, English remains the target language, and Chinese support can fade as mastery grows.

---

# 1. Current Git / product audit

## 1.1 Repository state at planning time

- `main` still points to the original source snapshot at commit `a36d8aacde189e88f50be40e5449f7be5a095285`.
- Draft PR #1 `P0: Work handoff for cloud English learning core` is open and not merged.
- The current P0 implementation lives on `proposal/p0-work-handoff` at commit `3b0f324f3bd27d6f4d0b6dcf30d3c8eec3ecdc52`.
- PR #1 already contains real implementation code, not only the original handoff document.
- P0 is Preview-only; production has not been deployed.
- Authenticated cross-device CRUD and mobile smoke testing still require a signed-in QA pass.

Therefore this P1 plan is intentionally **stacked on the P0 implementation branch**, not on stale `main`.

## 1.2 What P0 already gives us

P0 already implements:

- ChatGPT-auth-derived user scoping on the server;
- Cloudflare D1 persistence through Drizzle;
- vocabulary CRUD plus archive;
- deterministic review ratings: `again | hard | good | easy`;
- review-event history;
- persisted daily speaking completion and reflection;
- persisted daily note;
- dashboard metrics derived from real data;
- loading / signed-out / empty / error states;
- responsive single-page navigation.

These are foundations. P1 should reuse them.

## 1.3 Current product gaps for Chinese-native learners

The current UI is mostly English-first. Vocabulary items have one generic `meaning` field, one example, one notes field, and one review schedule. Starter words are explained with English definitions. Speaking content contains a Chinese translation, but the learning interaction is still essentially a static phrase reveal.

This misses several needs that matter for Chinese-native learners:

- a fast Chinese conceptual anchor when an English definition is too expensive to parse;
- explicit distinction between **recognizing English** and **producing English from an intended meaning**;
- natural chunks / collocations rather than isolated dictionary words;
- contrastive notes for errors caused by Chinese → English transfer;
- bilingual examples showing how meaning maps into actual sentence structure;
- pronunciation cues explained in Chinese when useful;
- a way to progressively reduce Chinese help instead of permanently depending on it;
- speaking tasks that start from a Chinese communicative intention and require English output.

---

# 2. P1 product goal

## 2.1 One-sentence goal

Turn Oy English Lab into a **bilingual, output-oriented English learning workspace for Chinese-native learners**.

## 2.2 The learning loop

The default daily loop becomes:

1. **看懂 / Recognition** — see English, retrieve meaning and usage;
2. **说出 / Production** — see a Chinese intention or context, produce the English word/chunk;
3. **开口 / Speaking** — respond to one small real-life scenario in English;
4. **复盘 / Reflection** — record what felt difficult and what expression is worth keeping.

The dashboard should tell the learner what to do next, not just show statistics.

---

# 3. Product principles

## Principle A — Chinese is scaffolding, not the destination

Chinese should explain difficult distinctions quickly. English remains the thing to recall, speak, and read.

Default new-user mode: **双语 / Bilingual**.

The learner can choose:

- `中文辅助较多` — Chinese explanations visible by default;
- `双语` — Chinese anchors + English definitions/examples;
- `English-first` — Chinese help collapsed unless requested.

This preference must persist per user across devices.

## Principle B — Learn chunks in context, not only words

A learning item may be either:

- a word: `articulate`;
- a phrase/chunk: `That’s a fair point.`;
- a useful pattern: `I hadn’t considered ...`.

The UI should call these **词汇 / 表达** instead of assuming every item is a single word.

## Principle C — Recognition and production are different skills

For Chinese-native learners, “I understand this English word” and “I can produce it when I want to say something” are not the same state.

P1 must track them separately.

## Principle D — Contrastive explanations should target transfer errors

When relevant, a learning item can explain a Chinese → English transfer risk, for example:

- article omission (`a / an / the`);
- countability and plural marking;
- tense / aspect distinctions;
- omitted subjects that English requires;
- adverb / modifier order;
- preposition choice;
- overly literal Chinese word order;
- direct-translation phrases that are grammatical but unnatural;
- politeness / hedging differences;
- pronunciation contrasts that are useful for this specific item.

Do **not** attach generic stereotypes to every item. Only show a transfer note when it is pedagogically relevant.

## Principle E — Real progress only

Do not introduce fake fluency scores, fake minutes, fake streaks, or AI-generated confidence percentages.

Every dashboard metric must be derived from stored learner activity.

---

# 4. P1 information architecture

Keep the P0 single-page shell for this iteration unless implementation pressure proves a route split necessary.

Navigation labels should become bilingual:

- `今日 Today`
- `词库 Vocabulary`
- `双向复习 Review`
- `开口 Speaking`
- `笔记 Notes`

Add one small, non-distracting scaffold control in the header/profile area:

- `中文辅助：多 / 双语 / 少`

Do not translate every English phrase away. The point is to make navigation and explanations easy while preserving English exposure.

---

# 5. Vocabulary / expression model

## 5.1 What one learning item should contain

Extend the current vocabulary item to support:

- `itemType`: `word | phrase`
- `word`: the English word / chunk itself
- `phonetic`: IPA or pronunciation cue
- `meaningZh`: short Chinese conceptual anchor
- `definitionEn`: concise English definition
- `example`: natural English example
- `exampleZh`: Chinese translation of the example
- `partOfSpeech`: existing field where applicable
- `usageNoteZh`: Chinese usage explanation
- `cnPitfallZh`: optional Chinese → English transfer warning
- `pronunciationTipZh`: optional pronunciation explanation in Chinese
- `collocationsJson`: a small ordered list of useful collocations/chunks
- `notes`: learner’s private note

Keep the learner-created note visually separate from authored teaching content.

## 5.2 Card presentation

When reviewing an item, the revealed side should present information in this order:

1. **中文核心义** — fastest conceptual anchor;
2. **English definition** — direct English semantic representation;
3. **English example**;
4. **中文例句** — only as scaffold;
5. **常用搭配**;
6. optional **中文母语者易错点**;
7. optional pronunciation tip.

Avoid dumping all fields at equal visual weight. Progressive disclosure is preferred.

## 5.3 Starter content

Replace the five English-only starter items with a small bilingual starter set that demonstrates the product model.

The starter set should contain a mixture of words and chunks, each with:

- Chinese meaning;
- English definition;
- bilingual example;
- at least one collocation or usage note;
- transfer warning only where appropriate.

Starter content is demonstration content, not a permanent curriculum.

---

# 6. Dual-track review

## 6.1 Recognition mode — 英语 → 意义 / 用法

Front:

- English word/chunk;
- pronunciation cue if desired.

Learner task:

> “我知道它什么意思吗？我能想到它通常怎么用吗？”

Reveal:

- Chinese anchor;
- English definition;
- example + optional Chinese scaffold;
- collocations / usage note.

Then rate: `again | hard | good | easy`.

## 6.2 Production mode — 中文意图 / 场景 → 英语

Front:

- Chinese intent, not a word-for-word translation challenge;
- optional short situation.

Example:

> 你想礼貌地表示：“这个观点有道理，我之前没从这个角度想过。”

Learner task:

> Say or mentally produce the English expression before reveal.

Reveal:

> `That’s a fair point — I hadn’t considered it that way.`

Then show usage / alternatives and rate separately.

## 6.3 Separate mastery state

Recognition and production must not share a single stage.

Recommended fields:

- `recognitionStage`
- `recognitionNextReviewAt`
- `productionStage`
- `productionNextReviewAt`

Extend `review_events` with:

- `mode`: `recognition | production`

Dashboard metrics should expose at least:

- recognition due;
- production due;
- reviewed today by mode.

## 6.4 Migration policy

P1 must preserve existing P0 review data.

Recommended non-destructive migration:

1. add the new bilingual and dual-track columns;
2. copy legacy `reviewStage` → `recognitionStage`;
3. copy legacy `nextReviewAt` → `recognitionNextReviewAt`;
4. initialize production as new only when the item has enough Chinese cue data to create a valid production prompt;
5. keep legacy columns during P1 if dropping them makes migration unnecessarily risky;
6. do not delete existing review events.

Existing user-created `meaning` text must never be silently overwritten or machine-guessed as Chinese/English.

A safe compatibility path is preferred over a “clean” destructive migration.

---

# 7. Speaking redesigned for Chinese-native output practice

The current static phrase reveal should become a small scenario-based speaking drill.

## 7.1 Prompt structure

Create a curated content module such as:

`app/content/speaking-prompts.ts`

Each prompt should include:

- `id`
- `scenarioZh`
- `taskZh`
- `targetEnglish`
- `referenceAnswer`
- `alternativeAnswers[]`
- `usageNoteZh`
- optional `commonMistakeZh`

Example scenario:

- 情境：讨论中对方提出了一个你没考虑过的角度。
- 任务：先认可对方，再表达“我之前没这么想过”。
- 目标表达：`fair point`, `hadn’t considered ... that way`

## 7.2 Interaction

Recommended interaction:

1. show the Chinese scenario and task;
2. learner speaks before reveal;
3. optional browser TTS plays the reference answer;
4. reveal one reference answer and alternatives;
5. learner stores a short typed attempt/reflection;
6. learner self-rates difficulty.

P1 does **not** need speech recognition or pronunciation scoring.

The important improvement is the direction of practice: **communicative intention → English output**.

## 7.3 Persistence

Extend speaking persistence so the session may store:

- prompt id;
- typed attempt (optional);
- reflection;
- self-rating / difficulty;
- completion timestamp.

Keep one daily completed session as the P1 default; history UI may remain deferred.

---

# 8. Notes / reflection for Chinese-native learners

Keep the daily note lightweight.

Add bilingual prompts such as:

- `今天哪个英文表达最值得留下？`
- `我刚才哪句话只能想到中文，没能立刻说出英文？`
- `下一次遇到同样场景，我想直接说什么？`

Do not automatically translate everything the learner writes.

The note remains private learner data, not an AI-generated diary.

---

# 9. User preferences

Add a small user-scoped preference record.

Recommended table: `user_preferences`

Fields:

- `userKey` primary/unique key
- `scaffoldMode`: `zh-heavy | bilingual | english-first`
- `speechLocale`: start with `en-US`, allow `en-GB` if browser supports it
- `updatedAt`

P1 acceptance requirement:

> Changing scaffold mode on one signed-in device must be reflected on another device after reload.

---

# 10. Dashboard changes

The dashboard should answer three questions immediately:

1. **今天该学什么？**
2. **哪些是“看得懂但说不出”的？**
3. **完成最小学习闭环还差哪一步？**

Recommended real metrics:

- `待理解复习 / Recognition due`
- `待输出复习 / Production due`
- `今日已复习`
- `今日开口是否完成`
- `今日复盘是否完成`

The daily plan should become:

1. `理解复习` — English → meaning/usage
2. `输出复习` — Chinese intention → English
3. `开口` — one scenario
4. `复盘` — one tiny note

Progress percentage may use these four real blocks.

---

# 11. API / server changes

P1 should extend the existing server boundaries rather than move user scoping into the browser.

Expected changes:

- `/api/dashboard`
  - return scaffold preference;
  - return recognition / production due counts;
  - return bilingual vocabulary fields.

- `/api/vocabulary`
  - create/edit the new bilingual fields;
  - validate field lengths;
  - keep user ownership derived server-side.

- `/api/review`
  - require valid review `mode`;
  - schedule only the selected mastery track;
  - persist `mode` in review event.

- `/api/speaking`
  - persist prompt id / attempt / self-rating if included.

- new `/api/preferences`
  - read/update scaffold mode and speech locale.

All write routes must continue deriving the user from ChatGPT authentication headers server-side. A client payload must never be allowed to choose `userKey`.

---

# 12. UI copy strategy

This site is for Chinese-native learners, but the UI should not become a wall of Chinese.

Use three layers:

### Navigation / state

Bilingual or Chinese-first for low-friction operation.

Example:

`双向复习 Review`

### Learning target

English-first.

Example:

`That’s a fair point.`

### Explanation / contrast

Chinese when it makes the distinction faster and clearer.

Example:

`fair point` 不是“公平的观点”的字面翻译；这里表示“这个观点有道理 / 这点说得对”。

This hierarchy should be visible in typography, not only in wording.

---

# 13. P1 implementation phases

## P1.1 — Data compatibility + preferences

- migration for bilingual item fields;
- dual mastery fields;
- review event mode;
- user preferences table;
- no data loss migration tests.

## P1.2 — Bilingual vocabulary / expression library

- add/edit UI;
- word / phrase type;
- Chinese meaning + English definition;
- bilingual examples;
- collocations;
- transfer note and pronunciation note;
- update starter items.

## P1.3 — Dual-track review

- recognition queue;
- production queue;
- separate rating state;
- separate dashboard counts;
- review-event mode persisted.

## P1.4 — Scenario speaking

- curated bilingual scenario module;
- speak-before-reveal flow;
- reference answer + alternatives;
- TTS cue;
- persisted attempt/reflection/self-rating.

## P1.5 — Scaffold mode + dashboard

- `中文辅助较多 / 双语 / English-first`;
- cross-device persistence;
- bilingual navigation and state copy;
- four-block daily learning loop.

## P1.6 — QA and second gate

- lint;
- migrations inspected;
- unit tests;
- authenticated CRUD smoke test;
- signed-in cross-device persistence test;
- 360–430 px mobile viewport test;
- export actual implementation diff back to GitHub;
- **no production deployment** before code review.

---

# 14. Required tests

At minimum add tests for:

## Review scheduling

- recognition rating changes only recognition schedule;
- production rating changes only production schedule;
- event records contain correct `mode`;
- invalid mode rejected;
- one user cannot review another user's item.

## Migration / compatibility

- legacy vocabulary rows survive migration;
- legacy review stage is preserved as recognition state;
- existing `meaning` content is not overwritten;
- production review is not scheduled when a usable production cue does not exist.

## Preferences

- invalid scaffold mode rejected;
- preference persists and is returned by dashboard;
- client cannot set another user's preference.

## UI / rendered state

- Chinese text renders correctly;
- signed-out state still works;
- bilingual navigation renders;
- empty recognition and production queues have distinct explanations;
- existing error/loading states remain usable.

---

# 15. Acceptance criteria

P1 is ready for the next architecture gate only when all of the following are true:

- [ ] Existing P0 user data is preserved.
- [ ] A vocabulary item can store Chinese meaning and English definition separately.
- [ ] Phrase/chunk items are supported, not only words.
- [ ] Recognition and production have separate due states.
- [ ] Review events identify which mode was trained.
- [ ] A learner can practice `中文意图 → 英语表达` without seeing the answer first.
- [ ] Relevant Chinese-transfer warnings can be attached to learning items.
- [ ] Scaffold mode is user-scoped and cloud persisted.
- [ ] Dashboard counts come from real stored data.
- [ ] Signed-in CRUD works in Preview.
- [ ] Cross-device persistence is smoke-tested.
- [ ] Mobile layout is smoke-tested on a narrow viewport.
- [ ] Lint/tests pass.
- [ ] No production deployment has happened.
- [ ] Work exports the real implementation diff to GitHub for code-level review.

---

# 16. Explicit non-goals for P1

Do not add these just because they sound impressive:

- speech-to-text;
- pronunciation scoring;
- cloud audio storage;
- always-on AI tutor;
- LLM-generated definitions for every request;
- automatic translation of all notes;
- advanced FSRS tuning;
- social / leaderboard features;
- multi-user classroom administration;
- payment;
- production deployment.

These can be evaluated later after the bilingual output loop is proven useful.

---

# 17. Instructions to Work

When implementing this plan in ChatGPT Work / Sites:

1. Start from the current P0 implementation represented by PR #1 head; do not accidentally start from stale `main`.
2. Preserve the existing authenticated user boundary and D1 architecture.
3. Prefer additive, reversible migrations over destructive schema cleanup.
4. Keep P1 focused on Chinese-native learning mechanics; do not spend the cycle redesigning the brand.
5. Use Preview for implementation QA.
6. Run migrations, lint, unit tests, and rendered-state tests.
7. Perform an authenticated smoke test if a signed-in Preview session is available.
8. Perform a narrow mobile viewport smoke test.
9. Report deviations and deferred items explicitly.
10. Export the **actual implementation source/diff** back to GitHub.
11. **Do not deploy production.**

The next gate is code-level review of migration safety, bilingual data semantics, dual-track scheduling, user isolation, scaffold persistence, mobile behavior, and whether the product actually trains English output rather than merely translating English into Chinese.
