import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChefHat,
  Clock,
  Heart,
  Printer,
  ShoppingBasket,
  Sprout,
  Leaf,
  Timer,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { CUISINE_MAP } from '../data/cuisines';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { formatQuantity, scaleQuantity } from '../lib/scaling';
import { CookingTimer } from '../components/recipe/CookingTimer';
import { NutritionPanel } from '../components/recipe/NutritionPanel';
import { ReviewsSection } from '../components/recipe/ReviewsSection';
import { ServingCalculator } from '../components/recipe/ServingCalculator';
import { StarRating } from '../components/shared/StarRating';
import type { DayOfWeek, MealSlot } from '../types';

export const RecipeDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    recipes,
    isFavorite,
    toggleFavorite,
    addRecipeToShoppingList,
    setMealSlot,
    startCookingTimer,
  } = useApp();
  const { localize, t } = useLanguage();

  const recipe = recipes.find((r) => r.slug === slug);

  const [servings, setServings] = useState(recipe?.servings || 4);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [timerTrigger, setTimerTrigger] = useState<{
    minutes: number;
    stepNumber?: number;
    nonce: number;
  } | null>(null);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [planDay, setPlanDay] = useState<DayOfWeek>('monday');
  const [planSlot, setPlanSlot] = useState<MealSlot>('dinner');

  useEffect(() => {
    if (recipe) {
      setServings(recipe.servings);
      setCheckedIngredients({});
      setCompletedSteps({});
    }
  }, [recipe?.id]);

  if (!recipe) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">Recipe not found</h1>
        <Link
          to="/recipes"
          className="inline-block px-6 py-3 rounded-full bg-[#E06D3B] text-white font-semibold"
        >
          {t.nav.allRecipes}
        </Link>
      </div>
    );
  }

  const cuisine = CUISINE_MAP[recipe.country];
  const category = CATEGORY_MAP[recipe.category];
  const saved = isFavorite(recipe.id);

  const toggleIng = (id: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleStep = (num: number) => {
    setCompletedSteps((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/recipes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#64584E] hover:text-[#E06D3B]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.nav.allRecipes}</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] text-xs font-semibold text-[#241E1A] hover:border-[#E06D3B] cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{t.recipe.printRecipe}</span>
        </button>
      </div>

      {/* Hero Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {cuisine && (
              <Link
                to={`/cuisines/${cuisine.slug}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] text-xs font-semibold text-[#241E1A] hover:border-[#E06D3B]"
              >
                <span>{cuisine.flag}</span>
                <span>{localize(cuisine.name)}</span>
              </Link>
            )}
            {category && (
              <Link
                to={`/recipes/${category.slug}`}
                className="px-3.5 py-1.5 rounded-full bg-[#EFE8DC] text-xs font-semibold text-[#64584E] hover:text-[#E06D3B]"
              >
                {localize(category.name)}
              </Link>
            )}
            {recipe.isVegan ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EEF3EE] text-[#475E49] text-xs font-semibold">
                <Sprout className="w-3.5 h-3.5" />
                {t.recipe.veganBadge}
              </span>
            ) : recipe.isVegetarian ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EEF3EE] text-[#475E49] text-xs font-semibold">
                <Leaf className="w-3.5 h-3.5" />
                {t.recipe.vegetarianBadge}
              </span>
            ) : null}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A] leading-tight">
            {localize(recipe.title)}
          </h1>

          <p className="text-base sm:text-lg text-[#64584E] leading-relaxed">
            {localize(recipe.description)}
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <div className="flex items-center gap-2">
              <StarRating rating={recipe.rating} size="md" />
              <span className="text-sm font-bold text-[#241E1A]">{recipe.rating.toFixed(1)}</span>
              <span className="text-xs text-[#64584E]">({recipe.reviewCount})</span>
            </div>

            {recipe.authorName && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64584E]">
                <ChefHat className="w-4 h-4 text-[#E06D3B]" />
                {t.recipe.submittedBy} <strong className="text-[#241E1A]">{recipe.authorName}</strong>
              </span>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#64584E]">{t.recipe.prepTime}</p>
              <p className="font-display text-lg font-bold text-[#241E1A] mt-0.5">
                {recipe.prepTimeMinutes} {t.recipe.minutes}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#64584E]">{t.recipe.cookTime}</p>
              <p className="font-display text-lg font-bold text-[#241E1A] mt-0.5">
                {recipe.cookTimeMinutes} {t.recipe.minutes}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#64584E]">{t.recipe.totalTime}</p>
              <p className="font-display text-lg font-bold text-[#E06D3B] mt-0.5 flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {recipe.totalTimeMinutes} {t.recipe.minutes}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#64584E]">{t.recipe.difficulty}</p>
              <p className="font-display text-lg font-bold text-[#241E1A] mt-0.5">
                {t.recipe.difficulties[recipe.difficulty]}
              </p>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => toggleFavorite(recipe.id)}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                saved
                  ? 'bg-[#E06D3B] text-white shadow-md'
                  : 'bg-[#F6F0E6] border border-[#E2D6C3] text-[#241E1A] hover:border-[#E06D3B]'
              }`}
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? t.recipe.savedFavorite : t.recipe.saveFavorite}</span>
            </button>

            <button
              type="button"
              onClick={() => addRecipeToShoppingList(recipe, servings)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#5F7A61] hover:bg-[#475E49] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>{t.recipe.addToShoppingList}</span>
            </button>

            <button
              type="button"
              onClick={() => setPlannerOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{t.recipe.addToPlanner}</span>
            </button>
          </div>

          {/* Inline Meal Planner Quick Add */}
          {plannerOpen && (
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 flex flex-wrap items-center gap-3 animate-fade-up">
              <select
                value={planDay}
                onChange={(e) => setPlanDay(e.target.value as DayOfWeek)}
                className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm"
              >
                {Object.entries(t.planner.days).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={planSlot}
                onChange={(e) => setPlanSlot(e.target.value as MealSlot)}
                className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm"
              >
                {Object.entries(t.planner.slots).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setMealSlot(planDay, planSlot, recipe.id, servings);
                  setPlannerOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#E06D3B] text-white text-sm font-semibold cursor-pointer"
              >
                {t.planner.addRecipe}
              </button>
            </div>
          )}
        </div>

        {/* Large Feature Image */}
        <div className="lg:col-span-5">
          <div className="rounded-[2rem] overflow-hidden shadow-xl border-4 border-[#FDFBF7] aspect-[4/3.6]">
            <img
              src={recipe.image}
              alt={localize(recipe.title)}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Main Content Split: Ingredients & Tools | Instructions & Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                {t.recipe.ingredients}
              </h2>
              <span className="text-xs font-semibold text-[#5F7A61]">
                {recipe.ingredients.length} items
              </span>
            </div>

            <ServingCalculator
              defaultServings={recipe.servings}
              servings={servings}
              onChange={setServings}
            />

            <ul className="divide-y divide-[#EFE8DC]">
              {recipe.ingredients.map((ing) => {
                const scaled = scaleQuantity(ing.quantity, recipe.servings, servings);
                const checked = Boolean(checkedIngredients[ing.id]);
                return (
                  <li key={ing.id} className="py-3">
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIng(ing.id)}
                        className="mt-1 w-4 h-4 rounded accent-[#5F7A61] cursor-pointer"
                      />
                      <span
                        className={`flex-1 text-sm leading-relaxed transition-colors ${
                          checked ? 'line-through text-[#9E9183]' : 'text-[#241E1A]'
                        }`}
                      >
                        <strong className="font-semibold text-[#C85A28]">
                          {formatQuantity(scaled)} {localize(ing.unit)}
                        </strong>{' '}
                        {localize(ing.name)}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => addRecipeToShoppingList(recipe, servings)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#5F7A61] hover:bg-[#475E49] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>{t.recipe.addToShoppingList}</span>
            </button>
          </div>

          <NutritionPanel nutrition={recipe.nutrition} />
          <CookingTimer
            externalMinutes={timerTrigger}
            recipeSlug={recipe.slug}
            recipeTitle={localize(recipe.title)}
          />
        </div>

        {/* Right Main Column: Step-by-step & Cooking Photos */}
        <div className="lg:col-span-7 space-y-8">
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-6 sm:p-8 space-y-6 shadow-sm">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#241E1A]">
              {t.recipe.instructions}
            </h2>

            <div className="space-y-6">
              {recipe.steps.map((step) => {
                const done = Boolean(completedSteps[step.stepNumber]);
                return (
                  <div
                    key={step.stepNumber}
                    className={`rounded-2xl border p-5 transition-all ${
                      done
                        ? 'bg-[#EEF3EE]/70 border-[#5F7A61]/40'
                        : 'bg-[#F6F0E6]/65 border-[#E2D6C3]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <button
                        type="button"
                        onClick={() => toggleStep(step.stepNumber)}
                        className="flex items-center gap-3 text-left cursor-pointer"
                      >
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors ${
                            done
                              ? 'bg-[#5F7A61] text-white'
                              : 'bg-[#E06D3B] text-white'
                          }`}
                        >
                          {done ? <Check className="w-4 h-4" /> : step.stepNumber}
                        </span>
                        <h3
                          className={`font-display text-xl font-semibold ${
                            done ? 'line-through text-[#64584E]' : 'text-[#241E1A]'
                          }`}
                        >
                          {t.recipe.step} {step.stepNumber}: {localize(step.title)}
                        </h3>
                      </button>

                      {step.timerMinutes && (
                        <button
                          type="button"
                          onClick={() => {
                            const mins = step.timerMinutes!;
                            setTimerTrigger({
                              minutes: mins,
                              stepNumber: step.stepNumber,
                              nonce: Date.now(),
                            });
                            void startCookingTimer(
                              recipe.slug,
                              localize(recipe.title),
                              step.stepNumber,
                              mins
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] text-xs font-semibold text-[#E06D3B] shrink-0 cursor-pointer"
                        >
                          <Timer className="w-3.5 h-3.5" />
                          <span>
                            {t.recipe.startStepTimer.replace('{min}', String(step.timerMinutes))}
                          </span>
                        </button>
                      )}
                    </div>

                    <p className="text-sm sm:text-base text-[#241E1A]/90 leading-relaxed pl-11">
                      {localize(step.instruction)}
                    </p>

                    {step.image && (
                      <div className="mt-4 pl-11">
                        <img
                          src={step.image}
                          alt={localize(step.title)}
                          loading="lazy"
                          className="w-full max-h-64 object-cover rounded-2xl border border-[#E2D6C3]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cooking Photos Gallery */}
          {recipe.galleryImages.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                {t.recipe.cookingPhotos}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {recipe.galleryImages.map((img, i) => (
                  <div key={i} className="h-44 rounded-2xl overflow-hidden border border-[#E2D6C3]">
                    <img
                      src={img}
                      alt={`${localize(recipe.title)} photo ${i + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <ReviewsSection recipeId={recipe.id} />
        </div>
      </div>
    </div>
  );
};
