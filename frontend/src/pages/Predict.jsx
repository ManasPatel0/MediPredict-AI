import { useState } from "react";
import { Link } from "react-router-dom";
import api, { extractApiError } from "../services/api";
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

function Predict() {
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [bmi, setBmi] = useState("");
  const [glucose, setGlucose] = useState("");
  const [bloodPressure, setBloodPressure] = useState("");

  // Optional BMI helper state
  const [showBmiHelper, setShowBmiHelper] = useState(false);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submittedMetrics, setSubmittedMetrics] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const bmiPreview = bmi ? classifyBmi(bmi) : null;
  const glucosePreview = glucose ? classifyGlucose(glucose) : null;
  const bpPreview = bloodPressure ? classifyBloodPressure(bloodPressure) : null;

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
    };

    setResult(null);
    setLoading(true);

    try {
      const response = await api.post("/predict", payload);
      setSubmittedMetrics(payload);
      setResult(response.data);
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
      {/* Header */}
      <section className="page-hero-card compact">
        <div className="page-hero-text">
          <span className="eyebrow">AI HEALTH SCREENING</span>
          <h1>AI Health Prediction</h1>
          <p>
            Enter your clinical health metrics below to receive an AI-generated
            screening insight, plain-language explanation, and wellness
            recommendations.
          </p>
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
              <span className="card-label">PATIENT METRICS</span>
              <h2>Health Information</h2>
            </div>
            <div className="card-icon">
              <StethoscopeIcon size={20} />
            </div>
          </div>

          <form className="predict-form" onSubmit={handlePredict} noValidate>
            <div className="form-row-two">
              {/* Age */}
              <div className="form-group">
                <label htmlFor="age">Age (years)</label>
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
                  <small>Valid range: 1 – 120 years</small>
                )}
              </div>

              {/* Gender */}
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <small>Biological / self-reported option</small>
              </div>
            </div>

            {/* BMI */}
            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="bmi">Body Mass Index (BMI)</label>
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
                    {showBmiHelper ? "Hide calculator" : "Calculate BMI"}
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
              {fieldErrors.bmi ? (
                <span className="field-error">{fieldErrors.bmi}</span>
              ) : (
                <small>Normal adult reference: 18.5 – 24.9 kg/m²</small>
              )}
            </div>

            {/* Glucose */}
            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="glucose">Blood Glucose Level (mg/dL)</label>
                {glucosePreview && glucosePreview.label !== "—" && (
                  <span className={`vital-chip ${glucosePreview.tone}`}>
                    {glucosePreview.label}
                  </span>
                )}
              </div>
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
              {fieldErrors.glucose ? (
                <span className="field-error">{fieldErrors.glucose}</span>
              ) : (
                <small>Normal fasting range: 70 – 99 mg/dL</small>
              )}
            </div>

            {/* Blood Pressure */}
            <div className="form-group">
              <div className="label-with-badge">
                <label htmlFor="bloodPressure">
                  Systolic Blood Pressure (mmHg)
                </label>
                {bpPreview && bpPreview.label !== "—" && (
                  <span className={`vital-chip ${bpPreview.tone}`}>
                    {bpPreview.label}
                  </span>
                )}
              </div>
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
              {fieldErrors.bloodPressure ? (
                <span className="field-error">{fieldErrors.bloodPressure}</span>
              ) : (
                <small>Normal systolic reading: &lt; 120 mmHg</small>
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
                <span>Reset</span>
              </button>

              <button
                type="submit"
                className="predict-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="button-spinner" />
                    <span>Analyzing Health Data...</span>
                  </>
                ) : (
                  <>
                    <BrainSparkIcon size={18} />
                    <span>Get AI Prediction</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="prediction-disclaimer">
            <InfoCircleIcon size={17} />
            <p>
              <strong>Medical Disclaimer:</strong> This AI screening is for
              informational and educational purposes only. It is not a
              confirmed medical diagnosis and should never replace care or
              treatment advice from a qualified doctor.
            </p>
          </div>
        </div>

        {/* Result Card */}
        <div className="result-card">
          {loading ? (
            <div className="result-empty">
              <div className="result-empty-icon pulse">
                <ActivityPulseIcon size={32} />
              </div>
              <h2>Running AI Screening...</h2>
              <p>
                Evaluating your health parameters and generating a structured
                clinical explanation.
              </p>
            </div>
          ) : !result ? (
            <div className="result-empty">
              <div className="result-empty-icon">
                <ActivityPulseIcon size={32} />
              </div>
              <h2>Prediction Result</h2>
              <p>
                Submit your vitals on the left to view your AI screening insight,
                contributing factors, and personalized wellness guidance.
              </p>

              <div className="result-features">
                <div>
                  <CheckCircleIcon size={16} />
                  <span>Understandable AI risk analysis</span>
                </div>
                <div>
                  <CheckCircleIcon size={16} />
                  <span>Personalized lifestyle recommendations</span>
                </div>
                <div>
                  <CheckCircleIcon size={16} />
                  <span>Automatic saving to your history</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="result-content fade-in">
              <div className="result-title">
                <div>
                  <span className="card-label">AI SCREENING OUTPUT</span>
                  <h2>Assessment Summary</h2>
                </div>
                <div className="result-check" title="Saved">
                  <CheckCircleIcon size={22} />
                </div>
              </div>

              <div className="prediction-result-box">
                <div className="prediction-result-top">
                  <span>Potential Screening Indicator</span>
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
                    Suggested Department: {result.recommended_specialty}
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
                    Qualitative AI screening output — numerical confidence score
                    is omitted when not backed by a calibrated statistical model.
                  </span>
                </div>
              )}

              {submittedMetrics && (
                <div className="submitted-summary-strip">
                  <span>Age: {submittedMetrics.age}</span>
                  <span>BMI: {submittedMetrics.bmi}</span>
                  <span>Glucose: {submittedMetrics.glucose} mg/dL</span>
                  <span>BP: {submittedMetrics.blood_pressure} mmHg</span>
                </div>
              )}

              <div className="result-detail">
                <div className="detail-icon">
                  <ActivityPulseIcon size={18} />
                </div>
                <div>
                  <h4>Why This Insight Was Generated</h4>
                  <p>
                    {result.reason ||
                      "The AI system evaluated your submitted age, BMI, blood glucose, and blood pressure together."}
                  </p>
                </div>
              </div>

              <div className="result-detail">
                <div className="detail-icon">
                  <StethoscopeIcon size={18} />
                </div>
                <div>
                  <h4>Personalized Health Recommendations</h4>
                  <p>
                    {result.recommendation ||
                      "Discuss these measurements with a licensed healthcare professional for individualized clinical guidance."}
                  </p>
                </div>
              </div>

              <div className="prediction-disclaimer inline">
                <InfoCircleIcon size={16} />
                <p>
                  {result.disclaimer ||
                    "Not a confirmed diagnosis. Always consult a qualified physician before making medical or treatment decisions."}
                </p>
              </div>

              <div className="result-footer-actions">
                <div className="prediction-saved">
                  <CheckCircleIcon size={15} />
                  <span>Saved to history (Record #{result.prediction_id})</span>
                </div>
                <Link to="/history" className="text-link">
                  <span>View History</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </div>

              <div className="result-followup-cta">
                <Link
                  to={`/assistant?predictionId=${result.prediction_id}`}
                  className="secondary-btn small"
                >
                  <MessageBotIcon size={15} />
                  <span>Discuss with AI Assistant</span>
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
                  <span>Find Nearby Hospitals</span>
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
