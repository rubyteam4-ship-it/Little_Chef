import React from 'react';
import { Flame } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { NutritionInfo } from '../../types';

export const NutritionPanel: React.FC<{ nutrition: NutritionInfo }> = ({ nutrition }) => {
  const { t } = useLanguage();
  const totalMacros = Math.max(1, nutrition.protein + nutrition.fat + nutrition.carbs);

  const items = [
    {
      label: t.recipe.protein,
      value: nutrition.protein,
      color: 'bg-[#5F7A61]',
      pct: Math.round((nutrition.protein / totalMacros) * 100),
    },
    {
      label: t.recipe.fat,
      value: nutrition.fat,
      color: 'bg-[#E06D3B]',
      pct: Math.round((nutrition.fat / totalMacros) * 100),
    },
    {
      label: t.recipe.carbs,
      value: nutrition.carbs,
      color: 'bg-[#D9A05B]',
      pct: Math.round((nutrition.carbs / totalMacros) * 100),
    },
  ];

  return (
    <div className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#E06D3B]" />
          <h3 className="font-display text-lg font-semibold text-[#241E1A]">
            {t.recipe.nutritionTitle}
          </h3>
        </div>
        <span className="text-xs font-medium text-[#64584E]">{t.recipe.perServing}</span>
      </div>

      <div className="flex items-baseline justify-between px-4 py-3 rounded-2xl bg-[#F6F0E6]">
        <span className="text-sm font-medium text-[#64584E]">{t.recipe.calories}</span>
        <span className="font-display text-2xl font-bold text-[#241E1A]">
          {nutrition.calories}{' '}
          <span className="text-xs font-sans font-semibold text-[#64584E]">{t.recipe.kcal}</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl bg-[#F6F0E6] p-3 text-center">
            <p className="text-[11px] font-medium text-[#64584E]">{item.label}</p>
            <p className="font-display text-lg font-bold text-[#241E1A] mt-0.5">
              {item.value}
              {t.recipe.grams}
            </p>
            <div className="w-full h-1.5 bg-[#E2D6C3] rounded-full overflow-hidden mt-2">
              <div className={`h-full ${item.color}`} style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
