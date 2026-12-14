import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { dataService } from '../lib/dataService';
import {
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from '../lib/firebase';
import { ensureUserProfileDoc, updateUserProfileFields } from '../lib/firestoreKitchen';
import type { Language, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  authReady: boolean;
  isFirebaseUser: boolean;
  loading: boolean;
  signInWithGoogle: (language?: Language) => Promise<{ error?: string }>;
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await ensureUserProfileDoc(
            fbUser.uid,
            fbUser.email || 'chef@littlechef.kitchen',
            fbUser.displayName || fbUser.email?.split('@')[0] || 'Little Chef',
            'ru'
          );
          setUser(profile);
          setIsFirebaseUser(true);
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
        setUser(dataService.getCurrentUser());
      }
      setAuthReady(true);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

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
      setIsFirebaseUser(false);
      setUser(res.user);
    }
    return { error: res.error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const res = await dataService.signUp(email, password, fullName);
    if (res.user) {
      setIsFirebaseUser(false);
      setUser(res.user);
    }
    return { error: res.error };
  };

  const signInDemo = async () => {
    const demo = await dataService.signInDemoChef();
    setIsFirebaseUser(false);
    setUser(demo);
  };

  const updateProfile = async (updated: UserProfile, language: Language = 'ru') => {
    if (isFirebaseUser && auth.currentUser) {
      await updateUserProfileFields(auth.currentUser.uid, updated, language);
      setUser(updated);
      return;
    }
    const saved = await dataService.updateProfile(updated);
    setUser(saved);
  };

  const patchLocalUser = (patch: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const signOut = async () => {
    await signOutFirebase().catch(() => {});
    await dataService.signOut();
    setIsFirebaseUser(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isFirebaseUser,
        loading,
        signInWithGoogle,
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
