import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Volume2, VolumeX } from 'lucide-react';
import Quran3DScene from './components/Quran3DScene';
import QuranBookSection from './components/QuranBookSection';
import TranslationsSection from './components/TranslationsSection';
import LuqmanBotSection, { BotAction } from './components/LuqmanBotSection';
import WisdomMap from './components/WisdomMap';
import FooterSection from './components/FooterSection';
import NavigationOverlay from './components/NavigationOverlay';
import {
  QURAN_BOOK_PAGES,
  SURAH_AUDIO_END_SEC,
  SURAH_AUDIO_URL,
  SURAH_LUQMAN_VERSES,
  SURAH_META,
  SurahVerse,
} from './data/surahLuqman';
import { soundEngine } from './audio/soundEngine';

const BOOKMARKS_KEY = 'luqman_bookmarked_verses_v2';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<SurahVerse | null>(null);
  const [highlightedVerseNumber, setHighlightedVerseNumber] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);

  // Synced Audio Player State (00:00 to 20:14)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const triedDirectAudioRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [fallbackSyncMode, setFallbackSyncMode] = useState(false);

  const [bookmarkedVerses, setBookmarkedVerses] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedVerses));
    } catch {
      // ignore
    }
  }, [bookmarkedVerses]);

  // Initialize HTMLAudioElement with /api/audio streaming proxy first, falling back to direct URL
  useEffect(() => {
    const audio = new Audio('/api/audio');
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (audio.currentTime >= SURAH_AUDIO_END_SEC) {
        audio.pause();
        audio.currentTime = SURAH_AUDIO_END_SEC;
        setCurrentTime(SURAH_AUDIO_END_SEC);
        setIsPlaying(false);
        return;
      }
      setCurrentTime(audio.currentTime);
    };

    const onEnded = () => {
      setIsPlaying(false);
    };

    const onError = () => {
      if (!triedDirectAudioRef.current) {
        triedDirectAudioRef.current = true;
        audio.src = SURAH_AUDIO_URL;
        audio.load();
        return;
      }
      setFallbackSyncMode(true);
      setAudioError(
        'دسترسی مستقیم به فایل صوتی برقرار نشد؛ حالت هم‌گام‌سازی خودکار متن فعال شد تا هایلایت زنده آیات بدون توقف کار کند.',
      );
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      if (fallbackTimerRef.current) clearInterval(fallbackTimerRef.current);
    };
  }, []);

  // Fallback timer if MP3 host is unreachable so live highlight still works smoothly
  useEffect(() => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (fallbackSyncMode && isPlaying) {
      fallbackTimerRef.current = window.setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= SURAH_AUDIO_END_SEC) {
            setIsPlaying(false);
            return SURAH_AUDIO_END_SEC;
          }
          return prev + 0.25;
        });
      }, 250);
    }
    return () => {
      if (fallbackTimerRef.current) {
        clearInterval(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, [fallbackSyncMode, isPlaying]);

  const handleGoToPage = useCallback(
    (targetPage: number, playSound = true) => {
      if (targetPage < 1 || targetPage > QURAN_BOOK_PAGES.length) return;
      setCurrentPage((prev) => {
        if (prev === targetPage) return prev;
        setFlipDirection(targetPage > prev ? 1 : -1);
        if (playSound) {
          soundEngine.playPageTurn(targetPage > prev ? 1.05 : 0.92);
        }
        return targetPage;
      });
    },
    [],
  );

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      if (!fallbackSyncMode) audio.pause();
      setIsPlaying(false);
      return;
    }

    if (currentTime >= SURAH_AUDIO_END_SEC) {
      setCurrentTime(0);
      if (!fallbackSyncMode) audio.currentTime = 0;
    }

    if (fallbackSyncMode) {
      setIsPlaying(true);
      return;
    }

    setAudioError(null);
    void audio
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        if (!triedDirectAudioRef.current) {
          triedDirectAudioRef.current = true;
          audio.src = SURAH_AUDIO_URL;
          void audio
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {
              setFallbackSyncMode(true);
              setAudioError(
                'امکان پخش مستقیم فایل صوتی در این مرورگر نبود؛ حالت هم‌گام‌سازی زنده متن فعال شد.',
              );
              setIsPlaying(true);
            });
          return;
        }
        setFallbackSyncMode(true);
        setAudioError(
          'امکان پخش مستقیم فایل صوتی در این مرورگر نبود؛ حالت هم‌گام‌سازی زنده متن فعال شد.',
        );
        setIsPlaying(true);
      });
  };

  const handleSeekTo = useCallback(
    (seconds: number, autoPlay = false) => {
      const clamped = Math.max(0, Math.min(SURAH_AUDIO_END_SEC, seconds));
      setCurrentTime(clamped);
      const audio = audioRef.current;
      if (audio && !fallbackSyncMode) {
        try {
          audio.currentTime = clamped;
        } catch {
          // ignore if metadata not yet loaded
        }
      }
      if (autoPlay && !isPlaying) {
        if (fallbackSyncMode) {
          setIsPlaying(true);
        } else if (audio) {
          void audio
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {
              setFallbackSyncMode(true);
              setIsPlaying(true);
            });
        }
      }
    },
    [fallbackSyncMode, isPlaying],
  );

  const handleToggleMute = () => {
    const next = !soundMuted;
    soundEngine.setMuted(next);
    setSoundMuted(next);
  };

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleToggleBookmark = (num: number) => {
    setBookmarkedVerses((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b),
    );
  };

  const handleExecuteBotAction = useCallback(
    (action: BotAction, openDetails = false) => {
      soundEngine.unlock();
      if (action.type === 'verse') {
        const verse = SURAH_LUQMAN_VERSES.find((v) => v.number === action.verseNumber);
        if (!verse) return;
        handleGoToPage(verse.pageNumber, true);
        setHighlightedVerseNumber(verse.number);
        scrollToSection('quran-book');
        window.setTimeout(() => {
          document.getElementById(`quran-verse-${verse.number}`)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }, 420);
        if (openDetails) {
          setSelectedVerse(verse);
        }
      } else if (action.type === 'play_verse') {
        const verse = SURAH_LUQMAN_VERSES.find((v) => v.number === action.verseNumber);
        if (!verse) return;
        handleGoToPage(verse.pageNumber, true);
        setHighlightedVerseNumber(verse.number);
        handleSeekTo(verse.recitationStartSec, true);
        scrollToSection('quran-book');
      } else if (action.type === 'page') {
        handleGoToPage(action.pageNumber, true);
        scrollToSection('quran-book');
      } else if (action.type === 'section') {
        scrollToSection(action.sectionId);
      }
    },
    [handleGoToPage, handleSeekTo, scrollToSection],
  );

  return (
    <div className="min-h-screen w-full bg-[#FFFFFF] text-[#141414]">
      {/* Sticky Minimal Top Navigation Bar (Zero English LUQMAN, soft rounded mobile touch targets) */}
      <header className="sticky top-0 z-40 w-full bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#141414]/10">
        <div className="max-w-[1320px] mx-auto px-3.5 sm:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="گشودن منو"
              className="w-11 h-11 flex items-center justify-center rounded-2xl text-[#141414] hover:bg-[#F2F2F0] hover:text-[#1F3DFF] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="#hero-journey"
              className="font-persian text-base font-extrabold text-[#141414] whitespace-nowrap"
            >
              {SURAH_META.persianTitle}
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-persian font-medium text-[#6F6F6A]">
            <button
              type="button"
              onClick={() => scrollToSection('quran-book')}
              className="hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              صفحات قرآن
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('luqman-bot')}
              className="hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              لقمان‌بات
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('all-translations')}
              className="hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              همهٔ ترجمه‌ها
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('wisdom-map')}
              className="hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              نقشهٔ حکمت
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              handleToggleMute();
            }}
            aria-label={soundMuted ? 'وصل صدای ورق‌زدن' : 'قطع صدای ورق‌زدن'}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-persian border border-[#141414]/15 hover:border-[#1F3DFF] text-[#141414] transition-colors cursor-pointer shrink-0"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#1F3DFF]" />
            )}
            <span className="hidden sm:inline">صدای ورق‌زدن</span>
          </button>
        </div>
      </header>

      <main>
        {/* 01. 3D Scroll-Driven Holy Quran (NO Rehal, NO Stage Labels Dock) */}
        <Quran3DScene onJumpToBook={() => scrollToSection('quran-book')} />

        {/* 02. Open Illuminated Quran Book + Synced Audio + Live Highlight + Verse Details */}
        <QuranBookSection
          currentPage={currentPage}
          flipDirection={flipDirection}
          onGoToPage={handleGoToPage}
          highlightedVerseNumber={highlightedVerseNumber}
          currentTime={currentTime}
          isPlaying={isPlaying}
          audioError={audioError}
          onTogglePlay={handleTogglePlay}
          onSeekTo={handleSeekTo}
          selectedVerse={selectedVerse}
          onSelectVerse={setSelectedVerse}
          bookmarkedVerses={bookmarkedVerses}
          onToggleBookmark={handleToggleBookmark}
        />

        {/* 03. Equipped Luqman Bot (Quranic Q&A + Smart Site Navigation) */}
        <LuqmanBotSection onExecuteAction={handleExecuteBotAction} />

        {/* 04. Separate Cool Section for All Translations (Ali Maleki) */}
        <TranslationsSection
          currentTime={currentTime}
          onSeekTo={handleSeekTo}
          onSelectVerse={(verse) => setSelectedVerse(verse)}
        />

        {/* 05. Interactive Wisdom Map */}
        <WisdomMap onSelectVerse={(verse) => setSelectedVerse(verse)} />
      </main>

      <FooterSection onReturnToTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

      <NavigationOverlay
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={scrollToSection}
        soundMuted={soundMuted}
        onToggleMute={handleToggleMute}
      />
    </div>
  );
}
