import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { CUISINES } from '../../data/cuisines';
import { useLanguage } from '../../context/LanguageContext';
import type { RecipeFilterState } from '../../lib/filterRecipes';

export type { RecipeFilterState };

interface FilterBarProps {
  filters: RecipeFilterState;
  onChange: (next: RecipeFilterState) => void;
  onReset: () => void;
  hideCategory?: boolean;
  hideCountry?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  onReset,
  hideCategory = false,
  hideCountry = false,
}) => {
  const { t, localize } = useLanguage();

  const update = (key: keyof RecipeFilterState, val: string) => {
    onChange({ ...filters, [key]: val });
  };

  return (
    <div className="bg-[#F6F0E6] border border-[#E2D6C3] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[#241E1A] font-semibold">
          <Filter className="w-4 h-4 text-[#E06D3B]" />
          <span className="text-sm uppercase tracking-wider">{t.filters.searchLabel} &amp; Filters</span>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filters.sortBy || 'rating'}
            onChange={(e) => update('sortBy', e.target.value)}
            aria-label={t.filters.sortBy}
            className="px-3 py-1.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-xs font-semibold text-[#241E1A] focus:outline-none"
          >
            <option value="rating">{t.filters.sortRating}</option>
            <option value="quickest">{t.filters.sortQuickest}</option>
            <option value="calories">{t.filters.sortCalories}</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64584E] hover:text-[#E06D3B] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.filters.clearFilters}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <input
          type="text"
          value={filters.query}
          onChange={(e) => update('query', e.target.value)}
          placeholder={t.nav.searchPlaceholder}
          className="px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] placeholder:text-[#8B7D70] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/30"
        />

        <input
          type="text"
          value={filters.ingredient}
          onChange={(e) => update('ingredient', e.target.value)}
          placeholder={t.filters.ingredientPlaceholder}
          className="px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] placeholder:text-[#8B7D70] focus:outline-none focus:ring-2 focus:ring-[#5F7A61]/30"
        />

        {!hideCountry && (
          <select
            value={filters.country}
            onChange={(e) => update('country', e.target.value)}
            aria-label={t.filters.countryFilter}
            className="px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/30"
          >
            <option value="">{t.filters.allCountries}</option>
            {CUISINES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.flag} {localize(c.name)}
              </option>
            ))}
          </select>
        )}

        {!hideCategory && (
          <select
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            aria-label={t.filters.categoryFilter}
            className="px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/30"
          >
            <option value="">{t.filters.allCategories}</option>
            {CATEGORIES.filter((c) => c.slug !== 'vegan' && c.slug !== 'vegetarian').map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {localize(cat.name)}
              </option>
            ))}
          </select>
        )}

        <select
          value={filters.maxTime}
          onChange={(e) => update('maxTime', e.target.value)}
          aria-label={t.filters.timeFilter}
          className="px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/30"
        >
          <option value="">{t.filters.anyTime}</option>
          <option value="15">{t.filters.under15}</option>
          <option value="20">{t.filters.under20}</option>
          <option value="30">{t.filters.under30}</option>
          <option value="60">{t.filters.under60}</option>
          <option value="61">{t.filters.over60}</option>
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={filters.difficulty}
            onChange={(e) => update('difficulty', e.target.value)}
            aria-label={t.filters.difficultyFilter}
            className="px-3 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/30"
          >
            <option value="">{t.filters.allDifficulties}</option>
            <option value="easy">{t.recipe.difficulties.easy}</option>
            <option value="medium">{t.recipe.difficulties.medium}</option>
            <option value="hard">{t.recipe.difficulties.hard}</option>
          </select>

          <select
            value={filters.dietary}
            onChange={(e) => update('dietary', e.target.value)}
            aria-label={t.filters.dietaryFilter}
            className="px-3 py-2.5 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#5F7A61]/30"
          >
            <option value="">{t.filters.allDietary}</option>
            <option value="vegan">{t.filters.veganOnly}</option>
            <option value="vegetarian">{t.filters.vegetarianOnly}</option>
            <option value="meat">{t.filters.meatOnly}</option>
          </select>
        </div>
      </div>

      {/* Quick Ingredient Pills */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64584E] mr-1">
          {t.filters.ingredientFilter}:
        </span>
        {t.filters.quickIngredients.map((ing) => {
          const active = filters.ingredient.toLowerCase() === ing.toLowerCase();
          return (
            <button
              key={ing}
              type="button"
              onClick={() => update('ingredient', active ? '' : ing)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#5F7A61] text-white'
                  : 'bg-[#FDFBF7] hover:bg-[#EFE8DC] border border-[#E2D6C3] text-[#241E1A]'
              }`}
            >
              {ing}
            </button>
          );
        })}
      </div>
    </div>
  );
};
