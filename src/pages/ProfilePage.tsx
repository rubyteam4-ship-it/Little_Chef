import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Database, LogOut, Plus, Save, Send, User } from 'lucide-react';
import { CUISINES } from '../data/cuisines';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { RecipeCard } from '../components/recipe/RecipeCard';
import { SubmitRecipeModal } from '../components/recipe/SubmitRecipeModal';
import type { CountrySlug, UserProfile } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, isFirebaseUser, updateProfile, signOut } = useAuth();
  const { recipes, favorites, mealPlan, notify } = useApp();
  const { localize, t } = useLanguage();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [favoriteCuisine, setFavoriteCuisine] = useState<CountrySlug>(
    user?.favoriteCuisine || 'uzbek'
  );
  const [dietaryPreference, setDietaryPreference] = useState<UserProfile['dietaryPreference']>(
    user?.dietaryPreference || 'none'
  );

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#EFE8DC] flex items-center justify-center mx-auto">
          <User className="w-7 h-7 text-[#E06D3B]" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#241E1A]">{t.profile.title}</h1>
        <p className="text-sm text-[#64584E]">{t.auth.loginSubtitle}</p>
        <Link
          to="/auth"
          className="inline-block px-7 py-3 rounded-full bg-[#E06D3B] text-white text-sm font-semibold"
        >
          {t.nav.login} / {t.nav.register}
        </Link>
      </div>
    );
  }

  const submittedRecipes = recipes.filter((r) => r.authorId === user.id);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      ...user,
      fullName: fullName.trim() || user.fullName,
      bio,
      favoriteCuisine,
      dietaryPreference,
    });
    setEditing(false);
    notify(t.profile.saveProfile, 'success');
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Profile Card */}
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#E06D3B] text-white font-display text-3xl font-bold flex items-center justify-center shadow-md">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-[#241E1A]">{user.fullName}</h1>
              <p className="text-sm text-[#64584E]">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-[11px] font-semibold text-[#5F7A61]">
                  <Database className="w-3.5 h-3.5" />
                  <span>
                    {t.profile.backendMode}:{' '}
                    {isFirebaseUser ? t.profile.firebaseConnected : t.profile.localMode}
                  </span>
                </div>
                <Link
                  to="/telegram"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] text-[11px] font-semibold text-[#241E1A]"
                >
                  <Send className="w-3.5 h-3.5 text-[#E06D3B]" />
                  <span>
                    {user.telegramLinked
                      ? `${t.profile.telegramLinked}${user.telegramUsername ? ` (@${user.telegramUsername})` : ''}`
                      : t.profile.openTelegramHub}
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setSubmitOpen(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.profile.submitRecipeBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFullName(user.fullName);
                setBio(user.bio);
                setEditing((v) => !v);
              }}
              className="px-4 py-2.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-sm font-semibold text-[#241E1A] cursor-pointer"
            >
              {t.profile.editProfile}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#241E1A] text-white text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </div>

        {editing ? (
          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.auth.fullName}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.profile.favoriteCuisine}
              </label>
              <select
                value={favoriteCuisine}
                onChange={(e) => setFavoriteCuisine(e.target.value as CountrySlug)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              >
                {CUISINES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.flag} {localize(c.name)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.profile.bio}
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.profile.dietaryPref}
              </label>
              <select
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as UserProfile['dietaryPreference'])
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              >
                <option value="none">{t.filters.allDietary}</option>
                <option value="vegetarian">{t.filters.vegetarianOnly}</option>
                <option value="vegan">{t.filters.veganOnly}</option>
              </select>
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#5F7A61] text-white text-sm font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{t.profile.saveProfile}</span>
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-[#64584E] max-w-2xl">{user.bio}</p>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 pt-2">
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4">
            <p className="text-xs text-[#64584E]">{t.profile.statsFavorites}</p>
            <p className="font-display text-3xl font-bold text-[#E06D3B] mt-1">{favorites.length}</p>
          </div>
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4">
            <p className="text-xs text-[#64584E]">{t.profile.statsPlanned}</p>
            <p className="font-display text-3xl font-bold text-[#5F7A61] mt-1">{mealPlan.length}</p>
          </div>
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4">
            <p className="text-xs text-[#64584E]">{t.profile.statsSubmitted}</p>
            <p className="font-display text-3xl font-bold text-[#241E1A] mt-1">
              {submittedRecipes.length}
            </p>
          </div>
        </div>
      </div>

      {/* User Submitted Recipes */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl font-bold text-[#241E1A]">{t.profile.myRecipes}</h2>
          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFE8DC] hover:bg-[#E2D6C3] text-xs font-semibold text-[#241E1A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#E06D3B]" />
            <span>{t.profile.submitRecipeBtn}</span>
          </button>
        </div>

        {submittedRecipes.length === 0 ? (
          <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-10 text-center space-y-4">
            <p className="text-sm text-[#64584E]">{t.profile.noSubmitted}</p>
            <button
              type="button"
              onClick={() => setSubmitOpen(true)}
              className="px-6 py-2.5 rounded-full bg-[#E06D3B] text-white text-sm font-semibold cursor-pointer"
            >
              {t.profile.submitRecipeBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {submittedRecipes.map((rec) => (
              <RecipeCard key={rec.id} recipe={rec} />
            ))}
          </div>
        )}
      </section>

      <SubmitRecipeModal open={submitOpen} onClose={() => setSubmitOpen(false)} />
    </div>
  );
};
