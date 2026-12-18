const mongoose = require("mongoose");

const roadmapItemSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    skill_name: { type: String, required: true, trim: true },
    source_job_id: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: null },
    status: { type: String, enum: ["planned", "learning", "completed"], default: "planned" },
    est_hours: { type: Number, default: 12 },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "roadmap_items" }
);

roadmapItemSchema.index({ user_id: 1, skill_name: 1 }, { unique: true });

module.exports = mongoose.model("RoadmapItem", roadmapItemSchema);
