const mongoose = require("mongoose");

const challengeAttemptSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    challenge_id: { type: mongoose.Schema.Types.ObjectId, ref: "Challenge", required: true, index: true },
    score_pct: { type: Number, required: true },
    passed: { type: Boolean, default: false },
    completed_at: { type: Date, default: Date.now },
  },
  { collection: "challenge_attempts" }
);

module.exports = mongoose.model("ChallengeAttempt", challengeAttemptSchema);
