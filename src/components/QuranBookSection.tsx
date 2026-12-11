import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Info,
  X,
  Volume2,
  Bookmark,
} from 'lucide-react';
import {
  QURAN_BOOK_PAGES,
  SURAH_AUDIO_END_SEC,
  SURAH_LUQMAN_VERSES,
  SURAH_META,
  SurahVerse,
  TIMED_SEGMENTS,
  TimedSegment,
  formatTimeMMSS,
  toPersianDigits,
} from '../data/surahLuqman';
import { soundEngine } from '../audio/soundEngine';

interface QuranBookSectionProps {
  currentPage: number;
  flipDirection: 1 | -1;
  onGoToPage: (targetPage: number, playSound?: boolean) => void;
  highlightedVerseNumber: number | null;
  currentTime: number;
  isPlaying: boolean;
  audioError: string | null;
  onTogglePlay: () => void;
  onSeekTo: (seconds: number, autoPlay?: boolean) => void;
  selectedVerse: SurahVerse | null;
  onSelectVerse: (verse: SurahVerse | null) => void;
  bookmarkedVerses: number[];
  onToggleBookmark: (num: number) => void;
}

export default function QuranBookSection({
  currentPage,
  flipDirection,
  onGoToPage,
  highlightedVerseNumber,
  currentTime,
  isPlaying,
  audioError,
  onTogglePlay,
  onSeekTo,
  selectedVerse,
  onSelectVerse,
  bookmarkedVerses,
  onToggleBookmark,
}: QuranBookSectionProps) {
  const [autoFollowPage, setAutoFollowPage] = useState(true);

  // Determine active timed segment from current playback time
  const activeSegment: TimedSegment | undefined = TIMED_SEGMENTS.find(
    (s) => currentTime >= s.startSec && currentTime < s.endSec,
  );

  // Auto-turn Quran page when active audio crosses into a new page
  useEffect(() => {
    if (!autoFollowPage || !activeSegment) return;
    if (activeSegment.pageNumber !== currentPage) {
      onGoToPage(activeSegment.pageNumber, isPlaying);
    }
  }, [activeSegment, autoFollowPage, currentPage, isPlaying, onGoToPage]);

  const pageMeta =
    QURAN_BOOK_PAGES.find((p) => p.pageNumber === currentPage) || QURAN_BOOK_PAGES[0];

  const pageSegments = TIMED_SEGMENTS.filter((s) => s.pageNumber === currentPage);
  const pageRecitations = pageSegments.filter(
    (s) => s.kind === 'recitation' || s.kind === 'title',
  );
  const pageTranslations = pageSegments.filter((s) => s.kind === 'translation');

  const pageVerses = SURAH_LUQMAN_VERSES.filter((v) => v.pageNumber === currentPage);

  const handlePageClick = (target: number) => {
    if (target < 1 || target > QURAN_BOOK_PAGES.length || target === currentPage) return;
    soundEngine.unlock();
    onGoToPage(target, true);
  };

  const progressPct = Math.min(100, Math.max(0, (currentTime / SURAH_AUDIO_END_SEC) * 100));

  return (
    <section
      id="quran-book"
      className="relative w-full bg-[#FFFFFF] text-[#141414] border-t border-[#141414]/10 py-10 sm:py-16 md:py-20"
      aria-label="متن کامل سوره لقمان روی کتاب قرآن"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        {/* Synced Audio Control Bar */}
        <div className="bg-[#F2F2F0] border border-[#141414]/10 rounded-3xl p-4 sm:p-6 mb-6 sm:mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'توقف تلاوت و ترجمه' : 'پخش تلاوت و ترجمه'}
                className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] active:scale-[0.97] transition-all cursor-pointer shrink-0 shadow-sm"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 mr-0.5" />}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-persian text-[#6F6F6A]">
                  <Volume2 className="w-3.5 h-3.5 text-[#1F3DFF] shrink-0" />
                  <span className="truncate">
                    {activeSegment ? activeSegment.label : 'تلاوت سورهٔ لقمان و ترجمهٔ علی ملکی'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 text-xs sm:text-sm font-persian tabular-nums text-[#141414] font-semibold">
                  <span>{formatTimeMMSS(currentTime)}</span>
                  <span className="text-[#6F6F6A]">/</span>
                  <span className="text-[#6F6F6A]">{formatTimeMMSS(SURAH_AUDIO_END_SEC)}</span>
                </div>
              </div>
            </div>

            {/* Progress Scrubber */}
            <div className="flex-1 flex flex-col gap-2">
              <input
                type="range"
                min={0}
                max={SURAH_AUDIO_END_SEC}
                step={0.5}
                value={Math.min(currentTime, SURAH_AUDIO_END_SEC)}
                onChange={(e) => onSeekTo(Number(e.target.value), false)}
                aria-label="نوار زمان پخش سوره لقمان"
                className="w-full accent-[#1F3DFF] cursor-pointer h-2 rounded-full"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-persian text-[#6F6F6A]">
                <span>برای شنیدن هر بخش یا دیدن توضیحات، روی آیات کلیک کن</span>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[#141414] min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={autoFollowPage}
                    onChange={(e) => setAutoFollowPage(e.target.checked)}
                    className="accent-[#1F3DFF] w-4 h-4 rounded"
                  />
                  <span>ورق‌زدن خودکار با صوت</span>
                </label>
              </div>
            </div>
          </div>

          {audioError && (
            <p className="mt-3 text-xs font-persian text-[#1F3DFF] bg-[#FFFFFF] border border-[#1F3DFF]/20 rounded-2xl px-4 py-2.5">
              {audioError}
            </p>
          )}
        </div>

        {/* Open Animated Illuminated Quran Book */}
        <div className="relative bg-[#E4E4E0] p-2.5 sm:p-4 md:p-6 rounded-[28px] sm:rounded-[34px] border border-[#141414]/12 shadow-[0_24px_60px_-20px_rgba(20,20,20,0.16)]">
          <div className="relative mushaf-paper rounded-[22px] sm:rounded-[26px] border border-[#141414]/15 overflow-hidden">
            {/* Top Book Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-8 py-4 border-b border-[#141414]/10 bg-[#F2F2F0]/65">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <span className="font-quran text-2xl sm:text-3xl text-[#141414]">
                  {SURAH_META.arabicTitle}
                </span>
                <span className="text-[#141414]/25" aria-hidden="true">
                  |
                </span>
                <span className="font-persian text-xs sm:text-sm font-semibold text-[#1F3DFF]">
                  صفحه {toPersianDigits(currentPage)} از {toPersianDigits(QURAN_BOOK_PAGES.length)} ·{' '}
                  {pageMeta.title}
                </span>
              </div>

              {/* Page Navigation Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => handlePageClick(currentPage - 1)}
                  aria-label="صفحه قبل"
                  className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl border border-[#141414]/15 bg-[#FFFFFF] text-[#141414] disabled:opacity-35 hover:border-[#1F3DFF] hover:text-[#1F3DFF] cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {QURAN_BOOK_PAGES.map((p) => (
                  <button
                    key={p.pageNumber}
                    type="button"
                    onClick={() => handlePageClick(p.pageNumber)}
                    className={`w-10 h-10 shrink-0 text-xs font-persian tabular-nums rounded-xl border transition-colors cursor-pointer ${
                      p.pageNumber === currentPage
                        ? 'bg-[#1F3DFF] text-[#FFFFFF] border-[#1F3DFF] font-bold'
                        : 'bg-[#FFFFFF] text-[#141414] border-[#141414]/15 hover:border-[#1F3DFF]'
                    }`}
                  >
                    {toPersianDigits(p.pageNumber)}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= QURAN_BOOK_PAGES.length}
                  onClick={() => handlePageClick(currentPage + 1)}
                  aria-label="صفحه بعد"
                  className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl border border-[#141414]/15 bg-[#FFFFFF] text-[#141414] disabled:opacity-35 hover:border-[#1F3DFF] hover:text-[#1F3DFF] cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Animated 2-Page Open Quran Spread */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, rotateY: flipDirection * -8, x: flipDirection * -28 }}
                animate={{ opacity: 1, rotateY: 0, x: 0 }}
                exit={{ opacity: 0, rotateY: flipDirection * 8, x: flipDirection * 28 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 relative"
                style={{ transformPerspective: 1400 }}
              >
                {/* Central Spine Gutter Line (Desktop) */}
                <div
                  className="hidden lg:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-6 pointer-events-none z-10"
                  style={{
                    background:
                      'linear-gradient(to right, rgba(20,20,20,0), rgba(20,20,20,0.08) 50%, rgba(20,20,20,0))',
                  }}
                />

                {/* RIGHT PAGE OF QURAN: AUTHENTIC ARABIC MUSHAF TEXT */}
                <div className="lg:col-span-6 p-3.5 sm:p-7 lg:p-9 lg:border-l border-[#141414]/10 relative">
                  <div className="border-2 border-[#141414]/75 rounded-2xl p-1">
                    <div className="border border-[#1F3DFF]/45 rounded-xl p-4 sm:p-7 min-h-[380px] sm:min-h-[460px] flex flex-col justify-between bg-[#FCFBF7]">
                      <div>
                        {currentPage === 1 && (
                          <div className="text-center pb-4 sm:pb-5 mb-5 sm:mb-6 border-b border-[#141414]/12">
                            <p className="font-quran text-3xl sm:text-4xl text-[#141414]">
                              {SURAH_META.arabicTitle}
                            </p>
                            <button
                              type="button"
                              onClick={() => onSeekTo(2, true)}
                              className={`font-quran text-xl sm:text-2xl mt-3 cursor-pointer transition-colors px-4 py-1.5 rounded-xl inline-block ${
                                activeSegment?.id === 'seg-r-1'
                                  ? 'bg-[#1F3DFF]/12 text-[#1F3DFF]'
                                  : 'text-[#141414] hover:text-[#1F3DFF]'
                              }`}
                            >
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                            </button>
                          </div>
                        )}

                        {/* Continuous Flowing Quranic Text — Each Verse Clickable & Live-Highlighted */}
                        <div className="font-quran text-[1.48rem] sm:text-[1.9rem] leading-[2.35] sm:leading-[2.45] text-right text-[#141414] space-y-1">
                          {pageVerses.map((verse) => {
                            const isRecitingThis =
                              activeSegment?.kind === 'recitation' &&
                              activeSegment.verses.includes(verse.number);
                            const isTranslatingThis =
                              activeSegment?.kind === 'translation' &&
                              activeSegment.verses.includes(verse.number);
                            const isSelected = selectedVerse?.number === verse.number;
                            const isBotHighlighted = highlightedVerseNumber === verse.number;
                            const isBookmarked = bookmarkedVerses.includes(verse.number);

                            return (
                              <span
                                id={`quran-verse-${verse.number}`}
                                key={verse.number}
                                role="button"
                                tabIndex={0}
                                onClick={() => onSelectVerse(verse)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onSelectVerse(verse);
                                  }
                                }}
                                title={`کلیک برای توضیحات بیشتر آیه ${toPersianDigits(verse.number)}`}
                                className={`inline cursor-pointer transition-all duration-200 px-1.5 py-0.5 rounded-lg ${
                                  isRecitingThis
                                    ? 'bg-[#1F3DFF] text-[#FFFFFF]'
                                    : isBotHighlighted
                                      ? 'bg-[#1F3DFF]/15 text-[#1F3DFF] ring-2 ring-[#1F3DFF]'
                                      : isTranslatingThis
                                        ? 'bg-[#1F3DFF]/12 text-[#1F3DFF]'
                                        : isSelected
                                          ? 'bg-[#141414] text-[#FFFFFF]'
                                          : 'hover:bg-[#1F3DFF]/10 hover:text-[#1F3DFF]'
                                }`}
                              >
                                {verse.arabic}
                                {isBookmarked && (
                                  <span
                                    className="inline-block w-1.5 h-1.5 bg-[#1F3DFF] rounded-full mx-1 align-super"
                                    aria-label="نشانه‌گذاری شده"
                                  />
                                )}{' '}
                              </span>
                            );
                          })}

                          {currentPage === QURAN_BOOK_PAGES.length && (
                            <button
                              type="button"
                              onClick={() => onSeekTo(1204, true)}
                              className={`w-full mt-6 pt-4 border-t border-[#141414]/12 text-center font-quran text-2xl cursor-pointer transition-colors rounded-xl ${
                                activeSegment?.id === 'seg-r-end'
                                  ? 'text-[#1F3DFF] bg-[#1F3DFF]/10 py-2'
                                  : 'text-[#141414]/85 hover:text-[#1F3DFF]'
                              }`}
                            >
                              صَدَقَ ٱللَّهُ ٱلْعَلِىُّ ٱلْعَظِيمُ
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-5 mt-6 border-t border-[#141414]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-persian text-[#6F6F6A]">
                        <span>
                          آیات {toPersianDigits(pageMeta.verseRange[0])} تا{' '}
                          {toPersianDigits(pageMeta.verseRange[1])}
                        </span>
                        <span>روی هر آیه کلیک کن تا توضیحات بیشتر باز شود</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* LEFT PAGE OF QURAN: LIVE SYNCED ALI MALEKI TRANSLATION */}
                <div className="lg:col-span-6 p-3.5 sm:p-7 lg:p-9 relative bg-[#F8F8F6]">
                  <div className="border border-[#141414]/12 rounded-2xl p-4 sm:p-7 min-h-[380px] sm:min-h-[460px] flex flex-col justify-between bg-[#FFFFFF]">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#141414]/10">
                        <span className="font-persian text-xs font-bold text-[#141414]">
                          ترجمهٔ هم‌زمان ({SURAH_META.translatorName})
                        </span>
                        <span className="font-persian text-[11px] text-[#6F6F6A]">
                          برای پخش از هر بخش، کلیک کن
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        {pageTranslations.map((seg) => {
                          const isActive = activeSegment?.id === seg.id;
                          const recSeg = pageRecitations.find(
                            (r) =>
                              r.verses.length > 0 &&
                              seg.verses.length > 0 &&
                              r.verses[0] === seg.verses[0],
                          );
                          const firstVerseObj =
                            seg.verses.length > 0
                              ? SURAH_LUQMAN_VERSES.find((v) => v.number === seg.verses[0])
                              : null;

                          return (
                            <div
                              key={seg.id}
                              className={`p-3.5 sm:p-4 rounded-2xl transition-all duration-200 border ${
                                isActive
                                  ? 'bg-[#1F3DFF]/8 border-[#1F3DFF] text-[#141414]'
                                  : 'bg-[#F2F2F0]/55 border-transparent hover:border-[#141414]/15 text-[#141414]/85'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSeekTo(recSeg ? recSeg.startSec : seg.startSec, true)
                                  }
                                  className="min-h-[32px] inline-flex items-center gap-1.5 text-[11px] font-persian font-semibold text-[#1F3DFF] hover:underline cursor-pointer"
                                >
                                  <Play className="w-3 h-3" />
                                  <span>
                                    {seg.label} ({formatTimeMMSS(seg.startSec)})
                                  </span>
                                </button>

                                {firstVerseObj && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectVerse(firstVerseObj)}
                                    className="min-h-[32px] inline-flex items-center gap-1 text-[11px] font-persian text-[#6F6F6A] hover:text-[#141414] cursor-pointer"
                                  >
                                    <Info className="w-3 h-3" />
                                    <span>توضیحات بیشتر</span>
                                  </button>
                                )}
                              </div>

                              <p
                                onClick={() => onSeekTo(seg.startSec, true)}
                                className={`font-persian text-sm sm:text-[15px] leading-[1.9] cursor-pointer ${
                                  isActive ? 'font-medium text-[#141414]' : 'text-[#141414]/85'
                                }`}
                              >
                                {seg.text}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subtle progress indicator along bottom of left page */}
                    <div className="pt-5 mt-6 border-t border-[#141414]/10">
                      <div className="w-full h-1.5 bg-[#F2F2F0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1F3DFF] rounded-full transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Verse Deeper Explanation Modal */}
      <AnimatePresence>
        {selectedVerse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#141414]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`توضیحات آیه ${selectedVerse.number}`}
            onClick={() => onSelectVerse(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-2xl bg-[#FFFFFF] text-[#141414] border border-[#141414]/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#141414]/10">
                <div className="flex items-center gap-2.5 text-xs font-persian">
                  <span className="font-bold text-[#1F3DFF]">
                    آیه {toPersianDigits(selectedVerse.number)} از ۳۴
                  </span>
                  <span className="text-[#6F6F6A]">·</span>
                  <span className="text-[#6F6F6A]">
                    صفحه {toPersianDigits(selectedVerse.pageNumber)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(selectedVerse.number)}
                    aria-label="نشانه‌گذاری آیه"
                    className={`w-11 h-11 flex items-center justify-center rounded-2xl border transition-colors cursor-pointer ${
                      bookmarkedVerses.includes(selectedVerse.number)
                        ? 'bg-[#1F3DFF] text-[#FFFFFF] border-[#1F3DFF]'
                        : 'border-[#141414]/15 text-[#141414] hover:border-[#1F3DFF]'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectVerse(null)}
                    aria-label="بستن توضیحات"
                    className="w-11 h-11 flex items-center justify-center rounded-2xl border border-[#141414]/15 text-[#141414] hover:border-[#141414] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="font-quran text-2xl sm:text-3xl leading-[2.3] text-[#141414] my-5 sm:my-6 text-right">
                {selectedVerse.arabic}
              </p>

              <div className="space-y-5">
                <div className="bg-[#F2F2F0] rounded-2xl p-4 sm:p-5 border border-[#141414]/8">
                  <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1.5">
                    ترجمهٔ فارسی ({SURAH_META.translatorName})
                  </span>
                  <p className="font-persian text-base text-[#141414] leading-[1.85]">
                    {selectedVerse.translation}
                  </p>
                </div>

                <div>
                  <span className="font-persian text-xs font-semibold text-[#141414] block mb-1.5">
                    توضیحات بیشتر و پیام آیه
                  </span>
                  <p className="font-persian text-sm sm:text-base text-[#141414]/85 leading-[1.9]">
                    {selectedVerse.explanation}
                  </p>
                </div>

                {selectedVerse.vocabulary.length > 0 && (
                  <div className="pt-4 border-t border-[#141414]/10">
                    <span className="font-persian text-xs font-semibold text-[#6F6F6A] block mb-2.5">
                      واژه‌نامهٔ کوتاه
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedVerse.vocabulary.map((item) => (
                        <div
                          key={item.word}
                          className="bg-[#F2F2F0]/70 rounded-2xl p-3.5 border border-[#141414]/8"
                        >
                          <span className="font-quran text-lg text-[#141414] block">
                            {item.word}
                          </span>
                          <span className="font-persian text-xs text-[#6F6F6A]">
                            {item.meaning}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-7 pt-5 border-t border-[#141414]/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedVerse.number <= 1}
                    onClick={() => {
                      const prev = SURAH_LUQMAN_VERSES.find(
                        (v) => v.number === selectedVerse.number - 1,
                      );
                      if (prev) onSelectVerse(prev);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-persian border border-[#141414]/15 disabled:opacity-35 hover:border-[#141414] cursor-pointer disabled:cursor-not-allowed"
                  >
                    آیه قبل
                  </button>
                  <button
                    type="button"
                    disabled={selectedVerse.number >= 34}
                    onClick={() => {
                      const next = SURAH_LUQMAN_VERSES.find(
                        (v) => v.number === selectedVerse.number + 1,
                      );
                      if (next) onSelectVerse(next);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-persian border border-[#141414]/15 disabled:opacity-35 hover:border-[#141414] cursor-pointer disabled:cursor-not-allowed"
                  >
                    آیه بعد
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onGoToPage(selectedVerse.pageNumber, true);
                    onSeekTo(selectedVerse.recitationStartSec, true);
                    onSelectVerse(null);
                  }}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-persian bg-[#1F3DFF] text-[#FFFFFF] font-semibold hover:bg-[#1530C8] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>پخش تلاوت از این آیه ({formatTimeMMSS(selectedVerse.recitationStartSec)})</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
