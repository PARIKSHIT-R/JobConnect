const mongoose = require("mongoose");

const prepTaskSchema = new mongoose.Schema(
  {
    application_id: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  { collection: "prep_tasks" }
);

module.exports = mongoose.model("PrepTask", prepTaskSchema);
