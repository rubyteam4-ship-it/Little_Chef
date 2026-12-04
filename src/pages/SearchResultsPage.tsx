import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_FILTERS, filterAndSortRecipes, type RecipeFilterState } from '../lib/filterRecipes';
import { FilterBar } from '../components/shared/FilterBar';
import { RecipeCard } from '../components/recipe/RecipeCard';

export const SearchResultsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { recipes, setAiDrawerOpen } = useApp();
  const { t } = useLanguage();

  const initialQ = searchParams.get('q') || '';

  const [filters, setFilters] = useState<RecipeFilterState>({
    ...DEFAULT_FILTERS,
    query: initialQ,
  });

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setFilters((prev) => ({ ...prev, query: q }));
  }, [searchParams]);

  const handleFilterChange = (next: RecipeFilterState) => {
    setFilters(next);
    if (next.query !== filters.query) {
      setSearchParams(next.query ? { q: next.query } : {}, { replace: true });
    }
  };

  const results = useMemo(() => filterAndSortRecipes(recipes, filters), [recipes, filters]);

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
          {t.filters.searchLabel}
          {filters.query ? `: “${filters.query}”` : ''}
        </h1>
        <p className="text-sm text-[#64584E] mt-1">
          {t.filters.resultsCount.replace('{count}', String(results.length))}
        </p>
      </div>

      <FilterBar filters={filters} onChange={handleFilterChange} onReset={resetFilters} />

      {results.length === 0 ? (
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
          {results.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
