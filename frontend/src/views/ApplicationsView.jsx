import React, { useEffect, useState } from "react";
import { API } from "../api";
import { formatDateShort } from "../utils/helpers";
import { CompanyAvatar, StageStepper } from "../components/Badges";

export function ApplicationsView({ refreshKey, onGoDiscover, onOpenChat, toast }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadApps() {
    try {
      const res = await API.myApplications();
      setApplications(res.applications || []);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadApps();
  }, [refreshKey]);

  async function handleTogglePrep(taskId, completed) {
    try {
      await API.togglePrepTask(taskId, completed);
      await loadApps();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function handleNudge(appId) {
    try {
      const res = await API.nudgeApplication(appId);
      toast(res.message, "success");
      await loadApps();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
        Loading applications...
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
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            My Applications &amp; Interview Prep
          </h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
            Live stage tracking, Ghosting Protection SLA alerts, direct recruiter chat, and
            auto-generated role prep checklists.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onGoDiscover}>
          + Explore More Roles
        </button>
      </div>

      {applications.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 44 }}>
          <h3>No applications yet</h3>
          <p style={{ color: "var(--text-muted)" }}>
            Explore open roles to see your explainable match score and submit your first verified
            application.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {applications.map((app) => {
            const completedCount = app.prep_tasks.filter((t) => t.completed).length;
            return (
              <article key={app.id} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div className="company-identity">
                    <CompanyAvatar name={app.company_name} />
                    <div>
                      <div className="company-row">
                        {app.company_name} · {app.location} · {app.work_mode}
                      </div>
                      <h3 style={{ margin: 0, fontSize: 18 }}>{app.job_title}</h3>
                      <div className="meta-row" style={{ marginTop: 8 }}>
                        <span className="badge badge-primary">Match: {app.match_score}%</span>
                        {app.verified_score !== null && (
                          <span className="badge badge-success">
                            Skill Proof: {app.verified_score}%
                          </span>
                        )}
                        <span className="badge badge-violet">Blind ID: {app.blind_code}</span>
                        <span
                          className={`badge ${app.sla_breached ? "badge-danger" : "badge-teal"}`}
                        >
                          {app.sla_breached
                            ? `SLA Breached (${app.days_since_update}d / ${app.sla_days}d)`
                            : `Within ${app.sla_days}d SLA (${app.days_since_update}d)`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenChat(app.id, `${app.job_title} — ${app.company_name}`)}
                    >
                      Messages ({app.message_count})
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleNudge(app.id)}
                    >
                      Send SLA Check-In
                    </button>
                  </div>
                </div>

                <StageStepper currentStage={app.stage} />

                <div className="two-col" style={{ marginTop: 14 }}>
                  <div className="section-box" style={{ margin: 0 }}>
                    <h4>
                      Role-Specific Interview Prep Kit ({completedCount}/{app.prep_tasks.length})
                    </h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {app.prep_tasks.map((pt) => (
                        <label
                          key={pt.id}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 8,
                            fontSize: 13,
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(pt.completed)}
                            onChange={(e) => handleTogglePrep(pt.id, e.target.checked)}
                            style={{ marginTop: 3 }}
                          />
                          <span
                            style={
                              pt.completed
                                ? { textDecoration: "line-through", color: "var(--text-muted)" }
                                : undefined
                            }
                          >
                            <span
                              className={`badge ${
                                pt.category === "Skill Gap" ? "badge-coral" : "badge-teal"
                              }`}
                              style={{ marginRight: 6 }}
                            >
                              {pt.category}
                            </span>
                            {pt.title}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="section-box" style={{ margin: 0 }}>
                    <h4>Audit Timeline</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {app.events.map((ev, i) => (
                        <div
                          key={i}
                          style={{
                            fontSize: 12.5,
                            borderLeft: "2.5px solid var(--accent)",
                            paddingLeft: 10,
                          }}
                        >
                          <strong>{ev.stage}</strong> ·{" "}
                          <span style={{ color: "var(--text-muted)" }}>
                            {formatDateShort(ev.created_at)}
                          </span>
                          <div style={{ color: "var(--text-secondary)" }}>{ev.note}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
