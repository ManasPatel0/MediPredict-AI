import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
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
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (predictionId) => {
    if (!window.confirm(`Delete screening record #${predictionId}?`)) {
      return;
    }
    setDeletingId(predictionId);
    try {
      await api.delete(`/history/${predictionId}`);
      setPredictions((prev) => prev.filter((item) => item.id !== predictionId));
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
      setPredictions(Array.isArray(response.data) ? response.data : []);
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
      if (!q) return true;
      const disease = String(item.predicted_disease || "").toLowerCase();
      const gender = String(item.gender || "").toLowerCase();
      const idStr = String(item.id || "");
      return disease.includes(q) || gender.includes(q) || idStr.includes(q);
    });

    return [...list].sort((a, b) =>
      sortOrder === "newest" ? b.id - a.id : a.id - b.id
    );
  }, [predictions, searchQuery, sortOrder]);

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
          <h2>Loading Prediction History...</h2>
          <p>Retrieving your saved health screening records securely.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <div className="state-card error">
          <div className="state-icon error">!</div>
          <h2>Unable to Load History</h2>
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
      {/* Header */}
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">HEALTH RECORD LOG</span>
          <h1>Prediction History</h1>
          <p>
            Track your previous AI health screening assessments, submitted
            vitals, and health metric trends over time.
          </p>
        </div>

        <Link to="/predict" className="primary-btn">
          <BrainSparkIcon size={17} />
          <span>New Prediction</span>
        </Link>
      </section>

      {/* Summary Cards */}
      <section className="history-summary">
        <article className="history-summary-card">
          <div className="summary-icon">
            <ChartHistoryIcon size={20} />
          </div>
          <div>
            <span>Total Predictions</span>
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
                : "No records yet"}
            </strong>
          </div>
        </article>

        <article className="history-summary-card">
          <div className="summary-icon">
            <ShieldCheckIcon size={20} />
          </div>
          <div>
            <span>Data Protection</span>
            <strong>User-Scoped JWT</strong>
          </div>
        </article>
      </section>

      {/* Empty State */}
      {predictions.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <ChartHistoryIcon size={30} />
          </div>
          <h2>No Predictions Yet</h2>
          <p>
            You haven&apos;t completed any health screenings yet. Run your first
            AI health prediction to start tracking your health records here.
          </p>
          <Link to="/predict" className="primary-btn">
            <BrainSparkIcon size={17} />
            <span>Run First Prediction</span>
          </Link>
        </div>
      ) : (
        <section className="history-list">
          <div className="history-list-header">
            <div>
              <span className="card-label">YOUR RECORDS</span>
              <h2>Previous Screenings</h2>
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
                {filteredPredictions.length} of {predictions.length}
              </span>
            </div>
          </div>

          {filteredPredictions.length === 0 ? (
            <div className="empty-inline">
              <h3>No matching records</h3>
              <p>Try clearing your search filter to see all predictions.</p>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSearchQuery("")}
              >
                Clear Filter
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
                        <small>years</small>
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

                    {(prediction.reason || prediction.recommendation) && (
                      <div className="history-notes">
                        {prediction.reason && (
                          <p>
                            <strong>Analysis:</strong> {prediction.reason}
                          </p>
                        )}
                        {prediction.recommendation && (
                          <p>
                            <strong>Guidance:</strong>{" "}
                            {prediction.recommendation}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="history-card-footer">
                      <span>Saved securely to your account</span>
                      <div className="history-footer-actions">
                        <span>Record #{prediction.id}</span>
                        <button
                          type="button"
                          className="delete-record-btn"
                          onClick={() => handleDelete(prediction.id)}
                          disabled={deletingId === prediction.id}
                        >
                          {deletingId === prediction.id ? "Deleting..." : "Delete"}
                        </button>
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
