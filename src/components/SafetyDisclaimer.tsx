import { ShieldAlert } from 'lucide-react';

export function SafetyDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={`rounded-2xl bg-[#FFF3C4] border border-[#EED784] text-[#6B4700] dark:bg-[#302813] dark:border-[#59491E] dark:text-[#F5D67D] flex items-start gap-3 ${
        compact ? 'p-3 text-xs' : 'p-4 text-sm'
      }`}
    >
      <ShieldAlert className="w-5 h-5 shrink-0 text-[#B87B00] dark:text-[#F3C852] mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed font-medium">
        تنبيه أمان إلزامي: نتائج الكاميرا والتعرف الآلي استرشادية فقط، ولا تغني أبدًا عن التحقق من مختص زراعي أو طبي قبل تذوق أي نبتة أو لمسها أو الحكم على سمّيتها للأطفال والحيوانات الأليفة.
      </p>
    </div>
  );
}
