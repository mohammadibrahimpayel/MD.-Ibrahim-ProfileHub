import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  FileText,
  Globe,
  Moon,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type { Language, ThemeMode } from '../data/portfolioData';

interface DisplaySettingsModalProps {
  isOpen: boolean;
  lang: Language;
  theme: ThemeMode;
  onClose: () => void;
  onChangeTheme: (next: ThemeMode) => void;
  onChangeLanguage: (next: Language) => void;
  onOpenCvModal: () => void;
}

export function DisplaySettingsModal({
  isOpen,
  lang,
  theme,
  onClose,
  onChangeTheme,
  onChangeLanguage,
  onOpenCvModal,
}: DisplaySettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isDark = theme === 'dark';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'bn' ? 'অপশন ও ডিসপ্লে সেটিংস' : 'Options & Display Settings'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#07090D]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-2xl ${
              isDark
                ? 'border-[#242A36] bg-[#0D1017] text-[#F4F1EA]'
                : 'border-[#DFD8CA] bg-[#FBF9F4] text-[#111318]'
            }`}
          >
            {/* Gold top hairline */}
            <div className="luxury-gold-rule h-[2px] w-full" aria-hidden="true" />

            {/* Modal Header */}
            <div
              className={`flex items-center justify-between border-b px-5 py-4 ${
                isDark ? 'border-[#1E232E]' : 'border-[#E5DFD3]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    isDark
                      ? 'border-[#2A303E] bg-[#141822] text-[#E5C158]'
                      : 'border-[#D4CCB8] bg-white text-[#9E7322]'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-editorial text-base font-bold leading-tight">
                    {lang === 'bn' ? 'অপশন ও সেটিংস' : 'Options & Settings'}
                  </h2>
                  <p
                    className={`text-[11px] ${
                      isDark ? 'text-[#989CA8]' : 'text-[#5B606B]'
                    }`}
                  >
                    {lang === 'bn'
                      ? 'ডিসপ্লে মোড, ভাষা ও দ্রুত শর্টকাট'
                      : 'Display appearance, language & quick tools'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'bn' ? 'সেটিংস বন্ধ করুন' : 'Close settings'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  isDark
                    ? 'border-[#2A303E] bg-[#141822] text-[#D4D0C5] hover:border-[#E5C158] hover:text-white'
                    : 'border-[#E3DDD1] bg-white text-[#525660] hover:border-[#B8862D] hover:text-[#111318]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Theme Mode Selection */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isDark ? 'text-[#A1A6B3]' : 'text-[#525660]'
                    }`}
                  >
                    {lang === 'bn' ? 'ডিসপ্লে থিম মোড' : 'Display Appearance'}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isDark ? 'text-[#E5C158]' : 'text-[#9E7322]'
                    }`}
                  >
                    {lang === 'bn' ? 'ওপেনে ডিফল্ট: সাদা মোড' : 'Default: Light Mode'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Light Mode Card */}
                  <button
                    type="button"
                    data-testid="settings-theme-light"
                    onClick={() => onChangeTheme('light')}
                    className={`group relative flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      !isDark
                        ? 'border-[#B8862D] bg-white text-[#111318] ring-2 ring-[#B8862D]/25 shadow-sm'
                        : 'border-[#242A36] bg-[#141822] text-[#E6E2D8] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <div className="mb-2.5 flex w-full items-center justify-between">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                          !isDark
                            ? 'border-[#E5DFD3] bg-[#FBF9F4] text-[#9E7322]'
                            : 'border-[#2A303E] bg-[#0B0D12] text-[#E5C158]'
                        }`}
                      >
                        <Sun className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {!isDark && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0B0D12] text-[#F6F3EC]">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold">
                      {lang === 'bn' ? 'সাদা মোড' : 'Light Mode'}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] ${
                        !isDark ? 'text-[#5B606B]' : 'text-[#989CA8]'
                      }`}
                    >
                      {lang === 'bn' ? 'পরিষ্কার ডে-টাইম লুক' : 'Crisp alabaster ivory'}
                    </span>
                  </button>

                  {/* Dark Mode Card */}
                  <button
                    type="button"
                    data-testid="settings-theme-dark"
                    onClick={() => onChangeTheme('dark')}
                    className={`group relative flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      isDark
                        ? 'border-[#E5C158] bg-[#0B0D12] text-[#F6F3EC] ring-2 ring-[#E5C158]/30 shadow-md'
                        : 'border-[#DFD8CA] bg-[#10141D] text-[#F4F1EA] hover:border-[#B8862D]'
                    }`}
                  >
                    <div className="mb-2.5 flex w-full items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A303E] bg-[#161B26] text-[#E5C158]">
                        <Moon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {isDark && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#E5C158] text-[#07090D]">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-white">
                      {lang === 'bn' ? 'ডার্ক মোড' : 'Dark Mode'}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#A1A6B3]">
                      {lang === 'bn' ? 'অবসিডিয়ান নাইট লুক' : 'Sovereign obsidian night'}
                    </span>
                  </button>
                </div>

                <p
                  className={`mt-2 text-[11.5px] leading-relaxed ${
                    isDark ? 'text-[#989CA8]' : 'text-[#5B606B]'
                  }`}
                >
                  {lang === 'bn'
                    ? 'ওয়েবসাইট ওপেন করলে সবসময় সাদা মোড থাকে। প্রয়োজন অনুযায়ী ডার্ক মোডে পরিবর্তন করতে পারবেন।'
                    : 'The site always opens cleanly in Light Mode first. Switch to Dark Mode whenever you prefer.'}
                </p>
              </div>

              {/* Language Setting */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isDark ? 'text-[#A1A6B3]' : 'text-[#525660]'
                    }`}
                  >
                    {lang === 'bn' ? 'ভাষা / Language' : 'Language'}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isDark ? 'text-[#E5C158]' : 'text-[#9E7322]'
                    }`}
                  >
                    {lang === 'bn' ? 'ওপেনে ডিফল্ট: English' : 'Default: English'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="settings-lang-en"
                    onClick={() => onChangeLanguage('en')}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      lang === 'en'
                        ? isDark
                          ? 'border-[#E5C158] bg-[#E5C158] text-[#07090D]'
                          : 'border-[#1E232E] bg-[#0B0D12] text-[#F6F3EC]'
                        : isDark
                          ? 'border-[#242A36] bg-[#141822] text-[#F4F1EA] hover:border-[#E5C158]'
                          : 'border-[#DFD8CA] bg-white text-[#111318] hover:border-[#B8862D]'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>English</span>
                  </button>
                  <button
                    type="button"
                    data-testid="settings-lang-bn"
                    onClick={() => onChangeLanguage('bn')}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      lang === 'bn'
                        ? isDark
                          ? 'border-[#E5C158] bg-[#E5C158] text-[#07090D]'
                          : 'border-[#1E232E] bg-[#0B0D12] text-[#F6F3EC]'
                        : isDark
                          ? 'border-[#242A36] bg-[#141822] text-[#F4F1EA] hover:border-[#E5C158]'
                          : 'border-[#DFD8CA] bg-white text-[#111318] hover:border-[#B8862D]'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>বাংলা</span>
                  </button>
                </div>
              </div>

              {/* Quick Document Shortcut */}
              <div
                className={`border-t pt-4 ${
                  isDark ? 'border-[#1E232E]' : 'border-[#E5DFD3]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCvModal();
                  }}
                  className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    isDark
                      ? 'border-[#242A36] bg-[#141822] text-[#F4F1EA] hover:border-[#E5C158]'
                      : 'border-[#DFD8CA] bg-white text-[#111318] hover:border-[#B8862D]'
                  }`}
                >
                  <FileText
                    className={`h-3.5 w-3.5 ${isDark ? 'text-[#E5C158]' : 'text-[#9E7322]'}`}
                    aria-hidden="true"
                  />
                  <span>{lang === 'bn' ? 'অফিশিয়াল সিভি দেখুন' : 'View Official CV'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
