import React from "react";

export function MatchRing({ score }) {
  const r = 23;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(score || 0)));
  const offset = circ - (pct / 100) * circ;
  const color = pct >= 80 ? "#059669" : pct >= 62 ? "#4f46e5" : "#ea580c";

  return (
    <div className="match-ring" title={`Explainable Match Score: ${pct}%`}>
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="5"
        />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="match-ring-text" style={{ color }}>
        {pct}%
      </span>
    </div>
  );
}
