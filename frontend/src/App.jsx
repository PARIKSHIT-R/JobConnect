import React, { useCallback, useEffect, useState } from "react";
import { API } from "./api";
import { getInitials } from "./utils/helpers";
import { DiscoverView } from "./views/DiscoverView";
import { ApplicationsView } from "./views/ApplicationsView";
import { RoadmapView } from "./views/RoadmapView";
import { RecruiterView } from "./views/RecruiterView";
import { AnalyticsView } from "./views/AnalyticsView";
import { JobDrawer } from "./components/JobDrawer";
import { ChatDrawer } from "./components/ChatDrawer";
import { ChallengeModal } from "./components/ChallengeModal";
import { AuthModal } from "./components/AuthModal";
import { PostJobModal } from "./components/PostJobModal";

const VIEW_TITLES = {
  discover: "Discover Roles",
  applications: "My Applications & Interview Prep",
  roadmap: "Skill Gap Roadmap & Profile",
  recruiter: "Recruiter Studio & Blind Screening",
  analytics: "Live Market & Hiring Insights",
};

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState("discover");
  const [theme, setTheme] = useState(() => localStorage.getItem("jc_theme") || "light");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filters, setFilters] = useState({ q: "", work_mode: "All", min_ctc: "", sort: "match" });
  const [refreshKey, setRefreshKey] = useState(0);

  // Drawers & Modals
  const [drawer, setDrawer] = useState(null); // { type: 'job', jobId } | { type: 'chat', appId, title }
  const [modal, setModal] = useState(null); // { type: 'auth', mode } | { type: 'challenge', domain, reopenJobId } | { type: 'postJob' }
  const [toasts, setToasts] = useState([]);

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const toast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("jc_theme", theme);
  }, [theme]);

  // Bootstrap session (auto-login demo candidate on first visit just like v3)
  useEffect(() => {
    let active = true;
    (async () => {
      if (API.getToken()) {
        try {
          const res = await API.me();
          if (active) setUser(res.user);
        } catch (_) {
          API.setToken(null);
        }
      } else if (!sessionStorage.getItem("jc_auto_init_done")) {
        sessionStorage.setItem("jc_auto_init_done", "1");
        try {
          const res = await API.login("candidate@jobconnect.dev", "demo123");
          API.setToken(res.token);
          if (active) setUser(res.user);
        } catch (_) {}
      }
      if (active) setBooting(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  function switchView(nextView) {
    setView(nextView);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function quickDemoLogin(email, targetView) {
    try {
      const res = await API.login(email, "demo123");
      API.setToken(res.token);
      setUser(res.user);
      setView(targetView);
      setModal(null);
      setDrawer(null);
      setSidebarOpen(false);
      bumpRefresh();
      toast(`Switched to ${res.user.name} (${res.user.role})`, "success");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function handleLogout() {
    API.setToken(null);
    setUser(null);
    setView("discover");
    setDrawer(null);
    setModal(null);
    bumpRefresh();
    toast("Signed out cleanly.");
  }

  const tabs = [{ id: "discover", icon: "✦", label: "Discover Roles" }];
  if (user?.role === "candidate") {
    tabs.push({ id: "applications", icon: "◈", label: "Applications & Prep" });
    tabs.push({ id: "roadmap", icon: "▲", label: "Skill Roadmap" });
  } else if (user?.role === "recruiter") {
    tabs.push({ id: "recruiter", icon: "🛡", label: "Recruiter Studio" });
  }
  tabs.push({ id: "analytics", icon: "◉", label: "Market Insights" });

  const verifiedSkillCount = user?.skills?.filter((s) => s.verified).length || 0;

  return (
    <div className="app-layout">
      {/* Persistent Dark-Slate Left Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <div
            className="brand"
            role="button"
            tabIndex={0}
            onClick={() => switchView("discover")}
          >
            <div className="brand-mark">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <div className="brand-text">
              <span className="brand-name">Job Connect</span>
              <span className="brand-tag">Fair-Match Hiring</span>
            </div>
          </div>

          <div className="sidebar-section-label">WORKSPACE</div>
          <nav className="sidebar-nav" aria-label="Primary Navigation">
            {tabs.map((t) => (
              <button
                key={t.id}
                className={`nav-btn ${view === t.id ? "active" : ""}`}
                onClick={() => switchView(t.id)}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-demo-box">
            <div className="sidebar-demo-label">⚡ Quick Role Switch</div>
            <div className="sidebar-demo-btns">
              <button
                className={`demo-mini-btn ${user?.email === "candidate@jobconnect.dev" ? "active" : ""}`}
                onClick={() => quickDemoLogin("candidate@jobconnect.dev", "discover")}
              >
                Candidate
              </button>
              <button
                className={`demo-mini-btn ${user?.email === "recruiter@jobconnect.dev" ? "active" : ""}`}
                onClick={() => quickDemoLogin("recruiter@jobconnect.dev", "recruiter")}
              >
                Recruiter
              </button>
            </div>
          </div>

          <div className="sidebar-user-card">
            {user ? (
              <>
                <div className="sb-user-info">
                  <div className="avatar-circle">{getInitials(user.name)}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="sb-user-name">{user.name}</div>
                    <div className="sb-user-role">{user.role}</div>
                  </div>
                </div>
                <button className="demo-mini-btn" title="Sign out" onClick={handleLogout}>
                  Exit
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 12, color: "var(--sidebar-muted)" }}>Not signed in</div>
                <button
                  className="demo-mini-btn active"
                  onClick={() => setModal({ type: "auth", mode: "login" })}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="workspace-main">
        <header className="utility-bar">
          <div className="utility-left">
            <button
              className="icon-btn mobile-menu-btn"
              aria-label="Toggle Menu"
              onClick={() => setSidebarOpen((o) => !o)}
            >
              ☰
            </button>
            <div className="page-breadcrumb">{VIEW_TITLES[view] || "Job Connect"}</div>
          </div>

          <div className="utility-right">
            <button
              className="theme-pill-btn"
              title="Switch Theme"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            >
              <span>{theme === "dark" ? "☀ Light" : "☾ Dark"}</span>
            </button>

            <div className="top-auth-actions">
              {user ? (
                user.role === "recruiter" ? (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setModal({ type: "postJob" })}
                  >
                    + Post Role
                  </button>
                ) : (
                  <span className="badge badge-teal">{verifiedSkillCount} Verified Skills</span>
                )
              ) : (
                <>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setModal({ type: "auth", mode: "login" })}
                  >
                    Sign in
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setModal({ type: "auth", mode: "register" })}
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="workspace-content">
          {booting ? (
            <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
              Loading workspace...
            </div>
          ) : view === "discover" ? (
            <DiscoverView
              user={user}
              filters={filters}
              setFilters={setFilters}
              refreshKey={refreshKey}
              onOpenJob={(jobId) => setDrawer({ type: "job", jobId })}
            />
          ) : view === "applications" ? (
            <ApplicationsView
              refreshKey={refreshKey}
              onGoDiscover={() => switchView("discover")}
              onOpenChat={(appId, title) => setDrawer({ type: "chat", appId, title })}
              toast={toast}
            />
          ) : view === "roadmap" ? (
            <RoadmapView onUserUpdated={setUser} toast={toast} />
          ) : view === "recruiter" ? (
            <RecruiterView
              user={user}
              refreshKey={refreshKey}
              onOpenPostJob={() => setModal({ type: "postJob" })}
              onOpenChat={(appId, title) => setDrawer({ type: "chat", appId, title })}
              toast={toast}
            />
          ) : (
            <AnalyticsView refreshKey={refreshKey} toast={toast} />
          )}
        </main>
      </div>

      {/* Slide-Over Drawer */}
      {drawer && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawer(null)} />
          <aside className="drawer-panel">
            {drawer.type === "job" && (
              <JobDrawer
                jobId={drawer.jobId}
                user={user}
                onClose={() => setDrawer(null)}
                onStartChallenge={(domain, reopenJobId) =>
                  setModal({ type: "challenge", domain, reopenJobId })
                }
                onApplied={bumpRefresh}
                toast={toast}
              />
            )}
            {drawer.type === "chat" && (
              <ChatDrawer
                appId={drawer.appId}
                title={drawer.title}
                user={user}
                onClose={() => setDrawer(null)}
                toast={toast}
              />
            )}
          </aside>
        </>
      )}

      {/* Modal Root */}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true">
            {modal.type === "auth" && (
              <AuthModal
                initialMode={modal.mode}
                onClose={() => setModal(null)}
                onDemoLogin={quickDemoLogin}
                onAuthSuccess={(token, u) => {
                  API.setToken(token);
                  setUser(u);
                  setView(u.role === "recruiter" ? "recruiter" : "discover");
                  setModal(null);
                  bumpRefresh();
                  toast(`Welcome, ${u.name}!`, "success");
                }}
                toast={toast}
              />
            )}
            {modal.type === "challenge" && (
              <ChallengeModal
                domain={modal.domain}
                onClose={() => setModal(null)}
                onCompleted={async () => {
                  try {
                    const meRes = await API.me();
                    setUser(meRes.user);
                  } catch (_) {}
                  const reopenId = modal.reopenJobId;
                  setModal(null);
                  bumpRefresh();
                  if (reopenId) setDrawer({ type: "job", jobId: reopenId });
                }}
                toast={toast}
              />
            )}
            {modal.type === "postJob" && (
              <PostJobModal
                onClose={() => setModal(null)}
                onPublished={() => {
                  setModal(null);
                  bumpRefresh();
                }}
                toast={toast}
              />
            )}
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
