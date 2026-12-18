const mongoose = require("mongoose");

const jobSkillSchema = new mongoose.Schema(
  {
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    skill_name: { type: String, required: true, trim: true },
    weight: { type: Number, default: 2, min: 1, max: 3 },
    is_mandatory: { type: Boolean, default: true },
  },
  { collection: "job_skills" }
);

module.exports = mongoose.model("JobSkill", jobSkillSchema);
