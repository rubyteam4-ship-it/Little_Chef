import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChefHat, ExternalLink, Send, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getTelegramWebApp, isEmbeddedWebView, openInExternalBrowser } from '../lib/telegramApi';

export const AuthPage: React.FC = () => {
  const { signIn, signUp, signInDemo, signInWithGoogle, signInWithTelegramMiniApp } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const tgWebApp = getTelegramWebApp();
  const hasTelegramInitData = Boolean(tgWebApp?.initData);
  const inWebView = isEmbeddedWebView();
  const externalAuthUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth` : '/auth';

  const handleTelegramSignIn = async () => {
    setError('');
    setLoading(true);
    const res = await signInWithTelegramMiniApp();
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      navigate(hasTelegramInitData ? '/miniapp' : '/profile');
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    if (inWebView) {
      openInExternalBrowser(externalAuthUrl);
      setError(t.auth.webviewGoogleHint);
      return;
    }

    setLoading(true);
    const res = await signInWithGoogle(language);
    setLoading(false);
    if (res.error) {
      const lower = res.error.toLowerCase();
      if (
        lower.includes('403') ||
        lower.includes('disallowed_useragent') ||
        lower.includes('access_denied') ||
        lower.includes('unauthorized-domain')
      ) {
        setError(`${t.auth.google403Hint} (${res.error})`);
      } else {
        setError(res.error);
      }
    } else {
      navigate('/profile');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res =
      mode === 'login'
        ? await signIn(email, password)
        : await signUp(email, password, fullName);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      navigate('/profile');
    }
  };

  const handleDemo = async () => {
    await signInDemo();
    navigate('/profile');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] shadow-xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#E06D3B] text-white flex items-center justify-center mx-auto">
            <ChefHat className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#241E1A]">
            {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
          </h1>
          <p className="text-sm text-[#64584E]">
            {mode === 'login' ? t.auth.loginSubtitle : t.auth.registerSubtitle}
          </p>
        </div>

        {hasTelegramInitData && (
          <button
            type="button"
            onClick={handleTelegramSignIn}
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{t.auth.telegramQuickSignIn}</span>
          </button>
        )}

        {inWebView ? (
          <div className="rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] p-4 space-y-3">
            <p className="text-xs text-[#64584E] leading-relaxed">{t.auth.webviewGoogleHint}</p>
            {tgWebApp?.openLink ? (
              <button
                type="button"
                onClick={() => openInExternalBrowser(externalAuthUrl)}
                className="w-full py-2.5 rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.auth.openExternalForGoogle}</span>
              </button>
            ) : (
              <a
                href={externalAuthUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.auth.openExternalForGoogle}</span>
              </a>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{t.auth.googleSignIn}</span>
          </button>
        )}

        <div className="flex items-center gap-3 text-xs text-[#64584E]">
          <div className="h-px flex-1 bg-[#E2D6C3]" />
          <span>{t.auth.orEmail}</span>
          <div className="h-px flex-1 bg-[#E2D6C3]" />
        </div>

        <div className="rounded-2xl bg-[#EEF3EE] border border-[#5F7A61]/25 p-3.5 text-xs text-[#475E49]">
          {t.auth.demoNotice}
        </div>

        {error && (
          <div className="rounded-2xl bg-[#E06D3B]/15 border border-[#E06D3B] px-4 py-3 text-xs font-semibold text-[#C85A28]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.auth.fullName}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#64584E] mb-1">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64584E] mb-1">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {mode === 'login' ? t.auth.signInBtn : t.auth.registerBtn}
          </button>
        </form>

        <button
          type="button"
          onClick={handleDemo}
          className="w-full py-2.5 rounded-full bg-[#5F7A61] hover:bg-[#475E49] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t.auth.demoQuickLogin}</span>
        </button>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            className="text-xs font-semibold text-[#E06D3B] hover:underline cursor-pointer"
          >
            {mode === 'login' ? t.auth.switchToRegister : t.auth.switchToLogin}
          </button>
        </div>
      </div>
    </div>
  );
};
