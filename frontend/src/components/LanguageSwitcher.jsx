import { LANGUAGE_OPTIONS } from "../i18n/translations";
import { useLanguage } from "../context/useLanguage";

function LanguageSwitcher({ variant = "compact" }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className={`lang-switcher ${variant}`}
      role="group"
      aria-label="Language selector"
    >
      {variant === "hero" && (
        <span className="lang-switcher-label">{t("langChooseLabel")}</span>
      )}
      <div className="lang-pill-group">
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            className={`lang-pill-btn ${
              language === opt.code ? "active" : ""
            }`}
            onClick={() => setLanguage(opt.code)}
            aria-pressed={language === opt.code}
          >
            {variant === "compact" ? opt.short : opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default LanguageSwitcher;
