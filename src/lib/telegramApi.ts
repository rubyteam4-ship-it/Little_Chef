import { auth } from './firebase';
import type {
  ActiveCookingTimer,
  FridgeMatchResult,
  Language,
  MealPlanEntry,
  Recipe,
  ShoppingListItem,
  TelegramBotStatus,
} from '../types';

export interface TelegramWebAppHandle {
  initData?: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
    start_param?: string;
  };
  colorScheme?: 'light' | 'dark';
  ready?: () => void;
  expand?: () => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred?: (type: 'success' | 'warning' | 'error') => void;
  };
}

export function getTelegramWebApp(): TelegramWebAppHandle | null {
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebAppHandle } }).Telegram?.WebApp;
  if (!tg || (!tg.initData && !tg.initDataUnsafe?.user)) return null;
  return tg;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken().catch(() => null);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchTelegramBotStatus(): Promise<TelegramBotStatus> {
  try {
    const res = await fetch('/api/telegram/status');
    if (!res.ok) throw new Error('Status failed');
    return (await res.json()) as TelegramBotStatus;
  } catch {
    return {
      botConfigured: false,
      botUsername: '',
      appUrl: '',
      activeTimersCount: 0,
      communityRecipesCount: 0,
    };
  }
}

export async function requestTelegramPairingCode(
  language: Language,
  fullName?: string
): Promise<{ code: string; expiresInMinutes: number; deepLink: string | null } | null> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return null;
  const res = await fetch('/api/telegram/pairing-code', {
    method: 'POST',
    headers,
    body: JSON.stringify({ language, fullName }),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function unlinkTelegramOnServer(): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return;
  await fetch('/api/telegram/unlink', { method: 'POST', headers });
}

export interface BotDeltaPayload {
  id: string;
  type: 'toggle_shopping' | 'clear_checked_shopping' | 'add_shopping_items' | 'add_community_recipe';
  itemId?: string;
  checked?: boolean;
  items?: ShoppingListItem[];
  recipe?: Recipe;
}

export interface ServerSyncResult {
  linked: boolean;
  telegramUsername: string | null;
  telegramChatId: string | null;
  botActions: BotDeltaPayload[];
  activeTimers: ActiveCookingTimer[];
  communityRecipes: Recipe[];
}

export async function pushKitchenSyncToServer(payload: {
  language: Language;
  shoppingList: ShoppingListItem[];
  mealPlan: MealPlanEntry[];
  favorites: string[];
}): Promise<ServerSyncResult | null> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return null;
  const res = await fetch('/api/telegram/sync', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function verifyTelegramMiniAppSession(initData: string) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/telegram/verify-webapp', {
    method: 'POST',
    headers,
    body: JSON.stringify({ initData }),
  });
  return res.json();
}

export async function triggerServerCookingTimer(payload: {
  id?: string;
  recipeSlug: string;
  recipeTitle: string;
  stepNumber: number;
  minutes: number;
  language: Language;
  action?: 'start' | 'cancel';
}): Promise<{ ok: boolean; telegramNotified?: boolean } | null> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return null;
  const res = await fetch('/api/telegram/timer', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchSmartFridgeMatch(params: {
  query: string;
  language: Language;
  maxMinutes?: number;
  dietary?: 'all' | 'vegan' | 'vegetarian';
  limit?: number;
}): Promise<FridgeMatchResult> {
  const res = await fetch('/api/ai/fridge-match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error('Failed to match ingredients');
  }
  return res.json();
}
