/**
 * Automated End-to-End API & MongoDB Verification Suite for Job Connect (MERN).
 * Run with: npm test  (uses an isolated MongoDB test database)
 */

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const { seedDatabaseIfEmpty } = require("../config/seed");
const { app } = require("../server");

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/job_connect_test_suite";

let server;
let baseUrl;

async function req(path, { method = "GET", token = null, body = null } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function login(email, password = "demo123") {
  const res = await req("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(res.status, 200);
  return res.data.token;
}

describe("Job Connect MERN Full-Stack API", () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
    await seedDatabaseIfEmpty();
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it("01 - Health endpoint returns ok", async () => {
    const r = await req("/api/health");
    assert.equal(r.status, 200);
    assert.equal(r.data.status, "ok");
  });

  it("02 - Explainable match, salary benchmark, and SLA load on /api/jobs", async () => {
    const token = await login("candidate@jobconnect.dev");
    const r = await req("/api/jobs", { token });
    assert.equal(r.status, 200);
    assert.ok(r.data.jobs.length >= 5);
    const first = r.data.jobs[0];
    assert.ok(first.match && typeof first.match.overall_score === "number");
    assert.ok(first.salary_benchmark);
    assert.ok(first.company_sla);
  });

  it("03 - 3-minute skill proof verifies skills in MongoDB", async () => {
    const token = await login("candidate@jobconnect.dev");
    const ch = await req("/api/challenges/frontend", { token });
    assert.equal(ch.status, 200);
    const sub = await req("/api/challenges/frontend/submit", {
      method: "POST",
      token,
      body: { answers: [2, 1, 1] },
    });
    assert.equal(sub.status, 200);
    assert.equal(sub.data.passed, true);
    assert.equal(sub.data.score_pct, 100);
    assert.ok(sub.data.verified_skills.includes("React"));
  });

  it("04 - Apply generates Prep Kit and enforces duplicate guard (409)", async () => {
    const token = await login("candidate@jobconnect.dev");
    const jobsRes = await req("/api/jobs", { token });
    const unapplied = jobsRes.data.jobs.find((j) => !j.has_applied);
    assert.ok(unapplied);

    const applyRes = await req("/api/applications", {
      method: "POST",
      token,
      body: { job_id: unapplied.id, cover_note: "Verified MERN test apply" },
    });
    assert.equal(applyRes.status, 201);

    const dupRes = await req("/api/applications", {
      method: "POST",
      token,
      body: { job_id: unapplied.id, cover_note: "Duplicate" },
    });
    assert.equal(dupRes.status, 409);

    const myApps = await req("/api/applications/me", { token });
    const target = myApps.data.applications.find((a) => a.id === applyRes.data.id);
    assert.ok(target && target.prep_tasks.length >= 3);
  });

  it("05 - Server-side blind screening masks PII and updates stages", async () => {
    const recToken = await login("recruiter@jobconnect.dev");
    const blindRes = await req("/api/recruiter/pipeline?blind=true", { token: recToken });
    assert.equal(blindRes.status, 200);
    assert.ok(blindRes.data.applications.length > 0);
    for (const a of blindRes.data.applications) {
      assert.ok(a.candidate_name.startsWith("Candidate #JC-"));
      assert.equal(a.candidate_email, "hidden@blind-review.local");
    }

    const appId = blindRes.data.applications[0].id;
    const upd = await req(`/api/applications/${appId}/stage`, {
      method: "PATCH",
      token: recToken,
      body: { stage: "Interview", note: "Strong verified MERN proof" },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.stage, "Interview");
  });

  it("06 - Roadmap completion automatically adds skill to profile", async () => {
    const token = await login("candidate@jobconnect.dev");
    const add = await req("/api/roadmap", {
      method: "POST",
      token,
      body: { skill_name: "Kubernetes" },
    });
    assert.equal(add.status, 201);

    const done = await req(`/api/roadmap/${add.data.id}`, {
      method: "PATCH",
      token,
      body: { status: "completed" },
    });
    assert.equal(done.status, 200);

    const me = await req("/api/auth/me", { token });
    const skillNames = me.data.user.skills.map((s) => s.skill_name);
    assert.ok(skillNames.includes("Kubernetes"));
  });

  it("07 - Live MongoDB analytics aggregation returns KPIs and top skills", async () => {
    const res = await req("/api/analytics/overview");
    assert.equal(res.status, 200);
    assert.ok(res.data.kpis.open_jobs > 0);
    assert.ok(res.data.top_skills.length > 0);
  });
});
