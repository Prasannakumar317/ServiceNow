# PulseBridge: Architecture

**Style:** modular monolith (one codebase, clear module boundaries)
**Goal:** a demonstrable, explainable, privacy-first prototype that can grow into a production system.

---

## 1. System overview

```
[ React web app ]  <--HTTPS-->  [ Express API ]  -->  [ PostgreSQL / SQLite ]
  student + counselor            |   |   |   |
  + admin (role-gated)           |   |   |   +--> audit (append-only)
                                 |   |   +------> cases + routing + grants
                                 |   +----------> detection (rules)
                                 +--------------> AI gateway --> LLM API
```

| Layer | Technology | Responsibility |
|---|---|---|
| Web app | React, Vite, Tailwind CSS, TypeScript | Onboarding, chat, check-in, card approval, consent dashboard, counselor and admin views |
| API | Node.js, Express, TypeScript | Authentication, chat, consent, cases, audit |
| Detection module | Plain TypeScript rules | Signal rollup, tier scoring, false-positive guards |
| AI gateway | One module wrapping the LLM API | Companion replies, signal extraction, Care Card draft, schema validation |
| Safety module | Rules plus a classifier call | Crisis pre-check on every message |
| Routing and cases | Rule table and state machine | Lane to department, status, scope and expiry |
| Audit service | Append-only table | Every view, send, approval and revoke |
| Database | PostgreSQL with Prisma (SQLite acceptable for the demo) | All persistent data |

## 2. Privacy zones

| Zone | Contents | Who can read |
|---|---|---|
| Private to the student | Raw chat, daily signals, tier reasons | The student only |
| The student decides | Check-in response, Care Card draft | The student only until approved |
| University side, consented and logged | Approved Care Card, 7-day graph, case status | Authorized staff, within scope and expiry |

Prototype note: a production system would keep chat on the device or under a student-held key. The prototype simulates this with per-student encryption on the server and states this openly.

## 3. Data flow

| # | Stage | Input | Output | Stored in |
|---|---|---|---|---|
| 1 | Onboarding contract | Student choices | Consent contract | consent_contract |
| 2 | Chat | Message | Reply | messages (encrypted) |
| 3 | Safety pre-check | Message | Crisis flag | crisis_events if flagged |
| 4 | Signal extraction | Message | JSON: sentiment, sleep_mention, figurative, explicit_crisis | Used for rollup, then discarded |
| 5 | Daily rollup | Signal JSON, send times, lengths | One row per day | daily_signals |
| 6 | Trajectory scoring | 7 daily rows | Composite score, tier, reasons | trajectories |
| 7 | Context check | Score, academic events | Final tier | trajectories |
| 8 | Check-in | Tier and reasons | Yes, Not me, or Not now | checkins |
| 9 | Care Card draft | Rollup numbers, confirmed themes | Draft card | care_cards (draft) |
| 10 | Student approval | Draft | Approved card | care_cards (approved) |
| 11 | Case and routing | Approved card, routing rules | Case, access grant | cases, access_grants |
| 12 | Counselor triage | Case | Status, slot offer | audit_log |
| 13 | Bridge plan | Case status | Daily tasks | bridge_plans |
| 14 | Receipt, revoke, expiry | Case, grants | Receipt, closed grant | trust_receipts, audit_log |

Tier 3 path: stage 3 goes straight to crisis resources, the Talk to a human now button, and only actions the student pre-approved in stage 1. Nothing is sent silently.

## 4. Data model

| Table | Key fields |
|---|---|
| users | id, role (student, counselor, admin), display_name, email, created_at |
| consent_contract | id, student_id, contact_name, contact_type, prewritten_message, tone, threshold_days, active, created_at |
| messages | id, student_id, session_id, content_encrypted, length, sent_at |
| daily_signals | id, student_id, date, sentiment_score, sleep_drift, withdrawal_score, deadline_pressure, late_night_count |
| trajectories | id, student_id, date, composite_score, tier, reasons_json |
| checkins | id, student_id, tier, shown_at, response, next_checkin_after |
| care_cards | id, student_id, stressor, pattern, lane, student_edited, status (draft, approved, withdrawn), approved_at |
| cases | id, card_id, lane, status, consent_scope, expires_at, assigned_to |
| access_grants | id, case_id, role, fields_allowed, expires_at, revoked_at |
| audit_log | id, actor_id, action, object_id, created_at (append-only) |
| trust_receipts | id, student_id, case_id, summary, created_at |
| routing_rules | id, lane, department, active |
| academic_events | id, name, date, cohort |
| bridge_plans | id, student_id, items_json, status |
| crisis_events | id, student_id, trigger, resources_shown, handoff_requested, created_at |

Constraints:
- audit_log is insert-only. No update or delete permissions for the application role.
- access_grants must exist and be unexpired and unrevoked for a counselor to read a case.
- messages are never joined into any counselor-facing query.

## 5. Detection engine

| Signal | Measurement | Weight |
|---|---|---|
| Sentiment trend | Daily average from -1 to 1, slope over 7 days | 0.35 |
| Sleep-hour drift | Share of messages between 1 and 5 AM compared with the student's baseline | 0.25 |
| Withdrawal | Drop in message length and frequency compared with baseline | 0.20 |
| Deadline pressure | Days to next academic event within 14 days (amplifier, never triggers alone) | 0.20 |

```
score = 0.35*sentiment + 0.25*sleep + 0.20*withdrawal + 0.20*deadline   (each normalized 0..1)
Tier 2 : score >= 0.6 for 3 consecutive days AND at least two signals > 0.5
Tier 1 : otherwise
Tier 3 : only from the safety pre-check (explicit crisis language), independent of score
```

All thresholds are starting values to tune on the test set.

Guards: ignore single-day spikes; down-weight figurative language; the student confirms before any status is raised; Not me lowers sensitivity for 7 days; baselines are per student.

## 6. AI gateway

The gateway is the only module that calls the LLM. Every call returns validated JSON or is rejected with a safe fallback.

| Call | Input | Output | Fallback |
|---|---|---|---|
| Companion reply | Recent messages, safety rules | Short empathetic reply | Scripted supportive reply |
| Signal extraction | One message | sentiment, sleep_mention, figurative, explicit_crisis | Neutral values |
| Care Card draft | 7-day rollup, student-confirmed themes | stressor, pattern, lane | Template card for the student to fill |

Rules: schema-validate outputs, cap input length, never send other students' data, log prompts and outputs without raw identifiers, cache the demo card.

## 7. API surface

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/login | Log in |
| GET, PUT | /consent | Read or update the contract |
| POST | /chat/messages | Send a message and get a reply |
| GET | /signals/trajectory | 7-day graph with reasons |
| GET | /checkins/pending | Pending check-in |
| POST | /checkins/:id/respond | Yes, Not me, Not now |
| POST | /care-cards/draft | Generate the three lines |
| PUT | /care-cards/:id | Edit |
| POST | /care-cards/:id/approve | Approve and create the case |
| POST | /care-cards/:id/withdraw | Withdraw |
| GET | /cases | Counselor queue |
| GET | /cases/:id | Case view (writes an audit row) |
| PATCH | /cases/:id/status | Update status or offer a slot |
| POST | /cases/:id/revoke | Student revokes |
| GET | /receipts | Trust Receipts |
| GET | /audit | Student's audit log |
| POST | /crisis/handoff | Request a human now |
| GET, PUT | /admin/routing-rules | Edit routing |

## 8. Case state machine

```
Draft -> Approved -> Routed -> Under Review -> Slot Offered -> In Progress -> Resolved
                         \-> Revoked (any time, by the student)
                         \-> Expired (automatic, at expires_at)
```

## 9. Folder structure

```
pulsebridge/
  apps/
    web/src/{pages,components,api,state}
    api/src/
      routes/
      modules/{detection,ai,consent,cases,audit,safety}
      db/                      Prisma schema, migrations, seed
  data/seed/                   Maya's 7 days and test scenarios
  docs/                        prd.md, architecture.md, rules.md, design.md, tasks.md, memory.md, test.md
  tests/                       detection, consent, privacy, routing, crisis
```

## 10. Security

- HTTPS everywhere; encrypt message content at rest.
- Server-side role checks on every route; the UI is never the only gate.
- Append-only audit log.
- API keys in environment variables, never committed.
- Pseudonymous IDs and synthetic data in the demo.
- Retention limits; delete data on revoke or when the student leaves.
- Discreet app naming and notifications for shared devices.

## 11. Key decisions

| Decision | Reason |
|---|---|
| Rules plus a score for detection, not a trained model | Explainable and testable in a hackathon |
| Student confirms before any risk status | Keeps consent first and limits false positives |
| Three lines instead of transcripts | Preserves psychological safety and minimizes data |
| Modular monolith | Fastest to build and demo; modules can be split later |
| Mock the university systems | Integration is future work and is described as such |
| ServiceNow-style case model | Matches the sponsor's strengths: cases, routing, SLAs, audit |

## 12. Deployment

- Web and API on a free tier (for example Vercel and Render), plus a local copy as backup.
- Environment variables for the LLM key and database URL.
- Seed script loads Maya's 7 days and a fixed demo date so the calendar logic is repeatable.
