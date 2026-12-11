import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'light' | 'dark';
}

export default function PWAInstallButton({ variant = 'light' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-persian font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
          variant === 'dark'
            ? 'bg-[#FFFFFF]/12 text-[#FFFFFF] border border-[#FFFFFF]/20 hover:bg-[#FFFFFF]/20'
            : 'bg-[#FFFFFF] text-[#141414] border border-[#141414]/15 hover:border-[#1F3DFF] hover:text-[#1F3DFF] shadow-2xs'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>نصب برنامه</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#141414]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب برنامه"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-[#FFFFFF] text-[#141414] border border-[#141414]/15 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl text-right"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#141414]/10">
              <h3 className="font-persian text-base font-bold text-[#141414]">
                نصب وب‌اپلیکیشن سورهٔ لقمان
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن"
                className="w-10 h-10 flex items-center justify-center rounded-xl border border-[#141414]/15 hover:border-[#141414] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 space-y-2.5 font-persian text-sm text-[#141414]/85 leading-[1.85]">
                <p>
                  ۱. در نوار پایین مرورگر Safari دکمهٔ <strong>اشتراک‌گذاری (Share)</strong> را
                  بزنید.
                </p>
                <p>
                  ۲. صفحه را کمی به پایین بکشید و گزینهٔ <strong>Add to Home Screen</strong> را
                  انتخاب کنید.
                </p>
                <p>
                  ۳. روی <strong>Add</strong> بزنید تا برنامه روی صفحهٔ اصلی آیفون یا آیپد نصب شود.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 font-persian text-sm text-[#141414]/85 leading-[1.85]">
                <p>
                  ۱. اگر صفحه داخل پیش‌نمایش باز است، ابتدا آدرس را در یک تب مستقیم مرورگر Chrome
                  باز کنید.
                </p>
                <p>
                  ۲. در نوار آدرس بالای کروم روی آیکون <strong>نصب (Install)</strong> بزنید، یا از
                  منوی سه نقطهٔ مرورگر گزینهٔ <strong>افزودن به صفحهٔ اصلی / Install app</strong>{' '}
                  را انتخاب کنید.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] text-xs font-persian font-semibold hover:bg-[#1530C8] transition-colors cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
