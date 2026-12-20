# Agile Project Monitoring and Review Management System

A role-based system for monitoring agile projects and managing reviews:
students/employees track their projects, sprints and tasks; teachers/managers
see everything and give reviews. Built by **Ashwin Kumar S** (2025 project;
React.js, Node.js, MongoDB, REST APIs). The original version was tested with
5–8 real users, as reported on the resume.

> Note: this repository is a rebuilt version of the original project,
> recreated so it runs end-to-end today. Seed data in it is sample/demo data,
> not the original data.

## Features

- **Role-based dashboards** — student/employee view (own projects/tasks,
  task-progress bar, reviews about them) and teacher/manager view (all
  projects/tasks/sprints, create reviews, review-status counts).
- **10+ REST endpoints** (18 implemented): health, auth register/login/me,
  projects CRUD, tasks create/list/update-status, sprints create/list,
  reviews create/list/update, dashboard summary (task progress % +
  review-status counts).
- **Auth & roles** — passwords hashed with `node:crypto` scrypt; signed
  HMAC tokens; `401` when unauthenticated, `403` when a student/employee
  tries a teacher/manager action (e.g. creating a review).
- **Task-progress & review-status views** in the React frontend.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React + Vite (`frontend/`) |
| Backend | Node.js REST API (`backend/`) |
| Database | In-memory store by default; MongoDB optional (see below) |

**Zero-dependency backend:** the API uses only Node's built-in `node:http`
(with a small Express-style router in `backend/server.js`), so it runs with
no `npm install` at all. `package.json` honestly lists no runtime
dependencies.

**MongoDB (optional):** set `MONGODB_URI` in `.env` (see `.env.example`) for
a production deployment. `backend/db.js` is the data-layer abstraction; this
build does not bundle a Mongo driver, so Mongo is not wired by default and
the in-memory store is used (a warning is logged if the variable is set).
Plug a Mongoose/native-driver adapter into `db.js` to persist to MongoDB —
route code does not change.

## Run it

Backend (no install needed, Node ≥ 18):

```bash
npm start          # http://localhost:4000  (health: /api/health)
npm test           # node:test API tests
```

Frontend (React + Vite):

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxies /api to :4000)
```

## Demo accounts (sample seed data, demo only)

| Role | Email | Password |
|---|---|---|
| student | `student@demo.local` | `student123` |
| teacher | `teacher@demo.local` | `teacher123` |
| employee | `employee@demo.local` | `employee123` |
| manager | `manager@demo.local` | `manager123` |

Change/remove these before any real deployment. A sample project, sprint,
tasks and a review are seeded alongside them (clearly labelled "sample").

## API

| Method | Endpoint | Who |
|---|---|---|
| GET | `/api/health` | public |
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
| POST / GET | `/api/projects` | logged in (reviewers see all) |
| GET / PUT / DELETE | `/api/projects/:id` | owner or reviewer |
| POST / GET | `/api/tasks` (`?projectId=`) | logged in |
| PUT | `/api/tasks/:id` (status: todo/in_progress/review/done) | owner/assignee or reviewer |
| POST / GET | `/api/sprints` (`?projectId=`) | logged in |
| POST | `/api/reviews` | teacher/manager only (else 403) |
| GET | `/api/reviews` | reviewers: all; members: theirs |
| PUT | `/api/reviews/:id` | teacher/manager only |
| GET | `/api/dashboard/summary` | logged in (scoped by role) |

Send the login token as `Authorization: Bearer <token>`.

Example:

```bash
curl -X POST localhost:4000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"teacher@demo.local","password":"teacher123"}'
```

## Project structure

```
backend/    server.js (API + router) · auth.js · db.js · seed.js (sample data)
frontend/   React + Vite app (src/App.jsx, src/api.js, src/components/)
tests/      api.test.js (node:test, spins the server on an ephemeral port)
```

## Tests

```bash
npm test
```

Covers health, 401 handling, register/login/me, demo accounts,
project/task/sprint/review creation, student-cannot-review (403) vs
teacher-can, and dashboard progress calculation.
