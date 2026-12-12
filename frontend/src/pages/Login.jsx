import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import { useUserLocation } from "../context/useLocationContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { validateEmail } from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  MedicalCrossIcon,
  ShieldCheckIcon,
} from "../components/Icons";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loginWithToken, sessionMessage, clearSessionMessage } =
    useAuth();
  const { t } = useLanguage();
  const { userLocation, openLocationPrompt } = useUserLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/assistant" replace />;
  }

  const fromPath = location.state?.from?.pathname || "/assistant";

  const validateForm = () => {
    const errors = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    if (!password) errors.password = "Password is required.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    clearSessionMessage();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append("username", email.trim().toLowerCase());
      formData.append("password", password);

      const response = await api.post("/login", formData, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      loginWithToken(response.data.access_token);
      if (!userLocation) {
        openLocationPrompt();
      }
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(
        extractApiError(
          err,
          "Login failed. Please verify your email and password."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-split-shell fade-in">
        {/* Left Interactive Clinical Showcase */}
        <div className="auth-showcase">
          <div className="auth-showcase-glow" aria-hidden="true" />
          <div className="auth-showcase-top">
            <span className="hero-pill">
              <ActivityPulseIcon size={15} />
              <span>MediPredict AI</span>
            </span>
            <LanguageSwitcher variant="compact" />
          </div>

          <h2>{t("homeTitleStart")} {t("homeTitleAccent")}</h2>
          <p>{t("homeSubtitle")}</p>

          <ul className="auth-feature-list">
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeStep1Title")}: {t("homeStep1Desc")}</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeStep2Title")}: {t("homeStep2Desc")}</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeStep3Title")}: {t("homeStep3Desc")}</span>
            </li>
          </ul>

          <div className="auth-showcase-badge">
            <ShieldCheckIcon size={18} />
            <span>{t("homeTrust1")}</span>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon">
              <MedicalCrossIcon size={24} />
            </div>
            <h1>{t("loginTitle")}</h1>
            <p>{t("loginSub")}</p>
          </div>

          {sessionMessage && !error && (
            <div className="auth-warning" role="status">
              <AlertTriangleIcon size={16} />
              <span>{sessionMessage}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label htmlFor="email">{t("emailLabel")}</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                className={fieldErrors.email ? "input-invalid" : ""}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                }}
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="password">{t("passwordLabel")}</label>
              <div className="password-input-wrap">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  className={fieldErrors.password ? "input-invalid" : ""}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-btn shiny-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="button-spinner" />
                  <span>{t("signingInBtn")}</span>
                </>
              ) : (
                t("signInBtn")
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              {t("noAccountText")}{" "}
              <Link to="/signup">{t("createFreeAccountLink")}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
