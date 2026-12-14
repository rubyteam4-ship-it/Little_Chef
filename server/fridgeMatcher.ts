import { GoogleGenAI, Type } from '@google/genai';
import { INITIAL_RECIPES } from '../src/data/recipes.ts';
import { matchesIngredientQuery } from '../src/lib/filterRecipes.ts';
import type { Language, Recipe } from '../src/types/index.ts';
import { stateStore } from './stateStore.ts';

export interface FridgeMatchItem {
  recipe: Recipe;
  matchPercent: number;
  matchedIngredients: string[];
  missingIngredients: { name: string; quantity: number; unit: string; aisle: Recipe['ingredients'][0]['aisle'] }[];
}

export interface FridgeMatchResponse {
  chefSummary: string;
  substitutionTip: string;
  usedGemini: boolean;
  matches: FridgeMatchItem[];
}

function normalizeIngredientTokens(rawInput: string): string[] {
  return rawInput
    .toLowerCase()
    .split(/[,;\n/+]+|\s+и\s+|\s+and\s+|\s+va\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

function scoreCatalogByIngredients(
  rawQuery: string,
  lang: Language,
  options?: { maxMinutes?: number; dietary?: 'all' | 'vegan' | 'vegetarian'; limit?: number }
): FridgeMatchItem[] {
  const tokens = normalizeIngredientTokens(rawQuery);
  const queryWords = rawQuery
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const searchTerms = tokens.length > 0 ? tokens : queryWords;
  const allRecipes = [...stateStore.getCommunityRecipes(), ...INITIAL_RECIPES];

  const filtered = allRecipes.filter((r) => {
    if (options?.maxMinutes && r.totalTimeMinutes > options.maxMinutes) return false;
    if (options?.dietary === 'vegan' && !r.isVegan) return false;
    if (options?.dietary === 'vegetarian' && !r.isVegetarian && !r.isVegan) return false;
    return true;
  });

  const scored: FridgeMatchItem[] = [];

  for (const recipe of filtered) {
    const matchedNames: string[] = [];
    const missingList: FridgeMatchItem['missingIngredients'] = [];

    for (const ing of recipe.ingredients) {
      const ingName = ing.name[lang] || ing.name.en;
      const haystack = `${ing.name.en} ${ing.name.ru} ${ing.name.uz}`.toLowerCase();
      const isMatch = searchTerms.some((term) => {
        if (matchesIngredientQuery(haystack, term)) return true;
        return haystack.includes(term) || (term.length >= 4 && haystack.includes(term.slice(0, -1)));
      });

      if (isMatch) {
        matchedNames.push(ingName);
      } else {
        missingList.push({
          name: ingName,
          quantity: ing.quantity,
          unit: ing.unit[lang] || ing.unit.en,
          aisle: ing.aisle,
        });
      }
    }

    // Also reward direct title/tag/cuisine hits
    const titleHay = `${recipe.title.en} ${recipe.title.ru} ${recipe.title.uz} ${recipe.tags.join(' ')} ${recipe.country}`.toLowerCase();
    let titleBonus = 0;
    for (const word of queryWords) {
      if (titleHay.includes(word)) titleBonus += 1;
    }

    if (matchedNames.length === 0 && titleBonus === 0) continue;

    const baseRatio =
      recipe.ingredients.length > 0
        ? Math.round((matchedNames.length / recipe.ingredients.length) * 100)
        : 50;
    const matchPercent = Math.min(98, Math.max(25, baseRatio + titleBonus * 12));

    scored.push({
      recipe,
      matchPercent,
      matchedIngredients: matchedNames,
      missingIngredients: missingList,
    });
  }

  scored.sort(
    (a, b) =>
      b.matchedIngredients.length - a.matchedIngredients.length ||
      b.matchPercent - a.matchPercent ||
      b.recipe.rating - a.recipe.rating
  );

  return scored.slice(0, options?.limit ?? 5);
}

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

export async function matchFridgeRecipes(params: {
  query: string;
  language: Language;
  maxMinutes?: number;
  dietary?: 'all' | 'vegan' | 'vegetarian';
  limit?: number;
}): Promise<FridgeMatchResponse> {
  const { query, language, maxMinutes, dietary = 'all', limit = 4 } = params;
  const candidates = scoreCatalogByIngredients(query, language, { maxMinutes, dietary, limit: 10 });

  // Fallback if query had no direct ingredient match
  const pool =
    candidates.length > 0
      ? candidates
      : INITIAL_RECIPES.filter((r) => r.isPopular)
          .slice(0, 4)
          .map((recipe) => ({
            recipe,
            matchPercent: 40,
            matchedIngredients: [],
            missingIngredients: recipe.ingredients.map((i) => ({
              name: i.name[language] || i.name.en,
              quantity: i.quantity,
              unit: i.unit[language] || i.unit.en,
              aisle: i.aisle,
            })),
          }));

  const topMatches = pool.slice(0, limit);
  const langNames: Record<Language, string> = {
    ru: 'Russian',
    en: 'English',
    uz: 'Uzbek',
  };

  const ai = getGeminiClient();
  if (ai && candidates.length > 0) {
    try {
      const compactCandidates = candidates.map((c) => ({
        id: c.recipe.id,
        title: c.recipe.title[language] || c.recipe.title.en,
        cuisine: c.recipe.country,
        timeMin: c.recipe.totalTimeMinutes,
        matched: c.matchedIngredients,
        missingCount: c.missingIngredients.length,
      }));

      const prompt = `You are the Little_Chef culinary assistant.
User query / fridge ingredients: "${query}"
Respond in ${langNames[language]}.
Pick the best 1-${limit} recipe IDs strictly from this JSON list (never invent IDs):
${JSON.stringify(compactCandidates)}

Return JSON with:
- selectedIds: ordered array of matching recipe IDs from the list above
- chefSummary: 1-2 warm helpful sentences explaining why these dishes fit the user's ingredients
- substitutionTip: 1 practical short substitution tip for missing ingredients.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              selectedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              chefSummary: { type: Type.STRING },
              substitutionTip: { type: Type.STRING },
            },
            required: ['selectedIds', 'chefSummary', 'substitutionTip'],
          },
        },
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text) as {
          selectedIds?: string[];
          chefSummary?: string;
          substitutionTip?: string;
        };
        const reordered: FridgeMatchItem[] = [];
        for (const id of parsed.selectedIds || []) {
          const found = candidates.find((c) => c.recipe.id === id);
          if (found && !reordered.some((r) => r.recipe.id === id)) {
            reordered.push(found);
          }
        }
        for (const c of candidates) {
          if (reordered.length >= limit) break;
          if (!reordered.some((r) => r.recipe.id === c.recipe.id)) {
            reordered.push(c);
          }
        }
        return {
          chefSummary: parsed.chefSummary || buildDefaultSummary(language, query, reordered.length),
          substitutionTip: parsed.substitutionTip || buildDefaultTip(language),
          usedGemini: true,
          matches: reordered.slice(0, limit),
        };
      }
    } catch {
      // Fall back smoothly to deterministic catalog matching
    }
  }

  return {
    chefSummary: buildDefaultSummary(language, query, candidates.length),
    substitutionTip: buildDefaultTip(language),
    usedGemini: false,
    matches: topMatches,
  };
}

function buildDefaultSummary(lang: Language, query: string, count: number): string {
  if (lang === 'ru') {
    return count > 0
      ? `По вашим продуктам («${query}») подобраны лучшие блюда из каталога Little_Chef. Недостающие ингредиенты можно сразу отправить в список покупок.`
      : `Точных совпадений по всем продуктам немного, но вот популярные блюда Little_Chef, которые легко приготовить сегодня.`;
  }
  if (lang === 'uz') {
    return count > 0
      ? `Mahsulotlaringiz («${query}») bo‘yicha Little_Chef katalogidan eng mos retseptlar tanlandi. Yetishmayotgan masalliqlarni xarid ro‘yxatiga qo‘shishingiz mumkin.`
      : `Aniq mosliklar kam topildi, ammo bugun tayyorlash uchun mashhur Little_Chef taomlarini tavsiya qilamiz.`;
  }
  return count > 0
    ? `Matched these Little_Chef dishes from your ingredients ("${query}"). You can add any missing items straight to your synced shopping list.`
    : `Here are top-rated Little_Chef picks you can easily customize with pantry staples.`;
}

function buildDefaultTip(lang: Language): string {
  if (lang === 'ru') {
    return 'Совет шефа: сметану легко заменить греческим йогуртом, а свежую зелень — сушёными травами (в 3 раза меньше по объёму).';
  }
  if (lang === 'uz') {
    return 'Oshpaz maslahati: smetanani yunon yogurti bilan, yangi ko‘katlarni esa quritilgan o‘tlar bilan almashtirish mumkin.';
  }
  return 'Chef tip: Plain yogurt swaps cleanly for sour cream, and dried herbs work at 1/3 the volume of fresh herbs.';
}
