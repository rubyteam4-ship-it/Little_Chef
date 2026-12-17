import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChefHat,
  Clock,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingBasket,
  Sparkles,
  Timer,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { SubmitRecipeModal } from '../components/recipe/SubmitRecipeModal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { CUISINE_MAP } from '../data/cuisines';
import { formatQuantity, scaleQuantity } from '../lib/scaling';
import { fetchSmartFridgeMatch, getTelegramWebApp } from '../lib/telegramApi';
import type { FridgeMatchResult, Language, Recipe } from '../types';

type MiniAppTab = 'recipes' | 'fridge' | 'shopping' | 'timers';

export const MiniAppPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    recipes,
    shoppingList,
    mealPlan,
    activeTimers,
    addRecipeToShoppingList,
    addMissingIngredientsToShoppingList,
    addCustomShoppingItem,
    toggleShoppingItem,
    clearCheckedShoppingItems,
    startCookingTimer,
    cancelCookingTimer,
    refreshTelegramSync,
    notify,
  } = useApp();
  const { user, isFirebaseUser, isTelegramUser, signInWithTelegramMiniApp } = useAuth();
  const hasSyncSession = isFirebaseUser || isTelegramUser;
  const { language, setLanguage, localize, t } = useLanguage();

  const initialTab = (searchParams.get('tab') as MiniAppTab) || 'recipes';
  const [tab, setTab] = useState<MiniAppTab>(
    ['recipes', 'fridge', 'shopping', 'timers'].includes(initialTab) ? initialTab : 'recipes'
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(searchParams.get('recipe'));
  const [servings, setServings] = useState(4);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitOpen, setSubmitOpen] = useState(false);

  const [fridgeQuery, setFridgeQuery] = useState('');
  const [fridgeLoading, setFridgeLoading] = useState(false);
  const [fridgeResult, setFridgeResult] = useState<FridgeMatchResult | null>(null);

  const [customItem, setCustomItem] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const inTelegramWebApp = Boolean(getTelegramWebApp());

  useEffect(() => {
    const slugParam = searchParams.get('recipe');
    if (slugParam) {
      setSelectedSlug(slugParam);
      setTab('recipes');
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeTimers.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeTimers.length]);

  const selectedRecipe: Recipe | null = useMemo(() => {
    if (!selectedSlug) return null;
    return recipes.find((r) => r.slug === selectedSlug) || null;
  }, [recipes, selectedSlug]);

  useEffect(() => {
    if (selectedRecipe) {
      setServings(selectedRecipe.servings);
    }
  }, [selectedRecipe?.id]);

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) => {
      const title = localize(r.title).toLowerCase();
      const ingMatch = r.ingredients.some((i) => localize(i.name).toLowerCase().includes(q));
      return title.includes(q) || ingMatch || r.country.includes(q);
    });
  }, [recipes, searchQuery, localize]);

  const triggerHaptic = () => {
    getTelegramWebApp()?.HapticFeedback?.impactOccurred?.('light');
  };

  const openRecipe = (rec: Recipe) => {
    triggerHaptic();
    setSelectedSlug(rec.slug);
    setSearchParams({ recipe: rec.slug });
  };

  const closeRecipe = () => {
    setSelectedSlug(null);
    setSearchParams({ tab });
  };

  const handleTabChange = (nextTab: MiniAppTab) => {
    triggerHaptic();
    setSelectedSlug(null);
    setTab(nextTab);
    setSearchParams({ tab: nextTab });
  };

  const handleFridgeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fridgeQuery.trim()) return;
    setFridgeLoading(true);
    try {
      const res = await fetchSmartFridgeMatch({
        query: fridgeQuery,
        language,
        limit: 4,
      });
      setFridgeResult(res);
      getTelegramWebApp()?.HapticFeedback?.notificationOccurred?.('success');
    } finally {
      setFridgeLoading(false);
    }
  };

  const handleAddCustomShopping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItem.trim()) return;
    addCustomShoppingItem(customItem, 1, 'pcs');
    setCustomItem('');
    triggerHaptic();
  };

  const uncheckedCount = shoppingList.filter((i) => !i.checked).length;

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#241E1A] pb-24">
      {/* Compact Sticky Mini App Header (<= 15% viewport height) */}
      <header className="sticky top-0 z-30 h-14 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#E2D6C3] px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {selectedRecipe ? (
            <button
              type="button"
              onClick={closeRecipe}
              className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center hover:bg-[#F6F0E6] cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-[#E06D3B] text-white flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
          )}
          <span className="font-display text-lg font-bold truncate">
            {selectedRecipe ? localize(selectedRecipe.title) : t.telegram.miniAppTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#F6F0E6] border border-[#E2D6C3] rounded-full p-0.5">
            {(['en', 'ru', 'uz'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-2 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer ${
                  language === lang ? 'bg-[#241E1A] text-white' : 'text-[#64584E]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          {hasSyncSession && (
            <button
              type="button"
              onClick={async () => {
                await refreshTelegramSync();
                notify(t.telegram.syncedToast, 'success');
              }}
              className="w-10 h-10 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] flex items-center justify-center cursor-pointer"
              aria-label={t.telegram.syncNowBtn}
            >
              <RefreshCw className="w-4 h-4 text-[#5F7A61]" />
            </button>
          )}

          {!inTelegramWebApp && (
            <Link
              to="/telegram"
              className="px-3 py-1.5 rounded-full bg-[#EFE8DC] text-xs font-semibold text-[#241E1A]"
            >
              Web
            </Link>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-5">
        {/* Recipe Detail View inside Mini App */}
        {selectedRecipe ? (
          <div className="space-y-5">
            <div className="rounded-3xl overflow-hidden border border-[#E2D6C3] aspect-[16/10] bg-[#F6F0E6]">
              <img
                src={selectedRecipe.image}
                alt={localize(selectedRecipe.title)}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#64584E]">
                {CUISINE_MAP[selectedRecipe.country]?.flag}{' '}
                {localize(CUISINE_MAP[selectedRecipe.country]?.name || selectedRecipe.title)} ·{' '}
                {selectedRecipe.totalTimeMinutes} {t.recipe.minutes} ·{' '}
                {selectedRecipe.nutrition.calories} {t.recipe.kcal}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#241E1A]">
                {localize(selectedRecipe.title)}
              </h1>
              <p className="text-sm text-[#64584E] leading-relaxed">
                {localize(selectedRecipe.description)}
              </p>
            </div>

            {/* Servings & Add to Shopping List */}
            <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  {t.recipe.servings}: {servings}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="w-11 h-11 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(16, s + 1))}
                    className="w-11 h-11 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-[#E2D6C3]/60 text-sm">
                {selectedRecipe.ingredients.map((ing) => (
                  <li key={ing.id} className="py-2 flex justify-between gap-2">
                    <span>{localize(ing.name)}</span>
                    <strong className="text-[#C85A28] shrink-0">
                      {formatQuantity(
                        scaleQuantity(ing.quantity, selectedRecipe.servings, servings)
                      )}{' '}
                      {localize(ing.unit)}
                    </strong>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  addRecipeToShoppingList(selectedRecipe, servings);
                  triggerHaptic();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#5F7A61] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBasket className="w-4 h-4" />
                <span>{t.recipe.addToShoppingList}</span>
              </button>
            </div>

            {/* Steps with Telegram Timer triggers */}
            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold">{t.recipe.instructions}</h2>
              {selectedRecipe.steps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base">
                      {t.recipe.step} {step.stepNumber}: {localize(step.title)}
                    </span>
                    {step.timerMinutes && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          void startCookingTimer(
                            selectedRecipe.slug,
                            localize(selectedRecipe.title),
                            step.stepNumber,
                            step.timerMinutes!
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-full bg-[#E06D3B] text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        <Timer className="w-3.5 h-3.5" />
                        <span>{step.timerMinutes}m</span>
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[#64584E] leading-relaxed">
                    {localize(step.instruction)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Tab 1: Recipes */}
            {tab === 'recipes' && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#8B7D70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.nav.searchPlaceholder}
                      className="w-full pl-10 pr-4 min-h-[44px] rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (user) {
                        setSubmitOpen(true);
                        return;
                      }
                      const tg = getTelegramWebApp();
                      if (tg?.initData) {
                        const res = await signInWithTelegramMiniApp();
                        if (!res.error) {
                          setSubmitOpen(true);
                          return;
                        }
                      }
                      notify(t.telegram.signInRequired, 'info');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-2xl bg-[#E06D3B] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.telegram.publishFromMiniApp}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredRecipes.slice(0, 24).map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => openRecipe(rec)}
                      className="text-left rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] hover:border-[#E06D3B] overflow-hidden flex items-center gap-3 p-2.5 cursor-pointer"
                    >
                      <img
                        src={rec.image}
                        alt={localize(rec.title)}
                        className="w-20 h-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-display text-base font-bold text-[#241E1A] line-clamp-1">
                          {localize(rec.title)}
                        </h3>
                        <p className="text-xs text-[#64584E] line-clamp-1">
                          {CUISINE_MAP[rec.country]?.flag} {rec.totalTimeMinutes} {t.recipe.minutes}{' '}
                          · {rec.nutrition.calories} {t.recipe.kcal}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 2: Smart Fridge Matcher */}
            {tab === 'fridge' && (
              <div className="space-y-4">
                <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-5 space-y-3">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#E06D3B]" />
                    <span>{t.telegram.fridgeTitle}</span>
                  </h2>
                  <p className="text-xs text-[#64584E]">{t.telegram.fridgeDesc}</p>
                  <form onSubmit={handleFridgeSearch} className="space-y-2.5">
                    <input
                      type="text"
                      value={fridgeQuery}
                      onChange={(e) => setFridgeQuery(e.target.value)}
                      placeholder={t.telegram.fridgePlaceholder}
                      className="w-full px-4 min-h-[44px] rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] text-sm"
                    />
                    <button
                      type="submit"
                      disabled={fridgeLoading}
                      className="w-full min-h-[44px] rounded-2xl bg-[#E06D3B] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {t.telegram.fridgeMatchBtn}
                    </button>
                  </form>
                </div>

                {fridgeResult && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-[#241E1A] bg-[#EEF3EE] rounded-2xl p-3.5 border border-[#5F7A61]/30">
                      {fridgeResult.chefSummary}
                    </p>
                    {fridgeResult.matches.map((entry) => {
                      const recTitle = localize(entry.recipe.title);
                      return (
                        <div
                          key={entry.recipe.id}
                          className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 space-y-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => openRecipe(entry.recipe)}
                            className="w-full text-left flex items-center gap-3 cursor-pointer"
                          >
                            <img
                              src={entry.recipe.image}
                              alt={recTitle}
                              className="w-16 h-16 rounded-xl object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <h3 className="font-display text-base font-bold truncate">
                                {recTitle}
                              </h3>
                              <p className="text-xs text-[#5F7A61] font-semibold">
                                {t.ai.matchLabel.replace('{pct}', String(entry.matchPercent))} ·{' '}
                                {entry.recipe.totalTimeMinutes} {t.recipe.minutes}
                              </p>
                            </div>
                          </button>

                          {entry.missingIngredients.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                addMissingIngredientsToShoppingList(
                                  recTitle,
                                  entry.missingIngredients
                                );
                                triggerHaptic();
                              }}
                              className="w-full min-h-[44px] rounded-xl bg-[#5F7A61] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ShoppingBasket className="w-4 h-4" />
                              <span>
                                {t.ai.addMissing.replace(
                                  '{count}',
                                  String(entry.missingIngredients.length)
                                )}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Shopping List */}
            {tab === 'shopping' && (
              <div className="space-y-4">
                <form onSubmit={handleAddCustomShopping} className="flex gap-2">
                  <input
                    type="text"
                    value={customItem}
                    onChange={(e) => setCustomItem(e.target.value)}
                    placeholder={t.shopping.addCustomPlaceholder}
                    className="flex-1 px-4 min-h-[44px] rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 min-h-[44px] rounded-2xl bg-[#5F7A61] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.shopping.addItem}
                  </button>
                </form>

                {shoppingList.length === 0 ? (
                  <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-8 text-center space-y-2">
                    <p className="font-display text-lg font-bold">{t.shopping.emptyTitle}</p>
                    <p className="text-xs text-[#64584E]">{t.shopping.emptySubtitle}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={clearCheckedShoppingItems}
                        className="px-3 py-1.5 rounded-full bg-[#EFE8DC] text-xs font-semibold text-[#241E1A] cursor-pointer"
                      >
                        {t.shopping.clearChecked}
                      </button>
                    </div>
                    {shoppingList.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          toggleShoppingItem(item.id);
                          triggerHaptic();
                        }}
                        className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer ${
                          item.checked
                            ? 'bg-[#EEF3EE]/70 border-[#5F7A61]/30 text-[#8B7D70] line-through'
                            : 'bg-[#F6F0E6] border-[#E2D6C3] text-[#241E1A]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                              item.checked
                                ? 'bg-[#5F7A61] border-[#5F7A61] text-white'
                                : 'bg-[#FDFBF7] border-[#E2D6C3]'
                            }`}
                          >
                            {item.checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span className="text-sm font-medium truncate">{item.name}</span>
                        </div>
                        <span className="text-xs font-semibold text-[#C85A28] shrink-0">
                          {item.quantity} {item.unit}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Timers & Meal Plan */}
            {tab === 'timers' && (
              <div className="space-y-5">
                <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-5 space-y-3">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#E06D3B]" />
                    <span>{t.telegram.timersTitle}</span>
                  </h2>

                  <div className="grid grid-cols-4 gap-2">
                    {[5, 10, 15, 25].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          void startCookingTimer(
                            'quick-timer',
                            t.telegram.quickTimerLabel,
                            1,
                            mins
                          );
                        }}
                        className="min-h-[44px] rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] text-xs font-bold cursor-pointer"
                      >
                        +{mins}m
                      </button>
                    ))}
                  </div>

                  {activeTimers.length === 0 ? (
                    <p className="text-xs text-[#64584E]">{t.telegram.timersEmpty}</p>
                  ) : (
                    <div className="space-y-2">
                      {activeTimers.map((timer) => {
                        const remain = Math.max(0, Math.ceil((timer.endsAtMs - nowMs) / 1000));
                        const mins = Math.floor(remain / 60);
                        const secs = remain % 60;
                        return (
                          <div
                            key={timer.id}
                            className="flex items-center justify-between gap-2 rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{timer.recipeTitle}</p>
                              <p className="font-mono text-sm font-bold text-[#E06D3B]">
                                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void cancelCookingTimer(timer.id)}
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#64584E] hover:text-[#C85A28] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-5 space-y-3">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-[#5F7A61]" />
                    <span>{t.telegram.weeklyPlanTitle}</span>
                  </h2>
                  {mealPlan.length === 0 ? (
                    <p className="text-xs text-[#64584E]">{t.telegram.emptyPlanMini}</p>
                  ) : (
                    <div className="space-y-2">
                      {mealPlan.map((entry) => {
                        const rec = recipes.find((r) => r.id === entry.recipeId);
                        if (!rec) return null;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => openRecipe(rec)}
                            className="w-full text-left rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] px-4 py-3 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#5F7A61]">
                                {t.planner.days[entry.day]} · {t.planner.slots[entry.slot]}
                              </p>
                              <p className="text-sm font-bold truncate">{localize(rec.title)}</p>
                            </div>
                            <Send className="w-4 h-4 text-[#E06D3B] shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Fixed Bottom Touch Tab Bar (Thumb-Zone) */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-md border-t border-[#E2D6C3] px-2 py-1.5"
        aria-label="Mini App Navigation"
      >
        <div className="max-w-4xl mx-auto grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => handleTabChange('recipes')}
            className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              tab === 'recipes' ? 'bg-[#E06D3B] text-white' : 'text-[#64584E]'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>{t.telegram.miniAppTabs.recipes}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('fridge')}
            className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              tab === 'fridge' ? 'bg-[#E06D3B] text-white' : 'text-[#64584E]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.telegram.miniAppTabs.fridge}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('shopping')}
            className={`relative min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              tab === 'shopping' ? 'bg-[#E06D3B] text-white' : 'text-[#64584E]'
            }`}
          >
            <ShoppingBasket className="w-4 h-4" />
            <span>
              {t.telegram.miniAppTabs.shopping}
              {uncheckedCount > 0 ? ` (${uncheckedCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('timers')}
            className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
              tab === 'timers' ? 'bg-[#E06D3B] text-white' : 'text-[#64584E]'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{t.telegram.miniAppTabs.timers}</span>
          </button>
        </div>
      </nav>

      <SubmitRecipeModal open={submitOpen} onClose={() => setSubmitOpen(false)} source="miniapp" />
    </div>
  );
};
