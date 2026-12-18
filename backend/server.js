require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");
const { seedDatabaseIfEmpty } = require("./config/seed");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Job Connect (MERN Stack)" });
});

app.use("/api", apiRoutes);

// Serve production Vite build if present
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

// Central JSON error handler
app.use((err, _req, res, _next) => {
  console.error("[API Error]", err.message);
  res.status(err.status || 500).json({ detail: err.message || "Internal server error." });
});

async function startServer() {
  await connectDB();
  await seedDatabaseIfEmpty();
  return app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Job Connect MERN] Server running at http://127.0.0.1:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to boot Job Connect backend:", err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
