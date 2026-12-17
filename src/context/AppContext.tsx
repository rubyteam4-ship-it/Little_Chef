import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { dataService } from '../lib/dataService';
import {
  createCommunityRecipeInFirestore,
  createReviewInFirestore,
  deleteCookingTimerFromFirestore,
  fetchCommunityRecipesFromFirestore,
  fetchReviewsFromFirestore,
  saveCookingTimerToFirestore,
  saveFavoritesToFirestore,
  subscribeUserKitchen,
  syncMealPlanToFirestore,
  syncShoppingListToFirestore,
  updateUserTelegramLink,
} from '../lib/firestoreKitchen';
import { scaleQuantity } from '../lib/scaling';
import {
  fetchTelegramBotStatus,
  publishCommunityRecipeViaServer,
  pushKitchenSyncToServer,
  triggerServerCookingTimer,
} from '../lib/telegramApi';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import type {
  ActiveCookingTimer,
  DayOfWeek,
  MealPlanEntry,
  MealSlot,
  Recipe,
  Review,
  ShoppingListItem,
  TelegramBotStatus,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info';
}

interface AppContextValue {
  recipes: Recipe[];
  reviews: Review[];
  favorites: string[];
  mealPlan: MealPlanEntry[];
  shoppingList: ShoppingListItem[];
  activeTimers: ActiveCookingTimer[];
  telegramStatus: TelegramBotStatus;
  dailyRecipe: Recipe;
  toasts: ToastMessage[];
  randomModalOpen: boolean;
  setRandomModalOpen: (open: boolean) => void;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (open: boolean) => void;
  toggleFavorite: (recipeId: string) => void;
  isFavorite: (recipeId: string) => boolean;
  addReview: (recipeId: string, rating: number, comment: string) => Promise<void>;
  addRecipeToShoppingList: (recipe: Recipe, servings: number) => void;
  addMissingIngredientsToShoppingList: (
    recipeTitle: string,
    missing: { name: string; quantity: number; unit: string; aisle: ShoppingListItem['aisle'] }[]
  ) => void;
  addCustomShoppingItem: (name: string, quantity: number, unit: string, aisle?: ShoppingListItem['aisle']) => void;
  toggleShoppingItem: (id: string) => void;
  removeShoppingItem: (id: string) => void;
  clearCheckedShoppingItems: () => void;
  clearAllShoppingItems: () => void;
  setMealSlot: (day: DayOfWeek, slot: MealSlot, recipeId: string, servings?: number) => void;
  removeMealSlot: (id: string) => void;
  clearMealPlan: () => void;
  generateShoppingListFromWeek: () => void;
  submitUserRecipe: (recipe: Recipe, source?: 'web' | 'telegram' | 'miniapp') => Promise<void>;
  startCookingTimer: (recipeSlug: string, recipeTitle: string, stepNumber: number, minutes: number) => Promise<void>;
  cancelCookingTimer: (id: string) => Promise<void>;
  refreshTelegramSync: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'info') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, isFirebaseUser, isTelegramUser, patchLocalUser } = useAuth();
  const hasServerSession = isFirebaseUser || isTelegramUser;
  const { language, localize, t } = useLanguage();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() => dataService.getFavorites());
  const [mealPlan, setMealPlan] = useState<MealPlanEntry[]>(() => dataService.getMealPlan());
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>(() => dataService.getShoppingList());
  const [activeTimers, setActiveTimers] = useState<ActiveCookingTimer[]>([]);
  const [telegramStatus, setTelegramStatus] = useState<TelegramBotStatus>({
    botConfigured: false,
    botUsername: '',
    appUrl: '',
    activeTimersCount: 0,
    communityRecipesCount: 0,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [randomModalOpen, setRandomModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  // Refs for debounced Firebase / Telegram Bridge writes without triggering writes on remote snapshots
  const suppressFirestoreSyncRef = useRef(false);
  const shoppingRef = useRef(shoppingList);
  const mealPlanRef = useRef(mealPlan);
  const favoritesRef = useRef(favorites);
  shoppingRef.current = shoppingList;
  mealPlanRef.current = mealPlan;
  favoritesRef.current = favorites;

  const notify = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  // Load base catalog + Firestore community recipes + reviews + bot status
  useEffect(() => {
    let active = true;
    const initLoad = async () => {
      const [baseRecipes, baseReviews, botStat] = await Promise.all([
        dataService.getAllRecipes(),
        dataService.getReviews(),
        fetchTelegramBotStatus(),
      ]);
      const [fbRecipes, fbReviews] = await Promise.all([
        fetchCommunityRecipesFromFirestore().catch(() => [] as Recipe[]),
        fetchReviewsFromFirestore().catch(() => [] as Review[]),
      ]);

      if (!active) return;

      const mergedRecipes = [...fbRecipes];
      for (const rec of baseRecipes) {
        if (!mergedRecipes.some((r) => r.id === rec.id)) {
          mergedRecipes.push(rec);
        }
      }
      setRecipes(mergedRecipes);

      const mergedReviews = [...fbReviews];
      for (const rev of baseReviews) {
        if (!mergedReviews.some((r) => r.id === rev.id)) {
          mergedReviews.push(rev);
        }
      }
      setReviews(mergedReviews);
      setTelegramStatus(botStat);
    };
    void initLoad();
    return () => {
      active = false;
    };
  }, []);

  // Telegram Mini App handshake is coordinated inside AuthContext on startup

  // Real-time Firestore subscriptions for authenticated Firebase user
  useEffect(() => {
    if (!authReady || !isFirebaseUser || !user?.id) return;

    const uid = user.id;
    const unsubscribe = subscribeUserKitchen(uid, {
      onProfile: (patch) => {
        suppressFirestoreSyncRef.current = true;
        if (patch.favorites) {
          setFavorites(patch.favorites);
        }
        patchLocalUser({
          fullName: patch.fullName,
          bio: patch.bio,
          favoriteCuisine: patch.favoriteCuisine,
          dietaryPreference: patch.dietaryPreference,
          telegramChatId: patch.telegramChatId,
          telegramUsername: patch.telegramUsername,
          telegramLinked: patch.telegramLinked,
        });
        setTimeout(() => {
          suppressFirestoreSyncRef.current = false;
        }, 100);
      },
      onShoppingList: (items) => {
        suppressFirestoreSyncRef.current = true;
        setShoppingList(items);
        setTimeout(() => {
          suppressFirestoreSyncRef.current = false;
        }, 100);
      },
      onMealPlan: (entries) => {
        suppressFirestoreSyncRef.current = true;
        setMealPlan(entries);
        setTimeout(() => {
          suppressFirestoreSyncRef.current = false;
        }, 100);
      },
      onTimers: (timers) => {
        setActiveTimers(timers.filter((item) => item.status !== 'completed'));
      },
    });

    return unsubscribe;
  }, [authReady, isFirebaseUser, user?.id, patchLocalUser]);

  const refreshTelegramSync = useCallback(async () => {
    if (!hasServerSession || !user?.id) return;
    const result = await pushKitchenSyncToServer({
      language,
      shoppingList: shoppingRef.current,
      mealPlan: mealPlanRef.current,
      favorites: favoritesRef.current,
    });
    if (!result) return;

    if (result.linked && !user.telegramLinked) {
      if (isFirebaseUser) {
        await updateUserTelegramLink(
          user.id,
          true,
          result.telegramChatId || '',
          result.telegramUsername || ''
        ).catch(() => {});
      }
      patchLocalUser({
        telegramLinked: true,
        telegramChatId: result.telegramChatId || '',
        telegramUsername: result.telegramUsername || '',
      });
    }

    if (result.communityRecipes.length > 0) {
      setRecipes((prev) => {
        const next = [...prev];
        for (const cr of result.communityRecipes) {
          if (!next.some((r) => r.id === cr.id)) {
            next.unshift(cr);
          }
        }
        return next;
      });
    }

    if (result.botActions.length > 0) {
      let updatedShop = [...shoppingRef.current];
      let shopDirty = false;
      for (const act of result.botActions) {
        if (act.type === 'toggle_shopping' && act.itemId) {
          updatedShop = updatedShop.map((i) =>
            i.id === act.itemId ? { ...i, checked: Boolean(act.checked) } : i
          );
          shopDirty = true;
        } else if (act.type === 'clear_checked_shopping') {
          updatedShop = updatedShop.filter((i) => !i.checked);
          shopDirty = true;
        } else if (act.type === 'add_shopping_items' && act.items) {
          updatedShop = [...updatedShop, ...act.items];
          shopDirty = true;
        } else if (act.type === 'add_community_recipe' && act.recipe) {
          const rec = act.recipe;
          setRecipes((prev) => (prev.some((r) => r.id === rec.id) ? prev : [rec, ...prev]));
          if (isFirebaseUser) {
            await createCommunityRecipeInFirestore(rec, 'telegram').catch(() => {});
          }
        }
      }
      if (shopDirty) {
        setShoppingList(updatedShop);
        if (isFirebaseUser) {
          await syncShoppingListToFirestore(user.id, updatedShop).catch(() => {});
        } else {
          await dataService.saveShoppingList(updatedShop, user.id);
        }
      }
    }
  }, [hasServerSession, isFirebaseUser, user?.id, user?.telegramLinked, language, patchLocalUser]);

  // Debounced Telegram server bridge sync when kitchen lists change
  useEffect(() => {
    if (!authReady || !hasServerSession || !user?.id) return;
    const timer = window.setTimeout(() => {
      void refreshTelegramSync();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [authReady, hasServerSession, user?.id, shoppingList, mealPlan, favorites, refreshTelegramSync]);

  // Deterministic Recipe of the Day
  const dailyRecipe = useMemo(() => {
    if (recipes.length === 0) {
      return {
        id: 'placeholder',
        slug: 'samarkand-festive-plov',
        title: { en: 'Samarkand Festive Plov', ru: 'Самаркандский плов', uz: 'Samarqand oshi' },
        description: { en: '', ru: '', uz: '' },
        country: 'uzbek',
        category: 'main-courses',
        isVegan: false,
        isVegetarian: false,
        prepTimeMinutes: 25,
        cookTimeMinutes: 65,
        totalTimeMinutes: 90,
        difficulty: 'medium',
        servings: 6,
        image: '/images/plov.jpg',
        galleryImages: [],
        ingredients: [],
        steps: [],
        nutrition: { calories: 640, protein: 28, fat: 26, carbs: 72 },
        rating: 4.9,
        reviewCount: 42,
        tags: [],
        createdAt: '',
      } as Recipe;
    }
    const today = new Date();
    const daySeed = today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate();
    return recipes[daySeed % recipes.length];
  }, [recipes]);

  const toggleFavorite = (recipeId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(recipeId);
      const next = exists ? prev.filter((id) => id !== recipeId) : [...prev, recipeId];
      if (isFirebaseUser && user?.id) {
        void saveFavoritesToFirestore(user.id, next).catch(() => {});
      } else {
        void dataService.saveFavorites(next, user?.id);
      }
      notify(exists ? 'Removed from favorites' : t.recipe.savedFavorite, 'info');
      return next;
    });
  };

  const isFavorite = (recipeId: string) => favorites.includes(recipeId);

  const addReview = async (recipeId: string, rating: number, comment: string) => {
    if (!user) return;
    const newReview: Review = {
      id: `rev-${Date.now()}`,
      recipeId,
      userId: user.id,
      userName: user.fullName,
      userAvatar: user.avatarUrl,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };
    const updatedReviews = await dataService.addReview(newReview);
    if (isFirebaseUser) {
      await createReviewInFirestore(newReview).catch(() => {});
    }
    setReviews(updatedReviews);

    const recipeReviews = updatedReviews.filter((r) => r.recipeId === recipeId);
    if (recipeReviews.length > 0) {
      const avg = recipeReviews.reduce((sum, r) => sum + r.rating, 0) / recipeReviews.length;
      setRecipes((prev) =>
        prev.map((rec) =>
          rec.id === recipeId
            ? { ...rec, rating: Number(avg.toFixed(1)), reviewCount: rec.reviewCount + 1 }
            : rec
        )
      );
    }
    notify('Review posted!', 'success');
  };

  const persistShopping = (next: ShoppingListItem[]) => {
    if (isFirebaseUser && user?.id && !suppressFirestoreSyncRef.current) {
      void syncShoppingListToFirestore(user.id, next).catch(() => {});
    } else {
      void dataService.saveShoppingList(next, user?.id);
    }
  };

  const mergeShoppingItems = (incoming: ShoppingListItem[]) => {
    setShoppingList((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const matchIdx = next.findIndex(
          (existing) =>
            existing.name.toLowerCase() === item.name.toLowerCase() &&
            existing.unit.toLowerCase() === item.unit.toLowerCase() &&
            !existing.checked
        );
        if (matchIdx >= 0) {
          next[matchIdx] = {
            ...next[matchIdx],
            quantity: Number((next[matchIdx].quantity + item.quantity).toFixed(2)),
          };
        } else {
          next.push(item);
        }
      }
      persistShopping(next);
      return next;
    });
  };

  const addRecipeToShoppingList = (recipe: Recipe, servings: number) => {
    const title = localize(recipe.title);
    const items: ShoppingListItem[] = recipe.ingredients.map((ing) => ({
      id: `shop-${Date.now()}-${ing.id}-${Math.random().toString(36).slice(2, 5)}`,
      name: localize(ing.name),
      quantity: scaleQuantity(ing.quantity, recipe.servings, servings),
      unit: localize(ing.unit),
      aisle: ing.aisle,
      checked: false,
      recipeTitle: title,
    }));
    mergeShoppingItems(items);
    notify(t.recipe.addedToShoppingList, 'success');
  };

  const addMissingIngredientsToShoppingList = (
    recipeTitle: string,
    missing: { name: string; quantity: number; unit: string; aisle: ShoppingListItem['aisle'] }[]
  ) => {
    const items: ShoppingListItem[] = missing.map((m, idx) => ({
      id: `shop-miss-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      name: m.name,
      quantity: m.quantity || 1,
      unit: m.unit || 'pcs',
      aisle: m.aisle || 'other',
      checked: false,
      recipeTitle,
    }));
    mergeShoppingItems(items);
    notify(t.recipe.addedToShoppingList, 'success');
  };

  const addCustomShoppingItem = (
    name: string,
    quantity: number,
    unit: string,
    aisle: ShoppingListItem['aisle'] = 'other'
  ) => {
    const item: ShoppingListItem = {
      id: `shop-custom-${Date.now()}`,
      name: name.trim(),
      quantity: quantity > 0 ? quantity : 1,
      unit: unit.trim() || 'pcs',
      aisle,
      checked: false,
    };
    mergeShoppingItems([item]);
  };

  const toggleShoppingItem = (id: string) => {
    setShoppingList((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item));
      persistShopping(next);
      return next;
    });
  };

  const removeShoppingItem = (id: string) => {
    setShoppingList((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistShopping(next);
      return next;
    });
  };

  const clearCheckedShoppingItems = () => {
    setShoppingList((prev) => {
      const next = prev.filter((item) => !item.checked);
      persistShopping(next);
      return next;
    });
  };

  const clearAllShoppingItems = () => {
    setShoppingList([]);
    persistShopping([]);
  };

  const persistMealPlan = (next: MealPlanEntry[]) => {
    if (isFirebaseUser && user?.id && !suppressFirestoreSyncRef.current) {
      void syncMealPlanToFirestore(user.id, next).catch(() => {});
    } else {
      void dataService.saveMealPlan(next, user?.id);
    }
  };

  const setMealSlot = (day: DayOfWeek, slot: MealSlot, recipeId: string, servings?: number) => {
    const rec = recipes.find((r) => r.id === recipeId);
    const targetServings = servings || rec?.servings || 2;
    setMealPlan((prev) => {
      const filtered = prev.filter((entry) => !(entry.day === day && entry.slot === slot));
      const next: MealPlanEntry[] = [
        ...filtered,
        { id: `mp-${Date.now()}`, day, slot, recipeId, servings: targetServings },
      ];
      persistMealPlan(next);
      return next;
    });
    notify('Added to Meal Planner!', 'success');
  };

  const removeMealSlot = (id: string) => {
    setMealPlan((prev) => {
      const next = prev.filter((e) => e.id !== id);
      persistMealPlan(next);
      return next;
    });
  };

  const clearMealPlan = () => {
    setMealPlan([]);
    persistMealPlan([]);
  };

  const generateShoppingListFromWeek = () => {
    const items: ShoppingListItem[] = [];
    for (const entry of mealPlan) {
      const rec = recipes.find((r) => r.id === entry.recipeId);
      if (!rec) continue;
      for (const ing of rec.ingredients) {
        items.push({
          id: `shop-wk-${Date.now()}-${entry.id}-${ing.id}`,
          name: localize(ing.name),
          quantity: scaleQuantity(ing.quantity, rec.servings, entry.servings),
          unit: localize(ing.unit),
          aisle: ing.aisle,
          checked: false,
          recipeTitle: localize(rec.title),
        });
      }
    }
    if (items.length > 0) {
      mergeShoppingItems(items);
      notify(t.recipe.addedToShoppingList, 'success');
    }
  };

  const submitUserRecipe = async (recipe: Recipe, source: 'web' | 'telegram' | 'miniapp' = 'web') => {
    const saved = await dataService.createRecipe(recipe);
    if (isFirebaseUser) {
      await createCommunityRecipeInFirestore(saved, source).catch(() => {});
    }
    if (hasServerSession) {
      await publishCommunityRecipeViaServer(saved).catch(() => false);
    }
    setRecipes((prev) => [saved, ...prev]);
    notify('Recipe published to Little_Chef!', 'success');
  };

  const startCookingTimer = async (
    recipeSlug: string,
    recipeTitle: string,
    stepNumber: number,
    minutes: number
  ) => {
    const durationSeconds = Math.max(1, minutes) * 60;
    const timer: ActiveCookingTimer = {
      id: `timer-${Date.now()}`,
      recipeSlug,
      recipeTitle,
      stepNumber,
      durationSeconds,
      endsAtMs: Date.now() + durationSeconds * 1000,
      status: 'running',
      notifyTelegram: Boolean(user?.telegramLinked),
    };
    setActiveTimers((prev) => [timer, ...prev.filter((tItem) => tItem.id !== timer.id)]);

    if (isFirebaseUser && user?.id) {
      void saveCookingTimerToFirestore(user.id, timer).catch(() => {});
    }
    if (hasServerSession && user?.id) {
      const res = await triggerServerCookingTimer({
        id: timer.id,
        recipeSlug,
        recipeTitle,
        stepNumber,
        minutes,
        language,
        action: 'start',
      });
      if (res?.telegramNotified) {
        notify(t.telegram?.timerSent || 'Timer started & synced to Telegram!', 'success');
        return;
      }
    }
    notify(`${t.recipe.timerTitle}: ${minutes} ${t.recipe.minutes}`, 'info');
  };

  const cancelCookingTimer = async (id: string) => {
    setActiveTimers((prev) => prev.filter((item) => item.id !== id));
    if (isFirebaseUser && user?.id) {
      void deleteCookingTimerFromFirestore(user.id, id).catch(() => {});
    }
    if (hasServerSession && user?.id) {
      void triggerServerCookingTimer({
        id,
        recipeSlug: 'cancel',
        recipeTitle: 'cancel',
        stepNumber: 1,
        minutes: 1,
        language,
        action: 'cancel',
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        recipes,
        reviews,
        favorites,
        mealPlan,
        shoppingList,
        activeTimers,
        telegramStatus,
        dailyRecipe,
        toasts,
        randomModalOpen,
        setRandomModalOpen,
        aiDrawerOpen,
        setAiDrawerOpen,
        toggleFavorite,
        isFavorite,
        addReview,
        addRecipeToShoppingList,
        addMissingIngredientsToShoppingList,
        addCustomShoppingItem,
        toggleShoppingItem,
        removeShoppingItem,
        clearCheckedShoppingItems,
        clearAllShoppingItems,
        setMealSlot,
        removeMealSlot,
        clearMealPlan,
        generateShoppingListFromWeek,
        submitUserRecipe,
        startCookingTimer,
        cancelCookingTimer,
        refreshTelegramSync,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
