# CareerConnect Architecture

CareerConnect is a full-stack professional networking application deployed on **Vercel Serverless** and backed by **PostgreSQL 17 on Supabase**.

## High-Level System Architecture

```mermaid
flowchart LR
    Browser["Browser (public/ HTML, CSS, JS)"] -->|"Static HTML/CSS/JS/Images"| CDN["Vercel Edge CDN (public/)"]
    Browser -->|"/api/* & Media Routes"| Fn["Vercel Serverless (api/index.js)"]
    Fn --> Router["Express Router (backend/app.js)"]
    Router --> Session["Stateless HMAC-SHA256 Sessions (backend/session.js)"]
    Router --> Services["Hydration Helpers (backend/services/)"]
    Router --> Mail["Brevo v3 Transactional Email (backend/brevoMail.js)"]
    Router --> Gateway["Supabase Edge Gateway Client (backend/supabaseDb.js)"]
    Gateway -->|"HTTPS + Bridge Key"| PG["Supabase PostgreSQL 17 (public.cc_*)"]
```

## Runtime Layers

### 1. Frontend & Static Edge Delivery
- Source assets live in `src/main/webapp/` (`index.html`, `login.html`, `register.html`, `dashboard.html`, `feed.html`, `jobs.html`, `network.html`, `messages.html`, `profile.html`, `user_profile.html`, `search.html`, plus `css/`, `js/`, and `images/`).
- `npm run build` (`scripts/build-public.js`) copies `src/main/webapp/` into `public/` for Vercel's `outputDirectory`.

### 2. Serverless API Entry & Routing
- `api/index.js` exports the Express app (`backend/app.js`) for Vercel Serverless (`maxDuration: 30`, `memory: 1024` in `vercel.json`).
- `server.js` runs the same Express app locally on `http://localhost:8080`.
- `vercel.json` rewrites `/api/*`, `/DeletePostServlet`, `/images/db_*`, `/files/db_*`, and `/chat_images/db_*` to `/api/index.js`.

### 3. Authentication & Stateless Sessions
- `backend/session.js` issues and verifies HMAC-SHA256 signed `HttpOnly` cookies so serverless invocations remain stateless.
- Supports email/password login, registration, and Google OAuth (`/api/auth/google` → `/api/auth/google/callback`), each gated by 6-digit Brevo email OTP verification (`/api/auth/verify-otp`, `/api/auth/register/verify-otp`).
- Password reset uses expiring signed links (`/api/auth/forgot-password`, `/api/auth/reset-password`).

### 4. Data & Media Persistence
- `backend/supabaseDb.js` communicates with the Supabase Edge Function gateway (`SUPABASE_GATEWAY_URL`) using `SUPABASE_ANON_KEY` and `CAREERCONNECT_BRIDGE_KEY`, plus `scrypt` password hashing.
- Uploaded post attachments, profile avatars/banners, and chat images are stored in PostgreSQL `public.cc_media` and served via `/api/media`, `/images/:mediaId`, `/files/:mediaId`, and `/chat_images/:mediaId`.

## API Endpoint Groups

| Domain | Endpoints |
| --- | --- |
| Health & Media | `/api/health`, `/api/media`, `/images/:mediaId`, `/files/:mediaId`, `/chat_images/:mediaId` |
| Auth & OTP | `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/resend-otp`, `/api/auth/register`, `/api/auth/register/send-otp`, `/api/auth/register/verify-otp`, `/api/auth/register/resend-otp`, `/api/auth/google`, `/api/auth/google/callback`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/logout`, `/api/auth/current-user` |
| Feed & Posts | `/api/feed`, `/api/feed/create`, `/api/posts/like`, `/api/posts/comment`, `/api/posts/share`, `/api/posts/delete`, `/DeletePostServlet` |
| Profile & Skills | `/api/profile`, `/api/profile/update`, `/api/profile/location`, `/api/profile/avatar`, `/api/profile/banner`, `/api/skills/add`, `/api/skills/delete` |
| Network & Notifications | `/api/network/recommendations`, `/api/network/invitations`, `/api/network/connections`, `/api/network/status`, `/api/network/connect`, `/api/network/accept`, `/api/network/reject`, `/api/notifications` |
| Messaging | `/api/messages/thread`, `/api/messages/send` |
| Jobs | `/api/jobs`, `/api/jobs/applications`, `/api/jobs/create`, `/api/jobs/apply`, `/api/jobs/application-status`, `/api/jobs/withdraw` |
| Search & Directory | `/api/search`, `/api/users/directory` |
