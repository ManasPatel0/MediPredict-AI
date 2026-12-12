import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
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

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-grid">
          <div className="hero-content">
            <span className="hero-pill">
              <SparklesIcon size={15} />
              <span>AI-Assisted Clinical Wellness Screening</span>
            </span>

            <h1>
              Intelligent Health Insights,{" "}
              <span className="text-gradient">Built for Clarity</span>
            </h1>

            <p className="hero-subtitle">
              MediPredict AI analyzes key health indicators — age, BMI, blood
              glucose, and systolic blood pressure — to deliver understandable
              AI screening explanations, personalized lifestyle guidance, and
              secure prediction tracking.
            </p>

            <div className="hero-buttons">
              {isAuthenticated ? (
                <>
                  <Link to="/predict" className="primary-btn">
                    <span>New Health Prediction</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                  <Link to="/dashboard" className="secondary-btn">
                    Open Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/signup" className="primary-btn">
                    <span>Get Started Free</span>
                    <ArrowRightIcon size={17} />
                  </Link>
                  <Link to="/login" className="secondary-btn">
                    Sign In to Account
                  </Link>
                </>
              )}
            </div>

            <div className="hero-trust-row">
              <div className="trust-item">
                <ShieldCheckIcon size={16} />
                <span>JWT &amp; Argon2 Protected</span>
              </div>
              <div className="trust-item">
                <ActivityPulseIcon size={16} />
                <span>5 Core Clinical Metrics</span>
              </div>
              <div className="trust-item">
                <StethoscopeIcon size={16} />
                <span>Doctor-First Disclaimers</span>
              </div>
            </div>
          </div>

          {/* Illustrative Clinical Preview Card */}
          <div className="hero-preview" aria-label="Sample screening workflow preview">
            <div className="preview-card">
              <div className="preview-card-top">
                <div>
                  <span className="eyebrow">SAMPLE WORKFLOW PREVIEW</span>
                  <h3>Patient Vitals Assessment</h3>
                </div>
                <span className="preview-badge">
                  <ActivityPulseIcon size={15} />
                  <span>AI Ready</span>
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
                    <strong>Understandable AI Screening</strong>
                    <p>
                      Clear plain-language reasoning, preventive wellness tips,
                      and automatic history persistence.
                    </p>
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
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>Three Steps to Informed Health Tracking</h2>
            <p>
              Designed for clarity, speed, and responsible healthcare awareness.
            </p>
          </div>

          <div className="workflow-grid">
            <article className="workflow-card">
              <span className="step-num">01</span>
              <h3>Enter Core Vitals</h3>
              <p>
                Input validated biometrics including age, gender, BMI, blood
                glucose, and systolic blood pressure.
              </p>
            </article>

            <article className="workflow-card">
              <span className="step-num">02</span>
              <h3>Review AI Analysis</h3>
              <p>
                Receive an understandable risk screening summary with key
                contributing factors and practical wellness guidance.
              </p>
            </article>

            <article className="workflow-card">
              <span className="step-num">03</span>
              <h3>Track Over Time</h3>
              <p>
                Every assessment is saved securely to your personal account so
                you can monitor trends and share context with your clinician.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="features-section">
        <div className="section-container">
          <div className="section-header">
            <span className="eyebrow">PLATFORM CAPABILITIES</span>
            <h2>Why Choose MediPredict AI?</h2>
            <p>
              Built on modern web security, transparent AI guidance, and
              human-centered clinical UX.
            </p>
          </div>

          <div className="feature-container">
            <article className="feature-card">
              <div className="feature-icon-box">
                <BrainSparkIcon size={22} />
              </div>
              <h3>AI Health Screening</h3>
              <p>
                Evaluates vital health indicators using generative medical AI to
                highlight potential wellness risks quickly.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <StethoscopeIcon size={22} />
              </div>
              <h3>Clear Explanations</h3>
              <p>
                Every insight includes plain-language reasoning and preventive
                lifestyle steps without overwhelming medical jargon.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <ChartHistoryIcon size={22} />
              </div>
              <h3>Prediction History</h3>
              <p>
                Review past assessments, filter records, and inspect how your
                BMI, glucose, and blood pressure evolve over time.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <MessageBotIcon size={22} />
              </div>
              <h3>AI Healthcare Assistant</h3>
              <p>
                Ask plain-language questions about lab metrics, lifestyle
                prevention, and how to prepare for a doctor appointment.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <HospitalBuildingIcon size={22} />
              </div>
              <h3>Hospital Recommendations</h3>
              <p>
                Locate real nearby hospitals and clinics powered by live
                OpenStreetMap directory and interactive map navigation.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon-box">
                <ShieldCheckIcon size={22} />
              </div>
              <h3>Protected Health Account</h3>
              <p>
                Your profile and screening records are guarded by Argon2 password
                hashing and authenticated JWT access controls.
              </p>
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
              <h3>Important Medical Notice</h3>
              <p>
                MediPredict AI is an informational predictive analytics tool.
                Generated screening results are not confirmed medical diagnoses
                and must never replace evaluation, diagnosis, or treatment from a
                qualified physician.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
