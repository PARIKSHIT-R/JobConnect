import React, { useEffect, useState } from "react";
import { API } from "../api";
import { MatchRing } from "../components/MatchRing";

export function RecruiterView({ user, refreshKey, onOpenPostJob, onOpenChat, toast }) {
  const [blindMode, setBlindMode] = useState(false);
  const [jobFilter, setJobFilter] = useState("");
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadStudio(b = blindMode, jf = jobFilter) {
    try {
      const [pipeRes, jobsRes] = await Promise.all([
        API.recruiterPipeline(b, jf),
        API.listRecruiterJobs(),
      ]);
      setApplications(pipeRes.applications || []);
      setJobs(jobsRes.jobs || []);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadStudio(blindMode, jobFilter);
  }, [blindMode, jobFilter, refreshKey]);

  function handleToggleBlind() {
    const next = !blindMode;
    setBlindMode(next);
    toast(
      next
        ? "Blind Screening ON — PII masked server-side."
        : "Blind Screening OFF — Full profiles revealed."
    );
  }

  async function handleStageChange(appId, stage) {
    try {
      await API.updateStage(appId, stage);
      toast(`Candidate moved to ${stage}`, "success");
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, stage } : a))
      );
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleToggleJobStatus(jobId, nextStatus) {
    try {
      await API.updateJobStatus(jobId, nextStatus);
      toast(`Role marked ${nextStatus}.`, "success");
      await loadStudio();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
        Loading recruiter studio...
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            Recruiter Studio — {user?.company_name || "Hiring Workspace"}
          </h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
            Merit-ranked candidate pipeline with server-side Blind Screening, verified skill
            proofs, and transparent SLA tracking.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onOpenPostJob}>
          + Publish New Role
        </button>
      </div>

      <div className="blind-banner">
        <div>
          <strong style={{ fontSize: 16 }}>🛡 Bias-Free Blind Screening Mode</strong>
          <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 3 }}>
            When ON, candidate names, emails, and locations are stripped server-side so you
            shortlist strictly by Match Score &amp; Verified Skills.
          </div>
        </div>
        <div
          className="switch-wrap"
          role="switch"
          aria-checked={blindMode}
          onClick={handleToggleBlind}
        >
          <div className={`toggle-track ${blindMode ? "on" : ""}`}>
            <div className="toggle-thumb" />
          </div>
          <span>{blindMode ? "Blind Mode ON" : "Blind Mode OFF"}</span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <h3 style={{ margin: 0 }}>Applicant Pipeline ({applications.length})</h3>
        <select
          className="select"
          style={{ width: "auto" }}
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
        >
          <option value="">All My Roles ({jobs.length})</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title} ({j.applicant_count})
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 28 }}>
        {applications.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 34, color: "var(--text-muted)" }}>
            No applicants for this filter yet.
          </div>
        ) : (
          applications.map((a) => (
            <article key={a.id} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <MatchRing score={a.match_score} />
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 16 }}>{a.candidate_name}</strong>
                      {a.is_blind && (
                        <span className="badge badge-violet">Identity Shielded</span>
                      )}
                      {a.verified_score !== null && (
                        <span className="badge badge-success">
                          Skill Proof: {a.verified_score}%
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
                      Applied for <strong>{a.job_title}</strong> · {a.experience_years} yrs exp ·
                      Expected ₹{a.expected_ctc_lpa} LPA · {a.candidate_location}
                    </div>
                    <div className="skills-wrap" style={{ marginTop: 8 }}>
                      {(a.candidate_skills || []).slice(0, 6).map((s) => (
                        <span
                          key={s.skill_name}
                          className={`skill-tag ${s.verified ? "matched" : ""}`}
                        >
                          {s.skill_name}
                          {s.verified ? " ✓" : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <select
                    className="select"
                    style={{ width: "auto", padding: "7px 10px", fontSize: 13 }}
                    value={a.stage}
                    onChange={(e) => handleStageChange(a.id, e.target.value)}
                  >
                    {["Applied", "Screening", "Assessment", "Interview", "Offer", "Rejected"].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      )
                    )}
                  </select>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenChat(a.id, `${a.candidate_name} — ${a.job_title}`)}
                  >
                    Message ({a.message_count})
                  </button>
                </div>
              </div>

              {a.cover_note && (
                <p
                  style={{
                    margin: "12px 0 0",
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    background: "var(--surface-subtle)",
                    padding: "9px 12px",
                    borderRadius: 9,
                  }}
                >
                  “{a.cover_note}”
                </p>
              )}
            </article>
          ))
        )}
      </div>

      <h3 style={{ margin: "0 0 12px" }}>Your Published Roles</h3>
      <div className="jobs-grid">
        {jobs.map((j) => (
          <div key={j.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span
                className={`badge ${j.status === "open" ? "badge-success" : "badge-coral"}`}
              >
                {j.status.toUpperCase()}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {j.applicant_count} applicants
              </span>
            </div>
            <h4 style={{ margin: "8px 0 4px" }}>{j.title}</h4>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
              ₹{j.min_ctc_lpa}–{j.max_ctc_lpa} LPA · {j.work_mode} · {j.sla_days}d SLA
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() =>
                handleToggleJobStatus(j.id, j.status === "open" ? "paused" : "open")
              }
            >
              {j.status === "open" ? "Pause Role" : "Re-open Role"}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
