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
  platform?: string;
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
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred?: (type: 'success' | 'warning' | 'error') => void;
  };
}

const TG_SESSION_STORAGE_KEY = 'littlechef_tg_session_token';

export function getStoredTelegramSessionToken(): string | null {
  try {
    return window.localStorage.getItem(TG_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredTelegramSessionToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TG_SESSION_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TG_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions inside sandboxed WebViews
  }
}

export function getTelegramWebApp(): TelegramWebAppHandle | null {
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebAppHandle } }).Telegram?.WebApp;
  if (!tg || (!tg.initData && !tg.initDataUnsafe?.user)) return null;
  return tg;
}

export function isEmbeddedWebView(): boolean {
  if (getTelegramWebApp()) return true;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  return /TelegramWebview|WebView|; wv\)|FBAN|FBAV|Instagram|Line\/|MicroMessenger/i.test(ua);
}

export function openInExternalBrowser(url?: string): boolean {
  const target = url || window.location.href;
  const tg = getTelegramWebApp();
  if (tg?.openLink) {
    tg.openLink(target, { try_instant_view: false });
    return true;
  }
  return false;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const firebaseToken = await auth.currentUser?.getIdToken().catch(() => null);
  const token = firebaseToken || getStoredTelegramSessionToken();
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
  if (res.status === 401 && !auth.currentUser) {
    setStoredTelegramSessionToken(null);
  }
  if (!res.ok) return null;
  return res.json();
}

export interface VerifyTelegramSessionResponse {
  valid: boolean;
  uid?: string;
  sessionToken?: string;
  linkedProfile?: {
    id: string;
    email: string;
    fullName: string;
    telegramChatId: string;
    telegramUsername: string;
    telegramLinked: boolean;
  };
  user?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
    language_code?: string;
  };
  error?: string;
}

export async function verifyTelegramMiniAppSession(
  initData: string
): Promise<VerifyTelegramSessionResponse | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/telegram/verify-webapp', {
      method: 'POST',
      headers,
      body: JSON.stringify({ initData }),
    });
    const data = (await res.json()) as VerifyTelegramSessionResponse;
    if (!res.ok || !data?.valid) {
      return null;
    }
    if (data.sessionToken) {
      setStoredTelegramSessionToken(data.sessionToken);
    }
    return data;
  } catch {
    return null;
  }
}

export async function publishCommunityRecipeViaServer(recipe: Recipe): Promise<boolean> {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) return false;
  const res = await fetch('/api/telegram/community-recipe', {
    method: 'POST',
    headers,
    body: JSON.stringify({ recipe }),
  });
  if (res.status === 401 && !auth.currentUser) {
    setStoredTelegramSessionToken(null);
  }
  return res.ok;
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
  if (res.status === 401 && !auth.currentUser) {
    setStoredTelegramSessionToken(null);
  }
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
