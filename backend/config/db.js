const mongoose = require("mongoose");

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/job_connect";
  mongoose.set("strictQuery", true);
  await mongoose.connect(mongoUri);
  console.log(`[MongoDB] Connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = { connectDB };
