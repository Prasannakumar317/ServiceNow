# PulseBridge: Tasks

Work top to bottom. One task at a time. Commit as `T-<id>: description`. Check the box only when the acceptance check passes and `rules.md` section 8 is satisfied.

Priority: **P1** must have for the demo, **P2** should have, **P3** nice to have.

---

## Phase 0: Scope and setup

- [ ] **T-001 (P1)** Confirm the hero story "Maya's 7 days" and the three screens. *Accept:* one-page scope agreed by the team.
- [ ] **T-002 (P1)** Write the Tier 3 rule on one slide. *Accept:* rule matches `prd.md` FR-23 and FR-24.
- [ ] **T-003 (P1)** Create the monorepo (web, api, docs, data, tests) with lint, formatting and TypeScript strict. *Accept:* both apps start; `npm test` runs.
- [ ] **T-004 (P1)** Add `.env.example` and a README with run instructions. *Accept:* a new machine can run the project from the README.

## Phase 1: Data and auth

- [ ] **T-010 (P1)** Prisma schema for all tables in `architecture.md`. *Accept:* migration runs cleanly.
- [ ] **T-011 (P1)** Seed script: users (student, counselor, admin), routing rules, academic events, Maya's 7 days. *Accept:* seed is repeatable.
- [ ] **T-012 (P1)** Login with roles and server-side route guards. *Accept:* wrong role gets 403.
- [ ] **T-013 (P1)** Append-only audit logger. *Accept:* no update or delete path exists.

## Phase 2: Consent contract

- [ ] **T-020 (P1)** Consent API (`GET, PUT /consent`) with validation. *Accept:* contract saves and reloads.
- [ ] **T-021 (P1)** Onboarding UI including the no-trusted-person option and a summary step. *Accept:* all contact types work.
- [ ] **T-022 (P2)** Safe defaults for students who skip onboarding. *Accept:* crisis resources and Talk to a human only.

## Phase 3: Companion and safety

- [ ] **T-030 (P1)** Chat UI with privacy badge and Talk to a human button. *Accept:* works on a phone-width screen.
- [ ] **T-031 (P1)** `POST /chat/messages` with encrypted storage. *Accept:* database shows no plaintext message.
- [ ] **T-032 (P1)** Safety pre-check on every message. *Accept:* crisis phrase returns the crisis panel and writes crisis_events.
- [ ] **T-033 (P1)** AI gateway: companion reply, signal extraction, card draft, with schema validation and fallbacks. *Accept:* invalid output is rejected and replaced by a fallback.
- [ ] **T-034 (P2)** Versioned prompt files. *Accept:* prompts load from `modules/ai/prompts`.

## Phase 4: Detection

- [ ] **T-040 (P1)** Daily rollup of signals. *Accept:* seeded days produce the expected rows.
- [ ] **T-041 (P1)** Scorer with weights and thresholds in one config file. *Accept:* matches `architecture.md` section 5.
- [ ] **T-042 (P1)** False-positive guards (single-day spike, figurative language, per-student baseline). *Accept:* joke and lyric stay Tier 1.
- [ ] **T-043 (P1)** Stored reasons per tier decision. *Accept:* every Tier 2 has readable reasons.
- [ ] **T-044 (P1)** Detection unit tests with about 30 scenarios (see `test.md`). *Accept:* real accuracy number recorded.

## Phase 5: Check-in

- [ ] **T-050 (P1)** Trajectory graph with four signal toggles and a text alternative. *Accept:* matches seeded data.
- [ ] **T-051 (P1)** Check-in screen with Yes, Not me, Not now. *Accept:* Not me lowers sensitivity for 7 days; Not now delays the next check-in.
- [ ] **T-052 (P2)** Lighter option after repeated skips (2-minute grounding). *Accept:* no repeated pop-up.

## Phase 6: Care Card and Passport

- [ ] **T-060 (P1)** Draft endpoint returning three lines. *Accept:* no chat quotes; lane is from the routing table.
- [ ] **T-061 (P1)** Editor with Approve and Withdraw, and student-written markers. *Accept:* edits persist and are flagged.
- [ ] **T-062 (P1)** Approval creates a case with consent scope and expiry. *Accept:* case appears in the right lane.
- [ ] **T-063 (P1)** Access grant check on case reads. *Accept:* read fails after revoke or expiry.
- [ ] **T-064 (P1)** Case state machine. *Accept:* transitions match `architecture.md` section 8.

## Phase 7: Counselor and admin

- [ ] **T-070 (P1)** Triage queue with lane filter. *Accept:* only granted cases appear.
- [ ] **T-071 (P1)** Case view: three lines, 7-day graph, slot offer, status update. *Accept:* no raw text anywhere in the response.
- [ ] **T-072 (P1)** Audit row on every case view. *Accept:* one row per view, in the same transaction.
- [ ] **T-073 (P3)** Admin routing-rule editor. *Accept:* changes affect new cases.

## Phase 8: Trust and support

- [ ] **T-080 (P1)** Trust Receipt after approval. *Accept:* shows what, to whom, when.
- [ ] **T-081 (P1)** Revoke endpoint and button. *Accept:* counselor access ends on the next request.
- [ ] **T-082 (P2)** Student audit log screen. *Accept:* matches audit rows for that student.
- [ ] **T-083 (P2)** Bridge plan with a daily 2-minute task. *Accept:* task changes per day.
- [ ] **T-084 (P3)** Anonymous peer pod entry point (stub). *Accept:* clearly labeled as future work.

## Phase 9: Quality

- [ ] **T-090 (P1)** Privacy tests: counselor API never returns messages. *Accept:* automated test passes.
- [ ] **T-091 (P1)** Consent tests: nothing leaves without approval. *Accept:* automated test passes.
- [ ] **T-092 (P1)** Crisis tests. *Accept:* phrases always show resources and nothing is sent silently.
- [ ] **T-093 (P2)** Accessibility pass (keyboard, labels, contrast). *Accept:* checklist in `design.md` section 7.
- [ ] **T-094 (P2)** Usability test with 3 to 5 students. *Accept:* results recorded in `test.md`.

## Phase 10: Demo and pitch

- [ ] **T-100 (P1)** Scripted demo with Maya's 7 days and a fixed demo date. *Accept:* two clean runs.
- [ ] **T-101 (P1)** Pre-generated Care Card as a fallback for the live call. *Accept:* demo works with the network off.
- [ ] **T-102 (P1)** Backup video of the full flow. *Accept:* recorded and stored.
- [ ] **T-103 (P1)** Pitch deck: problem, solution, flow diagram, Tier 3 rule, metrics, what we do not do. *Accept:* three-minute rehearsal.
- [ ] **T-104 (P2)** Judge Q and A sheet for the five likely questions. *Accept:* each answer fits in three sentences.

## Dependencies

```
T-010 -> T-011 -> T-012 -> T-020 -> T-021
T-031 -> T-033 -> T-040 -> T-041 -> T-042 -> T-044
T-041 -> T-050 -> T-051 -> T-060 -> T-061 -> T-062 -> T-063 -> T-070 -> T-071
T-062 -> T-080 -> T-081
```

## Cut order if time runs short

Drop in this order: T-084, T-073, T-083, T-052, T-082, T-094. Never drop T-032, T-062, T-063, T-071, T-081 or the privacy and crisis tests.
