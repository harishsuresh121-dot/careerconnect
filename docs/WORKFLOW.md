# CareerConnect End-to-End Working Workflow

This document outlines the step-by-step user and system workflow from landing on CareerConnect through authentication, feed engagement, networking, messaging, and job applications.

## 1. Authentication & OTP Verification Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant API as Express API (/api/auth/*)
    participant Mail as Brevo Email API
    participant DB as Supabase PostgreSQL 17

    U->>API: POST /api/auth/login (or /api/auth/google/callback)
    API->>DB: Verify credentials / Google email status
    API->>Mail: Send 6-digit OTP to user email
    API-->>U: Prompt for 6-digit OTP
    U->>API: POST /api/auth/verify-otp
    API-->>U: Set HMAC-SHA256 HttpOnly session cookie
    U->>API: GET /api/auth/current-user
    API-->>U: Authenticated user profile + redirect to /feed.html
```

## 2. Step-by-Step User Workflow

1. **Landing (`index.html`)**: Visitors view the CareerConnect overview and choose **Sign In** or **Join Now**.
2. **Sign In / Register (`login.html`, `register.html`)**:
   - Users sign in with email/password or **Continue with Google**, or register a new account.
   - A 6-digit OTP is sent via Brevo (`backend/brevoMail.js`) and verified before issuing the stateless `HttpOnly` session cookie.
   - Password recovery sends an expiring reset link (`/api/auth/forgot-password` → `/api/auth/reset-password`).
3. **Feed & `@Mentions` (`feed.html`)**:
   - Authenticated members publish posts with optional photo/PDF attachments (`/api/feed/create`), like posts (`/api/posts/like`), and repost/share (`/api/posts/share`).
   - Comments display each commenter's `ID #` badge and clickable profile link, with live `@mention` autocomplete backed by `/api/users/directory`.
4. **Network & Connections (`network.html`)**:
   - Members discover recommendations (`/api/network/recommendations`), send connection requests (`/api/network/connect`), and accept or reject invitations (`/api/network/accept`, `/api/network/reject`).
5. **Direct Messaging (`messages.html`)**:
   - Connected members exchange real-time 1-on-1 messages and image attachments (`/api/messages/thread`, `/api/messages/send`).
6. **Job Board in ₹ INR (`jobs.html`)**:
   - Members browse regional jobs (`/api/jobs`), submit Easy Apply applications (`/api/jobs/apply`), and track or withdraw applications (`/api/jobs/applications`, `/api/jobs/withdraw`).
7. **Profile & Geolocation (`profile.html`, `user_profile.html`)**:
   - Members update profile details, avatar, banner, skills, and browser GPS location (`/api/profile/location`) on authenticated pages.

## 3. CI/CD & Build Workflow

- **Local / CI**: `npm run build` copies `src/main/webapp/` into `public/`, and `npm test` runs `tests/verify.js` and `tests/auth-flows.js` (automated in `.github/workflows/ci.yml`).
- **Production**: Vercel runs `npm run build`, serves `public/` from the Edge CDN, and routes `/api/*` and media requests to `api/index.js`.
