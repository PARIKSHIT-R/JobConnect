const mongoose = require("mongoose");

const questionSubSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    q: { type: String, required: true },
    options: [{ type: String, required: true }],
    answer: { type: Number, required: true },
    skill: { type: String, required: true },
  },
  { _id: false }
);

const challengeSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true, unique: true, enum: ["backend", "frontend", "data"] },
    title: { type: String, required: true },
    description: { type: String, required: true },
    duration_mins: { type: Number, default: 3 },
    questions: [questionSubSchema],
  },
  { collection: "challenges" }
);

module.exports = mongoose.model("Challenge", challengeSchema);
