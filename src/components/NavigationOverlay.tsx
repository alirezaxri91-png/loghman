import { X, Volume2, VolumeX } from 'lucide-react';
import { SURAH_META } from '../data/surahLuqman';
import PWAInstallButton from './PWAInstallButton';

interface NavigationOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (targetId: string) => void;
  soundMuted: boolean;
  onToggleMute: () => void;
}

const MENU_ITEMS = [
  { id: 'hero-journey', label: 'نمای سه‌بعدی قرآن' },
  { id: 'quran-book', label: 'صفحات قرآن و تلاوت هم‌زمان' },
  { id: 'surah-qa', label: '۶۰ پرسش و پاسخ سورهٔ لقمان' },
  { id: 'all-translations', label: 'همهٔ ترجمه‌ها (علی ملکی)' },
  { id: 'wisdom-map', label: 'نقشهٔ حکمت' },
];

export default function NavigationOverlay({
  isOpen,
  onClose,
  onNavigate,
  soundMuted,
  onToggleMute,
}: NavigationOverlayProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#141414] flex flex-col justify-between p-5 sm:p-8 md:p-12 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="منوی ناوبری"
    >
      <div className="max-w-[1320px] w-full mx-auto flex items-center justify-between pb-5 border-b border-[#141414]/12">
        <span className="font-persian text-lg font-bold text-[#141414]">
          {SURAH_META.persianTitle}
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="بستن منو"
          className="w-11 h-11 flex items-center justify-center rounded-2xl border border-[#141414]/15 text-[#141414] hover:border-[#1F3DFF] hover:text-[#1F3DFF] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="max-w-[1320px] w-full mx-auto py-8 space-y-2">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.id);
              onClose();
            }}
            className="w-full text-right px-4 py-4 sm:py-5 rounded-2xl border border-transparent hover:bg-[#F2F2F0] hover:border-[#1F3DFF]/30 group transition-all cursor-pointer flex items-center justify-between"
          >
            <span className="font-persian text-xl sm:text-3xl font-bold text-[#141414] group-hover:text-[#1F3DFF] transition-colors">
              {item.label}
            </span>
          </button>
        ))}
      </nav>

      <div className="max-w-[1320px] w-full mx-auto pt-5 border-t border-[#141414]/12 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-persian border border-[#141414]/15 text-[#141414] hover:border-[#1F3DFF] cursor-pointer transition-colors"
        >
          {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#1F3DFF]" />}
          <span>{soundMuted ? 'وصل صدای ورق‌زدن' : 'قطع صدای ورق‌زدن'}</span>
        </button>

        <PWAInstallButton />
      </div>
    </div>
  );
}
