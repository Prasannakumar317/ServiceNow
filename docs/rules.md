# PulseBridge: Rules for the AI Coding Agent

Read this file, `prd.md`, `architecture.md` and `memory.md` before starting any task. These rules override convenience. If a task conflicts with a rule, stop and ask.

---

## 1. Product rules (never break)

1. **Consent first.** Nothing about a student leaves their side without their explicit approval.
2. **No transcripts to staff.** Counselor endpoints must never return raw message text, in any field, log or error.
3. **No silent escalation.** Even at Tier 3 the system shows crisis resources and a human handoff and uses only actions the student pre-approved.
4. **No diagnosis.** The AI never labels a condition, never gives clinical risk scores, and never claims to be a clinician.
5. **The student confirms before any risk status is raised.** Detection suggests; the student decides.
6. **Humans make every clinical decision.** The product is a bridge to people.
7. **Revoke is immediate.** After revoke or expiry, counselor access fails on the very next request.
8. **Admit limits.** Copy and docs must not claim the system catches every student or that targets are proven results.

## 2. Privacy and security rules

- Encrypt message content at rest. Never log message content or tokens.
- Enforce role checks on the server for every route. Never rely on hidden UI.
- `audit_log` is append-only. Do not add update or delete paths.
- Every counselor read of a case writes an audit row in the same transaction.
- Use pseudonymous IDs and synthetic data in all seeds, tests and demos.
- Secrets live in environment variables. Never commit keys. Provide `.env.example`.
- Return the minimum fields needed. Use explicit allow-lists, not `select *`.

## 3. AI rules

- All LLM calls go through `modules/ai/gateway`. No direct LLM calls elsewhere.
- Every AI output is validated against a schema. On failure use the safe fallback, never raw output.
- Care Card lines contain no quotes from the chat and use only lanes from the routing table.
- The companion reminds the student it is an AI, does not promise confidentiality beyond the stated rules, and uses scripted safe responses on self-harm topics.
- Never send another student's data to the model. Cap input length.
- Prompts live in `modules/ai/prompts` as versioned files, not inline strings.

## 4. Detection rules

- Detection is plain, explainable TypeScript rules. Do not replace it with an opaque model.
- Use the weights and thresholds in `architecture.md`. Put them in one config file with comments.
- Every tier decision stores reasons that the student can read.
- Tier 3 comes only from the safety pre-check, never from the score.
- Changing a threshold requires re-running the detection test suite.

## 5. Code rules

- TypeScript with `strict` on. No `any` without a comment explaining why.
- One responsibility per module. Keep route handlers thin; logic lives in modules.
- Validate all request bodies with a schema (for example zod). Return clear error codes.
- Prefer small pure functions for scoring and routing so they are easy to test.
- Name things after the domain: `CareCard`, `ConsentContract`, `TrustReceipt`, `AccessGrant`.
- No dead code, no commented-out blocks, no TODOs without a task ID from `tasks.md`.
- Keep dependencies minimal. Ask before adding a new one.

## 6. UX and copy rules

- Plain, warm, non-clinical language. No jargon, no alarming words in the interface.
- Always explain why before asking the student to do something.
- Every consent action has a visible way to say no, and the no path is as easy as the yes path.
- Never use dark patterns: no guilt, no repeated pop-ups, no countdowns.
- Follow `design.md` for tokens, components and accessibility.

## 7. Workflow rules

1. Work on one task from `tasks.md` at a time.
2. Before coding, restate the task and its acceptance check in two lines.
3. Write or update tests with the code (see `test.md`).
4. Run lint, type check and the relevant tests before saying a task is done.
5. Commit after each task with the message `T-<id>: short description`.
6. After finishing, update `tasks.md` (check the box) and add anything important to `memory.md`.
7. If something is unclear or a rule conflicts with the task, ask. Do not guess on privacy or safety.
8. Do not refactor unrelated code while doing a task.

## 8. Definition of done

A task is done only when:

- [ ] The acceptance check in `tasks.md` passes.
- [ ] Types, lint and tests pass.
- [ ] No rule in this file is broken (especially sections 1 to 3).
- [ ] Error, empty and loading states exist for any new screen.
- [ ] Keyboard and screen-reader basics work for any new UI.
- [ ] `tasks.md` and `memory.md` are updated.

## 9. What to do when unsure

Prefer the safer, more private, more reversible option, and note the decision in `memory.md`.
