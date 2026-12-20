import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import {
  FileText,
  Globe,
  Menu,
  MessageCircle,
  QrCode,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Language } from '../data/portfolioData';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  lang: Language;
  brandTitle: string;
  onOpenSettings: () => void;
  onScheduleClick: () => void;
  onOpenInterviewDeck: () => void;
  onOpenCvModal: () => void;
  onOpenConnect: () => void;
}

export function Navbar({
  lang,
  brandTitle,
  onOpenSettings,
  onScheduleClick,
  onOpenInterviewDeck,
  onOpenCvModal,
  onOpenConnect,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('about');
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const desktopNavLinks = [
    { id: 'about', href: '#about', label: lang === 'bn' ? 'পরিচিতি' : 'About' },
    { id: 'services', href: '#services', label: lang === 'bn' ? 'সেবাসমূহ' : 'Services' },
    { id: 'packages', href: '#packages', label: lang === 'bn' ? 'কাজ ও প্যাকেজ' : 'Showcase' },
    { id: 'resume', href: '#resume', label: lang === 'bn' ? 'সিভি' : 'Resume' },
    { id: 'schedule', href: '#schedule', label: lang === 'bn' ? 'যোগাযোগ' : 'Contact' },
  ];

  const navLinks = [
    { id: 'about', href: '#about', label: lang === 'bn' ? 'পরিচিতি' : 'About' },
    { id: 'services', href: '#services', label: lang === 'bn' ? 'সেবাসমূহ' : 'Services' },
    { id: 'packages', href: '#packages', label: lang === 'bn' ? 'কাজ ও প্যাকেজ' : 'Showcase' },
    { id: 'gallery', href: '#gallery', label: lang === 'bn' ? 'গ্যালারি' : 'Gallery' },
    { id: 'reviews', href: '#reviews', label: lang === 'bn' ? 'রিভিউ' : 'Reviews' },
    { id: 'resume', href: '#resume', label: lang === 'bn' ? 'সিভি' : 'Resume' },
    { id: 'schedule', href: '#schedule', label: lang === 'bn' ? 'যোগাযোগ' : 'Contact' },
    { id: 'visiting-card', href: '#visiting-card', label: lang === 'bn' ? 'ভিজিটিং কার্ড' : 'Visiting Card' },
  ];

  useEffect(() => {
    const ids = ['about', 'services', 'gallery', 'reviews', 'resume', 'faq', 'schedule', 'visiting-card'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3DDD1] bg-[#F6F4EF]/94 backdrop-blur-xl dark:border-[#1E232E] dark:bg-[#07090D]/94">
      <div className="luxury-gold-rule h-[1.5px] w-full opacity-75" aria-hidden="true" />
      <div className="studio-container flex items-center justify-between gap-2.5 py-2.5 sm:gap-4 sm:py-3.5 lg:gap-8 lg:py-4">
        <a
          href="#top"
          aria-label={brandTitle}
          onClick={() => setMobileOpen(false)}
          className="group flex min-w-0 shrink-0 items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8862D]"
        >
          <BrandLogo
            title={brandTitle}
            size="md"
            showWordmark
          />
        </a>

        <nav
          aria-label={lang === 'bn' ? 'প্রধান নেভিগেশন' : 'Primary Navigation'}
          className="hidden items-center gap-5 lg:flex xl:gap-7"
        >
          {desktopNavLinks.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`relative shrink-0 whitespace-nowrap py-1.5 text-[13.5px] font-medium tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8862D] ${
                  isActive
                    ? 'font-semibold text-[#111318] dark:text-[#E5C158]'
                    : 'text-[#525660] hover:text-[#111318] dark:text-[#A1A6B3] dark:hover:text-[#F6F3EC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-[#9E7322] via-[#D4AF37] to-[#9E7322]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onScheduleClick}
            className="hidden shrink-0 whitespace-nowrap rounded-lg border border-[#1E232E] bg-[#0B0D12] px-4 py-2 text-xs font-semibold tracking-wide text-[#F6F3EC] shadow-[0_8px_22px_-8px_rgba(11,13,18,0.45)] transition-all duration-150 hover:border-[#B8862D] hover:bg-[#151A24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8862D] sm:inline-flex lg:px-5 lg:py-2.5 dark:border-[#D4AF37]/50 dark:bg-gradient-to-r dark:from-[#C9A24D] dark:to-[#B8862D] dark:text-[#07090D] dark:hover:from-[#DFBC67] dark:hover:to-[#C9A24D]"
          >
            {lang === 'bn' ? 'মিটিং সিডিউল' : 'Book Meeting'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={lang === 'bn' ? 'মেনু খুলুন বা বন্ধ করুন' : 'Toggle navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFD8CA] bg-white text-[#111318] shadow-2xs transition-colors hover:border-[#B8862D]/60 hover:bg-[#FAF8F3] lg:hidden dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F4F1EA] dark:hover:border-[#D4AF37]/50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Scroll Progress Accent */}
      <motion.div
        style={{ scaleX }}
        aria-hidden="true"
        className="h-[2px] origin-left bg-gradient-to-r from-[#9E7322] via-[#D4AF37] to-[#14284B] dark:to-[#E5C158]"
      />

      {/* Mobile & Tablet Animated Executive Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-label={lang === 'bn' ? 'মোবাইল নেভিগেশন' : 'Mobile Navigation'}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-[#E3DDD1] bg-[#F6F4EF]/98 px-4 pb-6 pt-3.5 shadow-2xl backdrop-blur-xl lg:hidden dark:border-[#1E232E] dark:bg-[#07090D]/98"
          >
            <div className="mx-auto max-w-2xl space-y-4">
              {/* Quick Settings Entry inside Drawer (Theme & Language) */}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSettings();
                }}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#E3DDD1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#111318] transition-colors hover:border-[#B8862D] dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#F4F1EA]"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সেটিংস ও ভাষা (থিম · বাংলা/English)' : 'Options & Settings (Theme · Language)'}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#F3EFE6] px-2 py-0.5 text-[10.5px] font-bold text-[#7D5813] dark:bg-[#141822] dark:text-[#E5C158]">
                  <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'বাংলা' : 'EN'}</span>
                </span>
              </button>

              {/* 2-Column Section Grid */}
              <nav
                aria-label={lang === 'bn' ? 'মোবাইল সেকশন মেনু' : 'Mobile Section Menu'}
                className="grid grid-cols-2 gap-2"
              >
                {navLinks.map((item, idx) => {
                  const isActive = activeId === item.id;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={handleNavClick}
                      className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[#B8862D] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37]/60 dark:bg-[#1A160D] dark:text-[#E5C158]'
                          : 'border-[#E3DDD1] bg-white text-[#111318] hover:border-[#B8862D]/50 dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#E7E3DA]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="font-mono-tabular shrink-0 text-[10px] opacity-55">
                        0{idx + 1}
                      </span>
                    </a>
                  );
                })}
              </nav>

              {/* Quick Executive Modals (QR Deck, Official CV, Connect) */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenInterviewDeck();
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E3DDD1] bg-white px-2.5 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#B8862D] dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#F4F1EA]"
                >
                  <QrCode className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                  <span className="truncate">{lang === 'bn' ? 'QR ডেক' : 'QR Deck'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCvModal();
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E3DDD1] bg-white px-2.5 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#B8862D] dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#F4F1EA]"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                  <span className="truncate">{lang === 'bn' ? 'সিভি' : 'View CV'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenConnect();
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300/70 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{lang === 'bn' ? 'লাইভ চ্যাট' : 'Connect'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onScheduleClick();
                }}
                className="min-h-[48px] w-full rounded-xl bg-[#0B0D12] px-4 py-3 text-center text-sm font-semibold text-[#F6F3EC] shadow-md transition-colors hover:bg-[#181D27] dark:bg-gradient-to-r dark:from-[#C9A24D] dark:to-[#B8862D] dark:text-[#07090D]"
              >
                {lang === 'bn' ? 'সরাসরি মিটিং সিডিউল করুন' : 'Book Executive Meeting'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
