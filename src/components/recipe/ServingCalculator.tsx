import React from 'react';
import { Minus, Plus, RotateCcw, Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ServingCalculatorProps {
  defaultServings: number;
  servings: number;
  onChange: (next: number) => void;
}

export const ServingCalculator: React.FC<ServingCalculatorProps> = ({
  defaultServings,
  servings,
  onChange,
}) => {
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl bg-[#EFE8DC] border border-[#E2D6C3] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#241E1A]">
          <Users className="w-4 h-4 text-[#E06D3B]" />
          <span>{t.recipe.adjustServings}</span>
        </div>
        {servings !== defaultServings && (
          <button
            type="button"
            onClick={() => onChange(defaultServings)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#E06D3B] hover:text-[#C85A28] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t.recipe.resetServings}</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(Math.max(1, servings - 1))}
            aria-label="Decrease servings"
            className="w-9 h-9 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] flex items-center justify-center text-[#241E1A] cursor-pointer transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="px-4 py-1.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] min-w-[92px] text-center">
            <span className="font-display text-xl font-bold text-[#241E1A]">{servings}</span>{' '}
            <span className="text-xs text-[#64584E]">{t.recipe.servings.toLowerCase()}</span>
          </div>

          <button
            type="button"
            onClick={() => onChange(Math.min(24, servings + 1))}
            aria-label="Increase servings"
            className="w-9 h-9 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] flex items-center justify-center text-[#241E1A] cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          {[1, 2, 4, 6, 8].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`w-8 h-8 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                servings === preset
                  ? 'bg-[#241E1A] text-white'
                  : 'bg-[#FDFBF7] text-[#64584E] hover:bg-[#E06D3B] hover:text-white border border-[#E2D6C3]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
