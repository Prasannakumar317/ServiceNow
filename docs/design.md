# PulseBridge: Design Guide

The interface has to feel safe before it feels smart. A distressed student will leave at the first sign of pressure, surveillance or judgment.

---

## 1. Design principles

1. **Calm, not clinical.** Soft colors, generous space, short sentences.
2. **Explain before asking.** Say why before every request.
3. **The student is in control.** Every consent action has an equally easy no.
4. **Show, don't claim.** Privacy promises are visible (badges, receipts, audit log), not just written.
5. **No pressure.** No countdowns, guilt, or repeated pop-ups.
6. **Human first.** A Talk to a human option is always one tap away.

## 2. Tone of voice

| Do | Avoid |
|---|---|
| "I noticed your late nights this week. Want to look at this together?" | "Warning: risk detected." |
| "You decide what gets shared." | "We will notify your counselor." |
| "Not now is okay." | "Are you sure you want to ignore this?" |
| "I'm an AI, so I may misread you. Tell me if I do." | "I understand exactly how you feel." |

Reading level: plain English, short sentences, no medical terms in student-facing text.

## 3. Design tokens

### Color (light theme; provide a dark variant using the same roles)

| Role | Value | Use |
|---|---|---|
| Background | #F7F8FA | App background |
| Surface | #FFFFFF | Cards, chat panel |
| Primary | #3B6FB6 | Main actions |
| Primary soft | #E6EEF9 | Highlights, selected states |
| Calm accent | #4FA39B | Privacy badge, success, bridge plan |
| Text | #1F2933 | Body text |
| Text muted | #5F6B7A | Secondary text |
| Border | #D9DEE5 | Dividers |
| Support (not alarm) | #D98B4A | Rising trend marker |
| Crisis | #B4423A | Crisis resources only |

Rules: never use red for a normal trend. Contrast must meet WCAG AA. Color is never the only signal.

### Typography
- Family: Inter or system sans-serif.
- Sizes: 14 (small), 16 (body), 20 (section), 28 (page title). Line height 1.5.

### Spacing and shape
- 4-point spacing scale (4, 8, 12, 16, 24, 32).
- Radius 12 for cards, 999 for chips and chat bubbles.
- Subtle shadows only.

## 4. Screens

### Student app

| Screen | Purpose | Key elements |
|---|---|---|
| Onboarding contract | Set consent while calm | Privacy promises in plain language; trusted contact picker (peer, trusted adult, campus contact, none); message editor with a tone choice; threshold slider in days; summary before saving |
| Companion chat | Private conversation | Chat bubbles; privacy badge; Talk to a human button always visible; quiet typing indicator |
| Check-in | Explain and offer | One paragraph on why; 7-day graph with the four signals; buttons Yes, Not me, Not now |
| Care Card approval | Student decides what is shared | Three editable lines; preview of exactly what the office will see; Approve and Withdraw with equal weight |
| Trust and consent dashboard | Visible control | Trust Receipts; active access with expiry; Revoke; audit log |
| Bridge plan | Support while waiting | One daily 2-minute grounding task; optional peer pod link |
| Crisis panel | Immediate help | Crisis lines, Talk to a human now, only pre-approved actions; no extra steps |

### Counselor app

| Screen | Purpose | Key elements |
|---|---|---|
| Triage queue | Prioritize | Cases by lane and priority; filters; status chips |
| Case view | Understand quickly | Three lines with student-written markers; 7-day graph; recommended lane; slot offer; status update; clear note that there is no transcript |

### Admin
- Routing rules table: lane, department, active toggle.

## 5. Key flows

1. **Onboarding:** welcome, privacy promises, choose contact (or none), write message, set threshold, review, save.
2. **Check-in to case:** check-in, Yes, review three lines, edit, Approve, case created, Trust Receipt, bridge plan.
3. **Not me or Not now:** acknowledge kindly, offer a light tool, no repeat for the set period.
4. **Revoke:** dashboard, Revoke, confirmation, receipt updated, counselor access ends.
5. **Crisis:** crisis panel appears immediately, resources first, handoff on request.

## 6. Core components

| Component | Notes |
|---|---|
| ChatBubble | Distinct student and companion styles; plain text only |
| PrivacyBadge | Always visible in chat: "Private to you" |
| TrajectoryGraph | 7-day line with four signal toggles; labeled axes; text alternative |
| TierBadge | Counselor side only; neutral wording |
| CareCardEditor | Three fields with counters; shows student-written markers |
| ConsentSummary | Plain-language recap of contract |
| TrustReceiptCard | What, to whom, when, Revoke |
| CrisisPanel | High contrast, no clutter |
| EmptyState, ErrorState, LoadingState | Required for every data screen |

## 7. Accessibility

- Full keyboard operation and visible focus states.
- Screen-reader labels on all controls and on the graph (with a text summary).
- Minimum 44 px touch targets.
- Respect reduced-motion settings; no flashing.
- Text scales to 200% without breaking.
- Use clear error messages with a way to fix them.

## 8. Privacy by design in the interface

- Discreet app name and notification text (no mention of mental health on the lock screen).
- Quick-hide control that returns to a neutral screen.
- Show the audit log to the student.
- Never show the student another person's data.

## 9. Content rules for the three-line card

1. Core stressor: one short phrase (for example "exam pressure and money worries").
2. Observed pattern: neutral and factual (for example "late-night use and shorter messages over 5 days").
3. Recommended lane: one of the routing-table lanes.

No quotes, no diagnosis, no judgment.

## 10. Responsive behavior

Mobile first. Students use phones late at night, so the chat and check-in must work on a narrow screen. The counselor app is desktop first but remains readable on tablets.

## 11. Demo polish checklist

- [ ] Seeded data tells Maya's story cleanly.
- [ ] No placeholder text or console errors.
- [ ] Transitions are calm and short.
- [ ] The privacy badge and Trust Receipt are visible in the recording.
