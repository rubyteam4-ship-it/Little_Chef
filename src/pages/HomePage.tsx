import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Clock,
  Flame,
  Mail,
  Sparkles,
  Sprout,
  UtensilsCrossed,
} from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { CUISINES, CUISINE_MAP } from '../data/cuisines';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { dataService } from '../lib/dataService';
import { RecipeCard } from '../components/recipe/RecipeCard';
import { SearchBar } from '../components/shared/SearchBar';
import { AiChefAssistantPanel } from '../components/shared/AiChefAssistant';
import { StarRating } from '../components/shared/StarRating';

export const HomePage: React.FC = () => {
  const { recipes, dailyRecipe, notify } = useApp();
  const { language, localize, t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const popularRecipes = recipes.filter((r) => r.isPopular).slice(0, 4);
  const quickRecipes = recipes.filter((r) => r.totalTimeMinutes <= 30).slice(0, 4);
  const plantRecipes = recipes.filter((r) => r.isVegan || r.isVegetarian).slice(0, 4);
  const dailyCuisine = CUISINE_MAP[dailyRecipe.country];

  const handleQuickPill = (pill: string) => {
    const lower = pill.toLowerCase();
    if (lower.includes('30')) {
      navigate('/recipes?maxTime=30');
    } else if (lower.includes('vegan') || lower.includes('веган')) {
      navigate('/recipes/vegan');
    } else if (lower.includes('dessert') || lower.includes('десерт') || lower.includes('shirin')) {
      navigate('/recipes/desserts');
    } else if (lower.includes('soup') || lower.includes('суп') || lower.includes('sho‘rva')) {
      navigate('/recipes/first-courses');
    } else {
      navigate(`/search?q=${encodeURIComponent(pill)}`);
    }
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    await dataService.subscribeNewsletter(email.trim(), language);
    setSubscribed(true);
    setEmail('');
    notify(t.home.newsletterSuccess, 'success');
  };

  return (
    <div className="space-y-20 pb-8">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F6F0E6] via-[#FDFBF7] to-[#EFE8DC] border-b border-[#E2D6C3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EEF3EE] border border-[#5F7A61]/25 text-[#475E49] text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#E06D3B]" />
                <span>{t.home.heroEyebrow}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#241E1A] leading-[1.1] tracking-tight">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#64584E] max-w-2xl leading-relaxed">
                {t.home.heroSubtitle}
              </p>

              <SearchBar className="max-w-2xl" />

              {/* Quick search pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {t.home.heroQuickPills.map((pill) => (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => handleQuickPill(pill)}
                    className="px-3.5 py-1.5 rounded-full bg-[#FDFBF7] hover:bg-[#E06D3B] hover:text-white border border-[#E2D6C3] text-xs font-medium text-[#241E1A] transition-colors cursor-pointer"
                  >
                    {pill}
                  </button>
                ))}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 max-w-md pt-4 border-t border-[#E2D6C3]">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#E06D3B]">
                    {recipes.length}+
                  </p>
                  <p className="text-xs text-[#64584E] font-medium">{t.home.heroStatRecipes}</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#5F7A61]">12</p>
                  <p className="text-xs text-[#64584E] font-medium">{t.home.heroStatCuisines}</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#241E1A]">3</p>
                  <p className="text-xs text-[#64584E] font-medium">{t.home.heroStatLanguages}</p>
                </div>
              </div>
            </div>

            {/* Hero Editorial Collage */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-[#FDFBF7] bg-[#F6F0E6] aspect-square">
                <img
                  src="/images/hero-table.jpg"
                  alt="International Little_Chef dish"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Floating Recipe Card Preview */}
              <Link
                to={`/recipe/${dailyRecipe.slug}`}
                className="hidden sm:flex items-center gap-3 p-3.5 rounded-2xl bg-[#FDFBF7]/95 backdrop-blur-md shadow-xl border border-[#E2D6C3] absolute -bottom-5 -left-6 max-w-xs hover:scale-[1.02] transition-transform animate-float"
              >
                <img
                  src={dailyRecipe.image}
                  alt={localize(dailyRecipe.title)}
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#E06D3B]">
                    {t.home.dailyBadge}
                  </span>
                  <p className="font-display text-sm font-semibold text-[#241E1A] truncate">
                    {localize(dailyRecipe.title)}
                  </p>
                  <p className="text-xs text-[#64584E]">
                    {dailyRecipe.totalTimeMinutes} {t.recipe.minutes} · {dailyRecipe.rating.toFixed(1)} ★
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
              {t.home.categoriesTitle}
            </h2>
            <p className="text-[#64584E] mt-1.5">{t.home.categoriesSubtitle}</p>
          </div>
          <Link
            to="/recipes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E06D3B] hover:text-[#C85A28]"
          >
            <span>{t.home.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/recipes/${cat.slug}`}
              className="group relative rounded-3xl overflow-hidden bg-[#F6F0E6] border border-[#E2D6C3] hover:border-[#E06D3B] shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col"
            >
              <div className="h-28 overflow-hidden">
                <img
                  src={cat.image}
                  alt={localize(cat.name)}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div className="p-3 text-center flex-1 flex items-center justify-center">
                <span className="font-display text-sm font-semibold text-[#241E1A] group-hover:text-[#E06D3B] transition-colors">
                  {localize(cat.name)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. RECIPE OF THE DAY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] bg-[#EFE8DC] border border-[#E2D6C3] overflow-hidden shadow-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[420px]">
              <img
                src={dailyRecipe.image}
                alt={localize(dailyRecipe.title)}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-5 left-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E06D3B] text-white text-xs font-bold uppercase tracking-wider shadow-lg">
                <Award className="w-4 h-4" />
                <span>{t.home.dailyTitle}</span>
              </div>
            </div>

            <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                {dailyCuisine && (
                  <Link
                    to={`/cuisines/${dailyCuisine.slug}`}
                    className="px-3 py-1 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-[#241E1A]"
                  >
                    {dailyCuisine.flag} {localize(dailyCuisine.name)}
                  </Link>
                )}
                <span className="inline-flex items-center gap-1 text-[#64584E]">
                  <Clock className="w-4 h-4 text-[#E06D3B]" />
                  {dailyRecipe.totalTimeMinutes} {t.recipe.minutes}
                </span>
                <span className="inline-flex items-center gap-1 text-[#64584E]">
                  <Flame className="w-4 h-4 text-[#E06D3B]" />
                  {dailyRecipe.nutrition.calories} {t.recipe.kcal}
                </span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A] leading-tight">
                {localize(dailyRecipe.title)}
              </h2>

              <p className="text-[#64584E] leading-relaxed">{localize(dailyRecipe.description)}</p>

              <div className="flex items-center gap-2">
                <StarRating rating={dailyRecipe.rating} size="md" />
                <span className="text-sm font-semibold text-[#241E1A]">
                  {dailyRecipe.rating.toFixed(1)}
                </span>
                <span className="text-xs text-[#64584E]">({dailyRecipe.reviewCount})</span>
              </div>

              <div className="pt-2">
                <Link
                  to={`/recipe/${dailyRecipe.slug}`}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#241E1A] hover:bg-[#E06D3B] text-white font-semibold text-sm transition-colors shadow-md"
                >
                  <UtensilsCrossed className="w-4 h-4" />
                  <span>{t.home.dailyCta}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. POPULAR RECIPES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
              {t.home.popularTitle}
            </h2>
            <p className="text-[#64584E] mt-1.5">{t.home.popularSubtitle}</p>
          </div>
          <Link
            to="/recipes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E06D3B] hover:text-[#C85A28]"
          >
            <span>{t.home.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </section>

      {/* 5. QUICK RECIPES */}
      <section className="bg-[#F6F0E6] border-y border-[#E2D6C3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E06D3B] mb-2">
                <Clock className="w-4 h-4" />
                <span>≤ 30 {t.recipe.minutes}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
                {t.home.quickTitle}
              </h2>
              <p className="text-[#64584E] mt-1.5">{t.home.quickSubtitle}</p>
            </div>
            <Link
              to="/recipes?maxTime=30"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E06D3B] hover:text-[#C85A28]"
            >
              <span>{t.home.viewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. 12 WORLD CUISINES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
              {t.home.cuisinesTitle}
            </h2>
            <p className="text-[#64584E] mt-1.5">{t.home.cuisinesSubtitle}</p>
          </div>
          <Link
            to="/cuisines"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E06D3B] hover:text-[#C85A28]"
          >
            <span>{t.home.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {CUISINES.map((c) => (
            <Link
              key={c.slug}
              to={`/cuisines/${c.slug}`}
              className="group relative rounded-3xl overflow-hidden border border-[#E2D6C3] bg-[#FDFBF7] hover:border-[#E06D3B] shadow-sm hover:shadow-lg transition-all duration-300"
            >
              <div className="h-28 overflow-hidden relative">
                <img
                  src={c.image}
                  alt={localize(c.name)}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#241E1A]/65 via-transparent to-transparent" />
                <span className="absolute bottom-2 left-3 text-xl">{c.flag}</span>
              </div>
              <div className="p-3">
                <h3 className="font-display text-base font-semibold text-[#241E1A] group-hover:text-[#E06D3B] transition-colors">
                  {localize(c.name)}
                </h3>
                <p className="text-[11px] text-[#64584E] truncate">{localize(c.countryName)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. VEGAN & VEGETARIAN RECIPES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] bg-[#EEF3EE] border border-[#5F7A61]/25 p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#475E49] mb-2">
                <Sprout className="w-4 h-4" />
                <span>Plant-Forward</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
                {t.home.plantTitle}
              </h2>
              <p className="text-[#475E49] mt-1.5">{t.home.plantSubtitle}</p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/recipes/vegan"
                className="px-4 py-2 rounded-full bg-[#5F7A61] text-white text-xs font-semibold hover:bg-[#475E49] transition-colors"
              >
                {t.nav.categories.vegan}
              </Link>
              <Link
                to="/recipes/vegetarian"
                className="px-4 py-2 rounded-full bg-[#FDFBF7] border border-[#5F7A61]/40 text-[#475E49] text-xs font-semibold hover:bg-white transition-colors"
              >
                {t.nav.categories.vegetarian}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {plantRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. AI COOKING ASSISTANT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFE8DC] text-[#E06D3B] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              24/7 Kitchen Help
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A] leading-tight">
              {t.home.aiSectionTitle}
            </h2>
            <p className="text-[#64584E] leading-relaxed">{t.home.aiSectionSubtitle}</p>
          </div>
          <div className="lg:col-span-7">
            <AiChefAssistantPanel embedded />
          </div>
        </div>
      </section>

      {/* 9. NEWSLETTER SUBSCRIPTION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2.25rem] bg-gradient-to-r from-[#E06D3B] to-[#C85A28] text-white p-8 sm:p-12 shadow-xl text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mx-auto">
            <Mail className="w-6 h-6" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">{t.home.newsletterTitle}</h2>
          <p className="text-white/90 max-w-xl mx-auto text-sm sm:text-base">
            {t.home.newsletterSubtitle}
          </p>

          {subscribed ? (
            <p className="inline-block px-6 py-3 rounded-full bg-white text-[#241E1A] font-semibold text-sm">
              {t.home.newsletterSuccess}
            </p>
          ) : (
            <form
              onSubmit={handleNewsletter}
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.home.newsletterPlaceholder}
                className="flex-1 px-5 py-3.5 rounded-full bg-white text-[#241E1A] placeholder:text-[#8B7D70] text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="px-7 py-3.5 rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {t.home.newsletterBtn}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
