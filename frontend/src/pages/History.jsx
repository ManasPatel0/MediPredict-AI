import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useLanguage } from "../context/useLanguage";
import { useToast } from "../context/useToast";
import {
  classifyBloodPressure,
  classifyBmi,
  classifyGlucose,
  hasValidConfidence,
} from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  BrainSparkIcon,
  ChartHistoryIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "../components/Icons";

function History() {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [expandedNotesId, setExpandedNotesId] = useState(null);

  const handleDelete = async (predictionId) => {
    setDeletingId(predictionId);
    try {
      await api.delete(`/history/${predictionId}`);
      setPredictions((prev) => prev.filter((item) => item.id !== predictionId));
      setConfirmDeleteId(null);
      showToast(`Deleted screening record #${predictionId}.`, "info");
    } catch (err) {
      setError(extractApiError(err, "Unable to delete prediction record."));
    } finally {
      setDeletingId(null);
    }
  };

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/history");
      const list = Array.isArray(response.data) ? response.data : [];
      setPredictions(list);
      if (list.length > 0) {
        setExpandedNotesId(Math.max(...list.map((p) => p.id)));
      }
    } catch (err) {
      setError(
        extractApiError(err, "Unable to load your prediction history.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const filteredPredictions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = predictions.filter((item) => {
      if (riskFilter !== "all") {
        const risk = String(item.risk_level || "").toLowerCase();
        if (risk !== riskFilter) return false;
      }
      if (!q) return true;
      const disease = String(item.predicted_disease || "").toLowerCase();
      const gender = String(item.gender || "").toLowerCase();
      const idStr = String(item.id || "");
      return disease.includes(q) || gender.includes(q) || idStr.includes(q);
    });

    return [...list].sort((a, b) =>
      sortOrder === "newest" ? b.id - a.id : a.id - b.id
    );
  }, [predictions, searchQuery, riskFilter, sortOrder]);

  const averages = useMemo(() => {
    if (predictions.length === 0) return null;
    const sum = predictions.reduce(
      (acc, p) => ({
        bmi: acc.bmi + Number(p.bmi || 0),
        glucose: acc.glucose + Number(p.glucose || 0),
        bp: acc.bp + Number(p.blood_pressure || 0),
      }),
      { bmi: 0, glucose: 0, bp: 0 }
    );
    return {
      bmi: (sum.bmi / predictions.length).toFixed(1),
      glucose: Math.round(sum.glucose / predictions.length),
      bp: Math.round(sum.bp / predictions.length),
    };
  }, [predictions]);

  if (loading) {
    return (
      <div className="page-shell">
        <div className="state-card">
          <div className="state-icon pulse">
            <ChartHistoryIcon size={28} />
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
          <h2>{t("histTitle")}</h2>
          <p>{error}</p>
          <div className="state-actions">
            <button type="button" className="primary-btn" onClick={fetchHistory}>
              <RefreshIcon size={16} />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">{t("histEyebrow")}</span>
          <h1>{t("histTitle")}</h1>
          <p>{t("histSub")}</p>
        </div>

        <Link to="/predict" className="primary-btn">
          <BrainSparkIcon size={17} />
          <span>{t("dashNewPred")}</span>
        </Link>
      </section>

      <section className="history-summary">
        <article className="history-summary-card">
          <div className="summary-icon">
            <ChartHistoryIcon size={20} />
          </div>
          <div>
            <span>{t("dashTotalScreenings")}</span>
            <strong>{predictions.length}</strong>
          </div>
        </article>

        <article className="history-summary-card">
          <div className="summary-icon">
            <ActivityPulseIcon size={20} />
          </div>
          <div>
            <span>Average Vitals</span>
            <strong>
              {averages
                ? `BMI ${averages.bmi} • Glu ${averages.glucose}`
                : "—"}
            </strong>
          </div>
        </article>

        <article className="history-summary-card">
          <div className="summary-icon">
            <ShieldCheckIcon size={20} />
          </div>
          <div>
            <span>{t("dashAccountSecurity")}</span>
            <strong>JWT Protected</strong>
          </div>
        </article>
      </section>

      {predictions.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <ChartHistoryIcon size={30} />
          </div>
          <h2>{t("histEmptyTitle")}</h2>
          <p>{t("histEmptyDesc")}</p>
          <Link to="/predict" className="primary-btn">
            <BrainSparkIcon size={17} />
            <span>{t("dashNewPred")}</span>
          </Link>
        </div>
      ) : (
        <section className="history-list">
          <div className="history-list-header">
            <div>
              <span className="card-label">{t("histEyebrow")}</span>
              <h2>{t("dashLatestTitle")}</h2>
            </div>

            <div className="history-controls">
              <div className="search-input-wrap">
                <SearchIcon size={15} />
                <input
                  type="text"
                  placeholder="Filter by condition or #ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Filter predictions"
                />
              </div>

              <select
                className="sort-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                aria-label="Sort predictions"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>

              <span className="prediction-count">
                {filteredPredictions.length} / {predictions.length}
              </span>
            </div>
          </div>

          <div className="risk-filter-pills">
            {["all", "low", "moderate", "elevated"].map((level) => (
              <button
                key={level}
                type="button"
                className={`preset-pill ${riskFilter === level ? "active" : ""}`}
                onClick={() => setRiskFilter(level)}
              >
                {level === "all"
                  ? "All Records"
                  : `${level.charAt(0).toUpperCase()}${level.slice(1)} Risk`}
              </button>
            ))}
          </div>

          {filteredPredictions.length === 0 ? (
            <div className="empty-inline">
              <h3>No matching records</h3>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setSearchQuery("");
                  setRiskFilter("all");
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="history-cards">
              {filteredPredictions.map((prediction) => {
                const bmiClass = classifyBmi(prediction.bmi);
                const gluClass = classifyGlucose(prediction.glucose);
                const bpClass = classifyBloodPressure(
                  prediction.blood_pressure
                );
                const showConfidence = hasValidConfidence(prediction.confidence);
                const notesOpen = expandedNotesId === prediction.id;
                const hasNotes = Boolean(
                  prediction.reason || prediction.recommendation
                );

                return (
                  <article className="history-card" key={prediction.id}>
                    <div className="history-card-top">
                      <div className="history-card-title">
                        <div className="prediction-number">
                          #{prediction.id}
                        </div>
                        <div>
                          <span>
                            AI Screening
                            {prediction.created_at
                              ? ` • ${new Date(
                                  prediction.created_at
                                ).toLocaleDateString()}`
                              : ""}
                          </span>
                          <h3>
                            {prediction.predicted_disease ||
                              "No Condition Flagged"}
                          </h3>
                        </div>
                      </div>

                      <div className="history-card-badges">
                        {prediction.risk_level && (
                          <span
                            className={`vital-chip ${
                              prediction.risk_level === "Low"
                                ? "success"
                                : prediction.risk_level === "Elevated"
                                ? "danger"
                                : "warning"
                            }`}
                          >
                            {prediction.risk_level} Risk
                          </span>
                        )}
                        {showConfidence ? (
                          <div className="confidence-badge">
                            {prediction.confidence}% Confidence
                          </div>
                        ) : (
                          <div className="confidence-badge neutral">
                            AI Screening
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="health-metrics">
                      <div className="health-metric">
                        <span>Age</span>
                        <strong>{prediction.age}</strong>
                        <small>yrs</small>
                      </div>

                      <div className="health-metric">
                        <span>Gender</span>
                        <strong>{prediction.gender}</strong>
                      </div>

                      <div className="health-metric">
                        <span>BMI</span>
                        <strong>{prediction.bmi}</strong>
                        <small className={`metric-tone ${bmiClass.tone}`}>
                          {bmiClass.label}
                        </small>
                      </div>

                      <div className="health-metric">
                        <span>Glucose</span>
                        <strong>{prediction.glucose}</strong>
                        <small className={`metric-tone ${gluClass.tone}`}>
                          mg/dL • {gluClass.label}
                        </small>
                      </div>

                      <div className="health-metric">
                        <span>Blood Pressure</span>
                        <strong>{prediction.blood_pressure}</strong>
                        <small className={`metric-tone ${bpClass.tone}`}>
                          mmHg • {bpClass.label}
                        </small>
                      </div>
                    </div>

                    {showConfidence && (
                      <div className="history-confidence">
                        <div className="history-confidence-header">
                          <span>Stored Prediction Confidence</span>
                          <strong>{prediction.confidence}%</strong>
                        </div>
                        <div className="history-confidence-bar">
                          <div
                            className="history-confidence-fill"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, Number(prediction.confidence))
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {hasNotes && notesOpen && (
                      <div className="history-notes fade-in">
                        {prediction.reason && (
                          <p>
                            <strong>{t("predWhyTitle")}:</strong>{" "}
                            {prediction.reason}
                          </p>
                        )}
                        {prediction.recommendation && (
                          <p>
                            <strong>{t("predRecTitle")}:</strong>{" "}
                            {prediction.recommendation}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="history-card-footer">
                      <div className="history-footer-left">
                        <span>Saved securely</span>
                        {hasNotes && (
                          <button
                            type="button"
                            className="link-inline-btn"
                            onClick={() =>
                              setExpandedNotesId(notesOpen ? null : prediction.id)
                            }
                          >
                            {notesOpen ? "Hide Analysis" : "View Analysis"}
                          </button>
                        )}
                      </div>

                      <div className="history-footer-actions">
                        {confirmDeleteId === prediction.id ? (
                          <div className="inline-confirm-delete">
                            <button
                              type="button"
                              className="delete-record-btn"
                              onClick={() => handleDelete(prediction.id)}
                              disabled={deletingId === prediction.id}
                            >
                              {deletingId === prediction.id
                                ? "Deleting..."
                                : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              className="link-inline-btn"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="delete-record-btn"
                            onClick={() => setConfirmDeleteId(prediction.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default History;
