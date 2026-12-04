import { INITIAL_RECIPES } from '../data/recipes';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  DayOfWeek,
  Language,
  MealPlanEntry,
  MealSlot,
  Recipe,
  Review,
  ShoppingListItem,
  UserProfile,
} from '../types';

const KEYS = {
  USER_RECIPES: 'lc_user_recipes_v1',
  REVIEWS: 'lc_reviews_v1',
  FAVORITES: 'lc_favorites_v1',
  MEAL_PLAN: 'lc_meal_plan_v1',
  SHOPPING_LIST: 'lc_shopping_list_v1',
  CURRENT_USER: 'lc_current_user_v1',
  USERS_DB: 'lc_users_db_v1',
  NEWSLETTER: 'lc_newsletter_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-seed-1',
    recipeId: 'rec-uzbek-plov',
    userId: 'seed-1',
    userName: 'Dilnoza Karimova',
    rating: 5,
    comment: 'Made this for Sunday family lunch—the whole cumin and sweet carrots turned out exactly like Samarkand home cooking!',
    createdAt: '2026-02-10T14:20:00Z',
  },
  {
    id: 'rev-seed-2',
    recipeId: 'rec-italian-tiramisu',
    userId: 'seed-2',
    userName: 'Marco Bellini',
    rating: 5,
    comment: 'Balanced coffee flavor and super light mascarpone cream. Scaling to 8 servings for a dinner party worked seamlessly.',
    createdAt: '2026-02-12T18:10:00Z',
  },
  {
    id: 'rev-seed-3',
    recipeId: 'rec-georgian-khachapuri',
    userId: 'seed-3',
    userName: 'Elena Morozova',
    rating: 5,
    comment: 'The cheese crust edges were golden and crisp, and the built-in 16-minute timer saved me from overbaking the yolk!',
    createdAt: '2026-02-14T11:30:00Z',
  },
];

export const dataService = {
  // ---------------- RECIPES ----------------
  async getAllRecipes(): Promise<Recipe[]> {
    const userRecipes = readStorage<Recipe[]>(KEYS.USER_RECIPES, []);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('recipes')
          .select('*, recipe_ingredients(*), recipe_steps(*)')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const remoteRecipes: Recipe[] = data.map((row) => ({
            id: row.id,
            slug: row.slug,
            title: row.title,
            description: row.description,
            country: row.country,
            category: row.category,
            isVegan: row.is_vegan,
            isVegetarian: row.is_vegetarian,
            prepTimeMinutes: row.prep_time_minutes,
            cookTimeMinutes: row.cook_time_minutes,
            totalTimeMinutes: row.total_time_minutes,
            difficulty: row.difficulty,
            servings: row.servings,
            image: row.image,
            galleryImages: row.gallery_images || [row.image],
            ingredients: (row.recipe_ingredients || [])
              .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
              .map((ing: { id: string; name: Recipe['title']; quantity: number; unit: Recipe['title']; aisle: Recipe['ingredients'][0]['aisle']; notes?: Recipe['title'] }) => ({
                id: ing.id,
                name: ing.name,
                quantity: Number(ing.quantity),
                unit: ing.unit,
                aisle: ing.aisle,
                notes: ing.notes,
              })),
            steps: (row.recipe_steps || [])
              .sort((a: { step_number: number }, b: { step_number: number }) => a.step_number - b.step_number)
              .map((st: { step_number: number; title: Recipe['title']; instruction: Recipe['title']; image?: string; timer_minutes?: number }) => ({
                stepNumber: st.step_number,
                title: st.title,
                instruction: st.instruction,
                image: st.image,
                timerMinutes: st.timer_minutes,
              })),
            nutrition: row.nutrition,
            rating: Number(row.rating),
            reviewCount: row.review_count,
            isPopular: row.is_popular,
            tags: row.tags || [],
            authorId: row.author_id,
            authorName: row.author_name,
            createdAt: row.created_at,
          }));
          return [...userRecipes, ...remoteRecipes];
        }
      } catch {
        // Fallback to local dataset
      }
    }

    return [...userRecipes, ...INITIAL_RECIPES];
  },

  async createRecipe(recipe: Recipe): Promise<Recipe> {
    const existing = readStorage<Recipe[]>(KEYS.USER_RECIPES, []);
    const updated = [recipe, ...existing];
    writeStorage(KEYS.USER_RECIPES, updated);

    if (isSupabaseConfigured && supabase && recipe.authorId) {
      try {
        await supabase.from('recipes').insert({
          id: recipe.id,
          slug: recipe.slug,
          title: recipe.title,
          description: recipe.description,
          country: recipe.country,
          category: recipe.category,
          is_vegan: recipe.isVegan,
          is_vegetarian: recipe.isVegetarian,
          prep_time_minutes: recipe.prepTimeMinutes,
          cook_time_minutes: recipe.cookTimeMinutes,
          total_time_minutes: recipe.totalTimeMinutes,
          difficulty: recipe.difficulty,
          servings: recipe.servings,
          image: recipe.image,
          gallery_images: recipe.galleryImages,
          nutrition: recipe.nutrition,
          tags: recipe.tags,
          author_id: recipe.authorId,
          author_name: recipe.authorName,
        });
      } catch {
        // Already persisted locally
      }
    }

    return recipe;
  },

  // ---------------- REVIEWS ----------------
  async getReviews(): Promise<Review[]> {
    const localReviews = readStorage<Review[]>(KEYS.REVIEWS, SEED_REVIEWS);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) {
          return data.map((r) => ({
            id: r.id,
            recipeId: r.recipe_id,
            userId: r.user_id,
            userName: r.user_name,
            userAvatar: r.user_avatar,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.created_at,
          }));
        }
      } catch {
        // Fallback
      }
    }

    return localReviews;
  },

  async addReview(review: Review): Promise<Review[]> {
    const existing = readStorage<Review[]>(KEYS.REVIEWS, SEED_REVIEWS);
    const updated = [review, ...existing];
    writeStorage(KEYS.REVIEWS, updated);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('reviews').insert({
          recipe_id: review.recipeId,
          user_id: review.userId,
          user_name: review.userName,
          rating: review.rating,
          comment: review.comment,
        });
      } catch {
        // Persisted locally
      }
    }

    return updated;
  },

  // ---------------- FAVORITES ----------------
  getFavorites(): string[] {
    return readStorage<string[]>(KEYS.FAVORITES, ['rec-uzbek-plov', 'rec-italian-tiramisu']);
  },

  async saveFavorites(ids: string[], userId?: string): Promise<void> {
    writeStorage(KEYS.FAVORITES, ids);
    if (isSupabaseConfigured && supabase && userId) {
      try {
        await supabase.from('favorites').delete().eq('user_id', userId);
        if (ids.length > 0) {
          await supabase.from('favorites').insert(ids.map((recipe_id) => ({ user_id: userId, recipe_id })));
        }
      } catch {
        // Persisted locally
      }
    }
  },

  // ---------------- MEAL PLANNER ----------------
  getMealPlan(): MealPlanEntry[] {
    return readStorage<MealPlanEntry[]>(KEYS.MEAL_PLAN, [
      { id: 'mp-seed-1', day: 'monday', slot: 'dinner', recipeId: 'rec-japanese-ramen', servings: 2 },
      { id: 'mp-seed-2', day: 'wednesday', slot: 'lunch', recipeId: 'rec-arabic-fattoush', servings: 2 },
      { id: 'mp-seed-3', day: 'friday', slot: 'dinner', recipeId: 'rec-uzbek-plov', servings: 4 },
      { id: 'mp-seed-4', day: 'sunday', slot: 'breakfast', recipeId: 'rec-arabic-shakshuka', servings: 3 },
    ]);
  },

  async saveMealPlan(entries: MealPlanEntry[], userId?: string): Promise<void> {
    writeStorage(KEYS.MEAL_PLAN, entries);
    if (isSupabaseConfigured && supabase && userId) {
      try {
        await supabase.from('meal_plans').delete().eq('user_id', userId);
        if (entries.length > 0) {
          await supabase.from('meal_plans').insert(
            entries.map((e) => ({
              user_id: userId,
              day_of_week: e.day as DayOfWeek,
              meal_slot: e.slot as MealSlot,
              recipe_id: e.recipeId,
              servings: e.servings,
            }))
          );
        }
      } catch {
        // Persisted locally
      }
    }
  },

  // ---------------- SHOPPING LIST ----------------
  getShoppingList(): ShoppingListItem[] {
    return readStorage<ShoppingListItem[]>(KEYS.SHOPPING_LIST, []);
  },

  async saveShoppingList(items: ShoppingListItem[], userId?: string): Promise<void> {
    writeStorage(KEYS.SHOPPING_LIST, items);
    if (isSupabaseConfigured && supabase && userId) {
      try {
        await supabase.from('shopping_list_items').delete().eq('user_id', userId);
        if (items.length > 0) {
          await supabase.from('shopping_list_items').insert(
            items.map((item) => ({
              user_id: userId,
              name: item.name,
              quantity: item.quantity,
              unit: item.unit,
              aisle: item.aisle,
              checked: item.checked,
              recipe_title: item.recipeTitle,
            }))
          );
        }
      } catch {
        // Persisted locally
      }
    }
  },

  // ---------------- AUTH & PROFILE ----------------
  getCurrentUser(): UserProfile | null {
    return readStorage<UserProfile | null>(KEYS.CURRENT_USER, null);
  },

  async signUp(email: string, password: string, fullName: string): Promise<{ user: UserProfile | null; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password || !fullName.trim()) {
      return { user: null, error: 'Please fill in all fields.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { user: null, error: error.message };
      if (data.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: cleanEmail,
          fullName: fullName.trim(),
          bio: 'Home cook exploring global flavors on Little_Chef.',
          favoriteCuisine: 'uzbek',
          dietaryPreference: 'none',
          createdAt: new Date().toISOString(),
        };
        await supabase.from('profiles').upsert({
          id: profile.id,
          email: profile.email,
          full_name: profile.fullName,
          bio: profile.bio,
        });
        writeStorage(KEYS.CURRENT_USER, profile);
        return { user: profile };
      }
    }

    const users = readStorage<Array<UserProfile & { password: string }>>(KEYS.USERS_DB, []);
    if (users.some((u) => u.email === cleanEmail)) {
      return { user: null, error: 'An account with this email already exists.' };
    }

    const newUser: UserProfile & { password: string } = {
      id: `chef-${Date.now()}`,
      email: cleanEmail,
      password,
      fullName: fullName.trim(),
      bio: 'Passionate home cook discovering global kitchens.',
      favoriteCuisine: 'uzbek',
      dietaryPreference: 'none',
      createdAt: new Date().toISOString(),
    };
    writeStorage(KEYS.USERS_DB, [...users, newUser]);
    const { password: _p, ...profile } = newUser;
    writeStorage(KEYS.CURRENT_USER, profile);
    return { user: profile };
  },

  async signIn(email: string, password: string): Promise<{ user: UserProfile | null; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) return { user: null, error: error.message };
      if (data.user) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
        const profile: UserProfile = {
          id: data.user.id,
          email: cleanEmail,
          fullName: prof?.full_name || data.user.user_metadata?.full_name || cleanEmail.split('@')[0],
          bio: prof?.bio || '',
          favoriteCuisine: prof?.favorite_cuisine,
          dietaryPreference: prof?.dietary_preference || 'none',
          createdAt: prof?.created_at || new Date().toISOString(),
        };
        writeStorage(KEYS.CURRENT_USER, profile);
        return { user: profile };
      }
    }

    const users = readStorage<Array<UserProfile & { password: string }>>(KEYS.USERS_DB, []);
    const found = users.find((u) => u.email === cleanEmail && u.password === password);
    if (!found) {
      return { user: null, error: 'Invalid email or password. Try creating an account or Demo Chef login.' };
    }
    const { password: _p, ...profile } = found;
    writeStorage(KEYS.CURRENT_USER, profile);
    return { user: profile };
  },

  async signInDemoChef(): Promise<UserProfile> {
    const demo: UserProfile = {
      id: 'demo-chef-001',
      email: 'chef@littlechef.kitchen',
      fullName: 'Laylo & Marco (Demo Chef)',
      bio: 'Exploring Silk Road spices, Tuscan comfort soups, and weekend pastry baking.',
      favoriteCuisine: 'uzbek',
      dietaryPreference: 'none',
      createdAt: '2026-01-01T10:00:00Z',
    };
    writeStorage(KEYS.CURRENT_USER, demo);
    return demo;
  },

  async updateProfile(profile: UserProfile): Promise<UserProfile> {
    writeStorage(KEYS.CURRENT_USER, profile);
    const users = readStorage<Array<UserProfile & { password?: string }>>(KEYS.USERS_DB, []);
    const updatedUsers = users.map((u) => (u.id === profile.id ? { ...u, ...profile } : u));
    writeStorage(KEYS.USERS_DB, updatedUsers);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('profiles').upsert({
          id: profile.id,
          email: profile.email,
          full_name: profile.fullName,
          bio: profile.bio,
          favorite_cuisine: profile.favoriteCuisine,
          dietary_preference: profile.dietaryPreference,
        });
      } catch {
        // Local saved
      }
    }
    return profile;
  },

  async signOut(): Promise<void> {
    localStorage.removeItem(KEYS.CURRENT_USER);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore
      }
    }
  },

  // ---------------- NEWSLETTER ----------------
  async subscribeNewsletter(email: string, lang: Language): Promise<void> {
    const list = readStorage<string[]>(KEYS.NEWSLETTER, []);
    if (!list.includes(email)) {
      writeStorage(KEYS.NEWSLETTER, [...list, email]);
    }
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('newsletter_subscribers').upsert({ email, language: lang });
      } catch {
        // Local saved
      }
    }
  },
};
