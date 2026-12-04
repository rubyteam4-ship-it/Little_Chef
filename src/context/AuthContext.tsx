import React, { createContext, useContext, useEffect, useState } from 'react';
import { dataService } from '../lib/dataService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  signInDemo: () => Promise<void>;
  updateProfile: (updated: UserProfile) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(dataService.getCurrentUser());
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const res = await dataService.signIn(email, password);
    if (res.user) setUser(res.user);
    return { error: res.error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const res = await dataService.signUp(email, password, fullName);
    if (res.user) setUser(res.user);
    return { error: res.error };
  };

  const signInDemo = async () => {
    const demo = await dataService.signInDemoChef();
    setUser(demo);
  };

  const updateProfile = async (updated: UserProfile) => {
    const saved = await dataService.updateProfile(updated);
    setUser(saved);
  };

  const signOut = async () => {
    await dataService.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signInDemo, updateProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
