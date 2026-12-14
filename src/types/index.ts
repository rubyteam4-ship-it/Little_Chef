export type Language = 'en' | 'ru' | 'uz';

export type LocalizedText = {
  en: string;
  ru: string;
  uz: string;
};

export type CategorySlug =
  | 'first-courses'
  | 'main-courses'
  | 'salads'
  | 'desserts'
  | 'drinks'
  | 'vegan'
  | 'vegetarian';

export type CountrySlug =
  | 'italian'
  | 'japanese'
  | 'uzbek'
  | 'french'
  | 'korean'
  | 'chinese'
  | 'turkish'
  | 'indian'
  | 'mexican'
  | 'georgian'
  | 'arabic'
  | 'american';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Ingredient {
  id: string;
  name: LocalizedText;
  quantity: number;
  unit: LocalizedText;
  aisle: 'produce' | 'meat' | 'dairy' | 'pantry' | 'spices' | 'bakery' | 'beverages';
  notes?: LocalizedText;
}

export interface RecipeStep {
  stepNumber: number;
  title: LocalizedText;
  instruction: LocalizedText;
  image?: string;
  timerMinutes?: number;
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface Recipe {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  country: CountrySlug;
  category: 'first-courses' | 'main-courses' | 'salads' | 'desserts' | 'drinks';
  isVegan: boolean;
  isVegetarian: boolean;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  totalTimeMinutes: number;
  difficulty: Difficulty;
  servings: number;
  image: string;
  galleryImages: string[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
  nutrition: NutritionInfo;
  rating: number;
  reviewCount: number;
  isPopular?: boolean;
  tags: string[];
  authorId?: string;
  authorName?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  recipeId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealPlanEntry {
  id: string;
  day: DayOfWeek;
  slot: MealSlot;
  recipeId: string;
  servings: number;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  aisle: Ingredient['aisle'] | 'other';
  checked: boolean;
  recipeTitle?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  bio: string;
  favoriteCuisine?: CountrySlug;
  dietaryPreference?: 'none' | 'vegetarian' | 'vegan';
  telegramChatId?: string;
  telegramUsername?: string;
  telegramLinked?: boolean;
  createdAt: string;
}

export interface ActiveCookingTimer {
  id: string;
  recipeSlug: string;
  recipeTitle: string;
  stepNumber: number;
  durationSeconds: number;
  endsAtMs: number;
  status: 'running' | 'paused' | 'completed';
  notifyTelegram: boolean;
}

export interface FridgeMatchEntry {
  recipe: Recipe;
  matchPercent: number;
  matchedIngredients: string[];
  missingIngredients: {
    name: string;
    quantity: number;
    unit: string;
    aisle: Ingredient['aisle'];
  }[];
}

export interface FridgeMatchResult {
  chefSummary: string;
  substitutionTip: string;
  usedGemini: boolean;
  matches: FridgeMatchEntry[];
}

export interface TelegramBotStatus {
  botConfigured: boolean;
  botUsername: string;
  appUrl: string;
  activeTimersCount: number;
  communityRecipesCount: number;
}

export interface CuisineInfo {
  slug: CountrySlug;
  name: LocalizedText;
  countryName: LocalizedText;
  flag: string;
  tagline: LocalizedText;
  description: LocalizedText;
  signatureIngredients: LocalizedText[];
  image: string;
  accentColor: string;
}

export interface CategoryInfo {
  slug: CategorySlug;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  iconName: string;
}

export interface CookingTip {
  id: string;
  slug: string;
  category: 'knife-skills' | 'spices' | 'baking' | 'prep' | 'pantry';
  title: LocalizedText;
  summary: LocalizedText;
  content: LocalizedText;
  readTimeMinutes: number;
  image: string;
}
