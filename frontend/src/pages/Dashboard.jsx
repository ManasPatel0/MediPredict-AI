import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import { useUserLocation } from "../context/useLocationContext";
import { useToast } from "../context/useToast";
import VitalsTrendChart from "../components/VitalsTrendChart";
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

const WELLNESS_TIPS = [
  {
    id: "hydration",
    tab: "Hydration",
    title: "Consistent Daily Hydration",
    body: "Drinking water evenly across the day supports healthy circulation, kidney clearance, and metabolic balance.",
  },
  {
    id: "glucose",
    tab: "Glucose Balance",
    title: "Pair Fiber With Meals",
    body: "Including vegetables, whole grains, and protein slows carbohydrate absorption and helps keep post-meal glucose steadier.",
  },
  {
    id: "bp",
    tab: "Blood Pressure",
    title: "Monitor Sitting Readings Calmly",
    body: "Rest quietly for 5 minutes with feet flat before measuring systolic blood pressure for accurate trend tracking.",
  },
  {
    id: "activity",
    tab: "Activity",
    title: "150 Min Weekly Movement",
    body: "Even brisk 20–30 minute daily walks support insulin sensitivity, healthy BMI, and cardiovascular resilience.",
  },
];

function Dashboard() {
  const { user: contextUser, refreshUser } = useAuth();
  const { t } = useLanguage();
  const { userLocation, openLocationPrompt } = useUserLocation();
  const { showToast } = useToast();
  const [user, setUser] = useState(contextUser);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [activeTipId, setActiveTipId] = useState("hydration");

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
      showToast("Profile updated successfully.");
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
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <div className="state-card error">
          <div className="state-icon error">!</div>
          <h2>{t("dashEyebrow")}</h2>
          <p>{error}</p>
          <div className="state-actions">
            <button type="button" className="primary-btn" onClick={loadDashboard}>
              <RefreshIcon size={16} />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const latest = predictions[0] || null;
  const recentList = predictions.slice(0, 4);
  const userInitial = user?.full_name?.trim()?.charAt(0).toUpperCase() || "U";
  const activeTip =
    WELLNESS_TIPS.find((tip) => tip.id === activeTipId) || WELLNESS_TIPS[0];

  return (
    <div className="dashboard-page">
      {/* Header */}
      <section className="page-hero-card">
        <div className="page-hero-text">
          <span className="eyebrow">{t("dashEyebrow")}</span>
          <h1>
            {t("dashWelcome")}, {user?.full_name}
          </h1>
          <p>{t("dashSub")}</p>
        </div>

        <div className="hero-user-badge">
          <div className="user-avatar">{userInitial}</div>
          <Link to="/predict" className="primary-btn">
            <BrainSparkIcon size={17} />
            <span>{t("dashNewPred")}</span>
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
            <span className="stat-label">{t("dashTotalScreenings")}</span>
            <strong className="stat-value">{predictions.length}</strong>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon blue">
            <BrainSparkIcon size={22} />
          </div>
          <div>
            <span className="stat-label">{t("dashLatestScreening")}</span>
            <strong className="stat-value compact">
              {latest ? latest.predicted_disease || "Assessed" : "—"}
            </strong>
            <small className="stat-sub">
              {latest
                ? hasValidConfidence(latest.confidence)
                  ? `#${latest.id} • ${latest.confidence}%`
                  : `#${latest.id}`
                : ""}
            </small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon emerald">
            <ActivityPulseIcon size={22} />
          </div>
          <div>
            <span className="stat-label">{t("dashLatestVitals")}</span>
            <strong className="stat-value compact">
              {latest
                ? `BMI ${latest.bmi} • Glu ${latest.glucose}`
                : "—"}
            </strong>
            <small className="stat-sub">
              {latest ? `BP ${latest.blood_pressure} mmHg` : ""}
            </small>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon slate">
            <ShieldCheckIcon size={22} />
          </div>
          <div>
            <span className="stat-label">{t("dashAccountSecurity")}</span>
            <strong className="stat-value compact">{t("dashProtected")}</strong>
            <small className="stat-sub">JWT Active</small>
          </div>
        </article>
      </section>

      {/* Main Content Grid */}
      <section className="dashboard-grid">
        {/* Recent Screenings */}
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <span className="card-label">{t("dashRecentActivity")}</span>
              <h2>{t("dashLatestTitle")}</h2>
            </div>
            <Link to="/history" className="text-link">
              {t("dashViewAll")} <ArrowRightIcon size={15} />
            </Link>
          </div>

          {recentList.length === 0 ? (
            <div className="empty-inline">
              <div className="empty-inline-icon">
                <StethoscopeIcon size={24} />
              </div>
              <h3>{t("histEmptyTitle")}</h3>
              <p>{t("histEmptyDesc")}</p>
              <Link to="/predict" className="primary-btn">
                {t("dashNewPred")}
              </Link>
            </div>
          ) : (
            <>
              <VitalsTrendChart predictions={predictions} />
              <div className="recent-list">
                {recentList.map((item) => {
                  const bmiClass = classifyBmi(item.bmi);
                  const gluClass = classifyGlucose(item.glucose);
                  const bpClass = classifyBloodPressure(item.blood_pressure);
                  const isExpanded = expandedId === item.id;
                  return (
                    <div
                      className={`recent-item interactive ${
                        isExpanded ? "expanded" : ""
                      }`}
                      key={item.id}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.id)
                      }
                    >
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
                      {isExpanded && (item.reason || item.recommendation) && (
                        <div className="recent-expanded-notes fade-in">
                          {item.reason && (
                            <p>
                              <strong>{t("predWhyTitle")}:</strong> {item.reason}
                            </p>
                          )}
                          {item.recommendation && (
                            <p>
                              <strong>{t("predRecTitle")}:</strong>{" "}
                              {item.recommendation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Profile & Quick Actions */}
        <div className="dashboard-column-stack">
          <div className="dashboard-card">
            <div className="card-header">
              <div>
                <span className="card-label">{t("dashQuickActions")}</span>
                <h2>{t("dashHealthTools")}</h2>
              </div>
              <div className="card-icon">
                <StethoscopeIcon size={20} />
              </div>
            </div>

            <div className="quick-actions">
              <Link to="/assistant" className="action-btn primary-action">
                <span className="action-icon-box">
                  <MessageBotIcon size={19} />
                </span>
                <div>
                  <strong>{t("navCareAssistant")}</strong>
                  <small>{t("homeStep1Desc")}</small>
                </div>
                <span className="action-arrow">
                  <ArrowRightIcon size={18} />
                </span>
              </Link>

              <Link to="/predict" className="action-btn">
                <span className="action-icon-box">
                  <BrainSparkIcon size={19} />
                </span>
                <div>
                  <strong>{t("dashNewPred")}</strong>
                  <small>{t("predSub")}</small>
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
                  <strong>{t("navHistory")}</strong>
                  <small>{t("histSub")}</small>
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
                  <strong>{t("navHospitals")}</strong>
                  <small>{t("hospSub")}</small>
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
                <span className="card-label">{t("dashAccount")}</span>
                <h2>{t("dashProfile")}</h2>
              </div>
              <div className="card-icon">
                <UserProfileIcon size={20} />
              </div>
            </div>

            <div className="profile-details">
              <div className="profile-item">
                <span>{t("fullNameLabel")}</span>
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
                      {savingName ? "..." : t("locSave")}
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
                <span>{t("emailLabel")}</span>
                <strong>{user?.email}</strong>
              </div>
              <div className="profile-item">
                <span>ID</span>
                <strong>#{user?.id}</strong>
              </div>
              <div className="profile-item">
                <span>{t("dashSavedLocation")}</span>
                <div className="inline-edit-value">
                  <strong>
                    {userLocation ? userLocation.label.split(",")[0] : t("careLocNotSet")}
                  </strong>
                  <button
                    type="button"
                    className="link-inline-btn"
                    onClick={openLocationPrompt}
                  >
                    {userLocation ? t("careChange") : t("careSetLoc")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Wellness Insights Switcher */}
      <section className="dashboard-wellness-strip">
        <div className="wellness-tabs-row">
          {WELLNESS_TIPS.map((tip) => (
            <button
              key={tip.id}
              type="button"
              className={`preset-pill ${activeTipId === tip.id ? "active" : ""}`}
              onClick={() => setActiveTipId(tip.id)}
            >
              {tip.tab}
            </button>
          ))}
        </div>
        <div key={activeTip.id} className="wellness-tip-body fade-in">
          <strong>{activeTip.title}</strong>
          <p>{activeTip.body}</p>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="medical-banner compact">
        <div className="medical-banner-icon">
          <InfoCircleIcon size={20} />
        </div>
        <div>
          <h3>{t("homeNoticeTitle")}</h3>
          <p>{t("homeNoticeBody")}</p>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
