import type { Recipe } from '../types';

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
        `${i.name.en} ${i.name.ru} ${i.name.uz}`.toLowerCase().includes(iq)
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
