import React, { useState } from "react";
import { API } from "../api";

export function PostJobModal({ onClose, onPublished, toast }) {
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("Engineering");
  const [location, setLocation] = useState("Bengaluru, India");
  const [workMode, setWorkMode] = useState("Hybrid");
  const [challengeDomain, setChallengeDomain] = useState("backend");
  const [minCtc, setMinCtc] = useState("10");
  const [maxCtc, setMaxCtc] = useState("16");
  const [minExp, setMinExp] = useState("0");
  const [maxExp, setMaxExp] = useState("3");
  const [slaDays, setSlaDays] = useState("4");
  const [skillsText, setSkillsText] = useState("Node.js, Express.js, MongoDB, React");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((skill_name, i) => ({
        skill_name,
        weight: i < 3 ? 3 : 2,
        is_mandatory: i < 3,
      }));

    setBusy(true);
    try {
      await API.createJob({
        title,
        department,
        location,
        work_mode: workMode,
        min_exp: Number(minExp),
        max_exp: Number(maxExp),
        min_ctc_lpa: Number(minCtc),
        max_ctc_lpa: Number(maxCtc),
        sla_days: Number(slaDays),
        challenge_domain: challengeDomain,
        description,
        responsibilities:
          "Design and ship production MERN features\nCollaborate with engineering & product teammates\nMaintain clean, tested code",
        skills,
      });
      toast("Role published with Explainable Matching enabled!", "success");
      onPublished();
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
        <h2 style={{ margin: 0, fontSize: 20 }}>Publish a Transparent Role</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 10 }}>
          <label className="label">Job Title</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="e.g. Junior Full-Stack MERN Engineer"
          />
        </div>

        <div className="form-grid" style={{ marginBottom: 10 }}>
          <div>
            <label className="label">Department</label>
            <input
              className="input"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Location</label>
            <input
              className="input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: 10 }}>
          <div>
            <label className="label">Work Mode</label>
            <select
              className="select"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
            >
              <option value="Hybrid">Hybrid</option>
              <option value="Remote">Remote</option>
              <option value="On-site">On-site</option>
            </select>
          </div>
          <div>
            <label className="label">3-Min Skill Proof Track</label>
            <select
              className="select"
              value={challengeDomain}
              onChange={(e) => setChallengeDomain(e.target.value)}
            >
              <option value="backend">Node.js &amp; Express APIs</option>
              <option value="frontend">Modern React Frontend</option>
              <option value="data">MongoDB &amp; Data Modeling</option>
            </select>
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: 10 }}>
          <div>
            <label className="label">Min CTC (₹ LPA)</label>
            <input
              type="number"
              step="0.5"
              className="input"
              value={minCtc}
              onChange={(e) => setMinCtc(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Max CTC (₹ LPA)</label>
            <input
              type="number"
              step="0.5"
              className="input"
              value={maxCtc}
              onChange={(e) => setMaxCtc(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid" style={{ marginBottom: 10 }}>
          <div>
            <label className="label">Experience Range (Min - Max Yrs)</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                type="number"
                step="0.5"
                className="input"
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                required
              />
              <input
                type="number"
                step="0.5"
                className="input"
                value={maxExp}
                onChange={(e) => setMaxExp(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Response SLA Promise (Days)</label>
            <input
              type="number"
              min="1"
              max="21"
              className="input"
              value={slaDays}
              onChange={(e) => setSlaDays(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ marginBottom: 10 }}>
          <label className="label">Required Skills (comma-separated)</label>
          <input
            className="input"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            required
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="label">Role Summary</label>
          <textarea
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="Describe what the engineer will build in their first 90 days..."
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
          {busy ? "Publishing..." : "Publish Role"}
        </button>
      </form>
    </div>
  );
}
