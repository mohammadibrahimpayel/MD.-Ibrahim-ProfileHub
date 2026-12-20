import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Download,
  Presentation,
  ShieldCheck,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  downloadCvPdf,
  getHiringRoleTrackById,
  HIRING_ROLE_TRACKS,
  type HiringRoleId,
} from '../utils/portfolioLogic';

interface RecruiterReadinessSectionProps {
  lang: Language;
  data: PortfolioData;
  onOpenInterviewDeck: (roleId?: HiringRoleId) => void;
  onInviteForRole: (topicTitle: string) => void;
}

export function RecruiterReadinessSection({
  lang,
  data,
  onOpenInterviewDeck,
  onInviteForRole,
}: RecruiterReadinessSectionProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<HiringRoleId>('office-it');
  const [downloadingCv, setDownloadingCv] = useState(false);

  const activeTrack = getHiringRoleTrackById(selectedRoleId);

  const handleQuickCvDownload = async () => {
    if (downloadingCv) return;
    setDownloadingCv(true);
    await downloadCvPdf(data.profile.cvPdfUrl);
    setDownloadingCv(false);
  };

  return (
    <section
      id="hire-ready"
      data-testid="recruiter-readiness"
      className="no-print scroll-mt-20 border-b border-[#E3DDD1] bg-[#F6F4EF] py-12 sm:py-16 lg:py-20 dark:border-[#1E232E] dark:bg-[#07090D]"
    >
      <div className="studio-container">
        {/* Section Header & Unboxed Hiring Metadata */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#E3DDD1] pb-6 lg:flex-row lg:items-end dark:border-[#1E232E]">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'কর্পোরেট ও এক্সিকিউটিভ ট্যালেন্ট প্রোফাইল'
                : 'Executive Talent Brief · High-Impact Hire'}
            </p>
            <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'প্রতিষ্ঠানের জন্য প্রথম দিন থেকেই নির্ভরযোগ্য ও বহুমুখী কর্মদক্ষতা'
                : 'A Multi-Disciplinary Asset Built to Deliver from Day One'}
            </h2>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#575A63] dark:text-[#A4A8B4]">
              <span className="font-semibold text-[#14284B] dark:text-[#9CB7E8]">
                {lang === 'bn'
                  ? 'চট্টগ্রাম অন-সাইট (অফিস) ও রিমোট এক্সিকিউটিভ পদের জন্য প্রস্তুত'
                  : 'On-Site (Chattogram) & Remote Execution'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'bn' ? 'স্বল্প নোটিশে যোগদান' : 'Immediate Onboarding'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn'
                  ? 'ফুল-টাইম / পার্ট-টাইম / হাইব্রিড'
                  : 'Full-Time / Part-Time / Hybrid'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn' ? 'ডিপ্লোমা (CST), NPC' : 'Diploma (CST), NPC'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="launch-interview-deck-btn"
              onClick={() => onOpenInterviewDeck(selectedRoleId)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1E232E] bg-[#0B0D12] px-4 py-2.5 text-xs font-semibold text-[#F6F3EC] shadow-sm transition-colors hover:border-[#B8862D] hover:bg-[#171C27] sm:text-sm dark:border-[#D4AF37]/60 dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
            >
              <Presentation className="h-4 w-4 shrink-0 text-[#E5C158] dark:text-[#07090D]" aria-hidden="true" />
              <span>
                {lang === 'bn'
                  ? 'ইন্টারভিউ প্রেজেন্টেশন (QR সহ)'
                  : 'Live Interview Deck & QR'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleQuickCvDownload}
              disabled={downloadingCv}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#DFD8CA] bg-white px-4 py-2.5 text-xs font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:bg-[#FAF8F3] disabled:opacity-60 sm:text-sm dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F4F1EA] dark:hover:border-[#E5C158]/60"
            >
              <Download className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
              <span>
                {downloadingCv
                  ? lang === 'bn'
                    ? 'ডাউনলোড হচ্ছে...'
                    : 'Downloading...'
                  : lang === 'bn'
                    ? 'সিভি PDF নিন'
                    : 'Save CV PDF'}
              </span>
            </button>
          </div>
        </div>

        {/* Dual Work-Mode Strip */}
        <motion.div
          data-testid="ctg-job-modes"
          initial={{ opacity: 0.94, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 grid grid-cols-1 divide-y divide-[#E3DDD1] rounded-2xl border border-[#DFD8CA] bg-white shadow-[0_14px_38px_-24px_rgba(11,13,18,0.1)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 dark:divide-[#1E232E] dark:border-[#242A36] dark:bg-[#0E1117]"
        >
          <div className="px-5 py-4 sm:px-6">
            <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
              {lang === 'bn'
                ? '০১ · সরাসরি কর্পোরেট অফিস (চট্টগ্রাম অন-সাইট)'
                : '01 · On-Site Corporate Presence (Chattogram)'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#454954] sm:text-[13.5px] dark:text-[#B0B4C0]">
              {lang === 'bn'
                ? 'হালিশহর, আগ্রাবাদ, জিইসি, নাসিরাবাদ, চকবাজার ও চট্টগ্রামের শীর্ষস্থানীয় কর্পোরেট অফিসে শৃঙ্খলা ও দায়িত্বশীলতার সাথে কাজ করার সক্ষমতা।'
                : 'Bringing punctual, hands-on operational discipline to offices across Halishahar, Agrabad, GEC, Nasirabad, Chawkbazar & greater Chattogram.'}
            </p>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {lang === 'bn'
                ? '০২ · রিমোট ও হাইব্রিড এক্সিকিউশন (দেশ ও বিদেশ)'
                : '02 · Remote & Hybrid Operations (Nationwide / Global)'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#454954] sm:text-[13.5px] dark:text-[#B0B4C0]">
              {lang === 'bn'
                ? 'স্বচ্ছ দৈনিক রিপোর্টিং, দ্রুত ডেলিভারি এবং নিজস্ব মাল্টি-ডিভাইস ওয়ার্কস্টেশনের মাধ্যমে রিমোট টিমে সর্বোচ্চ আউটপুট নিশ্চিত করা।'
                : 'Delivering structured daily reporting, fast turnaround, and reliable output for remote and hybrid teams via a dedicated studio workstation.'}
            </p>
          </div>
        </motion.div>

        {/* Interactive Role Fit Segmented Tabs */}
        <div className="mt-7">
          <p className="mb-2.5 text-xs font-semibold text-[#575A63] dark:text-[#A4A8B4]">
            {lang === 'bn'
              ? 'প্রতিষ্ঠানের প্রয়োজনীয় ডিপার্টমেন্ট নির্বাচন করে কার্যকর আউটপুট ও প্রমাণ দেখুন:'
              : 'Select a department track to inspect measurable output, credentials & operational value:'}
          </p>
          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'উপযুক্ত পদের তালিকা' : 'Target job roles'}
            className="grid grid-cols-1 gap-2 rounded-2xl border border-[#DFD8CA] bg-white p-1.5 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            {HIRING_ROLE_TRACKS.map((track) => {
              const active = track.id === selectedRoleId;
              return (
                <button
                  key={track.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`role-tab-${track.id}`}
                  onClick={() => setSelectedRoleId(track.id)}
                  className={`relative flex min-h-[46px] items-center justify-between gap-2 overflow-hidden rounded-xl px-4 py-2.5 text-left text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'text-[#E5C158] dark:text-[#07090D]'
                      : 'text-[#31353F] hover:bg-[#FAF8F3] hover:text-[#111318] dark:text-[#B5B9C4] dark:hover:bg-[#141822] dark:hover:text-[#F6F3EC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="recruiter-role-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[#0B0D12] shadow-xs dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D]"
                    />
                  )}
                  <span className="relative z-10 truncate">{track.label[lang]}</span>
                  <span
                    className={`relative z-10 font-mono-tabular text-[11px] ${
                      active
                        ? 'text-[#E5C158]/80 dark:text-[#07090D]/80'
                        : 'text-[#8C8F99] dark:text-[#666B77]'
                    }`}
                  >
                    {track.index}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Role Brief */}
        <motion.div
          key={activeTrack.id}
          initial={{ opacity: 0.75, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_20px_48px_-28px_rgba(11,13,18,0.14)] sm:p-7 dark:border-[#242A36] dark:bg-[#0E1117]"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#EDE8DE] pb-5 lg:flex-row lg:items-center dark:border-[#1E232E]">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeTrack.targetRoleTitle[lang]}</span>
              </div>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#31353F] sm:text-[15px] dark:text-[#D5D2CA]">
                {activeTrack.summary[lang]}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onInviteForRole(activeTrack.scheduleTopic[lang])}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B0D12] px-5 py-2.5 text-xs font-bold text-[#F6F3EC] transition-colors hover:bg-[#191F2C] sm:text-sm dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
            >
              <span>
                {lang === 'bn'
                  ? 'এক্সিকিউটিভ ইন্টারভিউ সিডিউল করুন'
                  : 'Schedule Executive Discussion'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#111318] dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'প্রথম দিন থেকেই যেসব দায়িত্ব সামলাতে পারব'
                  : 'Day-One Deliverables'}
              </p>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#31353F] dark:text-[#D5D2CA]">
                {activeTrack.dayOneDeliverables[lang].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#111318] dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'যাচাইকৃত অভিজ্ঞতা ও যোগ্যতার প্রমাণ'
                  : 'Verified Credentials & Track Record'}
              </p>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#31353F] dark:text-[#D5D2CA]">
                {activeTrack.toolsAndProof[lang].map((proof, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]"
                      aria-hidden="true"
                    />
                    <span>{proof}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDE8DE] pt-4 text-xs text-[#575A63] dark:border-[#1E232E] dark:text-[#A4A8B4]">
            <span className="font-semibold text-[#111318] dark:text-[#F6F3EC]">
              {activeTrack.readinessNote[lang]}
            </span>
            <span className="font-mono-tabular text-[11px] text-[#9E7322] dark:text-[#E5C158]">
              {data.contact.whatsappPrimary} · {data.contact.email}
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
