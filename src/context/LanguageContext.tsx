import React, { createContext, useContext, useState } from 'react';
import { TRANSLATIONS, pickLocalized } from '../i18n';
import type { Translations } from '../i18n/en';
import type { Language, LocalizedText } from '../types';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  localize: (text: LocalizedText | undefined) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const LANG_KEY = 'lc_language_v1';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY) as Language | null;
    return saved && (saved === 'en' || saved === 'ru' || saved === 'uz') ? saved : 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
  };

  const value: LanguageContextValue = {
    language,
    setLanguage,
    t: TRANSLATIONS[language],
    localize: (text) => pickLocalized(text, language),
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
