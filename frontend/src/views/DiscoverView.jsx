import React, { useEffect, useState } from "react";
import { API } from "../api";
import { JobCard } from "../components/JobCard";

export function DiscoverView({ user, filters, setFilters, refreshKey, onOpenJob }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState(filters.q || "");

  // Debounce live search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== filters.q) {
        setFilters((prev) => ({ ...prev, q: searchText }));
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    API.listJobs(filters)
      .then((res) => {
        if (active) setJobs(res.jobs || []);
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
  }, [filters, user, refreshKey]);

  const topMatch = jobs.reduce((best, j) => Math.max(best, j.match?.overall_score || 0), 0);
  const verifiedCount = user?.skills?.filter((s) => s.verified).length || 0;

  return (
    <>
      <section className="hero-stage">
        <div className="hero-left">
          <div className="hero-eyebrow">
            ✦ Explainable Skill-Match · Blind Screening · SLA Protection
          </div>
          <h1 className="hero-title">
            Land roles that <span className="hero-accent">prove why you fit.</span>
          </h1>
          <p className="hero-sub">
            Inspect transparent match breakdowns, verify skills in 3 minutes, compare salary
            percentiles, and never get ghosted by recruiters.
          </p>
          <div className="hero-search-box">
            <span style={{ color: "#64748b" }}>⌕</span>
            <input
              type="text"
              placeholder="Search by role, skill (Node.js, React, MongoDB), or company..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setFilters((prev) => ({ ...prev, q: searchText }))}
            >
              Search
            </button>
          </div>
        </div>

        <div className="hero-right">
          <div className="hero-bento">
            <div className="hero-stat-tile">
              <div className="hero-stat-label">Open Roles</div>
              <div className="hero-stat-val">{jobs.length}</div>
              <div className="hero-stat-sub">Salary verified</div>
            </div>
            <div className="hero-stat-tile">
              <div className="hero-stat-label">
                {user?.role === "candidate" ? "Top Match" : "Avg SLA"}
              </div>
              <div className="hero-stat-val">
                {user?.role === "candidate" ? `${topMatch}%` : "4 days"}
              </div>
              <div className="hero-stat-sub">
                {user?.role === "candidate" ? "Live score" : "Anti-ghosting"}
              </div>
            </div>
            <div className="hero-stat-tile wide">
              <div>
                <div className="hero-stat-label">
                  {user ? `Signed in as ${user.name}` : "Fair Hiring Engine"}
                </div>
                <div style={{ fontSize: 13.5, color: "#e2e8f0", marginTop: 3 }}>
                  {user?.role === "candidate"
                    ? `${verifiedCount} Verified Skill Badge${verifiedCount === 1 ? "" : "s"} active on your profile`
                    : "Switch to Recruiter Studio to toggle Server-Side Blind Screening"}
                </div>
              </div>
              <span className="badge badge-teal">Live</span>
            </div>
          </div>
        </div>
      </section>

      <section className="filter-strip">
        <div className="pill-group">
          {["All", "Remote", "Hybrid", "On-site"].map((m) => (
            <button
              key={m}
              className={`pill-btn ${filters.work_mode === m ? "active" : ""}`}
              onClick={() => setFilters((prev) => ({ ...prev, work_mode: m }))}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="filter-selects">
          <select
            className="select"
            style={{ width: "auto" }}
            value={filters.min_ctc}
            onChange={(e) => setFilters((prev) => ({ ...prev, min_ctc: e.target.value }))}
          >
            <option value="">Any Salary</option>
            <option value="10">₹10+ LPA</option>
            <option value="14">₹14+ LPA</option>
            <option value="18">₹18+ LPA</option>
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            value={filters.sort}
            onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value }))}
          >
            <option value="match">Sort: Best Match</option>
            <option value="salary">Sort: Highest CTC</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </section>

      {error ? (
        <div className="card">
          <h3>Could not load roles</h3>
          <p style={{ color: "var(--text-muted)" }}>{error}</p>
        </div>
      ) : loading ? (
        <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
          Loading roles...
        </div>
      ) : (
        <section className="jobs-grid">
          {jobs.length > 0 ? (
            jobs.map((job) => <JobCard key={job.id} job={job} onOpen={onOpenJob} />)
          ) : (
            <div className="card" style={{ gridColumn: "1 / -1", textAlign: "center", padding: 42 }}>
              <h3>No matching roles found</h3>
              <p style={{ color: "var(--text-muted)" }}>
                Try clearing your search or lowering the minimum CTC filter.
              </p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
