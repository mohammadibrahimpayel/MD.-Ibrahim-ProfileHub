import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  UserPlus,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  copyTextToClipboard,
  downloadVCardFile,
  downloadVisitingCardPdf,
  downloadVisitingCardPng,
  getContactEmails,
  normalizeExternalUrl,
  resolvePublicAssetUrl,
} from '../utils/portfolioLogic';
import { BrandMark } from './BrandLogo';
import { FacebookIcon, YouTubeIcon } from './SocialIcons';

interface VisitingCardSectionProps {
  lang: Language;
  data: PortfolioData;
}

export function VisitingCardSection({ lang, data }: VisitingCardSectionProps) {
  const [cardBusy, setCardBusy] = useState<'pdf' | 'png' | null>(null);
  const [cardNotice, setCardNotice] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const showCardNotice = (msg: string) => {
    setCardNotice(msg);
    window.setTimeout(() => setCardNotice(null), 3500);
  };

  const handleSaveVCard = () => {
    const ok = downloadVCardFile(data, lang);
    if (ok) {
      showCardNotice(
        lang === 'bn'
          ? 'ডিজিটাল ভিজিটিং কার্ড (.vcf) ডাউনলোড হয়েছে—ফোনে কন্টাক্ট সেভ করুন।'
          : 'Digital Visiting Card (.vcf) downloaded—open to save contact.'
      );
    }
  };

  const handleDownloadCardPdf = async () => {
    if (cardBusy) return;
    setCardBusy('pdf');
    const ok = await downloadVisitingCardPdf(data, lang);
    setCardBusy(null);
    if (ok) {
      showCardNotice(
        lang === 'bn'
          ? 'ভিজিটিং কার্ড PDF (Md_Ibrahim_Visiting_Card.pdf) ডাউনলোড হয়েছে।'
          : 'Visiting Card PDF (Md_Ibrahim_Visiting_Card.pdf) downloaded.'
      );
    }
  };

  const handleDownloadCardPng = async () => {
    if (cardBusy) return;
    setCardBusy('png');
    const ok = await downloadVisitingCardPng(data, lang);
    setCardBusy(null);
    if (ok) {
      showCardNotice(
        lang === 'bn'
          ? 'ভিজিটিং কার্ড ইমেজ (PNG) সেভ হয়েছে।'
          : 'Visiting Card image (PNG) saved.'
      );
    }
  };

  const handleCopyProfileUrl = async () => {
    const shareUrl = window.location.href.split('#')[0];
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setLinkCopied(true);
      showCardNotice(
        lang === 'bn'
          ? 'অফিশিয়াল প্রোফাইল ও ভিজিটিং কার্ড লিংক কপি হয়েছে।'
          : 'Official profile & visiting card link copied.'
      );
      window.setTimeout(() => setLinkCopied(false), 2400);
    } else {
      showCardNotice(
        lang === 'bn'
          ? 'ব্রাউজার অটো-কপি বন্ধ রেখেছে — অনুগ্রহ করে ঠিকানা বার থেকে লিংকটি কপি করুন।'
          : 'Clipboard blocked by browser — please copy the link from the address bar.'
      );
    }
  };

  return (
    <section
      id="visiting-card"
      className="no-print scroll-mt-20 border-t border-[#E3DDD1] py-12 sm:py-18 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2.5 sm:mb-9">
          <div>
            <p className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase text-[#9E7322] dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'অফিশিয়াল ডিজিটাল ভিজিটিং কার্ড'
                : 'Official Digital Visiting Card'}
            </p>
            <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#0B0D12] sm:text-3xl lg:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'ভিজিটিং কার্ড সংরক্ষণ ও সরাসরি শেয়ার করুন'
                : 'Save or Share My Official Visiting Card'}
            </h2>
          </div>
          <span className="font-mono-tabular text-[11px] font-semibold tracking-[0.12em] text-[#6B6E78] dark:text-[#989389]">
            {lang === 'bn' ? 'ডিজিটাল কার্ড · .VCF · PDF · PNG' : 'DIGITAL CARD · .VCF · PDF · PNG'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Private-Banking Black & Champagne Gold Digital Visiting Card */}
          <motion.div
            data-testid="digital-visiting-card"
            initial={{ opacity: 0.96, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#080A0F] via-[#111520] to-[#080A0F] text-white shadow-[0_28px_64px_-24px_rgba(7,9,13,0.72)] lg:col-span-7"
          >
            {/* Burnished Champagne Gold Top Accent */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />

            <div className="p-5 sm:p-7">
              {/* Brand Masthead */}
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3.5">
                  <BrandMark
                    className="h-12 w-12 shrink-0"
                    imageSrc={resolvePublicAssetUrl(data.profile.portraitUrl)}
                    imageClassName="h-full w-full rounded-[10px] object-cover object-top select-none"
                    inverted
                  />
                  <div className="min-w-0">
                    <p
                      className={`font-mono-tabular text-[10px] font-bold text-[#E5C158] ${
                        lang === 'en' ? 'uppercase tracking-[0.16em]' : ''
                      }`}
                    >
                      {lang === 'bn' ? 'অফিশিয়াল ভিজিটিং কার্ড' : 'DIGITAL VISITING CARD'}
                    </p>
                    <h3 className="font-editorial truncate text-lg font-bold text-white sm:text-xl">
                      {data.profile.name[lang]}
                    </h3>
                    <p className="truncate text-xs text-[#DFD8CA]">
                      {data.profile.brandTitle[lang]}
                    </p>
                  </div>
                </div>
                <CreditCard className="h-5 w-5 shrink-0 text-[#E5C158]/85" aria-hidden="true" />
              </div>

              {/* Role & Specialties */}
              <p className="mt-3.5 text-xs font-medium leading-relaxed text-[#BEB9AE] sm:text-[13px]">
                {lang === 'bn'
                  ? 'প্রতিষ্ঠাতা, RNI Graphics · ডিপ্লোমা ইন কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি · ই-কমার্স, গ্রাফিক ডিজাইন, ভিডিও এডিটিং ও এআই ওয়েব সমাধান'
                  : 'Founder, RNI Graphics · Diploma in CST · E-Commerce Ops, Graphic Design, Video Editing & AI Web Solutions'}
              </p>

              {/* Direct Contact Rows */}
              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3.5 text-xs sm:mt-5 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#989389]">
                      {lang === 'bn' ? 'ব্যক্তিগত ফোন' : 'Direct / WhatsApp'}
                    </dt>
                    <dd className="font-mono-tabular mt-0.5 flex flex-col gap-0.5 font-semibold text-white">
                      {data.contact.personalNumbers.map((num) => (
                        <a
                          key={num}
                          href={`tel:${num.replace(/\s+/g, '')}`}
                          className="truncate transition-colors hover:text-[#E5C158]"
                        >
                          {num}
                        </a>
                      ))}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#989389]">
                      {lang === 'bn' ? '২৪/৭ হটলাইন' : '24/7 Hotline'}
                    </dt>
                    <dd className="font-mono-tabular mt-0.5 flex flex-col gap-0.5 font-semibold text-[#F3D88B]">
                      {data.contact.serviceHotlines24x7.map((num) => (
                        <a
                          key={num}
                          href={`tel:${num.replace(/\s+/g, '')}`}
                          className="truncate transition-colors hover:text-white"
                        >
                          {num}
                        </a>
                      ))}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#989389]">
                      {lang === 'bn' ? 'ইমেইল (Gmail)' : 'Official Emails'}
                    </dt>
                    <dd className="mt-0.5 flex flex-col gap-0.5 font-medium text-[#F6F3EC]">
                      {getContactEmails(data.contact).map((email) => (
                        <a
                          key={email}
                          href={`mailto:${email}`}
                          className="truncate transition-colors hover:text-[#E5C158]"
                        >
                          {email}
                        </a>
                      ))}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#989389]">
                      {lang === 'bn' ? 'ঠিকানা' : 'Address'}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#DFD8CA]">
                      {data.profile.presentAddress[lang]}
                    </dd>
                  </div>
                </div>
              </dl>

              {(data.contact.facebookPersonalPage ||
                data.contact.facebookRniGraphicsPage ||
                data.contact.youtubeChannel) && (
                <div className="mt-4 border-t border-white/10 pt-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#989389]">
                    {lang === 'bn'
                      ? 'অফিশিয়াল ফেসবুক পেজ ও ইউটিউব'
                      : 'Official Pages & YouTube'}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {data.contact.facebookPersonalPage && (
                      <a
                        href={normalizeExternalUrl(data.contact.facebookPersonalPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-between gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[#DFD8CA] transition-colors hover:border-[#D4AF37]/50 hover:bg-white/10 hover:text-white sm:justify-center"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <FacebookIcon className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" />
                          <span className="truncate">{lang === 'bn' ? 'পার্সোনাল পেজ' : 'Personal Page'}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                    {data.contact.facebookRniGraphicsPage && (
                      <a
                        href={normalizeExternalUrl(data.contact.facebookRniGraphicsPage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-between gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1.5 text-[11px] font-medium text-[#F3D88B] transition-colors hover:bg-[#D4AF37]/20 hover:text-white sm:justify-center"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <FacebookIcon className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" />
                          <span className="truncate">{lang === 'bn' ? 'RNI Graphics পেজ' : 'RNI Graphics'}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                    {data.contact.youtubeChannel && (
                      <a
                        href={normalizeExternalUrl(data.contact.youtubeChannel)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-between gap-1.5 rounded-lg border border-red-400/30 bg-red-500/12 px-3 py-1.5 text-[11px] font-medium text-red-200 transition-colors hover:bg-red-500/20 hover:text-white sm:justify-center"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <YouTubeIcon className="h-3.5 w-3.5 shrink-0 text-red-400" />
                          <span className="truncate">{lang === 'bn' ? 'YouTube চ্যানেল' : 'YouTube Channel'}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Instant Export & Save Panel */}
          <motion.div
            initial={{ opacity: 0.96, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_18px_40px_-24px_rgba(11,13,18,0.14)] sm:p-6 lg:col-span-5 dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            <h3 className="font-editorial text-lg font-bold text-[#0B0D12] sm:text-xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'এক ক্লিকে ফোনে সেভ বা ডাউনলোড করুন'
                : 'One-Tap Save & Download'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A4E58] sm:text-sm dark:text-[#A39F96]">
              {lang === 'bn'
                ? 'ইন্টারভিউ বা আলোচনার পর আপনার ফোনের কন্টাক্ট লিস্টে সেভ করতে অথবা প্রিন্ট ও WhatsApp-এ শেয়ার করতে নিচের যেকোনো ফরম্যাট বেছে নিন।'
                : 'Save directly to your phone contacts (.vcf), download print-ready PDF or PNG, or copy the official link to share.'}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:mt-5">
              <button
                type="button"
                data-testid="save-vcard-btn"
                onClick={handleSaveVCard}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#1E232E] bg-[#0B0D12] px-3 py-2.5 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#161B26] sm:gap-2 sm:px-4"
              >
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{lang === 'bn' ? 'সেভ (.vcf)' : 'Save (.vcf)'}</span>
              </button>

              <button
                type="button"
                data-testid="download-visiting-card-pdf-btn"
                onClick={handleDownloadCardPdf}
                disabled={cardBusy !== null}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-4 py-2.5 text-xs font-bold text-[#07090D] transition-all hover:from-[#E5C158] hover:to-[#C9A24D] disabled:opacity-60"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {cardBusy === 'pdf'
                    ? lang === 'bn'
                      ? 'তৈরি হচ্ছে...'
                      : 'Building...'
                    : lang === 'bn'
                      ? 'কার্ড PDF'
                      : 'Card PDF'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCardPng}
                disabled={cardBusy !== null}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-4 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:border-[#9E7322] disabled:opacity-60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC] dark:hover:border-[#E5C158]/60"
              >
                <ImageIcon className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'কার্ড PNG' : 'Card PNG'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyProfileUrl}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-4 py-2 text-xs font-semibold text-[#0B0D12] transition-colors hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC] dark:hover:border-[#E5C158]/60"
              >
                {linkCopied ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                )}
                <span>
                  {linkCopied
                    ? lang === 'bn'
                      ? 'কপি হয়েছে'
                      : 'Copied'
                    : lang === 'bn'
                      ? 'লিংক কপি'
                      : 'Copy Link'}
                </span>
              </button>
            </div>

            {cardNotice && (
              <p
                role="status"
                className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{cardNotice}</span>
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
