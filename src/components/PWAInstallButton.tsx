import { useState } from 'react';
import { Download, X } from 'lucide-react';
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
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#259460] text-white text-sm font-semibold hover:bg-[#1D7A4F] dark:bg-[#2DA36C] dark:hover:bg-[#38B87C] transition-colors whitespace-nowrap"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        تثبيت التطبيق على الجهاز
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#DCF4E6] text-[#1A6B45] hover:bg-[#CBEBD8] dark:bg-[#183326] dark:text-[#78D9A8] dark:hover:bg-[#214534] text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          إضافة إلى الشاشة الرئيسية
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#172720] border border-[#DCE5DC] dark:border-[#263D32] p-6 shadow-xl text-right">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0]">تثبيت على iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق الدليل"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#163024] dark:text-[#EDF5F0] hover:bg-[#F4F1EA] dark:hover:bg-[#21352C]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed list-decimal pr-5">
                <li>اضغط على زر المشاركة في شريط Safari بالأسفل.</li>
                <li>مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية».</li>
                <li>استمتع بتطبيق نبتتي دون إنترنت في أي وقت.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#259460] text-white font-semibold text-sm"
              >
                حسنًا، فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
      يمكنك تثبيت «نبتتي» من قائمة المتصفح عبر اختيار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
    </p>
  );
}
