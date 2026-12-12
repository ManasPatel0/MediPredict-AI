import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import { useTheme } from "../context/useTheme";
import { useUserLocation } from "../context/useLocationContext";
import LanguageSwitcher from "./LanguageSwitcher";
import {
  CloseIcon,
  LogoutIcon,
  MapPinIcon,
  MedicalCrossIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
} from "./Icons";

function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { userLocation, openLocationPrompt, clearLocation } = useUserLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    clearLocation();
    logout();
    navigate("/login", { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  const navClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  const userInitial = user?.full_name?.trim()?.charAt(0).toUpperCase() || "U";
  const shortLoc = userLocation?.label
    ? userLocation.label.split(",")[0].slice(0, 16)
    : t("navSetLocation");

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <span className="logo-icon">
            <MedicalCrossIcon size={20} />
          </span>
          <span className="logo-text">
            MediPredict <span className="logo-accent">AI</span>
          </span>
        </Link>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>

        <nav
          className={`navbar-links ${menuOpen ? "open" : ""}`}
          aria-label="Primary navigation"
        >
          <NavLink to="/" end className={navClass} onClick={closeMenu}>
            {t("navHome")}
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink
                to="/assistant"
                className={navClass}
                onClick={closeMenu}
              >
                {t("navCareAssistant")}
              </NavLink>
              <NavLink
                to="/dashboard"
                className={navClass}
                onClick={closeMenu}
              >
                {t("navDashboard")}
              </NavLink>
              <NavLink to="/predict" className={navClass} onClick={closeMenu}>
                {t("navPredict")}
              </NavLink>
              <NavLink to="/history" className={navClass} onClick={closeMenu}>
                {t("navHistory")}
              </NavLink>
              <NavLink to="/hospitals" className={navClass} onClick={closeMenu}>
                {t("navHospitals")}
              </NavLink>

              <div className="nav-user-group">
                <button
                  type="button"
                  className="theme-toggle-btn"
                  onClick={toggleTheme}
                  title={
                    theme === "aurora"
                      ? "Switch to Ocean Sky theme"
                      : "Switch to Midnight Aurora theme"
                  }
                  aria-label="Toggle color theme"
                >
                  {theme === "aurora" ? (
                    <SunIcon size={15} />
                  ) : (
                    <MoonIcon size={15} />
                  )}
                </button>

                <LanguageSwitcher variant="compact" />

                <button
                  type="button"
                  className="nav-location-pill"
                  onClick={() => {
                    closeMenu();
                    openLocationPrompt();
                  }}
                  title={userLocation?.label || t("navSetLocation")}
                >
                  <MapPinIcon size={14} />
                  <span>{shortLoc}</span>
                </button>

                {user?.full_name && (
                  <span className="nav-user-pill" title={user.email}>
                    <span className="nav-user-avatar">{userInitial}</span>
                    <span className="nav-user-name">{user.full_name}</span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="logout-btn"
                >
                  <LogoutIcon size={16} />
                  <span>{t("navLogout")}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth-group">
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                title={
                  theme === "aurora"
                    ? "Switch to Ocean Sky theme"
                    : "Switch to Midnight Aurora theme"
                }
                aria-label="Toggle color theme"
              >
                {theme === "aurora" ? (
                  <SunIcon size={15} />
                ) : (
                  <MoonIcon size={15} />
                )}
              </button>
              <LanguageSwitcher variant="compact" />
              <NavLink to="/login" className={navClass} onClick={closeMenu}>
                {t("navLogin")}
              </NavLink>
              <Link
                to="/signup"
                className="nav-signup"
                onClick={closeMenu}
              >
                {t("navGetStarted")}
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
