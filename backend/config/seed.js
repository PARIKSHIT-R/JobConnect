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
const { hashPassword } = require("../middleware/auth");

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function seedDatabaseIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return false;

  console.log("[Seed] Seeding Job Connect MongoDB collections with MERN demo data...");
  const demoHash = await hashPassword("demo123");

  const [aarav, priya, rohan, sneha, karthik] = await User.insertMany([
    {
      name: "Aarav Sharma",
      email: "candidate@jobconnect.dev",
      password_hash: demoHash,
      role: "candidate",
      headline: "Full-Stack MERN Engineer (MongoDB, Express.js, React, Node.js)",
      location: "Bengaluru, India",
      experience_years: 1.5,
      expected_ctc_lpa: 12.0,
      bio: "Final-year CS engineering graduate passionate about scalable Node.js APIs, MongoDB data modeling, and responsive React interfaces.",
      created_at: daysAgo(20),
    },
    {
      name: "Priya Nair",
      email: "recruiter@jobconnect.dev",
      password_hash: demoHash,
      role: "recruiter",
      headline: "Lead Technical Recruiter",
      location: "Bengaluru, India",
      experience_years: 6.0,
      expected_ctc_lpa: 0,
      company_name: "FinStack Labs",
      company_size: "201-500 employees",
      bio: "Hiring product-minded MERN and full-stack engineers for our core payments, risk, and developer platform teams in Bengaluru.",
      created_at: daysAgo(30),
    },
    {
      name: "Rohan Kulkarni",
      email: "rohan.k@cloudscale.dev",
      password_hash: demoHash,
      role: "recruiter",
      headline: "Engineering Manager",
      location: "Hyderabad, India",
      experience_years: 8.0,
      expected_ctc_lpa: 0,
      company_name: "CloudScale AI",
      company_size: "51-200 employees",
      bio: "Building distributed Node.js orchestration pipelines and real-time React observability dashboards.",
      created_at: daysAgo(28),
    },
    {
      name: "Sneha Reddy",
      email: "sneha.r@jobconnect.dev",
      password_hash: demoHash,
      role: "candidate",
      headline: "Backend & Data Engineer (Node.js, MongoDB, Docker)",
      location: "Hyderabad, India",
      experience_years: 2.5,
      expected_ctc_lpa: 15.0,
      bio: "Focused on distributed Express microservices, MongoDB aggregation pipelines, and containerized deployments.",
      created_at: daysAgo(18),
    },
    {
      name: "Karthik Menon",
      email: "karthik.m@jobconnect.dev",
      password_hash: demoHash,
      role: "candidate",
      headline: "Frontend Product Engineer (React, TypeScript, CSS)",
      location: "Pune, India",
      experience_years: 2.0,
      expected_ctc_lpa: 13.5,
      bio: "Design-systems enthusiast building accessible, high-performance React & Vite web applications.",
      created_at: daysAgo(15),
    },
  ]);

  await UserSkill.insertMany([
    { user_id: aarav._id, skill_name: "Node.js", proficiency: 4, verified: true, verified_score: 100 },
    { user_id: aarav._id, skill_name: "Express.js", proficiency: 4, verified: true, verified_score: 100 },
    { user_id: aarav._id, skill_name: "MongoDB", proficiency: 4, verified: false, verified_score: null },
    { user_id: aarav._id, skill_name: "JavaScript", proficiency: 4, verified: false, verified_score: null },
    { user_id: aarav._id, skill_name: "React", proficiency: 4, verified: false, verified_score: null },
    { user_id: aarav._id, skill_name: "Docker", proficiency: 3, verified: false, verified_score: null },
    { user_id: aarav._id, skill_name: "Git", proficiency: 4, verified: false, verified_score: null },

    { user_id: sneha._id, skill_name: "Node.js", proficiency: 5, verified: true, verified_score: 100 },
    { user_id: sneha._id, skill_name: "Express.js", proficiency: 4, verified: true, verified_score: 100 },
    { user_id: sneha._id, skill_name: "MongoDB", proficiency: 5, verified: true, verified_score: 100 },
    { user_id: sneha._id, skill_name: "Data Modeling", proficiency: 5, verified: true, verified_score: 100 },
    { user_id: sneha._id, skill_name: "Docker", proficiency: 4, verified: false, verified_score: null },
    { user_id: sneha._id, skill_name: "Redis", proficiency: 3, verified: false, verified_score: null },

    { user_id: karthik._id, skill_name: "JavaScript", proficiency: 5, verified: true, verified_score: 100 },
    { user_id: karthik._id, skill_name: "React", proficiency: 5, verified: true, verified_score: 100 },
    { user_id: karthik._id, skill_name: "TypeScript", proficiency: 4, verified: true, verified_score: 67 },
    { user_id: karthik._id, skill_name: "CSS", proficiency: 5, verified: false, verified_score: null },
    { user_id: karthik._id, skill_name: "Node.js", proficiency: 3, verified: false, verified_score: null },
  ]);

  const [backendCh] = await Challenge.insertMany([
    {
      domain: "backend",
      title: "Node.js & Express API Architecture Sprint",
      description: "3-question proof-of-skill check covering REST semantics, MongoDB indexing, and JWT auth security.",
      duration_mins: 3,
      questions: [
        {
          id: 1,
          q: "Which HTTP status code best represents a failed unique index constraint when creating a duplicate resource in Express?",
          options: ["200 OK", "401 Unauthorized", "409 Conflict", "502 Bad Gateway"],
          answer: 2,
          skill: "Express.js",
        },
        {
          id: 2,
          q: "Why should passwords be hashed with bcrypt + per-user salt instead of plain SHA-256 in Node.js?",
          options: [
            "SHA-256 cannot hash strings longer than 32 characters",
            "Salting defeats rainbow tables and adaptive cost factors slow brute-force attacks",
            "bcrypt makes passwords reversible for admin recovery",
            "MongoDB only accepts bcrypt-formatted strings",
          ],
          answer: 1,
          skill: "Node.js",
        },
        {
          id: 3,
          q: "When does a compound MongoDB index on { job_id: 1, candidate_id: 1 } provide the biggest speedup?",
          options: [
            "Filtering by job_id alone or both job_id and candidate_id",
            "Running unanchored regex searches on job descriptions",
            "Inserting documents into an empty collection",
            "Replacing Mongoose schema validation",
          ],
          answer: 0,
          skill: "MongoDB",
        },
      ],
    },
    {
      domain: "frontend",
      title: "Modern React & UI Engineering Sprint",
      description: "3-question check on React reconciliation, browser rendering performance, and state updates.",
      duration_mins: 3,
      questions: [
        {
          id: 1,
          q: "Which CSS property changes trigger only compositing (avoiding layout reflow) for smooth 60fps animations?",
          options: ["width and height", "top and left", "transform and opacity", "margin and padding"],
          answer: 2,
          skill: "CSS",
        },
        {
          id: 2,
          q: "What is the primary purpose of debouncing a live search input connected to an Express API?",
          options: [
            "Encrypt the query string before sending",
            "Delay firing requests until the user pauses typing, reducing redundant network calls",
            "Cache MongoDB collections inside localStorage",
            "Prevent CSS transitions from firing",
          ],
          answer: 1,
          skill: "JavaScript",
        },
        {
          id: 3,
          q: "In React, why should rendered list items use stable unique IDs as keys rather than array indices?",
          options: [
            "Indices are not valid integers in JSX",
            "Stable IDs prevent mismatched DOM/state reuse when items are reordered or filtered",
            "Array indices break CSS Grid layouts",
            "Keys are sent automatically as HTTP headers",
          ],
          answer: 1,
          skill: "React",
        },
      ],
    },
    {
      domain: "data",
      title: "MongoDB, Data Modeling & Aggregation Sprint",
      description: "3-question check on schema normalization, aggregation pipelines, and document indexing.",
      duration_mins: 3,
      questions: [
        {
          id: 1,
          q: "Which MongoDB aggregation stage groups documents by a key and computes counts or averages?",
          options: ["$project", "$group", "$unwind", "$limit"],
          answer: 1,
          skill: "MongoDB",
        },
        {
          id: 2,
          q: "When should you reference documents across collections (e.g. Applications -> Jobs) instead of embedding everything in one document?",
          options: [
            "When related sub-items grow unboundedly or are queried and updated independently",
            "Only when storing fewer than two fields",
            "Because MongoDB cannot store nested arrays",
            "To disable Mongoose schema validation",
          ],
          answer: 0,
          skill: "Data Modeling",
        },
        {
          id: 3,
          q: "What does calling .lean() on a Mongoose read query achieve?",
          options: [
            "Deletes unused fields from MongoDB",
            "Returns plain JavaScript objects without full Mongoose document hydration for faster reads",
            "Automatically creates a compound index",
            "Disables TLS encryption",
          ],
          answer: 1,
          skill: "Mongoose",
        },
      ],
    },
  ]);

  const jobsInput = [
    {
      doc: {
        recruiter_id: priya._id,
        company_name: "FinStack Labs",
        title: "Full-Stack MERN Software Engineer",
        department: "Core Platform",
        location: "Bengaluru, India",
        work_mode: "Hybrid",
        employment_type: "Full-time",
        min_exp: 0.5,
        max_exp: 3.0,
        min_ctc_lpa: 12.0,
        max_ctc_lpa: 18.0,
        sla_days: 4,
        description: "Join FinStack's Core Platform squad building real-time merchant onboarding, Express risk APIs, and internal React dashboards used across India.",
        responsibilities: "Design clean Express.js REST endpoints with MongoDB & Mongoose persistence\nBuild responsive, accessible React + Vite workflows\nWrite automated integration tests and participate in peer code reviews\nCollaborate directly with product designers on zero-latency UI polish",
        challenge_domain: "backend",
        status: "open",
        created_at: daysAgo(6),
      },
      skills: [
        { skill_name: "Node.js", weight: 3, is_mandatory: true },
        { skill_name: "Express.js", weight: 3, is_mandatory: true },
        { skill_name: "MongoDB", weight: 3, is_mandatory: true },
        { skill_name: "React", weight: 2, is_mandatory: true },
        { skill_name: "Docker", weight: 2, is_mandatory: false },
        { skill_name: "Redis", weight: 1, is_mandatory: false },
      ],
    },
    {
      doc: {
        recruiter_id: priya._id,
        company_name: "FinStack Labs",
        title: "Frontend Product Engineer (React)",
        department: "Design Systems",
        location: "Bengaluru, India",
        work_mode: "Hybrid",
        employment_type: "Full-time",
        min_exp: 1.0,
        max_exp: 3.5,
        min_ctc_lpa: 11.0,
        max_ctc_lpa: 16.5,
        sla_days: 3,
        description: "Craft ultra-clean, high-trust financial interfaces and reusable React component primitives that power FinStack's merchant console.",
        responsibilities: "Architect modular React components with accessible keyboard navigation\nOptimize Core Web Vitals and client-side state updates\nPartner with Node.js backend engineers on clean REST API contracts",
        challenge_domain: "frontend",
        status: "open",
        created_at: daysAgo(5),
      },
      skills: [
        { skill_name: "JavaScript", weight: 3, is_mandatory: true },
        { skill_name: "React", weight: 3, is_mandatory: true },
        { skill_name: "TypeScript", weight: 3, is_mandatory: true },
        { skill_name: "CSS", weight: 2, is_mandatory: true },
        { skill_name: "Git", weight: 1, is_mandatory: false },
      ],
    },
    {
      doc: {
        recruiter_id: rohan._id,
        company_name: "CloudScale AI",
        title: "Backend Node.js & API Systems Engineer",
        department: "Platform Infrastructure",
        location: "Hyderabad, India",
        work_mode: "Remote",
        employment_type: "Full-time",
        min_exp: 1.0,
        max_exp: 4.0,
        min_ctc_lpa: 14.0,
        max_ctc_lpa: 22.0,
        sla_days: 5,
        description: "Build high-throughput orchestration APIs, job queues, and telemetry pipelines powering enterprise developer platforms.",
        responsibilities: "Build resilient Node.js microservices with Express and async workers\nOptimize MongoDB schemas, compound indexes, and aggregation pipelines\nContainerize services with Docker and monitor latency SLAs",
        challenge_domain: "backend",
        status: "open",
        created_at: daysAgo(4),
      },
      skills: [
        { skill_name: "Node.js", weight: 3, is_mandatory: true },
        { skill_name: "Express.js", weight: 3, is_mandatory: true },
        { skill_name: "MongoDB", weight: 3, is_mandatory: true },
        { skill_name: "Docker", weight: 3, is_mandatory: true },
        { skill_name: "Redis", weight: 2, is_mandatory: false },
        { skill_name: "Kubernetes", weight: 1, is_mandatory: false },
      ],
    },
    {
      doc: {
        recruiter_id: rohan._id,
        company_name: "CloudScale AI",
        title: "Data & MongoDB Analytics Engineer",
        department: "Platform Intelligence",
        location: "Bengaluru, India",
        work_mode: "Remote",
        employment_type: "Full-time",
        min_exp: 0.0,
        max_exp: 2.5,
        min_ctc_lpa: 10.0,
        max_ctc_lpa: 15.0,
        sla_days: 4,
        description: "Transform raw product telemetry into clean MongoDB aggregation pipelines, anomaly alerts, and customer-facing usage dashboards.",
        responsibilities: "Design normalized MongoDB schemas and automated ETL Node.js workers\nWrite high-performance aggregation pipelines and cohort reports\nBuild JavaScript validation scripts to guarantee telemetry freshness",
        challenge_domain: "data",
        status: "open",
        created_at: daysAgo(3),
      },
      skills: [
        { skill_name: "MongoDB", weight: 3, is_mandatory: true },
        { skill_name: "Node.js", weight: 3, is_mandatory: true },
        { skill_name: "Data Modeling", weight: 2, is_mandatory: true },
        { skill_name: "Mongoose", weight: 2, is_mandatory: false },
        { skill_name: "Git", weight: 1, is_mandatory: false },
      ],
    },
    {
      doc: {
        recruiter_id: priya._id,
        company_name: "FinStack Labs",
        title: "Associate MERN Developer (Fresher Friendly)",
        department: "Growth Engineering",
        location: "Bengaluru, India",
        work_mode: "On-site",
        employment_type: "Full-time",
        min_exp: 0.0,
        max_exp: 1.5,
        min_ctc_lpa: 8.5,
        max_ctc_lpa: 12.5,
        sla_days: 3,
        description: "Ideal for final-year CS graduates and early-career builders who love shipping end-to-end features across React, Express, and MongoDB.",
        responsibilities: "Ship weekly full-stack product experiments from spec to production\nMaintain clean Express REST endpoints and Mongoose models\nPair with senior engineers on system design and debugging",
        challenge_domain: "backend",
        status: "open",
        created_at: daysAgo(2),
      },
      skills: [
        { skill_name: "JavaScript", weight: 3, is_mandatory: true },
        { skill_name: "React", weight: 3, is_mandatory: true },
        { skill_name: "Node.js", weight: 3, is_mandatory: true },
        { skill_name: "MongoDB", weight: 2, is_mandatory: true },
        { skill_name: "Express.js", weight: 2, is_mandatory: false },
      ],
    },
    {
      doc: {
        recruiter_id: rohan._id,
        company_name: "CloudScale AI",
        title: "Full-Stack TypeScript & Node Engineer",
        department: "Developer Console",
        location: "Pune, India",
        work_mode: "Hybrid",
        employment_type: "Full-time",
        min_exp: 1.5,
        max_exp: 4.0,
        min_ctc_lpa: 13.0,
        max_ctc_lpa: 19.5,
        sla_days: 6,
        description: "Own the developer portal, interactive API playground, and billing workspace for thousands of engineering teams.",
        responsibilities: "Build interactive single-page web apps in React and TypeScript\nDesign Node.js / Express backend services with clean error handling\nImprove observability and developer onboarding conversion",
        challenge_domain: "frontend",
        status: "open",
        created_at: daysAgo(1),
      },
      skills: [
        { skill_name: "TypeScript", weight: 3, is_mandatory: true },
        { skill_name: "React", weight: 3, is_mandatory: true },
        { skill_name: "Node.js", weight: 3, is_mandatory: true },
        { skill_name: "MongoDB", weight: 2, is_mandatory: true },
        { skill_name: "Docker", weight: 2, is_mandatory: false },
      ],
    },
  ];

  const createdJobs = [];
  for (const item of jobsInput) {
    const job = await Job.create(item.doc);
    createdJobs.push(job);
    await JobSkill.insertMany(item.skills.map((s) => ({ ...s, job_id: job._id })));
  }

  await ChallengeAttempt.create({
    user_id: aarav._id,
    challenge_id: backendCh._id,
    score_pct: 100,
    passed: true,
    completed_at: daysAgo(4),
  });

  const app1 = await Application.create({
    job_id: createdJobs[0]._id,
    candidate_id: aarav._id,
    stage: "Screening",
    match_score: 88,
    verified_score: 100,
    cover_note:
      "Excited about FinStack's Core Platform — I built Job Connect on the full MERN stack (MongoDB, Express, React, Node.js) with explainable skill matching.",
    blind_code: "JC-101",
    created_at: daysAgo(3),
    updated_at: daysAgo(1.5),
  });

  const app2 = await Application.create({
    job_id: createdJobs[0]._id,
    candidate_id: sneha._id,
    stage: "Interview",
    match_score: 84,
    verified_score: 100,
    cover_note: "2.5 years building Node.js + MongoDB microservices and containerized Express backends.",
    blind_code: "JC-104",
    created_at: daysAgo(4),
    updated_at: daysAgo(1.0),
  });

  const app3 = await Application.create({
    job_id: createdJobs[1]._id,
    candidate_id: karthik._id,
    stage: "Assessment",
    match_score: 94,
    verified_score: 100,
    cover_note: "Design systems & React specialist focused on zero-layout-shift UI.",
    blind_code: "JC-205",
    created_at: daysAgo(2.5),
    updated_at: daysAgo(1.2),
  });

  await ApplicationEvent.insertMany([
    { application_id: app1._id, stage: "Applied", note: "Application submitted with verified skill profile.", actor_role: "candidate", created_at: daysAgo(3) },
    { application_id: app1._id, stage: "Screening", note: "Moved to Screening stage by hiring team.", actor_role: "recruiter", created_at: daysAgo(1.5) },
    { application_id: app2._id, stage: "Applied", note: "Application submitted with verified skill profile.", actor_role: "candidate", created_at: daysAgo(4) },
    { application_id: app2._id, stage: "Interview", note: "Moved to Interview stage by hiring team.", actor_role: "recruiter", created_at: daysAgo(1.0) },
    { application_id: app3._id, stage: "Applied", note: "Application submitted with verified skill profile.", actor_role: "candidate", created_at: daysAgo(2.5) },
    { application_id: app3._id, stage: "Assessment", note: "Moved to Assessment stage by hiring team.", actor_role: "recruiter", created_at: daysAgo(1.2) },
  ]);

  await Message.insertMany([
    {
      application_id: app1._id,
      sender_id: priya._id,
      body: "Hi Aarav! Your Node.js & Express Sprint score (100%) and 88% skill match stood out in our Blind Screening review. Are you free this week for a 20-minute architecture chat?",
      created_at: daysAgo(1.4),
    },
    {
      application_id: app1._id,
      sender_id: aarav._id,
      body: "Hi Priya, thank you! I'm available tomorrow afternoon or Friday morning. Looking forward to discussing FinStack's Core Platform.",
      created_at: daysAgo(1.1),
    },
  ]);

  await PrepTask.insertMany([
    { application_id: app1._id, title: "Review Express.js middleware chaining & async error handling", category: "Core Skill", completed: true },
    { application_id: app1._id, title: "Practice MongoDB compound indexing & aggregation optimization (explain)", category: "Core Skill", completed: false },
    { application_id: app1._id, title: "Bridge Skill Gap: Learn Redis caching patterns & TTL eviction", category: "Skill Gap", completed: false },
    { application_id: app1._id, title: "Prepare 2-minute walkthrough of your best MERN stack project", category: "System Design", completed: false },
  ]);

  await RoadmapItem.create({
    user_id: aarav._id,
    skill_name: "Redis",
    source_job_id: createdJobs[0]._id,
    status: "learning",
    est_hours: 8,
    created_at: daysAgo(2),
  });

  console.log("[Seed] Demo data seeded successfully.");
  return true;
}

module.exports = { seedDatabaseIfEmpty };
