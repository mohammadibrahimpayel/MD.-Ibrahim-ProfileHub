import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  QrCode,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  buildInterviewShareText,
  copyTextToClipboard,
  downloadCvPdf,
  downloadVCardFile,
  downloadVisitingCardPdf,
  getHiringRoleTrackById,
  HIRING_ROLE_TRACKS,
  normalizeExternalUrl,
  resolvePublicAssetUrl,
  type HiringRoleId,
} from '../utils/portfolioLogic';
import { BrandMark } from './BrandLogo';
import { FacebookIcon, YouTubeIcon } from './SocialIcons';

interface InterviewShowcaseModalProps {
  isOpen: boolean;
  lang: Language;
  data: PortfolioData;
  initialRoleId?: HiringRoleId;
  onClose: () => void;
  onOpenCvModal: () => void;
  onInviteForInterview: (topicTitle: string) => void;
}

export function InterviewShowcaseModal({
  isOpen,
  lang,
  data,
  initialRoleId = 'office-it',
  onClose,
  onOpenCvModal,
  onInviteForInterview,
}: InterviewShowcaseModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedRoleId, setSelectedRoleId] = useState<HiringRoleId>(initialRoleId);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busyAction, setBusyAction] = useState<'cv' | 'card' | null>(null);
  const [copiedPitch, setCopiedPitch] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRoleId(initialRoleId);
  }, [initialRoleId]);

  useEffect(() => {
    if (!isOpen) return;
    setSlideIndex(0);
    setNotice(null);

    const shareUrl =
      typeof window !== 'undefined'
        ? window.location.href.split('#')[0]
        : 'https://ibrahim-profilehub.app';

    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#09090b',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setSlideIndex((prev) => Math.min(3, prev + 1));
      if (e.key === 'ArrowLeft') setSlideIndex((prev) => Math.max(0, prev - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeTrack = getHiringRoleTrackById(selectedRoleId);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleDownloadCv = async () => {
    if (busyAction) return;
    setBusyAction('cv');
    const ok = await downloadCvPdf(data.profile.cvPdfUrl);
    setBusyAction(null);
    if (ok) {
      flashNotice(
        lang === 'bn'
          ? 'অফিশিয়াল সিভি PDF ডাউনলোড হয়েছে।'
          : 'Official CV PDF downloaded.'
      );
    }
  };

  const handleDownloadCard = async () => {
    if (busyAction) return;
    setBusyAction('card');
    const ok = await downloadVisitingCardPdf(data, lang);
    setBusyAction(null);
    if (ok) {
      flashNotice(
        lang === 'bn'
          ? 'ডিজিটাল ভিজিটিং কার্ড PDF ডাউনলোড হয়েছে।'
          : 'Digital Visiting Card PDF downloaded.'
      );
    }
  };

  const handleSaveVCard = () => {
    const ok = downloadVCardFile(data, lang);
    if (ok) {
      flashNotice(
        lang === 'bn'
          ? 'কন্টাক্ট ফাইল (.vcf) ডাউনলোড হয়েছে।'
          : 'Contact card (.vcf) downloaded.'
      );
    }
  };

  const handleCopyShareMessage = async () => {
    const shareUrl = window.location.href.split('#')[0];
    const msg = buildInterviewShareText(data, lang, shareUrl);
    const ok = await copyTextToClipboard(msg);
    if (ok) {
      setCopiedPitch(true);
      flashNotice(
        lang === 'bn'
          ? 'HR / কোম্পানিতে পাঠানোর মেসেজ ও সিভি লিংক কপি হয়েছে।'
          : 'Recruiter intro message & CV link copied.'
      );
      window.setTimeout(() => setCopiedPitch(false), 2400);
    }
  };

  const slides = [
    {
      index: '01',
      label: lang === 'bn' ? 'কেন নিয়োগ দেবেন' : 'Why Hire Me',
    },
    {
      index: '02',
      label: lang === 'bn' ? 'উপযুক্ত পদ ও দক্ষতা' : 'Role Match',
    },
    {
      index: '03',
      label: lang === 'bn' ? 'বাস্তব কাজের প্রমাণ' : 'Live Proof',
    },
    {
      index: '04',
      label: lang === 'bn' ? 'QR কোড ও সিভি প্যাক' : 'QR & Hiring Pack',
    },
  ];

  const proofItems = data.gallery.slice(0, 4);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={
            lang === 'bn'
              ? 'ইন্টারভিউ প্রেজেন্টেশন ও QR শোকেস'
              : 'Live Interview Presentation & QR Showcase'
          }
          data-testid="interview-showcase-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white text-[#0B0D12] shadow-2xl dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC]"
          >
            {/* Header Bar */}
            <div className="h-[2px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />
            <div className="flex items-center justify-between gap-3 border-b border-[#1E232E] bg-[#0B0D12] px-4 py-3 text-white sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <BrandMark
                  className="h-9 w-9 shrink-0"
                  imageSrc={resolvePublicAssetUrl(data.profile.portraitUrl)}
                  imageClassName="h-full w-full rounded-[9px] object-cover object-top select-none"
                  inverted
                />
                <div className="min-w-0">
                  <p className="font-editorial truncate text-sm font-bold text-white sm:text-base">
                    {data.profile.name[lang]} ·{' '}
                    <span className="font-medium text-[#E5C158]">
                      {lang === 'bn' ? 'ইন্টারভিউ ও QR শোকেস' : 'Interview & QR Showcase'}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-[#989389]">
                    Ibrahim ProfileHub ·{' '}
                    {lang === 'bn'
                      ? '৬০ সেকেন্ডে সিভি, দক্ষতা ও QR কোড'
                      : '60-Second Executive Brief & QR'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'bn' ? 'প্রেজেন্টেশন বন্ধ করুন' : 'Close presentation'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#242A36] bg-[#121620] text-[#DFD8CA] transition-colors hover:border-[#D4AF37]/50 hover:bg-[#1A202E]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Slide Progress Tabs */}
            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'প্রেজেন্টেশন স্লাইড' : 'Presentation slides'}
              className="grid grid-cols-2 gap-1.5 border-b border-[#E3DDD1] bg-[#FAF8F3] px-3 py-2 sm:grid-cols-4 sm:px-6 dark:border-[#1E232E] dark:bg-[#0D1017]"
            >
              {slides.map((s, idx) => {
                const active = slideIndex === idx;
                return (
                  <button
                    key={s.index}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`interview-slide-tab-${idx}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0B0D12] text-[#E5C158] shadow-xs dark:bg-[#E5C158] dark:text-[#07090D]'
                        : 'text-[#525660] hover:bg-white hover:text-[#0B0D12] dark:text-[#A39F96] dark:hover:bg-[#141822] dark:hover:text-white'
                    }`}
                  >
                    <span className="font-mono-tabular text-[11px] opacity-80">
                      {s.index}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Slide Content Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {slideIndex === 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
                  {/* Double-Matted Executive Frame (100% untouched original photo) */}
                  <div className="mx-auto w-full max-w-[260px] md:col-span-4 md:max-w-none">
                    <div className="overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#0B0D12] shadow-lg dark:border-[#D4AF37]/35">
                      <div
                        aria-hidden="true"
                        className="h-[2px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]"
                      />
                      <div className="p-2.5">
                        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#0F131C] p-[3px]">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1.5 top-1.5 z-10 h-2.5 w-2.5 rounded-tl-[3px] border-l-[1.5px] border-t-[1.5px] border-[#E5C158]/85"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute right-1.5 top-1.5 z-10 h-2.5 w-2.5 rounded-tr-[3px] border-r-[1.5px] border-t-[1.5px] border-[#E5C158]/85"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 h-2.5 w-2.5 rounded-bl-[3px] border-b-[1.5px] border-l-[1.5px] border-[#E5C158]/85"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 h-2.5 w-2.5 rounded-br-[3px] border-b-[1.5px] border-r-[1.5px] border-[#E5C158]/85"
                          />
                          <div className="h-full w-full overflow-hidden rounded-[9px] ring-1 ring-white/15">
                            <img
                              src={resolvePublicAssetUrl(data.profile.portraitUrl)}
                              alt={data.profile.name[lang]}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-center"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="border-t border-white/10 bg-[#0D1017] px-4 py-3 text-white">
                        <p className="font-editorial text-base font-bold">
                          {data.profile.name[lang]}
                        </p>
                        <p className="mt-0.5 text-xs text-[#BEB9AE]">
                          {lang === 'bn'
                            ? 'কম্পিউটার সায়েন্স (CST) · প্রতিষ্ঠাতা, RNI Graphics'
                            : 'Diploma in CST · Founder, RNI Graphics'}
                        </p>
                        <p className="mt-2 text-[11px] font-medium text-[#E5C158]">
                          {data.profile.presentAddress[lang]}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-8">
                    <p className="font-mono-tabular text-[11px] font-bold tracking-[0.14em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                      {lang === 'bn'
                        ? 'স্লাইড ০১ · নিয়োগকর্তার জন্য মূল সারসংক্ষেপ'
                        : 'Slide 01 · Executive Candidate Summary'}
                    </p>
                    <h3 className="font-editorial mt-1.5 text-balance text-xl font-bold tracking-tight text-[#0B0D12] sm:text-2xl dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'একজন দক্ষ কর্মীতেই অফিস, আইটি, ই-কমার্স ও ক্রিয়েটিভ মিডিয়ার সমাধান'
                        : 'One Disciplined Hire Covering Office Ops, E-Commerce, Creative Media & IT'}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#454954] dark:text-[#BEB9AE]">
                      {data.profile.aboutSummary[lang]}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        {
                          title:
                            lang === 'bn'
                              ? '১. ৩টি কাজ এক হাতে'
                              : '1. Multi-Role Value',
                          desc:
                            lang === 'bn'
                              ? 'অফিস ও ই-কমার্স পরিচালনা, গ্রাফিক-ভিডিও ডিজাইন এবং আইটি-ওয়েব সাপোর্ট একসাথে সামলাতে সক্ষম।'
                              : 'Combines office/e-commerce operations, graphic/video creation, and IT/AI web execution.',
                        },
                        {
                          title:
                            lang === 'bn'
                              ? '২. বাস্তব টিম অভিজ্ঞতা'
                              : '2. Real Leadership',
                          desc:
                            lang === 'bn'
                              ? 'RNI Graphics প্রতিষ্ঠা ও পরিচালনা এবং টেকজাফরা এজেন্সিতে কাজের বাস্তব অভিজ্ঞতা।'
                              : 'Founded & led RNI Graphics since 2020 and delivered client media at Techjafra Agency.',
                        },
                        {
                          title:
                            lang === 'bn'
                              ? '৩. অফলাইন ও অনলাইন'
                              : '3. Offline & Online',
                          desc:
                            lang === 'bn'
                              ? 'অন-সাইট সরাসরি অফিস ও রিমোট (অনলাইন) — উভয় মাধ্যমেই তাৎক্ষণিক যোগদানের জন্য প্রস্তুত।'
                              : 'Immediate readiness for both On-Site Office & Remote engagements.',
                        },
                      ].map((pillar) => (
                        <div
                          key={pillar.title}
                          className="rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] p-3.5 dark:border-[#242A36] dark:bg-[#0E1117]"
                        >
                          <p className="text-xs font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                            {pillar.title}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#4A4E58] dark:text-[#A39F96]">
                            {pillar.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {slideIndex === 1 && (
                <div>
                  <p className="font-mono-tabular text-[11px] font-bold tracking-[0.14em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                    {lang === 'bn'
                      ? 'স্লাইড ০২ · পদের সাথে দক্ষতার সরাসরি মিল'
                      : 'Slide 02 · Interactive Role-to-Skill Match'}
                  </p>
                  <h3 className="font-editorial mt-1 text-xl font-bold text-[#0B0D12] sm:text-2xl dark:text-[#F6F3EC]">
                    {lang === 'bn'
                      ? 'যেকোনো পদ নির্বাচন করুন ও প্রথম দিনের সক্ষমতা দেখুন'
                      : 'Select Any Target Role to Inspect Day-One Output'}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-4">
                    {HIRING_ROLE_TRACKS.map((track) => {
                      const active = track.id === selectedRoleId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setSelectedRoleId(track.id)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#0B0D12] bg-[#0B0D12] text-[#E5C158] dark:border-[#E5C158] dark:bg-[#E5C158] dark:text-[#07090D]'
                              : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#454954] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#BEB9AE]'
                          }`}
                        >
                          {track.label[lang]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] p-4 sm:p-5 dark:border-[#242A36] dark:bg-[#0E1117]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-3.5 dark:border-[#1E232E]">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#9E7322] dark:text-[#E5C158]">
                          <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{activeTrack.targetRoleTitle[lang]}</span>
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#454954] sm:text-sm dark:text-[#C5C0B5]">
                          {activeTrack.summary[lang]}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInviteForInterview(activeTrack.scheduleTopic[lang]);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B0D12] px-3.5 py-2 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#161B26] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
                      >
                        <span>
                          {lang === 'bn' ? 'এই পদে ইন্টারভিউ ডাকুন' : 'Invite for This Role'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                          {lang === 'bn' ? 'প্রথম দিনের ডেলিভারেবলস' : 'Day-One Deliverables'}
                        </p>
                        <ul className="mt-2 space-y-2">
                          {activeTrack.dayOneDeliverables[lang].map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#454954] dark:text-[#C5C0B5]"
                            >
                              <CheckCircle2
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                          {lang === 'bn' ? 'যোগ্যতা ও প্রমাণ' : 'Credentials & Proof'}
                        </p>
                        <ul className="mt-2 space-y-2">
                          {activeTrack.toolsAndProof[lang].map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#454954] dark:text-[#C5C0B5]"
                            >
                              <ShieldCheck
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {slideIndex === 2 && (
                <div>
                  <p className="font-mono-tabular text-[11px] font-bold tracking-[0.14em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                    {lang === 'bn'
                      ? 'স্লাইড ০৩ · যাচাইকৃত কাজের ও অর্জনের প্রমাণ'
                      : 'Slide 03 · Verified Work & Achievement Proof'}
                  </p>
                  <h3 className="font-editorial mt-1 text-xl font-bold text-[#0B0D12] sm:text-2xl dark:text-[#F6F3EC]">
                    {lang === 'bn'
                      ? 'সম্মাননা, এজেন্সি নেতৃত্ব ও অফিশিয়াল চ্যানেল'
                      : 'Recognition, Agency Leadership & Verified Channels'}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {proofItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3.5 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] p-3 dark:border-[#242A36] dark:bg-[#0E1117]"
                      >
                        <img
                          src={resolvePublicAssetUrl(item.imageUrl)}
                          alt={item.title[lang]}
                          referrerPolicy="no-referrer"
                          className="h-16 w-16 shrink-0 rounded-lg object-cover object-top"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                            {item.title[lang]}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#4A4E58] dark:text-[#A39F96]">
                            {item.description[lang]}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5DFD3] pt-4 text-xs dark:border-[#1E232E]">
                    <span className="font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]">
                      {lang === 'bn' ? 'যাচাইকৃত অফিশিয়াল লিংক:' : 'Verified Official Links:'}
                    </span>
                    {data.contact.facebookPersonalPage && (
                      <a
                        href={normalizeExternalUrl(data.contact.facebookPersonalPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#DFD8CA] bg-[#FAF8F3] px-2.5 py-1 font-medium text-[#14284B] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#9CB7E8]"
                      >
                        <FacebookIcon className="h-3 w-3 shrink-0" />
                        <span>{lang === 'bn' ? 'পার্সোনাল অফিশিয়াল পেজ' : 'Personal Page'}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {data.contact.facebookRniGraphicsPage && (
                      <a
                        href={normalizeExternalUrl(data.contact.facebookRniGraphicsPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#FAF4E8] px-2.5 py-1 font-medium text-[#9E7322] hover:bg-[#F3EAD3] dark:border-[#D4AF37]/30 dark:bg-[#1B170D] dark:text-[#E5C158]"
                      >
                        <FacebookIcon className="h-3 w-3 shrink-0" />
                        <span>RNI Graphics</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {data.contact.youtubeChannel && (
                      <a
                        href={normalizeExternalUrl(data.contact.youtubeChannel)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                      >
                        <YouTubeIcon className="h-3 w-3 shrink-0" />
                        <span>{lang === 'bn' ? 'YouTube চ্যানেল' : 'YouTube Channel'}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    <a
                      href={normalizeExternalUrl(data.contact.behance)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFD8CA] bg-white px-2.5 py-1 font-medium text-[#3B3F4A] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#C5C0B5]"
                    >
                      <span>Behance</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <a
                      href={normalizeExternalUrl(data.contact.linkedin)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFD8CA] bg-white px-2.5 py-1 font-medium text-[#3B3F4A] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#C5C0B5]"
                    >
                      <span>LinkedIn</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}

              {slideIndex === 3 && (
                <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-12 md:items-center">
                  {/* Live Camera-Scannable QR Card */}
                  <div className="flex flex-col items-center rounded-2xl border border-[#DFD8CA] bg-[#FAF8F3] p-4 text-center sm:p-5 md:col-span-5 dark:border-[#242A36] dark:bg-[#0E1117]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#9E7322] dark:text-[#E5C158]">
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'ইন্টারভিউ বোর্ডে স্ক্যান করুন'
                          : 'Scan Live in Interview'}
                      </span>
                    </div>

                    <div className="mt-2.5 rounded-xl border border-[#DFD8CA] bg-white p-2.5 shadow-xs sm:mt-3 sm:p-3">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={
                            lang === 'bn'
                              ? 'মোঃ ইব্রাহিমের ইন্টারঅ্যাক্টিভ সিভি ও প্রোফাইল QR কোড'
                              : "QR Code for Md. Ibrahim's Interactive CV & Profile"
                          }
                          data-testid="interview-qr-img"
                          className="h-36 w-36 sm:h-44 sm:w-44"
                        />
                      ) : (
                        <div className="flex h-36 w-36 items-center justify-center text-xs text-zinc-500 sm:h-44 sm:w-44">
                          {lang === 'bn' ? 'QR তৈরি হচ্ছে...' : 'Generating QR...'}
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#4A4E58] sm:mt-3 dark:text-[#A39F96]">
                      {lang === 'bn'
                        ? 'ফোনের ক্যামেরা ধরলেই HR ম্যানেজার সরাসরি আপনার সিভি, ভিজিটিং কার্ড ও প্রোফাইল নিজের ফোনে খুলে নিতে পারবেন।'
                        : 'Point any phone camera to instantly open this interactive CV, Visiting Card & contact pack.'}
                    </p>
                  </div>

                  {/* Instant Hiring Pack Downloads */}
                  <div className="md:col-span-7">
                    <p className="font-mono-tabular text-[11px] font-bold tracking-[0.14em] uppercase text-[#9E7322] dark:text-[#E5C158]">
                      {lang === 'bn'
                        ? 'স্লাইড ০৪ · এক ক্লিকে নিয়োগকর্তার প্যাক'
                        : 'Slide 04 · One-Tap Recruiter Hiring Pack'}
                    </p>
                    <h3 className="font-editorial mt-1 text-xl font-bold text-[#0B0D12] sm:text-2xl dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'সিভি, ভিজিটিং কার্ড ও সরাসরি যোগাযোগ সংরক্ষণ করুন'
                        : 'Save Official CV, Visiting Card & Direct Contact'}
                    </h3>

                    <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownloadCv}
                        disabled={busyAction !== null}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B0D12] px-3 py-2 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#161B26] disabled:opacity-60 sm:px-4"
                      >
                        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {busyAction === 'cv'
                            ? lang === 'bn'
                              ? 'ডাউনলোড...'
                              : 'Downloading...'
                            : lang === 'bn'
                              ? 'সিভি (PDF)'
                              : 'CV (PDF)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadCard}
                        disabled={busyAction !== null}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-3 py-2 text-xs font-bold text-[#07090D] transition-all hover:from-[#E5C158] hover:to-[#C9A24D] disabled:opacity-60 sm:px-4"
                      >
                        <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {busyAction === 'card'
                            ? lang === 'bn'
                              ? 'তৈরি হচ্ছে...'
                              : 'Preparing...'
                            : lang === 'bn'
                              ? 'কার্ড (PDF)'
                              : 'Card (PDF)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveVCard}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DFD8CA] bg-white px-3 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:border-[#9E7322] sm:px-4 dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F6F3EC] dark:hover:border-[#E5C158]/60"
                      >
                        <UserPlus className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        <span className="truncate">
                          {lang === 'bn'
                            ? 'কন্টাক্ট (.vcf)'
                            : 'Save (.vcf)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyShareMessage}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DFD8CA] bg-white px-3 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:border-[#9E7322] sm:px-4 dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F6F3EC] dark:hover:border-[#E5C158]/60"
                      >
                        {copiedPitch ? (
                          <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {copiedPitch
                            ? lang === 'bn'
                              ? 'কপি হয়েছে'
                              : 'Pitch Copied'
                            : lang === 'bn'
                              ? 'HR মেসেজ কপি'
                              : 'Copy HR Pitch'}
                        </span>
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#E5DFD3] pt-4 dark:border-[#1E232E]">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCvModal();
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E7322] hover:underline dark:text-[#E5C158]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {lang === 'bn' ? 'পূর্ণাঙ্গ A4 সিভি প্রিভিউ' : 'Open Full A4 CV Preview'}
                        </span>
                      </button>
                      <span aria-hidden="true" className="text-[#C7BFA9] dark:text-[#2D3442]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInviteForInterview(activeTrack.scheduleTopic[lang]);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#454954] hover:text-[#9E7322] dark:text-[#C5C0B5] dark:hover:text-[#E5C158]"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {lang === 'bn' ? 'সরাসরি ইন্টারভিউ সিডিউল' : 'Book Interview Slot'}
                        </span>
                      </button>
                    </div>

                    {notice && (
                      <p
                        role="status"
                        className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{notice}</span>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Slide Navigation */}
            <div className="flex items-center justify-between gap-3 border-t border-[#E3DDD1] bg-[#FAF8F3] px-4 py-3 sm:px-6 dark:border-[#1E232E] dark:bg-[#0D1017]">
              <button
                type="button"
                onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
                disabled={slideIndex === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DFD8CA] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:border-[#9E7322] disabled:opacity-40 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}</span>
              </button>

              <span className="font-mono-tabular text-xs font-semibold text-[#6B6E78] dark:text-[#989389]">
                0{slideIndex + 1} / 04
              </span>

              {slideIndex < 3 ? (
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => Math.min(3, prev + 1))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B0D12] px-4 py-2 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#161B26] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
                >
                  <span>{lang === 'bn' ? 'পরবর্তী স্লাইড' : 'Next Slide'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInviteForInterview(activeTrack.scheduleTopic[lang]);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-4 py-2 text-xs font-bold text-[#07090D] transition-all hover:from-[#E5C158] hover:to-[#C9A24D]"
                >
                  <span>
                    {lang === 'bn' ? 'ইন্টারভিউ সিডিউল করুন' : 'Schedule Interview'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
