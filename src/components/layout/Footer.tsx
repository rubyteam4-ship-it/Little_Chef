import React from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Globe2 } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { CUISINES } from '../../data/cuisines';
import { useLanguage } from '../../context/LanguageContext';
import type { Language } from '../../types';

export const Footer: React.FC = () => {
  const { language, setLanguage, t, localize } = useLanguage();

  return (
    <footer className="bg-[#241E1A] text-[#F6F0E6] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#E06D3B] flex items-center justify-center text-white">
                <ChefHat className="w-5 h-5" />
              </div>
              <span className="font-display text-2xl font-bold text-[#FDFBF7]">
                Little<span className="text-[#E06D3B]">_Chef</span>
              </span>
            </Link>
            <p className="text-sm text-[#C9BDAF] leading-relaxed mb-5">{t.footer.description}</p>
            <div className="inline-flex items-center gap-2 bg-[#332B25] rounded-full px-3 py-1.5 border border-white/10">
              <Globe2 className="w-4 h-4 text-[#E06D3B]" />
              {(['en', 'ru', 'uz'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase cursor-pointer transition-colors ${
                    language === lang ? 'bg-[#E06D3B] text-white' : 'text-[#C9BDAF] hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">{t.footer.explore}</h4>
            <ul className="space-y-2.5 text-sm text-[#C9BDAF]">
              <li>
                <Link to="/recipes" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.allRecipes}
                </Link>
              </li>
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link to={`/recipes/${cat.slug}`} className="hover:text-[#E06D3B] transition-colors">
                    {localize(cat.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* World Cuisines */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">{t.footer.cuisines}</h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#C9BDAF]">
              {CUISINES.map((c) => (
                <li key={c.slug}>
                  <Link to={`/cuisines/${c.slug}`} className="hover:text-[#E06D3B] transition-colors">
                    {c.flag} {localize(c.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kitchen Tools */}
          <div>
            <h4 className="font-display text-lg font-semibold text-white mb-4">{t.footer.tools}</h4>
            <ul className="space-y-2.5 text-sm text-[#C9BDAF]">
              <li>
                <Link to="/meal-planner" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.mealPlanner}
                </Link>
              </li>
              <li>
                <Link to="/shopping-list" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.shoppingList}
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.favorites}
                </Link>
              </li>
              <li>
                <Link to="/tips" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.tips}
                </Link>
              </li>
              <li>
                <Link to="/telegram" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.telegram}
                </Link>
              </li>
              <li>
                <Link to="/miniapp" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.miniApp}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-[#E06D3B] transition-colors">
                  {t.nav.login} / {t.nav.register}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9E9183]">
          <p>{t.footer.rights}</p>
          <p>React · TypeScript · Tailwind CSS · Firebase · Telegram Bot API</p>
        </div>
      </div>
    </footer>
  );
};
