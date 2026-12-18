import React from "react";
import { getCompanyStyle, getInitials } from "../utils/helpers";

export function CompanyAvatar({ name }) {
  const { grad } = getCompanyStyle(name);
  return (
    <div className="company-avatar" style={{ background: grad }}>
      {getInitials(name)}
    </div>
  );
}

export function WorkModeBadge({ mode }) {
  if (mode === "Remote") return <span className="badge badge-teal">Remote</span>;
  if (mode === "Hybrid") return <span className="badge badge-violet">Hybrid</span>;
  return <span className="badge badge-coral">On-site</span>;
}

export function StageStepper({ currentStage }) {
  const steps = ["Applied", "Screening", "Assessment", "Interview", "Offer"];
  if (currentStage === "Rejected") {
    return (
      <div className="stage-stepper">
        <div className="step-pill done">Applied</div>
        <div className="step-pill rejected" style={{ gridColumn: "span 4" }}>
          Closed / Not Selected
        </div>
      </div>
    );
  }
  const idx = steps.indexOf(currentStage);
  return (
    <div className="stage-stepper">
      {steps.map((st, i) => {
        const cls = i < idx ? "done" : i === idx ? "current" : "";
        return (
          <div key={st} className={`step-pill ${cls}`}>
            {st}
          </div>
        );
      })}
    </div>
  );
}
