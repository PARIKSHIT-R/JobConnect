const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

function getJwtSecret() {
  return process.env.JWT_SECRET || "job-connect-mern-secret-key-2026-vtu";
}

async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

async function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  return bcrypt.compare(password, storedHash);
}

function createAccessToken(userId, role, email) {
  return jwt.sign(
    { sub: String(userId), role, email },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function getCurrentUserOptional(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    req.user = jwt.verify(token, getJwtSecret());
  } catch (_) {
    req.user = null;
  }
  return next();
}

function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ detail: "Authentication required." });
  }
  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch (_) {
    return res.status(401).json({ detail: "Session expired or invalid. Please sign in again." });
  }
}

function requireCandidate(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.user.role !== "candidate") {
      return res.status(403).json({ detail: "Candidate access required." });
    }
    return next();
  });
}

function requireRecruiter(req, res, next) {
  return requireAuth(req, res, () => {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ detail: "Recruiter access required." });
    }
    return next();
  });
}

module.exports = {
  hashPassword,
  verifyPassword,
  createAccessToken,
  getCurrentUserOptional,
  requireAuth,
  requireCandidate,
  requireRecruiter,
};
