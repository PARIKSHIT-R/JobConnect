const mongoose = require("mongoose");

const applicationEventSchema = new mongoose.Schema(
  {
    application_id: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    stage: { type: String, required: true },
    note: { type: String, required: true },
    actor_role: { type: String, required: true },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "application_events" }
);

module.exports = mongoose.model("ApplicationEvent", applicationEventSchema);
