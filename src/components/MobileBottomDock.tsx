import { Briefcase, Calendar, FileText, PhoneCall, QrCode } from 'lucide-react';
import type { Language } from '../data/portfolioData';
import { LIVE_CHAT_BRAND_NAME } from '../utils/portfolioLogic';

interface MobileBottomDockProps {
  lang: Language;
  visible: boolean;
  onScrollToSection: (id: string) => void;
  onOpenCvModal: () => void;
  onOpenInterviewDeck: () => void;
  onOpenConnect: () => void;
}

export function MobileBottomDock({
  lang,
  visible,
  onScrollToSection,
  onOpenCvModal,
  onOpenInterviewDeck,
  onOpenConnect,
}: MobileBottomDockProps) {
  if (!visible) return null;

  return (
    <nav
      aria-label={lang === 'bn' ? 'মোবাইল কুইক নেভিগেশন' : 'Mobile Quick Navigation'}
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#DFD8CA] bg-[#F6F4EF]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-14px_rgba(11,13,18,0.16)] backdrop-blur-xl sm:hidden dark:border-[#242A36] dark:bg-[#07090D]/95 dark:shadow-[0_-14px_34px_-12px_rgba(0,0,0,0.85)]"
    >
      <div className="luxury-gold-rule h-[1px] w-full opacity-55" aria-hidden="true" />
      <div className="mx-auto grid h-[58px] max-w-md grid-cols-5 items-center gap-1 py-1">
        <button
          type="button"
          onClick={onOpenInterviewDeck}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-semibold text-[#9E7322] transition-colors hover:text-[#7D5813] active:bg-[#EFECE3] dark:text-[#E5C158] dark:hover:text-[#F3D88B] dark:active:bg-[#141822]"
        >
          <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{lang === 'bn' ? 'QR শোকেস' : 'QR Deck'}</span>
        </button>

        <button
          type="button"
          onClick={() => onScrollToSection('services')}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium text-[#4A4E59] transition-colors hover:text-[#111318] active:bg-[#EFECE3] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC] dark:active:bg-[#141822]"
        >
          <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{lang === 'bn' ? 'সেবা' : 'Services'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCvModal}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium text-[#4A4E59] transition-colors hover:text-[#111318] active:bg-[#EFECE3] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC] dark:active:bg-[#141822]"
        >
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{lang === 'bn' ? 'সিভি' : 'CV'}</span>
        </button>

        <button
          type="button"
          onClick={() => onScrollToSection('schedule')}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-medium text-[#4A4E59] transition-colors hover:text-[#111318] active:bg-[#EFECE3] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC] dark:active:bg-[#141822]"
        >
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{lang === 'bn' ? 'যোগাযোগ' : 'Contact'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenConnect}
          aria-label={
            lang === 'bn'
              ? `${LIVE_CHAT_BRAND_NAME} — ২৪/৭ লাইভ চ্যাট খুলুন`
              : `Open ${LIVE_CHAT_BRAND_NAME} 24/7 Chat`
          }
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl border border-[#D4AF37]/45 bg-[#0B0D12] px-1 text-[10.5px] font-bold text-[#E5C158] shadow-sm transition-colors hover:bg-[#161B24] active:scale-[0.97] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
        >
          <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{lang === 'bn' ? '২৪/৭ কল' : 'Connect'}</span>
        </button>
      </div>
    </nav>
  );
}
