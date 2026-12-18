const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    application_id: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 1200 },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "messages" }
);

module.exports = mongoose.model("Message", messageSchema);
