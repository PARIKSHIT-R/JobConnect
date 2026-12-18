const mongoose = require("mongoose");

const VALID_STAGES = ["Applied", "Screening", "Assessment", "Interview", "Offer", "Rejected"];

const applicationSchema = new mongoose.Schema(
  {
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    candidate_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    stage: { type: String, enum: VALID_STAGES, default: "Applied" },
    match_score: { type: Number, default: 0 },
    verified_score: { type: Number, default: null },
    cover_note: { type: String, default: "" },
    blind_code: { type: String, required: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
  },
  { collection: "applications" }
);

applicationSchema.index({ job_id: 1, candidate_id: 1 }, { unique: true });

module.exports = mongoose.model("Application", applicationSchema);
module.exports.VALID_STAGES = VALID_STAGES;
