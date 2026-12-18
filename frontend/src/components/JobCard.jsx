import React from "react";
import { getCompanyStyle } from "../utils/helpers";
import { CompanyAvatar, WorkModeBadge } from "./Badges";
import { MatchRing } from "./MatchRing";

export function JobCard({ job, onOpen }) {
  const match = job.match;
  const bench = job.salary_benchmark || {};
  const sla = job.company_sla || {};
  const { tint } = getCompanyStyle(job.company_name);
  const diffSign = bench.vs_market_pct > 0 ? "+" : "";

  const matchedSet = new Set(
    (match?.matched_skills || []).map((s) => s.skill_name.toLowerCase())
  );
  const verifiedSet = new Set(
    (match?.matched_skills || [])
      .filter((s) => s.verified)
      .map((s) => s.skill_name.toLowerCase())
  );

  return (
    <article
      className="card job-card"
      style={{ "--card-tint": tint }}
      onClick={() => onOpen(job.id)}
    >
      <div className="job-card-top">
        <div className="company-identity">
          <CompanyAvatar name={job.company_name} />
          <div>
            <div className="company-row">
              {job.company_name} · {job.department}
            </div>
            <h3 className="job-title">{job.title}</h3>
          </div>
        </div>
        {match ? (
          <MatchRing score={match.overall_score} />
        ) : (
          <WorkModeBadge mode={job.work_mode} />
        )}
      </div>

      <div className="job-card-body">
        <div className="meta-row">
          <WorkModeBadge mode={job.work_mode} />
          <span className="meta-item">{job.location}</span>
          <span className="meta-item">
            {job.min_exp}–{job.max_exp} yrs
          </span>
          {job.has_applied && <span className="badge badge-success">Applied ✓</span>}
        </div>

        <div className="salary-strip">
          <span className="salary-val">
            ₹{job.min_ctc_lpa} – {job.max_ctc_lpa} LPA
          </span>
          {bench.vs_market_pct >= 5 ? (
            <span className="badge badge-success">
              ▲ {diffSign}
              {bench.vs_market_pct}% vs market
            </span>
          ) : bench.vs_market_pct <= -5 ? (
            <span className="badge badge-neutral">{bench.vs_market_pct}% vs market</span>
          ) : (
            <span className="badge badge-teal">Market median</span>
          )}
        </div>

        <div className="skills-wrap">
          {(job.skills || []).slice(0, 5).map((s) => {
            const k = s.skill_name.toLowerCase();
            if (match) {
              if (matchedSet.has(k)) {
                const vMark = verifiedSet.has(k) ? " ✓ Verified" : " ✓";
                return (
                  <span key={s.skill_name} className="skill-tag matched">
                    {s.skill_name}
                    {vMark}
                  </span>
                );
              }
              return (
                <span key={s.skill_name} className="skill-tag missing">
                  + {s.skill_name}
                </span>
              );
            }
            return (
              <span key={s.skill_name} className="skill-tag">
                {s.skill_name}
              </span>
            );
          })}
        </div>

        <div className="job-card-foot">
          <span>
            <strong style={{ color: "var(--teal-text)" }}>⚡ {job.sla_days}d SLA</strong> ·{" "}
            {sla.response_rate_pct ?? 100}% reply
          </span>
          <span style={{ color: "var(--indigo-text)", fontWeight: 700 }}>
            Inspect &amp; Match →
          </span>
        </div>
      </div>
    </article>
  );
}
