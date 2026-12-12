import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import LanguageSwitcher from "../components/LanguageSwitcher";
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

function Home() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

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

          {/* Illustrative Clinical Preview Card */}
          <div className="hero-preview" aria-label="Sample screening workflow preview">
            <div className="preview-card">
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

              <div className="preview-metrics-grid">
                <div className="preview-metric">
                  <span>Age</span>
                  <strong>34 yrs</strong>
                </div>
                <div className="preview-metric">
                  <span>BMI</span>
                  <strong>23.4 kg/m²</strong>
                  <em className="tone-pill success">Normal</em>
                </div>
                <div className="preview-metric">
                  <span>Glucose</span>
                  <strong>94 mg/dL</strong>
                  <em className="tone-pill success">Fasting OK</em>
                </div>
                <div className="preview-metric">
                  <span>Blood Pressure</span>
                  <strong>118 mmHg</strong>
                  <em className="tone-pill success">Optimal</em>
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
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="workflow-section">
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">{t("homeHowEyebrow")}</span>
            <h2>{t("homeHowTitle")}</h2>
            <p>{t("homeHowSub")}</p>
          </div>

          <div className="workflow-grid">
            <article className="workflow-card">
              <span className="step-num">01</span>
              <h3>{t("homeStep1Title")}</h3>
              <p>{t("homeStep1Desc")}</p>
            </article>

            <article className="workflow-card">
              <span className="step-num">02</span>
              <h3>{t("homeStep2Title")}</h3>
              <p>{t("homeStep2Desc")}</p>
            </article>

            <article className="workflow-card">
              <span className="step-num">03</span>
              <h3>{t("homeStep3Title")}</h3>
              <p>{t("homeStep3Desc")}</p>
            </article>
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
