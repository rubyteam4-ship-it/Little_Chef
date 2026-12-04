import React, { useState } from 'react';
import { BookOpen, Clock } from 'lucide-react';
import { COOKING_TIPS } from '../data/tips';
import { useLanguage } from '../context/LanguageContext';

export const CookingTipsPage: React.FC = () => {
  const { localize, t } = useLanguage();
  const [selectedCat, setSelectedCat] = useState<string>('all');

  const filtered =
    selectedCat === 'all'
      ? COOKING_TIPS
      : COOKING_TIPS.filter((tip) => tip.category === selectedCat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-8 sm:p-10">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F7A61] mb-2">
          <BookOpen className="w-4 h-4" />
          <span>Culinary Journal</span>
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#241E1A]">
          {t.tips.title}
        </h1>
        <p className="text-[#64584E] mt-2 max-w-2xl">{t.tips.subtitle}</p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(t.tips.categories).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedCat(key)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              selectedCat === key
                ? 'bg-[#241E1A] text-white'
                : 'bg-[#F6F0E6] border border-[#E2D6C3] text-[#241E1A] hover:border-[#E06D3B]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((tip) => (
          <article
            key={tip.id}
            className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col"
          >
            <div className="h-48 overflow-hidden">
              <img
                src={tip.image}
                alt={localize(tip.title)}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="px-3 py-1 rounded-full bg-[#EEF3EE] text-[#475E49] font-semibold">
                  {t.tips.categories[tip.category]}
                </span>
                <span className="inline-flex items-center gap-1 text-[#64584E]">
                  <Clock className="w-3.5 h-3.5 text-[#E06D3B]" />
                  {t.tips.readTime.replace('{min}', String(tip.readTimeMinutes))}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#241E1A]">
                {localize(tip.title)}
              </h2>
              <p className="text-sm font-medium text-[#E06D3B]">{localize(tip.summary)}</p>
              <p className="text-sm text-[#64584E] leading-relaxed">{localize(tip.content)}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
