import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { MedicalCrossIcon, ShieldCheckIcon } from "./Icons";

function Footer() {
  const { isAuthenticated } = useAuth();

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
          <p className="footer-tagline">
            AI-assisted healthcare predictive analytics for wellness insights,
            metric tracking, and clinical decision awareness.
          </p>
        </div>

        <div className="footer-links-col">
          <h4>Platform</h4>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            {isAuthenticated ? (
              <>
                <li>
                  <Link to="/dashboard">Dashboard</Link>
                </li>
                <li>
                  <Link to="/predict">AI Health Prediction</Link>
                </li>
                <li>
                  <Link to="/history">Prediction History</Link>
                </li>
                <li>
                  <Link to="/assistant">AI Healthcare Assistant</Link>
                </li>
                <li>
                  <Link to="/hospitals">Hospital Locator</Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login">Sign In</Link>
                </li>
                <li>
                  <Link to="/signup">Create Account</Link>
                </li>
              </>
            )}
          </ul>
        </div>

        <div className="footer-disclaimer-col">
          <div className="footer-disclaimer-badge">
            <ShieldCheckIcon size={16} />
            <span>Medical Disclaimer</span>
          </div>
          <p>
            MediPredict AI provides informational risk screening insights and is
            not a confirmed medical diagnosis or substitute for care from a
            licensed healthcare professional. In emergencies, contact local
            emergency services immediately.
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MediPredict AI</span>
        <span>Secure Healthcare Predictive Analytics Platform</span>
      </div>
    </footer>
  );
}

export default Footer;
