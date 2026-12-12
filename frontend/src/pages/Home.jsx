import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import { useScrollReveal } from "../hooks/useReveal";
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

const CARE_MODULES = [
  {
    id: "triage",
    tab: "Care Chatbot",
    badge: "Conversational Triage",
    title: "Understand Symptoms in Plain Language",
    desc: "Chat naturally in English, Hindi, or Hinglish. The assistant evaluates whether symptoms appear mild or urgent, explains possible factors, and asks how you want to proceed.",
    highlights: ["English, हिंदी & Hinglish", "Red-flag emergency guard", "Doctor vs Home Care permission"],
  },
  {
    id: "remedies",
    tab: "Home Remedies",
    badge: "Non-Critical Self-Care",
    title: "Dedicated Checklist Outside the Chat",
    desc: "When you choose home remedies for mild symptoms, a dedicated side workspace displays structured non-pharmacological care steps, precautions, and doctor warning signs.",
    highlights: ["Interactive daily checklist", "Precautions & what to avoid", "Clear when-to-see-doctor alerts"],
  },
  {
    id: "map",
    tab: "In-App Route Map",
    badge: "OpenStreetMap + OSRM",
    title: "Real Nearby Hospitals & Turn-by-Turn Routes",
    desc: "Using your GPS or city, MediPredict locates genuine OpenStreetMap hospitals and renders street-level turn-by-turn directions directly inside the app.",
    highlights: ["Zero external redirects", "Live GPS position tracking", "Distance & drive ETA per hospital"],
  },
  {
    id: "screening",
    tab: "AI Vitals Check",
    badge: "Metabolic & BP Insights",
    title: "Track BMI, Glucose & Blood Pressure Over Time",
    desc: "Submit your five core vitals to receive clear risk screening explanations, track trends on interactive Dashboard charts, and keep full history.",
    highlights: ["No fabricated confidence", "Interactive Dashboard trends", "Argon2 & JWT protected records"],
  },
];

const FAQ_ITEMS = [
  {
    q: "Is MediPredict AI providing a confirmed medical diagnosis?",
    a: "No. MediPredict AI offers informational health screening insights and wellness education only. Always consult a licensed doctor for diagnosis or treatment.",
  },
  {
    q: "Where does hospital and route data come from?",
    a: "Hospital locations and street-level turn-by-turn routes come directly from live OpenStreetMap services (Nominatim, Overpass, Photon, and OSRM) with zero fabricated hospital entries.",
  },
  {
    q: "How does language switching work?",
    a: "Choose English, हिंदी, or Hinglish from the Home screen or Navbar anytime. Both the interface and AI screening/chatbot responses adapt to your selected language.",
  },
  {
    q: "How is my personal health data protected?",
    a: "Passwords are hashed using Argon2, API access requires verified JWT bearer tokens, and screening history is strictly isolated per user account.",
  },
];

function Home() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [simBmi, setSimBmi] = useState(23.4);
  const [simGlucose, setSimGlucose] = useState(94);
  const [simBp, setSimBp] = useState(118);
  const [activeStep, setActiveStep] = useState(0);
  const [activeModuleId, setActiveModuleId] = useState("triage");
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [workflowRef, workflowVisible] = useScrollReveal();
  const [modulesRef, modulesVisible] = useScrollReveal();
  const [featuresRef, featuresVisible] = useScrollReveal();
  const [faqRef, faqVisible] = useScrollReveal();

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

  const activeModule =
    CARE_MODULES.find((m) => m.id === activeModuleId) || CARE_MODULES[0];

  return (
    <div className="home-page">
      {/* Animated Ambient Hero Section */}
      <section className="hero-section">
        <div className="hero-ambient-orb orb-1" aria-hidden="true" />
        <div className="hero-ambient-orb orb-2" aria-hidden="true" />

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

            {/* Animated Live ECG Wave Accent */}
            <div className="hero-ecg-strip" aria-hidden="true">
              <svg viewBox="0 0 360 38" className="ecg-svg">
                <path
                  d="M0 20 L65 20 L78 20 L86 8 L96 32 L106 4 L116 34 L124 20 L185 20 L198 20 L206 10 L216 30 L226 6 L235 32 L244 20 L360 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="ecg-path"
                />
              </svg>
            </div>

            <div className="hero-buttons">
              {isAuthenticated ? (
                <>
                  <Link to="/assistant" className="primary-btn shiny-btn">
                    <span>{t("homeCareBtn")}</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                  <Link to="/dashboard" className="secondary-btn">
                    {t("homeDashboardBtn")}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/signup" className="primary-btn shiny-btn">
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
            <div className="preview-card interactive glass-card">
              <div className="preview-card-top">
                <div>
                  <span className="eyebrow">{t("homePreviewEyebrow")}</span>
                  <h3>{t("homePreviewTitle")}</h3>
                </div>
                <span className="preview-badge live-dot-badge">
                  <span className="pulse-dot-green" />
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
      <section
        ref={workflowRef}
        className={`workflow-section reveal-block ${workflowVisible ? "is-visible" : ""}`}
      >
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
                className={`workflow-card interactive stagger-card ${
                  activeStep === idx ? "active" : ""
                }`}
                style={{ transitionDelay: `${idx * 70}ms` }}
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

      {/* Interactive Experience Explorer Tabs */}
      <section
        ref={modulesRef}
        className={`explorer-section reveal-block ${modulesVisible ? "is-visible" : ""}`}
      >
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">INTERACTIVE WORKSPACE TOUR</span>
            <h2>Explore the MediPredict Care Experience</h2>
            <p>Click each module to inspect how MediPredict AI guides you step by step.</p>
          </div>

          <div className="explorer-shell">
            <div className="explorer-tabs" role="tablist" aria-label="Platform module tour">
              {CARE_MODULES.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={activeModuleId === mod.id}
                  className={`explorer-tab-btn ${
                    activeModuleId === mod.id ? "active" : ""
                  }`}
                  onClick={() => setActiveModuleId(mod.id)}
                >
                  <span>{mod.tab}</span>
                  <ArrowRightIcon size={14} />
                </button>
              ))}
            </div>

            <div key={activeModule.id} className="explorer-stage fade-in" role="tabpanel">
              <span className="hero-pill small-pill">{activeModule.badge}</span>
              <h3>{activeModule.title}</h3>
              <p>{activeModule.desc}</p>
              <div className="explorer-highlights">
                {activeModule.highlights.map((item) => (
                  <span key={item} className="vital-chip success">
                    ✓ {item}
                  </span>
                ))}
              </div>
              <div className="explorer-cta-row">
                <Link
                  to={isAuthenticated ? "/assistant" : "/signup"}
                  className="primary-btn shiny-btn"
                >
                  <span>{isAuthenticated ? t("homeCareBtn") : t("homeStartBtn")}</span>
                  <ArrowRightIcon size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section
        ref={featuresRef}
        className={`features-section reveal-block ${featuresVisible ? "is-visible" : ""}`}
      >
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">{t("homeCapEyebrow")}</span>
            <h2>{t("homeCapTitle")}</h2>
            <p>{t("homeCapSub")}</p>
          </div>

          <div className="feature-container">
            {[
              { Icon: BrainSparkIcon, title: t("homeCap1Title"), desc: t("homeCap1Desc") },
              { Icon: StethoscopeIcon, title: t("homeCap2Title"), desc: t("homeCap2Desc") },
              { Icon: ChartHistoryIcon, title: t("homeCap3Title"), desc: t("homeCap3Desc") },
              { Icon: MessageBotIcon, title: t("homeCap4Title"), desc: t("homeCap4Desc") },
              { Icon: HospitalBuildingIcon, title: t("homeCap5Title"), desc: t("homeCap5Desc") },
              { Icon: ShieldCheckIcon, title: t("homeCap6Title"), desc: t("homeCap6Desc") },
            ].map(({ Icon, title, desc }, idx) => (
              <article
                key={title}
                className="feature-card stagger-card"
                style={{ transitionDelay: `${idx * 60}ms` }}
              >
                <div className="feature-icon-box">
                  <Icon size={22} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section
        ref={faqRef}
        className={`faq-section reveal-block ${faqVisible ? "is-visible" : ""}`}
      >
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">FREQUENTLY ASKED</span>
            <h2>Transparency &amp; Safety Questions</h2>
          </div>

          <div className="faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className={`faq-item ${isOpen ? "open" : ""}`}
                >
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="faq-plus">{isOpen ? "−" : "+"}</span>
                  </button>
                  <div className="faq-panel">
                    <div className="faq-panel-inner">
                      <p>{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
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
