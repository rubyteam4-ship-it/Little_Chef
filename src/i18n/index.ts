import { en, type Translations } from './en';
import { ru } from './ru';
import { uz } from './uz';
import type { Language, LocalizedText } from '../types';

export const TRANSLATIONS: Record<Language, Translations> = {
  en,
  ru,
  uz,
};

export function pickLocalized(text: LocalizedText | undefined, lang: Language): string {
  if (!text) return '';
  return text[lang] || text.en || text.ru || text.uz || '';
}
