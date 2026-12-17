import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { matchFridgeRecipes } from './server/fridgeMatcher.ts';
import { stateStore } from './server/stateStore.ts';
import {
  createTelegramMiniAppToken,
  ensureBotUsernameLoaded,
  getBotToken,
  getBotUsername,
  getPublicAppUrl,
  getWebhookSecret,
  handleTelegramUpdate,
  isWebhookModeEnabled,
  registerTelegramWebhook,
  sendTelegramMessage,
  startTelegramBotLoop,
  verifyTelegramMiniAppToken,
  verifyTelegramWebAppInitData,
  verifyWebhookSecretHeader,
  type TelegramUpdate,
} from './server/telegramBot.ts';
import type { Language, MealPlanEntry, Recipe, ShoppingListItem } from './src/types/index.ts';

// Initialize firebase-admin ONLY for verifyIdToken (needs no IAM per Firebase integration guidelines)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

async function verifyBearerUser(req: express.Request): Promise<{ uid: string; email?: string } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  if (token.startsWith('tg.')) {
    const tgPayload = verifyTelegramMiniAppToken(token);
    if (!tgPayload) return null;
    return {
      uid: tgPayload.uid,
      email: tgPayload.username ? `${tgPayload.username}@telegram.littlechef` : `${tgPayload.chatId}@telegram.littlechef`,
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'little-chef' });
  });

  app.get('/api/telegram/status', async (_req, res) => {
    const botUsername = (await ensureBotUsernameLoaded()) || getBotUsername();
    res.json({
      botConfigured: Boolean(getBotToken()),
      botUsername,
      appUrl: getPublicAppUrl(),
      webhookSecretConfigured: Boolean(getWebhookSecret()),
      deliveryMode: isWebhookModeEnabled() ? 'webhook' : 'polling',
      activeTimersCount: stateStore.getActiveTimersCount(),
      communityRecipesCount: stateStore.getCommunityRecipes().length,
    });
  });

  app.post('/api/telegram/verify-webapp', async (req, res) => {
    const { initData } = (req.body || {}) as { initData?: string };
    const verified = verifyTelegramWebAppInitData(initData || '');
    if (!verified.valid || !verified.user) {
      res.status(401).json({ valid: false, error: 'Invalid Telegram WebApp signature' });
      return;
    }

    const authUser = await verifyBearerUser(req);
    const existingLink = stateStore.getLinkByChatId(verified.user.id);
    const lang: Language = verified.user.language_code?.startsWith('uz')
      ? 'uz'
      : verified.user.language_code?.startsWith('en')
        ? 'en'
        : 'ru';
    const fullName =
      [verified.user.first_name, verified.user.last_name].filter(Boolean).join(' ') ||
      verified.user.username ||
      'Telegram Chef';
    const targetUid = authUser?.uid || existingLink?.uid || `tg-${verified.user.id}`;
    const targetEmail =
      authUser?.email ||
      existingLink?.email ||
      (verified.user.username
        ? `${verified.user.username}@telegram.littlechef`
        : `${verified.user.id}@telegram.littlechef`);

    stateStore.linkDirectTelegramUser(
      targetUid,
      verified.user.id,
      verified.user.username,
      lang,
      targetEmail,
      fullName
    );

    const sessionToken = createTelegramMiniAppToken({
      uid: targetUid,
      chatId: verified.user.id,
      username: verified.user.username,
      fullName,
      language: lang,
    });

    res.json({
      ...verified,
      uid: targetUid,
      sessionToken,
      linkedProfile: {
        id: targetUid,
        email: targetEmail,
        fullName,
        telegramChatId: String(verified.user.id),
        telegramUsername: verified.user.username || '',
        telegramLinked: true,
      },
    });
  });

  app.post('/api/telegram/community-recipe', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const body = (req.body || {}) as { recipe?: Recipe };
    if (!body.recipe || !body.recipe.id || !body.recipe.title?.en) {
      res.status(400).json({ error: 'Invalid recipe payload' });
      return;
    }
    stateStore.addCommunityRecipe({
      ...body.recipe,
      authorId: authUser.uid,
    });
    res.json({ ok: true });
  });

  app.post('/api/telegram/pairing-code', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { language = 'ru', fullName } = (req.body || {}) as {
      language?: Language;
      fullName?: string;
    };
    const record = stateStore.createPairingCode(authUser.uid, language, authUser.email, fullName);
    const botUsername = (await ensureBotUsernameLoaded()) || getBotUsername();
    res.json({
      code: record.code,
      expiresInMinutes: 30,
      deepLink: botUsername ? `https://t.me/${botUsername}?start=${record.code}` : null,
    });
  });

  app.post('/api/telegram/unlink', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    stateStore.unlinkTelegramUser(authUser.uid);
    res.json({ ok: true });
  });

  app.post('/api/telegram/sync', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const body = (req.body || {}) as {
      language?: Language;
      shoppingList?: ShoppingListItem[];
      mealPlan?: MealPlanEntry[];
      favorites?: string[];
    };

    const lang: Language = body.language || 'ru';
    stateStore.upsertSnapshot({
      uid: authUser.uid,
      language: lang,
      shoppingList: Array.isArray(body.shoppingList) ? body.shoppingList.slice(0, 120) : [],
      mealPlan: Array.isArray(body.mealPlan) ? body.mealPlan.slice(0, 60) : [],
      favorites: Array.isArray(body.favorites) ? body.favorites.slice(0, 100) : [],
      updatedAtMs: Date.now(),
    });

    const link = stateStore.getLinkByUid(authUser.uid);
    const botActions = stateStore.drainBotDeltas(authUser.uid);
    const activeTimers = stateStore.getTimersForUid(authUser.uid);

    res.json({
      linked: Boolean(link),
      telegramUsername: link?.telegramUsername || null,
      telegramChatId: link ? String(link.telegramChatId) : null,
      botActions,
      activeTimers,
      communityRecipes: stateStore.getCommunityRecipes(),
    });
  });

  app.post('/api/telegram/timer', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const body = (req.body || {}) as {
      id?: string;
      recipeSlug?: string;
      recipeTitle?: string;
      stepNumber?: number;
      minutes?: number;
      language?: Language;
      action?: 'start' | 'cancel';
    };

    if (body.action === 'cancel' && body.id) {
      stateStore.cancelTimer(body.id);
      res.json({ ok: true, cancelled: true });
      return;
    }

    const minutes = Math.max(1, Math.min(240, Number(body.minutes) || 10));
    const link = stateStore.getLinkByUid(authUser.uid);
    const timer = stateStore.addTimer({
      id: body.id || `web-timer-${Date.now()}`,
      uid: authUser.uid,
      telegramChatId: link?.telegramChatId,
      recipeSlug: body.recipeSlug || 'recipe',
      recipeTitle: body.recipeTitle || 'Little_Chef Dish',
      stepNumber: Number(body.stepNumber) || 1,
      durationSeconds: minutes * 60,
      endsAtMs: Date.now() + minutes * 60 * 1000,
      status: 'running',
      notified: false,
      language: body.language || link?.language || 'ru',
    });

    if (link?.telegramChatId && getBotToken()) {
      void sendTelegramMessage(
        link.telegramChatId,
        `⏱ Таймер с сайта запущен: <b>${timer.recipeTitle}</b> (шаг ${timer.stepNumber}, <b>${minutes} мин</b>). Я напомню сюда по окончании!`
      );
    }

    res.json({ ok: true, timer, telegramNotified: Boolean(link?.telegramChatId && getBotToken()) });
  });

  app.post('/api/ai/fridge-match', async (req, res) => {
    const body = (req.body || {}) as {
      query?: string;
      language?: Language;
      maxMinutes?: number;
      dietary?: 'all' | 'vegan' | 'vegetarian';
      limit?: number;
    };
    const query = String(body.query || '').trim();
    if (!query) {
      res.status(400).json({ error: 'Query is required' });
      return;
    }
    const result = await matchFridgeRecipes({
      query,
      language: body.language || 'ru',
      maxMinutes: body.maxMinutes ? Number(body.maxMinutes) : undefined,
      dietary: body.dietary || 'all',
      limit: body.limit ? Number(body.limit) : 4,
    });
    res.json(result);
  });

  app.post('/api/telegram/webhook/setup', async (req, res) => {
    const authUser = await verifyBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { appUrl } = (req.body || {}) as { appUrl?: string };
    const result = await registerTelegramWebhook(appUrl);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true, webhookUrl: result.webhookUrl, webhookSecretConfigured: true });
  });

  app.post('/api/telegram/webhook', async (req, res) => {
    if (!verifyWebhookSecretHeader(req.headers['x-telegram-bot-api-secret-token'])) {
      res.status(403).json({ ok: false, error: 'Invalid webhook secret token' });
      return;
    }
    const update = req.body as TelegramUpdate;
    await handleTelegramUpdate(update);
    res.json({ ok: true });
  });

  const isRailway = Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID);
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (isRailway && fs.existsSync(path.join(distDir, 'index.html')));
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  startTelegramBotLoop();

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Little_Chef server listening on http://0.0.0.0:${port}`);
  });
}

void createApp();
