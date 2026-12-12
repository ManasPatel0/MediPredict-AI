import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useLanguage } from "../context/useLanguage";
import { useToast } from "../context/useToast";
import {
  classifyBloodPressure,
  classifyBmi,
  classifyGlucose,
  hasValidConfidence,
  validateHealthInputs,
} from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  ArrowRightIcon,
  BrainSparkIcon,
  CheckCircleIcon,
  HospitalBuildingIcon,
  InfoCircleIcon,
  MessageBotIcon,
  RefreshIcon,
  StethoscopeIcon,
} from "../components/Icons";

const QUICK_SAMPLE_PROFILES = [
  { label: "Optimal Adult", age: "29", gender: "Female", bmi: "21.8", glucose: "88", bloodPressure: "114" },
  { label: "Borderline Glucose", age: "43", gender: "Male", bmi: "26.5", glucose: "116", bloodPressure: "126" },
  { label: "Elevated Cardiometabolic", age: "54", gender: "Male", bmi: "31.0", glucose: "152", bloodPressure: "144" },
];

const ANALYSIS_STEPS = [
  "Validating clinical ranges...",
  "Evaluating metabolic & cardiovascular markers...",
  "Preparing plain-language recommendations...",
];

function computeGaugePercent(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.min(96, Math.max(4, ((num - min) / (max - min)) * 100));
}

function Predict() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [bmi, setBmi] = useState("");
  const [glucose, setGlucose] = useState("");
  const [bloodPressure, setBloodPressure] = useState("");

  const [showBmiHelper, setShowBmiHelper] = useState(false);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submittedMetrics, setSubmittedMetrics] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);

  const bmiPreview = bmi ? classifyBmi(bmi) : null;
  const glucosePreview = glucose ? classifyGlucose(glucose) : null;
  const bpPreview = bloodPressure ? classifyBloodPressure(bloodPressure) : null;

  useEffect(() => {
    if (!loading) {
      setAnalysisStep(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setAnalysisStep((prev) => (prev + 1) % ANALYSIS_STEPS.length);
    }, 1100);
    return () => window.clearInterval(timer);
  }, [loading]);

  const applySampleProfile = (sample) => {
    setAge(sample.age);
    setGender(sample.gender);
    setBmi(sample.bmi);
    setGlucose(sample.glucose);
    setBloodPressure(sample.bloodPressure);
    setFieldErrors({});
    setError("");
  };

  const calculateBmi = () => {
    const h = Number(heightCm) / 100;
    const w = Number(weightKg);
    if (h > 0.5 && h < 2.6 && w > 15 && w < 350) {
      const computed = (w / (h * h)).toFixed(1);
      setBmi(computed);
      setFieldErrors((prev) => ({ ...prev, bmi: "" }));
    }
  };

  const handleReset = () => {
    setAge("");
    setGender("Male");
    setBmi("");
    setGlucose("");
    setBloodPressure("");
    setFieldErrors({});
    setError("");
    setResult(null);
    setSubmittedMetrics(null);
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setError("");

    const validationErrors = validateHealthInputs({
      age,
      gender,
      bmi,
      glucose,
      bloodPressure,
    });
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      age: Number(age),
      gender,
      bmi: Number(bmi),
      glucose: Number(glucose),
      blood_pressure: Number(bloodPressure),
      language,
    };

    setResult(null);
    setLoading(true);

    try {
      const response = await api.post("/predict", payload);
      setSubmittedMetrics(payload);
      setResult(response.data);
      showToast(`Screening saved (Record #${response.data.prediction_id})`);
    } catch (err) {
      setError(
        extractApiError(
          err,
          "Prediction request failed. Please verify your inputs or try again later."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const showConfidence = result && hasValidConfidence(result.confidence);

  return (
    <div className="predict-page">
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">{t("predEyebrow")}</span>
          <h1>{t("predTitle")}</h1>
          <p>{t("predSub")}</p>
        </div>

        <div className="predict-header-icon">
          <BrainSparkIcon size={28} />
        </div>
      </section>

      <div className="predict-layout">
        {/* Input Form Card */}
        <div className="predict-card">
          <div className="predict-card-header">
            <div>
              <span className="card-label">{t("predPatientMetrics")}</span>
              <h2>{t("predHealthInfo")}</h2>
            </div>
            <div className="card-icon">
              <StethoscopeIcon size={20} />
            </div>
          </div>

          <div className="sample-presets-strip">
            <span className="preset-label">Quick Fill:</span>
            {QUICK_SAMPLE_PROFILES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                className="preset-pill"
                onClick={() => applySampleProfile(sample)}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <form className="predict-form" onSubmit={handlePredict} noValidate>
            <div className="form-row-two">
              <div className="form-group">
                <label htmlFor="age">{t("predAge")}</label>
                <input
                  id="age"
                  type="number"
                  min="1"
                  max="120"
                  placeholder="e.g. 34"
                  value={age}
                  className={fieldErrors.age ? "input-invalid" : ""}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (fieldErrors.age) {
                      setFieldErrors((prev) => ({ ...prev, age: "" }));
                    }
                  }}
                />
                {fieldErrors.age ? (
                  <span className="field-error">{fieldErrors.age}</span>
                ) : (
                  <small>1 – 120</small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="gender">{t("predGender")}</label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="bmi">{t("predBmi")}</label>
                <div className="label-actions">
                  {bmiPreview && bmiPreview.label !== "—" && (
                    <span className={`vital-chip ${bmiPreview.tone}`}>
                      {bmiPreview.label}
                    </span>
                  )}
                  <button
                    type="button"
                    className="link-inline-btn"
                    onClick={() => setShowBmiHelper((prev) => !prev)}
                  >
                    {showBmiHelper ? "Hide" : "Calculate BMI"}
                  </button>
                </div>
              </div>

              {showBmiHelper && (
                <div className="bmi-helper-box">
                  <input
                    type="number"
                    placeholder="Height (cm)"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Weight (kg)"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                  <button
                    type="button"
                    className="secondary-btn small"
                    onClick={calculateBmi}
                  >
                    Apply
                  </button>
                </div>
              )}

              <div className="input-slider-combo">
                <input
                  id="bmi"
                  type="number"
                  step="0.1"
                  min="10"
                  max="80"
                  placeholder="e.g. 22.8"
                  value={bmi}
                  className={fieldErrors.bmi ? "input-invalid" : ""}
                  onChange={(e) => {
                    setBmi(e.target.value);
                    if (fieldErrors.bmi) {
                      setFieldErrors((prev) => ({ ...prev, bmi: "" }));
                    }
                  }}
                />
                <input
                  type="range"
                  min="12"
                  max="45"
                  step="0.5"
                  value={bmi || 22.5}
                  onChange={(e) => {
                    setBmi(e.target.value);
                    if (fieldErrors.bmi) {
                      setFieldErrors((prev) => ({ ...prev, bmi: "" }));
                    }
                  }}
                  aria-label="BMI slider"
                />
              </div>
              {fieldErrors.bmi ? (
                <span className="field-error">{fieldErrors.bmi}</span>
              ) : (
                <small>18.5 – 24.9 kg/m² (normal)</small>
              )}
            </div>

            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="glucose">{t("predGlucose")}</label>
                {glucosePreview && glucosePreview.label !== "—" && (
                  <span className={`vital-chip ${glucosePreview.tone}`}>
                    {glucosePreview.label}
                  </span>
                )}
              </div>
              <div className="input-slider-combo">
                <input
                  id="glucose"
                  type="number"
                  step="0.1"
                  min="20"
                  max="600"
                  placeholder="e.g. 95"
                  value={glucose}
                  className={fieldErrors.glucose ? "input-invalid" : ""}
                  onChange={(e) => {
                    setGlucose(e.target.value);
                    if (fieldErrors.glucose) {
                      setFieldErrors((prev) => ({ ...prev, glucose: "" }));
                    }
                  }}
                />
                <input
                  type="range"
                  min="50"
                  max="260"
                  step="1"
                  value={glucose || 95}
                  onChange={(e) => {
                    setGlucose(e.target.value);
                    if (fieldErrors.glucose) {
                      setFieldErrors((prev) => ({ ...prev, glucose: "" }));
                    }
                  }}
                  aria-label="Glucose slider"
                />
              </div>
              {fieldErrors.glucose ? (
                <span className="field-error">{fieldErrors.glucose}</span>
              ) : (
                <small>70 – 99 mg/dL (fasting normal)</small>
              )}
            </div>

            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="bloodPressure">{t("predBp")}</label>
                {bpPreview && bpPreview.label !== "—" && (
                  <span className={`vital-chip ${bpPreview.tone}`}>
                    {bpPreview.label}
                  </span>
                )}
              </div>
              <div className="input-slider-combo">
                <input
                  id="bloodPressure"
                  type="number"
                  step="0.1"
                  min="40"
                  max="260"
                  placeholder="e.g. 118"
                  value={bloodPressure}
                  className={fieldErrors.bloodPressure ? "input-invalid" : ""}
                  onChange={(e) => {
                    setBloodPressure(e.target.value);
                    if (fieldErrors.bloodPressure) {
                      setFieldErrors((prev) => ({ ...prev, bloodPressure: "" }));
                    }
                  }}
                />
                <input
                  type="range"
                  min="75"
                  max="200"
                  step="1"
                  value={bloodPressure || 118}
                  onChange={(e) => {
                    setBloodPressure(e.target.value);
                    if (fieldErrors.bloodPressure) {
                      setFieldErrors((prev) => ({ ...prev, bloodPressure: "" }));
                    }
                  }}
                  aria-label="Blood pressure slider"
                />
              </div>
              {fieldErrors.bloodPressure ? (
                <span className="field-error">{fieldErrors.bloodPressure}</span>
              ) : (
                <small>&lt; 120 mmHg (normal systolic)</small>
              )}
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-actions-row">
              <button
                type="button"
                className="secondary-btn"
                onClick={handleReset}
                disabled={loading}
              >
                <RefreshIcon size={15} />
                <span>{t("predReset")}</span>
              </button>

              <button
                type="submit"
                className="predict-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="button-spinner" />
                    <span>{t("predAnalyzing")}</span>
                  </>
                ) : (
                  <>
                    <BrainSparkIcon size={18} />
                    <span>{t("predSubmit")}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="prediction-disclaimer">
            <InfoCircleIcon size={17} />
            <p>{t("homeNoticeBody")}</p>
          </div>
        </div>

        {/* Result Card */}
        <div className="result-card">
          {loading ? (
            <div className="result-empty">
              <div className="result-empty-icon pulse">
                <ActivityPulseIcon size={32} />
              </div>
              <h2>{t("predAnalyzing")}</h2>
              <p className="analysis-step-text">
                {ANALYSIS_STEPS[analysisStep]}
              </p>
              <div className="analysis-progress-dots" aria-hidden="true">
                {ANALYSIS_STEPS.map((_, idx) => (
                  <span
                    key={idx}
                    className={`progress-dot ${
                      idx <= analysisStep ? "active" : ""
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : !result ? (
            <div className="result-empty">
              <div className="result-empty-icon">
                <ActivityPulseIcon size={32} />
              </div>
              <h2>{t("predResultTitle")}</h2>
              <p>{t("predSub")}</p>

              <div className="result-features">
                <div>
                  <CheckCircleIcon size={16} />
                  <span>{t("homeCap2Title")}</span>
                </div>
                <div>
                  <CheckCircleIcon size={16} />
                  <span>{t("predRecTitle")}</span>
                </div>
                <div>
                  <CheckCircleIcon size={16} />
                  <span>{t("homeCap3Title")}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="result-content fade-in">
              <div className="result-title">
                <div>
                  <span className="card-label">{t("predEyebrow")}</span>
                  <h2>{t("predResultTitle")}</h2>
                </div>
                <div className="result-check" title="Saved">
                  <CheckCircleIcon size={22} />
                </div>
              </div>

              <div className="prediction-result-box">
                <div className="prediction-result-top">
                  <span>Screening Indicator</span>
                  {result.risk_level && (
                    <span
                      className={`vital-chip ${
                        result.risk_level === "Low"
                          ? "success"
                          : result.risk_level === "Elevated"
                          ? "danger"
                          : "warning"
                      }`}
                    >
                      {result.risk_level} Risk
                    </span>
                  )}
                </div>
                <h3>{result.predicted_disease || "No Specific Condition Flagged"}</h3>
                {result.recommended_specialty && (
                  <small className="specialty-tag">
                    Department: {result.recommended_specialty}
                  </small>
                )}
              </div>

              {showConfidence ? (
                <div className="confidence-section">
                  <div className="confidence-header">
                    <span>Model Confidence</span>
                    <strong>{result.confidence}%</strong>
                  </div>
                  <div className="confidence-bar">
                    <div
                      className="confidence-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(result.confidence)))}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="confidence-note">
                  <InfoCircleIcon size={15} />
                  <span>
                    Qualitative AI screening output — calibrated probability is
                    not fabricated.
                  </span>
                </div>
              )}

              {submittedMetrics && (
                <div className="vitals-gauge-grid">
                  <div className="gauge-item">
                    <div className="gauge-head">
                      <span>BMI</span>
                      <strong>{submittedMetrics.bmi}</strong>
                    </div>
                    <div className="gauge-track">
                      <div
                        className="gauge-pin"
                        style={{
                          left: `${computeGaugePercent(
                            submittedMetrics.bmi,
                            12,
                            42
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="gauge-item">
                    <div className="gauge-head">
                      <span>Glucose</span>
                      <strong>{submittedMetrics.glucose} mg/dL</strong>
                    </div>
                    <div className="gauge-track">
                      <div
                        className="gauge-pin"
                        style={{
                          left: `${computeGaugePercent(
                            submittedMetrics.glucose,
                            50,
                            220
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="gauge-item">
                    <div className="gauge-head">
                      <span>Systolic BP</span>
                      <strong>{submittedMetrics.blood_pressure} mmHg</strong>
                    </div>
                    <div className="gauge-track">
                      <div
                        className="gauge-pin"
                        style={{
                          left: `${computeGaugePercent(
                            submittedMetrics.blood_pressure,
                            80,
                            190
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="result-detail">
                <div className="detail-icon">
                  <ActivityPulseIcon size={18} />
                </div>
                <div>
                  <h4>{t("predWhyTitle")}</h4>
                  <p>{result.reason}</p>
                </div>
              </div>

              <div className="result-detail">
                <div className="detail-icon">
                  <StethoscopeIcon size={18} />
                </div>
                <div>
                  <h4>{t("predRecTitle")}</h4>
                  <p>{result.recommendation}</p>
                </div>
              </div>

              <div className="prediction-disclaimer inline">
                <InfoCircleIcon size={16} />
                <p>{result.disclaimer || t("homeNoticeBody")}</p>
              </div>

              <div className="result-footer-actions">
                <div className="prediction-saved">
                  <CheckCircleIcon size={15} />
                  <span>#{result.prediction_id}</span>
                </div>
                <Link to="/history" className="text-link">
                  <span>{t("navHistory")}</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </div>

              <div className="result-followup-cta">
                <Link
                  to={`/assistant?predictionId=${result.prediction_id}`}
                  className="secondary-btn small"
                >
                  <MessageBotIcon size={15} />
                  <span>{t("predDiscussBtn")}</span>
                </Link>
                <Link
                  to={`/hospitals${
                    result.recommended_specialty
                      ? `?specialty=${encodeURIComponent(
                          result.recommended_specialty
                        )}`
                      : ""
                  }`}
                  className="secondary-btn small"
                >
                  <HospitalBuildingIcon size={15} />
                  <span>{t("predHospitalsBtn")}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Predict;
