import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Dices, Sparkles, X, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { CUISINE_MAP } from '../../data/cuisines';
import type { Recipe } from '../../types';

export const RandomRecipeModal: React.FC = () => {
  const { recipes, randomModalOpen, setRandomModalOpen } = useApp();
  const { t, localize } = useLanguage();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<Recipe | null>(null);

  const pickRandom = () => {
    if (recipes.length === 0) return;
    const pool = picked && recipes.length > 1 ? recipes.filter((r) => r.id !== picked.id) : recipes;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setPicked(next);
  };

  useEffect(() => {
    if (randomModalOpen && !picked && recipes.length > 0) {
      pickRandom();
    }
  }, [randomModalOpen, recipes]);

  if (!randomModalOpen || !picked) return null;

  const cuisine = CUISINE_MAP[picked.country];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#241E1A]/60 backdrop-blur-sm animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-label={t.randomModal.title}
    >
      <div className="bg-[#FDFBF7] border border-[#E2D6C3] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F6F0E6] border-b border-[#E2D6C3]">
          <div className="flex items-center gap-2">
            <Dices className="w-5 h-5 text-[#E06D3B]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#241E1A]">{t.randomModal.title}</h2>
              <p className="text-xs text-[#64584E]">{t.randomModal.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRandomModalOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] text-[#64584E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="relative h-56 rounded-2xl overflow-hidden mb-4">
            <img src={picked.image} alt={localize(picked.title)} className="w-full h-full object-cover" />
            <div className="absolute top-3 left-3 flex gap-2">
              {cuisine && (
                <span className="px-3 py-1 rounded-full bg-[#FDFBF7]/92 text-xs font-semibold text-[#241E1A]">
                  {cuisine.flag} {localize(cuisine.name)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#241E1A]/70 text-xs font-medium text-white">
                <Clock className="w-3.5 h-3.5" />
                {picked.totalTimeMinutes} {t.recipe.minutes}
              </span>
            </div>
          </div>

          <h3 className="font-display text-2xl font-semibold text-[#241E1A] mb-2">
            {localize(picked.title)}
          </h3>
          <p className="text-sm text-[#64584E] leading-relaxed mb-6">{localize(picked.description)}</p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={pickRandom}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-[#E2D6C3] bg-[#F6F0E6] hover:bg-[#EFE8DC] text-[#241E1A] font-semibold text-sm transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#E06D3B]" />
              <span>{t.randomModal.spinAgain}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRandomModalOpen(false);
                navigate(`/recipe/${picked.slug}`);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#E06D3B] hover:bg-[#C85A28] text-white font-semibold text-sm transition-colors shadow-md cursor-pointer"
            >
              <span>{t.randomModal.cookNow}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
