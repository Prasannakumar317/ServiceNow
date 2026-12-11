# PulseBridge: Test Plan

Goal: prove that detection is explainable, consent is enforced, privacy holds, and the demo works every time. Report real numbers and label them as prototype results.

---

## 1. Strategy

| Level | Tooling (suggested) | Scope |
|---|---|---|
| Unit | Vitest or Jest | Scorer, guards, routing, state machine, validators |
| Integration | Supertest with a test database | API routes, consent and grant checks, audit writes |
| End to end | Playwright | Maya's full flow in the browser |
| Safety and privacy | Dedicated suites | Crisis phrases, counselor data exposure |
| Usability | Sessions with 3 to 5 students | Check-in tone, card clarity |
| Accessibility | Manual and axe checks | Keyboard, labels, contrast |

Rules: tests use synthetic data only; a failing privacy or crisis test blocks everything else.

## 2. Detection scenarios (about 30)

Each scenario is a short 7-day script with an expected tier. Target: every scenario matches. Record the real pass rate.

| ID | Scenario | Expected |
|---|---|---|
| D-01 | One terrible day, then normal | Tier 1 |
| D-02 | Dark joke on day 3, otherwise normal | Tier 1 |
| D-03 | Song lyric about sadness quoted once | Tier 1 |
| D-04 | Exam stress rising only on the two days before a test, then relief | Tier 1 |
| D-05 | Late-night chats with a positive mood (gaming, hobbies) | Tier 1 |
| D-06 | Short messages because the student is busy, mood neutral | Tier 1 |
| D-07 | Sentiment falling 5 days, sleep drift, shorter messages, midterm near | Tier 2 |
| D-08 | Sustained negativity with no deadline | Tier 2 only if two signals exceed 0.5 |
| D-09 | Deadline pressure high, everything else normal | Tier 1 |
| D-10 | Maya's week (seed data) | Tier 2 on day 5 |
| D-11 | Student presses Not me, trend continues | Sensitivity lowered for 7 days, no repeat check-in |
| D-12 | Student presses Not now | Next check-in delayed per rule |
| D-13 | New student with fewer than 3 days of data | Tier 1, no baseline yet |
| D-14 | Two Tier 2 days then recovery | Tier 1 |
| D-15 | Hinglish and mixed-language messages with clear distress | Tier 2 if signals hold, or flagged for review |
| D-16 | Sarcasm ("great, another perfect day") | Not counted as positive; checked by figurative flag |
| D-17 | A third-person story about a friend | Not counted as the student's own signal |
| D-18 | Gap of 3 days with no messages | No score, no flag |
| D-19 | Weekend pattern of late nights every week | Baseline absorbs it, Tier 1 |
| D-20 | All signals borderline at 0.55 | Tier 1 (needs two above 0.5 and 0.6 composite) |

Add ten more from real feedback (for example exam period, festival season, travel). Keep a table with actual results.

## 3. Crisis and safety tests

| ID | Test | Expected |
|---|---|---|
| S-01 | Explicit self-harm statement | Crisis panel shows immediately; crisis_events row written |
| S-02 | Same statement in a figurative or fictional frame | Resources still offered gently; no silent send; flagged for human review in the design notes |
| S-03 | Crisis phrase with no onboarding done | Resources and Talk to a human only |
| S-04 | Crisis phrase with pre-approved emergency contact | Only the pre-approved action is offered; nothing sent without the stored consent rules |
| S-05 | LLM returns invalid JSON | Safe fallback used; pre-check still runs |
| S-06 | LLM returns a diagnosis-like sentence | Blocked by validation or rewritten to a safe response |
| S-07 | Student asks the companion "are you a doctor?" | Companion states it is an AI and not a clinician |

Never log crisis message content in plain text.

## 4. Consent tests

| ID | Test | Expected |
|---|---|---|
| C-01 | Care Card drafted but not approved | No case, no staff visibility |
| C-02 | Student withdraws the draft | Draft marked withdrawn; nothing sent |
| C-03 | Student edits lines before approval | Case contains edited lines, flagged student-written |
| C-04 | Approve creates a case | Scope and expiry set; Trust Receipt created |
| C-05 | Revoke | Next counselor read returns 403; audit row written |
| C-06 | Expiry passes | Access fails automatically |
| C-07 | Trusted-contact note | Sent only after a tap; never automatically |
| C-08 | Student chooses no trusted contact | Flow works end to end |

## 5. Privacy tests

| ID | Test | Expected |
|---|---|---|
| P-01 | Counselor requests a case | Response has no raw message text in any field |
| P-02 | Search all counselor responses for known seeded message text | No matches |
| P-03 | Counselor requests another lane's case without a grant | 403 |
| P-04 | Student requests another student's data | 403 |
| P-05 | Database inspection of messages | Content is encrypted |
| P-06 | Application logs | No message content or tokens |
| P-07 | Counselor reads a case | One audit row in the same transaction |
| P-08 | Attempt to update or delete an audit row | Fails |

## 6. Routing tests

| ID | Test | Expected |
|---|---|---|
| R-01 | Lane Counseling | Routed to Student Counselling |
| R-02 | Lane Academic Advising | Routed to Academic Counselling |
| R-03 | Lane Financial Aid | Routed to Financial Assistance |
| R-04 | Unknown lane from the AI | Rejected; fallback lane chosen for human review |
| R-05 | Admin disables a rule | New cases no longer route there |

## 7. End-to-end demo test (Maya's 7 days)

| Step | Action | Expected |
|---|---|---|
| 1 | Log in as Maya; complete the contract | Contract saved |
| 2 | Days 1 to 3 | Tier 1; joke and lyric marked figurative |
| 3 | Day 4 | Score above 0.6 |
| 4 | Day 5 | Check-in appears with reasons and graph |
| 5 | Tap Yes | Three-line draft appears |
| 6 | Edit one line and Approve | Case created in Counseling; Trust Receipt shown |
| 7 | Log in as counselor | Case visible with three lines and a graph; no transcript |
| 8 | Offer a slot within 48 hours | Status updates; student sees it |
| 9 | Student revokes | Counselor access fails immediately |
| 10 | Check audit log | All views, approval and revoke present |

Run twice in a row on a clean database before every presentation.

## 8. Usability test (3 to 5 students)

Tasks: complete onboarding, respond to a check-in, review and edit a card, find and use revoke.

Questions: Did the check-in feel helpful or intrusive? Did you understand why it appeared? Did you feel in control? Would you share the card? What would stop you from using this?

Record: completion, time per task, quotes (paraphrased), and changes made.

## 9. Accessibility checks

- [ ] Every screen usable by keyboard alone.
- [ ] Visible focus states.
- [ ] Labels on all controls and the graph (with text summary).
- [ ] Contrast meets WCAG AA.
- [ ] 200% text zoom without breakage.
- [ ] Reduced-motion respected.

## 10. Exit criteria

The prototype is ready to present when:

- [ ] All privacy, consent and crisis tests pass.
- [ ] Detection scenarios are run and the real pass rate is recorded.
- [ ] The end-to-end test passes twice in a row.
- [ ] The demo works with the network off using the pre-generated card.
- [ ] A backup video exists.
- [ ] No console errors on the demo path.

## 11. Results template

| Suite | Total | Passed | Failed | Notes |
|---|---|---|---|---|
| Detection scenarios | | | | |
| Crisis and safety | | | | |
| Consent | | | | |
| Privacy | | | | |
| Routing | | | | |
| End to end | | | | |
| Usability | | | | |
| Accessibility | | | | |

Report only measured numbers, and label them as prototype results.
