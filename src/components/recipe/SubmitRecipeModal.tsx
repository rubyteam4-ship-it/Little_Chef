import React, { useState } from 'react';
import { ChefHat, X } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { CUISINES } from '../../data/cuisines';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import type { CountrySlug, Difficulty, Ingredient, Recipe, RecipeStep } from '../../types';

interface SubmitRecipeModalProps {
  open: boolean;
  onClose: () => void;
  source?: 'web' | 'telegram' | 'miniapp';
}

export const SubmitRecipeModal: React.FC<SubmitRecipeModalProps> = ({
  open,
  onClose,
  source = 'web',
}) => {
  const { submitUserRecipe } = useApp();
  const { user } = useAuth();
  const { localize, t } = useLanguage();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [country, setCountry] = useState<CountrySlug>('uzbek');
  const [category, setCategory] = useState<Recipe['category']>('main-courses');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [prepTime, setPrepTime] = useState(15);
  const [cookTime, setCookTime] = useState(25);
  const [servings, setServings] = useState(4);
  const [imageUrl, setImageUrl] = useState('');
  const [isVegan, setIsVegan] = useState(false);
  const [isVegetarian, setIsVegetarian] = useState(false);
  const [calories, setCalories] = useState(380);
  const [protein, setProtein] = useState(15);
  const [fat, setFat] = useState(12);
  const [carbs, setCarbs] = useState(48);
  const [ingredientsText, setIngredientsText] = useState(
    '300 | g | Basmati Rice\n2 | pcs | Ripe Tomatoes\n1 | tbsp | Olive Oil'
  );
  const [stepsText, setStepsText] = useState(
    'Prep and wash all fresh ingredients thoroughly.\nCook aromatics over medium heat until fragrant, then simmer until tender.'
  );

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user) return;

    const parsedIngredients: Ingredient[] = ingredientsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split('|').map((s) => s.trim());
        const qty = parts.length >= 3 ? Number(parts[0]) || 1 : 1;
        const unit = parts.length >= 3 ? parts[1] : 'pcs';
        const name = parts.length >= 3 ? parts.slice(2).join(' ') : line;
        return {
          id: `user-ing-${Date.now()}-${idx}`,
          name: { en: name, ru: name, uz: name },
          quantity: qty,
          unit: { en: unit, ru: unit, uz: unit },
          aisle: 'pantry',
        };
      });

    const parsedSteps: RecipeStep[] = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => ({
        stepNumber: idx + 1,
        title: {
          en: `Step ${idx + 1}`,
          ru: `Шаг ${idx + 1}`,
          uz: `${idx + 1}-bosqich`,
        },
        instruction: { en: line, ru: line, uz: line },
      }));

    const cleanSlug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-4);

    const fallbackImage = '/images/hero-table.jpg';
    const newRecipe: Recipe = {
      id: `user-rec-${Date.now()}`,
      slug: cleanSlug,
      title: { en: title.trim(), ru: title.trim(), uz: title.trim() },
      description: {
        en: description.trim() || title.trim(),
        ru: description.trim() || title.trim(),
        uz: description.trim() || title.trim(),
      },
      country,
      category,
      isVegan,
      isVegetarian: isVegan || isVegetarian,
      prepTimeMinutes: Number(prepTime) || 10,
      cookTimeMinutes: Number(cookTime) || 20,
      totalTimeMinutes: (Number(prepTime) || 10) + (Number(cookTime) || 20),
      difficulty,
      servings: Number(servings) || 4,
      image: imageUrl.trim() || fallbackImage,
      galleryImages: [imageUrl.trim() || fallbackImage],
      ingredients: parsedIngredients,
      steps: parsedSteps,
      nutrition: {
        calories: Number(calories) || 350,
        protein: Number(protein) || 12,
        fat: Number(fat) || 10,
        carbs: Number(carbs) || 45,
      },
      rating: 5.0,
      reviewCount: 1,
      tags: ['community', country, category],
      authorId: user.id,
      authorName: user.fullName,
      createdAt: new Date().toISOString(),
    };

    await submitUserRecipe(newRecipe, source);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#241E1A]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FDFBF7] border border-[#E2D6C3] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#F6F0E6] border-b border-[#E2D6C3]">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-[#E06D3B]" />
            <h2 className="font-display text-xl font-bold text-[#241E1A]">{t.submitModal.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.recipeTitle} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.description}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.country}
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value as CountrySlug)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              >
                {CUISINES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.flag} {localize(c.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.category}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Recipe['category'])}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              >
                {CATEGORIES.filter((c) => c.slug !== 'vegan' && c.slug !== 'vegetarian').map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {localize(cat.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.difficulty}
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              >
                <option value="easy">{t.recipe.difficulties.easy}</option>
                <option value="medium">{t.recipe.difficulties.medium}</option>
                <option value="hard">{t.recipe.difficulties.hard}</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.prepTime}
                </label>
                <input
                  type="number"
                  min={0}
                  value={prepTime}
                  onChange={(e) => setPrepTime(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.cookTime}
                </label>
                <input
                  type="number"
                  min={0}
                  value={cookTime}
                  onChange={(e) => setCookTime(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.servings}
                </label>
                <input
                  type="number"
                  min={1}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-6 py-1">
              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVegan}
                  onChange={(e) => setIsVegan(e.target.checked)}
                  className="w-4 h-4 accent-[#5F7A61]"
                />
                <span>{t.submitModal.vegan}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVegetarian || isVegan}
                  onChange={(e) => setIsVegetarian(e.target.checked)}
                  className="w-4 h-4 accent-[#5F7A61]"
                />
                <span>{t.submitModal.vegetarian}</span>
              </label>
            </div>

            <div className="sm:col-span-2 grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.calories}
                </label>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.protein}
                </label>
                <input
                  type="number"
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.fat}
                </label>
                <input
                  type="number"
                  value={fat}
                  onChange={(e) => setFat(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64584E] mb-1">
                  {t.submitModal.carbs}
                </label>
                <input
                  type="number"
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.imageUrl}
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.ingredientsLabel}
              </label>
              <textarea
                rows={4}
                required
                value={ingredientsText}
                onChange={(e) => setIngredientsText(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#64584E] mb-1">
                {t.submitModal.stepsLabel}
              </label>
              <textarea
                rows={4}
                required
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-[#EFE8DC] text-sm font-semibold text-[#241E1A] cursor-pointer"
            >
              {t.submitModal.cancel}
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold cursor-pointer"
            >
              {t.submitModal.publishBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
