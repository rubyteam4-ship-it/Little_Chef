import { pickLocalized } from '../i18n';
import type { Language, Recipe } from '../types';

export interface AiChefReply {
  message: string;
  suggestedRecipes: Recipe[];
}

const SUBSTITUTIONS: Array<{
  keywords: string[];
  reply: Record<Language, string>;
}> = [
  {
    keywords: ['mascarpone', 'маскарпоне', 'maskarpone'],
    reply: {
      en: 'For mascarpone in Tiramisu, blend 250g softened cream cheese + 60ml heavy whipping cream + 2 tbsp sour cream (or Greek yogurt) until silky smooth.',
      ru: 'Вместо маскарпоне для тирамису взбейте 250 г сливочного сыра с 60 мл жирных сливок и 2 ст.л. сметаны до гладкости.',
      uz: 'Tiramisuda maskarpone o‘rniga 250 g tvorogli pishloq, 60 ml qaymoq va 2 osh qoshiq smetanani silliq bo‘lguncha ko‘pirtiring.',
    },
  },
  {
    keywords: ['sulguni', 'сулугуни', 'suluguni', 'feta', 'фета'],
    reply: {
      en: 'If you cannot find Georgian Sulguni for Khachapuri, use a 2:1 blend of low-moisture shredded mozzarella and crumbled feta for the ideal stretchy, savory melt.',
      ru: 'Если нет сулугуни для хачапури, смешайте моцареллу для пиццы и фету в пропорции 2:1 — получится идеальная тягучая сырная начинка.',
      uz: 'Xachapuri uchun suluguni topilmasa, 2:1 nisbatda motsarella va feta pishlog‘ini aralashtiring — ajoyib cho‘ziluvchan ta’m beradi.',
    },
  },
  {
    keywords: ['mirin', 'miso', 'мисо', 'yuzu', 'юдзу'],
    reply: {
      en: 'Out of Yuzu? Mix equal parts fresh lime juice and grapefruit (or Meyer lemon) juice with a pinch of grated orange zest for that bright floral citrus note!',
      ru: 'Нет юдзу? Смешайте в равных долях сок лайма и грейпфрута с щепоткой цедры апельсина — получится яркий цветочный цитрусовый аромат!',
      uz: 'Yuzu topilmasa, teng miqdorda laym va greypfrut sharbatiga ozgina apelsin qirindisini qo‘shing — xuddi shunday xushbo‘y sitrus ta’mini beradi!',
    },
  },
  {
    keywords: ['butter', 'dairy', 'сливки', 'молоко', 'масло', 'vegan', 'веган'],
    reply: {
      en: 'Great plant-based swaps: use cold coconut cream or cashew cream for dairy heavy cream, nutritional yeast + olive oil for parmesan, and chilled vegan butter for flaky galettes.',
      ru: 'Отличные растительные замены: кокосовые или кешью-сливки вместо обычных сливок, пищевые дрожжи с оливковым маслом вместо пармезана и растительное масло для галеты.',
      uz: 'Ajoyib o‘simlik o‘rnini bosuvchilar: qaymoq o‘rniga kokos yoki keshyu qaymog‘i, parmezan o‘rniga ozuqaviy xamirturush va zaytun moyi.',
    },
  },
];

export function askAiChef(query: string, recipes: Recipe[], lang: Language): AiChefReply {
  const q = query.toLowerCase().trim();

  // Check ingredient substitution knowledge first
  for (const sub of SUBSTITUTIONS) {
    if (sub.keywords.some((kw) => q.includes(kw))) {
      const matched = recipes.filter((r) =>
        r.ingredients.some((i) =>
          sub.keywords.some((kw) => pickLocalized(i.name, lang).toLowerCase().includes(kw) || i.name.en.toLowerCase().includes(kw))
        )
      );
      return {
        message: sub.reply[lang],
        suggestedRecipes: matched.slice(0, 3),
      };
    }
  }

  // Time constraint detection ("20", "30", "quick", "быстр", "tez")
  const wantsQuick = /quick|fast|15|20|30|быстр|минут|tez|daqiqa/.test(q);
  const wantsVegan = /vegan|plant|веган|пост|раститель/.test(q);
  const wantsVegetarian = /vegetarian|вегетариан/.test(q);
  const wantsDessert = /dessert|sweet|cake|десерт|сладк|shirin/.test(q);
  const wantsSoup = /soup|broth|ramen|суп|бульон|sho‘rva|shorva/.test(q);
  const wantsDrink = /drink|tea|smoothie|напит|чай|ichimlik/.test(q);

  // Score recipes against words in query
  const tokens = q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const scored = recipes
    .map((recipe) => {
      let score = 0;
      const haystack = [
        recipe.title.en,
        recipe.title.ru,
        recipe.title.uz,
        recipe.description.en,
        recipe.description.ru,
        recipe.description.uz,
        recipe.country,
        recipe.category,
        ...recipe.tags,
        ...recipe.ingredients.flatMap((i) => [i.name.en, i.name.ru, i.name.uz]),
      ]
        .join(' ')
        .toLowerCase();

      for (const tok of tokens) {
        if (haystack.includes(tok)) score += 3;
      }
      if (wantsQuick && recipe.totalTimeMinutes <= 30) score += 4;
      if (wantsVegan && recipe.isVegan) score += 5;
      if (wantsVegetarian && recipe.isVegetarian) score += 4;
      if (wantsDessert && recipe.category === 'desserts') score += 5;
      if (wantsSoup && recipe.category === 'first-courses') score += 5;
      if (wantsDrink && recipe.category === 'drinks') score += 5;

      return { recipe, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.recipe.rating - a.recipe.rating);

  const suggested = scored.slice(0, 3).map((s) => s.recipe);

  if (suggested.length > 0) {
    const names = suggested.map((r) => pickLocalized(r.title, lang)).join(', ');
    const messageByLang: Record<Language, string> = {
      en: `Here are my top picks from the Little_Chef kitchen for you: ${names}. Click any card below to scale servings, start the cooking timer, or add ingredients straight to your shopping list!`,
      ru: `Вот лучшие идеи с кухни Little_Chef по вашему запросу: ${names}. Откройте любой рецепт ниже, чтобы пересчитать порции или запустить таймер!`,
      uz: `Little_Chef oshxonasidan siz uchun eng mos retseptlar: ${names}. Porsiyani hisoblash va taymerni ishga tushirish uchun istalgan retseptni oching!`,
    };
    return { message: messageByLang[lang], suggestedRecipes: suggested };
  }

  // Fallback warm recommendation
  const fallback = recipes.filter((r) => r.isPopular).slice(0, 3);
  const fallbackMsg: Record<Language, string> = {
    en: "I'd love to help you cook something memorable! Try asking about ingredients in your fridge (like chickpeas, tomatoes, tofu, or rice), quick 20-minute meals, or ingredient substitutions. Meanwhile, here are three crowd favorites:",
    ru: 'С радостью помогу! Спросите о продуктах из холодильника (например: нут, томаты, тофу, рис), быстрых ужинах за 20 минут или заменах ингредиентов. А пока вот три хита:',
    uz: 'Mamnuniyat bilan yordam beraman! Muzlatgichdagi mahsulotlar (masalan: no‘xat, pomidor, tofu, guruch), 20 daqiqalik taomlar yoki o‘rinbosarlar haqida so‘rang. Hozircha uchta mashhur taom:',
  };
  return { message: fallbackMsg[lang], suggestedRecipes: fallback };
}
