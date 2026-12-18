/**
 * Job Connect (MERN) — Fetch API Client
 * Handles JWT bearer authentication, JSON serialization, and clean error reporting.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export const API = {
  getToken() {
    return localStorage.getItem("jc_token");
  },

  setToken(token) {
    if (token) localStorage.setItem("jc_token", token);
    else localStorage.removeItem("jc_token");
  },

  async request(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      const msg = data?.detail || `Request failed (${res.status})`;
      throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
    return data;
  },

  // Auth & Profile
  login: (email, password) =>
    API.request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    API.request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => API.request("/api/auth/me"),
  updateProfile: (payload) =>
    API.request("/api/profile", { method: "PUT", body: JSON.stringify(payload) }),

  // Jobs
  listJobs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") qs.set(k, v);
    });
    return API.request(`/api/jobs?${qs.toString()}`);
  },
  getJob: (id) => API.request(`/api/jobs/${id}`),
  createJob: (payload) =>
    API.request("/api/jobs", { method: "POST", body: JSON.stringify(payload) }),
  updateJobStatus: (id, status) =>
    API.request(`/api/jobs/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  listRecruiterJobs: () => API.request("/api/recruiter/jobs"),

  // Challenges
  getChallenge: (domain) => API.request(`/api/challenges/${domain}`),
  submitChallenge: (domain, answers) =>
    API.request(`/api/challenges/${domain}/submit`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    }),

  // Applications & Prep
  apply: (job_id, cover_note) =>
    API.request("/api/applications", {
      method: "POST",
      body: JSON.stringify({ job_id, cover_note }),
    }),
  myApplications: () => API.request("/api/applications/me"),
  nudgeApplication: (appId) =>
    API.request(`/api/applications/${appId}/nudge`, { method: "POST" }),
  togglePrepTask: (taskId, completed) =>
    API.request(`/api/prep-tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ completed }),
    }),

  // Recruiter Pipeline (with Server-Side Blind Screening)
  recruiterPipeline: (blind = false, jobId = "") => {
    const qs = new URLSearchParams({ blind: String(blind) });
    if (jobId) qs.set("job_id", jobId);
    return API.request(`/api/recruiter/pipeline?${qs.toString()}`);
  },
  updateStage: (appId, stage, note = "") =>
    API.request(`/api/applications/${appId}/stage`, {
      method: "PATCH",
      body: JSON.stringify({ stage, note }),
    }),

  // Messaging
  getMessages: (appId) => API.request(`/api/applications/${appId}/messages`),
  sendMessage: (appId, body) =>
    API.request(`/api/applications/${appId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),

  // Skill Roadmap
  getRoadmap: () => API.request("/api/roadmap"),
  addRoadmap: (skill_name, source_job_id = null) =>
    API.request("/api/roadmap", {
      method: "POST",
      body: JSON.stringify({ skill_name, source_job_id }),
    }),
  updateRoadmap: (id, status) =>
    API.request(`/api/roadmap/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteRoadmap: (id) => API.request(`/api/roadmap/${id}`, { method: "DELETE" }),

  // Analytics
  analyticsOverview: () => API.request("/api/analytics/overview"),
};
