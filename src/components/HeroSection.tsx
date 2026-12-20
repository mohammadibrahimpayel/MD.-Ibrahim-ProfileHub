import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  FileText,
  Globe,
  QrCode,
  SlidersHorizontal,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import { resolvePublicAssetUrl } from '../utils/portfolioLogic';

interface HeroSectionProps {
  lang: Language;
  data: PortfolioData;
  onOpenSettings: () => void;
  onOpenInterviewDeck: () => void;
  onOpenCvModal: () => void;
}

export function HeroSection({
  lang,
  data,
  onOpenSettings,
  onOpenInterviewDeck,
  onOpenCvModal,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#E3DDD1] dark:border-[#1E232E]"
    >
      {/* Architectural grid canvas & refined corporate studio illumination */}
      <div
        aria-hidden="true"
        className="bg-studio-grid pointer-events-none absolute inset-0 opacity-85 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_15%,#000_55%,transparent_100%)]"
      />
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.22, 0.36, 0.22], scale: [1, 1.05, 1] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-28 right-[10%] h-96 w-96 rounded-full bg-[#D4AF37]/12 blur-3xl dark:bg-[#D4AF37]/14"
      />
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.14, 0.24, 0.14], scale: [1, 1.05, 1] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="pointer-events-none absolute bottom-10 left-[5%] h-72 w-72 rounded-full bg-[#14284B]/10 blur-3xl dark:bg-[#1D3B6E]/22"
      />

      <div className="studio-container relative pb-8 pt-2.5 sm:pb-12 sm:pt-4 lg:pb-14 lg:pt-5">
        {/* Workspace Preferences Toolbar */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mb-4 flex items-center justify-end border-b border-[#E3DDD1] pb-2.5 sm:mb-6 sm:pb-3 dark:border-[#1E232E]"
        >
          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            aria-label={lang === 'bn' ? 'সেটিংস ও ভাষা / থিম অপশন' : 'Settings, Language & Display Options'}
            className="inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#DFD8CA] bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#111318] shadow-2xs transition-colors duration-150 hover:border-[#B8862D] hover:bg-[#FAF7F0] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F4F1EA] dark:hover:border-[#E5C158]/60 dark:hover:bg-[#141822]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সেটিংস' : 'Settings'}</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#F3EFE6] px-1.5 py-0.5 text-[10px] font-bold text-[#7D5813] dark:bg-[#161B26] dark:text-[#E5C158]">
              <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'বাংলা' : 'EN'}</span>
            </span>
          </button>
        </motion.div>

        {/* 2-Column Executive Split Hero (Symmetrical Flagship on Mobile, Editorial Split on Desktop) */}
        <div className="grid grid-cols-1 items-center gap-6 sm:gap-9 md:grid-cols-12 lg:gap-14">
          {/* Animated Sovereign Obsidian & Gold Portrait Casing (100% Untouched Original Photo) */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="relative order-1 mx-auto w-full max-w-[304px] sm:max-w-[336px] md:order-2 md:col-span-5 md:max-w-none"
          >
            {/* Subtle Ambient Gold-Sapphire Halo */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: [0.28, 0.52, 0.28], scale: [0.98, 1.03, 0.98] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-4 rounded-[30px] bg-gradient-to-tr from-[#D4AF37]/20 via-[#14284B]/18 to-[#D4AF37]/18 blur-2xl dark:from-[#D4AF37]/25 dark:via-[#1D3B6E]/28 dark:to-[#E5C158]/22"
            />

            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={{ y: -7, scale: 1.015, transition: { type: 'spring', stiffness: 260, damping: 20 } }}
              className="group relative rounded-[22px] p-[2px] shadow-[0_32px_70px_-20px_rgba(11,13,18,0.48)] sm:rounded-[24px] dark:shadow-[0_34px_75px_-18px_rgba(0,0,0,0.92)]"
            >
              {/* Slowly Rotating Metallic Champagne Gold & Midnight Sapphire Rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px] sm:rounded-[24px]"
              >
                <div className="executive-frame-spinner absolute -inset-[65%]" />
              </div>

              {/* Inner Sovereign Obsidian Gallery Chassis */}
              <div className="relative overflow-hidden rounded-[20px] bg-[#090B10] sm:rounded-[22px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative h-[2px] w-full overflow-hidden bg-gradient-to-r from-[#9E7322]/75 via-[#F3D88B] to-[#9E7322]/75"
                >
                  <div className="executive-rim-glint absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white to-transparent" />
                </div>

                {/* Double-Matted Museum Bezel Surrounding 100% Untouched Photo */}
                <div className="p-2.5 sm:p-3 lg:p-3.5">
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0D1017] p-[3px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, x: -6, y: -6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute left-2 top-2 z-10 h-3.5 w-3.5 rounded-tl-[4px] border-l-2 border-t-2 border-[#E5C158]/90"
                    />
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, x: 6, y: -6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute right-2 top-2 z-10 h-3.5 w-3.5 rounded-tr-[4px] border-r-2 border-t-2 border-[#E5C158]/90"
                    />
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, x: -6, y: 6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.49, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute bottom-2 left-2 z-10 h-3.5 w-3.5 rounded-bl-[4px] border-b-2 border-l-2 border-[#E5C158]/90"
                    />
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, x: 6, y: 6 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.56, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute bottom-2 right-2 z-10 h-3.5 w-3.5 rounded-br-[4px] border-b-2 border-r-2 border-[#E5C158]/90"
                    />

                    {!imgError ? (
                      <div className="relative h-full w-full overflow-hidden rounded-[9px] ring-1 ring-white/15">
                        <img
                          src={resolvePublicAssetUrl(data.profile.portraitUrl)}
                          alt={
                            lang === 'bn'
                              ? 'মোঃ ইব্রাহিম — কম্পিউটার সায়েন্স শিক্ষার্থী ও RNI Graphics প্রতিষ্ঠাতা'
                              : 'Md. Ibrahim — Computer Science student and RNI Graphics founder'
                          }
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                        />
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-[9px] bg-gradient-to-br from-zinc-800 to-zinc-950 p-6 text-center">
                        <span className="font-editorial text-2xl font-bold text-[#F6F3EC]">
                          {data.profile.name[lang]}
                        </span>
                        <span className="mt-1.5 text-xs text-zinc-400">
                          {data.profile.presentAddress[lang]}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Engraved Executive Brass & Obsidian Nameplate */}
                <div className="flex items-start justify-between gap-2 border-t border-[#D4AF37]/25 bg-gradient-to-r from-[#0B0D12] via-[#121620] to-[#0B0D12] px-4 py-3 text-[#F6F3EC] sm:items-center sm:gap-3 sm:px-5 sm:py-3.5">
                  <div className="min-w-0">
                    <p className="font-editorial text-[17px] font-bold tracking-tight text-white sm:text-lg lg:text-xl">
                      {data.profile.name[lang]}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#C7C2B6] sm:text-xs">
                      {lang === 'bn'
                        ? 'প্রতিষ্ঠাতা, RNI Graphics · হালিশহর, চট্টগ্রাম'
                        : 'Founder, RNI Graphics · Halishahar, Chattogram'}
                    </p>
                  </div>
                  <span className="font-mono-tabular mt-0.5 shrink-0 text-[10px] font-semibold tracking-[0.14em] text-[#E5C158] sm:mt-0 sm:text-[11px]">
                    EST. 2020
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Left Column: Monumental Corporate Typography & Authority Actions */}
          <div className="order-2 flex flex-col justify-between text-center md:order-1 md:col-span-7 md:text-left">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className="mb-2 sm:mb-3"
              >
                <p className="font-display flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11.5px] font-bold tracking-wide text-[#9E7322] sm:text-xs md:justify-start dark:text-[#E5C158]">
                  <span>{data.profile.brandTitle[lang]}</span>
                  <span aria-hidden="true" className="text-[#B8862D]/50">·</span>
                  <span className="font-medium text-[#525660] dark:text-[#A1A6B3]">
                    {lang === 'bn'
                      ? 'সিভি, ভিজিটিং কার্ড ও কর্পোরেট প্রোফাইল'
                      : 'Executive CV, Visiting Card & Corporate Dossier'}
                  </span>
                </p>
              </motion.div>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
                className="mb-2.5 text-xs font-semibold tracking-wide text-[#14284B] sm:mb-4 sm:text-sm dark:text-[#9CB7E8]"
              >
                {data.profile.kicker[lang]}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="font-editorial mx-auto max-w-2xl text-balance text-[clamp(1.65rem,4.3vw,3.4rem)] font-bold leading-[1.14] tracking-tight text-[#0B0D12] md:mx-0 dark:text-[#F6F3EC]"
              >
                {data.profile.heroHeadline[lang]}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto mt-3.5 max-w-2xl text-[14px] leading-relaxed text-[#454954] sm:mt-6 sm:text-base md:mx-0 lg:text-[17px] dark:text-[#BEB9AE]"
              >
                {data.profile.heroLead[lang]}
              </motion.p>
            </div>

            <div>
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3.5 md:justify-start"
              >
                <motion.button
                  type="button"
                  data-testid="hero-interview-qr-btn"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  onClick={onOpenInterviewDeck}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1E232E] bg-[#0B0D12] px-3.5 py-2.5 text-xs font-semibold tracking-wide text-[#F6F3EC] shadow-[0_14px_30px_-10px_rgba(11,13,18,0.5)] transition-all duration-150 hover:border-[#B8862D] hover:bg-[#161B26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8862D] sm:min-h-0 sm:rounded-xl sm:px-6 sm:py-3.5 sm:text-sm dark:border-[#D4AF37]/60 dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D] dark:hover:from-[#E5C158] dark:hover:to-[#C9A24D]"
                >
                  <QrCode className="h-4 w-4 shrink-0 text-[#E5C158] dark:text-[#07090D]" aria-hidden="true" />
                  <span className="sm:hidden">
                    {lang === 'bn' ? 'QR শোকেস' : 'QR Showcase'}
                  </span>
                  <span className="hidden sm:inline">
                    {lang === 'bn' ? 'ইন্টারভিউ প্রেজেন্টেশন (QR কোড)' : 'Interview Showcase & QR'}
                  </span>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#E5C158] sm:inline dark:text-[#07090D]" aria-hidden="true" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  onClick={onOpenCvModal}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4CCB8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#111318] shadow-xs transition-all duration-150 hover:border-[#9E7322] hover:bg-[#FAF8F3] sm:min-h-0 sm:rounded-xl sm:px-6 sm:py-3.5 sm:text-sm dark:border-[#2A303E] dark:bg-[#0E1117] dark:text-[#F4F1EA] dark:hover:border-[#E5C158]/60 dark:hover:bg-[#141822]"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সিভি দেখুন' : 'View CV'}</span>
                </motion.button>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Executive Corporate Ledger Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white/95 shadow-[0_18px_40px_-24px_rgba(11,13,18,0.16)] backdrop-blur-sm sm:mt-8 sm:grid-cols-4 dark:border-[#242A36] dark:bg-[#0C0F15]/95 dark:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)] [&>*:nth-child(odd)]:border-r [&>*:nth-child(-n+2)]:border-b sm:[&>*]:border-b-0 sm:[&>*:not(:last-child)]:border-r [&>*]:border-[#E5DFD3] dark:[&>*]:border-[#1E232E]"
        >
          {data.metrics.map((metric, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.3 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="group px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAF7F0] sm:px-6 sm:py-5 dark:hover:bg-[#121620]"
            >
              <div className="font-mono-tabular text-[15px] font-bold tracking-tight text-[#0B0D12] sm:text-xl dark:text-[#E5C158]">
                {metric.value[lang]}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug font-medium text-[#555964] sm:text-xs dark:text-[#A39F96]">
                {metric.label[lang]}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
