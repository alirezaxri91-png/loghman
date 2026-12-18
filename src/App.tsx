import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Volume2, VolumeX, WifiOff } from 'lucide-react';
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
  SURAH_LUQMAN_VERSES,
  SURAH_META,
  SurahVerse,
} from './data/surahLuqman';
import { soundEngine } from './audio/soundEngine';

const BOOKMARKS_KEY = 'luqman_bookmarked_verses_v2';

function getAudioCandidates(): string[] {
  if (typeof window === 'undefined') return ['./audio/surah-luqman.mp3'];
  const candidates = [
    new URL('audio/surah-luqman.mp3', window.location.href).href,
    './audio/surah-luqman.mp3',
    '/audio/surah-luqman.mp3',
    '/api/audio',
  ];
  return Array.from(new Set(candidates));
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [selectedVerse, setSelectedVerse] = useState<SurahVerse | null>(null);
  const [highlightedVerseNumber, setHighlightedVerseNumber] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);

  // Synced Audio Player State (00:00 to 20:14)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const candidateIndexRef = useRef(0);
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

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize HTMLAudioElement with static bundled MP3 first (works on GitHub Pages + localhost)
  useEffect(() => {
    const candidates = getAudioCandidates();
    candidateIndexRef.current = 0;
    const audio = new Audio(candidates[0]);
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

    const onCanPlay = () => {
      setFallbackSyncMode(false);
      setAudioError(null);
    };

    const onEnded = () => {
      setIsPlaying(false);
    };

    const onError = () => {
      const nextIdx = candidateIndexRef.current + 1;
      if (nextIdx < candidates.length) {
        candidateIndexRef.current = nextIdx;
        audio.src = candidates[nextIdx];
        audio.load();
        return;
      }
      setFallbackSyncMode(true);
      setAudioError(
        'در اتصال به فایل صوتی خطایی رخ داد؛ حالت هم‌گام‌سازی زنده متن فعال شد.',
      );
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      if (fallbackTimerRef.current) clearInterval(fallbackTimerRef.current);
    };
  }, []);

  // Fallback timer if offline / unreachable so live highlight still works smoothly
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

  const startRealAudioPlayback = useCallback(async (audio: HTMLAudioElement, targetTime?: number) => {
    const candidates = getAudioCandidates();

    const tryPlaySource = async (src?: string) => {
      if (src) {
        audio.src = src;
        audio.load();
      }
      if (typeof targetTime === 'number') {
        try {
          audio.currentTime = targetTime;
        } catch {
          // ignore if metadata not yet loaded
        }
      }
      await audio.play();
      setFallbackSyncMode(false);
      setAudioError(null);
      setIsPlaying(true);
    };

    try {
      const needsReset = audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
      await tryPlaySource(needsReset ? candidates[0] : undefined);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      for (let i = 0; i < candidates.length; i++) {
        try {
          candidateIndexRef.current = i;
          await tryPlaySource(candidates[i]);
          return;
        } catch (retryErr) {
          if (retryErr instanceof DOMException && retryErr.name === 'AbortError') {
            return;
          }
        }
      }
      setFallbackSyncMode(true);
      setAudioError(
        'امکان پخش مستقیم فایل صوتی در این مرورگر نبود؛ حالت هم‌گام‌سازی زنده متن فعال شد.',
      );
      setIsPlaying(true);
    }
  }, []);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      if (!fallbackSyncMode) audio.pause();
      setIsPlaying(false);
      return;
    }

    const startTime = currentTime >= SURAH_AUDIO_END_SEC ? 0 : currentTime;
    if (currentTime >= SURAH_AUDIO_END_SEC) {
      setCurrentTime(0);
    }

    if (fallbackSyncMode && !isOnline) {
      setIsPlaying(true);
      return;
    }

    setAudioError(null);
    void startRealAudioPlayback(audio, startTime);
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
      if (autoPlay) {
        if (fallbackSyncMode && !isOnline) {
          setIsPlaying(true);
        } else if (audio && !isPlaying) {
          void startRealAudioPlayback(audio, clamped);
        }
      }
    },
    [fallbackSyncMode, isOnline, isPlaying, startRealAudioPlayback],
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
              onClick={() => scrollToSection('surah-qa')}
              className="hover:text-[#1F3DFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              ۶۰ پرسش و پاسخ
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

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 z-50 flex items-center justify-center sm:justify-start gap-2.5 bg-[#141414] text-[#FFFFFF] px-4 py-3 rounded-2xl shadow-xl font-persian text-xs sm:text-sm border border-[#FFFFFF]/15"
        >
          <WifiOff className="w-4 h-4 text-[#C4A661] shrink-0" />
          <span>شما آفلاین هستید؛ متن آیات، ترجمه و تاریخچهٔ گفت‌وگو در دسترس است.</span>
        </div>
      )}
    </div>
  );
}
