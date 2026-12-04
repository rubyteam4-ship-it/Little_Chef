import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { CUISINE_MAP } from '../data/cuisines';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_FILTERS, filterAndSortRecipes, type RecipeFilterState } from '../lib/filterRecipes';
import { RecipeCard } from '../components/recipe/RecipeCard';
import { FilterBar } from '../components/shared/FilterBar';

export const CountryCuisinePage: React.FC = () => {
  const { countrySlug } = useParams<{ countrySlug: string }>();
  const { recipes } = useApp();
  const { localize, t } = useLanguage();

  const cuisine = countrySlug ? CUISINE_MAP[countrySlug] : undefined;

  const [filters, setFilters] = useState<RecipeFilterState>(DEFAULT_FILTERS);

  const countryRecipes = useMemo(
    () => filterAndSortRecipes(recipes, filters, undefined, countrySlug),
    [recipes, countrySlug, filters]
  );

  if (!cuisine) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">Cuisine not found</h1>
        <Link to="/cuisines" className="inline-block px-6 py-3 rounded-full bg-[#E06D3B] text-white font-semibold">
          {t.nav.cuisines}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Link
        to="/cuisines"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#64584E] hover:text-[#E06D3B]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.nav.cuisines}</span>
      </Link>

      {/* Hero Banner */}
      <div className="rounded-[2.25rem] overflow-hidden bg-[#EFE8DC] border border-[#E2D6C3] grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 min-h-[260px]">
          <img
            src={cuisine.image}
            alt={localize(cuisine.name)}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-5 flex flex-col justify-center">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{cuisine.flag}</span>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#E06D3B]">
                {localize(cuisine.countryName)}
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A]">
                {localize(cuisine.name)}
              </h1>
            </div>
          </div>

          <p className="font-display text-lg italic text-[#5F7A61]">{localize(cuisine.tagline)}</p>
          <p className="text-[#64584E] leading-relaxed">{localize(cuisine.description)}</p>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#241E1A] mb-2 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E06D3B]" />
              Signature Ingredients
            </p>
            <div className="flex flex-wrap gap-2">
              {cuisine.signatureIngredients.map((ing, i) => (
                <span
                  key={i}
                  className="px-3.5 py-1.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-xs font-semibold text-[#241E1A]"
                >
                  {localize(ing)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        hideCountry
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {countryRecipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
};
