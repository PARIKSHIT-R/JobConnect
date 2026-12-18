const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const UserSkill = require("../models/UserSkill");
const Job = require("../models/Job");
const JobSkill = require("../models/JobSkill");
const Challenge = require("../models/Challenge");
const ChallengeAttempt = require("../models/ChallengeAttempt");
const Application = require("../models/Application");
const ApplicationEvent = require("../models/ApplicationEvent");
const Message = require("../models/Message");
const RoadmapItem = require("../models/RoadmapItem");
const PrepTask = require("../models/PrepTask");
const {
  hashPassword,
  verifyPassword,
  createAccessToken,
  getCurrentUserOptional,
  requireAuth,
  requireCandidate,
  requireRecruiter,
} = require("../middleware/auth");
const {
  computeJobMatch,
  computeSalaryBenchmark,
  estimateLearningHours,
  generatePrepTasks,
} = require("../utils/matching");

const router = express.Router();
const { VALID_STAGES } = Application;

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serializeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  obj.id = String(obj._id);
  delete obj._id;
  delete obj.__v;
  return obj;
}

async function serializeUser(userDoc) {
  const user = serializeDoc(userDoc);
  delete user.password_hash;

  const skills = await UserSkill.find({ user_id: userDoc._id })
    .sort({ verified: -1, proficiency: -1 })
    .lean();

  const attempts = await ChallengeAttempt.find({ user_id: userDoc._id })
    .populate("challenge_id", "domain title")
    .sort({ completed_at: -1 })
    .lean();

  user.skills = skills.map((s) => ({
    id: String(s._id),
    skill_name: s.skill_name,
    proficiency: s.proficiency,
    verified: Boolean(s.verified),
    verified_score: s.verified_score,
  }));

  user.challenge_attempts = attempts.map((a) => ({
    id: String(a._id),
    domain: a.challenge_id?.domain || "",
    title: a.challenge_id?.title || "",
    score_pct: a.score_pct,
    passed: Boolean(a.passed),
    completed_at: a.completed_at,
  }));

  return user;
}

async function computeCompanySla(recruiterId) {
  const recJobs = await Job.find({ recruiter_id: recruiterId }).select("_id").lean();
  const jobIds = recJobs.map((j) => j._id);
  if (!jobIds.length) {
    return { response_rate_pct: 100, avg_response_days: 1.8, sample_size: 0 };
  }

  const apps = await Application.find({ job_id: { $in: jobIds } })
    .select("created_at updated_at stage")
    .lean();

  if (!apps.length) {
    return { response_rate_pct: 100, avg_response_days: 1.8, sample_size: 0 };
  }

  const responded = apps.filter((a) => a.stage !== "Applied");
  const rate = Math.round((responded.length / apps.length) * 100);
  const diffs = responded.map((a) => {
    const t1 = new Date(a.created_at).getTime();
    const t2 = new Date(a.updated_at).getTime();
    return Math.max(0.2, (t2 - t1) / (1000 * 60 * 60 * 24));
  });
  const avgDays = diffs.length
    ? Number((diffs.reduce((s, d) => s + d, 0) / diffs.length).toFixed(1))
    : 2.0;

  return { response_rate_pct: rate, avg_response_days: avgDays, sample_size: apps.length };
}

// =========================================================
// AUTH & PROFILE ENDPOINTS
// =========================================================

router.post("/auth/register", async (req, res, next) => {
  try {
    const {
      name = "",
      email = "",
      password = "",
      role = "candidate",
      headline = "",
      location = "Bengaluru, India",
      company_name = "",
    } = req.body || {};

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    if (cleanName.length < 2) {
      return res.status(400).json({ detail: "Name must be at least 2 characters." });
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return res.status(400).json({ detail: "Please provide a valid email address." });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ detail: "Password must be at least 4 characters." });
    }
    if (!["candidate", "recruiter"].includes(role)) {
      return res.status(400).json({ detail: "Role must be candidate or recruiter." });
    }

    const existing = await User.findOne({ email: cleanEmail }).lean();
    if (existing) {
      return res.status(409).json({ detail: "An account with this email already exists." });
    }

    const password_hash = await hashPassword(password);
    const userDoc = await User.create({
      name: cleanName,
      email: cleanEmail,
      password_hash,
      role,
      headline:
        String(headline).trim() ||
        (role === "candidate" ? "Aspiring MERN Full-Stack Engineer" : "Talent Partner"),
      location: String(location).trim() || "Bengaluru, India",
      company_name: role === "recruiter" ? String(company_name).trim() : "",
    });

    if (role === "candidate") {
      await UserSkill.create({
        user_id: userDoc._id,
        skill_name: "JavaScript",
        proficiency: 3,
      });
    }

    const token = createAccessToken(userDoc._id, userDoc.role, userDoc.email);
    const user = await serializeUser(userDoc);
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const userDoc = await User.findOne({ email });
    if (!userDoc || !(await verifyPassword(password, userDoc.password_hash))) {
      return res.status(401).json({ detail: "Invalid email or password." });
    }
    const token = createAccessToken(userDoc._id, userDoc.role, userDoc.email);
    const user = await serializeUser(userDoc);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

router.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const userDoc = await User.findById(req.user.sub);
    if (!userDoc) return res.status(404).json({ detail: "User not found." });
    const user = await serializeUser(userDoc);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

router.put("/profile", requireAuth, async (req, res, next) => {
  try {
    const uid = req.user.sub;
    const allowed = [
      "name",
      "headline",
      "location",
      "experience_years",
      "expected_ctc_lpa",
      "company_name",
      "company_size",
      "bio",
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined && req.body[key] !== null) {
        update[key] = typeof req.body[key] === "string" ? req.body[key].trim() : Number(req.body[key]);
      }
    }

    const userDoc = await User.findByIdAndUpdate(uid, update, { new: true });
    if (!userDoc) return res.status(404).json({ detail: "User not found." });

    if (Array.isArray(req.body.skills)) {
      const existingRows = await UserSkill.find({ user_id: uid }).lean();
      const existingMap = new Map();
      for (const r of existingRows) {
        existingMap.set(r.skill_name.trim().toLowerCase(), {
          verified: Boolean(r.verified),
          verified_score: r.verified_score,
        });
      }

      await UserSkill.deleteMany({ user_id: uid });
      const seen = new Set();
      const toInsert = [];
      for (const s of req.body.skills) {
        const clean = String(s.skill_name || "").trim();
        const key = clean.toLowerCase();
        if (!clean || seen.has(key)) continue;
        seen.add(key);
        const prev = existingMap.get(key) || { verified: false, verified_score: null };
        toInsert.push({
          user_id: uid,
          skill_name: clean,
          proficiency: Math.max(1, Math.min(5, Number(s.proficiency) || 3)),
          verified: prev.verified,
          verified_score: prev.verified_score,
        });
      }
      if (toInsert.length) await UserSkill.insertMany(toInsert);
    }

    const user = await serializeUser(userDoc);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// JOBS & EXPLAINABLE MATCH ENGINE
// =========================================================

router.get("/jobs", getCurrentUserOptional, async (req, res, next) => {
  try {
    const { q, work_mode, min_ctc, sort = "match" } = req.query;
    const allOpen = await Job.find({ status: "open" }).sort({ created_at: -1 }).lean();

    let candidateDoc = null;
    let candidateSkills = [];
    let appliedJobIds = new Set();

    if (req.user && req.user.role === "candidate") {
      candidateDoc = await User.findById(req.user.sub).lean();
      candidateSkills = await UserSkill.find({ user_id: req.user.sub }).lean();
      const apps = await Application.find({ candidate_id: req.user.sub }).select("job_id").lean();
      appliedJobIds = new Set(apps.map((a) => String(a.job_id)));
    }

    const jobIds = allOpen.map((j) => j._id);
    const allJobSkills = await JobSkill.find({ job_id: { $in: jobIds } }).lean();
    const skillsByJob = new Map();
    for (const js of allJobSkills) {
      const key = String(js.job_id);
      if (!skillsByJob.has(key)) skillsByJob.set(key, []);
      skillsByJob.get(key).push({
        skill_name: js.skill_name,
        weight: js.weight,
        is_mandatory: Boolean(js.is_mandatory),
      });
    }

    const appCountsAgg = await Application.aggregate([
      { $match: { job_id: { $in: jobIds } } },
      { $group: { _id: "$job_id", count: { $sum: 1 } } },
    ]);
    const appCountMap = new Map(appCountsAgg.map((r) => [String(r._id), r.count]));

    const slaCache = new Map();
    const results = [];

    for (const rawJob of allOpen) {
      const jid = String(rawJob._id);
      const jobSkills = skillsByJob.get(jid) || [];

      if (work_mode && work_mode !== "All" && rawJob.work_mode.toLowerCase() !== String(work_mode).toLowerCase()) {
        continue;
      }
      if (min_ctc !== undefined && min_ctc !== "" && Number(rawJob.max_ctc_lpa) < Number(min_ctc)) {
        continue;
      }
      if (q) {
        const ql = String(q).trim().toLowerCase();
        const haystack = [
          rawJob.title,
          rawJob.company_name,
          rawJob.department,
          rawJob.location,
          rawJob.description,
          ...jobSkills.map((s) => s.skill_name),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(ql)) continue;
      }

      const recKey = String(rawJob.recruiter_id);
      if (!slaCache.has(recKey)) {
        slaCache.set(recKey, await computeCompanySla(rawJob.recruiter_id));
      }

      const jobObj = serializeDoc(rawJob);
      jobObj.recruiter_id = recKey;
      jobObj.skills = jobSkills;
      jobObj.applicant_count = appCountMap.get(jid) || 0;
      jobObj.salary_benchmark = computeSalaryBenchmark(rawJob, allOpen);
      jobObj.company_sla = slaCache.get(recKey);
      jobObj.match = candidateDoc
        ? computeJobMatch(candidateDoc, candidateSkills, rawJob, jobSkills)
        : null;
      jobObj.has_applied = appliedJobIds.has(jid);

      results.push(jobObj);
    }

    if (sort === "match" && candidateDoc) {
      results.sort((a, b) => (b.match?.overall_score || 0) - (a.match?.overall_score || 0));
    } else if (sort === "salary") {
      results.sort((a, b) => Number(b.max_ctc_lpa) - Number(a.max_ctc_lpa));
    } else {
      results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return res.json({ jobs: results, total: results.length });
  } catch (err) {
    return next(err);
  }
});

router.get("/jobs/:jobId", getCurrentUserOptional, async (req, res, next) => {
  try {
    const { jobId } = req.params;
    if (!isValidId(jobId)) return res.status(404).json({ detail: "Job not found." });

    const rawJob = await Job.findById(jobId).lean();
    if (!rawJob) return res.status(404).json({ detail: "Job not found." });

    const allOpen = await Job.find({ status: "open" }).lean();
    const rawJobSkills = await JobSkill.find({ job_id: rawJob._id }).lean();
    const jobSkills = rawJobSkills.map((s) => ({
      skill_name: s.skill_name,
      weight: s.weight,
      is_mandatory: Boolean(s.is_mandatory),
    }));

    const job = serializeDoc(rawJob);
    job.recruiter_id = String(rawJob.recruiter_id);
    job.skills = jobSkills;
    job.salary_benchmark = computeSalaryBenchmark(rawJob, allOpen);
    job.company_sla = await computeCompanySla(rawJob.recruiter_id);
    job.applicant_count = await Application.countDocuments({ job_id: rawJob._id });

    const challengeDoc = await Challenge.findOne({ domain: rawJob.challenge_domain })
      .select("domain title description duration_mins")
      .lean();
    job.challenge = challengeDoc ? serializeDoc(challengeDoc) : null;

    job.match = null;
    job.has_applied = false;
    job.user_challenge_score = null;

    if (req.user && req.user.role === "candidate") {
      const cand = await User.findById(req.user.sub).lean();
      const cSkills = await UserSkill.find({ user_id: req.user.sub }).lean();
      job.match = computeJobMatch(cand, cSkills, rawJob, jobSkills);
      const existingApp = await Application.findOne({
        job_id: rawJob._id,
        candidate_id: req.user.sub,
      }).lean();
      job.has_applied = Boolean(existingApp);

      if (challengeDoc) {
        const bestAtt = await ChallengeAttempt.findOne({
          user_id: req.user.sub,
          challenge_id: challengeDoc._id,
        })
          .sort({ score_pct: -1 })
          .lean();
        job.user_challenge_score = bestAtt ? bestAtt.score_pct : null;
      }
    }

    return res.json({ job });
  } catch (err) {
    return next(err);
  }
});

router.post("/jobs", requireRecruiter, async (req, res, next) => {
  try {
    const {
      title = "",
      department = "Engineering",
      location = "Bengaluru, India",
      work_mode = "Hybrid",
      employment_type = "Full-time",
      min_exp = 0,
      max_exp = 3,
      min_ctc_lpa,
      max_ctc_lpa,
      sla_days = 4,
      description = "",
      responsibilities = "",
      challenge_domain = "backend",
      skills = [],
    } = req.body || {};

    if (String(title).trim().length < 3) {
      return res.status(400).json({ detail: "Job title must be at least 3 characters." });
    }
    if (Number(max_ctc_lpa) < Number(min_ctc_lpa)) {
      return res.status(400).json({ detail: "Maximum CTC must be >= Minimum CTC." });
    }
    if (Number(max_exp) < Number(min_exp)) {
      return res.status(400).json({ detail: "Maximum experience must be >= Minimum experience." });
    }
    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({ detail: "Please specify at least one required skill." });
    }

    const rec = await User.findById(req.user.sub).select("company_name").lean();
    const company_name = rec?.company_name || "Partner Company";

    const jobDoc = await Job.create({
      recruiter_id: req.user.sub,
      company_name,
      title: String(title).trim(),
      department: String(department).trim() || "Engineering",
      location: String(location).trim() || "Bengaluru, India",
      work_mode,
      employment_type: String(employment_type).trim() || "Full-time",
      min_exp: Number(min_exp),
      max_exp: Number(max_exp),
      min_ctc_lpa: Number(min_ctc_lpa),
      max_ctc_lpa: Number(max_ctc_lpa),
      sla_days: Number(sla_days) || 4,
      description: String(description).trim(),
      responsibilities:
        String(responsibilities).trim() ||
        "Collaborate with cross-functional teams to ship reliable software.",
      challenge_domain,
      status: "open",
    });

    await JobSkill.insertMany(
      skills
        .filter((s) => String(s.skill_name || "").trim())
        .map((s) => ({
          job_id: jobDoc._id,
          skill_name: String(s.skill_name).trim(),
          weight: Math.max(1, Math.min(3, Number(s.weight) || 2)),
          is_mandatory: s.is_mandatory !== false,
        }))
    );

    return res.status(201).json({ id: String(jobDoc._id), message: "Job published successfully." });
  } catch (err) {
    return next(err);
  }
});

router.patch("/jobs/:jobId/status", requireRecruiter, async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { status } = req.body || {};
    if (!isValidId(jobId)) return res.status(404).json({ detail: "Job not found." });
    if (!["open", "paused", "closed"].includes(status)) {
      return res.status(400).json({ detail: "Status must be open, paused, or closed." });
    }

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ detail: "Job not found." });
    if (String(job.recruiter_id) !== req.user.sub) {
      return res.status(403).json({ detail: "You can only manage your own job postings." });
    }

    job.status = status;
    await job.save();
    return res.json({ id: String(job._id), status: job.status });
  } catch (err) {
    return next(err);
  }
});

router.get("/recruiter/jobs", requireRecruiter, async (req, res, next) => {
  try {
    const rawJobs = await Job.find({ recruiter_id: req.user.sub }).sort({ created_at: -1 }).lean();
    const jobs = [];
    for (const r of rawJobs) {
      const job = serializeDoc(r);
      job.recruiter_id = String(r.recruiter_id);
      const jSkills = await JobSkill.find({ job_id: r._id }).lean();
      job.skills = jSkills.map((s) => ({
        skill_name: s.skill_name,
        weight: s.weight,
        is_mandatory: Boolean(s.is_mandatory),
      }));
      job.applicant_count = await Application.countDocuments({ job_id: r._id });
      jobs.push(job);
    }
    return res.json({ jobs });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// 3-MINUTE MICRO-SKILL PROOF CHALLENGES
// =========================================================

router.get("/challenges/:domain", requireAuth, async (req, res, next) => {
  try {
    const ch = await Challenge.findOne({ domain: req.params.domain }).lean();
    if (!ch) return res.status(404).json({ detail: "Skill challenge not found." });

    const safeQuestions = (ch.questions || []).map((q) => ({
      id: q.id,
      q: q.q,
      options: q.options,
      skill: q.skill,
    }));

    return res.json({
      challenge: {
        id: String(ch._id),
        domain: ch.domain,
        title: ch.title,
        description: ch.description,
        duration_mins: ch.duration_mins,
        questions: safeQuestions,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/challenges/:domain/submit", requireCandidate, async (req, res, next) => {
  try {
    const ch = await Challenge.findOne({ domain: req.params.domain }).lean();
    if (!ch) return res.status(404).json({ detail: "Challenge not found." });

    const answers = req.body?.answers;
    const questions = ch.questions || [];
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ detail: "Please answer all questions before submitting." });
    }

    let correct = 0;
    const verifiedSkills = [];
    questions.forEach((q, idx) => {
      if (Number(answers[idx]) === Number(q.answer)) {
        correct += 1;
        verifiedSkills.push(q.skill);
      }
    });

    const score_pct = Math.round((correct / questions.length) * 100);
    const passed = score_pct >= 67;

    await ChallengeAttempt.create({
      user_id: req.user.sub,
      challenge_id: ch._id,
      score_pct,
      passed,
      completed_at: new Date(),
    });

    const uniqueVerified = [...new Set(verifiedSkills)].sort();
    if (passed) {
      for (const skillName of uniqueVerified) {
        const existing = await UserSkill.findOne({
          user_id: req.user.sub,
          skill_name: { $regex: new RegExp(`^${escapeRegex(skillName)}$`, "i") },
        });
        if (existing) {
          existing.verified = true;
          existing.verified_score = score_pct;
          await existing.save();
        } else {
          await UserSkill.create({
            user_id: req.user.sub,
            skill_name: skillName,
            proficiency: 3,
            verified: true,
            verified_score: score_pct,
          });
        }
      }
    }

    return res.json({
      score_pct,
      correct,
      total: questions.length,
      passed,
      verified_skills: passed ? uniqueVerified : [],
    });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// APPLICATIONS, SLA TRACKER & INTERVIEW PREP KIT
// =========================================================

router.post("/applications", requireCandidate, async (req, res, next) => {
  try {
    const uid = req.user.sub;
    const { job_id, cover_note = "" } = req.body || {};
    if (!isValidId(job_id)) {
      return res.status(404).json({ detail: "Job is not available for applications." });
    }

    const jobDoc = await Job.findOne({ _id: job_id, status: "open" }).lean();
    if (!jobDoc) {
      return res.status(404).json({ detail: "Job is not available for applications." });
    }

    const dup = await Application.findOne({ job_id: jobDoc._id, candidate_id: uid }).lean();
    if (dup) {
      return res.status(409).json({ detail: "You have already applied to this role." });
    }

    const cand = await User.findById(uid).lean();
    const cSkills = await UserSkill.find({ user_id: uid }).lean();
    const jSkills = await JobSkill.find({ job_id: jobDoc._id }).lean();
    const match = computeJobMatch(cand, cSkills, jobDoc, jSkills);

    let verified_score = null;
    const ch = await Challenge.findOne({ domain: jobDoc.challenge_domain }).select("_id").lean();
    if (ch) {
      const bestAtt = await ChallengeAttempt.findOne({ user_id: uid, challenge_id: ch._id })
        .sort({ score_pct: -1 })
        .lean();
      if (bestAtt) verified_score = bestAtt.score_pct;
    }

    const blind_code = `JC-${Math.floor(300 + Math.random() * 700)}`;
    const now = new Date();
    const appDoc = await Application.create({
      job_id: jobDoc._id,
      candidate_id: uid,
      stage: "Applied",
      match_score: match.overall_score,
      verified_score,
      cover_note: String(cover_note).trim(),
      blind_code,
      created_at: now,
      updated_at: now,
    });

    await ApplicationEvent.create({
      application_id: appDoc._id,
      stage: "Applied",
      note: `Submitted with ${match.overall_score}% explainable match score.`,
      actor_role: "candidate",
      created_at: now,
    });

    const prepItems = generatePrepTasks(jobDoc.title, match.matched_skills, match.missing_skills);
    await PrepTask.insertMany(
      prepItems.map((pt) => ({
        application_id: appDoc._id,
        title: pt.title,
        category: pt.category,
        completed: false,
      }))
    );

    return res.status(201).json({
      id: String(appDoc._id),
      match_score: match.overall_score,
      verified_score,
      blind_code,
      message: "Application submitted! Personalized Interview Prep Kit generated.",
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ detail: "You have already applied to this role." });
    }
    return next(err);
  }
});

router.get("/applications/me", requireCandidate, async (req, res, next) => {
  try {
    const rawApps = await Application.find({ candidate_id: req.user.sub })
      .populate("job_id")
      .sort({ updated_at: -1 })
      .lean();

    const nowMs = Date.now();
    const apps = [];

    for (const r of rawApps) {
      if (!r.job_id) continue;
      const job = r.job_id;
      const events = await ApplicationEvent.find({ application_id: r._id })
        .sort({ created_at: 1 })
        .lean();
      const prep = await PrepTask.find({ application_id: r._id }).sort({ _id: 1 }).lean();
      const msgCount = await Message.countDocuments({ application_id: r._id });

      const lastMs = new Date(r.updated_at).getTime();
      const daysSince = Number(Math.max(0, (nowMs - lastMs) / (1000 * 60 * 60 * 24)).toFixed(1));
      const slaBreached =
        ["Applied", "Screening"].includes(r.stage) && daysSince > Number(job.sla_days || 4);

      apps.push({
        id: String(r._id),
        job_id: String(job._id),
        candidate_id: String(r.candidate_id),
        stage: r.stage,
        match_score: r.match_score,
        verified_score: r.verified_score,
        cover_note: r.cover_note,
        blind_code: r.blind_code,
        created_at: r.created_at,
        updated_at: r.updated_at,
        job_title: job.title,
        company_name: job.company_name,
        location: job.location,
        work_mode: job.work_mode,
        min_ctc_lpa: job.min_ctc_lpa,
        max_ctc_lpa: job.max_ctc_lpa,
        sla_days: job.sla_days,
        events: events.map((e) => ({
          stage: e.stage,
          note: e.note,
          actor_role: e.actor_role,
          created_at: e.created_at,
        })),
        prep_tasks: prep.map((p) => ({
          id: String(p._id),
          title: p.title,
          category: p.category,
          completed: Boolean(p.completed),
        })),
        message_count: msgCount,
        days_since_update: daysSince,
        sla_breached: slaBreached,
      });
    }

    return res.json({ applications: apps });
  } catch (err) {
    return next(err);
  }
});

router.post("/applications/:appId/nudge", requireCandidate, async (req, res, next) => {
  try {
    const { appId } = req.params;
    if (!isValidId(appId)) return res.status(404).json({ detail: "Application not found." });

    const appDoc = await Application.findOne({ _id: appId, candidate_id: req.user.sub });
    if (!appDoc) return res.status(404).json({ detail: "Application not found." });

    const now = new Date();
    await ApplicationEvent.create({
      application_id: appDoc._id,
      stage: appDoc.stage,
      note: "Candidate sent a polite SLA status check-in.",
      actor_role: "candidate",
      created_at: now,
    });
    await Message.create({
      application_id: appDoc._id,
      sender_id: req.user.sub,
      body: "Hi team, just checking in on my application status per the stated response SLA. Looking forward to your feedback!",
      created_at: now,
    });

    return res.json({ message: "Polite SLA check-in sent to the recruiter." });
  } catch (err) {
    return next(err);
  }
});

router.patch("/prep-tasks/:taskId", requireCandidate, async (req, res, next) => {
  try {
    const { taskId } = req.params;
    if (!isValidId(taskId)) return res.status(404).json({ detail: "Prep task not found." });

    const task = await PrepTask.findById(taskId);
    if (!task) return res.status(404).json({ detail: "Prep task not found." });

    const appDoc = await Application.findOne({
      _id: task.application_id,
      candidate_id: req.user.sub,
    }).lean();
    if (!appDoc) return res.status(404).json({ detail: "Prep task not found." });

    task.completed = Boolean(req.body?.completed);
    await task.save();
    return res.json({ id: String(task._id), completed: task.completed });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// RECRUITER PIPELINE & SERVER-SIDE BLIND SCREENING
// =========================================================

router.get("/recruiter/pipeline", requireRecruiter, async (req, res, next) => {
  try {
    const blind = String(req.query.blind || "false").toLowerCase() === "true";
    const jobIdParam = req.query.job_id;

    const jobFilter = { recruiter_id: req.user.sub };
    if (jobIdParam) {
      if (!isValidId(jobIdParam)) return res.json({ applications: [], blind_mode: blind });
      jobFilter._id = jobIdParam;
    }

    const ownedJobs = await Job.find(jobFilter).lean();
    const ownedJobIds = ownedJobs.map((j) => j._id);
    if (!ownedJobIds.length) return res.json({ applications: [], blind_mode: blind });

    const jobMap = new Map(ownedJobs.map((j) => [String(j._id), j]));
    const rawApps = await Application.find({ job_id: { $in: ownedJobIds } })
      .populate("candidate_id")
      .sort({ match_score: -1, created_at: -1 })
      .lean();

    const items = [];
    for (const r of rawApps) {
      if (!r.candidate_id) continue;
      const cand = r.candidate_id;
      const job = jobMap.get(String(r.job_id));
      const skills = await UserSkill.find({ user_id: cand._id })
        .sort({ verified: -1, proficiency: -1 })
        .lean();
      const messageCount = await Message.countDocuments({ application_id: r._id });

      items.push({
        id: String(r._id),
        job_id: String(r.job_id),
        candidate_id: blind ? "shielded" : String(cand._id),
        stage: r.stage,
        match_score: r.match_score,
        verified_score: r.verified_score,
        cover_note: r.cover_note,
        blind_code: r.blind_code,
        created_at: r.created_at,
        updated_at: r.updated_at,
        job_title: job?.title || "",
        company_name: job?.company_name || "",
        sla_days: job?.sla_days || 4,
        candidate_name: blind ? `Candidate #${r.blind_code}` : cand.name,
        candidate_email: blind ? "hidden@blind-review.local" : cand.email,
        candidate_headline: cand.headline,
        candidate_location: blind ? "Hidden (Blind Mode)" : cand.location,
        experience_years: cand.experience_years,
        expected_ctc_lpa: cand.expected_ctc_lpa,
        candidate_skills: skills.map((s) => ({
          skill_name: s.skill_name,
          proficiency: s.proficiency,
          verified: Boolean(s.verified),
          verified_score: s.verified_score,
        })),
        message_count: messageCount,
        is_blind: blind,
      });
    }

    return res.json({ applications: items, blind_mode: blind });
  } catch (err) {
    return next(err);
  }
});

router.patch("/applications/:appId/stage", requireRecruiter, async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { stage, note = "" } = req.body || {};
    if (!VALID_STAGES.includes(stage)) {
      return res.status(400).json({ detail: `Stage must be one of ${VALID_STAGES.join(", ")}.` });
    }
    if (!isValidId(appId)) return res.status(404).json({ detail: "Application not found." });

    const appDoc = await Application.findById(appId).populate("job_id", "recruiter_id");
    if (!appDoc || !appDoc.job_id) return res.status(404).json({ detail: "Application not found." });
    if (String(appDoc.job_id.recruiter_id) !== req.user.sub) {
      return res.status(403).json({ detail: "Unauthorized to update this application." });
    }

    const now = new Date();
    appDoc.stage = stage;
    appDoc.updated_at = now;
    await appDoc.save();

    await ApplicationEvent.create({
      application_id: appDoc._id,
      stage,
      note: String(note).trim() || `Moved to ${stage} stage by hiring team.`,
      actor_role: "recruiter",
      created_at: now,
    });

    return res.json({ id: String(appDoc._id), stage: appDoc.stage, updated_at: now.toISOString() });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// DIRECT MESSAGING (CANDIDATE <-> RECRUITER)
// =========================================================

async function authorizeAppAccess(appId, user) {
  if (!isValidId(appId)) return { error: { status: 404, detail: "Application not found." } };
  const appDoc = await Application.findById(appId).populate("job_id", "recruiter_id").lean();
  if (!appDoc || !appDoc.job_id) {
    return { error: { status: 404, detail: "Application not found." } };
  }
  const allowedIds = [String(appDoc.candidate_id), String(appDoc.job_id.recruiter_id)];
  if (!allowedIds.includes(user.sub)) {
    return { error: { status: 403, detail: "Not authorized to access messages for this application." } };
  }
  return { appDoc };
}

router.get("/applications/:appId/messages", requireAuth, async (req, res, next) => {
  try {
    const auth = await authorizeAppAccess(req.params.appId, req.user);
    if (auth.error) return res.status(auth.error.status).json({ detail: auth.error.detail });

    const rows = await Message.find({ application_id: req.params.appId })
      .populate("sender_id", "name role")
      .sort({ created_at: 1 })
      .lean();

    const messages = rows.map((m) => ({
      id: String(m._id),
      sender_id: String(m.sender_id?._id || m.sender_id),
      sender_name: m.sender_id?.name || "User",
      sender_role: m.sender_id?.role || "",
      body: m.body,
      created_at: m.created_at,
    }));

    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
});

router.post("/applications/:appId/messages", requireAuth, async (req, res, next) => {
  try {
    const auth = await authorizeAppAccess(req.params.appId, req.user);
    if (auth.error) return res.status(auth.error.status).json({ detail: auth.error.detail });

    const body = String(req.body?.body || "").trim();
    if (!body) return res.status(400).json({ detail: "Message body cannot be empty." });

    const msg = await Message.create({
      application_id: req.params.appId,
      sender_id: req.user.sub,
      body,
      created_at: new Date(),
    });

    return res.status(201).json({ id: String(msg._id), created_at: msg.created_at });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// SKILL GAP ROADMAP
// =========================================================

router.get("/roadmap", requireCandidate, async (req, res, next) => {
  try {
    const rows = await RoadmapItem.find({ user_id: req.user.sub })
      .populate("source_job_id", "title")
      .sort({ created_at: -1 })
      .lean();

    const order = { learning: 1, planned: 2, completed: 3 };
    rows.sort((a, b) => (order[a.status] || 9) - (order[b.status] || 9));

    const items = rows.map((r) => ({
      id: String(r._id),
      skill_name: r.skill_name,
      source_job_id: r.source_job_id ? String(r.source_job_id._id) : null,
      source_job_title: r.source_job_id?.title || null,
      status: r.status,
      est_hours: r.est_hours,
      created_at: r.created_at,
    }));

    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post("/roadmap", requireCandidate, async (req, res, next) => {
  try {
    const skill = String(req.body?.skill_name || "").trim();
    if (!skill) return res.status(400).json({ detail: "Skill name is required." });

    const sourceJobId =
      req.body?.source_job_id && isValidId(req.body.source_job_id) ? req.body.source_job_id : null;
    const hours = estimateLearningHours(skill);

    const existing = await RoadmapItem.findOne({
      user_id: req.user.sub,
      skill_name: { $regex: new RegExp(`^${escapeRegex(skill)}$`, "i") },
    }).lean();

    if (existing) {
      return res.status(201).json({
        id: String(existing._id),
        message: `${skill} is already in your Skill Roadmap.`,
      });
    }

    const item = await RoadmapItem.create({
      user_id: req.user.sub,
      skill_name: skill,
      source_job_id: sourceJobId,
      status: "planned",
      est_hours: hours,
    });

    return res.status(201).json({
      id: String(item._id),
      skill_name: item.skill_name,
      est_hours: item.est_hours,
      message: `Added ${skill} to your Skill Roadmap.`,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/roadmap/:itemId", requireCandidate, async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { status } = req.body || {};
    if (!isValidId(itemId)) return res.status(404).json({ detail: "Roadmap item not found." });
    if (!["planned", "learning", "completed"].includes(status)) {
      return res.status(400).json({ detail: "Invalid roadmap status." });
    }

    const item = await RoadmapItem.findOne({ _id: itemId, user_id: req.user.sub });
    if (!item) return res.status(404).json({ detail: "Roadmap item not found." });

    item.status = status;
    await item.save();

    if (status === "completed") {
      const hasSkill = await UserSkill.findOne({
        user_id: req.user.sub,
        skill_name: { $regex: new RegExp(`^${escapeRegex(item.skill_name)}$`, "i") },
      }).lean();
      if (!hasSkill) {
        await UserSkill.create({
          user_id: req.user.sub,
          skill_name: item.skill_name,
          proficiency: 3,
        });
      }
    }

    return res.json({ id: String(item._id), status: item.status });
  } catch (err) {
    return next(err);
  }
});

router.delete("/roadmap/:itemId", requireCandidate, async (req, res, next) => {
  try {
    const { itemId } = req.params;
    if (!isValidId(itemId)) return res.status(404).json({ detail: "Roadmap item not found." });

    const del = await RoadmapItem.deleteOne({ _id: itemId, user_id: req.user.sub });
    if (del.deletedCount === 0) return res.status(404).json({ detail: "Roadmap item not found." });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// =========================================================
// LIVE MONGODB AGGREGATION ANALYTICS
// =========================================================

router.get("/analytics/overview", async (_req, res, next) => {
  try {
    const [open_jobs, total_applications, verified_skill_badges, avgAgg, topSkillsAgg, stageAgg, modeAgg] =
      await Promise.all([
        Job.countDocuments({ status: "open" }),
        Application.countDocuments(),
        UserSkill.countDocuments({ verified: true }),
        Job.aggregate([
          { $match: { status: "open" } },
          {
            $group: {
              _id: null,
              avg_ctc: { $avg: { $divide: [{ $add: ["$min_ctc_lpa", "$max_ctc_lpa"] }, 2] } },
            },
          },
        ]),
        JobSkill.aggregate([
          {
            $group: {
              _id: "$skill_name",
              demand_count: { $sum: 1 },
              avg_weight: { $avg: "$weight" },
            },
          },
          { $sort: { demand_count: -1, avg_weight: -1 } },
          { $limit: 8 },
        ]),
        Application.aggregate([{ $group: { _id: "$stage", count: { $sum: 1 } } }]),
        Job.aggregate([
          { $match: { status: "open" } },
          { $group: { _id: "$work_mode", count: { $sum: 1 } } },
        ]),
      ]);

    const avg_market_ctc_lpa = avgAgg[0]?.avg_ctc
      ? Number(avgAgg[0].avg_ctc.toFixed(1))
      : 0;

    return res.json({
      kpis: {
        open_jobs,
        total_applications,
        verified_skill_badges,
        avg_market_ctc_lpa,
      },
      top_skills: topSkillsAgg.map((r) => ({
        skill_name: r._id,
        demand_count: r.demand_count,
        avg_weight: Number((r.avg_weight || 0).toFixed(1)),
      })),
      stage_funnel: stageAgg.map((r) => ({ stage: r._id, count: r.count })),
      work_modes: modeAgg.map((r) => ({ work_mode: r._id, count: r.count })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
