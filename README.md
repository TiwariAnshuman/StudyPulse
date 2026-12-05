<div align="center">

# StudyPulse

**Plan your study. Track your effort. Understand your progress.**

A study tracker for competitive-exam students (NEET first) where every number on screen traces back to something you actually entered.

<br/>

![Status](https://img.shields.io/badge/status-in%20development-orange?style=for-the-badge)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Node](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)

<br/>

[Why](#why-i-built-this) · [How it works](#how-it-works) · [Features](#features) · [Run it locally](#run-it-locally) · [Roadmap](#roadmap) · [Author](#author)

</div>

<br/>

## Why I built this

Most study apps boil your effort down to one productivity score. You can't see where it came from, and a low number on a bad day mostly just makes you feel worse.

StudyPulse goes the other way. You enter what happened: the tasks you planned, the hours you studied, the marks you scored. The app shows you exactly that, organised so patterns become visible. When it offers an insight, it shows the evidence behind it, and it says so when there isn't enough data to conclude anything.

It's built for students preparing for exams like NEET, where months of consistent work matter more than any single day.

<br/>

## How it works

Everything runs on one loop:

```mermaid
flowchart LR
    A([Plan]) --> B([Study]) --> C([Track]) --> D([Update]) --> E([Record]) --> F([Review]) --> G([Improve])
    G -. next cycle .-> A
```

You create tasks, start a timer against one, pause and resume as life happens, and finish the session. Later you log a mock test and look back at what the week actually looked like.

### Three things, kept separate on purpose

This is the design decision the rest of the app depends on.

```mermaid
flowchart TB
    T["<b>Tasks</b><br/>what you plan to do"]
    S["<b>Study sessions</b><br/>time you actually studied"]
    M["<b>Mock tests</b><br/>how you performed"]
    D["Dashboard, analytics, insights"]
    T --> D
    S --> D
    M --> D
```

| Concept | What it represents | What it does *not* do |
|---|---|---|
| Task status | What you planned or completed | Doesn't change when a timer stops |
| Study session | Recorded study time | Doesn't mark a task as done |
| Mock-test result | Exam performance | Doesn't create a study session |

Finishing a timer won't tick off a task, and logging a test won't invent study hours. Each record means one thing, so the analytics built on top of them stay honest.

### The timer doesn't lie

A browser counter dies when you refresh the tab. StudyPulse stores timestamps instead and works out elapsed time from them, so the timer survives refreshes, closed tabs and dead phone batteries.

```mermaid
stateDiagram-v2
    [*] --> Running: start
    Running --> Paused: pause
    Paused --> Running: resume
    Running --> Finished: finish
    Finished --> [*]: session saved
```

Only one timer can be active per user, and duplicate session creation is blocked, so a double-click or a flaky connection can't inflate your hours.

<br/>

## Features

| Area | What you can do |
|---|---|
| **Accounts** | Register, log in, manage preferences, change or reset a password, and permanently delete your account and its records. |
| **Subjects** | Create subjects, start from the NEET preset, rename and recolour them, archive old ones without losing their history. |
| **Planner** | Create, edit and delete tasks with a subject, optional topic, planned duration, priority and date. Statuses are To do, In progress, Completed. Overdue and carried-over tasks stay visible. |
| **Focus timer** | Start against a subject or task, pause, resume, finish. State is restored from stored timestamps. |
| **Study sessions** | Save timer sessions or add one manually, then browse, edit or delete your history. |
| **Mock tests** | Record total marks, maximum marks, subject-wise results and optional question counts. Scores are validated before saving. |
| **Dashboard and analytics** | Study time, subject-wise split, task completion, test performance, consistency and a study heatmap. |
| **Insights** | Rule-based observations from your own data, with evidence and sample-size caveats attached. |

> [!NOTE]
> Metrics only appear when the underlying data is valid and sufficient. An empty account shows empty states, not fake activity.

### Rules the app holds itself to

- **Manual-first.** You decide what gets recorded.
- **Explainable numbers.** If a metric can't be explained, it doesn't ship.
- **No fabricated data.** No placeholder streaks, no demo charts on empty accounts.
- **No pressure.** The consistency heatmap informs. It doesn't scold.
- **Private by default.** Each user can only reach their own records.
- **Works on a phone.** Responsive across desktop and mobile browsers.

<br/>

<!--
SCREENSHOTS: add images to docs/screenshots/ and uncomment this block.

## Screenshots

| Dashboard | Focus timer |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Timer](docs/screenshots/timer.png) |

| Planner | Mock test analysis |
|---|---|
| ![Planner](docs/screenshots/planner.png) | ![Tests](docs/screenshots/tests.png) |
-->

## Tech stack

<details open>
<summary><b>Frontend</b></summary>

| Tool | Used for |
|---|---|
| React | Component-based UI |
| Vite | Dev server and build |
| React Router | Client-side routing |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| Recharts | Charts |

</details>

<details open>
<summary><b>Backend</b></summary>

| Tool | Used for |
|---|---|
| Node.js + Express 5 | REST API |
| MongoDB + Mongoose | Database and modelling |
| Zod | Request validation |
| JSON Web Token | Token-based auth |
| Argon2 | Password hashing |
| Cookie Parser | Cookie handling |
| Express Rate Limit | Rate limiting |
| Dotenv | Environment config |

</details>

<br/>

## Project structure

Two separate apps in one repo:

```text
StudyPulse/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── subjects/
│   │   │   ├── Tasks/
│   │   │   ├── StudySessions/
│   │   │   ├── studyTimer/
│   │   │   ├── tests/
│   │   │   ├── analytics/
│   │   │   ├── insights/
│   │   │   └── users/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── pages/
│   │   ├── context/
│   │   └── services/
│   └── package.json
│
└── README.md
```

> [!TIP]
> This is the high-level shape. Each backend module owns its own routes, validation and logic, so features stay easy to find.

<br/>

## Run it locally

**You'll need:** Node.js, npm, Git, and MongoDB (local install or a hosted connection string).

**1. Clone**

```bash
git clone https://github.com/TiwariAnshuman/StudyPulse.git
cd StudyPulse
```

**2. Backend**

```bash
cd backend
npm install
```

Create `backend/.env` from the example:

```powershell
Copy-Item .env.example .env
```

Then set `MONGODB_URI` to your local MongoDB or a development database connection string:

| Variable | Example | Notes |
|---|---|---|
| `PORT` | `5000` | Port the API listens on |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/studypulse_dev` | Local MongoDB or a development Atlas database |
| `JWT_SECRET` | `replace_with_a_random_secret_at_least_32_characters` | Use a long, random secret. Never reuse a production secret. |
| `NODE_ENV` | `development` | |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Frontend origin. Comma-separate multiple origins. |
| `RESEND_API_KEY` | *(blank locally)* | Required in production; backend only, never a `VITE_` variable. |
| `RESEND_FROM_EMAIL` | *(blank locally)* | Required in production; use a sender on a verified Resend domain. |
| `FRONTEND_URL` | *(optional)* | Reset-link fallback override. Defaults from `CLIENT_ORIGIN`; browser requests use their allowed frontend origin. |

The API connects to MongoDB before it starts listening. Use a separate development database rather than a production database URI: local testing can create, update, and delete records in the database named by the URI.
Email delivery is optional in local development. To use it locally, set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`; `FRONTEND_URL` can override the reset-link origin derived from `CLIENT_ORIGIN`. Restart the backend after changing `.env`. Use a sender verified by Resend before using password recovery in production.
Resend's `onboarding@resend.dev` test sender can only deliver to the email address verified on your Resend account. To send reset links to other users, verify your own sending domain and use a sender address on that domain.

```bash
npm run dev      # starts src/server.js with Nodemon
```

**3. Frontend**

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

```bash
npm run dev
```

Vite prints the local URL in the terminal. Open it and you're in.

> [!IMPORTANT]
> Check the variable names against the source before relying on this table. Never commit `.env` files, database credentials or secrets to GitHub.

<br/>

## Roadmap

StudyPulse is built in stages, and each stage has an exit condition so "done" means something.

| Phase | Scope | Done when |
|---|---|---|
| **MVP-A** | Auth, subjects, tasks, timer, sessions, dashboard basics | One full week of real planning and study tracking works |
| **MVP-B** | Mock tests, analytics, heatmap, settings | Analytics match the defined test cases |
| **MVP-C** | Insights, data export, polish | Release checklist passes |

### Where things stand

Code already exists across auth, subjects, tasks, sessions, timer, tests, analytics and insights. Having code isn't the same as having it tested, so the current focus is:

- [ ] Review integration consistency across modules
- [ ] Finish dashboard functionality
- [ ] Validate account-management flows with an isolated integration-test database
- [ ] Consolidate duplicated responsibilities
- [ ] Set up automated QA

<br/>

## Quality and security

Correctness matters most here, because a wrong study-hours total is worse than a missing one. These are the areas I'm testing hardest:

| Area | What gets checked |
|---|---|
| Timer | Pause and resume accuracy, recovery after refresh |
| Sessions | No duplicates, consistent with their tasks |
| Access control | A user can never read or change another user's records |
| Mock tests | Marks, maximums and subject totals validated |
| Analytics | Calculations match hand-worked test cases |
| Empty states | Insufficient data shows an honest message, not a guess |

**Security in place:** Argon2 password hashing, authenticated routes, per-user data access, request validation with Zod, rate limiting on auth, and protected auth cookies.

> [!WARNING]
> Security still has to be verified by testing before any production deployment. Treat this as a work in progress until then.

<br/>

## Deliberately left out

These are outside the MVP so the core workflow can get reliable first:

- AI coaching and AI-generated study plans
- Score prediction
- Social features
- Question banks and flashcards
- Native mobile apps

Next up after the MVP: deeper analytics, evidence-based insights, data export and privacy controls, and a better dashboard and mobile experience.

<br/>

## Documentation

See [Account management and authentication](docs/account-management.md) for the account-feature audit, API contract, security controls, environment setup, and implementation history. Forgot Password and Reset Password are documented there as an approved scope addition; they were not part of the original PRD.

<!-- TODO: link the PRD / TRD / API docs here once they're in the repo -->

<br/>

## Author

**Anshuman Tiwari**, BCA student and MERN stack developer.

[![GitHub](https://img.shields.io/badge/GitHub-TiwariAnshuman-181717?style=flat-square&logo=github)](https://github.com/TiwariAnshuman)

Found a bug or have an idea? [Open an issue](https://github.com/TiwariAnshuman/StudyPulse/issues).

## License

A license hasn't been chosen yet and will be added here.

<br/>

<div align="center">

**Study with clarity. Track with purpose.**

</div>

