import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Language, MealPlanEntry, Recipe, ShoppingListItem } from '../src/types/index.ts';

export interface BotUserLink {
  uid: string;
  email?: string;
  fullName?: string;
  telegramChatId: number;
  telegramUsername?: string;
  language: Language;
  linkedAt: string;
}

export interface PairingCodeRecord {
  code: string;
  uid: string;
  email?: string;
  fullName?: string;
  language: Language;
  createdAtMs: number;
}

export interface SyncedKitchenSnapshot {
  uid: string;
  language: Language;
  shoppingList: ShoppingListItem[];
  mealPlan: MealPlanEntry[];
  favorites: string[];
  updatedAtMs: number;
}

export interface ActiveServerTimer {
  id: string;
  uid?: string;
  telegramChatId?: number;
  recipeSlug: string;
  recipeTitle: string;
  stepNumber: number;
  durationSeconds: number;
  endsAtMs: number;
  status: 'running' | 'paused' | 'completed';
  notified: boolean;
  language: Language;
}

export interface BotActionDelta {
  id: string;
  uid: string;
  type: 'toggle_shopping' | 'clear_checked_shopping' | 'add_shopping_items' | 'add_community_recipe';
  itemId?: string;
  checked?: boolean;
  items?: ShoppingListItem[];
  recipe?: Recipe;
  createdAtMs: number;
}

export interface BotWizardSession {
  chatId: number;
  mode: 'idle' | 'fridge' | 'search' | 'add_recipe';
  step: number;
  draft?: {
    title?: string;
    country?: Recipe['country'];
    category?: Recipe['category'];
    totalTimeMinutes?: number;
    servings?: number;
    ingredientsRaw?: string;
    stepsRaw?: string;
    image?: string;
  };
  updatedAtMs: number;
}

interface PersistedState {
  linksByUid: Record<string, BotUserLink>;
  uidByChatId: Record<string, string>;
  pairingCodes: Record<string, PairingCodeRecord>;
  snapshotsByUid: Record<string, SyncedKitchenSnapshot>;
  timers: ActiveServerTimer[];
  pendingDeltasByUid: Record<string, BotActionDelta[]>;
  communityRecipes: Recipe[];
  sessionsByChatId: Record<string, BotWizardSession>;
  telegramUpdateOffset: number;
  webhookSecret?: string;
}

const STATE_FILE = path.resolve(process.cwd(), '.littlechef-bot-state.json');

const EMPTY_STATE: PersistedState = {
  linksByUid: {},
  uidByChatId: {},
  pairingCodes: {},
  snapshotsByUid: {},
  timers: [],
  pendingDeltasByUid: {},
  communityRecipes: [],
  sessionsByChatId: {},
  telegramUpdateOffset: 0,
  webhookSecret: '',
};

function loadState(): PersistedState {
  try {
    if (!fs.existsSync(STATE_FILE)) return structuredClone(EMPTY_STATE);
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      linksByUid: parsed.linksByUid ?? {},
      uidByChatId: parsed.uidByChatId ?? {},
      pairingCodes: parsed.pairingCodes ?? {},
      snapshotsByUid: parsed.snapshotsByUid ?? {},
      timers: Array.isArray(parsed.timers) ? parsed.timers : [],
      pendingDeltasByUid: parsed.pendingDeltasByUid ?? {},
      communityRecipes: Array.isArray(parsed.communityRecipes) ? parsed.communityRecipes : [],
      sessionsByChatId: parsed.sessionsByChatId ?? {},
      telegramUpdateOffset: typeof parsed.telegramUpdateOffset === 'number' ? parsed.telegramUpdateOffset : 0,
      webhookSecret: typeof parsed.webhookSecret === 'string' ? parsed.webhookSecret : '',
    };
  } catch {
    return structuredClone(EMPTY_STATE);
  }
}

const state: PersistedState = loadState();

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // Ignore transient disk write errors
    }
  }, 250);
}

export const stateStore = {
  createPairingCode(uid: string, language: Language, email?: string, fullName?: string): PairingCodeRecord {
    // Purge expired codes (> 30 min)
    const now = Date.now();
    for (const [k, rec] of Object.entries(state.pairingCodes)) {
      if (now - rec.createdAtMs > 30 * 60 * 1000) {
        delete state.pairingCodes[k];
      }
    }
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    const record: PairingCodeRecord = { code, uid, email, fullName, language, createdAtMs: now };
    state.pairingCodes[code] = record;
    scheduleSave();
    return record;
  },

  consumePairingCode(
    code: string,
    telegramChatId: number,
    telegramUsername?: string
  ): BotUserLink | null {
    const clean = code.trim().toUpperCase();
    const record = state.pairingCodes[clean];
    if (!record) return null;
    if (Date.now() - record.createdAtMs > 30 * 60 * 1000) {
      delete state.pairingCodes[clean];
      scheduleSave();
      return null;
    }

    const link: BotUserLink = {
      uid: record.uid,
      email: record.email,
      fullName: record.fullName,
      telegramChatId,
      telegramUsername,
      language: record.language,
      linkedAt: new Date().toISOString(),
    };
    state.linksByUid[record.uid] = link;
    state.uidByChatId[String(telegramChatId)] = record.uid;
    delete state.pairingCodes[clean];
    scheduleSave();
    return link;
  },

  linkDirectTelegramUser(
    uid: string,
    telegramChatId: number,
    telegramUsername: string | undefined,
    language: Language,
    email?: string,
    fullName?: string
  ): BotUserLink {
    const link: BotUserLink = {
      uid,
      email,
      fullName,
      telegramChatId,
      telegramUsername,
      language,
      linkedAt: new Date().toISOString(),
    };
    state.linksByUid[uid] = link;
    state.uidByChatId[String(telegramChatId)] = uid;
    scheduleSave();
    return link;
  },

  unlinkTelegramUser(uid: string): void {
    const existing = state.linksByUid[uid];
    if (existing) {
      delete state.uidByChatId[String(existing.telegramChatId)];
      delete state.linksByUid[uid];
      scheduleSave();
    }
  },

  getLinkByUid(uid: string): BotUserLink | null {
    return state.linksByUid[uid] ?? null;
  },

  getLinkByChatId(chatId: number): BotUserLink | null {
    const uid = state.uidByChatId[String(chatId)];
    if (!uid) return null;
    return state.linksByUid[uid] ?? null;
  },

  upsertSnapshot(snapshot: SyncedKitchenSnapshot): void {
    state.snapshotsByUid[snapshot.uid] = snapshot;
    const existingLink = state.linksByUid[snapshot.uid];
    if (existingLink && existingLink.language !== snapshot.language) {
      existingLink.language = snapshot.language;
    }
    scheduleSave();
  },

  getSnapshotByUid(uid: string): SyncedKitchenSnapshot | null {
    return state.snapshotsByUid[uid] ?? null;
  },

  getSnapshotByChatId(chatId: number): SyncedKitchenSnapshot | null {
    const uid = state.uidByChatId[String(chatId)];
    if (!uid) return null;
    return state.snapshotsByUid[uid] ?? null;
  },

  queueBotDelta(delta: Omit<BotActionDelta, 'id' | 'createdAtMs'>): BotActionDelta {
    const full: BotActionDelta = {
      ...delta,
      id: `delta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtMs: Date.now(),
    };
    if (!state.pendingDeltasByUid[delta.uid]) {
      state.pendingDeltasByUid[delta.uid] = [];
    }
    state.pendingDeltasByUid[delta.uid].push(full);
    scheduleSave();
    return full;
  },

  drainBotDeltas(uid: string): BotActionDelta[] {
    const list = state.pendingDeltasByUid[uid] ?? [];
    if (list.length > 0) {
      state.pendingDeltasByUid[uid] = [];
      scheduleSave();
    }
    return list;
  },

  addTimer(timer: ActiveServerTimer): ActiveServerTimer {
    state.timers = state.timers.filter((t) => t.id !== timer.id);
    state.timers.push(timer);
    scheduleSave();
    return timer;
  },

  getTimersForUid(uid: string): ActiveServerTimer[] {
    return state.timers.filter((t) => t.uid === uid && t.status !== 'completed');
  },

  getTimersForChatId(chatId: number): ActiveServerTimer[] {
    return state.timers.filter((t) => t.telegramChatId === chatId && t.status !== 'completed');
  },

  cancelTimer(id: string): boolean {
    const before = state.timers.length;
    state.timers = state.timers.filter((t) => t.id !== id);
    if (state.timers.length !== before) {
      scheduleSave();
      return true;
    }
    return false;
  },

  getExpiredPendingTimers(nowMs: number): ActiveServerTimer[] {
    return state.timers.filter(
      (t) => t.status === 'running' && !t.notified && t.endsAtMs <= nowMs
    );
  },

  markTimerNotified(id: string): void {
    const target = state.timers.find((t) => t.id === id);
    if (target) {
      target.notified = true;
      target.status = 'completed';
      scheduleSave();
    }
  },

  getActiveTimersCount(): number {
    return state.timers.filter((t) => t.status === 'running').length;
  },

  addCommunityRecipe(recipe: Recipe): void {
    if (!state.communityRecipes.some((r) => r.id === recipe.id)) {
      state.communityRecipes.unshift(recipe);
      scheduleSave();
    }
  },

  getCommunityRecipes(): Recipe[] {
    return state.communityRecipes;
  },

  getSession(chatId: number): BotWizardSession {
    const key = String(chatId);
    if (!state.sessionsByChatId[key]) {
      state.sessionsByChatId[key] = {
        chatId,
        mode: 'idle',
        step: 0,
        updatedAtMs: Date.now(),
      };
    }
    return state.sessionsByChatId[key];
  },

  setSession(session: BotWizardSession): void {
    state.sessionsByChatId[String(session.chatId)] = {
      ...session,
      updatedAtMs: Date.now(),
    };
    scheduleSave();
  },

  clearSession(chatId: number): void {
    state.sessionsByChatId[String(chatId)] = {
      chatId,
      mode: 'idle',
      step: 0,
      updatedAtMs: Date.now(),
    };
    scheduleSave();
  },

  getUpdateOffset(): number {
    return state.telegramUpdateOffset;
  },

  setUpdateOffset(offset: number): void {
    state.telegramUpdateOffset = offset;
    scheduleSave();
  },

  getOrCreateFallbackWebhookSecret(): string {
    if (state.webhookSecret && /^[A-Za-z0-9_-]{16,256}$/.test(state.webhookSecret)) {
      return state.webhookSecret;
    }
    const diskState = loadState();
    if (diskState.webhookSecret && /^[A-Za-z0-9_-]{16,256}$/.test(diskState.webhookSecret)) {
      state.webhookSecret = diskState.webhookSecret;
      return state.webhookSecret;
    }
    state.webhookSecret = crypto.randomBytes(32).toString('base64url');
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      scheduleSave();
    }
    return state.webhookSecret;
  },
};
