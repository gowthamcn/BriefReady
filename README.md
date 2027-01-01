# BriefReady

> **Turn vague project requests into clear, actionable briefs.**

BriefReady is an AI-powered requirement clarification platform built for the **BuildX MeetAndHack Hackathon — Round 2**. It converts informal, incomplete, and ambiguous client messages into structured, evidence-linked project briefs, prioritised clarification workflows, versioned scope revisions, and dual downloadable PDF reports (Internal Analysis Report and Client Clarification Report).

**Companion Submission Report:** [`BriefReady_Round2_Submission_Report.pdf`](./BriefReady_Round2_Submission_Report.pdf)

---

## 1. Problem Statement

Freelancers, boutique agencies, student tech teams, and software consultants routinely receive vague project requests over email, WhatsApp, or discovery calls—for example: *"We need a modern website that works nicely on phones, maybe notifications, keeping costs reasonable, ready soon."*

Starting delivery directly from unstructured text causes:
- **Missed requirements** (auth, payment failure handling, hosting, analytics, admin roles, legal/privacy rules).
- **Hidden ambiguities** (*"modern"*, *"soon"*, *"reasonable budget"*, *"maybe notifications"*).
- **Scope creep and disputes** when no evidence trail separates what the client actually said from what the team assumed.
- **Unprofessional handoffs** when internal risk notes are pasted directly into client-facing documents.

## 2. Solution Overview

BriefReady introduces a strict, evidence-first clarification workspace between raw client intake and project kickoff:

1. **Paste the raw request** (25–10,000 characters, enforced on both frontend and backend).
2. **Gemini structured analysis** parses the request into an 8-field `AnalysisResult` JSON contract.
3. **Anti-hallucination verification** checks every confirmed requirement quote and ambiguity phrase verbatim against the original client text—dropping unverified confirmed items and flagging ungrounded unclear quotes rather than fabricating evidence.
4. **Clarification & revision workflow** tracks client answers, marks each item (`Confirmed by client`, `Excluded`, `Still pending`), saves immutable versioned snapshots (preserving Version 1 forever), and supports finalisation without inventing budgets or approval dates.
5. **Dual vector PDF exports** produce separate **Internal Requirement Analysis Reports** (team audit, ambiguities, raw quotes, risks) and **Client Requirement Clarification Reports** (clean client scope, open questions, deliverables, sign-off page).

## 3. Core Features

- **Login-First Workspace & Real Email OTP Auth:** Registration with Gmail SMTP 6-digit OTP verification, bcrypt password hashing, HttpOnly SameSite JWT cookies, session revocation (`logout` and `logout all`), password recovery OTP flow, and full account deletion with foreign-key cascade.
- **Evidence-Linked AI Analysis:** Real Gemini Interactions API inference returning:
  1. `project_overview`
  2. `confirmed_requirements` (100% verbatim evidence quotes verified server-side)
  3. `unclear_requirements` (grounded quotes or explicit `Not verbatim in client request` label)
  4. `missing_requirements` (no invented quotes)
  5. `ambiguities` (exact original phrase + impact area + suggested clarification)
  6. `clarification_questions` (prioritised `High` / `Medium` / `Low`)
  7. `project_brief` (editable multi-section brief draft)
  8. `deliverables_checklist` (distinguishes `Confirmed` vs `To be confirmed`)
- **Client Clarification Workflow & Immutable Version History:** Record responses and notes per question, save new brief versions (`v2`, `v3`, …), keep `v1` (Original AI Analysis) untouched, and finalise scope while keeping blank budgets/timelines unfabricated and approval defaulting to `Pending approval`.
- **My Briefs & Trash Recovery:** Soft-delete to Trash, restore briefs with their complete version history intact, or permanently delete / empty Trash.
- **Dual Vector PDF Export:** Client-side `jsPDF` + `jspdf-autotable` reports with cover page, structured tables, automatic page breaks, `Page X of Y` footers, and dedicated Internal vs Client layouts.
- **Profile, Avatar & Notification Settings:** Edit profile (`PATCH /api/profile`), upload PNG/JPEG/WEBP avatars verified via magic-byte inspection (`POST /api/profile/avatar`, rejecting SVGs/HTML), and persist notification preferences in SQLite (`GET`/`PUT /api/profile/notifications`).
- **Authenticated Support Assistant:** In-app BriefReady guidance endpoint (`POST /api/chat`) backed by live Gemini inference with bounded context history and rate limiting.
- **Honest Progress & Input Guards:** Live elapsed-second timer during Gemini analysis (30–65s typical, never jumping falsely to 100%) and live `charCount / 10,000` counter matching backend validation.

## 4. Target Users

- Freelance designers, developers, and independent consultants.
- Small digital agencies and student hackathon/council engineering teams.
- Product managers and founders scoping MVPs before sending quotes or contracts.

## 5. Why BriefReady Differs from a Generic Chatbot

| Dimension | Generic Chatbot | BriefReady |
| :--- | :--- | :--- |
| Output structure | Free-form prose that changes every prompt | Fixed 8-field `AnalysisResult` schema validated server-side |
| Evidence integrity | May paraphrase or invent client quotes | Verifies every confirmed quote and ambiguity phrase verbatim against source text |
| Missing scope | Often assumes defaults (budget, stack, timeline) | Explicitly separates `Missing` items with zero fabricated quotes |
| Client workflow | One-off chat scrollback | Tracked per-question responses, `Confirmed`/`Excluded`/`Pending` states, immutable `v1` history |
| Approval honesty | May generate placeholder sign-offs | Blank budget stays blank; approval status defaults to `Pending approval` |
| Client handoff | Copy-paste raw chat | Dual vector PDFs: Internal Audit Report vs Client Clarification Report |
| Persistence & isolation | Ephemeral conversation threads | SQLite WAL storage with strict per-user ownership isolation (`404` on cross-user access) |

## 6. End-to-End User Workflow

```text
+-------------------+     +-----------------------+     +------------------------+
| Sign Up / Sign In | --> | Paste Client Request  | --> | Live Gemini Analysis   |
| (Email OTP + JWT) |     | (25 - 10,000 chars)   |     | + Verbatim Guardrails  |
+-------------------+     +-----------------------+     +------------------------+
                                                                    |
                                                                    v
+-------------------+     +-----------------------+     +------------------------+
| Dual Vector PDFs  | <-- | Revise & Finalise     | <-- | Review 8 Sections &    |
| Internal | Client |     | v1 Immutable, v2, v3  |     | Record Client Answers  |
+-------------------+     +-----------------------+     +------------------------+
         |
         v
+-----------------------------------+
| My Briefs | Trash | Restore | Del |
+-----------------------------------+
```

## 7. System Architecture

```text
                    +------------------------------------------+
                    |        React 19 + Vite SPA (TS)          |
                    |  Bright Editorial UI · jsPDF Vector PDF  |
                    +--------------------+---------------------+
                                         |
                          Same-origin /api (HttpOnly Cookie)
                                         v
                    +------------------------------------------+
                    |    Express Server (server.ts, :3000)     |
                    |   Helmet · CORS · Origin CSRF · Limits   |
                    +----+--------+---------+---------+--------+
                         |        |         |         |
          +--------------+   +----+---+ +---+----+ +--+-------------+
          |                  |        | |        | |                |
          v                  v        v v        v v                v
  /api/auth & /api/otp  /api/profile  /api/briefs  /api/analyze  /api/chat
   bcrypt, JWT, SMTP     magic-byte   /api/trash   Gemini +      Gemini
   OTP verification      avatars      v1..vN       Verbatim      Support
          |                  |        |            Verifier      Chat
          +------------------+--------+                 |
                             |                          |
                             v                          v
                  +---------------------+    +----------------------+
                  | SQLite (WAL + FK)   |    | Google Gemini API    |
                  | 8 relational tables |    | (@google/genai)      |
                  +---------------------+    +----------------------+
```

## 8. Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Framer Motion, Lucide React
- **PDF Engine:** `jsPDF` 4 + `jspdf-autotable` 5 (client-side vector generation)
- **Backend:** Node.js 22, Express 4, `tsx`, Helmet, CORS, `express-rate-limit`, `cookie-parser`
- **Database:** SQLite via `better-sqlite3` (WAL journal mode, `PRAGMA foreign_keys = ON`)
- **AI Inference:** `@google/genai` Interactions API (configured via `GEMINI_MODEL`, default `gemini-helium`)
- **Auth & Email:** `bcrypt`, `jsonwebtoken`, `nodemailer` (Gmail SMTP OTP delivery)

## 9. Database Schema

SQLite database (`database.sqlite`) contains 8 tables with strict `FOREIGN KEY ... ON DELETE CASCADE` constraints:

1. `users` — Core credentials (`id`, `full_name`, `username`, `email`, `phone`, `password_hash`, `email_verified`, timestamps).
2. `user_profiles` — Profile metadata & validated avatar data URI (`user_id`, `avatar_url`, `role_title`, `bio`, `workspace_preferences_json`).
3. `sessions` — Active server-tracked sessions for revocation and `logout all`.
4. `email_verifications` — Hashed 6-digit signup OTP records with expiry, cooldown, and attempt caps.
5. `password_reset_tokens` — Hashed recovery OTP records & reset tokens with expiry and attempt caps.
6. `notification_preferences` — Persisted alert toggles (`email_analysis_ready`, `email_security_alerts`, `email_product_updates`, `in_app_notifications`).
7. `briefs` — Owned project briefs (`owner_id`, `title`, `status`, `source_request`, `original_analysis_json`, `edited_brief_json`, `checklist_json`, `clarification_responses_json`, `finalised_brief_json`, `current_version`, `is_deleted`, `deleted_at`).
8. `brief_versions` — Immutable version snapshots (`v1` Original AI Analysis through `vN` revisions/finalisations).

## 10. Security & Data Integrity

- **Zero hardcoded secrets:** Private keys (`GEMINI_API_KEY`, `SMTP_PASS`, `JWT_SECRET`) live strictly in server-side environment variables and are never prefixed with `VITE_`.
- **Production JWT enforcement:** `backend/config.js` throws at startup if `NODE_ENV=production` and `JWT_SECRET` is missing or shorter than 32 characters. In local dev, a 32-byte secret is persisted inside gitignored `backend/data/.dev_jwt_secret` (`0o600`).
- **CSRF & Cookie protection:** HttpOnly SameSite cookies paired with `requireSameOriginForCookies` on state-changing routes.
- **Strict ownership isolation:** Every brief/version/trash query filters by `owner_id = req.user.id`; cross-user access returns `HTTP 404`.
- **Safe file uploads:** Custom zero-dependency multipart parser on `POST /api/profile/avatar` checks PNG/JPEG/WEBP magic bytes and enforces a 1.5 MB ceiling—SVGs and arbitrary HTML payloads are rejected with `HTTP 400`.
- **Anti-hallucination verifier:** `backend/ai/services/requirementAnalyzer.js` verifies quoted strings directly against `source_request`; ungrounded `confirmed_requirements` are rejected, and ungrounded `unclear_requirements` quotes are replaced with `Not verbatim in client request`.
- **Non-enumerating password recovery:** `POST /api/auth/forgot-password` returns `HTTP 200` regardless of whether an email exists.

## 11. Dual PDF Reporting System

BriefReady generates two distinct, print-ready A4 vector PDFs directly in the browser:

- **Internal Requirement Analysis Report (`internal`):** Designed for the delivery team. Includes cover page with metric strip, executive summary, project overview, full verbatim client request, confirmed requirements with exact quotes, unclear requirements, missing requirements, ambiguity table, prioritised clarification questions with recorded client responses/notes/timestamps, editable or finalised brief, deliverables checklist, open decisions, and approval block.
- **Client Requirement Clarification Report (`client`):** Designed to share directly with the client. Omits internal risk wording while clearly presenting project overview, proposed scope, confirmed requirements (original + client-confirmed), items awaiting clarification, deliverables checklist, exclusions, timeline/budget (never fabricated), and a clean sign-off block defaulting to `Pending approval`.

## 12. Key API Endpoints

| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Backend readiness (`status`, `smtpConfigured`, `aiConfigured`) |
| `POST /api/otp/send` | Public | Send 6-digit signup verification OTP via Gmail SMTP |
| `POST /api/otp/verify` | Public | Verify signup OTP code |
| `POST /api/auth/register` | Public | Register verified user account |
| `POST /api/auth/login` | Public | Login by email or username (`{ identifier, password }`) |
| `POST /api/auth/logout` | Cookie | Revoke current session |
| `GET /api/auth/session` | Cookie | Validate active session and return profile |
| `POST /api/auth/forgot-password` | Public | Non-enumerating password reset OTP request |
| `DELETE /api/auth/account` | Cookie | Delete account & cascade all associated rows |
| `PATCH /api/profile` | Cookie | Update full name, username, and phone |
| `POST /api/profile/avatar` | Cookie | Upload validated PNG/JPEG/WEBP profile photo (<=1.5 MB) |
| `GET/PUT /api/profile/notifications` | Cookie | Load and persist notification preferences |
| `POST /api/analyze` | Cookie | Run live Gemini requirement analysis & create brief `v1` |
| `GET /api/briefs` | Cookie | List active briefs for the signed-in user |
| `GET/PATCH/DELETE /api/briefs/:id` | Cookie | Read, save draft, or soft-delete to Trash |
| `POST /api/briefs/:id/versions` | Cookie | Save immutable revision snapshot (`v2`, `v3`, ...) |
| `POST /api/briefs/:id/finalise` | Cookie | Save finalised snapshot without inventing missing fields |
| `GET /api/trash` | Cookie | List soft-deleted briefs |
| `POST /api/trash/:id/restore` | Cookie | Restore brief with complete version history |
| `DELETE /api/trash/:id` / `/api/trash` | Cookie | Permanently delete one brief or empty Trash |
| `POST /api/chat` | Cookie | Authenticated BriefReady support assistant (Gemini) |

## 13. Folder Structure

```text
.
├── backend/
│   ├── ai/
│   │   ├── prompts/requirementAnalysisPrompt.js
│   │   ├── providers/geminiProvider.js
│   │   └── services/requirementAnalyzer.js
│   ├── middleware/authMiddleware.js
│   ├── routes/          # auth, otp, analyze, brief, trash, profile, chat
│   ├── services/        # auth, brief, email, otp, profile
│   ├── utils/appError.js
│   ├── config.js
│   ├── database.js
│   └── index.js
├── src/
│   ├── components/      # AuthPage, RequestInput, AnalysisProgress, AnalysisResults,
│   │                    # ClarificationQuestions, FinaliseBriefModal, VersionHistoryPanel,
│   │                    # PdfExportMenu, MyBriefsPage, SettingsPage, TrashPanel, ...
│   ├── services/        # apiConfig, authService, otpService, analysisService,
│   │                    # briefService, profileService, chatService
│   ├── types/           # auth.ts, brief.ts
│   └── utils/pdfReportGenerator.ts
├── server.ts            # Full-stack Express + Vite entry point (port 3000)
├── BriefReady_Round2_Submission_Report.pdf
├── .env.example
├── package.json
└── README.md
```

## 14. Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill in GEMINI_API_KEY, JWT_SECRET (32+ chars for prod), SMTP_USER, SMTP_PASS

# 3. Start full-stack development server (http://localhost:3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
npm start
```

## 15. Environment Variables

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Server only | Google Gemini API key for analysis and support chat |
| `GEMINI_MODEL` | Server only | Model identifier (default `gemini-helium`) |
| `JWT_SECRET` | Server only | **Required in production** (`>= 32` characters) |
| `SMTP_HOST` / `SMTP_PORT` | Server only | SMTP relay host and port (default `smtp.gmail.com:465`) |
| `SMTP_SENDER_EMAIL` | Server only | Visible sender address for OTP emails |
| `SMTP_USER` / `SMTP_PASS` | Server only | SMTP authentication username and App Password |
| `OTP_EXPIRY_MINUTES` | Server only | OTP lifetime (default `10`) |
| `OTP_RESEND_COOLDOWN_SECONDS` | Server only | Minimum resend delay (default `60`) |
| `OTP_MAX_ATTEMPTS` | Server only | Max OTP verification attempts (default `5`) |
| `ALLOWED_ORIGINS` | Server only | Comma-separated allowed CORS/Origin values |
| `VITE_API_BASE_URL` | Client | Optional; leave empty for same-origin `/api` proxy |

> **Never commit `.env` files, database files, App Passwords, or API keys.**

## 16. Live Verification Results (Post-Fix)

All results below were measured against the running local full-stack server (`http://localhost:3000`) with a clean SQLite database (`PRAGMA integrity_check = ok`):

### API, Security & Account Lifecycle

| Check | Result |
| :--- | :--- |
| `GET /api/health` | `HTTP 200` (`smtpConfigured: true`, `aiConfigured: true`) |
| Production `JWT_SECRET=""` guard | Throws startup error as designed |
| Unauthenticated protected routes (6 endpoints) | All `HTTP 401` |
| Login (email & username) / session / logout | `200` / `200` / `200` / `401` after logout |
| `password_reset_tokens` DB roundtrip & non-enumerating forgot-password | Passed (`HTTP 200`, zero corruption) |
| `PATCH /api/profile` (valid / invalid username) | `HTTP 200` / `HTTP 400` |
| `POST /api/profile/avatar` (real 1x1 PNG / fake SVG XSS) | `HTTP 200` / `HTTP 400` rejected |
| `GET` & `PUT /api/profile/notifications` persistence | `HTTP 200` / `HTTP 200` (persisted across reads) |
| `POST /api/chat` (empty / live Gemini question) | `HTTP 400` / `HTTP 200` (`2.9s`) |
| Validation (`empty` / `missing` / `10,001 chars` / `120 KB`) | `400` / `400` / `400` / `413` |
| Cross-user brief isolation (`GET` / `DELETE`) | `HTTP 404` / `HTTP 404` |
| Account cascade deletion (`DELETE /api/auth/account`) | `HTTP 200`; `0` leftover rows across all 8 tables |
| Final SQLite `PRAGMA integrity_check` | `ok` |

### Live Gemini End-to-End Requirement Analyses

| Sample Client Request | HTTP | Latency | Confirmed Verbatim | Unclear Grounded | Missing | Ambiguities Verbatim | Questions | Deliverables | Internal PDF | Client PDF |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| College Event Management Website | `200` | `52.8s` | `6/6` | `8/8` (`0` fallback) | `11` | `9/9` | `14` (`6H/5M/3L`) | `11` (`4` Conf / `7` TBC) | `28,932 B` / `10p` | `19,192 B` / `7p` |
| E-Commerce Website | `200` | `51.2s` | `10/10` | `9/9` (`0` fallback) | `13` | `9/9` | `15` (`7H/5M/3L`) | `16` (`8` Conf / `8` TBC) | `31,413 B` / `11p` | `19,943 B` / `7p` |
| Freelance Project Mgmt Platform | `200` | `36.2s` | `9/9` | `7/7` (`0` fallback) | `11` | `10/10` | `15` (`6H/5M/4L`) | `13` (`5` Conf / `8` TBC) | `30,737 B` / `11p` | `19,404 B` / `7p` |

**Totals across 3 live Gemini runs:** `25/25` confirmed quotes verbatim (`100%`), `24/24` unclear quotes grounded (`100%`), `28/28` ambiguity phrases verbatim (`100%`), and all 6 generated PDFs verified with valid `%PDF-`/`xref`/`%%EOF` headers and readable FlateDecode text streams.

**Lifecycle test on College Event brief:** Revision `v2` (`201`) → Finalise `v3` (`200`) → `v1` remained immutable with 0 client responses → blank budget remained unfabricated → approval remained `Pending approval` → Trash soft-delete (`200`) → Restore (`200`) preserving all 3 versions.

## 17. Judge 3–5 Minute Demo Script

1. **Problem framing (30s):** Show the Login/Landing page and explain that teams lose scope clarity when jumping from messy WhatsApp/email notes straight into code.
2. **Paste an informal request (30s):** Sign in, open **New Brief**, paste the *College Event Management Website* prompt (notice live `char / 10,000` counter).
3. **Live evidence-linked analysis (60s):** Click **Analyse Requirements** (point out honest elapsed-second timer—no fake 100%). When loaded, walk through **Confirmed** (verbatim quotes), **Unclear**, **Missing** (zero invented quotes), **Ambiguities**, and **Prioritised Questions**.
4. **Client clarification & version history (60s):** Record a real client answer on a High-priority question, save revision `v2`, and open **Version History** to prove `v1` (Original AI Analysis) is untouched. Click **Finalise Brief**, leave budget blank, and show approval defaults honestly to `Pending approval`.
5. **Dual PDF handoff (45s):** Export both **Internal Analysis Report** and **Client Clarification Report** and contrast internal audit details vs clean client sign-off layout.
6. **Trash & recovery (15s):** Move the brief to Trash in **My Briefs** and restore it from **Settings → Data & Privacy**, confirming all 3 versions remain intact.

### Seeding a Pre-Analysed Demo Brief for Judges

The repository keeps `database.sqlite` clean with zero leftover test accounts. Before a live judging session:
1. Sign up with your presenter account via real email OTP.
2. Run **one** real client request (e.g., College Event Management Website) so judges can browse a live persisted brief immediately even if you want to skip waiting 45 seconds during Q&A.
3. Never commit your local `database.sqlite` file to Git.

## 18. Deployment, Repository & Screenshots Status

- **Public Shared URL (`https://ais-pre-da76lymzdyumb3piqhq754-726772585741.asia-southeast1.run.app`):** Returned `HTTP 404` during automated verification because public publishing must be triggered via the **AI Studio Publish** action by the project owner.
- **Development Preview URL (`https://ais-dev-da76lymzdyumb3piqhq754-726772585741.asia-southeast1.run.app`):** Returned `HTTP 302` (authenticated AI Studio preview gate—not publicly accessible to judges without publishing).
- **GitHub Repository (`https://github.com/gowthamcn/BriefReady`):** Local Git repository initialized cleanly on `main` with secret scan completed; remote push requires interactive GitHub authentication (use the **AI Studio GitHub** sync button or push locally with your credentials).
- **Browser Screenshots:** Automated headless screenshots could not be captured inside this container because no Chromium/Playwright binary is installed. Add real desktop/mobile Chrome screenshots before final upload if required by the hackathon form.

## 19. Known Limitations

- Live Gemini analysis typically takes **36–55 seconds** because the prompt enforces comprehensive 8-field extraction with strict verbatim quotes.
- SQLite is single-node; high-concurrency multi-instance production hosting would benefit from PostgreSQL (e.g., Cloud SQL).
- No multi-user collaborative workspace / shared client magic-link portal yet—clients currently review exported Client PDFs externally.
- Profile avatars are stored as validated base64 data URIs in SQLite (suitable for small teams; object storage recommended at scale).

## 20. Future Roadmap

1. **Client Review Magic Links** — Read-only authenticated links so clients can answer clarification questions directly online.
2. **PostgreSQL + Object Storage Migration** — Horizontal scaling and CDN-backed avatar/PDF archival.
3. **Structured Diff View** — Side-by-side line diff between `v1` and any revised/finalised version.
4. **Domain Templates** — Tailored missing-requirement checklists for SaaS, Mobile Apps, E-Commerce, and Internal Tools.
5. **Streaming Progress Stages** — Server-Sent Events (SSE) reporting exact Gemini pipeline phases in real time.
