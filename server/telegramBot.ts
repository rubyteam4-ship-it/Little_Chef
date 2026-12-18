import crypto from 'node:crypto';
import { CATEGORIES } from '../src/data/categories.ts';
import { CUISINES } from '../src/data/cuisines.ts';
import { INITIAL_RECIPES } from '../src/data/recipes.ts';
import { DEFAULT_FILTERS, filterAndSortRecipes } from '../src/lib/filterRecipes.ts';
import type { CountrySlug, Language, Recipe, ShoppingListItem } from '../src/types/index.ts';
import { matchFridgeRecipes } from './fridgeMatcher.ts';
import { stateStore } from './stateStore.ts';

interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  language_code?: string;
}

interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: { id: number; type: string };
  text?: string;
}

interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

interface TelegramInlineQuery {
  id: string;
  from: TelegramUser;
  query: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
  inline_query?: TelegramInlineQuery;
}

type InlineButton = {
  text: string;
  callback_data?: string;
  url?: string;
  web_app?: { url: string };
};

export interface TelegramVerifiedWebApp {
  valid: boolean;
  user?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
    language_code?: string;
  };
  startParam?: string;
}

let cachedBotUsername = '';

export function getBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
}

const VALID_TELEGRAM_USERNAME = /^[A-Za-z][A-Za-z0-9_]{3,31}$/;

export function getBotUsername(): string {
  if (cachedBotUsername) return cachedBotUsername;
  const configured = (process.env.TELEGRAM_BOT_USERNAME?.trim() || '').replace(/^@/, '');
  return VALID_TELEGRAM_USERNAME.test(configured) ? configured : '';
}

let meLookupPromise: Promise<string> | null = null;
export async function ensureBotUsernameLoaded(): Promise<string> {
  const existing = getBotUsername();
  if (existing) return existing;
  const token = getBotToken();
  if (!token) return '';
  if (!meLookupPromise) {
    meLookupPromise = (async () => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
        const json = (await res.json()) as { ok?: boolean; result?: { username?: string } };
        if (json.ok && json.result?.username) {
          cachedBotUsername = json.result.username.replace(/^@/, '');
        }
      } catch {
        // Ignore transient lookup failure
      }
      return getBotUsername();
    })();
  }
  return meLookupPromise;
}

export function isPrivatePreviewUrl(url: string): boolean {
  if (!url) return true;
  return /^https?:\/\/(ais-(dev|pre)-[^/]+|localhost|127\.0\.0\.1)(:\d+)?/i.test(url.trim());
}

export function getPublicAppUrl(): string {
  const explicit = process.env.APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  const railwayDomain =
    process.env.RAILWAY_PUBLIC_DOMAIN?.trim() || process.env.RAILWAY_STATIC_URL?.trim();
  if (railwayDomain) {
    const clean = railwayDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return clean ? `https://${clean}` : '';
  }

  return '';
}

const TELEGRAM_SECRET_PATTERN = /^[A-Za-z0-9_-]{1,256}$/;

export function getWebhookSecret(): string {
  const explicit = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (explicit) {
    if (TELEGRAM_SECRET_PATTERN.test(explicit)) {
      return explicit;
    }
    // Normalize arbitrary user string into Telegram-compliant [A-Za-z0-9_-] token
    return crypto
      .createHmac('sha256', 'little-chef-telegram-webhook-norm-v1')
      .update(explicit)
      .digest('base64url');
  }

  const botToken = getBotToken();
  if (botToken) {
    return crypto
      .createHmac('sha256', 'little-chef-telegram-webhook-v1')
      .update(botToken)
      .digest('base64url');
  }

  return stateStore.getOrCreateFallbackWebhookSecret();
}

export function verifyWebhookSecretHeader(headerValue: string | string[] | undefined): boolean {
  const provided = (Array.isArray(headerValue) ? headerValue[0] : headerValue)?.trim() || '';
  if (!provided) return false;

  const expected = getWebhookSecret();
  const providedDigest = crypto.createHash('sha256').update(provided).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export function isWebhookModeEnabled(): boolean {
  const flag = process.env.TELEGRAM_USE_WEBHOOK?.trim().toLowerCase();
  if (flag === 'true' || flag === '1') return true;
  if (flag === 'false' || flag === '0') return false;
  // Auto-enable webhook on Railway once a public HTTPS domain is generated
  return Boolean(process.env.RAILWAY_PUBLIC_DOMAIN?.trim()) && getPublicAppUrl().startsWith('https://');
}

export interface TelegramMiniAppTokenPayload {
  uid: string;
  chatId: number;
  username?: string;
  fullName?: string;
  language: Language;
  exp: number;
}

export function createTelegramMiniAppToken(
  payload: Omit<TelegramMiniAppTokenPayload, 'exp'>
): string {
  const full: TelegramMiniAppTokenPayload = {
    ...payload,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getWebhookSecret())
    .update(`miniapp:${body}`)
    .digest('base64url');
  return `tg.${body}.${sig}`;
}

export function verifyTelegramMiniAppToken(token: string): TelegramMiniAppTokenPayload | null {
  if (!token.startsWith('tg.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  if (!body || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getWebhookSecret())
      .update(`miniapp:${body}`)
      .digest('base64url');
    const a = crypto.createHash('sha256').update(sig).digest();
    const b = crypto.createHash('sha256').update(expectedSig).digest();
    if (!crypto.timingSafeEqual(a, b)) return null;

    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TelegramMiniAppTokenPayload;
    if (!parsed?.uid || !parsed?.chatId || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function registerTelegramWebhook(
  customBaseUrl?: string
): Promise<{ ok: boolean; webhookUrl?: string; error?: string }> {
  const token = getBotToken();
  if (!token) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN is not configured' };
  }
  const baseUrl = (customBaseUrl || getPublicAppUrl()).replace(/\/$/, '');
  if (!baseUrl.startsWith('https://')) {
    return { ok: false, error: 'APP_URL must be an https:// URL to register a Telegram webhook' };
  }

  const webhookUrl = `${baseUrl}/api/telegram/webhook`;
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: webhookUrl,
      secret_token: getWebhookSecret(),
      allowed_updates: ['message', 'callback_query', 'inline_query'],
      drop_pending_updates: false,
    }),
  });
  const json = (await res.json()) as { ok?: boolean; description?: string };
  if (!json.ok) {
    return { ok: false, webhookUrl, error: json.description || 'Telegram setWebhook failed' };
  }
  return { ok: true, webhookUrl };
}

export function verifyTelegramWebAppInitData(
  initData: string,
  botToken = getBotToken()
): TelegramVerifiedWebApp {
  if (!initData || !botToken) return { valid: false };
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return { valid: false };
    params.delete('hash');

    const entries = Array.from(params.entries()).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const expectedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    const providedBuf = Buffer.from(hash, 'hex');
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    if (providedBuf.length === 0 || providedBuf.length !== expectedBuf.length) {
      return { valid: false };
    }
    const valid = crypto.timingSafeEqual(providedBuf, expectedBuf);
    if (!valid) return { valid: false };

    const userRaw = params.get('user');
    const user = userRaw ? (JSON.parse(userRaw) as TelegramVerifiedWebApp['user']) : undefined;
    const startParam = params.get('start_param') || undefined;
    return { valid: true, user, startParam };
  } catch {
    return { valid: false };
  }
}

async function callTelegramApi(method: string, body: Record<string, unknown>): Promise<unknown> {
  const token = getBotToken();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { ok?: boolean; result?: unknown; description?: string };
    if (!data.ok) {
      console.warn(`[Telegram API] ${method} failed:`, data.description);
    }
    return data.result ?? null;
  } catch (err) {
    console.warn(`[Telegram API] ${method} network error:`, err);
    return null;
  }
}

export async function sendTelegramMessage(
  chatId: number,
  text: string,
  options?: {
    inlineKeyboard?: InlineButton[][];
    replyKeyboard?: string[][];
    parseMode?: 'HTML' | 'Markdown';
  }
) {
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: options?.parseMode ?? 'HTML',
    disable_web_page_preview: true,
  };
  if (options?.inlineKeyboard) {
    payload.reply_markup = { inline_keyboard: options.inlineKeyboard };
  } else if (options?.replyKeyboard) {
    payload.reply_markup = {
      keyboard: options.replyKeyboard.map((row) => row.map((label) => ({ text: label }))),
      resize_keyboard: true,
    };
  }
  return callTelegramApi('sendMessage', payload);
}

async function editTelegramMessage(
  chatId: number,
  messageId: number,
  text: string,
  inlineKeyboard?: InlineButton[][]
) {
  return callTelegramApi('editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  });
}

function getAllRecipes(): Recipe[] {
  return [...stateStore.getCommunityRecipes(), ...INITIAL_RECIPES];
}

function resolveLang(chatId: number, user?: TelegramUser): Language {
  const linked = stateStore.getLinkByChatId(chatId);
  if (linked) return linked.language;
  const code = (user?.language_code || '').toLowerCase();
  if (code.startsWith('uz')) return 'uz';
  if (code.startsWith('en')) return 'en';
  return 'ru';
}

function buildRecipeLinkButton(slug: string, label: string): InlineButton | null {
  const appUrl = getPublicAppUrl();
  if (!appUrl.startsWith('https://') || isPrivatePreviewUrl(appUrl)) return null;
  return {
    text: label,
    web_app: { url: `${appUrl}/miniapp?recipe=${encodeURIComponent(slug)}` },
  };
}

function buildMiniAppButton(path: string, label: string): InlineButton | null {
  const appUrl = getPublicAppUrl();
  if (!appUrl.startsWith('https://') || isPrivatePreviewUrl(appUrl)) return null;
  return {
    text: label,
    web_app: { url: `${appUrl}${path}` },
  };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getReplyMenu(lang: Language): string[][] {
  if (lang === 'en') {
    return [
      ['🧊 From Fridge', '🔍 Search Recipes'],
      ['🛒 Shopping List', '📅 Meal Plan'],
      ['⏱ Timers', '🎲 Random Dish'],
      ['➕ Add Recipe', '🌟 Daily Pick'],
    ];
  }
  if (lang === 'uz') {
    return [
      ['🧊 Mahsulotdan tanlash', '🔍 Retsept qidirish'],
      ['🛒 Xarid ro‘yxati', '📅 Ovqat rejasi'],
      ['⏱ Taymerlar', '🎲 Tasodifiy taom'],
      ['➕ Retsept qo‘shish', '🌟 Kun retsepti'],
    ];
  }
  return [
    ['🧊 Из продуктов', '🔍 Поиск рецептов'],
    ['🛒 Список покупок', '📅 План меню'],
    ['⏱ Таймеры', '🎲 Случайный рецепт'],
    ['➕ Добавить рецепт', '🌟 Рецепт дня'],
  ];
}

async function sendWelcome(chatId: number, lang: Language, linkedName?: string) {
  const miniAppBtn = buildMiniAppButton('/miniapp', lang === 'en' ? '🍳 Open Mini App' : '🍳 Открыть Mini App');
  const inlineKeyboard: InlineButton[][] = [
    ...(miniAppBtn ? [[miniAppBtn]] : []),
    [
      { text: lang === 'en' ? '🧊 Match by Fridge' : '🧊 Подбор из продуктов', callback_data: 'menu:fridge' },
      { text: lang === 'en' ? '🌍 12 Cuisines' : '🌍 12 кухонь мира', callback_data: 'menu:cuisines' },
    ],
    [
      { text: lang === 'en' ? '🛒 Shopping List' : '🛒 Список покупок', callback_data: 'menu:shopping' },
      { text: lang === 'en' ? '📅 Meal Plan' : '📅 План меню', callback_data: 'menu:plan' },
    ],
    [
      { text: lang === 'en' ? '⏱ Timers' : '⏱ Таймеры', callback_data: 'menu:timers' },
      { text: lang === 'en' ? '➕ Add Recipe' : '➕ Добавить рецепт', callback_data: 'menu:addrecipe' },
    ],
  ];

  const greeting =
    lang === 'en'
      ? `<b>Welcome to Little_Chef Bot!</b>${linkedName ? `\n✅ Linked account: <b>${escapeHtml(linkedName)}</b>` : ''}\n\nSend me any ingredients in your fridge (e.g. <i>"chickpeas, tomatoes, garlic"</i>) or choose an action below.`
      : lang === 'uz'
        ? `<b>Little_Chef botiga xush kelibsiz!</b>${linkedName ? `\n✅ Ulangan hisob: <b>${escapeHtml(linkedName)}</b>` : ''}\n\nMuzlatgichdagi mahsulotlarni yozing (masalan: <i>"no'xat, pomidor, sarimsoq"</i>) yoki quyidagi tugmani tanlang.`
        : `<b>Добро пожаловать в Little_Chef!</b>${linkedName ? `\n✅ Аккаунт привязан: <b>${escapeHtml(linkedName)}</b>` : ''}\n\nНапишите продукты из холодильника (например: <i>«нут, томаты, чеснок»</i>) — и я сразу подберу блюда, либо выберите действие в меню.`;

  await sendTelegramMessage(chatId, greeting, { replyKeyboard: getReplyMenu(lang) });
  await sendTelegramMessage(
    chatId,
    lang === 'en' ? 'Quick actions:' : lang === 'uz' ? 'Tezkor bo‘limlar:' : 'Быстрые разделы:',
    { inlineKeyboard }
  );
}

async function sendRecipeCard(chatId: number, recipe: Recipe, lang: Language, prefix?: string) {
  const title = escapeHtml(recipe.title[lang] || recipe.title.en);
  const desc = escapeHtml(recipe.description[lang] || recipe.description.en);
  const cuisine = CUISINES.find((c) => c.slug === recipe.country);
  const cuisineLabel = cuisine ? `${cuisine.flag} ${cuisine.name[lang] || cuisine.name.en}` : recipe.country;
  const diet = recipe.isVegan ? ' · 🌱 Vegan' : recipe.isVegetarian ? ' · 🥗 Vegetarian' : '';

  const text = `${prefix ? `${prefix}\n\n` : ''}🍽 <b>${title}</b>\n${cuisineLabel} · ⏱ ${recipe.totalTimeMinutes} мин · ⭐ ${recipe.rating.toFixed(1)}${diet}\n\n${desc}`;

  const openBtn = buildRecipeLinkButton(
    recipe.slug,
    lang === 'en' ? '📖 Open in Mini App' : '📖 Открыть в Mini App'
  );
  const row1: InlineButton[] = [
    ...(openBtn ? [openBtn] : []),
    { text: lang === 'en' ? '👨‍🍳 Cook Step-by-Step' : '👨‍🍳 Готовить по шагам', callback_data: `cook:${recipe.id}:0` },
  ];
  const row2: InlineButton[] = [
    { text: lang === 'en' ? '🛒 Add to Basket' : '🛒 В список покупок', callback_data: `shop_add:${recipe.id}` },
    { text: lang === 'en' ? '🎲 Another Dish' : '🎲 Другой рецепт', callback_data: 'menu:random' },
  ];

  await sendTelegramMessage(chatId, text, { inlineKeyboard: [row1, row2] });
}

async function handleFridgeSearch(chatId: number, queryText: string, lang: Language) {
  const result = await matchFridgeRecipes({ query: queryText, language: lang, limit: 3 });

  const header = `🧊 <b>${escapeHtml(result.chefSummary)}</b>\n💡 <i>${escapeHtml(result.substitutionTip)}</i>`;
  await sendTelegramMessage(chatId, header);

  for (const item of result.matches) {
    const title = escapeHtml(item.recipe.title[lang] || item.recipe.title.en);
    const missingText =
      item.missingIngredients.length > 0
        ? item.missingIngredients
            .slice(0, 4)
            .map((m) => m.name)
            .join(', ')
        : lang === 'en'
          ? 'All key ingredients matched!'
          : 'Все основные продукты есть!';

    const msg =
      `🍽 <b>${title}</b> (${item.matchPercent}%)\n` +
      `⏱ ${item.recipe.totalTimeMinutes} мин · ⭐ ${item.recipe.rating.toFixed(1)}\n` +
      `✅ Есть: ${escapeHtml(item.matchedIngredients.join(', ') || '—')}\n` +
      `🛍 Не хватает (${item.missingIngredients.length}): ${escapeHtml(missingText)}`;

    const openBtn = buildRecipeLinkButton(item.recipe.slug, '📖 Mini App');
    await sendTelegramMessage(chatId, msg, {
      inlineKeyboard: [
        [
          ...(openBtn ? [openBtn] : []),
          { text: '🛒 +Недостающее', callback_data: `missing:${item.recipe.id}` },
          { text: '👨‍🍳 Готовить', callback_data: `cook:${item.recipe.id}:0` },
        ],
      ],
    });
  }
}

async function sendShoppingList(chatId: number, lang: Language, editMessageId?: number) {
  const link = stateStore.getLinkByChatId(chatId);
  const snapshot = link ? stateStore.getSnapshotByUid(link.uid) : null;

  if (!link) {
    const text =
      lang === 'en'
        ? '🔗 Link your Little_Chef website account first in Profile → Telegram Bot to sync your shopping list.'
        : '🔗 Привяжите аккаунт сайта в разделе <b>Профиль → Telegram-бот</b>, чтобы видеть и отмечать список покупок прямо здесь.';
    const miniAppBtn = buildMiniAppButton('/miniapp?tab=shopping', '📱 Открыть Mini App');
    await sendTelegramMessage(chatId, text, miniAppBtn ? { inlineKeyboard: [[miniAppBtn]] } : undefined);
    return;
  }

  const items = snapshot?.shoppingList || [];
  if (items.length === 0) {
    const emptyText =
      lang === 'en'
        ? '🛒 Your synced shopping list is empty. Add ingredients from any recipe on the website or in Mini App!'
        : '🛒 Ваш список покупок сейчас пуст. Добавьте продукты из любого рецепта на сайте или через подбор из холодильника!';
    if (editMessageId) {
      await editTelegramMessage(chatId, editMessageId, emptyText);
    } else {
      await sendTelegramMessage(chatId, emptyText);
    }
    return;
  }

  const remaining = items.filter((i) => !i.checked).length;
  const text =
    lang === 'en'
      ? `🛒 <b>Shopping List</b> (${remaining} remaining of ${items.length})\nTap an item to toggle:`
      : `🛒 <b>Список покупок</b> (осталось ${remaining} из ${items.length})\nНажмите на продукт, чтобы отметить:`;

  const keyboard: InlineButton[][] = items.slice(0, 12).map((item) => [
    {
      text: `${item.checked ? '✅' : '⬜'} ${item.name} — ${item.quantity} ${item.unit}`,
      callback_data: `shop_toggle:${item.id}`,
    },
  ]);

  const footerRow: InlineButton[] = [
    { text: lang === 'en' ? '🧹 Clear Checked' : '🧹 Убрать купленные', callback_data: 'shop_clear_checked' },
  ];
  const miniBtn = buildMiniAppButton('/miniapp?tab=shopping', '📱 Mini App');
  if (miniBtn) footerRow.push(miniBtn);
  keyboard.push(footerRow);

  if (editMessageId) {
    await editTelegramMessage(chatId, editMessageId, text, keyboard);
  } else {
    await sendTelegramMessage(chatId, text, { inlineKeyboard: keyboard });
  }
}

async function sendMealPlan(chatId: number, lang: Language) {
  const link = stateStore.getLinkByChatId(chatId);
  const snapshot = link ? stateStore.getSnapshotByUid(link.uid) : null;
  if (!link) {
    await sendTelegramMessage(
      chatId,
      '🔗 Сначала привяжите аккаунт на сайте (Профиль → Telegram-бот), чтобы получать ваше недельное меню.'
    );
    return;
  }

  const entries = snapshot?.mealPlan || [];
  if (entries.length === 0) {
    const btn = buildMiniAppButton('/meal-planner', '📅 Открыть планировщик');
    await sendTelegramMessage(
      chatId,
      '📅 Ваше недельное меню пока пустое. Запланируйте блюда на сайте или в Mini App!',
      btn ? { inlineKeyboard: [[btn]] } : undefined
    );
    return;
  }

  const all = getAllRecipes();
  const lines = entries.slice(0, 14).map((entry) => {
    const rec = all.find((r) => r.id === entry.recipeId);
    const title = rec ? rec.title[lang] || rec.title.en : entry.recipeId;
    return `• <b>${entry.day}</b> (${entry.slot}): ${escapeHtml(title)} · ${entry.servings} порц.`;
  });

  const btn = buildMiniAppButton('/meal-planner', '📅 Открыть в Mini App');
  await sendTelegramMessage(chatId, `📅 <b>Ваше меню на неделю:</b>\n\n${lines.join('\n')}`, {
    inlineKeyboard: btn ? [[btn]] : undefined,
  });
}

async function sendTimersMenu(chatId: number, lang: Language) {
  const link = stateStore.getLinkByChatId(chatId);
  const timers = [
    ...stateStore.getTimersForChatId(chatId),
    ...(link ? stateStore.getTimersForUid(link.uid) : []),
  ].filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i);

  const lines = timers.map((t) => {
    const leftSec = Math.max(0, Math.ceil((t.endsAtMs - Date.now()) / 1000));
    const m = Math.floor(leftSec / 60);
    const s = leftSec % 60;
    return `⏱ <b>${escapeHtml(t.recipeTitle)}</b> (шаг ${t.stepNumber || 1}) — осталось <code>${m}:${String(s).padStart(2, '0')}</code>`;
  });

  const text =
    lines.length > 0
      ? `⏱ <b>Активные таймеры:</b>\n\n${lines.join('\n')}\n\nВы получите уведомление сюда, как только время выйдет.`
      : lang === 'en'
        ? '⏱ No active timers. Start a quick kitchen timer below or from any recipe step!'
        : '⏱ Сейчас нет активных таймеров. Запустите быстрый таймер ниже или прямо с шага рецепта:';

  const keyboard: InlineButton[][] = [
    [
      { text: '⏱ 5 мин', callback_data: 'quick_timer:5' },
      { text: '⏱ 10 мин', callback_data: 'quick_timer:10' },
      { text: '⏱ 15 мин', callback_data: 'quick_timer:15' },
      { text: '⏱ 25 мин', callback_data: 'quick_timer:25' },
    ],
    ...timers.slice(0, 4).map((t) => [
      { text: `❌ Отменить: ${t.recipeTitle.slice(0, 22)}`, callback_data: `timer_cancel:${t.id}` },
    ]),
  ];

  await sendTelegramMessage(chatId, text, { inlineKeyboard: keyboard });
}

async function sendCookingStep(chatId: number, recipeId: string, stepIndex: number, lang: Language, editMessageId?: number) {
  const recipe = getAllRecipes().find((r) => r.id === recipeId);
  if (!recipe || recipe.steps.length === 0) return;

  const idx = Math.max(0, Math.min(stepIndex, recipe.steps.length - 1));
  const step = recipe.steps[idx];
  const recipeTitle = recipe.title[lang] || recipe.title.en;
  const stepTitle = step.title[lang] || step.title.en;
  const instruction = step.instruction[lang] || step.instruction.en;

  const text =
    `👨‍🍳 <b>${escapeHtml(recipeTitle)}</b>\n` +
    `<b>Шаг ${idx + 1} из ${recipe.steps.length}: ${escapeHtml(stepTitle)}</b>\n\n` +
    `${escapeHtml(instruction)}`;

  const navRow: InlineButton[] = [];
  if (idx > 0) navRow.push({ text: '⬅️ Назад', callback_data: `cook:${recipe.id}:${idx - 1}` });
  if (idx < recipe.steps.length - 1) {
    navRow.push({ text: '➡️ Следующий шаг', callback_data: `cook:${recipe.id}:${idx + 1}` });
  }

  const rows: InlineButton[][] = [];
  if (navRow.length > 0) rows.push(navRow);
  if (step.timerMinutes && step.timerMinutes > 0) {
    rows.push([
      {
        text: `⏱ Запустить таймер на ${step.timerMinutes} мин`,
        callback_data: `step_timer:${recipe.id}:${step.stepNumber}:${step.timerMinutes}`,
      },
    ]);
  }
  const openBtn = buildRecipeLinkButton(recipe.slug, '📖 Открыть весь рецепт');
  if (openBtn) rows.push([openBtn]);

  if (editMessageId) {
    await editTelegramMessage(chatId, editMessageId, text, rows);
  } else {
    await sendTelegramMessage(chatId, text, { inlineKeyboard: rows });
  }
}

async function handleAddRecipeWizardStep(chatId: number, text: string, user?: TelegramUser) {
  const session = stateStore.getSession(chatId);
  const lang = resolveLang(chatId, user);

  if (text.trim().toLowerCase() === '/cancel' || text.trim().toLowerCase() === 'отмена') {
    stateStore.clearSession(chatId);
    await sendTelegramMessage(chatId, '❌ Добавление рецепта отменено.');
    return;
  }

  if (session.step === 1) {
    session.draft = { ...(session.draft || {}), title: text.trim() };
    session.step = 2;
    stateStore.setSession(session);
    const cuisineRows: InlineButton[][] = [];
    for (let i = 0; i < CUISINES.length; i += 3) {
      cuisineRows.push(
        CUISINES.slice(i, i + 3).map((c) => ({
          text: `${c.flag} ${c.name[lang] || c.name.en}`,
          callback_data: `addrec_country:${c.slug}`,
        }))
      );
    }
    await sendTelegramMessage(chatId, '🌍 Шаг 2/6: Выберите кухню мира:', { inlineKeyboard: cuisineRows });
    return;
  }

  if (session.step === 4) {
    const mins = Math.max(5, Math.min(360, parseInt(text.replace(/[^\d]/g, ''), 10) || 25));
    session.draft = { ...(session.draft || {}), totalTimeMinutes: mins, servings: 4 };
    session.step = 5;
    stateStore.setSession(session);
    await sendTelegramMessage(
      chatId,
      '🥕 Шаг 5/6: Отправьте ингредиенты (каждый с новой строки, например:\n<code>300 г Рис</code>\n<code>2 шт Томаты</code>)'
    );
    return;
  }

  if (session.step === 5) {
    session.draft = { ...(session.draft || {}), ingredientsRaw: text.trim() };
    session.step = 6;
    stateStore.setSession(session);
    await sendTelegramMessage(
      chatId,
      '👨‍🍳 Шаг 6/6: Отправьте шаги приготовления (каждый шаг с новой строки):'
    );
    return;
  }

  if (session.step === 6) {
    const draft = session.draft || {};
    const title = draft.title || 'Домашний рецепт';
    const totalTime = draft.totalTimeMinutes || 30;
    const ingLines = (draft.ingredientsRaw || '200 г Основные продукты')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const stepLines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const link = stateStore.getLinkByChatId(chatId);
    const authorId = link?.uid || `tg-${chatId}`;
    const authorName =
      link?.fullName ||
      [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
      user?.username ||
      'Telegram Chef';

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/(^-|-$)/g, '') || 'telegram-dish';

    const newRecipe: Recipe = {
      id: `tg-rec-${Date.now()}`,
      slug: `tg-${slugBase.slice(0, 40)}-${Date.now().toString().slice(-4)}`,
      title: { en: title, ru: title, uz: title },
      description: {
        en: `Added via Telegram by ${authorName}`,
        ru: `Добавлено через Telegram-бота автором ${authorName}`,
        uz: `Telegram bot orqali ${authorName} qo‘shgan retsept`,
      },
      country: (draft.country || 'uzbek') as CountrySlug,
      category: draft.category || 'main-courses',
      isVegan: false,
      isVegetarian: false,
      prepTimeMinutes: Math.max(5, Math.round(totalTime * 0.3)),
      cookTimeMinutes: Math.max(5, Math.round(totalTime * 0.7)),
      totalTimeMinutes: totalTime,
      difficulty: 'easy',
      servings: draft.servings || 4,
      image: '/images/hero-table.jpg',
      galleryImages: ['/images/hero-table.jpg'],
      ingredients: ingLines.map((line, idx) => {
        const match = line.match(/^([\d.,]+)\s*([^\s]+)\s+(.+)$/);
        const qty = match ? Number(match[1].replace(',', '.')) || 1 : 1;
        const unit = match ? match[2] : 'шт';
        const name = match ? match[3] : line;
        return {
          id: `tg-ing-${Date.now()}-${idx}`,
          name: { en: name, ru: name, uz: name },
          quantity: qty,
          unit: { en: unit, ru: unit, uz: unit },
          aisle: 'pantry',
        };
      }),
      steps: stepLines.map((line, idx) => ({
        stepNumber: idx + 1,
        title: { en: `Step ${idx + 1}`, ru: `Шаг ${idx + 1}`, uz: `${idx + 1}-bosqich` },
        instruction: { en: line, ru: line, uz: line },
      })),
      nutrition: { calories: 360, protein: 14, fat: 12, carbs: 46 },
      rating: 5.0,
      reviewCount: 1,
      tags: ['community', 'telegram', draft.country || 'uzbek'],
      authorId,
      authorName,
      createdAt: new Date().toISOString(),
    };

    stateStore.addCommunityRecipe(newRecipe);
    if (link) {
      stateStore.queueBotDelta({
        uid: link.uid,
        type: 'add_community_recipe',
        recipe: newRecipe,
      });
    }
    stateStore.clearSession(chatId);

    await sendRecipeCard(
      chatId,
      newRecipe,
      lang,
      '🎉 <b>Рецепт сохранён и опубликован в Little_Chef!</b>'
    );
  }
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  try {
    if (update.inline_query) {
      const iq = update.inline_query;
      const q = iq.query.trim();
      const lang = resolveLang(iq.from.id, iq.from);
      const matches = q
        ? filterAndSortRecipes(getAllRecipes(), {
            ...DEFAULT_FILTERS,
            query: q,
          }).slice(0, 12)
        : getAllRecipes().filter((r) => r.isPopular).slice(0, 10);

      const appUrl = getPublicAppUrl();
      const results = matches.map((r) => {
        const title = r.title[lang] || r.title.en;
        const desc = r.description[lang] || r.description.en;
        const linkLine = appUrl ? `\n\n🔗 ${appUrl}/recipe/${r.slug}` : '';
        return {
          type: 'article',
          id: r.id,
          title,
          description: `${r.totalTimeMinutes} min · ⭐ ${r.rating.toFixed(1)} — ${desc.slice(0, 80)}`,
          input_message_content: {
            message_text: `🍽 <b>${escapeHtml(title)}</b>\n⏱ ${r.totalTimeMinutes} мин · ⭐ ${r.rating.toFixed(1)}\n\n${escapeHtml(desc)}${linkLine}`,
            parse_mode: 'HTML',
          },
        };
      });
      await callTelegramApi('answerInlineQuery', {
        inline_query_id: iq.id,
        results,
        cache_time: 10,
      });
      return;
    }

    if (update.callback_query) {
      const cb = update.callback_query;
      const chatId = cb.message?.chat.id ?? cb.from.id;
      const msgId = cb.message?.message_id;
      const lang = resolveLang(chatId, cb.from);
      const data = cb.data || '';
      await callTelegramApi('answerCallbackQuery', { callback_query_id: cb.id });

      if (data === 'menu:fridge') {
        stateStore.setSession({ chatId, mode: 'fridge', step: 1, updatedAtMs: Date.now() });
        await sendTelegramMessage(
          chatId,
          '🧊 Напишите через запятую, какие продукты есть у вас дома (например: <i>томаты, нут, чеснок, лимон</i>):'
        );
        return;
      }

      if (data === 'menu:cuisines') {
        const rows: InlineButton[][] = [];
        for (let i = 0; i < CUISINES.length; i += 2) {
          rows.push(
            CUISINES.slice(i, i + 2).map((c) => ({
              text: `${c.flag} ${c.name[lang] || c.name.en}`,
              callback_data: `cuisine:${c.slug}`,
            }))
          );
        }
        await sendTelegramMessage(chatId, '🌍 Выберите кухню мира:', { inlineKeyboard: rows });
        return;
      }

      if (data.startsWith('cuisine:')) {
        const slug = data.split(':')[1] as CountrySlug;
        const list = getAllRecipes().filter((r) => r.country === slug).slice(0, 5);
        for (const r of list.slice(0, 3)) {
          await sendRecipeCard(chatId, r, lang);
        }
        return;
      }

      if (data === 'menu:shopping') {
        await sendShoppingList(chatId, lang);
        return;
      }

      if (data === 'menu:plan') {
        await sendMealPlan(chatId, lang);
        return;
      }

      if (data === 'menu:timers') {
        await sendTimersMenu(chatId, lang);
        return;
      }

      if (data === 'menu:random') {
        const all = getAllRecipes();
        const picked = all[Math.floor(Math.random() * all.length)];
        await sendRecipeCard(chatId, picked, lang, '🎲 <b>Случайный выбор шефа:</b>');
        return;
      }

      if (data === 'menu:addrecipe') {
        stateStore.setSession({ chatId, mode: 'add_recipe', step: 1, draft: {}, updatedAtMs: Date.now() });
        await sendTelegramMessage(
          chatId,
          '➕ <b>Новый рецепт на сайт Little_Chef</b>\n\nШаг 1/6: Напишите название блюда (или /cancel для отмены):'
        );
        return;
      }

      if (data.startsWith('addrec_country:')) {
        const country = data.split(':')[1] as CountrySlug;
        const session = stateStore.getSession(chatId);
        session.draft = { ...(session.draft || {}), country };
        session.step = 3;
        stateStore.setSession(session);
        const catRows: InlineButton[][] = CATEGORIES.filter((c) => c.slug !== 'vegan' && c.slug !== 'vegetarian').map((c) => [
          { text: c.name[lang] || c.name.en, callback_data: `addrec_cat:${c.slug}` },
        ]);
        await sendTelegramMessage(chatId, '📂 Шаг 3/6: Выберите категорию блюда:', { inlineKeyboard: catRows });
        return;
      }

      if (data.startsWith('addrec_cat:')) {
        const category = data.split(':')[1] as Recipe['category'];
        const session = stateStore.getSession(chatId);
        session.draft = { ...(session.draft || {}), category };
        session.step = 4;
        stateStore.setSession(session);
        await sendTelegramMessage(chatId, '⏱ Шаг 4/6: Сколько минут занимает приготовление? (например: <code>35</code>)');
        return;
      }

      if (data.startsWith('cook:')) {
        const [, recipeId, stepStr] = data.split(':');
        await sendCookingStep(chatId, recipeId, Number(stepStr) || 0, lang, msgId);
        return;
      }

      if (data.startsWith('step_timer:') || data.startsWith('quick_timer:')) {
        const parts = data.split(':');
        const link = stateStore.getLinkByChatId(chatId);
        if (parts[0] === 'quick_timer') {
          const mins = Number(parts[1]) || 10;
          stateStore.addTimer({
            id: `tg-timer-${Date.now()}`,
            uid: link?.uid,
            telegramChatId: chatId,
            recipeSlug: 'quick-timer',
            recipeTitle: lang === 'en' ? 'Kitchen Timer' : 'Кухонный таймер',
            stepNumber: 1,
            durationSeconds: mins * 60,
            endsAtMs: Date.now() + mins * 60 * 1000,
            status: 'running',
            notified: false,
            language: lang,
          });
          await sendTelegramMessage(chatId, `⏱ Таймер на <b>${mins} мин</b> запущен! Я пришлю уведомление, когда время выйдет.`);
        } else {
          const recipe = getAllRecipes().find((r) => r.id === parts[1]);
          const stepNum = Number(parts[2]) || 1;
          const mins = Number(parts[3]) || 10;
          stateStore.addTimer({
            id: `tg-timer-${Date.now()}`,
            uid: link?.uid,
            telegramChatId: chatId,
            recipeSlug: recipe?.slug || 'recipe',
            recipeTitle: recipe ? recipe.title[lang] || recipe.title.en : 'Блюдо',
            stepNumber: stepNum,
            durationSeconds: mins * 60,
            endsAtMs: Date.now() + mins * 60 * 1000,
            status: 'running',
            notified: false,
            language: lang,
          });
          await sendTelegramMessage(
            chatId,
            `⏱ Таймер для шага ${stepNum} («${escapeHtml(recipe?.title[lang] || 'Рецепт')}») на <b>${mins} мин</b> запущен!`
          );
        }
        return;
      }

      if (data.startsWith('timer_cancel:')) {
        const id = data.slice('timer_cancel:'.length);
        stateStore.cancelTimer(id);
        await sendTimersMenu(chatId, lang);
        return;
      }

      if (data.startsWith('shop_toggle:')) {
        const itemId = data.slice('shop_toggle:'.length);
        const link = stateStore.getLinkByChatId(chatId);
        const snap = link ? stateStore.getSnapshotByUid(link.uid) : null;
        if (link && snap) {
          const target = snap.shoppingList.find((i) => i.id === itemId);
          if (target) {
            target.checked = !target.checked;
            stateStore.upsertSnapshot(snap);
            stateStore.queueBotDelta({
              uid: link.uid,
              type: 'toggle_shopping',
              itemId: target.id,
              checked: target.checked,
            });
          }
          await sendShoppingList(chatId, lang, msgId);
        }
        return;
      }

      if (data === 'shop_clear_checked') {
        const link = stateStore.getLinkByChatId(chatId);
        const snap = link ? stateStore.getSnapshotByUid(link.uid) : null;
        if (link && snap) {
          snap.shoppingList = snap.shoppingList.filter((i) => !i.checked);
          stateStore.upsertSnapshot(snap);
          stateStore.queueBotDelta({ uid: link.uid, type: 'clear_checked_shopping' });
          await sendShoppingList(chatId, lang, msgId);
        }
        return;
      }

      if (data.startsWith('shop_add:') || data.startsWith('missing:')) {
        const recipeId = data.split(':')[1];
        const recipe = getAllRecipes().find((r) => r.id === recipeId);
        const link = stateStore.getLinkByChatId(chatId);
        if (!recipe) return;
        if (!link) {
          await sendTelegramMessage(chatId, '🔗 Сначала привяжите аккаунт сайта в разделе Профиль → Telegram-бот.');
          return;
        }
        const items: ShoppingListItem[] = recipe.ingredients.map((ing) => ({
          id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: ing.name[lang] || ing.name.en,
          quantity: ing.quantity,
          unit: ing.unit[lang] || ing.unit.en,
          aisle: ing.aisle,
          checked: false,
          recipeTitle: recipe.title[lang] || recipe.title.en,
        }));
        const snap = stateStore.getSnapshotByUid(link.uid) || {
          uid: link.uid,
          language: lang,
          shoppingList: [],
          mealPlan: [],
          favorites: [],
          updatedAtMs: Date.now(),
        };
        snap.shoppingList = [...snap.shoppingList, ...items];
        stateStore.upsertSnapshot(snap);
        stateStore.queueBotDelta({ uid: link.uid, type: 'add_shopping_items', items });
        await sendTelegramMessage(
          chatId,
          `✅ Ингредиенты блюда «<b>${escapeHtml(recipe.title[lang] || recipe.title.en)}</b>» добавлены в ваш синхронизированный список покупок!`
        );
        return;
      }
      return;
    }

    const msg = update.message;
    if (!msg || !msg.text) return;

    const chatId = msg.chat.id;
    const text = msg.text.trim();
    const lang = resolveLang(chatId, msg.from);

    // /start [pairingCode]
    if (text.startsWith('/start')) {
      stateStore.clearSession(chatId);
      const code = text.split(/\s+/)[1];
      if (code) {
        const linked = stateStore.consumePairingCode(code, chatId, msg.from?.username);
        if (linked) {
          await sendWelcome(chatId, linked.language, linked.fullName || linked.email);
          return;
        }
        await sendTelegramMessage(
          chatId,
          '⚠️ Код привязки не найден или истёк. Сгенерируйте новый код в разделе Профиль → Telegram-бот на сайте.'
        );
      }
      await sendWelcome(chatId, lang);
      return;
    }

    // Active wizard session
    const session = stateStore.getSession(chatId);
    if (session.mode === 'add_recipe' && !text.startsWith('/')) {
      await handleAddRecipeWizardStep(chatId, text, msg.from);
      return;
    }

    // Command or menu button shortcuts
    if (text === '/fridge' || text.includes('Из продуктов') || text.includes('From Fridge') || text.includes('Mahsulotdan')) {
      stateStore.setSession({ chatId, mode: 'fridge', step: 1, updatedAtMs: Date.now() });
      await sendTelegramMessage(
        chatId,
        '🧊 Напишите список продуктов, которые есть под рукой (например: <i>рис, морковь, говядина</i>):'
      );
      return;
    }

    if (text === '/shopping' || text.includes('Список покупок') || text.includes('Shopping List') || text.includes('Xarid')) {
      await sendShoppingList(chatId, lang);
      return;
    }

    if (text === '/plan' || text.includes('План меню') || text.includes('Meal Plan') || text.includes('Ovqat rejasi')) {
      await sendMealPlan(chatId, lang);
      return;
    }

    if (text === '/timers' || text.includes('Таймеры') || text.includes('Timers') || text.includes('Taymerlar')) {
      await sendTimersMenu(chatId, lang);
      return;
    }

    if (text === '/addrecipe' || text.includes('Добавить рецепт') || text.includes('Add Recipe') || text.includes('Retsept qo‘shish')) {
      stateStore.setSession({ chatId, mode: 'add_recipe', step: 1, draft: {}, updatedAtMs: Date.now() });
      await sendTelegramMessage(
        chatId,
        '➕ <b>Публикация рецепта на Little_Chef</b>\n\nШаг 1/6: Введите название блюда:'
      );
      return;
    }

    if (text === '/random' || text.includes('Случайный') || text.includes('Random') || text.includes('Tasodifiy')) {
      const all = getAllRecipes();
      const picked = all[Math.floor(Math.random() * all.length)];
      await sendRecipeCard(chatId, picked, lang, '🎲 <b>Случайный рецепт для вас:</b>');
      return;
    }

    if (text === '/daily' || text.includes('Рецепт дня') || text.includes('Daily Pick') || text.includes('Kun retsepti')) {
      const all = getAllRecipes();
      const today = new Date();
      const seed = today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate();
      const daily = all[seed % all.length];
      await sendRecipeCard(chatId, daily, lang, '🌟 <b>Рецепт дня на Little_Chef:</b>');
      return;
    }

    if (text === '/search' || text.includes('Поиск') || text.includes('Search') || text.includes('qidirish')) {
      const rows: InlineButton[][] = [];
      for (let i = 0; i < CUISINES.length; i += 2) {
        rows.push(
          CUISINES.slice(i, i + 2).map((c) => ({
            text: `${c.flag} ${c.name[lang] || c.name.en}`,
            callback_data: `cuisine:${c.slug}`,
          }))
        );
      }
      await sendTelegramMessage(
        chatId,
        '🔍 Напишите название блюда или ингредиент (либо выберите кухню мира ниже):',
        { inlineKeyboard: rows }
      );
      return;
    }

    // Check if user directly pasted a 6-char pairing code
    if (/^[A-Z0-9]{6}$/i.test(text)) {
      const linked = stateStore.consumePairingCode(text, chatId, msg.from?.username);
      if (linked) {
        await sendWelcome(chatId, linked.language, linked.fullName || linked.email);
        return;
      }
    }

    // Default: smart fridge & catalog match on free text!
    stateStore.clearSession(chatId);
    await handleFridgeSearch(chatId, text, lang);
  } catch (err) {
    console.error('[Telegram Bot] Update error:', err);
  }
}

let loopStarted = false;
export function startTelegramBotLoop() {
  if (loopStarted) return;
  loopStarted = true;

  // 1-second server countdown watcher for cooking timers
  setInterval(async () => {
    const expired = stateStore.getExpiredPendingTimers(Date.now());
    for (const timer of expired) {
      stateStore.markTimerNotified(timer.id);
      const targetChatId =
        timer.telegramChatId ||
        (timer.uid ? stateStore.getLinkByUid(timer.uid)?.telegramChatId : undefined);
      if (targetChatId && getBotToken()) {
        const text =
          timer.language === 'en'
            ? `⏰ <b>Timer finished!</b>\nCheck <b>${escapeHtml(timer.recipeTitle)}</b> (step ${timer.stepNumber}).`
            : timer.language === 'uz'
              ? `⏰ <b>Taymer tugadi!</b>\n<b>${escapeHtml(timer.recipeTitle)}</b> (${timer.stepNumber}-bosqich) ni tekshiring.`
              : `⏰ <b>Таймер завершён!</b>\nПроверьте блюдо <b>${escapeHtml(timer.recipeTitle)}</b> (шаг ${timer.stepNumber}).`;
        const openBtn =
          timer.recipeSlug !== 'quick-timer'
            ? buildRecipeLinkButton(timer.recipeSlug, '📖 Открыть рецепт')
            : null;
        await sendTelegramMessage(
          targetChatId,
          text,
          openBtn ? { inlineKeyboard: [[openBtn]] } : undefined
        );
      }
    }
  }, 1000);

  const token = getBotToken();
  if (!token) return;

  // Fetch bot username automatically via Telegram getMe
  void ensureBotUsernameLoaded();

  const appUrl = getPublicAppUrl();
  const isPublicApp = appUrl.startsWith('https://') && !isPrivatePreviewUrl(appUrl);

  const registerCommandsAndMenu = () => {
    void callTelegramApi('setMyCommands', {
      commands: [
        { command: 'start', description: 'Запуск и меню Little_Chef' },
        { command: 'fridge', description: 'Подобрать рецепты по продуктам' },
        { command: 'search', description: 'Поиск по кухням и категориям' },
        { command: 'shopping', description: 'Список покупок с сайта' },
        { command: 'plan', description: 'Меню на неделю' },
        { command: 'timers', description: 'Активные таймеры готовки' },
        { command: 'addrecipe', description: 'Добавить свой рецепт на сайт' },
        { command: 'random', description: 'Случайный рецепт' },
        { command: 'daily', description: 'Рецепт дня' },
      ],
    });

    if (isPublicApp) {
      void callTelegramApi('setChatMenuButton', {
        menu_button: {
          type: 'web_app',
          text: 'Little_Chef',
          web_app: { url: `${appUrl}/miniapp` },
        },
      });
    }
  };

  const startPolling = () => {
    const poll = async () => {
      try {
        const offset = stateStore.getUpdateOffset();
        const res = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`
        );
        const json = (await res.json()) as { ok?: boolean; result?: TelegramUpdate[] };
        if (json.ok && Array.isArray(json.result)) {
          for (const upd of json.result) {
            stateStore.setUpdateOffset(upd.update_id + 1);
            await handleTelegramUpdate(upd);
          }
        }
      } catch {
        // Retry cleanly on transient network failures
      } finally {
        setTimeout(poll, 800);
      }
    };
    void poll();
  };

  if (isWebhookModeEnabled() && isPublicApp) {
    registerCommandsAndMenu();
    void (async () => {
      const reg = await registerTelegramWebhook();
      if (reg.ok) {
        console.log(`[Telegram Bot] Webhook registered cleanly at ${reg.webhookUrl}`);
      } else {
        console.warn(`[Telegram Bot] Webhook setup skipped (${reg.error}); using long polling.`);
        await callTelegramApi('deleteWebhook', { drop_pending_updates: false });
        startPolling();
      }
    })();
  } else {
    void (async () => {
      // Never hijack an active public production webhook (e.g. Railway) from a local/preview server
      const forcePolling = process.env.TELEGRAM_FORCE_POLLING?.trim().toLowerCase() === 'true';
      if (!forcePolling) {
        try {
          const infoRes = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
          const infoJson = (await infoRes.json()) as {
            ok?: boolean;
            result?: { url?: string };
          };
          const liveWebhookUrl = infoJson.result?.url?.trim() || '';
          if (liveWebhookUrl && !isPrivatePreviewUrl(liveWebhookUrl)) {
            console.log(
              `[Telegram Bot] Production webhook active (${liveWebhookUrl}); skipping preview polling & menu override.`
            );
            return;
          }
        } catch {
          // Proceed safely if webhook status check cannot reach Telegram
        }
      }

      if (isPrivatePreviewUrl(appUrl) && !forcePolling) {
        console.log(
          '[Telegram Bot] Running inside private preview URL; skipping deleteWebhook/menu override to protect Mini App auth.'
        );
        return;
      }

      registerCommandsAndMenu();
      await callTelegramApi('deleteWebhook', { drop_pending_updates: false });
      startPolling();
    })();
  }
}
