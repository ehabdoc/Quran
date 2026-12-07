import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="تثبيت التطبيق"
        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D8D0C1] bg-[#F3EFE6]/70 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
        <span className="hidden sm:inline">تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="تثبيت على الشاشة الرئيسية"
          className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D8D0C1] bg-[#F3EFE6]/70 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE5D9] dark:border-[#262A30] dark:bg-[#181B1F] dark:text-[#ECE8DF] dark:hover:bg-[#22262B] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-[#1E5631] dark:text-[#34D399]" aria-hidden="true" />
          <span className="hidden sm:inline">تثبيت</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#E5DFD3] bg-[#FAF7F0] p-5 shadow-xl dark:border-[#262A30] dark:bg-[#181B1F]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 dark:border-[#262A30]">
                <h3
                  id="ios-install-title"
                  className="text-base font-bold text-[#1C1917] dark:text-[#ECE8DF]"
                >
                  تثبيت التطبيق على iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#57534E] hover:bg-[#EBE5D9] dark:text-[#A8A29E] dark:hover:bg-[#22262B] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 list-decimal space-y-2 pr-5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                <li>اضغط على زر المشاركة (Share) في شريط متصفح Safari.</li>
                <li>مرر للأسفل واختر «إضافة إلى الصفحة الرئيسية» (Add to Home Screen).</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[40px] rounded-xl bg-[#1E5631] py-2 text-xs font-semibold text-white hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
