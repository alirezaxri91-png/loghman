import { WisdomConceptId } from './surahLuqman';

export interface WisdomNode {
  id: WisdomConceptId;
  persianLabel: string;
  englishLabel: string;
  summary: string;
  deepInsight: string;
  verses: number[];
  /** Normalized SVG space (0..1000 x 0..620) */
  x: number;
  y: number;
  color: string;
}

export interface WisdomEdge {
  from: WisdomConceptId;
  to: WisdomConceptId;
  relationLabel: string;
}

export const WISDOM_NODES: WisdomNode[] = [
  {
    id: 'wisdom',
    persianLabel: 'حکمت',
    englishLabel: 'WISDOM',
    summary: 'تشخیص درست، سخن سنجیده و رفتار متعادل در هر موقعیت زندگی.',
    deepInsight:
      'در سوره لقمان، حکمت یک دانشِ مجرد و کتابخانه‌ای نیست؛ بلکه هنرِ پیوند دادنِ ایمان، شکرگزاری، اخلاق و نگاه دقیق به نشانه‌های هستی در تصمیم‌های روزمره است.',
    verses: [2, 12, 13, 16, 27],
    x: 500,
    y: 280,
    color: '#B99A69',
  },
  {
    id: 'gratitude',
    persianLabel: 'شکرگزاری',
    englishLabel: 'GRATITUDE',
    summary: 'شناختن نعمت‌های آشکار و پنهان و پاسخ دادن با رفتار نیک.',
    deepInsight:
      'آیه ۱۲ شکرگزاری را اولین میوه حکمت معرفی می‌کند. قدردانی هم به خدا و هم به پدر و مادر (آیه ۱۴)، چشمِ انسان را به برکت‌های لحظه حال باز می‌کند.',
    verses: [12, 14, 20, 31, 32],
    x: 260,
    y: 165,
    color: '#B99A69',
  },
  {
    id: 'tawhid',
    persianLabel: 'توحید',
    englishLabel: 'TAWHID',
    summary: 'یگانگی پروردگار و تکیه نکردن بر بت‌ها و ارزش‌های دروغین.',
    deepInsight:
      'نخستین پند لقمان به فرزندش پرهیز از شرک است؛ زیرا تکیه بر هر چیزِ فانی به جای حقیقت مطلق (آیه ۳۰)، ستم به روح و کرامت انسان است.',
    verses: [13, 15, 22, 25, 26, 30],
    x: 500,
    y: 105,
    color: '#78939A',
  },
  {
    id: 'parents',
    persianLabel: 'احترام به والدین',
    englishLabel: 'PARENTS',
    summary: 'قدردانی از رنج‌های پدر و مادر و همنشینی نیکو حتی در اختلاف‌نظر.',
    deepInsight:
      'قرآن بلافاصله پس از سپاس از خدا، سپاس از والدین را قرار می‌دهد و می‌آموزد که حتی در اختلاف عقیده هم باید با مهربانی و ادب با آن‌ها رفتار کرد.',
    verses: [14, 15],
    x: 160,
    y: 335,
    color: '#843D3D',
  },
  {
    id: 'prayer',
    persianLabel: 'نماز',
    englishLabel: 'PRAYER',
    summary: 'پیوندِ زنده و منظم با خدا برای آرامش قلب و روشنی مسیر.',
    deepInsight:
      'هم در وصف نیکوکاران آغاز سوره (آیه ۴) و هم در قلب پندهای لقمان (آیه ۱۷)، برپاداشتن نماز ستونِ استواری روح معرفی شده است.',
    verses: [4, 17],
    x: 325,
    y: 465,
    color: '#78939A',
  },
  {
    id: 'patience',
    persianLabel: 'صبر',
    englishLabel: 'PATIENCE',
    summary: 'پایداریِ آرام در دشواری‌ها و قضاوت‌ها بدون از دست دادن مسیر.',
    deepInsight:
      'صبر در آیه ۱۷ هم‌ردیف کارهای بزرگ و اراده‌مند (عزم الامور) است و در آیه ۳۱ به عنوان شرطِ دیدنِ نشانه‌های خدا در جهان معرفی می‌شود.',
    verses: [17, 22, 31],
    x: 515,
    y: 505,
    color: '#B99A69',
  },
  {
    id: 'humility',
    persianLabel: 'فروتنی',
    englishLabel: 'HUMILITY',
    summary: 'پرهیز از خودبزرگ‌بینی، بی‌اعتنایی و فخرفروشی به دیگران.',
    deepInsight:
      'آیه ۱۸ با ظرافت تمام، روی‌گرداندنِ مغرورانه از مردم و راه رفتنِ متکبرانه را نقد می‌کند؛ زیرا انسان هرچه داشته باشد، در برابر وسعت هستی نیازمند تواضع است.',
    verses: [7, 18],
    x: 735,
    y: 445,
    color: '#843D3D',
  },
  {
    id: 'moderation',
    persianLabel: 'اعتدال',
    englishLabel: 'MODERATION',
    summary: 'تعادل در گام برداشتن، لحنِ صدا و رفتار روزمره.',
    deepInsight:
      'آیه ۱۹ از جزئی‌ترین رفتارها می‌گوید: نه شتاب‌زدگی و نه تکبر در حرکت، و پایین آوردن صدا در گفت‌وگو تا سخن شنیدنی و محترمانه بماند.',
    verses: [19, 32],
    x: 845,
    y: 280,
    color: '#78939A',
  },
  {
    id: 'divineKnowledge',
    persianLabel: 'علم الهی',
    englishLabel: 'DIVINE KNOWLEDGE',
    summary: 'آگاهیِ بی‌پایان و دقیق خداوند از کوچک‌ترین ذرات و رازهای فردا.',
    deepInsight:
      'از دانه خردلِ نهفته در دل سنگ (آیه ۱۶) تا هفت دریا مرکب برای کلمات الهی (آیه ۲۷) و پنج راز غیبی پایان سوره (آیه ۳۴)، علم خدا همه‌چیز را در بر می‌گیرد.',
    verses: [16, 23, 27, 28, 34],
    x: 735,
    y: 135,
    color: '#B99A69',
  },
  {
    id: 'creation',
    persianLabel: 'آفرینش',
    englishLabel: 'CREATION',
    summary: 'خواندنِ کتابِ طبیعت؛ آسمان، کوه‌ها، باران، شب و روز و دریا.',
    deepInsight:
      'سوره لقمان مدام نگاه انسان را به بیرون دعوت می‌کند: آسمان بی‌ستون، کوه‌های استوار، گردش خورشید و ماه، و کشتی‌هایی که بر امواج می‌لغزند.',
    verses: [10, 11, 20, 25, 29, 31],
    x: 345,
    y: 285,
    color: '#78939A',
  },
];

export const WISDOM_EDGES: WisdomEdge[] = [
  { from: 'wisdom', to: 'gratitude', relationLabel: 'نخستین معنای حکمت، شکرگزاری است (آیه ۱۲)' },
  { from: 'wisdom', to: 'tawhid', relationLabel: 'پایه تمام پندهای لقمان یکتاپرستی است (آیه ۱۳)' },
  { from: 'wisdom', to: 'humility', relationLabel: 'انسانِ حکیم از تکبر و بی‌اعتنایی دور است (آیه ۱۸)' },
  { from: 'wisdom', to: 'moderation', relationLabel: 'حکمت در تعادل حرکت و گفتار نمود می‌یابد (آیه ۱۹)' },
  { from: 'wisdom', to: 'divineKnowledge', relationLabel: 'شناخت محدودیت خود در برابر علم بی‌پایان (آیه ۲۷)' },
  { from: 'gratitude', to: 'parents', relationLabel: 'شکرِ خدا در پیوند با قدردانی از والدین (آیه ۱۴)' },
  { from: 'gratitude', to: 'creation', relationLabel: 'دیدن نعمت‌های آشکار و پنهان هستی (آیه ۲۰)' },
  { from: 'tawhid', to: 'creation', relationLabel: 'آسمان، کوه‌ها و دریا نشانه‌های آفریننده‌اند (آیه ۱۰)' },
  { from: 'tawhid', to: 'divineKnowledge', relationLabel: 'تنها خداست که بر تمام اسرار آگاه است (آیه ۳۴)' },
  { from: 'prayer', to: 'patience', relationLabel: 'نماز، تکیه‌گاهِ شکیبایی در سختی‌هاست (آیه ۱۷)' },
  { from: 'patience', to: 'wisdom', relationLabel: 'ایستادگی در کارهای نیک از عزم حکیمانه است (آیه ۱۷)' },
  { from: 'patience', to: 'gratitude', relationLabel: 'صبّار و شکور بودن در برابر امواج زندگی (آیه ۳۱)' },
  { from: 'humility', to: 'moderation', relationLabel: 'تواضع درونی با آرامشِ صدا و رفتار همراه است (آیه ۱۹)' },
  { from: 'parents', to: 'tawhid', relationLabel: 'احترام به والدین هم‌زمان با حفظ مرز باورها (آیه ۱۵)' },
  { from: 'prayer', to: 'tawhid', relationLabel: 'برپایی نماز به عنوان پیوند زنده با خدا (آیه ۴)' },
];
