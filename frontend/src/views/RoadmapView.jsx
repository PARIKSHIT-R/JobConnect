import React, { useEffect, useState } from "react";
import { API } from "../api";

export function RoadmapView({ onUserUpdated, toast }) {
  const [items, setItems] = useState([]);
  const [profile, setProfile] = useState(null);
  const [newSkill, setNewSkill] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [exp, setExp] = useState("0");
  const [ctc, setCtc] = useState("8");
  const [skillsStr, setSkillsStr] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    try {
      const [rmRes, meRes] = await Promise.all([API.getRoadmap(), API.me()]);
      setItems(rmRes.items || []);
      const u = meRes.user;
      setProfile(u);
      setHeadline(u.headline || "");
      setLocation(u.location || "");
      setExp(String(u.experience_years ?? 0));
      setCtc(String(u.expected_ctc_lpa ?? 8));
      setSkillsStr((u.skills || []).map((s) => s.skill_name).join(", "));
      onUserUpdated(u);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadAll();
  }, []);

  async function handleAddRoadmap(e) {
    e.preventDefault();
    const val = newSkill.trim();
    if (!val) return;
    try {
      const r = await API.addRoadmap(val);
      toast(r.message, "success");
      setNewSkill("");
      await loadAll();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleStatusChange(id, status) {
    try {
      await API.updateRoadmap(id, status);
      toast(
        status === "completed"
          ? "Skill completed & added to your profile!"
          : "Roadmap updated.",
        "success"
      );
      await loadAll();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleDelete(id) {
    try {
      await API.deleteRoadmap(id);
      await loadAll();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    const skills = skillsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((skill_name) => ({ skill_name, proficiency: 4 }));
    try {
      const res = await API.updateProfile({
        headline,
        location,
        experience_years: Number(exp),
        expected_ctc_lpa: Number(ctc),
        skills,
      });
      setProfile(res.user);
      onUserUpdated(res.user);
      toast("Profile updated! Your job match scores are now recalculated.", "success");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  if (loading || !profile) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
        Loading roadmap &amp; profile...
      </div>
    );
  }

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
          Skill Gap Roadmap &amp; Candidate Profile
        </h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
          Close skill gaps discovered from roles. Marking a roadmap skill{" "}
          <strong>Completed</strong> adds it straight to your profile and raises your live Match
          Scores.
        </p>
      </div>

      <div className="two-col">
        <section className="card">
          <h3 style={{ margin: "0 0 12px" }}>Your Skill Gap Roadmap ({items.length})</h3>
          <form onSubmit={handleAddRoadmap} style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              className="input"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="Add a target skill (e.g. TypeScript, Kubernetes)..."
              required
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Add
            </button>
          </form>

          {items.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13.5 }}>
              No skills in your roadmap yet. Open any job card to add missing skills automatically.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: "11px 13px",
                    border: "1px solid var(--border)",
                    borderRadius: 11,
                    background: "var(--surface-subtle)",
                  }}
                >
                  <div>
                    <strong>{it.skill_name}</strong>
                    <span className="badge badge-coral" style={{ marginLeft: 6 }}>
                      ~{it.est_hours}h
                    </span>
                    {it.source_job_title && (
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                        From: {it.source_job_title}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <select
                      className="select"
                      style={{ width: "auto", padding: "5px 8px", fontSize: 12.5 }}
                      value={it.status}
                      onChange={(e) => handleStatusChange(it.id, e.target.value)}
                    >
                      <option value="planned">Planned</option>
                      <option value="learning">Learning</option>
                      <option value="completed">Completed ✓</option>
                    </select>
                    <button
                      className="btn btn-ghost btn-sm"
                      title="Remove"
                      onClick={() => handleDelete(it.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h3 style={{ margin: "0 0 12px" }}>Candidate Profile &amp; Skills</h3>
          <form onSubmit={handleProfileSave}>
            <div style={{ marginBottom: 10 }}>
              <label className="label">Headline</label>
              <input
                className="input"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>

            <div className="form-grid" style={{ marginBottom: 10 }}>
              <div>
                <label className="label">Location</label>
                <input
                  className="input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Experience (Years)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  className="input"
                  value={exp}
                  onChange={(e) => setExp(e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label className="label">Expected CTC (₹ LPA)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                className="input"
                value={ctc}
                onChange={(e) => setCtc(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label className="label">
                Skills (comma-separated — Verified badges are preserved)
              </label>
              <input
                className="input"
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
              />
              <div className="skills-wrap" style={{ marginTop: 8 }}>
                {(profile.skills || []).map((s) => (
                  <span key={s.skill_name} className={`skill-tag ${s.verified ? "matched" : ""}`}>
                    {s.skill_name}
                    {s.verified ? " ✓ Verified" : ""}
                  </span>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
              Save Profile &amp; Recalculate Matches
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
