import type { Recipe } from '../types/index.ts';

export interface RecipeFilterState {
  query: string;
  ingredient: string;
  country: string;
  category: string;
  maxTime: string;
  difficulty: string;
  dietary: string;
  sortBy?: 'rating' | 'quickest' | 'calories' | '';
}

export const DEFAULT_FILTERS: RecipeFilterState = {
  query: '',
  ingredient: '',
  country: '',
  category: '',
  maxTime: '',
  difficulty: '',
  dietary: '',
  sortBy: 'rating',
};

const INGREDIENT_GROUPS: string[][] = [
  ['tomato', 'томат', 'помидор', 'pomidor'],
  ['rice', 'рис', 'guruch'],
  ['tofu', 'тофу'],
  ['cheese', 'сыр', 'pishloq', 'pishlog', 'mozzarella', 'моцарелл', 'feta', 'фет', 'mascarpone', 'маскарпоне', 'burrata', 'буррат', 'gruyère', 'gruyere', 'грюйер', 'paneer', 'панир', 'cheddar', 'чеддер', 'sulguni', 'сулугуни', 'брынз', 'ricotta', 'рикотт'],
  ['walnut', 'орех', 'yong‘oq', "yong'oq", 'pecan', 'пекан'],
  ['lemon', 'лимон', 'limon'],
  ['chickpea', 'нут', 'no‘xat', "no'xat"],
];

export function matchesIngredientQuery(haystack: string, rawQuery: string): boolean {
  const iq = rawQuery.trim().toLowerCase();
  if (haystack.includes(iq)) return true;
  const matchedGroup = INGREDIENT_GROUPS.find((group) =>
    group.some((term) => iq.includes(term) || term.includes(iq))
  );
  if (matchedGroup) {
    return matchedGroup.some((term) => haystack.includes(term));
  }
  return false;
}

export function filterAndSortRecipes(
  recipes: Recipe[],
  filters: RecipeFilterState,
  fixedCategory?: string,
  fixedCountry?: string
): Recipe[] {
  const filtered = recipes.filter((r) => {
    if (fixedCategory === 'vegan' && !r.isVegan) return false;
    if (fixedCategory === 'vegetarian' && !r.isVegetarian) return false;
    if (
      fixedCategory &&
      fixedCategory !== 'vegan' &&
      fixedCategory !== 'vegetarian' &&
      r.category !== fixedCategory
    ) {
      return false;
    }

    if (fixedCountry && r.country !== fixedCountry) return false;

    if (filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      const haystack = [
        r.title.en,
        r.title.ru,
        r.title.uz,
        r.description.en,
        r.description.ru,
        r.description.uz,
        r.country,
        r.category,
        ...r.tags,
        ...r.ingredients.flatMap((i) => [i.name.en, i.name.ru, i.name.uz]),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (filters.ingredient.trim()) {
      const iq = filters.ingredient.trim().toLowerCase();
      const hasIng = r.ingredients.some((i) =>
        matchesIngredientQuery(`${i.name.en} ${i.name.ru} ${i.name.uz}`.toLowerCase(), iq)
      );
      if (!hasIng) return false;
    }

    if (!fixedCountry && filters.country && r.country !== filters.country) return false;
    if (filters.category && r.category !== filters.category) return false;

    if (filters.maxTime) {
      const max = Number(filters.maxTime);
      if (max === 61) {
        if (r.totalTimeMinutes < 60) return false;
      } else if (r.totalTimeMinutes > max) {
        return false;
      }
    }

    if (filters.difficulty && r.difficulty !== filters.difficulty) return false;
    if (filters.dietary === 'vegan' && !r.isVegan) return false;
    if (filters.dietary === 'vegetarian' && !r.isVegetarian) return false;
    if (filters.dietary === 'meat' && (r.isVegan || r.isVegetarian)) return false;

    return true;
  });

  if (filters.sortBy === 'quickest') {
    return [...filtered].sort((a, b) => a.totalTimeMinutes - b.totalTimeMinutes);
  }
  if (filters.sortBy === 'calories') {
    return [...filtered].sort((a, b) => a.nutrition.calories - b.nutrition.calories);
  }
  return [...filtered].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
}
