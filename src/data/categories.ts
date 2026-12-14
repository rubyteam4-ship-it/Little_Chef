import type { CategoryInfo } from '../types/index.ts';

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: 'first-courses',
    name: { en: 'First Courses', ru: 'Первые блюда', uz: 'Birinchi taomlar' },
    description: {
      en: 'Warming broths, velvety soups, and soulful bowls from around the globe.',
      ru: 'Согревающие бульоны, бархатные супы и сытные чаши со всего мира.',
      uz: 'Dunyo bo‘ylab iliq sho‘rvalar, mayin krem-sho‘rvalar va to‘yimli kosalar.',
    },
    image: '/images/ramen.jpg',
    iconName: 'Soup',
  },
  {
    slug: 'main-courses',
    name: { en: 'Main Courses', ru: 'Основные блюда', uz: 'Asosiy taomlar' },
    description: {
      en: 'Centerpiece dishes crafted for weeknight dinners and weekend feasts.',
      ru: 'Главные блюда для уютных ужинов и праздничного стола.',
      uz: 'Kundalik kechki ovqat va bayram dasturxonlari uchun asosiy taomlar.',
    },
    image: '/images/plov.jpg',
    iconName: 'UtensilsCrossed',
  },
  {
    slug: 'salads',
    name: { en: 'Salads', ru: 'Салаты', uz: 'Salatlar' },
    description: {
      en: 'Crisp garden greens, bright herb dressings, and vibrant textures.',
      ru: 'Свежие овощи, ароматные заправки с зеленью и яркие текстуры.',
      uz: 'Barra sabzavotlar, xushbo‘y ko‘katli souslar va yorqin ta’mlar.',
    },
    image: '/images/fattoush.jpg',
    iconName: 'Salad',
  },
  {
    slug: 'desserts',
    name: { en: 'Desserts', ru: 'Десерты', uz: 'Shirinliklar' },
    description: {
      en: 'Silky custards, crisp pastries, and timeless sweet finales.',
      ru: 'Нежные кремы, хрустящая выпечка и изысканные десерты.',
      uz: 'Mayin kremlar, qarsildoq pishiriqlar va nafis shirin yakunlar.',
    },
    image: '/images/tiramisu.jpg',
    iconName: 'CakeSlice',
  },
  {
    slug: 'drinks',
    name: { en: 'Drinks', ru: 'Напитки', uz: 'Ichimliklar' },
    description: {
      en: 'Botanical infusions, creamy lassis, and sparkling citrus refreshers.',
      ru: 'Ботанические лимонады, сливочный ласси и освежающие напитки.',
      uz: 'O‘simlik ichimliklari, mayin lassi va sitrusli salqin ichimliklar.',
    },
    image: '/images/matcha-cooler.jpg',
    iconName: 'CupSoda',
  },
  {
    slug: 'vegan',
    name: { en: 'Vegan Cuisine', ru: 'Веганская кухня', uz: 'Vegan taomlar' },
    description: {
      en: '100% plant-powered recipes bursting with spices, herbs, and color.',
      ru: '100% растительные рецепты, полные специй, трав и ярких красок.',
      uz: '100% o‘simlik asosidagi ziravorli va foydali retseptlar.',
    },
    image: '/images/ratatouille.jpg',
    iconName: 'Sprout',
  },
  {
    slug: 'vegetarian',
    name: { en: 'Vegetarian Cuisine', ru: 'Вегетарианская кухня', uz: 'Vegetarian taomlar' },
    description: {
      en: 'Wholesome meat-free dishes celebrating cheese, eggs, grains, and produce.',
      ru: 'Питательные блюда без мяса с овощами, сыром и злаками.',
      uz: 'Go‘shtsiz, pishloq, don va sabzavotlarga boy to‘yimli taomlar.',
    },
    image: '/images/khachapuri.jpg',
    iconName: 'Leaf',
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
);
