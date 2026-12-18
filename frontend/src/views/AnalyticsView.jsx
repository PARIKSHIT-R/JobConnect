import React, { useEffect, useState } from "react";
import { API } from "../api";

export function AnalyticsView({ refreshKey, toast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    API.analyticsOverview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) toast(err.message, "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading || !data) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
        Loading live MongoDB insights...
      </div>
    );
  }

  const k = data.kpis;
  const maxDemand = Math.max(1, ...(data.top_skills || []).map((s) => s.demand_count));
  const maxStage = Math.max(1, ...(data.stage_funnel || []).map((s) => s.count));

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
          Live Market &amp; Hiring Insights
        </h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
          Real-time MongoDB aggregation pipelines computed directly from Job Connect's normalized
          collections.
        </p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card" style={{ "--kpi-accent": "#0d9488" }}>
          <div className="kpi-label">Open Verified Roles</div>
          <div className="kpi-value" style={{ color: "var(--teal-text)" }}>
            {k.open_jobs}
          </div>
        </div>
        <div className="kpi-card" style={{ "--kpi-accent": "#4f46e5" }}>
          <div className="kpi-label">Avg. Market CTC</div>
          <div className="kpi-value" style={{ color: "var(--indigo-text)" }}>
            ₹{k.avg_market_ctc_lpa} LPA
          </div>
        </div>
        <div className="kpi-card" style={{ "--kpi-accent": "#f97316" }}>
          <div className="kpi-label">Active Applications</div>
          <div className="kpi-value" style={{ color: "var(--coral-text)" }}>
            {k.total_applications}
          </div>
        </div>
        <div className="kpi-card" style={{ "--kpi-accent": "#059669" }}>
          <div className="kpi-label">Verified Skill Badges</div>
          <div className="kpi-value" style={{ color: "var(--success)" }}>
            {k.verified_skill_badges}
          </div>
        </div>
      </div>

      <div className="two-col">
        <section className="card">
          <h3 style={{ margin: "0 0 14px" }}>Top In-Demand Skills</h3>
          {(data.top_skills || []).map((s) => (
            <div key={s.skill_name} className="bar-row">
              <div className="bar-head">
                <span>{s.skill_name}</span>
                <span>{s.demand_count} roles</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.round((s.demand_count / maxDemand) * 100)}%`,
                    background: "linear-gradient(90deg,#0d9488,#2563eb)",
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="card">
          <h3 style={{ margin: "0 0 14px" }}>Hiring Pipeline Distribution</h3>
          {(data.stage_funnel || []).map((st) => (
            <div key={st.stage} className="bar-row">
              <div className="bar-head">
                <span>{st.stage}</span>
                <span>{st.count}</span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.round((st.count / maxStage) * 100)}%`,
                    background: "linear-gradient(90deg,#f97316,#ec4899)",
                  }}
                />
              </div>
            </div>
          ))}

          <h4 style={{ margin: "18px 0 10px" }}>Work Mode Split</h4>
          <div className="meta-row">
            {(data.work_modes || []).map((w) => {
              const cls =
                w.work_mode === "Remote"
                  ? "badge-teal"
                  : w.work_mode === "Hybrid"
                  ? "badge-violet"
                  : "badge-coral";
              return (
                <span key={w.work_mode} className={`badge ${cls}`}>
                  {w.work_mode}: {w.count}
                </span>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
