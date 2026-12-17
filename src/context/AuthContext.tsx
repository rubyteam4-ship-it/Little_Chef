import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { dataService } from '../lib/dataService';
import {
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from '../lib/firebase';
import { ensureUserProfileDoc, updateUserProfileFields } from '../lib/firestoreKitchen';
import {
  getTelegramWebApp,
  setStoredTelegramSessionToken,
  verifyTelegramMiniAppSession,
} from '../lib/telegramApi';
import type { Language, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  authReady: boolean;
  isFirebaseUser: boolean;
  isTelegramUser: boolean;
  loading: boolean;
  signInWithGoogle: (language?: Language) => Promise<{ error?: string }>;
  signInWithTelegramMiniApp: () => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  signInDemo: () => Promise<void>;
  updateProfile: (updated: UserProfile, language?: Language) => Promise<void>;
  patchLocalUser: (patch: Partial<UserProfile>) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => dataService.getCurrentUser());
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseUser, setIsFirebaseUser] = useState(false);
  const [isTelegramUser, setIsTelegramUser] = useState(false);
  const [loading, setLoading] = useState(true);

  const signInWithTelegramMiniApp = useCallback(async (): Promise<{ error?: string }> => {
    const tg = getTelegramWebApp();
    if (!tg?.initData) {
      return { error: 'Telegram Mini App initData is not available outside Telegram.' };
    }
    const verified = await verifyTelegramMiniAppSession(tg.initData);
    if (!verified?.valid || !verified.linkedProfile) {
      return { error: verified?.error || 'Could not verify Telegram Mini App session.' };
    }
    const lp = verified.linkedProfile;
    const tgProfile: UserProfile = {
      id: lp.id,
      email: lp.email,
      fullName: lp.fullName,
      bio: '',
      createdAt: new Date().toISOString(),
      telegramChatId: lp.telegramChatId,
      telegramUsername: lp.telegramUsername,
      telegramLinked: true,
    };
    setUser(tgProfile);
    setIsTelegramUser(true);
    return {};
  }, []);

  useEffect(() => {
    void testConnection();
    const tg = getTelegramWebApp();
    tg?.ready?.();
    tg?.expand?.();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await ensureUserProfileDoc(
            fbUser.uid,
            fbUser.email || 'chef@littlechef.kitchen',
            fbUser.displayName || fbUser.email?.split('@')[0] || 'Little Chef',
            'ru'
          );
          if (tg?.initData) {
            const tgLink = await verifyTelegramMiniAppSession(tg.initData).catch(() => null);
            if (tgLink?.linkedProfile) {
              profile.telegramLinked = true;
              profile.telegramChatId = tgLink.linkedProfile.telegramChatId;
              profile.telegramUsername = tgLink.linkedProfile.telegramUsername;
            }
          }
          setUser(profile);
          setIsFirebaseUser(true);
          setIsTelegramUser(Boolean(tg?.initData));
        } catch {
          setUser({
            id: fbUser.uid,
            email: fbUser.email || '',
            fullName: fbUser.displayName || 'Little Chef',
            bio: '',
            createdAt: new Date().toISOString(),
          });
          setIsFirebaseUser(true);
        }
      } else {
        setIsFirebaseUser(false);
        if (tg?.initData) {
          const tgAuth = await signInWithTelegramMiniApp().catch(() => ({ error: 'failed' }));
          if (tgAuth.error) {
            setIsTelegramUser(false);
            setUser(dataService.getCurrentUser());
          }
        } else {
          setIsTelegramUser(false);
          setUser(dataService.getCurrentUser());
        }
      }
      setAuthReady(true);
      setLoading(false);
    });

    return unsubscribe;
  }, [signInWithTelegramMiniApp]);

  const signInWithGoogle = async (language: Language = 'ru') => {
    try {
      const cred = await signInWithGooglePopup();
      const fbUser = cred.user;
      const profile = await ensureUserProfileDoc(
        fbUser.uid,
        fbUser.email || 'chef@littlechef.kitchen',
        fbUser.displayName || 'Little Chef',
        language
      );
      setUser(profile);
      setIsFirebaseUser(true);
      setIsTelegramUser(false);
      return {};
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Google Sign-In failed',
      };
    }
  };

  const signIn = async (email: string, password: string) => {
    const res = await dataService.signIn(email, password);
    if (res.user) {
      setStoredTelegramSessionToken(null);
      setIsFirebaseUser(false);
      setIsTelegramUser(false);
      setUser(res.user);
    }
    return { error: res.error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const res = await dataService.signUp(email, password, fullName);
    if (res.user) {
      setStoredTelegramSessionToken(null);
      setIsFirebaseUser(false);
      setIsTelegramUser(false);
      setUser(res.user);
    }
    return { error: res.error };
  };

  const signInDemo = async () => {
    const demo = await dataService.signInDemoChef();
    setStoredTelegramSessionToken(null);
    setIsFirebaseUser(false);
    setIsTelegramUser(false);
    setUser(demo);
  };

  const updateProfile = async (updated: UserProfile, language: Language = 'ru') => {
    if (isFirebaseUser && auth.currentUser) {
      await updateUserProfileFields(auth.currentUser.uid, updated, language);
      setUser(updated);
      return;
    }
    if (isTelegramUser) {
      setUser(updated);
      return;
    }
    const saved = await dataService.updateProfile(updated);
    setUser(saved);
  };

  const patchLocalUser = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const signOut = async () => {
    await signOutFirebase().catch(() => {});
    await dataService.signOut();
    setStoredTelegramSessionToken(null);
    setIsFirebaseUser(false);
    setIsTelegramUser(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isFirebaseUser,
        isTelegramUser,
        loading,
        signInWithGoogle,
        signInWithTelegramMiniApp,
        signIn,
        signUp,
        signInDemo,
        updateProfile,
        patchLocalUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
