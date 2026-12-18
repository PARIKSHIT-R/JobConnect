import React, { useEffect, useState } from "react";
import { API } from "../api";

export function ChallengeModal({ domain, onClose, onCompleted, toast }) {
  const [challenge, setChallenge] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    API.getChallenge(domain)
      .then((res) => {
        if (active) {
          setChallenge(res.challenge);
          setSecondsLeft((res.challenge.duration_mins || 3) * 60);
        }
      })
      .catch((err) => {
        toast(err.message, "error");
        onClose();
      });
    return () => {
      active = false;
    };
  }, [domain]);

  useEffect(() => {
    if (!challenge) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  if (!challenge) {
    return (
      <div style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>
        Loading 3-minute skill proof...
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    const ordered = challenge.questions.map((_, qi) =>
      answers[qi] !== undefined ? Number(answers[qi]) : -1
    );
    try {
      const res = await API.submitChallenge(domain, ordered);
      if (res.passed) {
        toast(`Passed (${res.score_pct}%)! Verified: ${res.verified_skills.join(", ")}`, "success");
      } else {
        toast(
          `Scored ${res.score_pct}% (${res.correct}/${res.total}). Try again to unlock Verified badge.`,
          "error"
        );
      }
      onCompleted();
    } catch (err) {
      toast(err.message, "error");
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="badge badge-violet">⚡ 3-Min Verified Skill Proof</span>
          <span className={`badge ${secondsLeft <= 30 ? "badge-danger" : "badge-teal"}`}>
            ⏱ {mins}:{secs}
          </span>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>{challenge.title}</h2>
      <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
        Score ≥ 67% (2/3) to earn a Verified Skill Badge attached directly to your applications.
      </p>

      <form onSubmit={handleSubmit}>
        {challenge.questions.map((q, qi) => (
          <div key={q.id} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
              Q{qi + 1}. {q.q}{" "}
              <span className="badge badge-teal" style={{ marginLeft: 4 }}>
                {q.skill}
              </span>
            </div>
            {q.options.map((opt, oi) => (
              <label key={oi} className="quiz-option">
                <input
                  type="radio"
                  name={`q_${qi}`}
                  value={oi}
                  checked={answers[qi] === oi}
                  onChange={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                  required
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ))}
        <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
          {submitting ? "Verifying..." : "Submit & Verify Skills"}
        </button>
      </form>
    </div>
  );
}
