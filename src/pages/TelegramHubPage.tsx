import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  Send,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { createPairingCodeDoc, updateUserTelegramLink } from '../lib/firestoreKitchen';
import {
  fetchSmartFridgeMatch,
  requestTelegramPairingCode,
  unlinkTelegramOnServer,
} from '../lib/telegramApi';
import type { FridgeMatchResult } from '../types';

export const TelegramHubPage: React.FC = () => {
  const {
    telegramStatus,
    activeTimers,
    startCookingTimer,
    cancelCookingTimer,
    addMissingIngredientsToShoppingList,
    refreshTelegramSync,
    notify,
  } = useApp();
  const { user, isFirebaseUser, patchLocalUser } = useAuth();
  const { language, localize, t } = useLanguage();

  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [pairingBusy, setPairingBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [fridgeQuery, setFridgeQuery] = useState('');
  const [fridgeDietary, setFridgeDietary] = useState<'all' | 'vegan' | 'vegetarian'>('all');
  const [fridgeLoading, setFridgeLoading] = useState(false);
  const [fridgeResult, setFridgeResult] = useState<FridgeMatchResult | null>(null);

  const [quickDish, setQuickDish] = useState('');
  const [quickMinutes, setQuickMinutes] = useState(10);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (activeTimers.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeTimers.length]);

  const handleGenerateCode = async () => {
    if (!user?.id || !isFirebaseUser) return;
    setPairingBusy(true);
    try {
      const res = await requestTelegramPairingCode(language, user.fullName);
      if (res?.code) {
        setPairingCode(res.code);
        setDeepLink(res.deepLink);
        await createPairingCodeDoc(user.id, res.code, language).catch(() => {});
      }
    } finally {
      setPairingBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!pairingCode) return;
    try {
      await navigator.clipboard.writeText(`/start ${pairingCode}`);
      notify('Copied /start command!', 'success');
    } catch {
      // ignore clipboard permissions
    }
  };

  const handleUnlink = async () => {
    if (!user?.id) return;
    await unlinkTelegramOnServer();
    if (isFirebaseUser) {
      await updateUserTelegramLink(user.id, false, '', '').catch(() => {});
    }
    patchLocalUser({ telegramLinked: false, telegramChatId: '', telegramUsername: '' });
    setPairingCode(null);
    notify(t.telegram.unlinkBtn, 'info');
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await refreshTelegramSync();
      notify(t.telegram.syncedToast, 'success');
    } finally {
      setSyncing(false);
    }
  };

  const handleFridgeMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fridgeQuery.trim()) return;
    setFridgeLoading(true);
    try {
      const result = await fetchSmartFridgeMatch({
        query: fridgeQuery,
        language,
        dietary: fridgeDietary,
        limit: 4,
      });
      setFridgeResult(result);
    } finally {
      setFridgeLoading(false);
    }
  };

  const handleStartQuickTimer = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = quickDish.trim() || t.telegram.quickTimerLabel;
    await startCookingTimer('kitchen-timer', label, 1, quickMinutes);
    setQuickDish('');
  };

  const botLink = telegramStatus.botUsername
    ? `https://t.me/${telegramStatus.botUsername}`
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Hero */}
      <section className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F7A61]">
              <Send className="w-4 h-4 text-[#E06D3B]" />
              <span>
                {telegramStatus.botConfigured
                  ? `${t.telegram.botStatusReady}${telegramStatus.botUsername ? ` · @${telegramStatus.botUsername}` : ''}`
                  : t.telegram.botStatusPending}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A] leading-tight">
              {t.telegram.hubTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#64584E] leading-relaxed">
              {t.telegram.hubSubtitle}
            </p>
            {!telegramStatus.botConfigured && (
              <p className="text-xs text-[#64584E] bg-[#FDFBF7] border border-[#E2D6C3] rounded-2xl px-4 py-2.5">
                {t.telegram.botStatusHint}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            {botLink && (
              <a
                href={botLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white text-sm font-semibold transition-colors"
              >
                <Send className="w-4 h-4 text-[#E06D3B]" />
                <span>{t.telegram.openBotBtn}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-75" />
              </a>
            )}
            <Link
              to="/miniapp"
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Smartphone className="w-4 h-4" />
              <span>{t.telegram.openMiniAppBtn}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Main Split: Pairing & Timers | Smart Fridge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* Pairing Panel */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Link2 className="w-5 h-5 text-[#E06D3B]" />
                <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                  {t.telegram.pairingTitle}
                </h2>
              </div>
              {user?.telegramLinked && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5F7A61]">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.profile.telegramLinked}
                </span>
              )}
            </div>

            <p className="text-sm text-[#64584E] leading-relaxed">{t.telegram.pairingDesc}</p>

            {!isFirebaseUser || !user ? (
              <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 space-y-3">
                <p className="text-xs text-[#64584E]">{t.telegram.signInRequired}</p>
                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-full bg-[#E06D3B] text-white text-xs font-semibold"
                >
                  {t.nav.login} / {t.nav.register}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {user.telegramLinked && (
                  <div className="rounded-2xl bg-[#EEF3EE] border border-[#5F7A61]/30 p-4 flex items-center justify-between gap-3">
                    <div className="text-xs text-[#241E1A]">
                      <p className="font-semibold">
                        {t.profile.telegramLinked}
                        {user.telegramUsername ? ` · @${user.telegramUsername}` : ''}
                      </p>
                      <p className="text-[#475E49] mt-0.5">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnlink()}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-xs font-semibold text-[#C85A28] cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>{t.telegram.unlinkBtn}</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleGenerateCode()}
                    disabled={pairingBusy}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-full bg-[#241E1A] hover:bg-[#E06D3B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{t.telegram.generateCode}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleManualSync()}
                    disabled={syncing}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] rounded-full bg-[#F6F0E6] border border-[#E2D6C3] hover:border-[#5F7A61] text-xs font-semibold text-[#241E1A] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{t.telegram.syncNowBtn}</span>
                  </button>
                </div>

                {pairingCode && (
                  <div className="rounded-2xl bg-[#F6F0E6] border border-[#E06D3B]/40 p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#64584E]">
                      {t.telegram.pairingCodeLabel}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <code className="font-mono text-2xl font-bold tracking-widest text-[#241E1A]">
                        {pairingCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] text-xs font-semibold text-[#241E1A] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#E06D3B]" />
                        <span>/start {pairingCode}</span>
                      </button>
                    </div>
                    {deepLink && (
                      <a
                        href={deepLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E06D3B] hover:underline"
                      >
                        <span>{t.telegram.openBotBtn}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Live Cooking Timers */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Timer className="w-5 h-5 text-[#E06D3B]" />
              <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                {t.telegram.timersTitle}
              </h2>
            </div>

            <form onSubmit={handleStartQuickTimer} className="flex gap-2">
              <input
                type="text"
                value={quickDish}
                onChange={(e) => setQuickDish(e.target.value)}
                placeholder={t.telegram.quickTimerLabel}
                className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
              <input
                type="number"
                min={1}
                max={240}
                value={quickMinutes}
                onChange={(e) => setQuickMinutes(Number(e.target.value) || 1)}
                className="w-20 px-3 py-2.5 min-h-[44px] rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm text-center font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#5F7A61] hover:bg-[#475E49] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                {t.telegram.startQuickTimer}
              </button>
            </form>

            {activeTimers.length === 0 ? (
              <p className="text-xs text-[#64584E] leading-relaxed">{t.telegram.timersEmpty}</p>
            ) : (
              <div className="space-y-2">
                {activeTimers.map((timer) => {
                  const remain = Math.max(0, Math.ceil((timer.endsAtMs - nowMs) / 1000));
                  const mins = Math.floor(remain / 60);
                  const secs = remain % 60;
                  return (
                    <div
                      key={timer.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#241E1A] truncate">
                          {timer.recipeTitle} · {t.recipe.step} {timer.stepNumber}
                        </p>
                        <p className="font-mono text-base font-bold text-[#E06D3B]">
                          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void cancelCookingTimer(timer.id)}
                        className="w-9 h-9 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] flex items-center justify-center text-[#64584E] hover:text-[#C85A28] cursor-pointer"
                        aria-label={t.recipe.cancelTimer}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Smart Fridge Matcher + Commands */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-6 sm:p-8 space-y-5 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#E06D3B]" />
              <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                {t.telegram.fridgeTitle}
              </h2>
            </div>
            <p className="text-sm text-[#64584E]">{t.telegram.fridgeDesc}</p>

            <form onSubmit={handleFridgeMatch} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={fridgeQuery}
                  onChange={(e) => setFridgeQuery(e.target.value)}
                  placeholder={t.telegram.fridgePlaceholder}
                  className="flex-1 px-4 py-3 min-h-[44px] rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
                <select
                  value={fridgeDietary}
                  onChange={(e) =>
                    setFridgeDietary(e.target.value as 'all' | 'vegan' | 'vegetarian')
                  }
                  className="px-4 py-3 min-h-[44px] rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                >
                  <option value="all">{t.filters.allDietary}</option>
                  <option value="vegetarian">{t.filters.vegetarianOnly}</option>
                  <option value="vegan">{t.filters.veganOnly}</option>
                </select>
                <button
                  type="submit"
                  disabled={fridgeLoading}
                  className="px-6 py-3 min-h-[44px] rounded-2xl bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {t.telegram.fridgeMatchBtn}
                </button>
              </div>
            </form>

            {fridgeResult && (
              <div className="space-y-4 pt-2">
                <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 space-y-1.5">
                  <p className="text-sm font-semibold text-[#241E1A] flex items-center gap-2">
                    <ChefHat className="w-4 h-4 text-[#E06D3B]" />
                    <span>{fridgeResult.chefSummary}</span>
                  </p>
                  {fridgeResult.substitutionTip && (
                    <p className="text-xs text-[#64584E]">{fridgeResult.substitutionTip}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fridgeResult.matches.map((entry) => {
                    const recTitle = localize(entry.recipe.title);
                    return (
                      <div
                        key={entry.recipe.id}
                        className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] overflow-hidden flex flex-col justify-between"
                      >
                        <Link to={`/recipe/${entry.recipe.slug}`} className="block group">
                          <div className="h-36 overflow-hidden">
                            <img
                              src={entry.recipe.image}
                              alt={recTitle}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                          <div className="p-4 space-y-1">
                            <h3 className="font-display text-lg font-bold text-[#241E1A] line-clamp-1">
                              {recTitle}
                            </h3>
                            <p className="text-xs text-[#64584E] flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#E06D3B]" />
                              <span>
                                {entry.recipe.totalTimeMinutes} {t.recipe.minutes} ·{' '}
                                <strong className="text-[#5F7A61]">
                                  {t.ai.matchLabel.replace('{pct}', String(entry.matchPercent))}
                                </strong>
                              </span>
                            </p>
                          </div>
                        </Link>

                        <div className="px-4 pb-4 space-y-2.5">
                          {entry.missingIngredients.length > 0 ? (
                            <>
                              <p className="text-xs text-[#64584E] line-clamp-2">
                                <span className="font-semibold text-[#241E1A]">
                                  {t.ai.missingLabel}:
                                </span>{' '}
                                {entry.missingIngredients.map((m) => m.name).join(', ')}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  addMissingIngredientsToShoppingList(
                                    recTitle,
                                    entry.missingIngredients
                                  )
                                }
                                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] rounded-xl bg-[#5F7A61] hover:bg-[#475E49] text-white text-xs font-semibold cursor-pointer"
                              >
                                <ShoppingBasket className="w-3.5 h-3.5" />
                                <span>
                                  {t.ai.addMissing.replace(
                                    '{count}',
                                    String(entry.missingIngredients.length)
                                  )}
                                </span>
                              </button>
                            </>
                          ) : (
                            <p className="text-xs font-semibold text-[#5F7A61]">
                              {t.ai.readyToCook}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Commands Reference */}
          <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#241E1A]">
              {t.telegram.commandsTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {t.telegram.commands.map((item) => (
                <div
                  key={item.cmd}
                  className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4 space-y-1"
                >
                  <code className="font-mono text-xs font-bold text-[#E06D3B]">{item.cmd}</code>
                  <p className="text-xs text-[#64584E] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
