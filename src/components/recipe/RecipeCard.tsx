import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Flame, Heart, Sprout, Leaf } from 'lucide-react';
import { CUISINE_MAP } from '../../data/cuisines';
import { CATEGORY_MAP } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { StarRating } from '../shared/StarRating';
import type { Recipe } from '../../types';

interface RecipeCardProps {
  recipe: Recipe;
  compact?: boolean;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, compact = false }) => {
  const { isFavorite, toggleFavorite } = useApp();
  const { localize, t } = useLanguage();

  const saved = isFavorite(recipe.id);
  const cuisine = CUISINE_MAP[recipe.country];
  const category = CATEGORY_MAP[recipe.category];

  return (
    <article className="group bg-[#FDFBF7] rounded-3xl border border-[#E2D6C3]/80 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <div className={`relative overflow-hidden ${compact ? 'h-44' : 'h-56'}`}>
        <Link to={`/recipe/${recipe.slug}`} className="block w-full h-full">
          <img
            src={recipe.image}
            alt={localize(recipe.title)}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>
        <div className="absolute inset-0 bg-gradient-to-t from-[#241E1A]/55 via-transparent to-transparent pointer-events-none" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {cuisine && (
            <Link
              to={`/cuisines/${cuisine.slug}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FDFBF7]/92 backdrop-blur-sm text-xs font-semibold text-[#241E1A] hover:bg-white transition-colors"
            >
              <span>{cuisine.flag}</span>
              <span>{localize(cuisine.name)}</span>
            </Link>
          )}
          {recipe.isVegan ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5F7A61]/95 text-white text-xs font-semibold">
              <Sprout className="w-3 h-3" />
              {t.recipe.veganBadge}
            </span>
          ) : recipe.isVegetarian ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#7A946B]/95 text-white text-xs font-semibold">
              <Leaf className="w-3 h-3" />
              {t.recipe.vegetarianBadge}
            </span>
          ) : null}
        </div>

        {/* Favorite button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(recipe.id);
          }}
          aria-label={saved ? t.recipe.savedFavorite : t.recipe.saveFavorite}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all cursor-pointer ${
            saved
              ? 'bg-[#E06D3B] text-white shadow-md scale-105'
              : 'bg-[#FDFBF7]/88 text-[#241E1A] hover:bg-white hover:text-[#E06D3B]'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom image pill */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white/95">
          <span className="px-2.5 py-1 rounded-full bg-[#241E1A]/55 backdrop-blur-sm font-medium">
            {category ? localize(category.name) : recipe.category}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#241E1A]/55 backdrop-blur-sm font-medium">
            <Flame className="w-3.5 h-3.5 text-[#F4A261]" />
            {recipe.nutrition.calories} {t.recipe.kcal}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <StarRating rating={recipe.rating} size="sm" />
            <span className="text-xs font-semibold text-[#241E1A]">{recipe.rating.toFixed(1)}</span>
            <span className="text-xs text-[#8B7D70]">({recipe.reviewCount})</span>
          </div>
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#EFE8DC] text-[#64584E]">
            {t.recipe.difficulties[recipe.difficulty]}
          </span>
        </div>

        <Link to={`/recipe/${recipe.slug}`} className="block mb-2">
          <h3 className="font-display text-xl font-semibold text-[#241E1A] group-hover:text-[#E06D3B] transition-colors line-clamp-2 leading-snug">
            {localize(recipe.title)}
          </h3>
        </Link>

        {!compact && (
          <p className="text-sm text-[#64584E] line-clamp-2 mb-4 leading-relaxed flex-1">
            {localize(recipe.description)}
          </p>
        )}

        <div className="pt-3 mt-auto border-t border-[#EFE8DC] flex items-center justify-between text-xs text-[#64584E] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#E06D3B]" />
            {recipe.totalTimeMinutes} {t.recipe.minutes}
          </span>
          <span>
            {recipe.servings} {t.recipe.servings.toLowerCase()}
          </span>
        </div>
      </div>
    </article>
  );
};
