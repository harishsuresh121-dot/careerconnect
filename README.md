<p align="center">
  <img src="src/main/webapp/images/logo.png" alt="CareerConnect logo" width="120" />
</p>

# CareerConnect

<p align="center">
  Live app: <a href="https://careerconnect-networking.vercel.app/">careerconnect-networking.vercel.app</a> · Source: <a href="https://github.com/harishsuresh121-dot/careerconnect">github.com/harishsuresh121-dot/careerconnect</a>
</p>

> CareerConnect is a full-stack professional networking platform deployed on **Vercel Serverless** and backed by **PostgreSQL 17 on Supabase**. It brings together a real-time feed with media attachments, `@mention` member tagging, INR job listings with Easy Apply tracking, connection management, and direct messaging in a lightweight Node.js + Express architecture.

---

## What it does

- **Feed & Media Attachments**: Publish posts, upload photos or PDF attachments (stored in PostgreSQL `public.cc_media`), like posts, and comment.
- **Post Sharing & Reposting**: Repost with commentary, preview quotes, send posts via direct message, or copy/share external links.
- **Commenter IDs & `@Mentions`**: Every comment displays the member's `ID #` badge and clickable profile link, with live `@mention` autocomplete.
- **Verified Auth & OTP Flows**: Email/password and Google OAuth sign-in with 6-digit Brevo transactional email OTP verification, password reset links, and stateless HMAC-SHA256 `HttpOnly` session cookies.
- **Location Access**: Browser GPS geolocation and reverse geocoding synced with your profile on authenticated pages.
- **Job Board (₹ INR)**: Regional job search and Easy Apply tracking with Indian Rupee salary ranges.
- **Network & Direct Messaging**: Connection requests, recommendations, member search, and live 1-on-1 chat with image attachments.

---

## Demo video

Watch or download the end-to-end walkthrough video in [`docs/demo/careerconnect-demo.mp4`](docs/demo/careerconnect-demo.mp4):

- **0:00 – 0:03** · Public landing page (`index.html`)
- **0:03 – 0:06** · Sign in, Google OAuth & 6-digit Brevo OTP verification
- **0:06 – 0:09** · Feed, PostgreSQL `public.cc_media` attachments & `@mention` comments
- **0:09 – 0:12** · Network recommendations, invitations & 1-on-1 messaging
- **0:12 – 0:15** · Regional INR Job Board & Easy Apply tracking
- **0:15 – 0:18** · Vercel Serverless + Supabase PostgreSQL 17 architecture & CI

---

## Screenshots

### 1. Public Landing Page
![CareerConnect landing page](docs/screenshots/01-landing.png)

### 2. Sign In, Google OAuth & 6-Digit OTP Flow
![Auth and OTP flow](docs/screenshots/02-auth-otp.png)

### 3. Feed, Media Attachments & `@Mentions`
![Feed and mentions workflow](docs/screenshots/03-feed-mentions.png)

### 4. Network Connections & Direct Messaging
![Network and messaging workflow](docs/screenshots/04-network-messaging.png)

### 5. Regional Job Board (₹ INR) & Profile
![Jobs and profile workflow](docs/screenshots/05-jobs-inr.png)

### 6. Serverless Architecture & CI Pipeline
![Architecture and CI overview](docs/screenshots/06-architecture-workflow.png)

---

## Quick start

Prerequisites: Node.js `>=18.0.0` (Node 22 recommended) and npm.

```bash
git clone <your-repo-url>
cd Professional_Networking_application
npm install
cp .env.example .env
npm run build
npm test
npm start
```

Open `http://localhost:8080/login.html` locally, or visit the live deployment at `https://careerconnect-networking.vercel.app/`.

---

## Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `build` | `node scripts/build-public.js` | Copies `src/main/webapp/` into `public/` for Vercel Edge CDN |
| `start` | `node server.js` | Starts the local Express server on port `8080` |
| `dev` | `node server.js` | Runs the local development server |
| `test` | `node tests/verify.js && node tests/auth-flows.js` | Runs build, syntax, API, and auth-flow verification suites |

---

## Environment variables

Copy `.env.example` to `.env` for local development or configure them in your Vercel Project Settings:

| Variable | Description |
| --- | --- |
| `SUPABASE_GATEWAY_URL` | Supabase Edge Function gateway URL (`careerconnect-db`) |
| `SUPABASE_ANON_KEY` | Supabase project anonymous JWT |
| `CAREERCONNECT_BRIDGE_KEY` | Shared bridge key authenticating requests to the DB gateway |
| `SESSION_SECRET` | Secret key (32+ chars) used to sign `HttpOnly` session cookies |
| `BREVO_API_KEY` | Brevo v3 transactional email API key for 6-digit login OTPs |
| `BREVO_SENDER_EMAIL` | Verified sender email address for Brevo OTP messages |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth web client secret |

---

## Deployment

Configured for **Vercel Serverless** via `vercel.json`:

- **Build command**: `npm run build`
- **Output directory**: `public`
- **Serverless function**: `api/index.js` (`maxDuration: 30`, `memory: 1024`)
- **Rewrites**: Routes `/api/*`, `/DeletePostServlet`, `/images/db_*`, `/files/db_*`, and `/chat_images/db_*` to `/api/index.js`.

---

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full Mermaid system diagram and API endpoint map, and [docs/WORKFLOW.md](docs/WORKFLOW.md) for the step-by-step authentication and user workflow.

```text
Browser (public/ HTML, CSS, JS)
   │
   ├── Static assets ──▶ Vercel Edge CDN (public/)
   │
   └── /api/* & media ─▶ Vercel Serverless (api/index.js → backend/app.js)
                             ├── Stateless HMAC-SHA256 sessions (backend/session.js)
                             ├── Brevo OTP & reset emails (backend/brevoMail.js)
                             └── Supabase Edge Gateway (backend/supabaseDb.js)
                                     └── PostgreSQL 17 (public.cc_*)
```

---

## Project structure

```text
Professional_Networking_application/
├── .github/workflows/ci.yml   # GitHub Actions CI (build + test)
├── api/
│   └── index.js               # Vercel Serverless entry (Express catch-all)
├── backend/
│   ├── services/              # User/Profile & Post row hydration helpers
│   ├── app.js                 # Express API router (/api/*, media routes)
│   ├── brevoMail.js           # Brevo transactional email client
│   ├── helpers.js             # Multipart parser & formatters
│   ├── session.js             # Stateless HMAC-SHA256 HttpOnly cookie sessions
│   └── supabaseDb.js          # Supabase Edge Function PostgreSQL client + scrypt
├── docs/
│   ├── ARCHITECTURE.md        # System architecture & API endpoint groups
│   ├── WORKFLOW.md            # Step-by-step auth & user workflow
│   ├── demo/                  # Walkthrough demo video (MP4)
│   └── screenshots/           # Step-by-step working screenshots
├── scripts/
│   └── build-public.js        # Copies src/main/webapp -> public/
├── src/main/webapp/           # Frontend HTML, CSS, JS, and static images
├── tests/
│   ├── auth-flows.js          # Google OAuth, OTP & password reset flow tests
│   └── verify.js              # Build, syntax, UI & Express API test suite
├── .env.example               # Environment variable template
├── .gitignore
├── .vercelignore
├── LICENSE                    # MIT License
├── package.json
├── server.js                  # Local Node.js runner (http://localhost:8080)
└── vercel.json                # Vercel buildCommand, outputDirectory, and rewrites
```

---

## Testing and status

| Check | Command | Scope |
| --- | --- | --- |
| Build | `npm run build` | Prepares static frontend assets in `public/` |
| Core & API suite | `node tests/verify.js` | Syntax check (17 JS files), health, OTP, feed, `@mention`, share, INR jobs, messaging |
| Auth flow suite | `node tests/auth-flows.js` | Google OAuth → OTP, unverified email rejection, password reset expiry/reuse, location gating |

---

## Licence

Released under the [MIT License](LICENSE).
