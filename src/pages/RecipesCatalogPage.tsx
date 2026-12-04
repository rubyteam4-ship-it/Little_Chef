import React, { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CATEGORY_MAP } from '../data/categories';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_FILTERS, filterAndSortRecipes, type RecipeFilterState } from '../lib/filterRecipes';
import { FilterBar } from '../components/shared/FilterBar';
import { RecipeCard } from '../components/recipe/RecipeCard';
import type { CategorySlug } from '../types';

export const RecipesCatalogPage: React.FC = () => {
  const { categorySlug } = useParams<{ categorySlug?: CategorySlug }>();
  const [searchParams] = useSearchParams();
  const { recipes, setAiDrawerOpen } = useApp();
  const { localize, t } = useLanguage();

  const initialMaxTime = searchParams.get('maxTime') || '';

  const [filters, setFilters] = useState<RecipeFilterState>({
    ...DEFAULT_FILTERS,
    maxTime: initialMaxTime,
  });

  const activeCategory = categorySlug ? CATEGORY_MAP[categorySlug] : undefined;
  const pageTitle = activeCategory ? localize(activeCategory.name) : t.nav.allRecipes;
  const pageSubtitle = activeCategory
    ? localize(activeCategory.description)
    : t.home.categoriesSubtitle;

  const filteredRecipes = useMemo(
    () => filterAndSortRecipes(recipes, filters, categorySlug),
    [recipes, categorySlug, filters]
  );

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-8 sm:p-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[#E06D3B]">
          Little_Chef Collection
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A] mt-2">
          {pageTitle}
        </h1>
        <p className="text-[#64584E] mt-2 max-w-2xl">{pageSubtitle}</p>
      </div>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        hideCategory={Boolean(categorySlug && categorySlug !== 'vegan' && categorySlug !== 'vegetarian')}
      />

      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#64584E]">
          {t.filters.resultsCount.replace('{count}', String(filteredRecipes.length))}
        </p>
      </div>

      {filteredRecipes.length === 0 ? (
        <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-12 text-center space-y-4">
          <p className="text-[#64584E] max-w-md mx-auto">{t.filters.noResults}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-[#241E1A] text-white text-sm font-semibold cursor-pointer"
            >
              {t.filters.clearFilters}
            </button>
            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#5F7A61] text-white text-sm font-semibold cursor-pointer"
            >
              {t.nav.aiChef}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
