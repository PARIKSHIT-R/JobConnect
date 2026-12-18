const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    recruiter_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    company_name: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, default: "Engineering" },
    location: { type: String, required: true, default: "Bengaluru, India" },
    work_mode: { type: String, required: true, enum: ["Remote", "Hybrid", "On-site"], default: "Hybrid" },
    employment_type: { type: String, default: "Full-time" },
    min_exp: { type: Number, default: 0, min: 0 },
    max_exp: { type: Number, default: 3, min: 0 },
    min_ctc_lpa: { type: Number, required: true, min: 1 },
    max_ctc_lpa: { type: Number, required: true, min: 1 },
    sla_days: { type: Number, default: 4, min: 1, max: 30 },
    description: { type: String, required: true },
    responsibilities: { type: String, default: "" },
    challenge_domain: { type: String, enum: ["backend", "frontend", "data"], default: "backend" },
    status: { type: String, enum: ["open", "paused", "closed"], default: "open", index: true },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "jobs" }
);

module.exports = mongoose.model("Job", jobSchema);
