import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { dataService } from '../lib/dataService';
import { scaleQuantity } from '../lib/scaling';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import type {
  DayOfWeek,
  MealPlanEntry,
  MealSlot,
  Recipe,
  Review,
  ShoppingListItem,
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
  addCustomShoppingItem: (name: string, quantity: number, unit: string, aisle?: ShoppingListItem['aisle']) => void;
  toggleShoppingItem: (id: string) => void;
  removeShoppingItem: (id: string) => void;
  clearCheckedShoppingItems: () => void;
  clearAllShoppingItems: () => void;
  setMealSlot: (day: DayOfWeek, slot: MealSlot, recipeId: string, servings?: number) => void;
  removeMealSlot: (id: string) => void;
  clearMealPlan: () => void;
  generateShoppingListFromWeek: () => void;
  submitUserRecipe: (recipe: Recipe) => Promise<void>;
  notify: (text: string, tone?: 'success' | 'info') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { localize, t } = useLanguage();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() => dataService.getFavorites());
  const [mealPlan, setMealPlan] = useState<MealPlanEntry[]>(() => dataService.getMealPlan());
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>(() => dataService.getShoppingList());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [randomModalOpen, setRandomModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  useEffect(() => {
    dataService.getAllRecipes().then(setRecipes);
    dataService.getReviews().then(setReviews);
  }, []);

  const notify = (text: string, tone: 'success' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  };

  // Deterministic Recipe of the Day based on current calendar date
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
      dataService.saveFavorites(next, user?.id);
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
    setReviews(updatedReviews);

    // Recalculate recipe rating locally for immediate feedback
    const recipeReviews = updatedReviews.filter((r) => r.recipeId === recipeId);
    if (recipeReviews.length > 0) {
      const avg =
        recipeReviews.reduce((sum, r) => sum + r.rating, 0) / recipeReviews.length;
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
      dataService.saveShoppingList(next, user?.id);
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
      dataService.saveShoppingList(next, user?.id);
      return next;
    });
  };

  const removeShoppingItem = (id: string) => {
    setShoppingList((prev) => {
      const next = prev.filter((item) => item.id !== id);
      dataService.saveShoppingList(next, user?.id);
      return next;
    });
  };

  const clearCheckedShoppingItems = () => {
    setShoppingList((prev) => {
      const next = prev.filter((item) => !item.checked);
      dataService.saveShoppingList(next, user?.id);
      return next;
    });
  };

  const clearAllShoppingItems = () => {
    setShoppingList([]);
    dataService.saveShoppingList([], user?.id);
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
      dataService.saveMealPlan(next, user?.id);
      return next;
    });
    notify('Added to Meal Planner!', 'success');
  };

  const removeMealSlot = (id: string) => {
    setMealPlan((prev) => {
      const next = prev.filter((e) => e.id !== id);
      dataService.saveMealPlan(next, user?.id);
      return next;
    });
  };

  const clearMealPlan = () => {
    setMealPlan([]);
    dataService.saveMealPlan([], user?.id);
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

  const submitUserRecipe = async (recipe: Recipe) => {
    const saved = await dataService.createRecipe(recipe);
    setRecipes((prev) => [saved, ...prev]);
    notify('Recipe published to Little_Chef!', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        recipes,
        reviews,
        favorites,
        mealPlan,
        shoppingList,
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
