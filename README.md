# PulseBridge

Privacy-first student support and consented campus case-routing prototype built for a ServiceNow hackathon demo.

## Architecture & Privacy Boundaries

- **Student Workspace (`client/`)**: React, TypeScript, Vite, Tailwind CSS, Recharts.
  - Raw reflection text lives **only in browser tab memory** (`React` state). It is never written to `localStorage`, `sessionStorage`, or IndexedDB, and never transmitted in any API request.
  - Local deterministic `signalExtractor` (`client/src/lib/signalExtractor.ts`) computes structured replies and signals on-device and displays the active local mode (`Local deterministic mode (on-device)`).
- **Backend & Local ServiceNow-style Case Queue (`server/`)**: Python, FastAPI, Pydantic, SQLAlchemy, SQLite.
  - Separate seeded demo sessions (`DemoSession`) resolved strictly on the server from the tab's `Authorization: Bearer <token>` header (`sessionStorage` per browser tab, allowing two independent sessions on one laptop).
  - Single server-side consent guard (`server/app/consent_guard.py`) enforces lane ownership, passport active status, expiry, and revocation on every staff read, chart request, and status/slot write.
  - Strict allowlist projections omit unpermitted fields and trend panels completely.
  - Fail-closed append-only `AuditLog` records viewer, lane, timestamp, and disclosed field names (never field contents). If audit persistence fails, case details are not returned.

---

## Setup Commands

### 1. Backend (`server/`)

```bash
cd server
pip install -r requirements.txt
```

### 2. Seed Database (Standalone / Reset)

```bash
cd server
python -m app.seed
```

*(Note: The FastAPI server also auto-seeds on startup if tables are empty, and you can reset anytime via `POST /api/demo/reset` or the **Reset Demo Run** button in the Demo Controls drawer.)*

### 3. Frontend (`client/`)

```bash
cd client
npm install
```

---

## Run Commands (Two-Terminal Local Demo)

Terminal 1 — Start FastAPI backend on port `8000`:

```bash
cd server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Terminal 2 — Start Vite frontend on port `5173`:

```bash
cd client
npm run dev
```

Open two browser windows/tabs on one laptop:
- **Student Session (Maya):** `http://localhost:5173`
- **Staff Session (Academic Advising):** `http://localhost:5173/?persona=advising` *(or open Demo Controls in the bottom-right corner and switch persona to `Jordan Alvarez — Staff (Academic Advising)`)*

You can also open Counseling (`/?persona=counseling`), Financial Aid (`/?persona=finaid`), Peer Pod (`/?persona=peer`), or a second student (`/?persona=liam`).

---

## Test & Verification Commands

### Backend Pytest Suite

Run from the repository root:

```bash
python -m pytest server/tests -v
```

### Frontend TypeScript & Vite Production Build

```bash
cd client
npm run build
```

---

## 90-Second Hackathon Demo Script

1. **0:00–0:15 — Private Reflection (Session 1: Maya on Day 5)**
   - Open `http://localhost:5173`. Note `"Good morning, Maya"`, `"Chat with PulseBridge"`, `"Only on this device"`, and `"Local deterministic mode (on-device)"`.
   - Type `I keep switching between assignments.` and click **Send**.
   - PulseBridge replies immediately on-device: `That sounds tiring. Which one is due first?` (zero network requests carrying raw text).

2. **0:15–0:30 — Explainable Check-In (Day 5, Sustained Score = 6)**
   - Point out the inline soft-pink check-in card: **Would a check-in help?**
   - Click **Why am I seeing this?** to expand the four Day 5 signal values (`sleep=2, sentiment=-0.5, withdrawal=2, deadline=2`), the prototype check-in rule (`sustained score = 6 >= 5`), and the 7-day chart showing Days 6–7 as upcoming.

3. **0:30–0:55 — Editable Care Card & Per-Lane Consent**
   - Click **Review a Care Card**.
   - Edit **Requested support** to: `Could an adviser help me plan my next two deadlines?`
   - Click **Next: Choose access** (note default is sharing nothing).
   - Enable **Academic Advising** with **Key stressors** and **Requested support** only (no context, no trend).
   - Enable **Counseling** with **Context** and **Seven-day trend chart** only.
   - Click **Next: Preview & share** to show exact per-department projections, then click **Approve & Share**.

4. **0:55–1:15 — Staff Queue & First-Contact Slot (Session 2: Academic Advising)**
   - Switch to `http://localhost:5173/?persona=advising`.
   - Open Maya's case (`PB-2026-0001`). Show that Advising sees **only** `Key stressors` and `Requested support` (no `Context`, no trend panel).
   - Click **Confirm slot** right below the request to book the first-contact slot (`New` → `Contact scheduled`).

5. **1:15–1:30 — Live Trust Receipt, Revoke Access & Urgent Help**
   - Return to Session 1 (**Trust Receipt**). Show the confirmed appointment, department permissions, and timestamped audit log (`Jordan Alvarez`, `Academic Advising`, `Key stressors, Requested support`).
   - Click **Revoke Access**. Switch back to Session 2: the open staff panel clears immediately and shows `"Access ended or no longer available."`
   - Click **Talk to a human now** in the student header to show the uncluttered Tier 3 urgent-help screen (configured & unconfigured resources clearly labeled, no scores/charts, optional simulated Ulysses Contract).
