import React, { useEffect, useState } from "react";
import { API } from "../api";
import { formatINR } from "../utils/helpers";
import { CompanyAvatar, WorkModeBadge } from "./Badges";
import { MatchRing } from "./MatchRing";

export function JobDrawer({ jobId, user, onClose, onStartChallenge, onApplied, toast }) {
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [addedSkills, setAddedSkills] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    API.getJob(jobId)
      .then((res) => {
        if (active) setJob(res.job);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId, user]);

  async function handleAddGap(skillName) {
    try {
      const r = await API.addRoadmap(skillName, job.id);
      toast(r.message, "success");
      setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
    } catch (e) {
      toast(e.message, "error");
    }
  }

  async function handleApply() {
    setSubmitting(true);
    try {
      const r = await API.apply(job.id, coverNote);
      toast(r.message, "success");
      onClose();
      onApplied();
    } catch (e) {
      toast(e.message, "error");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: "var(--text-muted)" }}>
        Loading match intelligence...
      </div>
    );
  }
  if (error || !job) {
    return (
      <div className="card">
        <p>{error || "Could not load job details."}</p>
      </div>
    );
  }

  const m = job.match;
  const b = job.salary_benchmark || {};
  const sla = job.company_sla || {};
  const isCand = user?.role === "candidate";
  const respLines = (job.responsibilities || "").split("\n").filter(Boolean);

  return (
    <div>
      <div className="drawer-header">
        <div className="company-identity">
          <CompanyAvatar name={job.company_name} />
          <div>
            <div className="company-row">
              {job.company_name} · {job.department}
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{job.title}</h2>
            <div className="meta-row" style={{ marginTop: 8 }}>
              <WorkModeBadge mode={job.work_mode} />
              <span className="meta-item">{job.location}</span>
              <span className="meta-item">
                {job.min_exp}–{job.max_exp} yrs
              </span>
              <span className="badge badge-teal">
                SLA: {job.sla_days}d · {sla.response_rate_pct}% reply
              </span>
            </div>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="section-box">
        <h4>Salary Transparency &amp; In-Hand Estimator</h4>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div style={{ fontSize: 21, fontWeight: 800 }}>
            ₹{job.min_ctc_lpa} – {job.max_ctc_lpa} LPA
          </div>
          <span
            className={`badge ${b.vs_market_pct >= 0 ? "badge-success" : "badge-neutral"}`}
          >
            {b.vs_market_pct >= 0 ? "▲ +" : ""}
            {b.vs_market_pct}% vs platform median (₹{b.platform_median_lpa} LPA)
          </span>
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
          Estimated monthly take-home:{" "}
          <strong>
            {formatINR(b.est_monthly_inhand_min)} – {formatINR(b.est_monthly_inhand_max)} / mo
          </strong>{" "}
          (approx. after standard PF &amp; tax deductions).
        </p>
      </div>

      {m && (
        <>
          <div className="section-box">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <div>
                <h4 style={{ margin: 0 }}>Explainable Match Breakdown</h4>
                <span
                  className={`badge ${m.overall_score >= 80 ? "badge-success" : "badge-violet"}`}
                  style={{ marginTop: 4 }}
                >
                  {m.tier}
                </span>
              </div>
              <MatchRing score={m.overall_score} />
            </div>

            <div className="bar-row">
              <div className="bar-head">
                <span>Core Skills &amp; Verified Proof (65% wt)</span>
                <span>{m.breakdown.skills}%</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${m.breakdown.skills}%`,
                    background: "linear-gradient(90deg,#059669,#14b8a6)",
                  }}
                />
              </div>
            </div>

            <div className="bar-row">
              <div className="bar-head">
                <span>Experience Alignment (20% wt)</span>
                <span>{m.breakdown.experience}%</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${m.breakdown.experience}%`,
                    background: "linear-gradient(90deg,#4f46e5,#8b5cf6)",
                  }}
                />
              </div>
            </div>

            <div className="bar-row" style={{ marginBottom: 0 }}>
              <div className="bar-head">
                <span>Location, Mode &amp; CTC Fit (15% wt)</span>
                <span>{m.breakdown.logistics_fit}%</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${m.breakdown.logistics_fit}%`,
                    background: "linear-gradient(90deg,#0284c7,#06b6d4)",
                  }}
                />
              </div>
            </div>
          </div>

          {m.missing_skills.length > 0 ? (
            <div className="section-box" style={{ borderColor: "var(--coral-border)" }}>
              <h4 style={{ color: "var(--coral-text)" }}>
                Skill Gap Bridge (~{m.total_gap_hours} hrs to close)
              </h4>
              <p style={{ fontSize: 12.5, color: "var(--text-secondary)", margin: "0 0 10px" }}>
                Add missing skills to your Roadmap. Marking them complete automatically boosts your
                match score.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {m.missing_skills.map((ms) => (
                  <div
                    key={ms.skill_name}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "var(--surface)",
                      padding: "8px 11px",
                      borderRadius: 9,
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <strong>{ms.skill_name}</strong>
                      <span style={{ fontSize: 12, color: "var(--text-muted)", marginLeft: 6 }}>
                        ~{ms.est_hours}h · {ms.is_mandatory ? "Required" : "Nice to have"}
                      </span>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      disabled={Boolean(addedSkills[ms.skill_name])}
                      onClick={() => handleAddGap(ms.skill_name)}
                    >
                      {addedSkills[ms.skill_name] ? "Added ✓" : "+ Roadmap"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="section-box"
              style={{
                borderColor: "var(--success-border)",
                background: "var(--success-soft)",
              }}
            >
              <strong style={{ color: "var(--success)" }}>Zero Skill Gaps!</strong> You match every
              listed skill for this role.
            </div>
          )}
        </>
      )}

      {job.challenge && (
        <div
          className="section-box"
          style={{ borderColor: "var(--violet-border)", background: "var(--violet-soft)" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h4 style={{ margin: "0 0 3px", color: "var(--violet-text)" }}>
                ⚡ 3-Min Micro-Skill Proof: {job.challenge.title}
              </h4>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)" }}>
                {job.challenge.description}
              </p>
            </div>
            {job.user_challenge_score !== null ? (
              <span className="badge badge-success">Verified: {job.user_challenge_score}%</span>
            ) : isCand ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onStartChallenge(job.challenge.domain, job.id)}
              >
                Take 3-Min Proof
              </button>
            ) : (
              <span className="badge badge-neutral">Candidate Feature</span>
            )}
          </div>
        </div>
      )}

      {!isCand ? (
        <div className="section-box">
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
            Switch to <strong>Candidate</strong> in the sidebar to apply, take the 3-Min Skill
            Proof, and get your Interview Prep Kit.
          </p>
        </div>
      ) : job.has_applied ? (
        <div
          className="section-box"
          style={{ background: "var(--success-soft)", borderColor: "var(--success-border)" }}
        >
          <strong style={{ color: "var(--success)" }}>Already Applied!</strong> Track live pipeline
          stages, SLA status, and your Interview Prep Kit in{" "}
          <strong>Applications &amp; Prep</strong>.
        </div>
      ) : (
        <div className="section-box">
          <h4>Submit Verified Application</h4>
          <label className="label" htmlFor="apply-note">
            Short Note to Hiring Team (Optional)
          </label>
          <textarea
            id="apply-note"
            className="textarea"
            value={coverNote}
            onChange={(e) => setCoverNote(e.target.value)}
            placeholder="Highlight a project or architecture decision relevant to this role..."
          />
          <button
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 10 }}
            disabled={submitting}
            onClick={handleApply}
          >
            {submitting
              ? "Submitting..."
              : `Apply with ${m?.overall_score || 0}% Match Profile`}
          </button>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <h4 style={{ margin: "0 0 6px" }}>About the Role</h4>
        <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--text-secondary)" }}>
          {job.description}
        </p>
        <h4 style={{ margin: "0 0 6px" }}>Key Responsibilities</h4>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--text-secondary)" }}>
          {respLines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
