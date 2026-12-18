import React, { useState } from "react";
import { API } from "../api";

export function AuthModal({ initialMode = "login", onClose, onAuthSuccess, onDemoLogin, toast }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [role, setRole] = useState("candidate");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const isReg = mode === "register";

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = isReg
        ? await API.register({ name, email, password, role, company_name: company })
        : await API.login(email, password);
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>
          {isReg ? "Create Job Connect Account" : "Sign In to Job Connect"}
        </h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="section-box" style={{ marginBottom: 16 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--text-muted)",
            marginBottom: 8,
          }}
        >
          INSTANT DEMO ACCESS
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onDemoLogin("candidate@jobconnect.dev", "discover")}
          >
            Demo Candidate
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onDemoLogin("recruiter@jobconnect.dev", "recruiter")}
          >
            Demo Recruiter
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {isReg && (
          <>
            <div style={{ marginBottom: 10 }}>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-grid" style={{ marginBottom: 10 }}>
              <div>
                <label className="label">Account Role</label>
                <select
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="candidate">Candidate (Job Seeker)</option>
                  <option value="recruiter">Recruiter (Hiring Team)</option>
                </select>
              </div>
              <div>
                <label className="label">Company (if Recruiter)</label>
                <input
                  className="input"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. FinStack Labs"
                />
              </div>
            </div>
          </>
        )}

        <div style={{ marginBottom: 10 }}>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Please wait..." : isReg ? "Create Account" : "Sign In"}
        </button>
      </form>

      <div style={{ textAlign: "center", marginTop: 12, fontSize: 13 }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setMode(isReg ? "login" : "register")}
        >
          {isReg ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </div>
    </div>
  );
}
