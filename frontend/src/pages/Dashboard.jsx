import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useAuth } from "../context/useAuth";
import { useUserLocation } from "../context/useLocationContext";
import {
  classifyBloodPressure,
  classifyBmi,
  classifyGlucose,
  hasValidConfidence,
} from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  ArrowRightIcon,
  BrainSparkIcon,
  ChartHistoryIcon,
  HospitalBuildingIcon,
  InfoCircleIcon,
  MessageBotIcon,
  RefreshIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  UserProfileIcon,
} from "../components/Icons";

function Dashboard() {
  const { user: contextUser, refreshUser } = useAuth();
  const { userLocation, openLocationPrompt } = useUserLocation();
  const [user, setUser] = useState(contextUser);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, historyRes] = await Promise.all([
        api.get("/me"),
        api.get("/history"),
      ]);
      setUser(meRes.data);
      setNameInput(meRes.data?.full_name || "");
      const list = Array.isArray(historyRes.data) ? historyRes.data : [];
      setPredictions([...list].sort((a, b) => b.id - a.id));
    } catch (err) {
      setError(extractApiError(err, "Unable to load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length < 2) {
      setProfileMsg("Name must be at least 2 characters.");
      return;
    }
    setSavingName(true);
    setProfileMsg("");
    try {
      const res = await api.put("/me", { full_name: cleaned });
      setUser(res.data);
      setEditingName(false);
      await refreshUser();
    } catch (err) {
      setProfileMsg(extractApiError(err, "Failed to update profile."));
    } finally {
      setSavingName(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="page-shell">
        <div className="state-card">
          <div className="state-icon pulse">
            <ActivityPulseIcon size={28} />
          </div>
          <h2>Loading Dashboard...</h2>
          <p>Fetching your profile and health prediction summary.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <div className="state-card error">
          <div className="state-icon error">!</div>
          <h2>Unable to Load Dashboard</h2>
          <p>{error}</p>
          <div className="state-actions">
            <button type="button" className="primary-btn" onClick={loadDashboard}>
              <RefreshIcon size={16} />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const latest = predictions[0] || null;
  const recentList = predictions.slice(0, 4);
  const userInitial = user?.full_name?.trim()?.charAt(0).toUpperCase() || "U";

  return (
    <div className="dashboard-page">
      {/* Header */}
      <section className="page-hero-card">
        <div className="page-hero-text">
          <span className="eyebrow">PATIENT ANALYTICS WORKSPACE</span>
          <h1>Welcome back, {user?.full_name}</h1>
          <p>
            Review your recent AI health screenings, vital trends, and launch a
            new health risk evaluation anytime.
          </p>
        </div>

        <div className="hero-user-badge">
          <div className="user-avatar">{userInitial}</div>
          <Link to="/predict" className="primary-btn">
            <BrainSparkIcon size={17} />
            <span>New Prediction</span>
          </Link>
        </div>
      </section>

      {/* Live Metrics Strip */}
      <section className="dashboard-stats">
        <article className="stat-card">
          <div className="stat-icon teal">
            <ChartHistoryIcon size={22} />
          </div>
          <div>
            <span className="stat-label">Total Screenings</span>
            <strong className="stat-value">{predictions.length}</strong>
            <small className="stat-sub">Saved to your account</small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon blue">
            <BrainSparkIcon size={22} />
          </div>
          <div>
            <span className="stat-label">Latest Screening</span>
            <strong className="stat-value compact">
              {latest ? latest.predicted_disease || "Assessed" : "None yet"}
            </strong>
            <small className="stat-sub">
              {latest
                ? hasValidConfidence(latest.confidence)
                  ? `Record #${latest.id} • ${latest.confidence}% confidence`
                  : `Record #${latest.id}`
                : "Run your first AI prediction"}
            </small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon emerald">
            <ActivityPulseIcon size={22} />
          </div>
          <div>
            <span className="stat-label">Latest Vitals</span>
            <strong className="stat-value compact">
              {latest
                ? `BMI ${latest.bmi} • Glu ${latest.glucose}`
                : "No vitals logged"}
            </strong>
            <small className="stat-sub">
              {latest
                ? `BP ${latest.blood_pressure} mmHg`
                : "Submit vitals on Predict page"}
            </small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon slate">
            <ShieldCheckIcon size={22} />
          </div>
          <div>
            <span className="stat-label">Account Security</span>
            <strong className="stat-value compact">Protected</strong>
            <small className="stat-sub">JWT session active</small>
          </div>
        </article>
      </section>

      {/* Main Content Grid */}
      <section className="dashboard-grid">
        {/* Recent Screenings */}
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <span className="card-label">RECENT ACTIVITY</span>
              <h2>Latest Health Predictions</h2>
            </div>
            <Link to="/history" className="text-link">
              View All <ArrowRightIcon size={15} />
            </Link>
          </div>

          {recentList.length === 0 ? (
            <div className="empty-inline">
              <div className="empty-inline-icon">
                <StethoscopeIcon size={24} />
              </div>
              <h3>No screenings recorded yet</h3>
              <p>
                Submit your age, BMI, glucose, and blood pressure to receive an
                AI-powered health screening insight.
              </p>
              <Link to="/predict" className="primary-btn">
                Start First Screening
              </Link>
            </div>
          ) : (
            <div className="recent-list">
              {recentList.map((item) => {
                const bmiClass = classifyBmi(item.bmi);
                const gluClass = classifyGlucose(item.glucose);
                const bpClass = classifyBloodPressure(item.blood_pressure);
                return (
                  <div className="recent-item" key={item.id}>
                    <div className="recent-item-top">
                      <div>
                        <span className="record-tag">#{item.id}</span>
                        <strong>{item.predicted_disease || "Screening"}</strong>
                      </div>
                      {hasValidConfidence(item.confidence) && (
                        <span className="confidence-pill">
                          {item.confidence}%
                        </span>
                      )}
                    </div>
                    <div className="recent-vitals">
                      <span className={`vital-chip ${bmiClass.tone}`}>
                        BMI: {item.bmi}
                      </span>
                      <span className={`vital-chip ${gluClass.tone}`}>
                        Glucose: {item.glucose} mg/dL
                      </span>
                      <span className={`vital-chip ${bpClass.tone}`}>
                        BP: {item.blood_pressure} mmHg
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Profile & Quick Actions */}
        <div className="dashboard-column-stack">
          <div className="dashboard-card">
            <div className="card-header">
              <div>
                <span className="card-label">QUICK ACTIONS</span>
                <h2>Health Tools</h2>
              </div>
              <div className="card-icon">
                <StethoscopeIcon size={20} />
              </div>
            </div>

            <div className="quick-actions">
              <Link to="/predict" className="action-btn primary-action">
                <span className="action-icon-box">
                  <BrainSparkIcon size={19} />
                </span>
                <div>
                  <strong>New AI Health Prediction</strong>
                  <small>Analyze BMI, glucose, blood pressure &amp; age</small>
                </div>
                <span className="action-arrow">
                  <ArrowRightIcon size={18} />
                </span>
              </Link>

              <Link to="/history" className="action-btn">
                <span className="action-icon-box">
                  <ChartHistoryIcon size={19} />
                </span>
                <div>
                  <strong>Prediction History</strong>
                  <small>Review and filter past screening records</small>
                </div>
                <span className="action-arrow">
                  <ArrowRightIcon size={18} />
                </span>
              </Link>

              <Link to="/assistant" className="action-btn">
                <span className="action-icon-box">
                  <MessageBotIcon size={19} />
                </span>
                <div>
                  <strong>AI Healthcare Assistant</strong>
                  <small>Ask questions about metrics &amp; doctor visits</small>
                </div>
                <span className="action-arrow">
                  <ArrowRightIcon size={18} />
                </span>
              </Link>

              <Link to="/hospitals" className="action-btn">
                <span className="action-icon-box">
                  <HospitalBuildingIcon size={19} />
                </span>
                <div>
                  <strong>Find Nearby Hospitals</strong>
                  <small>Live OpenStreetMap hospital locator &amp; map</small>
                </div>
                <span className="action-arrow">
                  <ArrowRightIcon size={18} />
                </span>
              </Link>
            </div>
          </div>

          <div className="dashboard-card profile-card">
            <div className="card-header">
              <div>
                <span className="card-label">ACCOUNT</span>
                <h2>Your Profile</h2>
              </div>
              <div className="card-icon">
                <UserProfileIcon size={20} />
              </div>
            </div>

            <div className="profile-details">
              <div className="profile-item">
                <span>Full Name</span>
                {editingName ? (
                  <form className="inline-edit-form" onSubmit={handleSaveProfile}>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      minLength={2}
                      maxLength={120}
                      aria-label="Full Name"
                    />
                    <button
                      type="submit"
                      className="secondary-btn small"
                      disabled={savingName}
                    >
                      {savingName ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={() => {
                        setEditingName(false);
                        setNameInput(user?.full_name || "");
                        setProfileMsg("");
                      }}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="inline-edit-value">
                    <strong>{user?.full_name}</strong>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={() => setEditingName(true)}
                    >
                      Edit
                    </button>
                  </div>
                )}
              </div>
              {profileMsg && <span className="field-error">{profileMsg}</span>}
              <div className="profile-item">
                <span>Email Address</span>
                <strong>{user?.email}</strong>
              </div>
              <div className="profile-item">
                <span>Patient Account ID</span>
                <strong>#{user?.id}</strong>
              </div>
              <div className="profile-item">
                <span>Saved Location</span>
                <div className="inline-edit-value">
                  <strong>{userLocation ? userLocation.label.split(",")[0] : "Not set"}</strong>
                  <button
                    type="button"
                    className="link-inline-btn"
                    onClick={openLocationPrompt}
                  >
                    {userLocation ? "Change" : "Set"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="medical-banner compact">
        <div className="medical-banner-icon">
          <InfoCircleIcon size={20} />
        </div>
        <div>
          <h3>Clinical Awareness Disclaimer</h3>
          <p>
            AI screening insights are for informational guidance only and do not
            constitute a confirmed diagnosis or substitute for consulting a
            qualified healthcare provider.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
