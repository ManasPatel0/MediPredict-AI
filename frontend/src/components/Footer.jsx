import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import { MedicalCrossIcon, ShieldCheckIcon } from "./Icons";

function Footer() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-brand-col">
          <Link to="/" className="footer-brand">
            <span className="logo-icon small">
              <MedicalCrossIcon size={16} />
            </span>
            <span>MediPredict AI</span>
          </Link>
          <p className="footer-tagline">{t("footerTagline")}</p>
        </div>

        <div className="footer-links-col">
          <h4>{t("footerPlatform")}</h4>
          <ul>
            <li>
              <Link to="/">{t("navHome")}</Link>
            </li>
            {isAuthenticated ? (
              <>
                <li>
                  <Link to="/assistant">{t("navCareAssistant")}</Link>
                </li>
                <li>
                  <Link to="/dashboard">{t("navDashboard")}</Link>
                </li>
                <li>
                  <Link to="/predict">{t("navPredict")}</Link>
                </li>
                <li>
                  <Link to="/history">{t("navHistory")}</Link>
                </li>
                <li>
                  <Link to="/hospitals">{t("navHospitals")}</Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login">{t("navLogin")}</Link>
                </li>
                <li>
                  <Link to="/signup">{t("navGetStarted")}</Link>
                </li>
              </>
            )}
          </ul>
        </div>

        <div className="footer-disclaimer-col">
          <div className="footer-disclaimer-badge">
            <ShieldCheckIcon size={16} />
            <span>{t("footerDisclaimerTitle")}</span>
          </div>
          <p>{t("footerDisclaimerBody")}</p>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MediPredict AI</span>
        <span>Healthcare Predictive Analytics &amp; Care Guidance</span>
      </div>
    </footer>
  );
}

export default Footer;
