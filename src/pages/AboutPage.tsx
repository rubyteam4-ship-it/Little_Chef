import React from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, Globe2, HeartHandshake, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();

  const icons = [ChefHat, Sparkles, Globe2];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div className="rounded-[2.25rem] bg-gradient-to-br from-[#F6F0E6] to-[#EFE8DC] border border-[#E2D6C3] p-8 sm:p-14 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#E06D3B] text-white flex items-center justify-center mx-auto shadow-md">
          <HeartHandshake className="w-7 h-7" />
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#241E1A]">
          {t.about.title}
        </h1>
        <p className="text-lg text-[#64584E] max-w-2xl mx-auto">{t.about.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6">
          <div className="rounded-3xl overflow-hidden border-4 border-[#FDFBF7] shadow-xl">
            <img
              src="/images/hero-table.jpg"
              alt="Little_Chef international table"
              className="w-full h-80 object-cover"
            />
          </div>
        </div>
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-3xl font-bold text-[#241E1A]">{t.about.storyTitle}</h2>
          <p className="text-[#64584E] leading-relaxed">{t.about.storyP1}</p>
          <p className="text-[#64584E] leading-relaxed">{t.about.storyP2}</p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/recipes"
              className="px-6 py-3 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold transition-colors"
            >
              {t.nav.allRecipes}
            </Link>
            <Link
              to="/cuisines"
              className="px-6 py-3 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] text-sm font-semibold text-[#241E1A]"
            >
              {t.nav.cuisines}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {t.about.values.map((val, idx) => {
          const Icon = icons[idx] || ChefHat;
          return (
            <div
              key={val.title}
              className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-7 space-y-3 shadow-sm"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#EEF3EE] text-[#5F7A61] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#241E1A]">{val.title}</h3>
              <p className="text-sm text-[#64584E] leading-relaxed">{val.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
