import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { RecipeCard } from '../components/recipe/RecipeCard';

export const FavoritesPage: React.FC = () => {
  const { recipes, favorites } = useApp();
  const { t } = useLanguage();

  const savedRecipes = recipes.filter((r) => favorites.includes(r.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-8">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E06D3B] mb-1">
          <Heart className="w-4 h-4 fill-current" />
          <span>Cookbook</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
          {t.favorites.title}
        </h1>
        <p className="text-[#64584E] mt-1">{t.favorites.subtitle}</p>
      </div>

      {savedRecipes.length === 0 ? (
        <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-12 text-center space-y-4">
          <Heart className="w-10 h-10 text-[#E06D3B] mx-auto" />
          <h2 className="font-display text-2xl font-bold text-[#241E1A]">
            {t.favorites.emptyTitle}
          </h2>
          <p className="text-sm text-[#64584E] max-w-md mx-auto">{t.favorites.emptySubtitle}</p>
          <Link
            to="/recipes"
            className="inline-block px-6 py-3 rounded-full bg-[#E06D3B] text-white text-sm font-semibold"
          >
            {t.favorites.browseBtn}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {savedRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
