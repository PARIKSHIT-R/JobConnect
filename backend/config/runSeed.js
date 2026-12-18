require("dotenv").config();
const mongoose = require("mongoose");
const { connectDB } = require("./db");
const { seedDatabaseIfEmpty } = require("./seed");

(async () => {
  try {
    await connectDB();
    const seeded = await seedDatabaseIfEmpty();
    console.log(seeded ? "Database seeded." : "Database already has data; skipped seeding.");
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
})();
