import { useCallback, useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./useLanguage";
import { translate } from "../i18n/translations";

const STORAGE_KEY = "medipredict_language";
const SUPPORTED = new Set(["en", "hi", "hinglish"]);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && SUPPORTED.has(saved) ? saved : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language === "hi" ? "hi" : "en";
  }, [language]);

  const setLanguage = useCallback((nextLang) => {
    const valid = SUPPORTED.has(nextLang) ? nextLang : "en";
    setLanguageState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const t = useCallback((key) => translate(language, key), [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
    }),
    [language, setLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
