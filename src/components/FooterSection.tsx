import { ArrowUp } from 'lucide-react';
import { SURAH_META } from '../data/surahLuqman';
import PWAInstallButton from './PWAInstallButton';

interface FooterSectionProps {
  onReturnToTop: () => void;
}

export default function FooterSection({ onReturnToTop }: FooterSectionProps) {
  return (
    <footer className="w-full bg-[#141414] text-[#FFFFFF] py-10 border-t border-[#141414]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-right">
        <div className="space-y-1.5 font-persian">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-sm">
            <span className="font-bold">{SURAH_META.persianTitle}</span>
            <span className="text-[#FFFFFF]/35" aria-hidden="true">
              ·
            </span>
            <span className="text-[#FFFFFF]/70">ترجمه {SURAH_META.translatorName}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/85 font-medium">
            ساخته شده توسط: علیرضا حاتمی با عشق ❤️
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <PWAInstallButton variant="dark" />
          <button
            type="button"
            onClick={onReturnToTop}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-persian bg-[#1F3DFF] text-[#FFFFFF] font-semibold hover:bg-[#1530C8] transition-colors cursor-pointer"
          >
            <span>بازگشت به بالا</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
