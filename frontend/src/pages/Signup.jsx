import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api, { extractApiError } from "../services/api";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { getPasswordStrength, validateEmail } from "../utils/healthMetrics";
import {
  ActivityPulseIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  MedicalCrossIcon,
  ShieldCheckIcon,
} from "../components/Icons";

function Signup() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/assistant" replace />;
  }

  const strength = getPasswordStrength(password);

  const validateForm = () => {
    const errors = {};
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      errors.fullName = "Full name is required.";
    } else if (trimmedName.length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password =
        "Password must include at least one letter and one number.";
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!validateForm()) return;

    setLoading(true);
    try {
      await api.post("/signup", {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      setMessage("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        extractApiError(err, "Signup failed. Please review your details and try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-split-shell fade-in">
        {/* Left Clinical Showcase */}
        <div className="auth-showcase">
          <div className="auth-showcase-glow" aria-hidden="true" />
          <div className="auth-showcase-top">
            <span className="hero-pill">
              <ActivityPulseIcon size={15} />
              <span>MediPredict AI</span>
            </span>
            <LanguageSwitcher variant="compact" />
          </div>

          <h2>{t("signupTitle")}</h2>
          <p>{t("signupSub")}</p>

          <ul className="auth-feature-list">
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeCap1Title")}: {t("homeCap1Desc")}</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeCap4Title")}: {t("homeCap4Desc")}</span>
            </li>
            <li>
              <CheckCircleIcon size={17} />
              <span>{t("homeCap5Title")}: {t("homeCap5Desc")}</span>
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
            <h1>{t("signupTitle")}</h1>
            <p>{t("signupSub")}</p>
          </div>

          <form className="auth-form" onSubmit={handleSignup} noValidate>
            <div className="form-group">
              <label htmlFor="fullName">{t("fullNameLabel")}</label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Patient / Clinician Name"
                value={fullName}
                className={fieldErrors.fullName ? "input-invalid" : ""}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                  }
                }}
              />
              {fieldErrors.fullName && (
                <span className="field-error">{fieldErrors.fullName}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="signupEmail">{t("emailLabel")}</label>
              <input
                id="signupEmail"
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
              <label htmlFor="signupPassword">{t("passwordLabel")}</label>
              <div className="password-input-wrap">
                <input
                  id="signupPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters (letter + number)"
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
              {password && (
                <div className="password-strength-row">
                  <div className="strength-bars" aria-hidden="true">
                    {[1, 2, 3, 4].map((level) => (
                      <span
                        key={level}
                        className={`strength-bar ${
                          strength.score >= level ? `active ${strength.tone}` : ""
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`strength-label ${strength.tone}`}>
                    {strength.label}
                  </span>
                </div>
              )}
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">{t("confirmPasswordLabel")}</label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                className={fieldErrors.confirmPassword ? "input-invalid" : ""}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }
                }}
              />
              {fieldErrors.confirmPassword && (
                <span className="field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            {message && (
              <div className="auth-success" role="status">
                <CheckCircleIcon size={16} />
                <span>{message}</span>
              </div>
            )}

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
                  <span>{t("creatingAccountBtn")}</span>
                </>
              ) : (
                t("createAccountBtn")
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              {t("haveAccountText")} <Link to="/login">{t("signInHereLink")}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
