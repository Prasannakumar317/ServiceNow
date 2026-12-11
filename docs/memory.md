# PulseBridge: Project Memory

This file is the shared memory between work sessions and between humans and AI agents. Read it at the start of every session. Update it at the end of every task. Keep entries short and dated.

---

## 1. Project snapshot

| Item | Value |
|---|---|
| Name | PulseBridge |
| Event / track | ServiceNow Co-Innovation Day, Track 02 Early Warning System |
| One-line idea | Consent-first AI companion that turns private distress into a student-approved, routed, revocable case |
| Core principle | The student, not the system, decides when and what the university learns |
| Hero demo | "Maya's 7 days" |
| Stage | Prototype build |
| Source docs | prd.md, architecture.md, rules.md, design.md, tasks.md, test.md |

## 2. Current status

Update this block after each task.

| Field | Value |
|---|---|
| Last completed task | None yet |
| In progress | None |
| Next task | T-001 |
| Blockers | None |
| Last demo run | Not yet |

## 3. Decisions log

Add a row for each decision. Do not delete old rows; mark them superseded.

| Date | Decision | Reason | Status |
|---|---|---|---|
| Start | Detection uses plain rules plus a score, not a trained model | Explainable and testable | Active |
| Start | Student confirms before any risk status is raised | Consent first, fewer false alarms | Active |
| Start | University receives three approved lines, never a transcript | Psychological safety, data minimization | Active |
| Start | Tier 3 never sends silently; uses only pre-approved actions | Resolves the consent vs duty-of-care tension | Active |
| Start | Trusted contact can be peer, trusted adult, campus contact, or none | Students without close friends must still be served | Active |
| Start | Modular monolith with React, Express, PostgreSQL or SQLite, Prisma | Fastest to build and demo | Active |
| Start | University systems are mocked; integration is future work | Honest scope | Active |
| Start | Chat privacy is simulated with server-side per-student encryption | On-device storage is future work; stated openly | Active |

## 4. Key constants

Keep these in one config file in code. This table is the reference.

| Constant | Value |
|---|---|
| Signal weights | sentiment 0.35, sleep 0.25, withdrawal 0.20, deadline 0.20 |
| Tier 2 rule | score >= 0.6 for 3 consecutive days and at least two signals > 0.5 |
| Late-night window | 1 AM to 5 AM |
| Detection window | 7 days |
| Deadline horizon | 14 days |
| Not me effect | Lower sensitivity for 7 days |
| Default case expiry | 14 days |
| Target time to first support | Under 3 days (design target, not a result) |

## 5. Glossary

| Term | Meaning |
|---|---|
| Ulysses contract | Consent and rules set in advance while the student is calm |
| Care Card | Three approved lines: core stressor, observed pattern, recommended lane |
| Care Passport | The routed, revocable case created from an approved Care Card |
| Lane | The support route, such as Counseling, Academic Advising, Financial Aid |
| Trust Receipt | A record after every share of what was sent, to whom and when |
| Bridge Pack / Bridge plan | Daily 2-minute grounding tasks and optional peer pods while waiting |
| Tier 1, 2, 3 | Everyday venting, rising distress, high or imminent risk |
| Not me / Not now | Student responses that lower sensitivity or delay the next check-in |

## 6. Honest limits to repeat in the pitch

- PulseBridge does not catch every student; it makes asking for help easier and faster.
- Metrics are design targets, not proven outcomes.
- The system is a bridge to humans, not a crisis service.
- Revoke ends future access; it cannot erase a clinician's own notes.

## 7. Open questions

| Question | Owner | Status |
|---|---|---|
| Which data protection law applies (DPDP, FERPA, GDPR)? | Team | Open |
| Who at the university is accountable for a missed case? | Team | Open |
| Which languages must version one support? | Team | Open |
| Does the university allow triggering an emergency contact? | Team | Open |

## 8. Known issues and risks

| ID | Issue | Impact | Plan |
|---|---|---|---|
| R-1 | Live LLM output may vary during the demo | Demo risk | Pre-generated card as fallback |
| R-2 | Code-mixed language such as Hinglish may be misread | Detection quality | Test samples; tell the student the AI may misread |
| R-3 | Success could add load to the counseling queue | Operations | Triage lanes, bridge plan |
| R-4 | Scope creep | Delivery | Follow the cut order in tasks.md |

## 9. Session log

Add the newest entry at the top.

```
### YYYY-MM-DD, session N
- Done: T-xxx, T-xxx
- Decisions: (link to the decisions log row)
- Surprises: ...
- Next: T-xxx
```

## 10. Notes for AI agents

- Always restate the task and its acceptance check before coding.
- Prefer the safer, more private, more reversible option and record the choice here.
- Never put real student data in seeds, tests or logs.
- If this file and another doc disagree, stop and ask; then fix whichever is wrong.
