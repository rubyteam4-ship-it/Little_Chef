import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import type { DayOfWeek, MealSlot } from '../types';

const DAYS: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const MealPlannerPage: React.FC = () => {
  const {
    recipes,
    mealPlan,
    setMealSlot,
    removeMealSlot,
    clearMealPlan,
    generateShoppingListFromWeek,
  } = useApp();
  const { localize, t } = useLanguage();

  const [pickerTarget, setPickerTarget] = useState<{ day: DayOfWeek; slot: MealSlot } | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const recipeMap = useMemo(
    () => Object.fromEntries(recipes.map((r) => [r.id, r])),
    [recipes]
  );

  const avgCalories = useMemo(() => {
    if (mealPlan.length === 0) return 0;
    const total = mealPlan.reduce((sum, entry) => {
      const rec = recipeMap[entry.recipeId];
      return sum + (rec ? rec.nutrition.calories : 0);
    }, 0);
    return Math.round(total / mealPlan.length);
  }, [mealPlan, recipeMap]);

  const pickerRecipes = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) =>
      `${r.title.en} ${r.title.ru} ${r.title.uz} ${r.country}`.toLowerCase().includes(q)
    );
  }, [recipes, pickerQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E06D3B] mb-1">
            <CalendarDays className="w-4 h-4" />
            <span>Little_Chef Planner</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
            {t.planner.title}
          </h1>
          <p className="text-[#64584E] mt-1">{t.planner.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={generateShoppingListFromWeek}
            disabled={mealPlan.length === 0}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#5F7A61] hover:bg-[#475E49] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ShoppingBasket className="w-4 h-4" />
            <span>{t.planner.generateGroceryList}</span>
          </button>

          <button
            type="button"
            onClick={clearMealPlan}
            disabled={mealPlan.length === 0}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] text-sm font-semibold text-[#241E1A] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-[#E06D3B]" />
            <span>{t.planner.clearWeek}</span>
          </button>
        </div>
      </div>

      {/* Weekly Nutrition Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#EEF3EE] border border-[#5F7A61]/25 p-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#475E49]">{t.planner.plannedMeals}</span>
          <span className="font-display text-3xl font-bold text-[#241E1A]">{mealPlan.length}</span>
        </div>
        <div className="rounded-2xl bg-[#EFE8DC] border border-[#E2D6C3] p-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#64584E]">{t.planner.avgDailyCalories}</span>
          <span className="font-display text-3xl font-bold text-[#E06D3B]">
            {avgCalories} {t.recipe.kcal}
          </span>
        </div>
      </div>

      {/* 7-Day Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
        {DAYS.map((day) => (
          <div
            key={day}
            className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-4 flex flex-col gap-3"
          >
            <h2 className="font-display text-lg font-bold text-[#241E1A] pb-2 border-b border-[#EFE8DC]">
              {t.planner.days[day]}
            </h2>

            {SLOTS.map((slot) => {
              const entry = mealPlan.find((e) => e.day === day && e.slot === slot);
              const rec = entry ? recipeMap[entry.recipeId] : undefined;

              return (
                <div key={slot} className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B7D70]">
                    {t.planner.slots[slot]}
                  </span>

                  {rec && entry ? (
                    <div className="group relative rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] overflow-hidden">
                      <Link to={`/recipe/${rec.slug}`} className="block">
                        <img
                          src={rec.image}
                          alt={localize(rec.title)}
                          className="w-full h-20 object-cover"
                        />
                        <div className="p-2.5">
                          <p className="text-xs font-semibold text-[#241E1A] line-clamp-2 group-hover:text-[#E06D3B]">
                            {localize(rec.title)}
                          </p>
                          <p className="text-[11px] text-[#64584E] mt-1">
                            {entry.servings} {t.recipe.servings.toLowerCase()} · {rec.nutrition.calories}{' '}
                            {t.recipe.kcal}
                          </p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeMealSlot(entry.id)}
                        aria-label="Remove meal"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#241E1A]/75 text-white flex items-center justify-center hover:bg-[#E06D3B] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPickerTarget({ day, slot })}
                      className="w-full py-3 px-2 rounded-2xl border border-dashed border-[#D5C8B5] hover:border-[#E06D3B] hover:bg-[#F6F0E6]/60 text-xs font-medium text-[#8B7D70] hover:text-[#E06D3B] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.planner.addRecipe}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Recipe Picker Modal */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#241E1A]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FDFBF7] border border-[#E2D6C3] rounded-3xl max-w-2xl w-full max-h-[82vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#F6F0E6] border-b border-[#E2D6C3] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#241E1A]">
                {t.planner.chooseRecipe
                  .replace('{day}', t.planner.days[pickerTarget.day])
                  .replace('{slot}', t.planner.slots[pickerTarget.slot])}
              </h3>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-[#EFE8DC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#EFE8DC]">
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full px-4 py-2.5 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] text-sm focus:outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pickerRecipes.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    setMealSlot(pickerTarget.day, pickerTarget.slot, rec.id, rec.servings);
                    setPickerTarget(null);
                    setPickerQuery('');
                  }}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6F0E6] hover:bg-[#EFE8DC] border border-[#E2D6C3] hover:border-[#E06D3B] text-left transition-colors cursor-pointer"
                >
                  <img
                    src={rec.image}
                    alt={localize(rec.title)}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#241E1A] truncate">
                      {localize(rec.title)}
                    </p>
                    <p className="text-xs text-[#64584E]">
                      {rec.totalTimeMinutes} {t.recipe.minutes} · {rec.nutrition.calories}{' '}
                      {t.recipe.kcal}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
