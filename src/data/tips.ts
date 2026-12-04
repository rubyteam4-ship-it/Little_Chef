import type { CookingTip } from '../types';

export const COOKING_TIPS: CookingTip[] = [
  {
    id: 'tip-1',
    slug: 'blooming-whole-spices',
    category: 'spices',
    title: {
      en: 'Blooming Whole Spices in Warm Oil',
      ru: 'Раскрытие цельных специй в тёплом масле',
      uz: 'Butun ziravorlarni issiq yog‘da ochish siri',
    },
    summary: {
      en: 'Unlock deeper aroma in Uzbek plov, Indian chana masala, and Arabic stews in just 45 seconds.',
      ru: 'Раскройте глубокий аромат зиры, кардамона и кориандра всего за 45 секунд перед закладкой овощей.',
      uz: 'Zira, kardamon va kashnich urug‘larining haqiqiy hidini atigi 45 soniyada ochib bering.',
    },
    content: {
      en: 'Most essential flavor compounds in cumin (zira), coriander, fennel, and cardamom are fat-soluble, not water-soluble. Warm 2 tablespoons of neutral oil or ghee over medium-low heat, add whole spices, and swirl gently for 30 to 45 seconds until fragrant and softly crackling—never smoking. Immediately add onions or aromatics to cool the pan and lock those oils into your dish.',
      ru: 'Большинство ароматических соединений в зире, кориандре и кардамоне растворяются именно в жире, а не в воде. Разогрейте 2 столовые ложки масла на умеренном огне, всыпьте цельные специи и прогрейте 30–45 секунд до лёгкого потрескивания и яркого аромата. Сразу добавьте лук, чтобы остановить обжарку и запечатать вкус в основе блюда.',
      uz: 'Zira, kashnich va kardamondagi efir moylari suvda emas, yog‘da eriydi. O‘rtacha olovda 2 osh qoshiq yog‘ni qizdirib, butun ziravorlarni soling va 30–45 soniya xushbo‘y hid taralgunicha aralashtiring. Kuyib ketmasligi uchun darhol piyoz yoki sabzavotlarni qo‘shing.',
    },
    readTimeMinutes: 3,
    image: '/images/tips-spices.jpg',
  },
  {
    id: 'tip-2',
    slug: 'salt-in-layers',
    category: 'prep',
    title: {
      en: 'Seasoning in Layers Instead of at the End',
      ru: 'Солите слоями на каждом этапе готовки',
      uz: 'Tuzni oxirida emas, har bosqichda qo‘shish',
    },
    summary: {
      en: 'Why adding small pinches of salt at each stage creates balanced, restaurant-level depth.',
      ru: 'Почему небольшие щепотки соли на каждом этапе делают вкус объёмным и сбалансированным.',
      uz: 'Har bir bosqichda oz-ozdan tuz solish taomga chuqur va muvozanatli ta’m beradi.',
    },
    content: {
      en: 'Salting only at the table leaves the surface salty while the core of beans, vegetables, and grains tastes flat. Add a light pinch when sweating onions (to draw moisture and encourage caramelization), another when adding broth or tomatoes, and a final tasting adjustment off the heat with flaky sea salt or fresh lemon juice.',
      ru: 'Если солить только в конце, поверхность кажется солёной, а внутри овощи и крупы остаются пресными. Добавляйте щепотку соли при пассеровании лука, немного при добавлении бульона или томатов, и делайте финальную балансировку в конце — солью или каплей лимонного сока.',
      uz: 'Faqat oxirida tuz solinsa, sous sho‘r bo‘lib, sabzavot va donlarning ichi bemaza qoladi. Piyoz qovurilayotganda bir chimdim, bulyon quyilganda ozroq va oxirida ta’mni tekshirib tuz yoki limon sharbati bilan yakunlang.',
    },
    readTimeMinutes: 4,
    image: '/images/tips-knife.jpg',
  },
  {
    id: 'tip-3',
    slug: 'knife-grip-julienne',
    category: 'knife-skills',
    title: {
      en: 'The Pinch Grip & Uniform Vegetable Cuts',
      ru: 'Поварской хват ножа и ровная нарезка',
      uz: 'Oshpazcha pichoq tutish va bir xil to‘g‘rash',
    },
    summary: {
      en: 'Cut carrots for plov and zucchini for ratatouille evenly so every piece finishes cooking together.',
      ru: 'Нарезайте морковь для плова и овощи для рататуя одинаковыми кусочками для равномерной готовности.',
      uz: 'Osh uchun sabzi va ratatuy uchun sabzavotlarni bir xil qilib to‘g‘rashning oson usuli.',
    },
    content: {
      en: 'Hold the knife blade just ahead of the bolster between your thumb and curled index finger—the pinch grip gives you far more control than gripping only the handle. Curl the fingertips of your guiding hand into a "claw" so your knuckles guide the flat side of the blade safely.',
      ru: 'Обхватите основание лезвия большим и согнутым указательным пальцем прямо перед рукоятью — такой хват даёт полный контроль. Пальцы второй руки подогните внутрь («кошачья лапка»), чтобы лезвие скользило по костяшкам безопасно и ровно.',
      uz: 'Pichoq dastasining bosh qismini bosh va ko‘rsatkich barmoq bilan siqib ushlang — bu nazoratni oshiradi. Ikkinchi qo‘l barmoqlarini ichkariga bukib, xavfsiz va bir tekis to‘g‘rang.',
    },
    readTimeMinutes: 3,
    image: '/images/tips-knife.jpg',
  },
  {
    id: 'tip-4',
    slug: 'acid-brightens-rich-dishes',
    category: 'spices',
    title: {
      en: 'Balancing Richness with Bright Acidity',
      ru: 'Баланс насыщенности с помощью кислинки',
      uz: 'Yog‘li va quyuq taomlarni nordonlik bilan muvozanatlash',
    },
    summary: {
      en: 'When a soup or stew feels heavy, a squeeze of lemon, sumac, or black vinegar wakes up every flavor.',
      ru: 'Если суп или рагу кажутся тяжёлыми, капля лимона, сумах или рисовый уксус мгновенно оживят вкус.',
      uz: 'Sho‘rva yoki dimlama og‘ir tuyulsa, limon sharbati, sumax yoki sirka darhol ta’mni uyg‘otadi.',
    },
    content: {
      en: 'Before reaching for extra salt when a dish tastes flat, test a small spoonful with a drop of fresh lime juice, pomegranate molasses, or Chinkiang black vinegar. Acidity lifts earthy legumes, creamy sauces, and slow-braised meats without masking their warmth.',
      ru: 'Прежде чем досаливать готовое блюдо, попробуйте добавить в ложку каплю свежего сока лайма, гранатового соуса или чёрного рисового уксуса. Кислинка подчёркивает вкус бобовых, сливочных соусов и томлёного мяса.',
      uz: 'Taom bemaza tuyulsa, darhol tuz solishdan oldin bir qoshiqqa limon sharbati, anor siropi yoki qora sirka tomizib ko‘ring. Nordonlik dukkaklilar va qaymoqli souslar ta’mini yorqinlashtiradi.',
    },
    readTimeMinutes: 3,
    image: '/images/fattoush.jpg',
  },
  {
    id: 'tip-5',
    slug: 'crispy-galette-pastry',
    category: 'baking',
    title: {
      en: 'Cold Butter & Chilled Dough for Flaky Crusts',
      ru: 'Холодное масло — секрет слоёного теста',
      uz: 'Qarsildoq xamir uchun sovuq sariyog‘ siri',
    },
    summary: {
      en: 'Keep butter pea-sized and chill before baking for golden, shattering galette and tart crusts.',
      ru: 'Оставляйте кусочки масла размером с горошину и охлаждайте тесто перед духовкой для хрустящей корочки.',
      uz: 'Oltinrang va qarsildoq galet xamiri uchun sariyog‘ni sovuq holda saqlash usullari.',
    },
    content: {
      en: 'Flaky pastry happens when tiny pockets of cold butter melt inside a hot oven, releasing steam that lifts the dough into crisp layers. Chill your folded galette for 15 minutes in the freezer right before sliding it onto a preheated baking sheet.',
      ru: 'Слоистость появляется, когда холодные кусочки масла в горячей духовке выделяют пар и приподнимают тонкие слои теста. Охладите сформированную галету 15 минут в морозилке перед выпечкой на разогретом противне.',
      uz: 'Qatlamli qarsildoqlik sovuq sariyog‘ bo‘lakchalari issiq pechda bug‘ chiqarishi natijasida hosil bo‘ladi. Pishirishdan oldin galetni 15 daqiqa muzlatgichda ushlab turing.',
    },
    readTimeMinutes: 4,
    image: '/images/galette.jpg',
  },
  {
    id: 'tip-6',
    slug: 'global-pantry-essentials',
    category: 'pantry',
    title: {
      en: '10 Global Pantry Staples That Transform Weeknights',
      ru: '10 продуктов мировой кладовой для быстрых ужинов',
      uz: 'Tezkor kechki ovqatlar uchun 10 ta asosiy mahsulot',
    },
    summary: {
      en: 'Stock miso paste, cumin, tahini, chickpeas, and jasmine rice to unlock 12 cuisines any evening.',
      ru: 'Мисо-паста, зира, нут, кунжутное масло и сумах откроют двери в 12 кухонь мира в любой вечер.',
      uz: 'Miso pastasi, zira, no‘xat, kunjut moyi va sumax bilan istalgan oqshom 12 ta oshxonadan taom tayyorlang.',
    },
    content: {
      en: 'Building a versatile international pantry does not require specialty shelves. Keep white miso, toasted sesame oil, whole cumin (zira), sumac, canned chickpeas, San Marzano tomatoes, red lentils, coconut milk, pomegranate molasses, and arborio or basmati rice on hand—each keeps for months and turns simple vegetables into a memorable meal.',
      ru: 'Универсальная международная кладовая не требует редких деликатесов. Держите под рукой белое мисо, кунжутное масло, зиру, сумах, нут, красную чечевицу, томаты в собственном соку, гранатовый соус и хороший рис — с ними любой ужин превратится в гастрономическое путешествие.',
      uz: 'Xalqaro oshxona javonini yig‘ish juda oson: oq miso, kunjut moyi, butun zira, sumax, no‘xat, qizil yasmiq, konserva pomidor, anor siropi va yaxshi guruch har qanday oddiy kechki ovqatni bayramga aylantiradi.',
    },
    readTimeMinutes: 5,
    image: '/images/tips-spices.jpg',
  },
];
