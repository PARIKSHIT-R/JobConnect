/**
 * Explainable Match Engine & Salary Transparency Analytics for Job Connect (MERN).
 * Computes transparent, multi-factor match scores, actionable skill gap bridges,
 * and market salary comparisons without black-box opacity.
 */

const SKILL_LEARNING_HOURS = {
  "node.js": 14,
  "express.js": 10,
  "mongodb": 12,
  "mongoose": 8,
  "javascript": 16,
  "typescript": 12,
  "react": 18,
  "rest apis": 10,
  "graphql": 12,
  "docker": 10,
  "redis": 8,
  "kubernetes": 20,
  "css": 8,
  "git": 4,
  "data modeling": 10,
  "aggregation": 10,
};

function estimateLearningHours(skillName) {
  return SKILL_LEARNING_HOURS[String(skillName || "").trim().toLowerCase()] || 12;
}

function computeJobMatch(candidate, candidateSkills, job, jobSkills) {
  const candMap = new Map();
  for (const s of candidateSkills || []) {
    candMap.set(String(s.skill_name || "").trim().toLowerCase(), s);
  }

  const totalWeight = (jobSkills || []).reduce((acc, js) => acc + (Number(js.weight) || 1), 0) || 1;
  let earnedWeight = 0;
  const matchedSkills = [];
  const missingSkills = [];
  let verifiedHits = 0;

  for (const js of jobSkills || []) {
    const key = String(js.skill_name || "").trim().toLowerCase();
    const w = Number(js.weight) || 1;
    if (candMap.has(key)) {
      const cs = candMap.get(key);
      const prof = Number(cs.proficiency) || 3;
      const profFactor = Math.min(1.0, 0.45 + 0.12 * prof);
      earnedWeight += w * profFactor;
      if (cs.verified) verifiedHits += 1;
      matchedSkills.push({
        skill_name: js.skill_name,
        proficiency: prof,
        verified: Boolean(cs.verified),
        is_mandatory: Boolean(js.is_mandatory),
      });
    } else {
      missingSkills.push({
        skill_name: js.skill_name,
        weight: w,
        is_mandatory: Boolean(js.is_mandatory),
        est_hours: estimateLearningHours(js.skill_name),
      });
    }
  }

  const baseSkillPct = (earnedWeight / totalWeight) * 100.0;
  const verifiedBonus = Math.min(6.0, verifiedHits * 3.0);
  const skillScore = Math.min(100, Math.round(baseSkillPct + verifiedBonus));

  const exp = Number(candidate?.experience_years || 0);
  const minE = Number(job?.min_exp || 0);
  const maxE = Number(job?.max_exp || 5);
  let expScore = 100;
  if (exp < minE) {
    expScore = Math.max(35, Math.round(100 - (minE - exp) * 25));
  } else if (exp > maxE) {
    expScore = Math.max(65, Math.round(100 - (exp - maxE) * 10));
  }

  let fitScore = 70;
  const workMode = String(job?.work_mode || "").toLowerCase();
  const candLoc = String(candidate?.location || "").toLowerCase();
  const jobLoc = String(job?.location || "").toLowerCase();
  const candCity = candLoc.split(",")[0].trim();
  if (workMode === "remote" || (candCity && jobLoc && jobLoc.includes(candCity))) {
    fitScore += 20;
  } else {
    fitScore += 5;
  }

  const expectedCtc = Number(candidate?.expected_ctc_lpa || 0);
  if (expectedCtc <= Number(job?.max_ctc_lpa || 0)) {
    fitScore += 10;
  }
  fitScore = Math.min(100, fitScore);

  let overall = Math.round(skillScore * 0.65 + expScore * 0.2 + fitScore * 0.15);
  overall = Math.max(10, Math.min(99, overall));

  let tier = "Stretch Role";
  if (overall >= 80) tier = "Strong Match";
  else if (overall >= 62) tier = "Good Fit";

  missingSkills.sort((a, b) => {
    if (Number(b.is_mandatory) !== Number(a.is_mandatory)) {
      return Number(b.is_mandatory) - Number(a.is_mandatory);
    }
    return b.weight - a.weight;
  });

  return {
    overall_score: overall,
    tier,
    breakdown: {
      skills: skillScore,
      experience: expScore,
      logistics_fit: fitScore,
    },
    matched_skills: matchedSkills,
    missing_skills: missingSkills,
    total_gap_hours: missingSkills.reduce((sum, m) => sum + m.est_hours, 0),
  };
}

function computeSalaryBenchmark(job, allJobs) {
  const minCtc = Number(job.min_ctc_lpa || 0);
  const maxCtc = Number(job.max_ctc_lpa || 0);
  const mid = (minCtc + maxCtc) / 2.0;

  const mids = (allJobs && allJobs.length ? allJobs : [job])
    .map((j) => (Number(j.min_ctc_lpa || 0) + Number(j.max_ctc_lpa || 0)) / 2.0)
    .sort((a, b) => a - b);

  const n = mids.length;
  const platformMedian =
    n % 2 === 1 ? mids[Math.floor(n / 2)] : (mids[n / 2 - 1] + mids[n / 2]) / 2.0;

  const diffPct = platformMedian
    ? Math.round(((mid - platformMedian) / platformMedian) * 100)
    : 0;

  const estMonthlyMin = Math.round((minCtc * 100000 * 0.8) / 12);
  const estMonthlyMax = Math.round((maxCtc * 100000 * 0.78) / 12);

  return {
    midpoint_lpa: Number(mid.toFixed(1)),
    platform_median_lpa: Number(platformMedian.toFixed(1)),
    vs_market_pct: diffPct,
    est_monthly_inhand_min: estMonthlyMin,
    est_monthly_inhand_max: estMonthlyMax,
  };
}

function generatePrepTasks(jobTitle, matchedSkills, missingSkills) {
  const tasks = [];
  for (const s of (matchedSkills || []).slice(0, 2)) {
    tasks.push({
      title: `Deep-dive review: ${s.skill_name} production patterns & edge cases`,
      category: "Core Skill",
    });
  }
  for (const m of (missingSkills || []).slice(0, 2)) {
    tasks.push({
      title: `Bridge Skill Gap: Crash-course ${m.skill_name} fundamentals (~${m.est_hours}h)`,
      category: "Skill Gap",
    });
  }
  tasks.push({
    title: `Prepare a 3-minute architecture walkthrough tailored to ${jobTitle}`,
    category: "System Design",
  });
  tasks.push({
    title: "Prepare 2 thoughtful questions about team engineering culture & roadmap",
    category: "Behavioral",
  });
  return tasks;
}

module.exports = {
  estimateLearningHours,
  computeJobMatch,
  computeSalaryBenchmark,
  generatePrepTasks,
};
