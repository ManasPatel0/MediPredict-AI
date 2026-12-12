import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import LanguageSwitcher from "../components/LanguageSwitcher";
import {
  classifyBloodPressure,
  classifyBmi,
  classifyGlucose,
} from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  ArrowRightIcon,
  BrainSparkIcon,
  ChartHistoryIcon,
  HospitalBuildingIcon,
  InfoCircleIcon,
  MessageBotIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "../components/Icons";

const PREVIEW_PRESETS = [
  { id: "optimal", label: "Optimal", bmi: 22.4, glucose: 92, bp: 116 },
  { id: "borderline", label: "Borderline", bmi: 26.8, glucose: 114, bp: 126 },
  { id: "elevated", label: "Elevated", bmi: 31.2, glucose: 148, bp: 142 },
];

function Home() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [simBmi, setSimBmi] = useState(23.4);
  const [simGlucose, setSimGlucose] = useState(94);
  const [simBp, setSimBp] = useState(118);
  const [activeStep, setActiveStep] = useState(0);

  const bmiClass = classifyBmi(simBmi);
  const gluClass = classifyGlucose(simGlucose);
  const bpClass = classifyBloodPressure(simBp);

  const applyPreset = (preset) => {
    setSimBmi(preset.bmi);
    setSimGlucose(preset.glucose);
    setSimBp(preset.bp);
  };

  const steps = [
    { num: "01", title: t("homeStep1Title"), desc: t("homeStep1Desc") },
    { num: "02", title: t("homeStep2Title"), desc: t("homeStep2Desc") },
    { num: "03", title: t("homeStep3Title"), desc: t("homeStep3Desc") },
  ];

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-grid">
          <div className="hero-content">
            <div className="hero-top-controls">
              <span className="hero-pill">
                <SparklesIcon size={15} />
                <span>{t("homeBadge")}</span>
              </span>
              <LanguageSwitcher variant="hero" />
            </div>

            <h1>
              {t("homeTitleStart")}{" "}
              <span className="text-gradient">{t("homeTitleAccent")}</span>
            </h1>

            <p className="hero-subtitle">{t("homeSubtitle")}</p>

            <div className="hero-buttons">
              {isAuthenticated ? (
                <>
                  <Link to="/assistant" className="primary-btn">
                    <span>{t("homeCareBtn")}</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                  <Link to="/dashboard" className="secondary-btn">
                    {t("homeDashboardBtn")}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/signup" className="primary-btn">
                    <span>{t("homeStartBtn")}</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                  <Link to="/login" className="secondary-btn">
                    {t("homeSignInBtn")}
                  </Link>
                </>
              )}
            </div>

            <div className="hero-trust-row">
              <div className="trust-item">
                <ShieldCheckIcon size={16} />
                <span>{t("homeTrust1")}</span>
              </div>
              <div className="trust-item">
                <ActivityPulseIcon size={16} />
                <span>{t("homeTrust2")}</span>
              </div>
              <div className="trust-item">
                <StethoscopeIcon size={16} />
                <span>{t("homeTrust3")}</span>
              </div>
            </div>
          </div>

          {/* Interactive Vitals Reference Simulator Card */}
          <div className="hero-preview" aria-label="Interactive vitals workflow preview">
            <div className="preview-card interactive">
              <div className="preview-card-top">
                <div>
                  <span className="eyebrow">{t("homePreviewEyebrow")}</span>
                  <h3>{t("homePreviewTitle")}</h3>
                </div>
                <span className="preview-badge">
                  <ActivityPulseIcon size={15} />
                  <span>{t("homePreviewReady")}</span>
                </span>
              </div>

              <div className="preview-preset-bar">
                {PREVIEW_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-pill ${
                      simBmi === preset.bmi &&
                      simGlucose === preset.glucose &&
                      simBp === preset.bp
                        ? "active"
                        : ""
                    }`}
                    onClick={() => applyPreset(preset)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="preview-sliders-stack">
                <div className="sim-slider-row">
                  <div className="sim-slider-head">
                    <span>BMI: <strong>{simBmi} kg/m²</strong></span>
                    <em className={`tone-pill ${bmiClass.tone}`}>{bmiClass.label}</em>
                  </div>
                  <input
                    type="range"
                    min="16"
                    max="40"
                    step="0.2"
                    value={simBmi}
                    onChange={(e) => setSimBmi(Number(e.target.value))}
                    aria-label="Simulate BMI"
                  />
                </div>

                <div className="sim-slider-row">
                  <div className="sim-slider-head">
                    <span>Glucose: <strong>{simGlucose} mg/dL</strong></span>
                    <em className={`tone-pill ${gluClass.tone}`}>{gluClass.label}</em>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="220"
                    step="1"
                    value={simGlucose}
                    onChange={(e) => setSimGlucose(Number(e.target.value))}
                    aria-label="Simulate Glucose"
                  />
                </div>

                <div className="sim-slider-row">
                  <div className="sim-slider-head">
                    <span>Systolic BP: <strong>{simBp} mmHg</strong></span>
                    <em className={`tone-pill ${bpClass.tone}`}>{bpClass.label}</em>
                  </div>
                  <input
                    type="range"
                    min="85"
                    max="180"
                    step="1"
                    value={simBp}
                    onChange={(e) => setSimBp(Number(e.target.value))}
                    aria-label="Simulate Systolic Blood Pressure"
                  />
                </div>
              </div>

              <div className="preview-output">
                <div className="preview-output-row">
                  <BrainSparkIcon size={18} />
                  <div>
                    <strong>{t("homePreviewOutputTitle")}</strong>
                    <p>{t("homePreviewOutputDesc")}</p>
                  </div>
                </div>
                <Link
                  to={isAuthenticated ? "/predict" : "/signup"}
                  className="preview-cta-link"
                >
                  <span>{isAuthenticated ? t("predSubmit") : t("homeStartBtn")}</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive How It Works */}
      <section className="workflow-section">
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">{t("homeHowEyebrow")}</span>
            <h2>{t("homeHowTitle")}</h2>
            <p>{t("homeHowSub")}</p>
          </div>

          <div className="workflow-grid">
            {steps.map((step, idx) => (
              <article
                key={step.num}
                className={`workflow-card interactive ${
                  activeStep === idx ? "active" : ""
                }`}
                onMouseEnter={() => setActiveStep(idx)}
                onClick={() => setActiveStep(idx)}
              >
                <span className="step-num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="features-section">
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">{t("homeCapEyebrow")}</span>
            <h2>{t("homeCapTitle")}</h2>
            <p>{t("homeCapSub")}</p>
          </div>

          <div className="feature-container">
            <article className="feature-card">
              <div className="feature-icon-box">
                <BrainSparkIcon size={22} />
              </div>
              <h3>{t("homeCap1Title")}</h3>
              <p>{t("homeCap1Desc")}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <StethoscopeIcon size={22} />
              </div>
              <h3>{t("homeCap2Title")}</h3>
              <p>{t("homeCap2Desc")}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <ChartHistoryIcon size={22} />
              </div>
              <h3>{t("homeCap3Title")}</h3>
              <p>{t("homeCap3Desc")}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <MessageBotIcon size={22} />
              </div>
              <h3>{t("homeCap4Title")}</h3>
              <p>{t("homeCap4Desc")}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <HospitalBuildingIcon size={22} />
              </div>
              <h3>{t("homeCap5Title")}</h3>
              <p>{t("homeCap5Desc")}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <ShieldCheckIcon size={22} />
              </div>
              <h3>{t("homeCap6Title")}</h3>
              <p>{t("homeCap6Desc")}</p>
            </article>
          </div>
        </div>
      </section>

      {/* Responsible AI Disclaimer Banner */}
      <section className="disclaimer-section">
        <div className="section-container">
          <div className="medical-banner">
            <div className="medical-banner-icon">
              <InfoCircleIcon size={22} />
            </div>
            <div>
              <h3>{t("homeNoticeTitle")}</h3>
              <p>{t("homeNoticeBody")}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
