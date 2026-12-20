import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CalendarCheck,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Receipt,
  Send,
  Share2,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import {
  BehanceIcon,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  YouTubeIcon,
} from './SocialIcons';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  buildEmailMailtoUrl,
  buildMeetingCalendarIcs,
  buildMeetingReceipt,
  buildMeetingReceiptPdfAssets,
  buildSmsUrl,
  buildWhatsAppUrl,
  copyTextToClipboard,
  downloadMeetingReceiptPdf,
  downloadMeetingReceiptPng,
  getContactEmails,
  isStaticHostingRuntime,
  normalizeExternalUrl,
  parseJsonResponseSafe,
  resolvePublicAssetUrl,
  triggerBlobUrlDownload,
  validateMeetingForm,
  type MeetingFormValues,
  type MeetingMode,
  type MeetingReceipt,
  type MeetingReceiptPdfAssets,
} from '../utils/portfolioLogic';

interface MeetingSchedulerProps {
  lang: Language;
  data: PortfolioData;
  preselectedTopic: string;
  preselectedMeetingMode?: MeetingMode;
}

export function MeetingScheduler({
  lang,
  data,
  preselectedTopic,
  preselectedMeetingMode,
}: MeetingSchedulerProps) {
  const defaultTopic =
    lang === 'bn'
      ? 'সাক্ষাৎকার, Zoom ও অফিস অপারেশন'
      : 'Interview, Zoom & Office Operations';
  const todayIso = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState<MeetingFormValues>({
    name: '',
    organization: '',
    contact: '',
    topic: preselectedTopic || defaultTopic,
    meetingMode: preselectedMeetingMode || 'zoom',
    zoomLink: '',
    meetingLocation: '',
    date: todayIso,
    timeSlot: '11:00 AM BST',
    notes: '',
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof MeetingFormValues, string>>
  >({});
  const [confirmedReceipt, setConfirmedReceipt] = useState<MeetingReceipt | null>(null);
  const [pdfAssets, setPdfAssets] = useState<MeetingReceiptPdfAssets | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [memoModalOpen, setMemoModalOpen] = useState(false);
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [whatsappHandoffTriggered, setWhatsappHandoffTriggered] = useState(false);
  const [whatsappDispatchedOnServer, setWhatsappDispatchedOnServer] = useState(false);
  const [smsDispatchedOnServer, setSmsDispatchedOnServer] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const receiptCardRef = useRef<HTMLDivElement | null>(null);
  const activePdfUrlRef = useRef<string | null>(null);
  const generationSeqRef = useRef(0);

  useEffect(() => {
    if (preselectedTopic) {
      setForm((prev) => ({ ...prev, topic: preselectedTopic }));
    }
  }, [preselectedTopic]);

  useEffect(() => {
    if (preselectedMeetingMode) {
      setForm((prev) => ({ ...prev, meetingMode: preselectedMeetingMode }));
    }
  }, [preselectedMeetingMode]);

  useEffect(() => {
    return () => {
      if (activePdfUrlRef.current) {
        URL.revokeObjectURL(activePdfUrlRef.current);
        activePdfUrlRef.current = null;
      }
    };
  }, []);

  const topicOptions = [
    lang === 'bn'
      ? 'সাক্ষাৎকার, Zoom ও অফিস অপারেশন'
      : 'Interview, Zoom & Office Operations',
    ...data.services.map((s) => s.title[lang]),
  ];

  const timeSlots = [
    '10:00 AM BST',
    '11:00 AM BST',
    '02:00 PM BST',
    '04:30 PM BST',
    '08:00 PM BST',
    '10:00 PM BST (24/7)',
  ];

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  useEffect(() => {
    if (!memoModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMemoModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [memoModalOpen]);

  const handleDownloadIcs = () => {
    try {
      const icsContent = buildMeetingCalendarIcs(
        form,
        lang,
        confirmedReceipt?.receiptId
      );
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Meeting_${form.meetingMode === 'offline' ? 'InPerson' : 'Zoom'}_${confirmedReceipt?.receiptId || 'Md_Ibrahim'}.ics`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      // Ignore blob download failures in restricted environments
    }
  };

  const handleDownloadMemoPdf = async () => {
    if (!confirmedReceipt) return;
    if (pdfAssets) {
      triggerBlobUrlDownload(pdfAssets.pdfUrl, pdfAssets.filename);
      setPdfDownloaded(true);
      return;
    }
    setPdfGenerating(true);
    const created = await downloadMeetingReceiptPdf(confirmedReceipt, lang);
    setPdfGenerating(false);
    if (created) {
      if (activePdfUrlRef.current && activePdfUrlRef.current !== created.pdfUrl) {
        URL.revokeObjectURL(activePdfUrlRef.current);
      }
      activePdfUrlRef.current = created.pdfUrl;
      setPdfAssets(created);
      setPdfDownloaded(true);
    }
  };

  const triggerExternalAnchorDispatch = (url: string): boolean => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    } catch {
      return false;
    }
  };

  const handleSharePdfToWhatsApp = async () => {
    if (!confirmedReceipt) return;
    const directUrl = buildWhatsAppUrl(
      data.contact.whatsappPrimary,
      confirmedReceipt.whatsappReceiptText
    );
    try {
      if (
        pdfAssets?.pdfBlob &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof File !== 'undefined'
      ) {
        const pdfFile = new File([pdfAssets.pdfBlob], pdfAssets.filename, {
          type: 'application/pdf',
        });
        const sharePayload: ShareData = {
          title: `${confirmedReceipt.brandTitle} — ${confirmedReceipt.receiptId}`,
          text: confirmedReceipt.whatsappReceiptText,
          files: [pdfFile],
        };
        if (!navigator.canShare || navigator.canShare(sharePayload)) {
          await navigator.share(sharePayload);
          return;
        }
      }
    } catch {
      // Fall back cleanly to direct WhatsApp message link if Web Share is cancelled or unsupported
    }
    triggerExternalAnchorDispatch(directUrl);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateMeetingForm(form, lang);
    setErrors(validation.errors);
    if (!validation.valid) {
      setConfirmedReceipt(null);
      setPdfAssets(null);
      setPdfDownloaded(false);
      setWhatsappHandoffTriggered(false);
      setWhatsappDispatchedOnServer(false);
      setSmsDispatchedOnServer(false);
      const firstInvalidId = validation.errors.name
        ? 'meet-name'
        : validation.errors.contact
          ? 'meet-contact'
          : validation.errors.date
            ? 'meet-date'
            : 'meet-time';
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    const submittedForm = { ...form };
    const issuedReceipt = buildMeetingReceipt(submittedForm, lang, data);
    setConfirmedReceipt(issuedReceipt);
    setPdfAssets(null);
    setPdfDownloaded(false);
    setPdfGenerating(true);
    setWhatsappDispatchedOnServer(false);
    setSmsDispatchedOnServer(false);

    // Automatically hand off the formatted official client receipt directly to our WhatsApp (+8801752736311)
    if (autoSendWhatsApp) {
      const directWaUrl = buildWhatsAppUrl(
        data.contact.whatsappPrimary,
        issuedReceipt.whatsappReceiptText
      );
      const dispatched = triggerExternalAnchorDispatch(directWaUrl);
      setWhatsappHandoffTriggered(dispatched);
    } else {
      setWhatsappHandoffTriggered(false);
    }

    // Scroll the generated memo receipt immediately into view on both mobile & desktop
    setTimeout(() => {
      receiptCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);

    // Generate real A4 Memo PDF immediately and trigger automatic customer PDF download
    const seq = ++generationSeqRef.current;
    void buildMeetingReceiptPdfAssets(issuedReceipt, lang).then((assets) => {
      if (seq !== generationSeqRef.current) {
        if (assets?.pdfUrl) URL.revokeObjectURL(assets.pdfUrl);
        return;
      }
      setPdfGenerating(false);
      if (assets) {
        if (activePdfUrlRef.current) {
          URL.revokeObjectURL(activePdfUrlRef.current);
        }
        activePdfUrlRef.current = assets.pdfUrl;
        setPdfAssets(assets);
        const downloaded = triggerBlobUrlDownload(assets.pdfUrl, assets.filename);
        setPdfDownloaded(downloaded);
      }
    });

    // Persist record on server & trigger optional background WhatsApp/SMS alert when configured
    if (!isStaticHostingRuntime()) {
      void fetch('/api/meeting-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...submittedForm,
        lang,
        receiptId: issuedReceipt.receiptId,
        whatsappReceiptText: issuedReceipt.whatsappReceiptText,
      }),
    })
      .then((res) =>
        res.ok
          ? parseJsonResponseSafe<{
              ok?: boolean;
              receiptId?: string;
              issuedAt?: string;
              whatsappDispatched?: boolean;
              smsDispatched?: boolean;
            }>(res)
          : null
      )
      .then((payload) => {
        if (payload?.ok && payload.whatsappDispatched) {
          setWhatsappDispatchedOnServer(true);
        }
        if (payload?.ok && payload.smsDispatched) {
          setSmsDispatchedOnServer(true);
        }
      })
      .catch(() => {
        // Offline/static GitHub Pages mode keeps automatic direct WhatsApp handoff & PDF cleanly
      });
    }
  };

  const confirmedSummary = confirmedReceipt?.whatsappReceiptText ?? null;

  const whatsappDispatchUrl = confirmedReceipt
    ? buildWhatsAppUrl(
        data.contact.whatsappPrimary,
        confirmedReceipt.whatsappReceiptText
      )
    : buildWhatsAppUrl(
        data.contact.whatsappPrimary,
        lang === 'bn'
          ? 'আসসালামু আলাইকুম ইব্রাহিম, আমি একটি মিটিং সিডিউল করতে চাই।'
          : 'Hello Md. Ibrahim, I would like to schedule a meeting.'
      );

  const smsDispatchUrl = confirmedReceipt
    ? buildSmsUrl(data.contact.whatsappPrimary, confirmedReceipt.smsText)
    : buildSmsUrl(
        data.contact.whatsappPrimary,
        lang === 'bn'
          ? 'আসসালামু আলাইকুম ইব্রাহিম, একটি মিটিং সিডিউল করতে চাই।'
          : 'Hello Md. Ibrahim, I would like to schedule a meeting.'
      );

  const emailDispatchUrl = confirmedReceipt
    ? buildEmailMailtoUrl(
        data.contact.email,
        lang === 'bn'
          ? `[${confirmedReceipt.receiptId}] মিটিং অনুরোধ: ${form.topic} — ${form.name}`
          : `[${confirmedReceipt.receiptId}] Meeting Request: ${form.topic} — ${form.name}`,
        confirmedReceipt.summaryText
      )
    : buildEmailMailtoUrl(
        data.contact.email,
        'Portfolio Inquiry — Md. Ibrahim',
        ''
      );

  return (
    <section id="schedule" className="scroll-mt-20 py-12 sm:py-18 lg:py-22">
      <div className="studio-container">
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mb-7 border-b border-[#E3DDD1] pb-6 sm:mb-10 sm:pb-8 dark:border-[#1E232E]"
        >
          <p className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase text-[#9E7322] dark:text-[#E5C158]">
            {lang === 'bn' ? '২৪/৭ যোগাযোগ ও এক্সিকিউটিভ সিডিউল' : '24/7 Executive Contact & Scheduling'}
          </p>
          <h2 className="font-editorial mt-2.5 max-w-2xl text-balance text-2xl font-bold tracking-tight text-[#0B0D12] sm:text-3xl lg:text-4xl dark:text-[#F6F3EC]">
            {lang === 'bn'
              ? 'সরাসরি ইন্টারভিউ বা প্রজেক্ট কনসালটেশন সিডিউল করুন'
              : 'Schedule an Executive Interview or Project Consultation'}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-12">
          {/* Left 7 Columns: Meeting Booking Form */}
          <motion.div
            initial={{ opacity: 0.94, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_18px_40px_-24px_rgba(11,13,18,0.14)] sm:p-8 lg:col-span-7 dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            <h3 className="font-editorial text-lg font-bold text-[#0B0D12] sm:text-xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'অনলাইন Zoom ও অফলাইন মিটিং আমন্ত্রণ'
                : 'Send Online Zoom or Offline Meeting Invite'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4A4E58] dark:text-[#A39F96]">
              {lang === 'bn'
                ? 'কোনো লিংক ছাড়াই অনলাইন Zoom বা অফলাইন সাক্ষাতের রিকুয়েস্ট পাঠাতে পারবেন—সাবমিট করলেই WhatsApp, Email ও সরাসরি নম্বরে মেসেজ অপশন এবং অটোমেটিক ব্র্যান্ডেড রিসিট পাবেন।'
                : 'Choose Online Zoom Video or Offline In-Person (no link required), dispatch directly via WhatsApp, Email, or Direct Number SMS, and receive an automatic Ibrahim ProfileHub branded receipt.'}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {/* Online Zoom vs Offline In-Person Segmented Mode Toggle */}
              <div>
                <span className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]">
                  {lang === 'bn' ? 'মিটিংয়ের মাধ্যম নির্বাচন করুন *' : 'Meeting Format *'}
                </span>
                <div
                  role="radiogroup"
                  aria-label={lang === 'bn' ? 'মিটিংয়ের মাধ্যম' : 'Meeting Format'}
                  className="mt-1.5 grid grid-cols-2 gap-2.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.meetingMode !== 'offline'}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, meetingMode: 'zoom' }))
                    }
                    className={`flex min-h-[50px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors sm:gap-3 sm:px-3.5 sm:py-2.5 ${
                      form.meetingMode !== 'offline'
                        ? 'border-[#9E7322] bg-[#FAF4E8] text-[#0B0D12] dark:border-[#D4AF37] dark:bg-[#1B170D] dark:text-[#F6F3EC]'
                        : 'border-[#DFD8CA] bg-white text-[#525660] hover:border-[#B8862D]/50 dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#A39F96]'
                    }`}
                  >
                    <Video
                      className={`h-4 w-4 shrink-0 ${
                        form.meetingMode !== 'offline'
                          ? 'text-[#9E7322] dark:text-[#E5C158]'
                          : 'text-[#8C887E]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold">
                        {lang === 'bn' ? 'অনলাইন (Zoom)' : 'Online (Zoom)'}
                      </span>
                      <span className="block truncate text-[10px] opacity-75 sm:text-[11px]">
                        {lang === 'bn' ? 'ভিডিও কনফারেন্স' : 'Video conference'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.meetingMode === 'offline'}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, meetingMode: 'offline' }))
                    }
                    className={`flex min-h-[50px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors sm:gap-3 sm:px-3.5 sm:py-2.5 ${
                      form.meetingMode === 'offline'
                        ? 'border-[#9E7322] bg-[#FAF4E8] text-[#0B0D12] dark:border-[#D4AF37] dark:bg-[#1B170D] dark:text-[#F6F3EC]'
                        : 'border-[#DFD8CA] bg-white text-[#525660] hover:border-[#B8862D]/50 dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#A39F96]'
                    }`}
                  >
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        form.meetingMode === 'offline'
                          ? 'text-[#9E7322] dark:text-[#E5C158]'
                          : 'text-[#8C887E]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold">
                        {lang === 'bn' ? 'অফলাইন (সরাসরি)' : 'Offline (In-Person)'}
                      </span>
                      <span className="block truncate text-[10px] opacity-75 sm:text-[11px]">
                        {lang === 'bn' ? 'চট্টগ্রাম বা অফিস' : 'Chattogram / office'}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {form.meetingMode === 'offline' ? (
                <div>
                  <label
                    htmlFor="meet-location"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn'
                      ? 'সাক্ষাতের স্থান / অফিস ঠিকানা (ঐচ্ছিক)'
                      : 'In-Person Meeting Venue / Address (Optional)'}
                  </label>
                  <input
                    id="meet-location"
                    type="text"
                    value={form.meetingLocation || ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        meetingLocation: e.target.value,
                      }))
                    }
                    placeholder={
                      lang === 'bn'
                        ? 'যেমনঃ হালিশহর বি-ব্লক / জিইসি / আগ্রাবাদ, চট্টগ্রাম বা আপনার অফিস'
                        : 'e.g. Halishahar B-Block / GEC / Agrabad, Chattogram or your office'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="meet-zoom-link"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn'
                      ? 'Zoom মিটিং লিংক — লিংক ছাড়াও রিকুয়েস্ট পাঠাতে পারবেন (ঐচ্ছিক)'
                      : 'Zoom Meeting Link — No Link Required (Optional)'}
                  </label>
                  <input
                    id="meet-zoom-link"
                    type="text"
                    inputMode="url"
                    value={form.zoomLink || ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        zoomLink: e.target.value,
                      }))
                    }
                    placeholder={
                      lang === 'bn'
                        ? 'ফাঁকা রাখতে পারেন (সম্মতির পর ইব্রাহিম Zoom লিংক পাঠাবেন)'
                        : 'Optional — leave blank if Md. Ibrahim should send the link'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="meet-name"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn' ? 'আপনার নাম *' : 'Full Name *'}
                  </label>
                  <input
                    id="meet-name"
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder={
                      lang === 'bn' ? 'যেমনঃ তারিকুল ইসলাম' : 'e.g. Tariqul Islam'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="meet-org"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn'
                      ? 'প্রতিষ্ঠানের নাম (ঐচ্ছিক)'
                      : 'Company / Organization'}
                  </label>
                  <input
                    id="meet-org"
                    type="text"
                    value={form.organization}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        organization: e.target.value,
                      }))
                    }
                    placeholder={
                      lang === 'bn'
                        ? 'যেমনঃ অ্যাপেক্স কমার্স'
                        : 'e.g. Apex Commerce Ltd.'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="meet-contact"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn'
                      ? 'ফোন / হোয়াটসঅ্যাপ / ইমেইল *'
                      : 'Phone / WhatsApp / Email *'}
                  </label>
                  <input
                    id="meet-contact"
                    type="text"
                    value={form.contact}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, contact: e.target.value }))
                    }
                    placeholder="+880 1XXX-XXXXXX"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                  {errors.contact && (
                    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.contact}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="meet-topic"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn' ? 'আলোচনার বিষয়' : 'Consultation Topic'}
                  </label>
                  <select
                    id="meet-topic"
                    value={form.topic}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, topic: e.target.value }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  >
                    {topicOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="meet-date"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn' ? 'পছন্দের তারিখ *' : 'Preferred Date *'}
                  </label>
                  <input
                    id="meet-date"
                    type="date"
                    min={todayIso}
                    value={form.date}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.date}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="meet-time"
                    className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                  >
                    {lang === 'bn' ? 'সময় নির্বাচন *' : 'Time Slot *'}
                  </label>
                  <select
                    id="meet-time"
                    value={form.timeSlot}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, timeSlot: e.target.value }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                  >
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  {errors.timeSlot && (
                    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.timeSlot}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="meet-notes"
                  className="block text-xs font-semibold text-[#3B3F4A] dark:text-[#C5C0B5]"
                >
                  {lang === 'bn'
                    ? 'সংক্ষিপ্ত বার্তা (ঐচ্ছিক)'
                    : 'Brief Agenda or Notes'}
                </label>
                <textarea
                  id="meet-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder={
                    lang === 'bn'
                      ? 'আপনার প্রতিষ্ঠান, চাকরির ধরন বা প্রজেক্ট সম্পর্কে সংক্ষেপে লিখুন...'
                      : 'Share brief details about the role, project scope, or call link...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2.5 text-base text-[#0B0D12] focus:border-[#9E7322] focus:bg-white focus:outline-none sm:text-sm dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#F6F3EC] dark:focus:border-[#D4AF37]"
                />
              </div>

              {Object.keys(errors).length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'bn'
                      ? 'মেমো রিসিপ্ট PDF তৈরি করতে অনুগ্রহ করে লাল চিহ্নিত বাধ্যতামূলক ঘরগুলো (নাম, যোগাযোগ ও তারিখ) পূরণ করুন।'
                      : 'Please fill in the highlighted required fields (name, contact, and date) to issue your Memo Receipt PDF.'}
                  </span>
                </div>
              )}

              {/* Auto Direct-to-WhatsApp Receipt Toggle */}
              <label
                htmlFor="meet-auto-whatsapp"
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-3 transition-colors hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/45"
              >
                <input
                  id="meet-auto-whatsapp"
                  type="checkbox"
                  checked={autoSendWhatsApp}
                  onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-emerald-950 dark:text-emerald-200">
                    {lang === 'bn'
                      ? `সাবমিট করলেই রিসিপ্ট সরাসরি আমাদের WhatsApp (${data.contact.whatsappPrimary})-এ পাঠান`
                      : `Send client receipt directly to our WhatsApp (${data.contact.whatsappPrimary}) on submit`}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-emerald-800/85 dark:text-emerald-300/80">
                    {lang === 'bn'
                      ? 'অফিশিয়াল মেমো রিসিপ্টটি সরাসরি মোঃ ইব্রাহিমের হোয়াটসঅ্যাপে চলে যাবে এবং আপনার জন্য PDF কপি সেভ হবে।'
                      : 'Automatically launches our WhatsApp with your verified receipt pre-filled and downloads your PDF copy.'}
                  </span>
                </span>
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#1E232E] bg-[#0B0D12] px-5 py-3 text-sm font-semibold text-[#E5C158] shadow-[0_14px_30px_-12px_rgba(11,13,18,0.45)] transition-colors duration-150 hover:border-[#B8862D] hover:bg-[#161B26] dark:border-[#D4AF37]/60 dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D] dark:hover:from-[#E5C158] dark:hover:to-[#C9A24D]"
              >
                {autoSendWhatsApp ? (
                  <Send className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                )}
                {autoSendWhatsApp
                  ? lang === 'bn'
                    ? 'রিসিপ্ট সরাসরি WhatsApp-এ পাঠান ও মেমো PDF নিন'
                    : 'Send Receipt to WhatsApp & Download Memo PDF'
                  : lang === 'bn'
                    ? 'সিডিউল রিকুয়েস্ট পাঠান ও মেমো রিসিপ্ট PDF নিন'
                    : 'Send Schedule Request & Download Memo PDF'}
              </button>
            </form>

            {/* Automatic Branded Memo-Style Receipt & Direct WhatsApp / Email / SMS Dispatch */}
            <AnimatePresence>
              {confirmedReceipt && (
                <motion.div
                  ref={receiptCardRef}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  data-testid="meeting-confirmation"
                  className="mt-6 scroll-mt-24 space-y-4"
                >
                  {/* Direct-to-Owner WhatsApp Receipt Delivery Banner */}
                  <div
                    data-testid="whatsapp-receipt-dispatch-banner"
                    className="rounded-xl border-2 border-emerald-500/70 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/70 p-4 shadow-xs dark:border-emerald-600/60 dark:from-emerald-950/50 dark:via-zinc-900 dark:to-emerald-950/35"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="min-w-0">
                        <p className="flex items-start gap-2 text-xs font-bold leading-snug text-emerald-900 sm:text-sm dark:text-emerald-200">
                          <MessageSquare
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                          <span>
                            {whatsappDispatchedOnServer
                              ? lang === 'bn'
                                ? `রিসিপ্টটি সরাসরি আমাদের WhatsApp (${data.contact.whatsappPrimary})-এ অটোমেটিক পাঠানো হয়েছে!`
                                : `Receipt automatically delivered to our WhatsApp (${data.contact.whatsappPrimary})!`
                              : whatsappHandoffTriggered
                                ? lang === 'bn'
                                  ? `ক্লায়েন্ট রিসিপ্ট সরাসরি আমাদের WhatsApp (${data.contact.whatsappPrimary})-এ পাঠানোর জন্য খোলা হয়েছে!`
                                  : `Client receipt opened for direct delivery to our WhatsApp (${data.contact.whatsappPrimary})!`
                                : lang === 'bn'
                                  ? `এক ক্লিকেই রিসিপ্টটি সরাসরি আমাদের WhatsApp (${data.contact.whatsappPrimary})-এ পাঠান`
                                  : `Send this receipt directly to our WhatsApp (${data.contact.whatsappPrimary}) in 1 tap`}
                          </span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-800/85 dark:text-emerald-300/80">
                          {lang === 'bn'
                            ? `রিসিপ্ট আইডি ${confirmedReceipt.receiptId} সহ সম্পূর্ণ বিবরণ আমাদের WhatsApp-এ প্রস্তুত রয়েছে। স্বয়ংক্রিয়ভাবে না খুললে নিচের বাটনে ট্যাপ করুন।`
                            : `Full receipt details (${confirmedReceipt.receiptId}) are ready for our WhatsApp desk. Tap below if WhatsApp did not open automatically.`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={whatsappDispatchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="direct-whatsapp-receipt-link"
                          className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'bn'
                            ? 'সরাসরি WhatsApp-এ রিসিপ্ট পাঠান'
                            : 'Send Receipt to WhatsApp'}
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleSharePdfToWhatsApp()}
                          disabled={pdfGenerating}
                          className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-60 dark:border-emerald-700 dark:bg-zinc-900 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'bn'
                            ? 'PDF রিসিপ্ট শেয়ার'
                            : 'Share PDF Receipt'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Auto-Generated Memo PDF Ready Notice Bar */}
                  <div
                    data-testid="memo-pdf-status"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>
                        {pdfGenerating
                          ? lang === 'bn'
                            ? 'অফিশিয়াল মেমো রিসিপ্ট PDF তৈরি হচ্ছে...'
                            : 'Generating Official Memo Receipt PDF...'
                          : pdfDownloaded
                            ? lang === 'bn'
                              ? 'অটোমেটিক মেমো রিসিপ্ট PDF তৈরি ও ডাউনলোড হয়েছে!'
                              : 'Official Memo Receipt PDF generated & downloaded automatically!'
                            : lang === 'bn'
                              ? 'আপনার ব্র্যান্ডেড মেমো রিসিপ্ট PDF প্রস্তুত!'
                              : 'Your branded Memo Receipt PDF is ready!'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {pdfAssets?.pdfUrl ? (
                        <a
                          href={pdfAssets.pdfUrl}
                          download={pdfAssets.filename}
                          onClick={() => setPdfDownloaded(true)}
                          data-testid="download-memo-pdf-btn"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'bn' ? 'রিসিপ্ট PDF ডাউনলোড' : 'Download Memo PDF'}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleDownloadMemoPdf()}
                          disabled={pdfGenerating}
                          data-testid="download-memo-pdf-btn"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'bn' ? 'রিসিপ্ট PDF ডাউনলোড' : 'Download Memo PDF'}
                        </button>
                      )}
                      {pdfAssets?.previewDataUrl && (
                        <button
                          type="button"
                          onClick={() => setMemoModalOpen(true)}
                          data-testid="preview-memo-pdf-btn"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-300"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'bn' ? 'মেমো PDF প্রিভিউ' : 'Preview Memo PDF'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Official Ibrahim ProfileHub + RNI Graphics Memo / Voucher Receipt Slip */}
                  <div
                    data-testid="meeting-receipt"
                    className="overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-sm dark:border-[#242A36] dark:bg-[#090B10]"
                  >
                    {/* Memo Masthead */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-[#D4AF37] bg-[#0B0D12] px-4 py-4 text-white sm:px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png')}
                          alt="Ibrahim ProfileHub Emblem"
                          className="h-10 w-10 shrink-0 rounded-lg border border-[#D4AF37]/40 bg-[#121620] object-cover"
                        />
                        <div>
                          <p className="font-editorial text-sm font-bold tracking-tight text-white sm:text-base">
                            {confirmedReceipt.brandTitle}
                          </p>
                          <p className="text-[11px] font-medium text-[#E5C158]">
                            {confirmedReceipt.subBrand}
                          </p>
                        </div>
                      </div>
                      <div className="text-left text-[11px] text-[#C5C0B5] sm:text-right">
                        <p className="font-mono-tabular font-semibold text-white">
                          {confirmedReceipt.hostPhone}
                        </p>
                        <p className="text-[#E5C158]">{confirmedReceipt.hostEmail}</p>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5">
                      {/* Centered Memo Title Banner */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DFD8CA] bg-[#FAF4E8] px-3.5 py-2 dark:border-[#D4AF37]/30 dark:bg-[#1B170D]">
                        <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-[#0B0D12] dark:text-[#F6F3EC]">
                          <Receipt className="h-4 w-4 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'অফিশিয়াল মিটিং বুকিং মেমো / রিসিপ্ট'
                              : 'OFFICIAL MEETING SCHEDULE MEMO / RECEIPT'}
                          </span>
                        </div>
                        <span className="font-mono-tabular rounded bg-white px-2.5 py-0.5 text-xs font-bold text-[#0B0D12] shadow-xs ring-1 ring-[#DFD8CA] dark:bg-[#0E1117] dark:text-[#E5C158] dark:ring-[#242A36]">
                          {confirmedReceipt.receiptId}
                        </span>
                      </div>

                      {/* Memo Meta Strip (Client + Contact + Issued Time) */}
                      <div className="mt-3.5 grid grid-cols-1 gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-3 text-xs sm:grid-cols-2 dark:border-[#1E232E] dark:bg-[#0E1117]">
                        <div>
                          <span className="text-[11px] text-[#6B6E78] dark:text-[#989389]">
                            {lang === 'bn' ? 'গ্রাহকের নাম:' : 'Client / Guest:'}
                          </span>{' '}
                          <span className="font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                            {confirmedReceipt.customerName}
                            {confirmedReceipt.customerOrganization
                              ? ` (${confirmedReceipt.customerOrganization})`
                              : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#6B6E78] dark:text-[#989389]">
                            {lang === 'bn' ? 'যোগাযোগ:' : 'Contact:'}
                          </span>{' '}
                          <span className="font-mono-tabular font-semibold text-[#0B0D12] dark:text-[#F6F3EC]">
                            {confirmedReceipt.customerContact}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#6B6E78] dark:text-[#989389]">
                            {lang === 'bn' ? 'ইস্যু সময়:' : 'Issued At:'}
                          </span>{' '}
                          <span className="font-medium text-[#3B3F4A] dark:text-[#C5C0B5]">
                            {confirmedReceipt.issuedAtLabel}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#6B6E78] dark:text-[#989389]">
                            {lang === 'bn' ? 'স্ট্যাটাস:' : 'Status:'}
                          </span>{' '}
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            {lang === 'bn' ? '✓ কনফার্মড রিসিপ্ট' : '✓ Confirmed Receipt'}
                          </span>
                        </div>
                      </div>

                      {/* Classic Bordered Memo Particulars Table */}
                      <div className="mt-3.5 overflow-x-auto rounded-xl border border-[#E5DFD3] dark:border-[#1E232E]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="bg-[#0B0D12] text-[11px] font-semibold uppercase tracking-wider text-[#E5C158] dark:bg-[#141822]">
                              <th className="w-10 px-2.5 py-2">
                                {lang === 'bn' ? 'নং' : 'SL'}
                              </th>
                              <th className="w-32 px-2.5 py-2 sm:w-40">
                                {lang === 'bn' ? 'বিবরণ' : 'Particulars'}
                              </th>
                              <th className="px-2.5 py-2">
                                {lang === 'bn' ? 'নির্ধারিত তথ্য' : 'Schedule Details'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFECE4] dark:divide-[#1E232E]">
                            <tr className="bg-white dark:bg-[#090B10]">
                              <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">01</td>
                              <td className="px-2.5 py-2 font-medium text-[#525660] dark:text-[#A39F96]">
                                {lang === 'bn' ? 'মিটিং মাধ্যম' : 'Meeting Format'}
                              </td>
                              <td className="px-2.5 py-2 font-bold text-[#9E7322] dark:text-[#E5C158]">
                                {confirmedReceipt.meetingModeLabel}
                              </td>
                            </tr>
                            <tr className="bg-[#FAF8F3] dark:bg-[#0E1117]">
                              <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">02</td>
                              <td className="px-2.5 py-2 font-medium text-[#525660] dark:text-[#A39F96]">
                                {confirmedReceipt.meetingMode === 'zoom'
                                  ? lang === 'bn'
                                    ? 'Zoom লিংক'
                                    : 'Zoom Link'
                                  : lang === 'bn'
                                    ? 'সাক্ষাতের স্থান'
                                    : 'Venue'}
                              </td>
                              <td className="px-2.5 py-2 font-medium text-[#0B0D12] dark:text-[#F6F3EC]">
                                {confirmedReceipt.locationOrLinkLabel}
                              </td>
                            </tr>
                            <tr className="bg-white dark:bg-[#090B10]">
                              <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">03</td>
                              <td className="px-2.5 py-2 font-medium text-[#525660] dark:text-[#A39F96]">
                                {lang === 'bn' ? 'বিষয়' : 'Topic'}
                              </td>
                              <td className="px-2.5 py-2 font-medium text-[#0B0D12] dark:text-[#F6F3EC]">
                                {confirmedReceipt.topic}
                              </td>
                            </tr>
                            <tr className="bg-[#FAF8F3] dark:bg-[#0E1117]">
                              <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">04</td>
                              <td className="px-2.5 py-2 font-medium text-[#525660] dark:text-[#A39F96]">
                                {lang === 'bn' ? 'তারিখ ও সময়' : 'Date & Time'}
                              </td>
                              <td className="font-mono-tabular px-2.5 py-2 font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                                {confirmedReceipt.date} · {confirmedReceipt.timeSlot}
                              </td>
                            </tr>
                            {confirmedReceipt.notes && (
                              <tr className="bg-white dark:bg-[#090B10]">
                                <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">05</td>
                                <td className="px-2.5 py-2 font-medium text-[#525660] dark:text-[#A39F96]">
                                  {lang === 'bn' ? 'নোট' : 'Notes'}
                                </td>
                                <td className="px-2.5 py-2 text-[#3B3F4A] dark:text-[#C5C0B5]">
                                  {confirmedReceipt.notes}
                                </td>
                              </tr>
                            )}
                            <tr className="bg-[#FAF4E8] dark:bg-[#1B170D]/60">
                              <td className="font-mono-tabular px-2.5 py-2 font-semibold text-[#6B6E78]">
                                {confirmedReceipt.notes ? '06' : '05'}
                              </td>
                              <td className="px-2.5 py-2 font-semibold text-[#3B3F4A] dark:text-[#DFD8CA]">
                                {lang === 'bn' ? 'পরামর্শ ফি' : 'Booking Fee'}
                              </td>
                              <td className="px-2.5 py-2 font-bold text-emerald-700 dark:text-emerald-400">
                                {lang === 'bn'
                                  ? 'BDT 0.00 (ফ্রি প্রাথমিক কনসালটেশন)'
                                  : 'BDT 0.00 (Complimentary Consultation)'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Memo Stamp & Authorized Signature Row */}
                      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-[#DFD8CA] pt-4 dark:border-[#242A36]">
                        <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-600/60 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>VERIFIED · PROFILEHUB · RNI</span>
                        </div>
                        <div className="text-right text-[11px]">
                          <p className="font-editorial text-sm font-bold italic text-[#9E7322] dark:text-[#E5C158]">
                            {confirmedReceipt.hostName}
                          </p>
                          <div className="mt-0.5 border-t border-[#DFD8CA] pt-1 text-[10px] font-medium text-[#525660] dark:border-[#242A36] dark:text-[#A39F96]">
                            {lang === 'bn'
                              ? 'অনুমোদিত স্বাক্ষর · প্রতিষ্ঠাতা, RNI Graphics'
                              : 'Authorized Signature · Founder, RNI Graphics'}
                          </div>
                        </div>
                      </div>

                      {smsDispatchedOnServer && (
                        <p className="mt-3 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {lang === 'bn'
                            ? 'সার্ভার থেকেও সরাসরি নম্বরে এসএমএস অ্যালার্ট পাঠানো হয়েছে।'
                            : 'Instant SMS alert has also been dispatched to the host mobile number.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Direct Message Dispatch Channels (WhatsApp, Email, Direct Number SMS) + Memo PDF/PNG/ICS */}
                  <div className="rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] p-4 dark:border-[#242A36] dark:bg-[#0E1117]">
                    <p className="text-xs font-semibold text-[#0B0D12] dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'সরাসরি মেসেজ পাঠান (WhatsApp / Email / Direct Number SMS) বা মেমো PDF সংরক্ষণ করুন:'
                        : 'Dispatch Directly via WhatsApp / Email / Direct SMS or Save Memo PDF:'}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                      <a
                        href={whatsappDispatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:min-h-[40px] sm:px-3.5"
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{lang === 'bn' ? 'WhatsApp' : 'Send WhatsApp'}</span>
                      </a>
                      <a
                        href={emailDispatchUrl}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0B0D12] px-3 py-2 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#161B26] sm:min-h-[40px] sm:px-3.5 dark:bg-[#E5C158] dark:text-[#07090D]"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{lang === 'bn' ? 'ইমেইলে পাঠান' : 'Send Email'}</span>
                      </a>
                      <a
                        href={smsDispatchUrl}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#14284B] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D3B6E] sm:min-h-[40px] sm:px-3.5"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {lang === 'bn'
                            ? 'সরাসরি SMS'
                            : 'Direct SMS'}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => void downloadMeetingReceiptPng(confirmedReceipt, lang)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DFD8CA] bg-white px-3 py-2 text-xs font-medium text-[#3B3F4A] transition-colors hover:border-[#9E7322] sm:min-h-[40px] dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#DFD8CA]"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        <span className="truncate">{lang === 'bn' ? 'মেমো PNG' : 'Memo PNG'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadIcs}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DFD8CA] bg-white px-3 py-2 text-xs font-medium text-[#3B3F4A] transition-colors hover:border-[#9E7322] sm:min-h-[40px] dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#DFD8CA]"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        <span className="truncate">{lang === 'bn' ? 'ক্যালেন্ডার .ics' : 'Calendar .ics'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('summary', confirmedReceipt.whatsappReceiptText)
                        }
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DFD8CA] bg-white px-3 py-2 text-xs font-medium text-[#3B3F4A] hover:border-[#9E7322] sm:min-h-[40px] dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#DFD8CA]"
                      >
                        {copiedKey === 'summary' ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                            <span className="truncate">{lang === 'bn' ? 'রিসিপ্ট কপি' : 'Copy Details'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right 5 Columns: Sovereign Obsidian 24/7 Hotlines & Direct Contact */}
          <motion.div
            initial={{ opacity: 0.94, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 lg:col-span-5"
          >
            {/* Sovereign Obsidian 24/7 Service Hotlines Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#0B0D12] p-5 text-[#F6F3EC] shadow-[0_24px_54px_-24px_rgba(11,13,18,0.62)] sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent"
              />
              <h3 className="font-editorial text-lg font-bold text-white">
                {lang === 'bn'
                  ? '২৪/৭ সার্ভিস হটলাইন'
                  : '24/7 Service Hotlines'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#A39F96]">
                {lang === 'bn'
                  ? 'জরুরি প্রয়োজনে দিন-রাত যেকোনো সময় কল করতে পারেন।'
                  : 'Round-the-clock support lines for business inquiries and urgent assistance.'}
              </p>
              <div className="mt-4 space-y-2.5">
                {data.contact.serviceHotlines24x7.map((num) => (
                  <div
                    key={num}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 sm:py-2.5"
                  >
                    <a
                      href={`tel:${num}`}
                      className="font-mono-tabular flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#F6F3EC] hover:text-[#E5C158] sm:min-h-0"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#E5C158]" aria-hidden="true" />
                      {num}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(num, num)}
                      aria-label={`Copy ${num}`}
                      className="inline-flex min-h-[40px] items-center rounded-md px-2.5 text-xs font-medium text-[#BEB9AE] hover:bg-white/10 hover:text-white sm:min-h-0 sm:px-2"
                    >
                      {copiedKey === num
                        ? lang === 'bn'
                          ? 'কপি হয়েছে'
                          : 'Copied'
                        : lang === 'bn'
                          ? 'কপি'
                          : 'Copy'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_18px_40px_-24px_rgba(11,13,18,0.14)] sm:p-6 dark:border-[#242A36] dark:bg-[#0E1117]">
              <h3 className="font-editorial text-lg font-bold text-[#0B0D12] dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'ব্যক্তিগত ফোন, হোয়াটসঅ্যাপ ও ইমেইল'
                  : 'Direct Phone, WhatsApp & Email'}
              </h3>

              <div className="mt-4 space-y-2.5">
                {data.contact.personalNumbers.map((num) => (
                  <div
                    key={num}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 sm:py-2.5 dark:border-[#1E232E] dark:bg-[#090B10]"
                  >
                    <a
                      href={`tel:${num}`}
                      className="font-mono-tabular flex min-h-[40px] min-w-0 items-center gap-2 text-sm font-semibold text-[#0B0D12] hover:text-[#9E7322] sm:min-h-0 dark:text-[#F6F3EC] dark:hover:text-[#E5C158]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                      {num}
                    </a>
                    <div className="flex items-center gap-2">
                      <a
                        href={buildSmsUrl(
                          num,
                          confirmedReceipt
                            ? confirmedReceipt.smsText
                            : lang === 'bn'
                              ? 'আসসালামু আলাইকুম ইব্রাহিম, আপনার পোর্টফোলিও থেকে মেসেজ করছি।'
                              : 'Hello Md. Ibrahim, reaching out from your portfolio.'
                        )}
                        className="inline-flex min-h-[40px] items-center rounded-md px-2.5 text-xs font-semibold text-[#14284B] hover:bg-[#EFE9DC] sm:min-h-0 sm:px-2 dark:text-[#9CB7E8] dark:hover:bg-[#1A2233]"
                      >
                        SMS
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          num,
                          confirmedSummary
                            ? confirmedSummary
                            : lang === 'bn'
                              ? 'আসসালামু আলাইকুম ইব্রাহিম, আপনার পোর্টফোলিও থেকে মেসেজ করছি।'
                              : 'Hello Md. Ibrahim, reaching out from your portfolio.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center rounded-md px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 sm:min-h-0 sm:px-2 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ))}

                {getContactEmails(data.contact).map((addr) => {
                  const addrDispatchUrl = confirmedSummary
                    ? buildEmailMailtoUrl(
                        addr,
                        lang === 'bn'
                          ? `মিটিং অনুরোধ: ${form.topic} — ${form.name}`
                          : `Meeting Request: ${form.topic} — ${form.name}`,
                        confirmedSummary
                      )
                    : buildEmailMailtoUrl(addr, 'Portfolio Inquiry — Md. Ibrahim', '');

                  return (
                    <div
                      key={addr}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 sm:py-2.5 dark:border-[#1E232E] dark:bg-[#090B10]"
                    >
                      <a
                        href={addrDispatchUrl}
                        className="flex min-h-[40px] min-w-0 items-center gap-2 truncate text-sm font-medium text-[#0B0D12] hover:text-[#9E7322] sm:min-h-0 dark:text-[#F6F3EC] dark:hover:text-[#E5C158]"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        <span className="truncate">{addr}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(`email:${addr}`, addr)}
                        aria-label={`Copy ${addr}`}
                        className="inline-flex min-h-[40px] shrink-0 items-center rounded-md px-2.5 text-xs font-medium text-[#525660] hover:bg-[#EFE9DC] hover:text-[#0B0D12] sm:min-h-0 sm:px-2 dark:text-[#A39F96] dark:hover:bg-[#1A202E] dark:hover:text-white"
                      >
                        {copiedKey === `email:${addr}`
                          ? lang === 'bn'
                            ? 'কপি হয়েছে'
                            : 'Copied'
                          : lang === 'bn'
                            ? 'কপি'
                            : 'Copy'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Luxury Social Icon Bar */}
              <div className="mt-5 flex items-center gap-2.5 border-t border-[#E5DFD3] pt-4 dark:border-[#1E232E]">
                {[
                  {
                    id: 'linkedin',
                    label: 'LinkedIn',
                    url: normalizeExternalUrl(data.contact.linkedin),
                    Icon: LinkedInIcon,
                    hoverClass:
                      'hover:border-[#9E7322] hover:bg-[#FAF4E8] hover:text-[#9E7322] dark:hover:border-[#D4AF37] dark:hover:bg-[#1B170D] dark:hover:text-[#E5C158]',
                  },
                  {
                    id: 'facebook',
                    label: 'Facebook',
                    url: normalizeExternalUrl(data.contact.facebook),
                    Icon: FacebookIcon,
                    hoverClass:
                      'hover:border-[#9E7322] hover:bg-[#FAF4E8] hover:text-[#9E7322] dark:hover:border-[#D4AF37] dark:hover:bg-[#1B170D] dark:hover:text-[#E5C158]',
                  },
                  {
                    id: 'instagram',
                    label: 'Instagram',
                    url: normalizeExternalUrl(data.contact.instagram),
                    Icon: InstagramIcon,
                    hoverClass:
                      'hover:border-pink-400 hover:bg-pink-50 hover:text-pink-600 dark:hover:border-pink-800 dark:hover:bg-pink-950/60 dark:hover:text-pink-400',
                  },
                  {
                    id: 'behance',
                    label: 'Behance',
                    url: normalizeExternalUrl(data.contact.behance),
                    Icon: BehanceIcon,
                    hoverClass:
                      'hover:border-[#9E7322] hover:bg-[#FAF4E8] hover:text-[#9E7322] dark:hover:border-[#D4AF37] dark:hover:bg-[#1B170D] dark:hover:text-[#E5C158]',
                  },
                  ...(data.contact.youtubeChannel
                    ? [
                        {
                          id: 'youtube',
                          label: 'YouTube',
                          url: normalizeExternalUrl(data.contact.youtubeChannel),
                          Icon: YouTubeIcon,
                          hoverClass:
                            'hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-400',
                        },
                      ]
                    : []),
                ].map(({ id, label, url, Icon, hoverClass }) => (
                  <motion.a
                    key={id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    whileHover={{ y: -2, scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#3B3F4A] transition-colors dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#C5C0B5] ${hoverClass}`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </motion.a>
                ))}
              </div>

              {(data.contact.facebookPersonalPage ||
                data.contact.facebookRniGraphicsPage ||
                data.contact.youtubeChannel) && (
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {data.contact.facebookPersonalPage && (
                    <a
                      href={normalizeExternalUrl(data.contact.facebookPersonalPage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#14284B] transition-colors hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#090B10] dark:text-[#9CB7E8] dark:hover:border-[#D4AF37]"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <FacebookIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {lang === 'bn'
                            ? 'পার্সোনাল অফিশিয়াল ফেসবুক পেজ'
                            : 'Personal Official Facebook Page'}
                        </span>
                      </span>
                      <span className="font-mono-tabular shrink-0 truncate text-[10px] font-medium opacity-75 sm:text-[11px]">
                        fb.com/mohammadibrahimeditz
                      </span>
                    </a>
                  )}
                  {data.contact.facebookRniGraphicsPage && (
                    <a
                      href={normalizeExternalUrl(data.contact.facebookRniGraphicsPage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#FAF4E8] px-3 py-1.5 text-xs font-semibold text-[#9E7322] transition-colors hover:bg-[#F3EAD3] dark:border-[#D4AF37]/30 dark:bg-[#1B170D] dark:text-[#E5C158] dark:hover:bg-[#241E11]"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <FacebookIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {lang === 'bn'
                            ? 'RNI Graphics অফিশিয়াল ফেসবুক পেজ'
                            : 'RNI Graphics Official Facebook Page'}
                        </span>
                      </span>
                      <span className="font-mono-tabular shrink-0 truncate text-[10px] font-medium opacity-75 sm:text-[11px]">
                        fb.com/rnigraphics
                      </span>
                    </a>
                  )}
                  {data.contact.youtubeChannel && (
                    <a
                      href={normalizeExternalUrl(data.contact.youtubeChannel)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/60"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <YouTubeIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {lang === 'bn'
                            ? 'অফিশিয়াল YouTube চ্যানেল'
                            : 'Official YouTube Channel'}
                        </span>
                      </span>
                      <span className="font-mono-tabular shrink-0 truncate text-[10px] font-medium opacity-75 sm:text-[11px]">
                        @mohammadibrahimeditz225
                      </span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Full-Screen A4 Memo Receipt PDF Preview Modal */}
      <AnimatePresence>
        {memoModalOpen && confirmedReceipt && pdfAssets?.previewDataUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={
              lang === 'bn'
                ? 'অফিশিয়াল মেমো রিসিপ্ট PDF প্রিভিউ'
                : 'Official Memo Receipt PDF Preview'
            }
            data-testid="memo-pdf-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs sm:p-6"
            onClick={() => setMemoModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#090B10] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-[2px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E232E] px-4 py-3 text-white">
                <div className="min-w-0">
                  <p className="font-editorial truncate text-sm font-bold">
                    {pdfAssets.filename}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#E5C158]">
                    {lang === 'bn'
                      ? 'A4 অফিশিয়াল ব্র্যান্ডেড মেমো রিসিপ্ট (PDF)'
                      : 'A4 Official Branded Memo Receipt (PDF)'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadMemoPdf()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-3 py-1.5 text-xs font-bold text-[#07090D] hover:from-[#E5C158] hover:to-[#C9A24D]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {lang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemoModalOpen(false)}
                    aria-label={lang === 'bn' ? 'প্রিভিউ বন্ধ করুন' : 'Close preview'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#242A36] text-[#DFD8CA] hover:bg-[#141822] hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto bg-[#0D1017] p-3 sm:p-5">
                <img
                  src={pdfAssets.previewDataUrl}
                  alt={`${confirmedReceipt.brandTitle} Memo Receipt ${confirmedReceipt.receiptId}`}
                  className="mx-auto w-full max-w-[660px] rounded-lg border border-[#242A36] bg-white shadow-lg"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
