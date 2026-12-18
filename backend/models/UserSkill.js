const mongoose = require("mongoose");

const userSkillSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    skill_name: { type: String, required: true, trim: true },
    proficiency: { type: Number, default: 3, min: 1, max: 5 },
    verified: { type: Boolean, default: false },
    verified_score: { type: Number, default: null },
  },
  { collection: "user_skills" }
);

userSkillSchema.index({ user_id: 1, skill_name: 1 }, { unique: true });

module.exports = mongoose.model("UserSkill", userSkillSchema);
