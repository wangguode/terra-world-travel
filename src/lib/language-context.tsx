"use client";

import React, {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";

export type Language = "en" | "zh";

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
});

// Static exports render in English. Read the saved preference after hydration.
const subscribe = () => () => {};
const storedLanguage = (): Language => {
  try {
    return localStorage.getItem("terra_lang") === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const saved = useSyncExternalStore(
    subscribe,
    storedLanguage,
    (): Language => "en",
  );
  const [override, setOverride] = useState<Language | null>(null);
  const lang = override ?? saved;

  const setLang = (newLang: Language) => {
    setOverride(newLang);
    try {
      localStorage.setItem("terra_lang", newLang);
    } catch {
      /* Keep the preference in memory when storage is blocked. */
    }
  };

  const toggleLang = () => {
    const nextLang = lang === "en" ? "zh" : "en";
    setLang(nextLang);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
