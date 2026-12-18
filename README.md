# Job Connect — Pure MERN Stack (Explainable Skill-Match & Fair Hiring Platform)

**Job Connect** is a 100% **MERN stack** full-stack web application built with **MongoDB + Mongoose** (11 normalized collections), **Express.js** (REST API), **React 18 + Vite** (Frontend SPA), and **Node.js**.

It preserves the exact modern startup workspace design—persistent dark-slate sidebar, light/dark theme switcher, multi-hue gradient split-hero bento stage, SVG match rings, slide-over drawers, and modals—with zero non-MERN dependencies.

---

## Key Features (Viva Highlights)

1. **Explainable Match Engine (`backend/utils/matching.js`)**
   - Computes a transparent 0–100% Match Score broken down into **Core Skills & Verified Proofs (65%)**, **Experience Alignment (20%)**, and **Location / Work-Mode / CTC Fit (15%)**.
   - Generates a **Skill Gap Bridge** listing exact missing skills and estimated learning hours.
2. **Bias-Free Blind Screening Mode (Server-Side Enforced)**
   - Recruiters toggle **Blind Review Mode** in the Recruiter Studio (`GET /api/recruiter/pipeline?blind=true`).
   - Personally identifying information (name, email, location) is stripped on the **Express backend** and replaced with `Candidate #JC-XXX`.
3. **3-Minute Micro-Skill Proof Challenges**
   - Timed 3-question domain proofs (`Node.js & Express`, `React & UI`, `MongoDB & Data Modeling`).
   - Scoring >= 67% automatically awards **Verified Skill Badges** in MongoDB (`user_skills`), boosting Match Scores immediately.
4. **Transparent Pipeline & Ghosting Protection (SLA Tracker)**
   - Every role displays a **Response SLA Promise** and live **Response Rate %** computed from MongoDB.
   - Candidates can send a polite **SLA Check-In** that logs an audit event and messages the recruiter.
5. **Salary Transparency & Monthly In-Hand Estimator**
   - Compares each listing's CTC against the live platform median and estimates monthly in-hand salary in INR.
6. **Interview Prep Kit, Skill Roadmap, Direct Messaging & Live MongoDB Analytics**
   - Applying auto-generates a role-specific **Interview Prep Checklist**.
   - Marking a skill **Completed** in the **Skill Roadmap** adds it straight to the candidate's profile and recalculates match scores.
   - Built-in two-way **Direct Messaging** per application and live **MongoDB Aggregation** insights.

---

## Quick Start (Windows PowerShell)

### Option A: Local Run (Node.js 18+ & MongoDB / MongoDB Atlas)
1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017`) OR paste your **MongoDB Atlas URI** into `backend/.env` (`MONGO_URI=...`).
2. Run the one-click launcher inside `job-connect-mern`:
   ```powershell
   .\start.ps1
   ```
   Open **http://127.0.0.1:5000** in your browser.

### Option B: Separate Dev Servers (Hot Reload)
Terminal 1 (Express API on port 5000):
```powershell
cd backend
npm install
npm start
```
Terminal 2 (React + Vite on port 5173 with `/api` proxy):
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

### Option C: One-Command Docker Desktop (Includes MongoDB 7 Automatically!)
```powershell
docker compose up --build
```
Open **http://localhost:5000** in your browser.

### Run Automated API Tests (Node.js built-in test runner)
```powershell
cd backend
npm test
```

---

## Pre-Seeded Demo Accounts (One-Click Sidebar Switcher Included)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Candidate** | `candidate@jobconnect.dev` | `demo123` |
| **Recruiter** | `recruiter@jobconnect.dev` | `demo123` |

---

## MongoDB Collections (11 Normalized Schemas)

1. `users` — Candidate and recruiter accounts with `bcryptjs` salted password hashes
2. `user_skills` — Candidate skills, proficiency (1–5), and verified badges (`{ user_id, skill_name }` unique index)
3. `jobs` — Job listings with CTC bands, work mode, experience range, and SLA days
4. `job_skills` — Weighted required/optional skills per job
5. `challenges` — 3-minute skill proof banks (`backend`, `frontend`, `data`)
6. `challenge_attempts` — Candidate verification history and scores
7. `applications` — Candidate-job applications with unique `{ job_id, candidate_id }` index and `blind_code`
8. `application_events` — Immutable audit timeline of stage transitions and SLA check-ins
9. `messages` — Two-way candidate-recruiter direct message threads
10. `roadmap_items` — Candidate skill gap learning roadmap
11. `prep_tasks` — Auto-generated role-specific interview preparation checklists
