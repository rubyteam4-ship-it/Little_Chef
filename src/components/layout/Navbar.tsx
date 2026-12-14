import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  CalendarDays,
  ChefHat,
  ChevronDown,
  Dices,
  Heart,
  Menu,
  Search,
  Send,
  ShoppingBasket,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SearchBar } from '../shared/SearchBar';
import type { Language } from '../../types';

export const Navbar: React.FC = () => {
  const { favorites, shoppingList, setRandomModalOpen, setAiDrawerOpen } = useApp();
  const { user } = useAuth();
  const { language, setLanguage, t, localize } = useLanguage();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [recipesDropdownOpen, setRecipesDropdownOpen] = useState(false);

  const uncheckedCount = shoppingList.filter((i) => !i.checked).length;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-[#E06D3B] font-semibold' : 'text-[#241E1A] hover:text-[#E06D3B]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF7]/92 backdrop-blur-md border-b border-[#E2D6C3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-2xl bg-[#E06D3B] text-white flex items-center justify-center shadow-sm group-hover:rotate-6 transition-transform">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-[#241E1A]">
                Little<span className="text-[#E06D3B]">_Chef</span>
              </span>
              <p className="hidden xl:block text-[11px] text-[#64584E] -mt-0.5">{t.brand.tagline}</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5">
            <NavLink to="/" className={navLinkClass} end>
              {t.nav.home}
            </NavLink>

            {/* Recipes Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setRecipesDropdownOpen(true)}
              onMouseLeave={() => setRecipesDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => navigate('/recipes')}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#241E1A] hover:text-[#E06D3B] transition-colors cursor-pointer py-2 whitespace-nowrap"
              >
                <span>{t.nav.recipes}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {recipesDropdownOpen && (
                <div className="absolute left-0 top-full pt-1 w-64 z-50">
                  <div className="bg-[#FDFBF7] border border-[#E2D6C3] rounded-2xl shadow-xl p-2 grid gap-0.5">
                    <Link
                      to="/recipes"
                      onClick={() => setRecipesDropdownOpen(false)}
                      className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#E06D3B] hover:bg-[#F6F0E6]"
                    >
                      {t.nav.allRecipes}
                    </Link>
                    <div className="h-px bg-[#EFE8DC] my-1" />
                    {CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/recipes/${cat.slug}`}
                        onClick={() => setRecipesDropdownOpen(false)}
                        className="px-3.5 py-2 rounded-xl text-sm text-[#241E1A] hover:bg-[#F6F0E6] hover:text-[#E06D3B] transition-colors"
                      >
                        {localize(cat.name)}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/cuisines" className={navLinkClass}>
              {t.nav.cuisines}
            </NavLink>
            <NavLink to="/meal-planner" className={navLinkClass}>
              {t.nav.mealPlanner}
            </NavLink>
            <NavLink to="/tips" className={navLinkClass}>
              {t.nav.tips}
            </NavLink>
            <NavLink to="/telegram" className={navLinkClass}>
              {t.nav.telegram}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t.nav.about}
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Search Link */}
            <Link
              to="/search"
              aria-label={t.filters.searchLabel}
              title={t.filters.searchLabel}
              className="hidden lg:inline-flex w-9 h-9 rounded-full items-center justify-center bg-[#F6F0E6] hover:bg-[#EFE8DC] border border-[#E2D6C3] text-[#241E1A] transition-colors"
            >
              <Search className="w-4 h-4 text-[#E06D3B]" />
            </Link>

            {/* Language Switcher */}
            <div
              className="flex items-center bg-[#F6F0E6] border border-[#E2D6C3] rounded-full p-0.5 shrink-0"
              role="group"
              aria-label="Language"
            >
              {(['en', 'ru', 'uz'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2 py-1 rounded-full text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                    language === lang
                      ? 'bg-[#241E1A] text-[#FDFBF7]'
                      : 'text-[#64584E] hover:text-[#241E1A]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Random Recipe */}
            <button
              type="button"
              onClick={() => setRandomModalOpen(true)}
              title={t.nav.surpriseMe}
              aria-label={t.nav.surpriseMe}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#EFE8DC] hover:bg-[#E2D6C3] text-xs font-semibold text-[#241E1A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Dices className="w-4 h-4 text-[#E06D3B]" />
              <span className="hidden 2xl:inline">{t.nav.surpriseMe}</span>
            </button>

            {/* AI Chef */}
            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              title={t.nav.aiChef}
              aria-label={t.nav.aiChef}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#5F7A61] hover:bg-[#475E49] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t.nav.aiChef}</span>
            </button>

            {/* Favorites */}
            <Link
              to="/favorites"
              aria-label={t.nav.favorites}
              className="relative w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F6F0E6] text-[#241E1A] transition-colors shrink-0"
            >
              <Heart className="w-4.5 h-4.5" />
              {favorites.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#E06D3B] text-white text-[10px] font-bold flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </Link>

            {/* Shopping List */}
            <Link
              to="/shopping-list"
              aria-label={t.nav.shoppingList}
              className="relative w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F6F0E6] text-[#241E1A] transition-colors shrink-0"
            >
              <ShoppingBasket className="w-4.5 h-4.5" />
              {uncheckedCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#5F7A61] text-white text-[10px] font-bold flex items-center justify-center">
                  {uncheckedCount}
                </span>
              )}
            </Link>

            {/* Profile / Auth */}
            <Link
              to={user ? '/profile' : '/auth'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#E2D6C3] bg-[#FDFBF7] hover:border-[#E06D3B] text-xs font-semibold text-[#241E1A] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 text-[#E06D3B] shrink-0" />
              <span className="max-w-24 truncate">
                {user ? user.fullName.split(' ')[0] : t.nav.login}
              </span>
            </Link>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center bg-[#F6F0E6] text-[#241E1A] cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2D6C3] bg-[#FDFBF7] px-4 py-5 space-y-4 animate-fade-up">
          <SearchBar variant="compact" onSearch={(q) => { setMobileOpen(false); navigate(`/search?q=${encodeURIComponent(q)}`); }} />

          <div className="grid grid-cols-2 gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.home}
            </Link>
            <Link to="/recipes" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.allRecipes}
            </Link>
            <Link to="/cuisines" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.cuisines}
            </Link>
            <Link to="/meal-planner" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium inline-flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#E06D3B]" />
              {t.nav.mealPlanner}
            </Link>
            <Link to="/shopping-list" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.shoppingList}
            </Link>
            <Link to="/favorites" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.favorites}
            </Link>
            <Link to="/tips" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.tips}
            </Link>
            <Link to="/telegram" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium inline-flex items-center gap-1.5">
              <Send className="w-4 h-4 text-[#E06D3B]" />
              {t.nav.telegram}
            </Link>
            <Link to="/miniapp" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.miniApp}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-[#F6F0E6] text-sm font-medium">
              {t.nav.about}
            </Link>
          </div>

          <div className="pt-2 border-t border-[#EFE8DC]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64584E] mb-2">
              {t.nav.recipes}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/recipes/${cat.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-1.5 rounded-full bg-[#EFE8DC] text-xs font-medium text-[#241E1A]"
                >
                  {localize(cat.name)}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setRandomModalOpen(true);
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#EFE8DC] text-sm font-semibold text-[#241E1A] inline-flex items-center justify-center gap-1.5"
            >
              <Dices className="w-4 h-4 text-[#E06D3B]" />
              {t.nav.surpriseMe}
            </button>
            <Link
              to={user ? '/profile' : '/auth'}
              onClick={() => setMobileOpen(false)}
              className="flex-1 py-2.5 rounded-xl bg-[#E06D3B] text-sm font-semibold text-white text-center"
            >
              {user ? t.nav.profile : t.nav.login}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
