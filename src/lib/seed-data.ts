import type { AppSettings, DuaCategory, DuaSourceType } from "./types";

export interface SeedDua {
  id: string;
  category: DuaCategory;
  source_type: DuaSourceType;
  title: string;
  text_ar: string;
  reference: string;
  is_daily_eligible: boolean;
  sort_order: number;
}

export interface SeedMessage {
  id: string;
  text_ar: string;
  subtitle_ar: string;
  sort_order: number;
}

export interface SeedNotificationTemplate {
  id: string;
  title_ar: string;
  body_ar: string;
  target_url: string;
  sort_order: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  welcome_title: "السلام عليكم ورحمة الله وبركاته",
  welcome_body:
    "أهلاً بك في مساحة من الخير، اجعل لك اليوم نصيبًا من القرآن والدعاء، وشاركنا الأجر والثواب بإذن الله.",
  dedication_text:
    "اللهم اجعل كل حرف يُقرأ هنا نورًا ورحمةً في قبر ماما حليمة.",
  slogan_text: "كل آية تقرأها، وكل دعوة ترفعها، لعلها تكون نورًا ورحمة.",
  default_reminder_time: "21:00",
  timezone: "Africa/Cairo",
  auto_create_next_khatma: true,
  announcement_text: "",
};

/**
 * Curated authentic Duas:
 * - Quranic verses match verified Uthmani/standard Arabic wording verbatim.
 * - Hadith supplications cite verified collections (Bukhari, Muslim, Abu Dawud, Tirmidhi, Ibn Majah, Nasai).
 * - General supplications are explicitly marked `source_type: "dua"` and never attributed as Hadith.
 */
export const SEED_DUAS: SeedDua[] = [
  // ---- أدعية للمتوفى (Daily eligible rotation for Mama Halima) ----
  {
    id: "dua-deceased-1",
    category: "deceased",
    source_type: "hadith",
    title: "دعاء المغفرة وإكرام النُّزل",
    text_ar:
      "اللَّهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا، وَعَافِهَا وَاعْفُ عَنْهَا، وَأَكْرِمْ نُزُلَهَا، وَوَسِّعْ مُدْخَلَهَا، وَاغْسِلْهَا بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهَا مِنَ الْخَطَايَا كَمَا نَقَّيْتَ الثَّوْبَ الْأَبْيَضَ مِنَ الدَّنَسِ، وَأَبْدِلْهَا دَارًا خَيْرًا مِنْ دَارِهَا، وَأَهْلًا خَيْرًا مِنْ أَهْلِهَا، وَأَدْخِلْهَا الْجَنَّةَ، وَأَعِذْهَا مِنْ عَذَابِ الْقَبْرِ وَعَذَابِ النَّارِ.",
    reference: "صحيح مسلم (963) — الأصل بلفظ المذكر والدعاء بصيغة المؤنث للمتوفاة جائز",
    is_daily_eligible: true,
    sort_order: 1,
  },
  {
    id: "dua-deceased-2",
    category: "deceased",
    source_type: "dua",
    title: "دعاء النور والسكينة في القبر",
    text_ar:
      "اللهم اغفر لماما حليمة وارحمها، وعافها واعفُ عنها، وأكرم نُزلها، ووسّع مُدخلها، واجعل قبرها نورًا وراحةً وسكينةً، واجمعنا بها في جنات النعيم.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 2,
  },
  {
    id: "dua-deceased-3",
    category: "deceased",
    source_type: "hadith",
    title: "دعاء رفع الدرجة والفسحة في القبر",
    text_ar:
      "اللَّهُمَّ اغْفِرْ لَهَا وَارْفَعْ دَرَجَتَهَا فِي الْمَهْدِيِّينَ، وَاخْلُفْهَا فِي عَقِبِهَا فِي الْغَابِرِينَ، وَاغْفِرْ لَنَا وَلَهَا يَا رَبَّ الْعَالَمِينَ، وَافْسَحْ لَهَا فِي قَبْرِهَا وَنَوِّرْ لَهَا فِيهِ.",
    reference: "صحيح مسلم (920) — بلفظ المؤنث للمتوفاة",
    is_daily_eligible: true,
    sort_order: 3,
  },
  {
    id: "dua-deceased-4",
    category: "deceased",
    source_type: "hadith",
    title: "دعاء الوقاية من فتنة القبر",
    text_ar:
      "اللَّهُمَّ إِنَّ حَلِيمَةَ فِي ذِمَّتِكَ وَحَبْلِ جِوَارِكَ، فَقِهَا مِنْ فِتْنَةِ الْقَبْرِ وَعَذَابِ النَّارِ، وَأَنْتَ أَهْلُ الْوَفَاءِ وَالْحَقِّ، فَاغْفِرْ لَهَا وَارْحَمْهَا، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ.",
    reference: "سنن أبي داود (3202) وابن ماجه (1499) — صحيح",
    is_daily_eligible: true,
    sort_order: 4,
  },
  {
    id: "dua-deceased-5",
    category: "deceased",
    source_type: "hadith",
    title: "دعاء لأحيائنا وأمواتنا",
    text_ar:
      "اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَشَاهِدِنَا وَغَائِبِنَا، وَصَغِيرِنَا وَكَبِيرِنَا، وَذَكَرِنَا وَأُنْثَانَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ، وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ.",
    reference: "سنن أبي داود (3201) والترمذي (1024) — صحيح",
    is_daily_eligible: true,
    sort_order: 5,
  },
  {
    id: "dua-deceased-6",
    category: "deceased",
    source_type: "dua",
    title: "روضة من رياض الجنة",
    text_ar:
      "اللهم اجعل قبر ماما حليمة روضةً من رياض الجنة، ولا تجعله حفرةً من حفر النار، وأنزل عليها من سحائب رحمتك ورضوانك، واجعلها في مقعد صدق عند مليك مقتدر.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 6,
  },
  {
    id: "dua-deceased-7",
    category: "deceased",
    source_type: "dua",
    title: "الفردوس الأعلى والرحمة الواسعة",
    text_ar:
      "اللهم ارزق ماما حليمة الفردوس الأعلى من الجنة بغير حساب ولا سابقة عذاب، وتجاوز عن سيئاتها، وضاعف حسناتها، واجعل كل دعوة صادقة وصدقة جارية نورًا لها في قبرها.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 7,
  },
  {
    id: "dua-deceased-8",
    category: "deceased",
    source_type: "dua",
    title: "تيسير الحساب وتثبيت الأقدام",
    text_ar:
      "اللهم يمّن كتابها، ويسّر حسابها، وثقّل بالحسنات ميزانها، وثبّت على الصراط أقدامها، وأسكنها أعلى الجنات بجودك وكرمك يا أرحم الراحمين.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 8,
  },
  {
    id: "dua-deceased-9",
    category: "deceased",
    source_type: "dua",
    title: "أُنس القبر وطمأنينة الروح",
    text_ar:
      "اللهم آنس وحدتها، وآنس وحشتها، وآنس غربتها، وارحمها رحمةً تغنيها بها عن رحمة من سواك، واجعل القرآن العظيم أنيسًا لها وشفيعًا ونورًا.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 9,
  },
  {
    id: "dua-deceased-10",
    category: "deceased",
    source_type: "dua",
    title: "كفارة ورفعة في الدرجات",
    text_ar:
      "اللهم اجعل ما ألمّ بها من تعب أو مرض كفارةً لذنوبها، ورفعةً لدرجاتها، وأبدلها دارًا طيبةً ونعيمًا مقيمًا لا يزول، واجمعنا بها في رحمتك.",
    reference: "دعاء عام للمتوفى",
    is_daily_eligible: true,
    sort_order: 10,
  },

  // ---- دعاء المغفرة والرحمة ----
  {
    id: "dua-forgiveness-1",
    category: "forgiveness",
    source_type: "hadith",
    title: "سيد الاستغفار",
    text_ar:
      "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",
    reference: "صحيح البخاري (6306)",
    is_daily_eligible: false,
    sort_order: 1,
  },
  {
    id: "dua-forgiveness-2",
    category: "forgiveness",
    source_type: "hadith",
    title: "دعاء المغفرة والرحمة",
    text_ar:
      "اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ.",
    reference: "صحيح البخاري (834) وصحيح مسلم (2705)",
    is_daily_eligible: false,
    sort_order: 2,
  },
  {
    id: "dua-forgiveness-3",
    category: "forgiveness",
    source_type: "hadith",
    title: "سؤال العفو",
    text_ar: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي.",
    reference: "سنن الترمذي (3513) — صحيح",
    is_daily_eligible: false,
    sort_order: 3,
  },
  {
    id: "dua-forgiveness-4",
    category: "forgiveness",
    source_type: "hadith",
    title: "طلب التوبة والمغفرة",
    text_ar: "رَبِّ اغْفِرْ لِي، وَتُبْ عَلَيَّ، إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ.",
    reference: "سنن أبي داود (1516) — صحيح",
    is_daily_eligible: false,
    sort_order: 4,
  },
  {
    id: "dua-forgiveness-5",
    category: "forgiveness",
    source_type: "hadith",
    title: "مغفرة الخطأ والعمد",
    text_ar:
      "اللَّهُمَّ اغْفِرْ لِي خَطِيئَتِي وَجَهْلِي، وَإِسْرَافِي فِي أَمْرِي، وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي، اللَّهُمَّ اغْفِرْ لِي جِدِّي وَهَزْلِي، وَخَطَئِي وَعَمْدِي، وَكُلُّ ذَلِكَ عِنْدِي.",
    reference: "صحيح البخاري (6398) وصحيح مسلم (2719)",
    is_daily_eligible: false,
    sort_order: 5,
  },

  // ---- أذكار الصباح والمساء ----
  {
    id: "dua-adhkar-1",
    category: "adhkar",
    source_type: "hadith",
    title: "إصباح الملك لله وإمساؤه",
    text_ar:
      "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.",
    reference: "صحيح مسلم (2723) — يُقال في المساء: أمسينا وأمسى الملك لله",
    is_daily_eligible: false,
    sort_order: 1,
  },
  {
    id: "dua-adhkar-2",
    category: "adhkar",
    source_type: "hadith",
    title: "ذكر الصباح والمساء",
    text_ar:
      "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.",
    reference: "سنن أبي داود (5068) والترمذي (3391) — صحيح؛ وفي المساء: وإليك المصير",
    is_daily_eligible: false,
    sort_order: 2,
  },
  {
    id: "dua-adhkar-3",
    category: "adhkar",
    source_type: "hadith",
    title: "ذكر الحفظ والسلامة",
    text_ar:
      "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.",
    reference: "سنن أبي داود (5088) والترمذي (3388) — صحيح (ثلاث مرات)",
    is_daily_eligible: false,
    sort_order: 3,
  },
  {
    id: "dua-adhkar-4",
    category: "adhkar",
    source_type: "hadith",
    title: "الرضا بالله والإسلام ومحمد ﷺ",
    text_ar: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.",
    reference: "سنن أبي داود (5072) — حسن صحيح (ثلاث مرات)",
    is_daily_eligible: false,
    sort_order: 4,
  },
  {
    id: "dua-adhkar-5",
    category: "adhkar",
    source_type: "hadith",
    title: "الاستغاثة بالحي القيوم",
    text_ar:
      "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.",
    reference: "سنن النسائي في عمل اليوم والليلة (575) — حسن",
    is_daily_eligible: false,
    sort_order: 5,
  },
  {
    id: "dua-adhkar-6",
    category: "adhkar",
    source_type: "hadith",
    title: "التسبيح والتحميد",
    text_ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",
    reference: "صحيح مسلم (2692) — مائة مرة صباحًا ومساءً",
    is_daily_eligible: false,
    sort_order: 6,
  },

  // ---- أدعية قرآنية ----
  {
    id: "dua-quran-1",
    category: "quranic",
    source_type: "quran",
    title: "حسنة الدنيا والآخرة",
    text_ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    reference: "سورة البقرة: 201",
    is_daily_eligible: false,
    sort_order: 1,
  },
  {
    id: "dua-quran-2",
    category: "quranic",
    source_type: "quran",
    title: "المغفرة لمن سبقونا بالإيمان",
    text_ar:
      "رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَّحِيمٌ",
    reference: "سورة الحشر: 10",
    is_daily_eligible: true,
    sort_order: 2,
  },
  {
    id: "dua-quran-3",
    category: "quranic",
    source_type: "quran",
    title: "الثبات وطلب الرحمة",
    text_ar: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ",
    reference: "سورة آل عمران: 8",
    is_daily_eligible: false,
    sort_order: 3,
  },
  {
    id: "dua-quran-4",
    category: "quranic",
    source_type: "quran",
    title: "دعاء للوالدين والمؤمنين",
    text_ar: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
    reference: "سورة إبراهيم: 41",
    is_daily_eligible: false,
    sort_order: 4,
  },
  {
    id: "dua-quran-5",
    category: "quranic",
    source_type: "quran",
    title: "دعاء الرحمة للوالدين",
    text_ar: "رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
    reference: "سورة الإسراء: 24",
    is_daily_eligible: false,
    sort_order: 5,
  },
  {
    id: "dua-quran-6",
    category: "quranic",
    source_type: "quran",
    title: "طلب القبول",
    text_ar: "رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ",
    reference: "سورة البقرة: 127",
    is_daily_eligible: false,
    sort_order: 6,
  },
  {
    id: "dua-quran-7",
    category: "quranic",
    source_type: "quran",
    title: "دعاء ذي النون",
    text_ar: "لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ",
    reference: "سورة الأنبياء: 87",
    is_daily_eligible: false,
    sort_order: 7,
  },

  // ---- أدعية من السنة النبوية ----
  {
    id: "dua-sunnah-1",
    category: "sunnah",
    source_type: "hadith",
    title: "الهدى والتقى والعفاف والغنى",
    text_ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.",
    reference: "صحيح مسلم (2721)",
    is_daily_eligible: false,
    sort_order: 1,
  },
  {
    id: "dua-sunnah-2",
    category: "sunnah",
    source_type: "hadith",
    title: "ثبات القلب على الدين",
    text_ar: "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ.",
    reference: "سنن الترمذي (2140) — صحيح",
    is_daily_eligible: false,
    sort_order: 2,
  },
  {
    id: "dua-sunnah-3",
    category: "sunnah",
    source_type: "hadith",
    title: "الإعانة على الذكر والشكر",
    text_ar: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.",
    reference: "سنن أبي داود (1522) والنسائي (1303) — صحيح",
    is_daily_eligible: false,
    sort_order: 3,
  },
  {
    id: "dua-sunnah-4",
    category: "sunnah",
    source_type: "hadith",
    title: "العلم النافع والعمل المتقبل",
    text_ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.",
    reference: "سنن ابن ماجه (925) — صحيح",
    is_daily_eligible: false,
    sort_order: 4,
  },
  {
    id: "dua-sunnah-5",
    category: "sunnah",
    source_type: "hadith",
    title: "صلاح الدين والدنيا والآخرة",
    text_ar:
      "اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.",
    reference: "صحيح مسلم (2720)",
    is_daily_eligible: false,
    sort_order: 5,
  },
  {
    id: "dua-sunnah-6",
    category: "sunnah",
    source_type: "hadith",
    title: "الاستعاذة من الهم والحزن",
    text_ar:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ.",
    reference: "صحيح البخاري (6369)",
    is_daily_eligible: false,
    sort_order: 6,
  },
];

export const SEED_MESSAGES: SeedMessage[] = [
  {
    id: "msg-1",
    text_ar: "حتى لو قرأت صفحة واحدة النهارده، أنت عملت حاجة جميلة.",
    subtitle_ar: "قليل دائم خيرٌ من كثير منقطع.",
    sort_order: 1,
  },
  {
    id: "msg-2",
    text_ar: "لا تحرم نفسك من ثواب حرف من القرآن.",
    subtitle_ar: "ابدأ ببضع آيات هادئة اليوم.",
    sort_order: 2,
  },
  {
    id: "msg-3",
    text_ar: "دعوة صادقة منك قد تكون سببًا في رحمة ونور.",
    subtitle_ar: "خصص دقيقة لدعاءٍ من القلب لماما حليمة.",
    sort_order: 3,
  },
  {
    id: "msg-4",
    text_ar: "دقائق قليلة مع كتاب الله تُهدّئ القلب وتُنير اليوم.",
    subtitle_ar: "افتح المصحف وأكمل من حيث توقفت.",
    sort_order: 4,
  },
  {
    id: "msg-5",
    text_ar: "خطوة صغيرة كل يوم تصنع أثرًا كبيرًا مع مرور الوقت.",
    subtitle_ar: "شارك في الختمة الجماعية ولو بجزء واحد على مدار الأسبوع.",
    sort_order: 5,
  },
  {
    id: "msg-6",
    text_ar: "تلاوتك ودعاؤك صدقة طيبة وأثر باقٍ بإذن الله.",
    subtitle_ar: "نسأل الله القبول والرحمة لماما حليمة ولجميع أموات المسلمين.",
    sort_order: 6,
  },
  {
    id: "msg-7",
    text_ar: "افتح قلبك لسكينة القرآن قبل أن ينتهي يومك.",
    subtitle_ar: "صفحتان فقط تكفيان لبداية ورد جديد.",
    sort_order: 7,
  },
];

export const SEED_NOTIFICATION_TEMPLATES: SeedNotificationTemplate[] = [
  {
    id: "notif-1",
    title_ar: "ماما حليمة | صدقة جارية",
    body_ar: "مساء الخير — متنساش نصيب ماما حليمة من دعائك النهارده.",
    target_url: "/duas",
    sort_order: 1,
  },
  {
    id: "notif-2",
    title_ar: "وردك اليوم من القرآن",
    body_ar: "صفحة واحدة من القرآن ممكن تكون بداية خير كبير. مستنيينك.",
    target_url: "/quran",
    sort_order: 2,
  },
  {
    id: "notif-3",
    title_ar: "دعوة اليوم لماما حليمة",
    body_ar: "دعوة النهارده لماما حليمة.. افتح التطبيق وشاركنا الدعاء.",
    target_url: "/",
    sort_order: 3,
  },
  {
    id: "notif-4",
    title_ar: "رحلة ختمة القرآن",
    body_ar: "لسه مستنيين وردك في رحلة ختمة القرآن الجماعية.",
    target_url: "/khatma",
    sort_order: 4,
  },
];
