import { X } from 'lucide-react';
import { useEffect } from 'react';

interface TajweedGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TajweedRuleItem {
  title: string;
  swatchClass: string;
  exampleColorClass: string;
  duration: string;
  description: string;
  example: string;
}

const TAJWEED_RULES: TajweedRuleItem[] = [
  {
    title: 'المد اللازم',
    swatchClass: 'bg-[#b50000] dark:bg-[#e30000]',
    exampleColorClass: 'text-[#b50000] dark:text-[#e30000]',
    duration: '٦ حركات لزوماً',
    description: 'حرف مد يليه حرف مشدد أو ساكن سكوناً أصلياً في كلمة واحدة أو حرف مقطع.',
    example: 'وَلَا ٱلضَّالِّينَ · الم',
  },
  {
    title: 'المد الواجب المتصل',
    swatchClass: 'bg-[#f40000] dark:bg-[#ff5e8e]',
    exampleColorClass: 'text-[#f40000] dark:text-[#ff5e8e]',
    duration: '٤ إلى ٥ حركات',
    description: 'حرف مد تليه همزة في الكلمة نفسها.',
    example: 'جَاءَ · ٱلسَّمَاءِ · أُو۟لَـٰئِكَ',
  },
  {
    title: 'المد الجائز المنفصل والعارض للسكون',
    swatchClass: 'bg-[#ff7b00] dark:bg-[#ff8e3b]',
    exampleColorClass: 'text-[#ff7b00] dark:text-[#ff8e3b]',
    duration: '٢ أو ٤ أو ٦ حركات',
    description: 'مد منفصل بين كلمتين (حرف مد في آخر كلمة وهمزة في أول التالية)، أو مد عارض عند الوقف.',
    example: 'فِىٓ أَنفُسِكُمْ · ٱلْعَـٰلَمِينَ',
  },
  {
    title: 'المد الطبيعي والصلة الصغرى',
    swatchClass: 'bg-[#ce9e00] dark:bg-[#ffc1e0]',
    exampleColorClass: 'text-[#ce9e00] dark:text-[#ffc1e0]',
    duration: 'حركتان',
    description: 'مد أصلي أو ألف صغيرة أو صلة صغرى لا تتبعها همزة ولا سكون.',
    example: 'مَـٰلِكِ · إِنَّهُۥ كَانَ',
  },
  {
    title: 'الغنة والإخفاء والإدغام بغنة والإقلاب',
    swatchClass: 'bg-[#09b000] dark:bg-[#26b55d]',
    exampleColorClass: 'text-[#09b000] dark:text-[#26b55d]',
    duration: 'غنة بمقدار حركتين',
    description: 'صوت يخرج من الخيشوم في النون والميم المشددتين، وأحكام النون الساكنة والتنوين.',
    example: 'مِن شَرِّ · إِنَّ ٱللَّهَ · مِن بَعْدِ',
  },
  {
    title: 'القلقلة',
    swatchClass: 'bg-[#2fadff] dark:bg-[#00deff]',
    exampleColorClass: 'text-[#2fadff] dark:text-[#00deff]',
    duration: 'اضطراب الصوت عند السكون',
    description: 'اهتزاز الصوت في حروف (ق ط ب ج د) عند سكونها وصلاً أو وقفاً.',
    example: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ · ٱلْفَلَقِ',
  },
  {
    title: 'التفخيم',
    swatchClass: 'bg-[#3f48e6] dark:bg-[#3c84d5]',
    exampleColorClass: 'text-[#3f48e6] dark:text-[#3c84d5]',
    duration: 'تسمين صوت الحرف',
    description: 'تضخيم الحرف في حروف الاستعلاء (خص ضغط قظ) والراء المفخمة ولام لفظ الجلالة المفخمة.',
    example: 'ٱلصِّرَٰطَ · بِسْمِ ٱللَّهِ',
  },
  {
    title: 'حروف لا تُلفظ (همزة الوصل واللام الشمسية)',
    swatchClass: 'bg-[#a5a5a5] dark:bg-[#9d9999]',
    exampleColorClass: 'text-[#a5a5a5] dark:text-[#9d9999]',
    duration: 'تسقط في النطق',
    description: 'همزة الوصل في درج الكلام، واللام الشمسية المدغمة، والحروف الصامتة أو المدغمة إدغاماً كاملاً.',
    example: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
  },
];

export function TajweedGuideModal({ isOpen, onClose }: TajweedGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tajweed-guide-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#E5DFD3] bg-[#FAF7F0] shadow-xl sm:rounded-2xl dark:border-[#262A30] dark:bg-[#181B1F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DFD3] px-5 py-4 dark:border-[#262A30]">
          <div>
            <h2
              id="tajweed-guide-title"
              className="font-mushaf-title text-xl font-bold text-[#1C1917] dark:text-[#ECE8DF]"
            >
              دليل ألوان التجويد
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              دلالة الألوان المعتمدة في خط مصحف المدينة للتجويد (QCF V4)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق دليل التجويد"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#57534E] transition-colors hover:bg-[#EBE5D9] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#22262B] dark:hover:text-[#ECE8DF] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[#E5DFD3] overflow-y-auto px-5 py-2 dark:divide-[#262A30]">
          {TAJWEED_RULES.map((rule) => (
            <div key={rule.title} className="flex items-start gap-4 py-3.5">
              <span
                aria-hidden="true"
                className={`mt-1 h-5 w-5 shrink-0 rounded-md border border-black/10 dark:border-white/15 ${rule.swatchClass}`}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1C1917] dark:text-[#ECE8DF]">
                    {rule.title}
                  </h3>
                  <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                    {rule.duration}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                  {rule.description}
                </p>
                <p className={`font-mushaf-title text-base font-medium ${rule.exampleColorClass}`}>
                  {rule.example}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[#E5DFD3] px-5 py-3 text-left dark:border-[#262A30]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-[#1E5631] px-5 py-2 text-xs font-medium text-white hover:bg-[#164225] dark:bg-[#166534] dark:hover:bg-[#15803D] cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
