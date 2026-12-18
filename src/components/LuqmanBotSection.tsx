import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Copy,
  Check,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  QUESTION_CATEGORIES,
  QuestionCategoryId,
  SURAH_QUESTIONS,
  SurahQuestionItem,
} from '../data/surahQuestions';
import { SURAH_LUQMAN_VERSES, formatTimeMMSS, toPersianDigits } from '../data/surahLuqman';

export type BotAction =
  | { type: 'verse'; verseNumber: number }
  | { type: 'play_verse'; verseNumber: number }
  | { type: 'page'; pageNumber: number }
  | {
      type: 'section';
      sectionId: 'hero-journey' | 'quran-book' | 'all-translations' | 'wisdom-map';
    };

interface LuqmanBotSectionProps {
  onExecuteAction: (action: BotAction, openDetails?: boolean) => void;
}

function normalizeDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .toLowerCase();
}

export default function LuqmanBotSection({ onExecuteAction }: LuqmanBotSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<QuestionCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<number[]>([1]);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<QuestionCategoryId, number> = {
      all: SURAH_QUESTIONS.length,
      intro: 0,
      creation: 0,
      luqman: 0,
      parents: 0,
      manners: 0,
      hereafter: 0,
    };
    for (const q of SURAH_QUESTIONS) {
      counts[q.category] += 1;
    }
    return counts;
  }, []);

  const filteredQuestions = useMemo(() => {
    const qNorm = normalizeDigits(searchQuery.trim());
    return SURAH_QUESTIONS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!qNorm) return true;
      const haystack = normalizeDigits(
        `${item.id} ${item.question} ${item.paragraphs.join(' ')} ${item.verseNumbers.map((v) => `آیه ${v}`).join(' ')}`,
      );
      return haystack.includes(qNorm);
    });
  }, [searchQuery, selectedCategory]);

  const toggleQuestion = (id: number) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCopy = async (item: SurahQuestionItem) => {
    const verseRefs = item.verseNumbers.map((v) => toPersianDigits(v)).join('، ');
    const textToCopy = `پرسش ${toPersianDigits(item.id)}: ${item.question}\n(آیات مرتبط: ${verseRefs})\n\n${item.paragraphs.join('\n\n')}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of QUESTION_CATEGORIES) {
      map[c.id] = c.label;
    }
    return map;
  }, []);

  return (
    <section
      id="surah-qa"
      className="relative w-full bg-[#FFFFFF] text-[#141414] border-t border-[#141414]/10 py-12 sm:py-16 md:py-24"
      aria-label="۶۰ پرسش و پاسخ جامع سوره لقمان"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 sm:pb-8">
          <div>
            <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1.5">
              مرجع جامع ۶۰ پرسش و پاسخ سورهٔ لقمان
            </span>
            <h2 className="font-persian text-2xl sm:text-4xl font-extrabold text-[#141414]">
              پرسش‌های مخاطبان دربارهٔ سورهٔ لقمان
            </h2>
          </div>
          <p className="font-persian text-xs sm:text-sm text-[#6F6F6A] max-w-lg leading-[1.8]">
            پاسخ‌های دقیق، تحلیلی و کامل به {toPersianDigits(SURAH_QUESTIONS.length)} پرسش واقعی دربارهٔ آیات ۱ تا ۳۴ سورهٔ لقمان؛ همراه با پیوند مستقیم به متن آیه و پخش تلاوت.
          </p>
        </div>

        {/* Search + Category Filter Controls */}
        <div className="bg-[#F2F2F0] border border-[#141414]/10 rounded-3xl p-4 sm:p-6 mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6F6F6A] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جست‌وجو در ۶۰ پرسش و پاسخ یا شمارهٔ آیه (مثلاً: مادر، آیه ۱۴، دانه خردل، غیب)..."
                aria-label="جست‌وجو در پرسش‌های سوره لقمان"
                className="w-full min-h-[46px] bg-[#FFFFFF] border border-[#141414]/12 rounded-2xl pr-11 pl-10 py-2.5 text-sm font-persian text-[#141414] placeholder:text-[#6F6F6A] focus:outline-none focus:border-[#1F3DFF] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جست‌وجو"
                  className="w-8 h-8 flex items-center justify-center rounded-xl text-[#6F6F6A] hover:text-[#141414] absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 text-xs font-persian text-[#6F6F6A] px-1">
              <span className="tabular-nums font-medium text-[#141414]">
                نمایش {toPersianDigits(filteredQuestions.length)} از{' '}
                {toPersianDigits(SURAH_QUESTIONS.length)} پرسش
              </span>
              {openIds.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setOpenIds([])}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#141414]/12 text-[#141414] hover:border-[#1F3DFF] hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  بستن همه
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpenIds(filteredQuestions.slice(0, 10).map((q) => q.id))}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#141414]/12 text-[#141414] hover:border-[#1F3DFF] hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  گشودن ۱۰ مورد اول
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="دسته‌بندی موضوعی پرسش‌ها"
          >
            {QUESTION_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] shrink-0 px-4 py-2 rounded-2xl text-xs font-persian font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1F3DFF] text-[#FFFFFF] shadow-xs'
                      : 'bg-[#FFFFFF] text-[#141414] border border-[#141414]/12 hover:border-[#1F3DFF] hover:text-[#1F3DFF]'
                  }`}
                >
                  {cat.label} ({toPersianDigits(categoryCounts[cat.id])})
                </button>
              );
            })}
          </div>
        </div>

        {/* Questions Accordion List */}
        {filteredQuestions.length === 0 ? (
          <div className="bg-[#F2F2F0] border border-[#141414]/10 rounded-3xl p-8 sm:p-12 text-center">
            <p className="font-persian text-base font-bold text-[#141414] mb-2">
              پرسشی با این عبارت پیدا نشد
            </p>
            <p className="font-persian text-sm text-[#6F6F6A] mb-5">
              عبارت جست‌وجو را تغییر دهید یا دسته‌بندی را روی «همهٔ پرسش‌ها» قرار دهید.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] text-xs font-persian font-semibold hover:bg-[#1530C8] transition-colors cursor-pointer"
            >
              نمایش همهٔ ۶۰ پرسش
            </button>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#141414]/12 rounded-3xl divide-y divide-[#141414]/10 overflow-hidden shadow-[0_18px_48px_-24px_rgba(20,20,20,0.1)]">
            {filteredQuestions.map((item) => {
              const isOpen = openIds.includes(item.id);
              const firstVerseNumber = item.verseNumbers[0];
              const firstVerse = SURAH_LUQMAN_VERSES.find((v) => v.number === firstVerseNumber);

              return (
                <div key={item.id} className="transition-colors">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleQuestion(item.id)}
                    className={`w-full text-right px-4 sm:px-7 py-4 sm:py-5 flex items-start sm:items-center justify-between gap-4 transition-colors cursor-pointer ${
                      isOpen ? 'bg-[#F8F8F6]' : 'hover:bg-[#F2F2F0]/55'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                      <span
                        className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl flex items-center justify-center text-xs sm:text-sm font-persian font-bold tabular-nums transition-colors ${
                          isOpen
                            ? 'bg-[#1F3DFF] text-[#FFFFFF]'
                            : 'bg-[#F2F2F0] text-[#141414]'
                        }`}
                      >
                        {toPersianDigits(item.id)}
                      </span>

                      <div className="min-w-0 space-y-1">
                        <h3 className="font-persian text-sm sm:text-base font-bold text-[#141414] leading-[1.7]">
                          {item.question}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-persian text-[#6F6F6A]">
                          <span>{categoryLabelMap[item.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {item.verseNumbers.length > 1 ? 'آیات ' : 'آیه '}
                            {item.verseNumbers.map((v) => toPersianDigits(v)).join('، ')}
                          </span>
                          {firstVerse && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>صفحه {toPersianDigits(firstVerse.pageNumber)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[#6F6F6A] transition-transform duration-200 mt-1 sm:mt-0 ${
                        isOpen ? 'rotate-180 text-[#1F3DFF]' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-7 pb-6 pt-3 bg-[#F8F8F6] border-t border-[#141414]/6">
                      <div className="pr-0 sm:pr-13 space-y-4">
                        <div className="space-y-3.5 font-persian text-sm sm:text-[15px] text-[#141414]/90 leading-[1.95]">
                          {item.paragraphs.map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                        </div>

                        {/* Direct Actions to Book, Recitation & Copy */}
                        <div className="pt-3 border-t border-[#141414]/10 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {firstVerse && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onExecuteAction(
                                      { type: 'verse', verseNumber: firstVerse.number },
                                      false,
                                    )
                                  }
                                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-semibold bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] transition-colors cursor-pointer"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>
                                    نمایش آیه {toPersianDigits(firstVerse.number)} در کتاب قرآن
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onExecuteAction(
                                      { type: 'play_verse', verseNumber: firstVerse.number },
                                      false,
                                    )
                                  }
                                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-medium bg-[#FFFFFF] border border-[#141414]/15 text-[#141414] hover:border-[#1F3DFF] hover:text-[#1F3DFF] transition-colors cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                  <span>
                                    شنیدن تلاوت ({formatTimeMMSS(firstVerse.recitationStartSec)})
                                  </span>
                                </button>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleCopy(item)}
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian text-[#6F6F6A] hover:text-[#141414] bg-[#FFFFFF] border border-[#141414]/12 transition-colors cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#1F3DFF]" />
                                <span className="text-[#1F3DFF]">کپی شد</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>کپی متن پاسخ</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
