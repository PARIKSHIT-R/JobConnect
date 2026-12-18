const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, required: true, enum: ["candidate", "recruiter"] },
    headline: { type: String, default: "" },
    location: { type: String, default: "Bengaluru, India" },
    experience_years: { type: Number, default: 0, min: 0, max: 40 },
    expected_ctc_lpa: { type: Number, default: 8.0, min: 0, max: 200 },
    company_name: { type: String, default: "" },
    company_size: { type: String, default: "" },
    bio: { type: String, default: "" },
    created_at: { type: Date, default: Date.now },
  },
  { collection: "users" }
);

module.exports = mongoose.model("User", userSchema);
