import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  MessageSquareText,
  Play,
  RotateCcw,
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

interface QAFeedEntry {
  uid: string;
  questionId: number;
  question: string;
  fullAnswer: string;
  displayedChars: number;
  isTyping: boolean;
  verseNumbers: number[];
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
  const [feed, setFeed] = useState<QAFeedEntry[]>([]);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const feedScrollRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  const filteredQuestions = useMemo(() => {
    const qNorm = normalizeDigits(searchQuery.trim());
    return SURAH_QUESTIONS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!qNorm) return true;
      const haystack = normalizeDigits(
        `${item.id} ${item.question} ${item.verseNumbers.map((v) => `آیه ${v}`).join(' ')}`,
      );
      return haystack.includes(qNorm);
    });
  }, [searchQuery, selectedCategory]);

  // Clear interval on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
      }
    };
  }, []);

  // Keep feed scrolled to bottom as answer types out
  useEffect(() => {
    const el = feedScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [feed]);

  const handleSelectQuestion = (item: SurahQuestionItem) => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    const fullAnswer = item.paragraphs.join('\n\n');
    const uid = `qa-${item.id}-${Date.now()}`;

    // Complete any previously unfinished entry and append the new one
    setFeed((prev) => [
      ...prev.map((entry) =>
        entry.isTyping
          ? { ...entry, displayedChars: entry.fullAnswer.length, isTyping: false }
          : entry,
      ),
      {
        uid,
        questionId: item.id,
        question: item.question,
        fullAnswer,
        displayedChars: 0,
        isTyping: true,
        verseNumbers: item.verseNumbers,
      },
    ]);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setFeed((prev) =>
        prev.map((entry) =>
          entry.uid === uid
            ? { ...entry, displayedChars: fullAnswer.length, isTyping: false }
            : entry,
        ),
      );
      return;
    }

    typingTimerRef.current = window.setInterval(() => {
      setFeed((prev) => {
        const target = prev.find((e) => e.uid === uid);
        if (!target || !target.isTyping) {
          if (typingTimerRef.current) {
            clearInterval(typingTimerRef.current);
            typingTimerRef.current = null;
          }
          return prev;
        }
        const nextLen = Math.min(target.fullAnswer.length, target.displayedChars + 5);
        const done = nextLen >= target.fullAnswer.length;
        if (done && typingTimerRef.current) {
          clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        return prev.map((entry) =>
          entry.uid === uid
            ? { ...entry, displayedChars: nextLen, isTyping: !done }
            : entry,
        );
      });
    }, 18);
  };

  const handleFinishTypingNow = (uid: string) => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setFeed((prev) =>
      prev.map((entry) =>
        entry.uid === uid
          ? { ...entry, displayedChars: entry.fullAnswer.length, isTyping: false }
          : entry,
      ),
    );
  };

  const handleResetFeed = () => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setFeed([]);
  };

  const handleCopy = async (entry: QAFeedEntry) => {
    const text = `پرسش ${toPersianDigits(entry.questionId)}: ${entry.question}\n\n${entry.fullAnswer}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUid(entry.uid);
      window.setTimeout(() => setCopiedUid(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="surah-qa"
      className="relative w-full bg-[#FFFFFF] text-[#141414] border-t border-[#141414]/10 py-10 sm:py-16 md:py-20"
      aria-label="۶۰ پرسش و پاسخ سوره لقمان"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-5 sm:pb-7">
          <div>
            <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1">
              ۶۰ پرسش و پاسخ منتخب سورهٔ لقمان
            </span>
            <h2 className="font-persian text-2xl sm:text-4xl font-extrabold text-[#141414]">
              پرسش‌های سورهٔ لقمان
            </h2>
          </div>
          <p className="font-persian text-xs sm:text-sm text-[#6F6F6A] max-w-md">
            از فهرست پایین هر پرسشی را انتخاب کن تا پاسخ کامل آن بلافاصله زیر سوال برایت تایپ شود.
          </p>
        </div>

        {/* Compact Bot-Style Workspace Box */}
        <div className="bg-[#F2F2F0] border border-[#141414]/10 rounded-[28px] sm:rounded-[32px] overflow-hidden shadow-[0_24px_60px_-24px_rgba(20,20,20,0.12)]">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#FFFFFF] border-b border-[#141414]/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] flex items-center justify-center shrink-0">
                <MessageSquareText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-persian text-sm sm:text-base font-bold text-[#141414] truncate">
                  بانک ۶۰ پرسش قرآنی سورهٔ لقمان
                </h3>
                <p className="font-persian text-[11px] sm:text-xs text-[#6F6F6A] truncate">
                  پاسخ‌های کامل و تحلیلی به آیات ۱ تا ۳۴ · کلیک برای نمایش تایپ‌شونده
                </p>
              </div>
            </div>

            {feed.length > 0 && (
              <button
                type="button"
                onClick={handleResetFeed}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-persian bg-[#F2F2F0] hover:bg-[#141414] hover:text-[#FFFFFF] text-[#141414] transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>پاک کردن صفحه</span>
              </button>
            )}
          </div>

          {/* Scrollable Typed Answer Feed */}
          <div
            ref={feedScrollRef}
            className="h-[310px] sm:h-[360px] overflow-y-auto px-3.5 sm:px-6 py-4 space-y-4"
          >
            {feed.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#141414]/10 flex items-center justify-center text-[#1F3DFF] mb-3">
                  <MessageSquareText className="w-5 h-5" />
                </div>
                <p className="font-persian text-sm sm:text-base font-bold text-[#141414] mb-1.5">
                  یک پرسش از کادر پایین انتخاب کن
                </p>
                <p className="font-persian text-xs sm:text-sm text-[#6F6F6A] max-w-md leading-[1.8]">
                  شصت پرسش واقعی دربارهٔ سورهٔ لقمان در کادر پایین آماده‌اند؛ روی هر کدام کلیک کنی، جواب کامل آن همین‌جا زیر سوال تایپ می‌شود.
                </p>
              </div>
            ) : (
              feed.map((entry) => {
                const visibleText = entry.fullAnswer.slice(0, entry.displayedChars);
                const paragraphs = visibleText.split('\n\n');
                const firstVerseNum = entry.verseNumbers[0];
                const firstVerse = SURAH_LUQMAN_VERSES.find((v) => v.number === firstVerseNum);

                return (
                  <div key={entry.uid} className="space-y-2.5">
                    {/* Selected Question Bubble (Right) */}
                    <div className="flex justify-end">
                      <div className="max-w-[90%] sm:max-w-[75%] bg-[#1F3DFF] text-[#FFFFFF] rounded-2xl rounded-bl-md px-4 py-2.5 shadow-2xs">
                        <span className="font-persian text-[10px] text-[#FFFFFF]/80 block mb-0.5 tabular-nums">
                          پرسش {toPersianDigits(entry.questionId)}
                        </span>
                        <p className="font-persian text-xs sm:text-sm font-semibold leading-[1.75]">
                          {entry.question}
                        </p>
                      </div>
                    </div>

                    {/* Typing Long Answer Bubble Directly Below (Left) */}
                    <div className="flex justify-start">
                      <div className="max-w-[95%] sm:max-w-[84%] bg-[#FFFFFF] text-[#141414] border border-[#141414]/10 rounded-2xl rounded-br-md px-4 sm:px-5 py-3.5 shadow-2xs">
                        <div className="flex items-center justify-between gap-4 mb-2">
                          <span className="font-persian text-[11px] font-bold text-[#1F3DFF] tabular-nums">
                            پاسخ تفصیلی ·{' '}
                            {entry.verseNumbers.length > 1 ? 'آیات ' : 'آیه '}
                            {entry.verseNumbers.map((v) => toPersianDigits(v)).join('، ')}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {entry.isTyping ? (
                              <button
                                type="button"
                                onClick={() => handleFinishTypingNow(entry.uid)}
                                className="text-[11px] font-persian text-[#1F3DFF] hover:underline cursor-pointer px-2 py-0.5"
                              >
                                نمایش کامل
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleCopy(entry)}
                                aria-label="کپی متن پاسخ"
                                className="w-7 h-7 flex items-center justify-center rounded-lg text-[#6F6F6A] hover:text-[#141414] hover:bg-[#F2F2F0] transition-colors cursor-pointer"
                              >
                                {copiedUid === entry.uid ? (
                                  <Check className="w-3.5 h-3.5 text-[#1F3DFF]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2.5 font-persian text-xs sm:text-sm text-[#141414]/90 leading-[1.9]">
                          {paragraphs.map((p, idx) => (
                            <p key={idx}>
                              {p}
                              {entry.isTyping && idx === paragraphs.length - 1 && (
                                <span
                                  className="inline-block w-1.5 h-4 bg-[#1F3DFF] align-middle mr-1 animate-pulse"
                                  aria-hidden="true"
                                />
                              )}
                            </p>
                          ))}
                        </div>

                        {!entry.isTyping && firstVerse && (
                          <div className="mt-3 pt-2.5 border-t border-[#141414]/8 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onExecuteAction(
                                  { type: 'verse', verseNumber: firstVerse.number },
                                  false,
                                )
                              }
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-persian font-semibold bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] transition-colors cursor-pointer"
                            >
                              <BookOpen className="w-3 h-3" />
                              <span>نمایش آیه {toPersianDigits(firstVerse.number)} در کتاب</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onExecuteAction(
                                  { type: 'play_verse', verseNumber: firstVerse.number },
                                  false,
                                )
                              }
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-persian font-medium bg-[#F2F2F0] text-[#141414] hover:bg-[#141414] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                              <span>تلاوت ({formatTimeMMSS(firstVerse.recitationStartSec)})</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Compact Search & Categories Bar */}
          <div className="px-3.5 sm:px-6 py-2.5 bg-[#FFFFFF]/85 border-t border-[#141414]/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative sm:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#6F6F6A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جست‌وجوی سریع در ۶۰ سوال..."
                aria-label="جست‌وجوی سریع در ۶۰ پرسش"
                className="w-full min-h-[36px] bg-[#F2F2F0] border border-[#141414]/10 rounded-xl pr-8 pl-7 py-1.5 text-xs font-persian text-[#141414] placeholder:text-[#6F6F6A] focus:outline-none focus:border-[#1F3DFF] focus:bg-[#FFFFFF] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جست‌وجو"
                  className="w-6 h-6 flex items-center justify-center rounded-lg text-[#6F6F6A] hover:text-[#141414] absolute left-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
              role="tablist"
              aria-label="دسته‌بندی پرسش‌ها"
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
                    className={`shrink-0 min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-persian font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1F3DFF] text-[#FFFFFF]'
                        : 'bg-[#F2F2F0] text-[#141414] hover:border-[#1F3DFF] hover:text-[#1F3DFF]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Scrollable 60-Questions Selector Box */}
          <div className="bg-[#FFFFFF] border-t border-[#141414]/10 p-3 sm:p-4">
            <div className="h-[155px] sm:h-[175px] overflow-y-auto pl-1">
              {filteredQuestions.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs font-persian text-[#6F6F6A]">
                  سوالی با این عبارت پیدا نشد.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                  {filteredQuestions.map((item) => {
                    const isUsed = feed.some((f) => f.questionId === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectQuestion(item)}
                        className={`text-right px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isUsed
                            ? 'bg-[#1F3DFF]/6 border-[#1F3DFF]/30 text-[#1F3DFF]'
                            : 'bg-[#F2F2F0]/65 border-transparent hover:border-[#1F3DFF] hover:bg-[#FFFFFF] text-[#141414]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-persian font-bold tabular-nums text-[#1F3DFF] shrink-0">
                            {toPersianDigits(item.id)}.
                          </span>
                          <span className="font-persian text-xs truncate">
                            {item.question}
                          </span>
                        </div>
                        <span className="text-[10px] font-persian text-[#6F6F6A] shrink-0 tabular-nums">
                          آیه {toPersianDigits(item.verseNumbers[0])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
