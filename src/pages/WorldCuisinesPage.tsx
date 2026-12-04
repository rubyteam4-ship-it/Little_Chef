import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe2 } from 'lucide-react';
import { CUISINES } from '../data/cuisines';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';

export const WorldCuisinesPage: React.FC = () => {
  const { recipes } = useApp();
  const { localize, t } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="rounded-3xl bg-gradient-to-br from-[#F6F0E6] to-[#EFE8DC] border border-[#E2D6C3] p-8 sm:p-12">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F7A61] mb-2">
          <Globe2 className="w-4 h-4" />
          <span>{t.home.cuisinesTitle}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A]">
          {t.nav.cuisines}
        </h1>
        <p className="text-[#64584E] mt-2 max-w-2xl">{t.home.cuisinesSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {CUISINES.map((cuisine) => {
          const count = recipes.filter((r) => r.country === cuisine.slug).length;
          return (
            <Link
              key={cuisine.slug}
              to={`/cuisines/${cuisine.slug}`}
              className="group rounded-3xl overflow-hidden bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
            >
              <div className="relative h-52 overflow-hidden">
                <img
                  src={cuisine.image}
                  alt={localize(cuisine.name)}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#241E1A]/75 via-[#241E1A]/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                  <div>
                    <span className="text-3xl block mb-1">{cuisine.flag}</span>
                    <h2 className="font-display text-2xl font-bold">{localize(cuisine.name)}</h2>
                    <p className="text-xs text-white/80">{localize(cuisine.countryName)}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold">
                    {count} {t.nav.recipes.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <p className="text-sm text-[#64584E] leading-relaxed">{localize(cuisine.description)}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cuisine.signatureIngredients.slice(0, 3).map((ing, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-full bg-[#F6F0E6] text-[11px] font-medium text-[#241E1A]"
                    >
                      {localize(ing)}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E06D3B] group-hover:translate-x-1 transition-transform">
                  <span>{t.home.viewAll}</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
