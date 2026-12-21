# AutConnect

[Visit AutConnect](https://autconnect.app) · [Interactive demo](https://autconnect.app/demo) · [Case study](https://autconnect.app/case-studies)

AutConnect is a client-centered collaboration and behavioral documentation application for teams supporting children with developmental and behavioral needs. The project explores how observations made by different providers throughout the day can inform a shared view of progress, support needs, and coordination.

## The problem

In school, home, and therapy settings, observations and coordination can become fragmented across people, notes, and messages. AutConnect is designed to make structured documentation and relevant context easier to review while keeping professional roles and responsibilities distinct.

## How it works

- **Client-centered workspace:** A hub-and-spoke interface connects the client to the providers supporting them.
- **Role-specific workflows:** Supervisors, behavior therapists, speech-language professionals, occupational therapists, educators, and caregivers have distinct documentation workflows.
- **Goals and measurements:** Record frequency, duration, percentage, and appropriate rating-based observations with context.
- **Signals and insights:** Deterministic rules surface evidence for review, including emerging concerns and positive changes. These indicators support professional review rather than replace clinical judgment.
- **Case Support:** Document coordination concerns, requests, acknowledgments, and follow-up within the workspace.
- **Access controls:** Organization membership, client assignments, and provider roles govern professional access.

## Public experience

- **Demo:** Explore six professional perspectives and simulated workflows without creating a clinical account. All demonstration data is fictional; do not enter real personal or clinical information.
- **Case study:** A three-chapter illustrated fictional case study about continuity, Case Support, and deterministic signals. It distinguishes synthetic calibration expectations from clinical validation.
- **Professional sign-in:** Access to operational workspaces is separate from public demonstration access.

The demonstration is not a clinical validation study or a substitute for professional evaluation. AutConnect's suitability for a specific operational setting requires separate review.

## Technical stack

Next.js App Router, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL, and Vercel. The public demo uses simulated local state; the authenticated application uses server-side persistence and authorization.

## Local development

Install dependencies and configure a dedicated development database and session-signing secret before running authenticated workflows. Never use production credentials for local or preview testing.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. To generate the Prisma client and build the application:

```bash
npm run build
```

The repository includes Playwright browser tests and synthetic signal-calibration fixtures. Use isolated test resources.

### Platform administration

Agency approvals are intentionally separate from agency supervision. Configure a
comma-separated allow-list of existing AutConnect account emails before opening
`/platform/agency-requests`:

```bash
AUTCONNECT_PLATFORM_ADMIN_EMAILS="owner@example.com,security@example.com"
```

An allow-listed user must still sign in normally. If the variable is missing or
empty, nobody receives platform-administrator access. Agency requests create no
accounts or permissions until an allow-listed administrator approves them.

