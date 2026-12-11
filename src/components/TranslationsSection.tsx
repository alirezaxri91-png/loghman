import { useState } from 'react';
import { Play, Search, Info, Copy, Check } from 'lucide-react';
import {
  SURAH_LUQMAN_VERSES,
  SURAH_META,
  SurahVerse,
  TIMED_SEGMENTS,
  formatTimeMMSS,
  toPersianDigits,
} from '../data/surahLuqman';

interface TranslationsSectionProps {
  currentTime: number;
  onSeekTo: (seconds: number, autoPlay?: boolean) => void;
  onSelectVerse: (verse: SurahVerse) => void;
}

export default function TranslationsSection({
  currentTime,
  onSeekTo,
  onSelectVerse,
}: TranslationsSectionProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const translationSegments = TIMED_SEGMENTS.filter((s) => s.kind === 'translation');
  const activeSegment = translationSegments.find(
    (s) => currentTime >= s.startSec && currentTime < s.endSec,
  );

  const filtered = translationSegments.filter((seg) => {
    const q = query.trim();
    if (!q) return true;
    return (
      seg.text.includes(q) ||
      seg.label.includes(q) ||
      seg.verses.some((v) => String(v) === q || toPersianDigits(v) === q)
    );
  });

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(`${text}\n(${label} — ترجمه ${SURAH_META.translatorName})`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="all-translations"
      className="relative w-full bg-[#F2F2F0] text-[#141414] border-t border-[#141414]/10 py-16 md:py-24"
      aria-label="همه ترجمه‌های سوره لقمان"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#141414]/12">
          <div>
            <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1.5">
              ترجمهٔ کامل و خواندنی
            </span>
            <h2 className="font-persian text-3xl sm:text-4xl font-extrabold text-[#141414]">
              همهٔ ترجمه‌های سورهٔ لقمان ({SURAH_META.translatorName})
            </h2>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#6F6F6A] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو در ترجمه‌ها یا شماره آیه..."
              className="w-full min-h-[44px] bg-[#FFFFFF] border border-[#141414]/15 rounded-2xl pr-10 pl-4 py-2.5 text-sm font-persian text-[#141414] placeholder:text-[#6F6F6A] focus:outline-none focus:border-[#1F3DFF] transition-colors"
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((seg) => {
            const isActive = activeSegment?.id === seg.id;
            const versesInSegment = SURAH_LUQMAN_VERSES.filter((v) =>
              seg.verses.includes(v.number),
            );

            return (
              <article
                key={seg.id}
                className={`p-5 sm:p-6 rounded-3xl border transition-all duration-200 flex flex-col justify-between ${
                  isActive
                    ? 'bg-[#FFFFFF] border-[#1F3DFF] shadow-[0_12px_32px_-16px_rgba(31,61,255,0.3)]'
                    : 'bg-[#FFFFFF] border-[#141414]/10 hover:border-[#1F3DFF]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#141414]/10">
                    <span
                      className={`font-persian text-xs font-bold ${
                        isActive ? 'text-[#1F3DFF]' : 'text-[#141414]'
                      }`}
                    >
                      {seg.label}
                    </span>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="font-persian text-[11px] tabular-nums text-[#6F6F6A]">
                        {formatTimeMMSS(seg.startSec)} – {formatTimeMMSS(seg.endSec)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSeekTo(seg.startSec, true)}
                        aria-label={`پخش ${seg.label}`}
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F2F2F0] hover:bg-[#1F3DFF] hover:text-[#FFFFFF] text-[#141414] transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(seg.id, seg.text, seg.label)}
                        aria-label="کپی ترجمه"
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F2F2F0] hover:bg-[#141414] hover:text-[#FFFFFF] text-[#141414] transition-colors cursor-pointer"
                      >
                        {copiedId === seg.id ? (
                          <Check className="w-3.5 h-3.5 text-[#1F3DFF]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p
                    onClick={() => onSeekTo(seg.startSec, true)}
                    className={`font-persian text-sm sm:text-[15px] leading-[1.95] cursor-pointer ${
                      isActive ? 'text-[#1F3DFF] font-medium' : 'text-[#141414]/90'
                    }`}
                  >
                    {seg.text}
                  </p>
                </div>

                {versesInSegment.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#141414]/8 flex flex-wrap items-center gap-2">
                    {versesInSegment.map((v) => (
                      <button
                        key={v.number}
                        type="button"
                        onClick={() => onSelectVerse(v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-[11px] font-persian bg-[#F2F2F0] hover:bg-[#1F3DFF] hover:text-[#FFFFFF] text-[#141414] transition-colors cursor-pointer"
                      >
                        <Info className="w-3 h-3" />
                        <span>توضیحات آیه {toPersianDigits(v.number)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <p className="font-persian text-sm text-[#6F6F6A] py-8 text-center">
            موردی یافت نشد.
          </p>
        )}
      </div>
    </section>
  );
}
