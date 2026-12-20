import { useEffect, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Printer,
  ShieldCheck,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  downloadCvPdf,
  resolvePublicAssetUrl,
} from '../utils/portfolioLogic';
import { BrandMark } from './BrandLogo';

interface AboutAndCVSectionProps {
  lang: Language;
  data: PortfolioData;
  cvPreviewOpen: boolean;
  onOpenCvModal: () => void;
  onCloseCvModal: () => void;
}

const OFFICIAL_CV_IMAGE_URL = '/assets/cv/md-ibrahim-cv-page-1.png';

export function AboutAndCVSection({
  lang,
  data,
  cvPreviewOpen,
  onOpenCvModal,
  onCloseCvModal,
}: AboutAndCVSectionProps) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [printFeedback, setPrintFeedback] = useState<string | null>(null);
  const [cvImageFailed, setCvImageFailed] = useState(false);
  const [viewerMode, setViewerMode] = useState<'image' | 'pdf'>('image');
  const [zoomed, setZoomed] = useState(false);

  const handleDownloadPdf = async (e?: MouseEvent) => {
    e?.stopPropagation();
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    const ok = await downloadCvPdf(data.profile.cvPdfUrl);
    setDownloadingPdf(false);
    if (ok) {
      setPrintFeedback(
        lang === 'bn'
          ? 'সিভি ডাউনলোড সম্পন্ন হয়েছে।'
          : 'CV PDF downloaded.'
      );
      window.setTimeout(() => setPrintFeedback(null), 4000);
    } else {
      onOpenCvModal();
    }
  };

  const handlePrintCv = (e?: MouseEvent) => {
    e?.stopPropagation();
    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      window.print();
    } catch {
      // Fallback handled below
    }

    window.setTimeout(async () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      if (beforePrintFired) {
        setPrintFeedback(
          lang === 'bn'
            ? 'অফিশিয়াল সিভির প্রিন্ট / সেভ ডায়ালগ খোলা হয়েছে।'
            : 'Print / Save PDF dialog opened for your official CV.'
        );
        return;
      }

      onOpenCvModal();
      await downloadCvPdf(data.profile.cvPdfUrl);
      setPrintFeedback(
        lang === 'bn'
          ? 'অফিশিয়াল সিভি পিডিএফ সেভ হয়েছে এবং প্রিভিউ খোলা হয়েছে।'
          : 'Official CV PDF saved and full-document preview opened.'
      );
    }, 260);
  };

  useEffect(() => {
    if (!cvPreviewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseCvModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cvPreviewOpen, onCloseCvModal]);

  const resolvedCvPdfUrl = resolvePublicAssetUrl(data.profile.cvPdfUrl);
  const resolvedCvImageUrl = resolvePublicAssetUrl(OFFICIAL_CV_IMAGE_URL);

  return (
    <section
      id="about"
      className="scroll-mt-20 border-b border-[#E3DDD1] py-12 sm:py-18 lg:py-22 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        {/* Executive Narrative Header */}
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="no-print grid grid-cols-1 gap-7 border-b border-[#E3DDD1] pb-9 sm:gap-10 sm:pb-14 lg:grid-cols-12 dark:border-[#1E232E]"
        >
          <div className="lg:col-span-5">
            <p className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase text-[#9E7322] dark:text-[#E5C158]">
              {lang === 'bn' ? 'প্রোফাইল ও কাজের অভিজ্ঞতা' : 'Executive Profile & Career Track'}
            </p>
            <h2 className="font-editorial mt-2.5 text-balance text-2xl font-bold tracking-tight text-[#0B0D12] sm:text-3xl lg:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'একজন দক্ষ কর্মীর ভেতরেই প্রযুক্তি, নেতৃত্ব ও প্রোডাকশন সক্ষমতা'
                : 'Engineering Discipline Meets Proven Agency & Corporate Execution'}
            </h2>
            <div className="mt-5 rounded-2xl border border-[#DFD8CA] bg-[#FAF8F3] p-4 dark:border-[#242A36] dark:bg-[#11151F]">
              <p className="font-mono-tabular text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn' ? 'প্রতিষ্ঠানের জন্য মূল্য সংযোজন' : 'Why Top Teams Hire Ibrahim'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#343741] sm:text-[13.5px] dark:text-[#C7C2B6]">
                {lang === 'bn'
                  ? 'আলাদা ডিজাইনার, ভিডিও এডিটর বা আইটি সাপোর্টের খরচ ছাড়াই প্রতিষ্ঠানের দৈনন্দিন অপারেশন, ব্র্যান্ডিং ও ডিজিটাল গ্রোথ একসাথে সামলানোর বাস্তব সক্ষমতা।'
                  : 'Replaces fragmented vendor overhead with one accountable professional covering IT operations, e-commerce administration, brand media, and web execution.'}
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-[15px] leading-relaxed text-[#454954] sm:text-base dark:text-[#BEB9AE]">
              {data.profile.aboutSummary[lang]}
            </p>

            {/* Continuous 2016–Present IT, ICT Research & Agency Career Milestones */}
            <div className="mt-6 space-y-3.5 sm:mt-8 sm:space-y-4">
              {data.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="rounded-2xl border border-[#DFD8CA] bg-white p-4 shadow-[0_14px_34px_-24px_rgba(11,13,18,0.14)] transition-colors hover:border-[#B8862D]/60 sm:p-5 dark:border-[#242A36] dark:bg-[#0E1117] dark:hover:border-[#D4AF37]/45"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-editorial text-lg font-bold text-[#9E7322] dark:text-[#E5C158]">
                        0{idx + 1}
                      </span>
                      <h3 className="font-editorial text-base font-bold text-[#0B0D12] sm:text-lg dark:text-[#F6F3EC]">
                        {exp.role[lang]}
                      </h3>
                    </div>
                    <span className="font-mono-tabular text-xs font-medium text-[#6B6E78] dark:text-[#989389]">
                      {exp.period[lang]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#525660] dark:text-[#A39F96]">
                    {exp.organization[lang]}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#454954] dark:text-[#C5C0B5]">
                    {exp.highlights[lang].map((item, hIdx) => (
                      <li key={hIdx} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="font-mono-tabular shrink-0 font-bold text-[#9E7322] dark:text-[#E5C158]"
                        >
                          —
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Dedicated Executive Education, Certifications & Core Skills Architecture */}
        <div
          data-testid="education-credentials-section"
          className="no-print border-b border-[#E3DDD1] py-9 sm:py-14 dark:border-[#1E232E]"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
            <div>
              <p className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn'
                  ? 'শিক্ষাগত যোগ্যতা, সার্টিফিকেট ও কারিগরি দক্ষতা'
                  : 'Academic Credentials, Training & Core Capabilities'}
              </p>
              <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#0B0D12] sm:text-3xl dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'একাডেমিক শিক্ষা ও সার্টিফায়েড প্রফেশনাল প্রশিক্ষণ'
                  : 'Education, Certifications & Technical Competency Matrix'}
              </h2>
            </div>
            <span className="font-mono-tabular shrink-0 text-[11px] font-bold tracking-[0.16em] text-[#9E7322] dark:text-[#E5C158]">
              {lang === 'bn' ? 'কম্পিউটার সায়েন্স · CST' : 'COMPUTER SCIENCE TRACK'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Academic Degrees (7 cols) */}
            <div className="space-y-4 lg:col-span-7">
              {data.education.map((edu, eIdx) => (
                <article
                  key={edu.id}
                  className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(11,13,18,0.14)] transition-colors hover:border-[#B8862D]/60 sm:p-6 dark:border-[#242A36] dark:bg-[#0E1117]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3DDD1] bg-[#FAF8F3] text-[#9E7322] dark:border-[#2A303D] dark:bg-[#141822] dark:text-[#E5C158]">
                        <GraduationCap className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-mono-tabular text-[10.5px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                          {eIdx === 0
                            ? lang === 'bn'
                              ? 'ইঞ্জিনিয়ারিং ডিপ্লোমা'
                              : 'Engineering Diploma'
                            : lang === 'bn'
                              ? 'মাধ্যমিক · বিজ্ঞান বিভাগ'
                              : 'Secondary Science'}
                        </p>
                        <h3 className="font-editorial mt-0.5 text-base font-bold text-[#0B0D12] sm:text-lg dark:text-[#F6F3EC]">
                          {edu.degree[lang]}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-[#525660] dark:text-[#A39F96]">
                          {edu.institution[lang]}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular rounded-lg border border-[#EDE8DE] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#6B511B] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5C158]">
                      {edu.period[lang]}
                    </span>
                  </div>
                  <p className="mt-3 border-t border-[#EFECE4] pt-3 text-xs leading-relaxed text-[#454954] sm:text-[13.5px] dark:border-[#1E232E] dark:text-[#BEB9AE]">
                    {edu.details[lang]}
                  </p>
                </article>
              ))}
            </div>

            {/* Certified Training + Core Skills Matrix (5 cols) */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(11,13,18,0.14)] sm:p-6 lg:col-span-5 dark:border-[#242A36] dark:bg-[#0E1117]">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-[#EFECE4] pb-3 dark:border-[#1E232E]">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B0D12] dark:text-[#F6F3EC]">
                    <Award className="h-4 w-4 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'সার্টিফায়েড প্রশিক্ষণসমূহ' : 'Verified Certifications'}</span>
                  </p>
                  <span className="font-mono-tabular text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {lang === 'bn' ? '৪টি সম্পন্ন' : '4 Completed'}
                  </span>
                </div>
                <ul className="mt-3.5 space-y-3">
                  {data.courses.map((course) => (
                    <li key={course.id} className="flex items-start justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#0B0D12] dark:text-[#F6F3EC]">
                          {course.title[lang]}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B6E78] dark:text-[#989389]">
                          {course.provider[lang]}
                        </p>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                        · {course.status[lang]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#EFECE4] pt-4 dark:border-[#1E232E]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                  {lang === 'bn' ? 'মূল কর্মদক্ষতা (Core Skills)' : 'Core Operational Skills'}
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-2 border-t border-[#EFECE4]/70 pt-2.5 sm:grid-cols-2 dark:border-[#1E232E]/70">
                  {data.skills.map((skill, sIdx) => (
                    <li
                      key={sIdx}
                      className="flex items-start gap-2 text-[11.5px] font-semibold text-[#232730] dark:text-[#DCD8CE]"
                    >
                      <span
                        aria-hidden="true"
                        className="font-mono-tabular text-[#9E7322] dark:text-[#E5C158]"
                      >
                        —
                      </span>
                      <span>{skill.name[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Complete Personal Profile Dossier */}
        <div className="no-print border-b border-[#E3DDD1] py-9 sm:py-12 dark:border-[#1E232E]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2.5 sm:mb-6">
            <div>
              <p className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn'
                  ? 'অফিশিয়াল পরিচিতি ও ব্যক্তিগত তথ্য'
                  : 'Official Identity & Personal Dossier'}
              </p>
              <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#0B0D12] sm:text-3xl dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'ব্যক্তিগত পূর্ণাঙ্গ তথ্য ও কর্মপরিবেশ'
                  : 'Personal Profile & Background Verification'}
              </h2>
            </div>
            <span className="font-mono-tabular shrink-0 whitespace-nowrap text-[11px] font-bold tracking-[0.16em] text-[#9E7322] dark:text-[#E5C158]">
              {lang === 'bn' ? 'যাচাইকৃত প্রোফাইল' : 'VERIFIED PROFILE'}
            </span>
          </div>

          <motion.div
            data-testid="personal-full-details"
            initial={{ opacity: 0.96, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_18px_40px_-24px_rgba(11,13,18,0.14)] sm:p-7 dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E5DFD3] pb-3.5 dark:border-[#1E232E]">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserCheck className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                <h3 className="font-editorial truncate text-base font-bold text-[#0B0D12] sm:text-lg dark:text-[#F6F3EC]">
                  {lang === 'bn' ? 'ব্যক্তিগত পূর্ণাঙ্গ তথ্য' : 'Personal Full Details & Profile'}
                </h3>
              </div>
              <span className="font-mono-tabular shrink-0 whitespace-nowrap text-[11px] font-bold tracking-[0.16em] text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn' ? 'যাচাইকৃত তথ্য' : 'VERIFIED'}
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name',
                  val: data.profile.name[lang],
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'পিতার নাম' : "Father's Name",
                  val: data.profile.fatherName[lang],
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'মাতার নাম' : "Mother's Name",
                  val: data.profile.motherName[lang],
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'জন্ম তারিখ' : 'Date of Birth',
                  val: data.profile.birthDate[lang],
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group',
                  val: data.profile.bloodGroup[lang],
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'জাতীয়তা ও ধর্ম' : 'Nationality & Religion',
                  val: `${data.profile.nationality[lang]} · ${data.profile.religion[lang]}`,
                  wide: false,
                },
                {
                  label: lang === 'bn' ? 'বর্তমান ঠিকানা' : 'Present Address',
                  val: data.profile.presentAddress[lang],
                  wide: true,
                },
                {
                  label: lang === 'bn' ? 'স্থায়ী ঠিকানা' : 'Permanent Address',
                  val: data.profile.permanentAddress[lang],
                  wide: true,
                },
                {
                  label: lang === 'bn' ? 'ভাষাগত দক্ষতা' : 'Languages',
                  val: data.profile.languages[lang],
                  wide: true,
                },
                {
                  label: lang === 'bn' ? 'কাজের ধরন' : 'Work Format',
                  val:
                    lang === 'bn'
                      ? 'সরাসরি অফিস (অন-সাইট) ও রিমোট (অনলাইন) — উভয় প্রজেক্ট ও চাকরিতে প্রস্তুত'
                      : 'Available for On-Site Office & Remote Executive Mandates',
                  wide: true,
                },
              ].map(({ label, val, wide }) => (
                <div
                  key={label}
                  className={`border-b border-[#EFECE4] pb-2.5 dark:border-[#1C212B] ${
                    wide ? 'sm:col-span-2 lg:col-span-3' : ''
                  }`}
                >
                  <dt className="text-[11px] font-semibold tracking-wide text-[#6B6E78] dark:text-[#989389]">
                    {label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold leading-snug text-[#0B0D12] dark:text-[#F6F3EC]">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </div>

        {/* Sovereign Obsidian Luxury Curriculum Vitae Vault Slab */}
        <div id="resume" className="scroll-mt-24 pt-9 sm:pt-14">
          <motion.div
            initial={{ opacity: 0.96, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="group relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#0B0D12] p-5 text-[#F6F3EC] shadow-[0_26px_60px_-24px_rgba(11,13,18,0.65)] transition-all duration-200 hover:border-[#E5C158]/65 sm:p-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent"
            />
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <button
                type="button"
                onClick={onOpenCvModal}
                aria-label={
                  lang === 'bn'
                    ? 'মোঃ ইব্রাহিমের সিভি দেখুন'
                    : "View Md. Ibrahim's Curriculum Vitae"
                }
                className="flex flex-1 items-start gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5C158]"
              >
                <BrandMark
                  className="mt-0.5 h-12 w-12 shrink-0 transition-transform duration-200 group-hover:scale-105 sm:h-14 sm:w-14"
                  imageSrc={resolvePublicAssetUrl(data.profile.portraitUrl)}
                  imageClassName="h-full w-full rounded-[11px] object-cover object-top select-none"
                  inverted
                />
                <div className="min-w-0">
                  <div className="font-mono-tabular flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-[#E5C158]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? 'অফিশিয়াল কারিকুলাম ভিটা (PDF)'
                        : 'Official Curriculum Vitae (PDF)'}
                    </span>
                  </div>
                  <h3 className="font-editorial mt-1.5 text-xl font-bold tracking-tight text-white transition-colors group-hover:text-[#E5C158] sm:text-2xl">
                    {lang === 'bn'
                      ? 'মোঃ ইব্রাহিম — জীবনবৃত্তান্ত (CV)'
                      : 'Md. Ibrahim — Executive Curriculum Vitae'}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#C5C0B5]">
                    {lang === 'bn'
                      ? 'পূর্ণাঙ্গ A4 সিভি দেখতে অথবা PDF কপি সংরক্ষণ করতে নিচের অপশন ব্যবহার করুন।'
                      : 'Open the full A4 dossier preview or download the print-ready PDF directly.'}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#989389]">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                    <span className="font-mono-tabular truncate text-[#DFD8CA]">
                      Curriculum_Vitae_Md_Ibrahim.pdf
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'bn' ? 'A4 (১ পৃষ্ঠা)' : 'A4 Single Page'}</span>
                  </div>
                </div>
              </button>

              <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center lg:justify-end">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onOpenCvModal}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-4 py-2.5 text-xs font-bold text-[#07090D] shadow-sm transition-all hover:from-[#E5C158] hover:to-[#C9A24D] sm:px-5 sm:text-sm"
                >
                  <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'সিভি দেখুন' : 'View CV'}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#F6F3EC] transition-colors hover:border-[#E5C158]/60 hover:bg-white/10 disabled:opacity-60 sm:px-5 sm:text-sm"
                >
                  <Download className="h-4 w-4 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  <span>
                    {downloadingPdf
                      ? lang === 'bn'
                        ? 'ডাউনলোড হচ্ছে...'
                        : 'Downloading...'
                      : lang === 'bn'
                        ? 'PDF ডাউনলোড'
                        : 'Download PDF'}
                  </span>
                </motion.button>
              </div>
            </div>

            <AnimatePresence>
              {printFeedback && !cvPreviewOpen && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-emerald-700/60 bg-emerald-950/60 px-3.5 py-2 text-xs font-medium text-emerald-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{printFeedback}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* Interactive Official PDF CV Preview & Download Modal */}
      <AnimatePresence>
        {cvPreviewOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'bn' ? 'অফিশিয়াল সিভি প্রিভিউ' : 'Official PDF CV Preview'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onCloseCvModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#090B10] text-white shadow-2xl sm:h-[90vh] 2xl:max-w-5xl"
            >
              <div className="h-[2px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />
              <div className="flex flex-col gap-2.5 border-b border-[#1E232E] px-3.5 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandMark className="h-8 w-8 shrink-0" inverted />
                    <div className="min-w-0">
                      <p className="font-editorial truncate text-sm font-bold text-white sm:text-base">
                        {lang === 'bn'
                          ? 'মোঃ ইব্রাহিম — অফিশিয়াল কারিকুলাম ভিটা (PDF)'
                          : 'Md. Ibrahim — Official Curriculum Vitae (PDF)'}
                      </p>
                      <p className="font-mono-tabular truncate text-[11px] text-[#E5C158]">
                        Curriculum_Vitae_Md_Ibrahim.pdf · A4 Single Page
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseCvModal}
                    aria-label={lang === 'bn' ? 'প্রিভিউ বন্ধ করুন' : 'Close CV preview'}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#242A36] bg-[#121620] text-[#DFD8CA] transition-colors hover:bg-[#1B2130] lg:hidden"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0">
                  {/* View Mode Switcher: HD Image vs Native Interactive PDF */}
                  <div
                    role="tablist"
                    aria-label={lang === 'bn' ? 'ভিউ মোড' : 'CV view mode'}
                    className="inline-flex shrink-0 items-center rounded-lg border border-[#242A36] bg-[#11151E] p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewerMode === 'image' && !cvImageFailed}
                      onClick={() => setViewerMode('image')}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        viewerMode === 'image' && !cvImageFailed
                          ? 'bg-[#E5C158] text-[#07090D] shadow-xs'
                          : 'text-[#A39F96] hover:text-white'
                      }`}
                    >
                      {lang === 'bn' ? 'স্পষ্ট ভিউ' : 'HD View'}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewerMode === 'pdf' || cvImageFailed}
                      onClick={() => setViewerMode('pdf')}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        viewerMode === 'pdf' || cvImageFailed
                          ? 'bg-[#E5C158] text-[#07090D] shadow-xs'
                          : 'text-[#A39F96] hover:text-white'
                      }`}
                    >
                      {lang === 'bn' ? 'PDF রিডার' : 'PDF Reader'}
                    </button>
                  </div>

                  {viewerMode === 'image' && !cvImageFailed && (
                    <button
                      type="button"
                      onClick={() => setZoomed((prev) => !prev)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#242A36] bg-[#11151E] px-2.5 py-1.5 text-xs font-medium text-[#DFD8CA] transition-colors hover:border-[#D4AF37]/50 sm:px-3"
                    >
                      {zoomed ? (
                        <>
                          <ZoomOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'ফিট পেজ' : 'Fit Page'}</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'জুম করুন' : 'Zoom In'}</span>
                        </>
                      )}
                    </button>
                  )}

                  <a
                    href={resolvedCvPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#242A36] bg-[#11151E] px-2.5 py-1.5 text-xs font-medium text-[#DFD8CA] transition-colors hover:border-[#D4AF37]/50 sm:px-3"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'নতুন ট্যাবে PDF' : 'Open PDF'}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handlePrintCv}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#242A36] bg-[#11151E] px-2.5 py-1.5 text-xs font-medium text-[#DFD8CA] transition-colors hover:border-[#D4AF37]/50 sm:px-3"
                  >
                    <Printer className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'প্রিন্ট / সেভ' : 'Print / Save'}</span>
                  </button>

                  <a
                    href={resolvedCvPdfUrl}
                    download="Curriculum_Vitae_Md_Ibrahim.pdf"
                    onClick={(e) => {
                      e.preventDefault();
                      handleDownloadPdf();
                    }}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-3 py-1.5 text-xs font-bold text-[#07090D] transition-colors hover:from-[#E5C158] hover:to-[#C9A24D] sm:px-3.5"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {downloadingPdf
                        ? lang === 'bn'
                          ? 'ডাউনলোড হচ্ছে...'
                          : 'Saving...'
                        : lang === 'bn'
                          ? 'ডাউনলোড PDF'
                          : 'Download PDF'}
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={onCloseCvModal}
                    aria-label={lang === 'bn' ? 'প্রিভিউ বন্ধ করুন' : 'Close CV preview'}
                    className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#242A36] bg-[#11151E] text-[#DFD8CA] transition-colors hover:bg-[#1B2130] lg:inline-flex"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {printFeedback && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-3 border-b border-emerald-900/50 bg-emerald-950/60 px-4 py-2 text-xs text-emerald-200 sm:px-5"
                >
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>{printFeedback}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrintFeedback(null)}
                    className="text-[11px] font-medium text-emerald-300 underline-offset-2 hover:underline"
                  >
                    {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-auto bg-[#0D1017] p-4 sm:p-6">
                {viewerMode === 'image' && !cvImageFailed ? (
                  <div className="flex justify-center">
                    <img
                      src={resolvedCvImageUrl}
                      alt={
                        lang === 'bn'
                          ? 'মোঃ ইব্রাহিম — অফিশিয়াল কারিকুলাম ভিটা (PDF)'
                          : 'Md. Ibrahim — Official Curriculum Vitae (PDF)'
                      }
                      onError={() => setCvImageFailed(true)}
                      className={`h-auto rounded-lg border border-[#242A36] bg-white shadow-2xl transition-all duration-200 ${
                        zoomed ? 'w-[1040px] max-w-none' : 'w-full max-w-3xl'
                      }`}
                    />
                  </div>
                ) : (
                  <iframe
                    src={`${resolvedCvPdfUrl}#view=FitH`}
                    title={
                      lang === 'bn'
                        ? 'মোঃ ইব্রাহিম — অফিশিয়াল সিভি (PDF)'
                        : 'Md. Ibrahim — Official CV (PDF)'
                    }
                    className="h-full min-h-[70vh] w-full rounded-lg border border-[#242A36] bg-white"
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
