# PulseBridge: Product Requirements Document (PRD)

**Track:** 02, Early Warning System (ServiceNow Co-Innovation Day)
**Status:** Prototype specification, v1.0
**One-line pitch:** A consent-first AI companion that lets a struggling student ask for help early, on their own terms, and turns that request into one student-approved case that reaches the right campus office without the student retelling their story.

> Guiding principle: **the student, not the system, decides when and what the university learns.**

---

## 1. Problem

The scenario given in the challenge:

| Fact | Value |
|---|---|
| Rise in mental-health referrals | 40% |
| Departments with fragmented support | 12 |
| Typical wait for a first appointment | 3 weeks |

These figures describe the scenario. They are not measured results of PulseBridge.

Two failures follow:

1. The university cannot see distress early, because students hide it from friends, family and staff but speak openly to an AI.
2. A student who finally asks for help must repeat their story to each office and then wait weeks.

## 2. Target user

**One user:** an overwhelmed university student who masks escalating distress in public but uses an AI companion as a private outlet.

Persona, "Maya": second-year student, exams in five days, messages the companion after 1 AM, has pulled back from friends, does not want her family or professors to know.

## 3. Goals and non-goals

### Goals
- G1. Detect a sustained negative trend early, using signals the student can see and understand.
- G2. Offer help only with the student's consent, collected in advance while calm.
- G3. Send the university three approved lines, never a transcript.
- G4. Create one routed, revocable case so the student never retells their story.
- G5. Shorten time to first support with a triage call or bridge session within days.
- G6. Keep humans responsible for every clinical decision.

### Non-goals
- Diagnosing any condition or deciding clinical risk.
- Replacing counselors, clinicians or crisis services.
- Reporting students automatically or silently.
- Catching every student. The system makes asking for help easier and states this limit openly.
- Full university system integration (future work).

## 4. User stories

| ID | As a... | I want... | So that... |
|---|---|---|---|
| US-1 | Student | to set my trusted contact, message and threshold while calm | I am never asked for consent mid-crisis |
| US-2 | Student | to choose a peer, a trusted adult, a campus contact, or nobody | the product works even if I have no close friend |
| US-3 | Student | to talk privately with a companion | I can vent without being watched |
| US-4 | Student | to see why the companion is checking in | the check-in feels fair, not creepy |
| US-5 | Student | to answer Not me or Not now | I stay in control |
| US-6 | Student | to edit and approve a 3-line card before anyone sees it | the university learns only what I choose |
| US-7 | Student | a receipt of what was shared, with one-tap revoke | I can trust the system |
| US-8 | Student in danger | immediate crisis resources and a human handoff | I am never left alone with a bot |
| US-9 | Counselor | a clean triage card with lane and 7-day trend | I can prioritize without reading chats |
| US-10 | Admin | to edit lane-to-department routing | the product fits my university |

## 5. Functional requirements

### Consent and onboarding
- FR-1. Onboarding collects: trusted contact (peer, adult, campus contact, or none), pre-written message, tone, and threshold in days.
- FR-2. The pre-written message is never sent without a tap from the student.
- FR-3. Students who skip onboarding get safe defaults: crisis resources and Talk to a human only.

### Companion
- FR-4. Chat is private by default and shows a plain-language privacy badge.
- FR-5. Every message passes a safety pre-check for explicit crisis language before any other processing.
- FR-6. The companion never diagnoses, never claims to be a clinician, and reminds the student it is an AI.

### Detection
- FR-7. Four signals per day: sentiment, sleep-hour drift, withdrawal, deadline pressure.
- FR-8. A rule-based composite score over a 7-day window against the student's own baseline.
- FR-9. Tier 2 requires 3 consecutive days at or above 0.6 with at least two signals above 0.5.
- FR-10. Figurative language (jokes, lyrics, quotes) is down-weighted.
- FR-11. A single bad day never triggers a check-in.

### Check-in
- FR-12. At Tier 2 the companion explains why it is asking and shows the 7-day graph.
- FR-13. Student responses: Yes, Not me, Not now. Not me lowers sensitivity for 7 days. Not now delays the next check-in.
- FR-14. Repeated skips trigger a lighter option (a 2-minute grounding exercise), not repeated pop-ups.

### Care Card and Care Passport
- FR-15. An AI drafts three lines: core stressor, observed pattern, recommended lane. No quotes from the chat.
- FR-16. The student can edit any line, approve, or withdraw.
- FR-17. Approval creates a case routed by lane, with a consent scope and expiry.
- FR-18. Edited lines are flagged as student-written.
- FR-19. The student can revoke access at any time. Revoke ends future access immediately.

### Counselor view
- FR-20. Queue by lane and priority; case view shows three lines, 7-day graph, recommended lane, and a slot offer.
- FR-21. The counselor API never returns raw messages.
- FR-22. Every view is written to an append-only audit log.

### Crisis (Tier 3)
- FR-23. Explicit crisis language shows crisis resources and a Talk to a human now button immediately.
- FR-24. Only actions the student pre-approved can be triggered. Nothing is sent silently.

### Support while waiting
- FR-25. A bridge plan offers a daily 2-minute grounding task and optional anonymous peer pods.

### Trust
- FR-26. A Trust Receipt after every share shows what was sent, to whom and when.
- FR-27. The student can view their own audit log.

### Admin
- FR-28. Admin edits the lane-to-department routing table.

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Privacy | Raw chat encrypted at rest; role checks enforced on the server |
| Explainability | Every tier has stored reasons shown to the student |
| Safety | Crisis pre-check runs on every message; scripted safe responses for self-harm topics |
| Accessibility | Keyboard navigation, screen-reader labels, sufficient contrast |
| Performance | Chat reply under 3 seconds typical; card draft under 8 seconds |
| Reliability | Demo works offline from seeded data; backup recording exists |
| Data | Pseudonymous IDs and synthetic data in the demo; retention limits defined |

## 7. Scope

| MVP (build) | Future work (describe only) |
|---|---|
| Consent contract and onboarding | On-device chat storage with student-held keys |
| Companion chat with safety pre-check | Multilingual and Hinglish support |
| Detection engine and 7-day graph | Real calendar and university system integration |
| Check-in with Yes, Not me, Not now | Appointment scheduling |
| Care Card draft, edit, approve | Anonymous peer pods with trained moderators |
| Case routing, scope, expiry, audit | Aggregate analytics dashboard |
| Counselor triage view | Automated notifications |
| Trust Receipt and revoke | Trained classifier replacing the rules |

## 8. Success metrics

All are design targets, not proven results. Report real prototype numbers where tested.

| Metric | Today (scenario) | Target |
|---|---|---|
| Time to first support | About 21 days | Under 3 days |
| Times a student repeats their story | Up to 12 | 0 |
| Data shared with the university | Full history | 3 lines, student-approved |
| Detection test scenarios classified as expected | Not measured | Report the real percentage |
| Check-in acceptance rate in usability test | Not measured | Report the real percentage |

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Students do not trust a university-run AI | Student-owned data, Trust Receipt, no default visibility |
| Misclassification (missed or false alarm) | Explicit-statement rules for Tier 3, student confirmation before any flag, documented false-positive policy |
| Trusted contact is unsafe or never agreed | Optional contact, never auto-sent, allow campus contact only |
| Demand overloads the counseling queue | Triage lanes, bridge plan, counselor-set priority |
| AI says something harmful | Scripted safe responses, validated outputs, no diagnosis |
| Over-reliance on the AI | Gentle nudges toward real people |
| Legal limits on revoke | State plainly that revoke ends future access but cannot erase a clinician's own notes |

## 10. Open questions

1. Which university data protection law applies (for example DPDP, FERPA or GDPR)?
2. Who at the university is accountable for a missed case?
3. Does the university allow a Tier 3 emergency contact to be triggered?
4. Which languages must the first version support?

## 11. Acceptance criteria for the prototype

- A seeded student reaches Tier 2 on day 5 of the demo data and a joke or lyric stays Tier 1.
- Approving a card creates a case in the correct lane with scope and expiry.
- The counselor API never returns raw message text.
- Revoke blocks the counselor immediately and writes an audit row.
- A crisis phrase always shows resources and never sends anything silently.
