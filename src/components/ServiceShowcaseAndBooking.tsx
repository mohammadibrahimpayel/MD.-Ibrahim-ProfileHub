import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Clapperboard,
  Clock,
  Code2,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  Minus,
  Palette,
  PhoneCall,
  Play,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import {
  copyTextToClipboard,
  resolvePublicAssetUrl,
  triggerBlobUrlDownload,
} from '../utils/portfolioLogic';
import {
  buildServiceOrderReceipt,
  buildServiceOrderReceiptAssets,
  buildServiceOrderWhatsAppUrl,
  calculateCustomPackageQuote,
  CUSTOM_WEB_TIERS,
  downloadServiceOrderHtmlFallback,
  downloadServiceOrderPdf,
  filterWorkReferences,
  formatBdt,
  getPaymentChannelById,
  getServicePackageById,
  PARTNER_COLLABORATIONS,
  PAYMENT_CHANNELS,
  SERVICE_PACKAGES,
  validateServiceOrderForm,
  type CustomPackageConfig,
  type CustomWebTierId,
  type PaymentMethodId,
  type ServiceOrderReceipt,
  type ServiceOrderReceiptAssets,
  type ServiceWorkCategory,
  type WorkReferenceExample,
} from '../utils/serviceBookingLogic';

const STORAGE_ORDERS_KEY = 'ibrahim_service_orders_v1';

interface ServiceShowcaseAndBookingProps {
  lang: Language;
  data: PortfolioData;
  externalCategoryFilter?: ServiceWorkCategory;
  externalPricingModeSignal?: { mode: 'packages' | 'custom'; seq: number };
}

const CATEGORY_TABS: Array<{
  id: ServiceWorkCategory;
  label: { en: string; bn: string };
}> = [
  { id: 'all', label: { en: 'All Work Proof', bn: 'সব কাজের প্রমাণ' } },
  { id: 'graphic', label: { en: 'Graphic Design', bn: 'গ্রাফিক ডিজাইন' } },
  { id: 'video', label: { en: 'Video Editing', bn: 'ভিডিও এডিটিং' } },
  { id: 'web', label: { en: 'Website & Dev', bn: 'ওয়েবসাইট ডিজাইন' } },
  { id: 'ecommerce', label: { en: 'E-Commerce Ops', bn: 'ই-কমার্স ও পেজ' } },
];

export function ServiceShowcaseAndBooking({
  lang,
  data,
  externalCategoryFilter,
  externalPricingModeSignal,
}: ServiceShowcaseAndBookingProps) {
  const [workCategory, setWorkCategory] = useState<ServiceWorkCategory>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [inspectedRef, setInspectedRef] = useState<WorkReferenceExample | null>(null);
  const [playingPartnerVideoId, setPlayingPartnerVideoId] = useState<string | null>(null);

  useEffect(() => {
    if (!inspectedRef) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedRef(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedRef]);

  // Ready Packages vs Custom Builder (no preselected service until user chooses one)
  const [pricingMode, setPricingMode] = useState<'packages' | 'custom'>('packages');
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [isCustomApplied, setIsCustomApplied] = useState(false);

  // Custom Service Builder state — starts clean at zero so users pick only what they want
  const [customConfig, setCustomConfig] = useState<CustomPackageConfig>({
    graphicCount: 0,
    thumbnailCount: 0,
    videoCount: 0,
    logoDesign: false,
    bannerCoverDesign: false,
    cardDesignSuite: false,
    webTier: 'none',
    fbPageSetup: false,
    ecommerceOps: false,
    expressDelivery: false,
    customNote: '',
  });

  // Checkout / Booking form state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('bkash');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [advanceBdt, setAdvanceBdt] = useState<number>(0);
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [deadlineNote, setDeadlineNote] = useState('');
  const [projectBrief, setProjectBrief] = useState('');
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(false);
  const [copiedReceiptText, setCopiedReceiptText] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const [errors, setErrors] = useState<
    Partial<
      Record<
        | 'clientName'
        | 'clientPhone'
        | 'advanceBdt'
        | 'packageTitle'
        | 'senderNumber'
        | 'transactionId',
        string
      >
    >
  >({});

  // Saved orders history from localStorage (never opens payment desk automatically on initial load)
  const [savedOrders, setSavedOrders] = useState<ServiceOrderReceipt[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ServiceOrderReceipt[];
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  // Latest issued receipt (starts clean until user places an order or opens a saved receipt)
  const [receipt, setReceipt] = useState<ServiceOrderReceipt | null>(null);
  const [receiptAssets, setReceiptAssets] = useState<ServiceOrderReceiptAssets | null>(null);
  const [preparingAssets, setPreparingAssets] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const packagesBuilderRef = useRef<HTMLDivElement | null>(null);
  const bookingDeskRef = useRef<HTMLDivElement | null>(null);
  const activeBlobUrlsRef = useRef<string[]>([]);

  const revokeTrackedUrls = (urls: string[]) => {
    if (urls.length === 0) return;
    window.setTimeout(() => {
      for (const u of urls) {
        try {
          if (u.startsWith('blob:')) URL.revokeObjectURL(u);
        } catch {
          // Ignore revoke failures
        }
      }
    }, 1500);
  };

  useEffect(() => {
    const syncSavedOrders = () => {
      try {
        const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as ServiceOrderReceipt[];
        if (!Array.isArray(parsed)) return;
        setSavedOrders(parsed);
        setReceipt((current) => {
          if (!current) return current;
          const updated = parsed.find((o) => o.orderId === current.orderId);
          return updated ?? current;
        });
      } catch {
        // Ignore storage sync errors
      }
    };

    window.addEventListener('ibrahim-orders-updated', syncSavedOrders);
    window.addEventListener('storage', syncSavedOrders);
    return () => {
      window.removeEventListener('ibrahim-orders-updated', syncSavedOrders);
      window.removeEventListener('storage', syncSavedOrders);
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!receipt) {
      setReceiptAssets(null);
      setPreparingAssets(false);
      if (activeBlobUrlsRef.current.length > 0) {
        revokeTrackedUrls(activeBlobUrlsRef.current);
        activeBlobUrlsRef.current = [];
      }
      return;
    }

    setPreparingAssets(true);
    void buildServiceOrderReceiptAssets(receipt, lang, data).then((assets) => {
      if (!active) {
        if (assets?.pdfUrl) URL.revokeObjectURL(assets.pdfUrl);
        if (assets?.pngUrl?.startsWith('blob:')) URL.revokeObjectURL(assets.pngUrl);
        return;
      }
      setPreparingAssets(false);
      if (activeBlobUrlsRef.current.length > 0) {
        revokeTrackedUrls(activeBlobUrlsRef.current);
      }
      const nextTracked: string[] = [];
      if (assets?.pdfUrl) nextTracked.push(assets.pdfUrl);
      if (assets?.pngUrl?.startsWith('blob:')) nextTracked.push(assets.pngUrl);
      activeBlobUrlsRef.current = nextTracked;
      setReceiptAssets(assets);
    });

    return () => {
      active = false;
    };
  }, [receipt, lang, data]);

  useEffect(() => {
    return () => {
      for (const u of activeBlobUrlsRef.current) {
        try {
          if (u.startsWith('blob:')) URL.revokeObjectURL(u);
        } catch {
          // Ignore unmount revoke failures
        }
      }
    };
  }, []);

  useEffect(() => {
    if (externalCategoryFilter) {
      setWorkCategory(externalCategoryFilter);
    }
  }, [externalCategoryFilter]);

  useEffect(() => {
    if (!externalPricingModeSignal) return;
    setPricingMode(externalPricingModeSignal.mode);
    setTimeout(() => {
      packagesBuilderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, [externalPricingModeSignal]);

  const filteredReferences = useMemo(
    () => filterWorkReferences(workCategory),
    [workCategory]
  );

  const activePackage = useMemo(
    () => (selectedPackageId ? getServicePackageById(selectedPackageId) : null),
    [selectedPackageId]
  );

  const customQuote = useMemo(
    () => calculateCustomPackageQuote(customConfig),
    [customConfig]
  );

  const hasSelectedService = Boolean(
    activePackage || (isCustomApplied && customQuote.hasAnySelection)
  );

  const activeOrderSummary = useMemo(() => {
    if (isCustomApplied && customQuote.hasAnySelection) {
      const scopeParts = customQuote.items.map((item) => item.label[lang]);
      if (customConfig.expressDelivery) {
        scopeParts.push(lang === 'bn' ? 'এক্সপ্রেস ডেলিভারি' : 'Express Priority Delivery');
      }
      if (customConfig.customNote.trim()) {
        scopeParts.push(customConfig.customNote.trim());
      }
      return {
        title:
          lang === 'bn'
            ? `কাস্টম সার্ভিস প্যাকেজ (${customQuote.items.length}টি আইটেম)`
            : `Custom Service Bundle (${customQuote.items.length} items)`,
        summary: scopeParts.join(' · '),
        totalBdt: customQuote.totalBdt,
        suggestedAdvanceBdt: customQuote.suggestedAdvanceBdt,
      };
    }

    if (activePackage) {
      return {
        title: activePackage.title[lang],
        summary: `${activePackage.kindLabel[lang]} · ${activePackage.deliverables[lang].slice(0, 2).join(', ')}`,
        totalBdt: activePackage.priceBdt,
        suggestedAdvanceBdt: activePackage.advanceBdt,
      };
    }

    return {
      title: '',
      summary: '',
      totalBdt: 0,
      suggestedAdvanceBdt: 0,
    };
  }, [activePackage, customConfig.customNote, customConfig.expressDelivery, customQuote, isCustomApplied, lang]);

  const activeChannel = useMemo(
    () => getPaymentChannelById(paymentMethod),
    [paymentMethod]
  );

  const scrollToBookingDesk = () => {
    bookingDeskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenPricingModeFromHeader = (mode: 'packages' | 'custom') => {
    setPricingMode(mode);
    setTimeout(() => {
      packagesBuilderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const updateCustomConfig = (
    updater: (prev: CustomPackageConfig) => CustomPackageConfig
  ) => {
    setCustomConfig((prev) => {
      const next = updater(prev);
      const nextQuote = calculateCustomPackageQuote(next);
      if (nextQuote.hasAnySelection) {
        setSelectedPackageId(null);
        setIsCustomApplied(true);
        setAdvanceBdt(nextQuote.suggestedAdvanceBdt);
        setErrors((e) => ({ ...e, packageTitle: undefined, advanceBdt: undefined }));
      } else {
        setIsCustomApplied(false);
        setAdvanceBdt(activePackage ? activePackage.advanceBdt : 0);
      }
      setReceipt(null);
      return next;
    });
  };

  const applyCustomPreset = (preset: 'fb-starter' | 'creator-pack' | 'brand-kit') => {
    if (preset === 'fb-starter') {
      updateCustomConfig((prev) => ({
        ...prev,
        graphicCount: 2,
        thumbnailCount: 0,
        videoCount: 0,
        logoDesign: true,
        bannerCoverDesign: false,
        cardDesignSuite: false,
        webTier: 'none',
        fbPageSetup: true,
        ecommerceOps: false,
        expressDelivery: false,
      }));
    } else if (preset === 'creator-pack') {
      updateCustomConfig((prev) => ({
        ...prev,
        graphicCount: 0,
        thumbnailCount: 4,
        videoCount: 2,
        logoDesign: false,
        bannerCoverDesign: false,
        cardDesignSuite: false,
        webTier: 'none',
        fbPageSetup: false,
        ecommerceOps: false,
        expressDelivery: false,
      }));
    } else {
      updateCustomConfig((prev) => ({
        ...prev,
        graphicCount: 2,
        thumbnailCount: 0,
        videoCount: 0,
        logoDesign: true,
        bannerCoverDesign: true,
        cardDesignSuite: true,
        webTier: 'none',
        fbPageSetup: false,
        ecommerceOps: false,
        expressDelivery: false,
      }));
    }
  };

  const handleResetCustomBuilder = () => {
    const emptyConfig: CustomPackageConfig = {
      graphicCount: 0,
      thumbnailCount: 0,
      videoCount: 0,
      logoDesign: false,
      bannerCoverDesign: false,
      cardDesignSuite: false,
      webTier: 'none',
      fbPageSetup: false,
      ecommerceOps: false,
      expressDelivery: false,
      customNote: '',
    };
    setCustomConfig(emptyConfig);
    setIsCustomApplied(false);
    setAdvanceBdt(activePackage ? activePackage.advanceBdt : 0);
    setReceipt(null);
  };

  const handleClearBookingSelection = () => {
    setSelectedPackageId(null);
    setIsCustomApplied(false);
    setAdvanceBdt(0);
    setErrors({});
    setReceipt(null);
  };

  const handleSelectPackageForBooking = (pkgId: string) => {
    const pkg = getServicePackageById(pkgId);
    setSelectedPackageId(pkg.id);
    setIsCustomApplied(false);
    setAdvanceBdt(pkg.advanceBdt);
    setErrors((prev) => ({ ...prev, packageTitle: undefined, advanceBdt: undefined }));
    setInspectedRef(null);
    setReceipt(null);
    setTimeout(scrollToBookingDesk, 60);
  };

  const handleApplyCustomToBooking = () => {
    if (!customQuote.hasAnySelection) return;
    setSelectedPackageId(null);
    setIsCustomApplied(true);
    setAdvanceBdt(customQuote.suggestedAdvanceBdt);
    setErrors((prev) => ({ ...prev, packageTitle: undefined, advanceBdt: undefined }));
    setReceipt(null);
    setTimeout(scrollToBookingDesk, 60);
  };

  const handleCopyAccount = async () => {
    const ok = await copyTextToClipboard(activeChannel.copyValue);
    if (ok) {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    }
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const values = {
      clientName,
      clientPhone,
      organization,
      packageTitle: activeOrderSummary.title,
      packageSummary: activeOrderSummary.summary,
      totalBdt: activeOrderSummary.totalBdt,
      advanceBdt,
      paymentMethod,
      senderNumber,
      transactionId,
      deadlineNote,
      projectBrief,
    };

    const validation = validateServiceOrderForm(values, lang);
    if (!validation.valid) {
      setErrors(validation.errors);
      const fieldIdMap: Array<[keyof typeof validation.errors, string]> = [
        ['clientName', 'order-client-name'],
        ['clientPhone', 'order-client-phone'],
        ['advanceBdt', 'order-advance-bdt'],
        ['senderNumber', 'order-sender-number'],
        ['transactionId', 'order-trx-id'],
      ];
      const firstInvalid = fieldIdMap.find(([key]) => Boolean(validation.errors[key]));
      if (firstInvalid && typeof document !== 'undefined') {
        const el = document.getElementById(firstInvalid[1]);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof (el as HTMLInputElement).focus === 'function') {
            setTimeout(() => (el as HTMLInputElement).focus({ preventScroll: true }), 140);
          }
        }
      }
      return;
    }

    setErrors({});
    const nextReceipt = buildServiceOrderReceipt(values, lang, data);
    setDownloadFeedback(null);
    setCopiedReceiptText(false);
    setReceipt(nextReceipt);

    try {
      const existingRaw = localStorage.getItem(STORAGE_ORDERS_KEY);
      const existing = existingRaw ? (JSON.parse(existingRaw) as ServiceOrderReceipt[]) : [];
      const updated = [nextReceipt, ...(Array.isArray(existing) ? existing : [])].slice(0, 6);
      setSavedOrders(updated);
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('ibrahim-orders-updated'));
    } catch {
      // Ignore storage failures
    }

    setTimeout(() => {
      bookingDeskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    if (autoSendWhatsApp) {
      const waUrl = buildServiceOrderWhatsAppUrl(nextReceipt, data.contact.whatsappPrimary);
      const anchor = document.createElement('a');
      anchor.href = waUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }
  };

  const handleCopyReceiptText = async () => {
    if (!receipt) return;
    const ok = await copyTextToClipboard(receipt.whatsappText);
    if (ok) {
      setCopiedReceiptText(true);
      setDownloadFeedback(
        lang === 'bn'
          ? 'অফিশিয়াল রিসিপ্ট টেক্সট কপি হয়েছে।'
          : 'Official receipt details copied to clipboard.'
      );
      setTimeout(() => setCopiedReceiptText(false), 2000);
    } else {
      setDownloadFeedback(
        lang === 'bn'
          ? 'ক্লিপবোর্ড ব্লক করা আছে — প্রিভিউ ও প্রিন্ট ব্যবহার করুন।'
          : 'Clipboard blocked — use Preview & Print (A4).'
      );
    }
  };

  const handleOpenRecentReceipt = (order: ServiceOrderReceipt) => {
    setReceipt(order);
    setDownloadFeedback(null);
    setCopiedReceiptText(false);
    setTimeout(scrollToBookingDesk, 60);
  };

  const handleDownloadOrderPdfClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!receipt) {
      e.preventDefault();
      return;
    }

    if (receiptAssets?.pdfUrl) {
      // Native <a href="blob:..." download="..."> handles download in current user gesture cleanly
      setDownloadFeedback(
        lang === 'bn'
          ? `PDF ডাউনলোড শুরু হয়েছে (${receiptAssets.filename})`
          : `PDF download started (${receiptAssets.filename})`
      );
      return;
    }

    e.preventDefault();
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    const freshAssets = await buildServiceOrderReceiptAssets(receipt, lang, data);
    if (freshAssets) {
      if (activeBlobUrlsRef.current.length > 0) {
        revokeTrackedUrls(activeBlobUrlsRef.current);
      }
      const nextTracked: string[] = [];
      if (freshAssets.pdfUrl) nextTracked.push(freshAssets.pdfUrl);
      if (freshAssets.pngUrl.startsWith('blob:')) nextTracked.push(freshAssets.pngUrl);
      activeBlobUrlsRef.current = nextTracked;
      setReceiptAssets(freshAssets);
      await downloadServiceOrderPdf(receipt, lang, data, freshAssets);
      setDownloadFeedback(
        lang === 'bn'
          ? `PDF ডাউনলোড হয়েছে (${freshAssets.filename})`
          : `PDF downloaded (${freshAssets.filename})`
      );
    } else {
      const htmlSaved = downloadServiceOrderHtmlFallback(receipt, lang, data);
      setDownloadFeedback(
        htmlSaved
          ? lang === 'bn'
            ? 'অফিশিয়াল প্রিন্টেবল রিসিপ্ট HTML ডাউনলোড হয়েছে — প্রিন্ট/PDF হিসেবে সেভ করুন।'
            : 'Official printable receipt HTML saved — open to print or Save as PDF.'
          : lang === 'bn'
            ? 'ডাউনলোড ব্লক হলে "প্রিভিউ ও প্রিন্ট (A4)" বাটন থেকে Save as PDF করুন।'
            : 'If blocked by your browser, tap "Preview & Print (A4)" to save PDF.'
      );
    }
    setDownloadingPdf(false);
  };

  const handleDownloadOrderPngClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!receipt) {
      e.preventDefault();
      return;
    }

    if (receiptAssets?.pngUrl) {
      // Native <a href="blob:..." download="..."> handles download in current user gesture cleanly
      setDownloadFeedback(
        lang === 'bn'
          ? `ইমেজ রিসিপ্ট সেভ শুরু হয়েছে (${receiptAssets.pngFilename})`
          : `Receipt image download started (${receiptAssets.pngFilename})`
      );
      return;
    }

    e.preventDefault();
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    const freshAssets = await buildServiceOrderReceiptAssets(receipt, lang, data);
    if (freshAssets) {
      if (activeBlobUrlsRef.current.length > 0) {
        revokeTrackedUrls(activeBlobUrlsRef.current);
      }
      const nextTracked: string[] = [];
      if (freshAssets.pdfUrl) nextTracked.push(freshAssets.pdfUrl);
      if (freshAssets.pngUrl.startsWith('blob:')) nextTracked.push(freshAssets.pngUrl);
      activeBlobUrlsRef.current = nextTracked;
      setReceiptAssets(freshAssets);
      triggerBlobUrlDownload(freshAssets.pngUrl || freshAssets.pngDataUrl, freshAssets.pngFilename);
      setDownloadFeedback(
        lang === 'bn'
          ? `ইমেজ রিসিপ্ট সেভ হয়েছে (${freshAssets.pngFilename})`
          : `Receipt image saved (${freshAssets.pngFilename})`
      );
    } else {
      const htmlSaved = downloadServiceOrderHtmlFallback(receipt, lang, data);
      setDownloadFeedback(
        htmlSaved
          ? lang === 'bn'
            ? 'অফিশিয়াল প্রিন্টেবল রিসিপ্ট সেভ হয়েছে — "A4 প্রিভিউ ও প্রিন্ট" দিয়েও PDF করতে পারবেন।'
            : 'Printable receipt saved — you can also tap "Preview & Print A4".'
          : lang === 'bn'
            ? 'অনুগ্রহ করে "A4 প্রিভিউ ও প্রিন্ট" বাটন থেকে রিসিপ্ট সেভ করুন।'
            : 'Please tap "Preview & Print A4" to print or save receipt.'
      );
    }
    setDownloadingPdf(false);
  };

  const whatsAppReceiptHref = receipt
    ? buildServiceOrderWhatsAppUrl(receipt, data.contact.whatsappPrimary)
    : '#packages';

  const balanceDuePreview = Math.max(0, activeOrderSummary.totalBdt - (Number(advanceBdt) || 0));

  return (
    <section
      id="packages"
      data-testid="service-showcase-booking"
      className="scroll-mt-20 border-b border-[#E3DDD1] bg-[#FAF8F3]/75 py-12 sm:py-20 lg:py-24 dark:border-[#1E232E] dark:bg-[#090B10]"
    >
      <div className="studio-container">
        {/* Luxury Section Title & Quick Mode Bar */}
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between gap-4 border-b border-[#E3DDD1] pb-6 sm:pb-9 lg:flex-row lg:items-end dark:border-[#1E232E]"
        >
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'আমাদের করা কাজ, সার্ভিস প্যাকেজ ও সরাসরি বুকিং'
                : 'Delivered Client Work, Packages & Direct Booking'}
            </p>
            <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'আমাদের করা কাজ দেখুন এবং সরাসরি সার্ভিস বুক করুন'
                : 'Inspect Our Delivered Work & Book Direct Service'}
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-[#575A63] sm:text-sm dark:text-[#A4A8B4]">
              {lang === 'bn'
                ? 'গ্রাফিক ডিজাইন, ভিডিও এডিটিং, ফেসবুক পেইজ সেটআপ বা ওয়েবসাইট—সব কাজ সরাসরি সম্পন্ন করা হয়। নিচে আমাদের কাজের বাস্তব নমুনা ও সার্ভিস প্যাকেজ দেখুন; কেবল কোনো সার্ভিস অর্ডার বা কাস্টম বুকিং সিলেক্ট করলেই অগ্রিম বুকিং অপশন চালু হবে।'
                : 'Every graphic design, video edit, Facebook page setup & web build is handled directly with precision. Explore delivered work samples, ready packages or custom options below—advance booking opens only when you select a service.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenPricingModeFromHeader('packages')}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                pricingMode === 'packages'
                  ? 'border-[#0B0D12] bg-[#0B0D12] text-[#F6F3EC] dark:border-[#D4AF37] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]'
                  : 'border-[#DFD8CA] bg-white text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#E5E2DC]'
              }`}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রেডি প্যাকেজসমূহ' : 'Ready Packages'}</span>
            </button>

            <button
              type="button"
              data-testid="toggle-custom-builder-btn"
              onClick={() => handleOpenPricingModeFromHeader('custom')}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                pricingMode === 'custom'
                  ? 'border-[#0B0D12] bg-[#0B0D12] text-[#F6F3EC] dark:border-[#D4AF37] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]'
                  : 'border-[#DFD8CA] bg-white text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#E5E2DC]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'নিজের মতো সাজান' : 'Customize Service'}</span>
            </button>
          </div>
        </motion.div>

        {/* PART 1: AUTHENTIC WORK REFERENCE SHOWCASE */}
        <div className="mt-8 sm:mt-11">
          <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <h3 className="font-editorial text-lg font-bold text-[#111318] sm:text-2xl dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? '০১ · আমাদের করা কাজের বাস্তব নমুনা ও রেফারেন্স'
                  : '01 · Delivered Work & Client Samples'}
              </h3>
              <p className="mt-1 text-xs text-[#575A63] sm:text-[13px] dark:text-[#A4A8B4]">
                {lang === 'bn'
                  ? 'বুকিং ও অগ্রিম পেমেন্টের আগে প্রতিটি বিভাগে আমাদের নিজের করা কাজের নমুনা, মান ও ফলাফল দেখে নিন।'
                  : 'Inspect the exact branding, page setup, video thumbnail, and web samples we have delivered before placing your advance booking.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'কাজের ধরন ফিল্টার' : 'Work category filter'}
              className="flex flex-wrap gap-1.5 lg:shrink-0 lg:flex-nowrap"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = workCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`work-filter-${tab.id}`}
                    onClick={() => setWorkCategory(tab.id)}
                    className={`relative min-h-[38px] whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                      active
                        ? 'border-[#9E7322] text-[#E5C158] dark:border-[#D4AF37] dark:text-[#07090D]'
                        : 'border-[#DFD8CA] bg-white text-[#454954] hover:border-[#9E7322]/60 hover:text-[#111318] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#B5B9C4] dark:hover:text-[#F6F3EC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="work-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#0B0D12] dark:bg-[#D4AF37]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            {filteredReferences.map((item, idx) => {
              const hasFailed = Boolean(failedImages[item.id]);
              return (
                <motion.article
                  key={item.id}
                  data-testid={`work-ref-card-${item.id}`}
                  initial={{ opacity: 0.92, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.32, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-[0_16px_44px_-24px_rgba(11,13,18,0.16)] transition-colors duration-200 hover:border-[#9E7322]/65 dark:border-[#242A36] dark:bg-[#0E1117] dark:hover:border-[#D4AF37]/60"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0D12]">
                    {item.videoUrl ? (
                      <video
                        data-testid={`work-ref-video-${item.id}`}
                        controls
                        playsInline
                        preload="metadata"
                        poster={resolvePublicAssetUrl(item.imageUrl)}
                        src={resolvePublicAssetUrl(item.videoUrl)}
                        aria-label={item.title[lang]}
                        className="h-full w-full bg-black object-cover"
                      />
                    ) : !hasFailed ? (
                      <img
                        src={resolvePublicAssetUrl(item.imageUrl)}
                        alt={item.title[lang]}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B0D12] via-[#151A25] to-[#1D160B] p-6 text-center">
                        <Sparkles className="h-7 w-7 text-[#E5C158]" aria-hidden="true" />
                        <p className="font-editorial mt-3 text-lg font-bold text-[#F6F3EC]">
                          {item.title[lang]}
                        </p>
                      </div>
                    )}
                    {!item.videoUrl && (
                      <>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#07090D]/80 via-[#07090D]/25 to-transparent"
                        />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-medium text-[#F6F3EC]">
                          <span className="truncate font-semibold text-[#E5C158]">
                            {item.clientContext[lang]}
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[10.5px] text-white/90">
                            {item.turnaround[lang]}
                          </span>
                        </div>
                      </>
                    )}
                    {item.videoUrl && (
                      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#07090D]/85 px-2.5 py-1 text-[10.5px] font-bold text-[#E5C158] backdrop-blur-xs">
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>{item.clientContext[lang]}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <h4 className="font-editorial text-lg font-bold leading-snug text-[#111318] dark:text-[#F6F3EC]">
                        {item.title[lang]}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-[#575A63] sm:text-[13.5px] dark:text-[#B0B4C0]">
                        {item.summary[lang]}
                      </p>
                      <p className="mt-3 border-t border-[#EDE8DE] pt-3 text-xs font-semibold text-[#9E7322] dark:border-[#1E232E] dark:text-[#E5C158]">
                        {item.outcome[lang]}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        data-testid={`inspect-work-${item.id}`}
                        onClick={() => setInspectedRef(item)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:bg-[#F3EDE1] dark:border-[#242A36] dark:bg-[#131720] dark:text-[#F4F1EA] dark:hover:border-[#D4AF37]"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Inspect Work'}</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`book-similar-${item.id}`}
                        onClick={() => handleSelectPackageForBooking(item.linkedPackageId)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B0D12] px-3 py-2 text-xs font-semibold text-[#F6F3EC] transition-colors hover:bg-[#1A202C] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
                      >
                        <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Order Similar'}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* Partner Brands & Strategic Alliances Strip */}
          <div
            data-testid="rni-partner-collaborations"
            className="mt-8 rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_14px_38px_-24px_rgba(11,13,18,0.14)] sm:p-6 dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            <div className="flex flex-col justify-between gap-2 border-b border-[#EDE8DE] pb-4 sm:flex-row sm:items-center dark:border-[#1E232E]">
              <div>
                <p className="font-mono-tabular text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#9E7322] dark:text-[#E5C158]">
                  {lang === 'bn'
                    ? 'RNI Graphics ক্লায়েন্ট ও স্ট্র্যাটেজিক পার্টনারশিপ'
                    : 'RNI Graphics · Client Brands & Strategic Alliances'}
                </p>
                <h4 className="font-editorial mt-1 text-base font-bold text-[#111318] sm:text-lg dark:text-[#F6F3EC]">
                  {lang === 'bn'
                    ? 'উল্লেখযোগ্য কোম্পানি, ব্র্যান্ড কোলাবোরেশন ও আরও অনেক প্রতিষ্ঠান'
                    : 'Featured Companies, Strategic Partnerships & Many More Brands Served'}
                </h4>
              </div>
              <span className="font-mono-tabular self-start rounded-lg border border-[#DFD8CA] bg-[#FAF8F3] px-3 py-1 text-[11px] font-semibold text-[#6B511B] sm:self-center dark:border-[#2A303E] dark:bg-[#131720] dark:text-[#E5C158]">
                {lang === 'bn'
                  ? '+ আরও অনেক প্রতিষ্ঠানের সাথে কাজের অভিজ্ঞতা'
                  : '+ Many More Companies Served'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PARTNER_COLLABORATIONS.map((collab) => {
                const isPlayingVideo = playingPartnerVideoId === collab.id && Boolean(collab.videoUrl);
                return (
                  <article
                    key={collab.id}
                    data-testid={`collab-card-${collab.id}`}
                    className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E7E0D3] bg-[#FAF8F3]/75 transition-colors hover:border-[#9E7322]/60 dark:border-[#202633] dark:bg-[#121620]"
                  >
                    <div>
                      {/* 100% Text & Name Matched Company Work Visual */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0D12]">
                        {isPlayingVideo && collab.videoUrl ? (
                          <video
                            controls
                            autoPlay
                            playsInline
                            poster={resolvePublicAssetUrl(collab.imageUrl)}
                            src={resolvePublicAssetUrl(collab.videoUrl)}
                            className="h-full w-full bg-black object-cover"
                          />
                        ) : (
                          <img
                            src={resolvePublicAssetUrl(collab.imageUrl)}
                            alt={collab.partnershipTitle[lang]}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-bold text-[#E5C158]">
                            {collab.companyName[lang]}
                          </span>
                          {collab.videoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPlayingPartnerVideoId((prev) =>
                                  prev === collab.id ? null : collab.id
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/60 bg-[#0B0D12]/90 px-2 py-0.5 text-[10px] font-bold text-[#E5C158] hover:bg-[#D4AF37] hover:text-[#07090D]"
                            >
                              <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              <span>
                                {isPlayingVideo
                                  ? lang === 'bn'
                                    ? 'পোস্টার দেখুন'
                                    : 'View Poster'
                                  : lang === 'bn'
                                    ? 'ভিডিও প্লে'
                                    : 'Play Edit'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E7322] dark:text-[#E5C158]">
                            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{collab.companyName[lang]}</span>
                          </span>
                          <span className="text-[10.5px] font-semibold text-[#575A63] dark:text-[#9CA1AE]">
                            {collab.roleTag[lang]}
                          </span>
                        </div>
                        <h5 className="font-editorial mt-2 text-sm font-bold leading-snug text-[#111318] dark:text-[#F6F3EC]">
                          {collab.partnershipTitle[lang]}
                        </h5>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#575A63] dark:text-[#B0B4C0]">
                          {collab.summary[lang]}
                        </p>
                        <ul className="mt-2.5 flex flex-wrap gap-1.5">
                          {collab.deliverables[lang].map((d, dIdx) => (
                            <li
                              key={dIdx}
                              className="rounded-md border border-[#DFD8CA] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#31353F] dark:border-[#2A303E] dark:bg-[#0B0D12] dark:text-[#D5D2CA]"
                            >
                              {d}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mx-4 mb-4 flex items-center justify-between gap-2 border-t border-[#E7E0D3] pt-2.5 dark:border-[#1E232E]">
                      <button
                        type="button"
                        onClick={() => handleSelectPackageForBooking(collab.linkedPackageId)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#9E7322] underline-offset-4 hover:underline dark:text-[#E5C158]"
                      >
                        <span>{lang === 'bn' ? 'অনুরূপ প্যাকেজ অর্ডার' : 'Book Similar Scope'}</span>
                        <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        {/* PART 2: SERVICE PACKAGES OR CUSTOM SERVICE BUILDER */}
        <div
          ref={packagesBuilderRef}
          id="custom-builder"
          className="mt-12 scroll-mt-24 border-t border-[#E3DDD1] pt-10 sm:mt-16 sm:pt-12 dark:border-[#1E232E]"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#111318] sm:text-2xl dark:text-[#F6F3EC]">
                {pricingMode === 'packages'
                  ? lang === 'bn'
                    ? '০২ · আমার ব্যক্তিগত সার্ভিস ও প্যাকেজসমূহ'
                    : '02 · Personal Service Packages & Direct Rates'
                  : lang === 'bn'
                    ? '০২ · আপনার প্রয়োজন অনুযায়ী কাস্টম সার্ভিস তৈরি করুন'
                    : '02 · Customize Your Personal Service Bundle'}
              </h3>
              <p className="mt-1 text-xs text-[#575A63] sm:text-[13px] dark:text-[#A4A8B4]">
                {pricingMode === 'packages'
                  ? lang === 'bn'
                    ? 'গ্রাফিক ডিজাইন, ভিডিও এডিটিং, ফেসবুক পেইজ সেটআপ বা ওয়েবসাইট—যেকোনো কাজ সরাসরি আমার কাছ থেকে অর্ডার করুন।'
                    : 'Choose single deliverables or bundled packages—personally executed end-to-end by Md. Ibrahim.'
                  : lang === 'bn'
                    ? 'একাধিক সার্ভিস যোগ করলে স্বয়ংক্রিয়ভাবে ১০% বান্ডেল ডিসকাউন্ট ও সঠিক অগ্রিমের হিসাব পাবেন।'
                    : 'Combine Graphic creatives, Video edits, Page setup & Web builds—automatic 10% savings on multi-service orders.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!receipt && savedOrders.length > 0 && (
                <button
                  type="button"
                  data-testid="open-latest-receipt-btn"
                  onClick={() => handleOpenRecentReceipt(savedOrders[0])}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/60 bg-[#0B0D12] px-3.5 py-1.5 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#171C27]"
                >
                  <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'bn'
                      ? `সর্বশেষ রিসিপ্ট দেখুন (${savedOrders[0].orderId})`
                      : `View Latest Receipt (${savedOrders[0].orderId})`}
                  </span>
                </button>
              )}
              <div className="inline-flex rounded-xl border border-[#DFD8CA] bg-white p-1 dark:border-[#242A36] dark:bg-[#0E1117]">
                <button
                  type="button"
                  onClick={() => setPricingMode('packages')}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    pricingMode === 'packages'
                      ? 'bg-[#0B0D12] text-[#E5C158] dark:bg-[#D4AF37] dark:text-[#07090D]'
                      : 'text-[#575A63] hover:text-[#111318] dark:text-[#A4A8B4]'
                  }`}
                >
                  {lang === 'bn'
                    ? `প্যাকেজ তালিকা (${SERVICE_PACKAGES.length})`
                    : `Packages (${SERVICE_PACKAGES.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setPricingMode('custom')}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    pricingMode === 'custom'
                      ? 'bg-[#0B0D12] text-[#E5C158] dark:bg-[#D4AF37] dark:text-[#07090D]'
                      : 'text-[#575A63] hover:text-[#111318] dark:text-[#A4A8B4]'
                  }`}
                >
                  {lang === 'bn' ? 'কাস্টম বিল্ডার' : 'Custom Builder'}
                </button>
              </div>
            </div>
          </div>

          {pricingMode === 'packages' ? (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICE_PACKAGES.map((pkg, pkgIdx) => {
                const isSelected = !isCustomApplied && selectedPackageId === pkg.id;
                const isDarkFeatured = Boolean(pkg.featured);

                return (
                  <motion.div
                    key={pkg.id}
                    data-testid={`package-card-${pkg.id}`}
                    initial={{ opacity: 0.94, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{ duration: 0.3, delay: pkgIdx * 0.035, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -2 }}
                    className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-colors sm:p-6 ${
                      isDarkFeatured
                        ? 'border-[#D4AF37]/45 bg-[#0B0D12] text-[#F6F3EC] shadow-[0_24px_60px_-24px_rgba(11,13,18,0.68)]'
                        : 'border-[#DFD8CA] bg-white text-[#111318] shadow-[0_14px_40px_-24px_rgba(11,13,18,0.12)] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F6F3EC]'
                    } ${isSelected ? 'ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-[#F6F4EF] dark:ring-offset-[#090B10]' : ''}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
                        <span
                          className={
                            isDarkFeatured
                              ? 'text-[#E5C158]'
                              : 'text-[#9E7322] dark:text-[#E5C158]'
                          }
                        >
                          {pkg.kindLabel[lang]}
                        </span>
                        <span
                          className={`font-mono-tabular ${
                            isDarkFeatured
                              ? 'text-[#C4C7D0]'
                              : 'text-[#686C77] dark:text-[#9CA1AE]'
                          }`}
                        >
                          {pkg.turnaround[lang]}
                        </span>
                      </div>

                      <h4 className="font-editorial mt-3 text-lg font-bold leading-snug">
                        {pkg.title[lang]}
                      </h4>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed ${
                          isDarkFeatured
                            ? 'text-[#C4C7D0]'
                            : 'text-[#575A63] dark:text-[#A4A8B4]'
                        }`}
                      >
                        {pkg.subtitle[lang]}
                      </p>

                      <div
                        className={`mt-4 flex items-baseline justify-between border-y py-3 ${
                          isDarkFeatured
                            ? 'border-white/10'
                            : 'border-[#EDE8DE] dark:border-[#1E232E]'
                        }`}
                      >
                        <div>
                          <span className="font-mono-tabular text-2xl font-bold tracking-tight">
                            {formatBdt(pkg.priceBdt)}
                          </span>
                        </div>
                        <span
                          className={`font-mono-tabular text-xs font-semibold ${
                            isDarkFeatured
                              ? 'text-emerald-300'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {lang === 'bn'
                            ? `অগ্রিম ${formatBdt(pkg.advanceBdt)}`
                            : `Advance ${formatBdt(pkg.advanceBdt)}`}
                        </span>
                      </div>

                      <ul className="mt-4 space-y-2">
                        {pkg.deliverables[lang].map((line, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs leading-snug">
                            <Check
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                isDarkFeatured
                                  ? 'text-[#E5C158]'
                                  : 'text-[#9E7322] dark:text-[#E5C158]'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      data-testid={`select-pkg-${pkg.id}`}
                      onClick={() => handleSelectPackageForBooking(pkg.id)}
                      className={`mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                        isDarkFeatured
                          ? 'bg-gradient-to-r from-[#D4AF37] to-[#B8862D] text-[#07090D] hover:from-[#E5C158] hover:to-[#C9A24D]'
                          : 'bg-[#0B0D12] text-[#F6F3EC] hover:bg-[#191F2C] dark:bg-[#1A202D] dark:text-[#E5C158] dark:hover:bg-[#D4AF37] dark:hover:text-[#07090D]'
                      }`}
                    >
                      <span>
                        {isSelected
                          ? lang === 'bn'
                            ? 'নির্বাচিত — নিচে বুকিং সম্পূর্ণ করুন'
                            : 'Selected — Complete Booking Below'
                          : lang === 'bn'
                            ? 'অগ্রিম বুকিং দিন'
                            : 'Select & Book Advance'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            /* CUSTOM SERVICE BUILDER PANEL */
            <div
              data-testid="custom-package-builder"
              className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              <div className="space-y-5 rounded-2xl border border-[#DFD8CA] bg-white p-5 sm:p-7 lg:col-span-7 dark:border-[#242A36] dark:bg-[#0E1117]">
                {/* Builder Toolbar + 1-Tap Quick Starters */}
                <div className="space-y-3 border-b border-[#EDE8DE] pb-4 dark:border-[#1E232E]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9E7322] dark:text-[#E5C158]">
                        {lang === 'bn' ? 'ধাপ ১ · আপনার প্রয়োজনীয় সার্ভিস বাছাই করুন' : 'Step 1 · Select Only the Services You Need'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#575A63] dark:text-[#A4A8B4]">
                        {lang === 'bn'
                          ? 'যেকোনো ২টি বা তার বেশি ক্যাটাগরি নিলেই স্বয়ংক্রিয়ভাবে ১০% ছাড় ও নিচের বুকিং ফর্মে আপডেট হবে।'
                          : 'Select 2+ categories or ৳10,000+ for 10% bundle savings — syncs live to booking below.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="custom-reset-btn"
                      onClick={handleResetCustomBuilder}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DFD8CA] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#31353F] transition-colors hover:border-[#9E7322] hover:text-[#111318] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'সব রিসেট' : 'Clear All'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#686C77] dark:text-[#9CA1AE]">
                      {lang === 'bn' ? 'দ্রুত টেমপ্লেট:' : 'Quick Start:'}
                    </span>
                    <button
                      type="button"
                      data-testid="custom-preset-fb"
                      onClick={() => applyCustomPreset('fb-starter')}
                      className="rounded-lg border border-[#DFD8CA] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5E2DC]"
                    >
                      {lang === 'bn' ? '+ পেইজ সেটআপ ও লোগো' : '+ FB Page & Logo'}
                    </button>
                    <button
                      type="button"
                      data-testid="custom-preset-creator"
                      onClick={() => applyCustomPreset('creator-pack')}
                      className="rounded-lg border border-[#DFD8CA] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5E2DC]"
                    >
                      {lang === 'bn' ? '+ ভিডিও ও থাম্বনেইল' : '+ Video & Thumbnails'}
                    </button>
                    <button
                      type="button"
                      data-testid="custom-preset-brand"
                      onClick={() => applyCustomPreset('brand-kit')}
                      className="rounded-lg border border-[#DFD8CA] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5E2DC]"
                    >
                      {lang === 'bn' ? '+ ফুল ব্র্যান্ডিং কিট' : '+ Full Brand Kit'}
                    </button>
                  </div>
                </div>

                {/* Graphic Design Stepper */}
                <div className="flex flex-col justify-between gap-3 border-b border-[#EDE8DE] pb-4 sm:flex-row sm:items-center dark:border-[#1E232E]">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3DDD1] bg-[#FAF8F3] text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5C158]">
                      <Palette className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                        {lang === 'bn'
                          ? 'গ্রাফিক ডিজাইন ক্রিয়েটিভ (৳৫০০/টি)'
                          : 'Graphic Design Creatives (৳500 each)'}
                      </p>
                      <p className="text-xs text-[#575A63] dark:text-[#A4A8B4]">
                        {lang === 'bn'
                          ? 'সোশ্যাল পোস্ট, ব্যানার, প্রোডাক্ট পোস্টার ও প্রিন্ট কার্ড'
                          : 'Social media posts, ad banners, ID/business cards & posters'}
                      </p>
                      {customConfig.graphicCount > 0 && (
                        <p className="font-mono-tabular mt-1 text-[11px] font-bold text-[#9E7322] dark:text-[#E5C158]">
                          {customConfig.graphicCount} × ৳500 = {formatBdt(customConfig.graphicCount * 500)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'গ্রাফিক সংখ্যা কমান' : 'Decrease graphic count'}
                      data-testid="custom-graphic-minus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          graphicCount: Math.max(0, prev.graphicCount - 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      data-testid="custom-graphic-count"
                      className="font-mono-tabular w-10 text-center text-base font-bold text-[#111318] dark:text-[#E5C158]"
                    >
                      {customConfig.graphicCount}
                    </span>
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'গ্রাফিক সংখ্যা বাড়ান' : 'Increase graphic count'}
                      data-testid="custom-graphic-plus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          graphicCount: Math.min(30, prev.graphicCount + 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* YouTube Thumbnail Stepper */}
                <div className="flex flex-col justify-between gap-3 border-b border-[#EDE8DE] pb-4 sm:flex-row sm:items-center dark:border-[#1E232E]">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3DDD1] bg-[#FAF8F3] text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5C158]">
                      <Youtube className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                        {lang === 'bn'
                          ? 'ইউটিউব থাম্বনেইল ডিজাইন (৳৩৫০/টি)'
                          : 'High-CTR YouTube Thumbnails (৳350 each)'}
                      </p>
                      <p className="text-xs text-[#575A63] dark:text-[#A4A8B4]">
                        {lang === 'bn'
                          ? 'ভিডিওর ৭০% ভিউ বাড়াতে আকর্ষণীয় হাই-CTR থাম্বনেইল'
                          : 'Engineered for high click-through rate & crisp typography'}
                      </p>
                      {(customConfig.thumbnailCount ?? 0) > 0 && (
                        <p className="font-mono-tabular mt-1 text-[11px] font-bold text-[#9E7322] dark:text-[#E5C158]">
                          {customConfig.thumbnailCount} × ৳350 = {formatBdt((customConfig.thumbnailCount ?? 0) * 350)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'থাম্বনেইল সংখ্যা কমান' : 'Decrease thumbnail count'}
                      data-testid="custom-thumbnail-minus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          thumbnailCount: Math.max(0, (prev.thumbnailCount ?? 0) - 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      data-testid="custom-thumbnail-count"
                      className="font-mono-tabular w-10 text-center text-base font-bold text-[#111318] dark:text-[#E5C158]"
                    >
                      {customConfig.thumbnailCount ?? 0}
                    </span>
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'থাম্বনেইল সংখ্যা বাড়ান' : 'Increase thumbnail count'}
                      data-testid="custom-thumbnail-plus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          thumbnailCount: Math.min(30, (prev.thumbnailCount ?? 0) + 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Video Editing Stepper */}
                <div className="flex flex-col justify-between gap-3 border-b border-[#EDE8DE] pb-4 sm:flex-row sm:items-center dark:border-[#1E232E]">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3DDD1] bg-[#FAF8F3] text-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5C158]">
                      <Clapperboard className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                        {lang === 'bn'
                          ? 'কমার্শিয়াল ভিডিও এডিটিং (৳১,৪০০/টি)'
                          : 'Commercial Video Editing (৳1,400 each)'}
                      </p>
                      <p className="text-xs text-[#575A63] dark:text-[#A4A8B4]">
                        {lang === 'bn'
                          ? 'রিলস, প্রোমো অ্যাড, সাউন্ড ক্লিনআপ ও কালার গ্রেডিং'
                          : 'Retention Reels, promo ads, color grading & subtitles'}
                      </p>
                      {customConfig.videoCount > 0 && (
                        <p className="font-mono-tabular mt-1 text-[11px] font-bold text-[#9E7322] dark:text-[#E5C158]">
                          {customConfig.videoCount} × ৳1,400 = {formatBdt(customConfig.videoCount * 1400)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'ভিডিও সংখ্যা কমান' : 'Decrease video count'}
                      data-testid="custom-video-minus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          videoCount: Math.max(0, prev.videoCount - 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      data-testid="custom-video-count"
                      className="font-mono-tabular w-10 text-center text-base font-bold text-[#111318] dark:text-[#E5C158]"
                    >
                      {customConfig.videoCount}
                    </span>
                    <button
                      type="button"
                      aria-label={lang === 'bn' ? 'ভিডিও সংখ্যা বাড়ান' : 'Increase video count'}
                      data-testid="custom-video-plus"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          videoCount: Math.min(20, prev.videoCount + 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] text-[#111318] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Dedicated Services & Add-ons (2x2 Grid) */}
                <div className="border-b border-[#EDE8DE] pb-4 dark:border-[#1E232E]">
                  <div className="mb-3 flex items-center gap-2">
                    <Award className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                    <p className="text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'ব্র্যান্ডিং, ফেসবুক পেইজ ও অতিরিক্ত সার্ভিস'
                        : 'Logo, Facebook Page Setup & Add-On Services'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={Boolean(customConfig.logoDesign)}
                      data-testid="custom-toggle-logo"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          logoDesign: !prev.logoDesign,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.logoDesign
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'কাস্টম লোগো ডিজাইন' : 'Custom Logo Design'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? 'PNG ও ২টি রিভিশন' : 'Transparent PNG & 2 Revisions'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+৳1,200</span>
                        {customConfig.logoDesign && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={Boolean(customConfig.fbPageSetup)}
                      data-testid="custom-toggle-fb-page"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          fbPageSetup: !prev.fbPageSetup,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.fbPageSetup
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'ফেসবুক পেইজ সেটআপ (৯-পয়েন্ট)' : 'Facebook Page Setup (9-Point)'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? 'লোগো, কভার, অটো মেসেজ, ম্যাপ ও WhatsApp' : 'Logo, Cover, Auto Msg, Map & WhatsApp'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+৳1,800</span>
                        {customConfig.fbPageSetup && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={Boolean(customConfig.bannerCoverDesign)}
                      data-testid="custom-toggle-banner"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          bannerCoverDesign: !prev.bannerCoverDesign,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.bannerCoverDesign
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'ফেসবুক কভার ও ব্যানার' : 'Facebook Cover & Banner'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? 'হাই-রেজুলেশন পেজ ও অ্যাড ব্যানার' : 'Desktop & mobile cropped HD cover'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+৳500</span>
                        {customConfig.bannerCoverDesign && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={Boolean(customConfig.cardDesignSuite)}
                      data-testid="custom-toggle-cards"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          cardDesignSuite: !prev.cardDesignSuite,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.cardDesignSuite
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'বিজনেস ও আইডি কার্ড' : 'Business Card & ID Card'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? 'প্রিন্ট-রেডি অফিসিয়াল ডাবল সাইড' : 'Print-ready corporate stationery'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+৳800</span>
                        {customConfig.cardDesignSuite && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={customConfig.ecommerceOps}
                      data-testid="custom-toggle-ecom"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          ecommerceOps: !prev.ecommerceOps,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.ecommerceOps
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'ই-কমার্স ও অর্ডার ম্যানেজমেন্ট' : 'E-Commerce Page & Order Ops'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? '১ সপ্তাহের অর্ডার ও ইনবক্স সেটআপ' : '1-Week Catalog & Courier Setup'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+৳3,500</span>
                        {customConfig.ecommerceOps && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={customConfig.expressDelivery}
                      data-testid="custom-toggle-express"
                      onClick={() =>
                        updateCustomConfig((prev) => ({
                          ...prev,
                          expressDelivery: !prev.expressDelivery,
                        }))
                      }
                      className={`flex min-h-[60px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        customConfig.expressDelivery
                          ? 'border-[#9E7322] bg-[#FAF4E8] text-[#7D5813] dark:border-[#D4AF37] dark:bg-[#1D170B] dark:text-[#E5C158]'
                          : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">
                          {lang === 'bn' ? 'এক্সপ্রেস প্রায়োরিটি ডেলিভারি' : 'Express Priority Delivery'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {lang === 'bn' ? 'দ্রুততম সময়ে প্রায়োরিটি ডেলিভারি' : 'Fast-track execution timeline'}
                        </p>
                      </div>
                      <span className="font-mono-tabular flex shrink-0 items-center gap-1.5 text-xs font-bold">
                        <span>+20%</span>
                        {customConfig.expressDelivery && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Website Tier Selection */}
                <div className="border-b border-[#EDE8DE] pb-4 dark:border-[#1E232E]">
                  <div className="flex items-center gap-2.5">
                    <Code2 className="h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                    <p className="text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'ওয়েবসাইট ডিজাইন ও ডেভেলপমেন্ট'
                        : 'Website Design & Development Tier'}
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {CUSTOM_WEB_TIERS.map((tier) => {
                      const active = customConfig.webTier === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`custom-web-${tier.id}`}
                          onClick={() =>
                            updateCustomConfig((prev) => ({
                              ...prev,
                              webTier: tier.id as CustomWebTierId,
                            }))
                          }
                          className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#0B0D12] bg-[#0B0D12] text-[#E5C158] dark:border-[#D4AF37] dark:bg-[#D4AF37] dark:text-[#07090D]'
                              : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#31353F] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#D5D2CA]'
                          }`}
                        >
                          {tier.label[lang]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-scope-note"
                    className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                  >
                    {lang === 'bn'
                      ? 'কাস্টম প্রয়োজন / বিশেষ চাহিদা (ঐচ্ছিক)'
                      : 'Custom Requirements / Notes (Optional)'}
                  </label>
                  <input
                    id="custom-scope-note"
                    type="text"
                    value={customConfig.customNote}
                    onChange={(e) =>
                      updateCustomConfig((prev) => ({ ...prev, customNote: e.target.value }))
                    }
                    placeholder={
                      lang === 'bn'
                        ? 'যেমন: বাংলা ফন্টে লোগো, ডোমেইন সংযুক্তি বা নির্দিষ্ট ব্র্যান্ড কালার...'
                        : 'e.g., Specific brand palette, bilingual copy, or courier sheet setup...'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                  />
                </div>
              </div>

              {/* Live Sovereign Obsidian Custom Quote Summary */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/45 bg-[#0B0D12] p-5 text-[#F6F3EC] shadow-[0_26px_64px_-24px_rgba(11,13,18,0.75)] sm:p-7 lg:col-span-5">
                <div>
                  <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.2em] text-[#E5C158]">
                    {lang === 'bn' ? 'লাইভ কাস্টম বাজেট হিসাব' : 'LIVE CUSTOM QUOTE LEDGER'}
                  </p>
                  <h4 className="font-editorial mt-2 text-xl font-bold">
                    {lang === 'bn'
                      ? 'আপনার সাজানো সার্ভিস সামারি'
                      : 'Your Tailored Service Bundle'}
                  </h4>

                  <div className="mt-5 space-y-2.5 border-y border-white/10 py-4 text-xs">
                    {customQuote.items.length > 0 ? (
                      customQuote.items.map((row, idx) => (
                        <div key={idx} className="flex items-start justify-between gap-2">
                          <span className="text-[#D4D0C5]">{row.label[lang]}</span>
                          <span className="font-mono-tabular shrink-0 font-semibold text-white">
                            {formatBdt(row.amountBdt)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[#9CA1AE]">
                        {lang === 'bn'
                          ? 'বাম পাশ থেকে অন্তত একটি সার্ভিস বাছাই করুন।'
                          : 'Select at least one deliverable on the left to compute pricing.'}
                      </p>
                    )}

                    {customQuote.discountBdt > 0 && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-emerald-300">
                        <span>
                          {lang === 'bn'
                            ? 'মাল্টি-সার্ভিস বান্ডেল ছাড় (১০%)'
                            : 'Multi-Service Bundle Savings (10%)'}
                        </span>
                        <span className="font-mono-tabular font-semibold">
                          -{formatBdt(customQuote.discountBdt)}
                        </span>
                      </div>
                    )}

                    {customQuote.expressFeeBdt > 0 && (
                      <div className="flex items-center justify-between gap-2 text-[#E5C158]">
                        <span>
                          {lang === 'bn'
                            ? 'এক্সপ্রেস প্রায়োরিটি ফি (+২০%)'
                            : 'Express Priority Turnaround (+20%)'}
                        </span>
                        <span className="font-mono-tabular font-semibold">
                          +{formatBdt(customQuote.expressFeeBdt)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#C7C2B6]">
                        {lang === 'bn' ? 'মোট প্রাক্কলিত মূল্য' : 'Total Custom Quote'}
                      </span>
                      <span
                        data-testid="custom-quote-total"
                        className="font-mono-tabular text-2xl font-bold text-white"
                      >
                        {formatBdt(customQuote.totalBdt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#C7C2B6]">
                        {lang === 'bn'
                          ? 'প্রস্তাবিত অগ্রিম বুকিং (৩৫%)'
                          : 'Suggested Advance Deposit (35%)'}
                      </span>
                      <span className="font-mono-tabular font-bold text-emerald-300">
                        {formatBdt(customQuote.suggestedAdvanceBdt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#C7C2B6]">
                        {lang === 'bn' ? 'আনুমানিক সময়' : 'Estimated Timeline'}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#E5C158]">
                        {customQuote.estimatedDays[lang]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5">
                  {isCustomApplied && customQuote.hasAnySelection && (
                    <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'নিচের বুকিং ফর্মে কাস্টম প্যাকেজ যুক্ত হয়েছে'
                          : 'Active in Booking Form Below'}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="apply-custom-quote-btn"
                    disabled={!customQuote.hasAnySelection}
                    onClick={handleApplyCustomToBooking}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-4 py-3 text-xs font-bold text-[#07090D] transition-all hover:from-[#E5C158] hover:to-[#C9A24D] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'এই কাস্টম প্যাকেজ বুকিংয়ে নিন'
                        : 'Lock Custom Bundle & Book Advance'}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* PART 3: ADVANCE BOOKING & VERIFIED PAYMENT DESK — Only shown once a service is chosen (or receipt issued) */}
        {(hasSelectedService || receipt !== null) && (
        <div
          ref={bookingDeskRef}
          id="advance-booking"
          data-testid="advance-booking-desk"
          className="mt-12 scroll-mt-24 border-t border-[#E3DDD1] pt-10 sm:mt-16 sm:pt-12 dark:border-[#1E232E]"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Payment Channels Column */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7322] dark:text-[#E5C158]">
                  {lang === 'bn'
                    ? '০৩ · ১০০% নিরাপদ বিকাশ ও নগদ পেমেন্ট ডেস্ক'
                    : '03 · 100% Safe & Trusted bKash / Nagad Desk'}
                </p>
                <h3 className="font-editorial mt-1.5 text-xl font-bold text-[#111318] sm:text-2xl dark:text-[#F6F3EC]">
                  {lang === 'bn'
                    ? 'শুধুমাত্র বিকাশ বা নগদ (01752736311)-এ Send Money করে বুকিং দিন'
                    : 'bKash & Nagad Only — Send Money Safely to 01752736311'}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#575A63] sm:text-[13px] dark:text-[#A4A8B4]">
                  {lang === 'bn'
                    ? 'কোনো থার্ড-পার্টি গেটওয়ে ছাড়াই সরাসরি অফিসিয়াল পার্সোনাল নম্বর 01752736311-এ Send Money করুন। পিন/ওটিপি ছাড়াই নিরাপদ রিসিপ্ট ও WhatsApp যাচাইকরণ পাবেন।'
                    : 'Pay directly from your own bKash or Nagad App to our verified number 01752736311—zero third-party redirects, zero PIN/OTP risk, instant verifiable receipt.'}
                </p>
              </div>

              {/* Payment Method Tabs (bKash & Nagad Only) */}
              <div
                role="radiogroup"
                aria-label={lang === 'bn' ? 'পেমেন্ট মাধ্যম (বিকাশ ও নগদ)' : 'Payment Channel (bKash & Nagad Only)'}
                className="grid grid-cols-2 gap-2.5"
              >
                {PAYMENT_CHANNELS.map((ch) => {
                  const active = paymentMethod === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`payment-channel-${ch.id}`}
                      onClick={() => {
                        setPaymentMethod(ch.id);
                        setErrors((prev) => ({
                          ...prev,
                          senderNumber: undefined,
                          transactionId: undefined,
                        }));
                      }}
                      className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition-all ${
                        active
                          ? 'border-[#D4AF37] bg-[#0B0D12] text-[#F6F3EC] shadow-md ring-1 ring-[#D4AF37]/50'
                          : 'border-[#DFD8CA] bg-white text-[#31353F] hover:border-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#D5D2CA]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: ch.accentColor }}
                        />
                        <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{ch.id === 'bkash' ? 'bKash' : 'Nagad'}</span>
                      </span>
                      <span
                        className={`font-mono-tabular mt-0.5 text-[10.5px] ${
                          active ? 'text-[#E5C158]' : 'text-[#686C77] dark:text-[#9CA1AE]'
                        }`}
                      >
                        {ch.accountNumber}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Verified Payment Account & Security Protocol Card */}
              <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#0B0D12] p-5 text-[#F6F3EC] shadow-[0_24px_60px_-24px_rgba(11,13,18,0.72)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: activeChannel.accentColor }}
                      />
                      <span>{activeChannel.badgeText[lang]}</span>
                    </div>
                    <p
                      data-testid="active-payment-number"
                      className="font-mono-tabular mt-2 text-2xl font-bold tracking-tight text-white"
                    >
                      {activeChannel.accountNumber}
                    </p>
                    <p className="mt-1 text-[11.5px] text-[#C7C2B6]">
                      {activeChannel.endingHint[lang]}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="copy-payment-number-btn"
                    onClick={handleCopyAccount}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#171C27] px-3 py-1.5 text-xs font-semibold text-[#E5C158] transition-colors hover:bg-[#D4AF37] hover:text-[#07090D]"
                  >
                    {copiedAccount ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'কপি করুন' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3.5 border-t border-white/10 pt-3 text-xs leading-relaxed text-[#D4D0C5]">
                  {activeChannel.instructions[lang]}
                </p>

                {/* 3-Step Trusted Payment Protocol */}
                <div className="mt-3.5 space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-[11.5px] leading-snug text-emerald-100">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? '৩-ধাপে ১০০% নিরাপদ ও ভেরিফায়েড পেমেন্ট গ্যারান্টি'
                        : '3-Step Zero-Risk Verified Payment Guarantee'}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-emerald-200/95">
                    <li className="flex items-start gap-1.5">
                      <Lock className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'পিন (PIN) বা ওটিপি (OTP) কখনোই চাওয়া হয় না — আপনি সরাসরি নিজের অ্যাপ থেকে Send Money করবেন।'
                          : 'Zero PIN or OTP ever requested — you pay straight from your official bKash/Nagad App.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <FileCheck2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'TrxID জমা দিলে QR সিল ও SEC-কোডসহ PDF/ইমেজ পেন্ডিং রিসিপ্ট পাবেন; যাচাই শেষে WhatsApp-এ ফাইনাল রিসিপ্ট যাবে।'
                          : 'Submit TrxID for a tamper-proof SEC-coded PDF/PNG receipt; Final Verified Receipt arrives on your WhatsApp once confirmed.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <PhoneCall className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'যেকোনো সহায়তায় সরাসরি কথা বলুন: +8801752736311 · ২৪/৭ হটলাইন +8809611525249'
                          : 'Direct Accountability Hotline: +8801752736311 · 24/7 Support +8809611525249'}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Active Order Budget Summary Box */}
              <div className="rounded-2xl border border-[#DFD8CA] bg-white p-4 sm:p-5 dark:border-[#242A36] dark:bg-[#0E1117]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                      {lang === 'bn' ? 'নির্বাচিত সার্ভিস' : 'Selected Package / Scope'}
                    </p>
                    <p
                      data-testid="selected-order-title"
                      className="font-editorial mt-1 text-base font-bold text-[#111318] dark:text-[#F6F3EC]"
                    >
                      {activeOrderSummary.title}
                    </p>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-base font-bold text-[#111318] dark:text-[#E5C158]">
                    {formatBdt(activeOrderSummary.totalBdt)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#575A63] dark:text-[#A4A8B4]">
                  {activeOrderSummary.summary}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EDE8DE] pt-3 text-xs dark:border-[#1E232E]">
                  <div>
                    <span className="text-[#686C77] dark:text-[#9CA1AE]">
                      {lang === 'bn' ? 'অগ্রিম জমা:' : 'Advance Paying:'}
                    </span>
                    <span className="font-mono-tabular ml-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                      {formatBdt(advanceBdt)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#686C77] dark:text-[#9CA1AE]">
                      {lang === 'bn' ? 'বাকি (কাজ শেষে):' : 'Due on Delivery:'}
                    </span>
                    <span className="font-mono-tabular ml-1.5 font-bold text-[#111318] dark:text-[#F6F3EC]">
                      {formatBdt(balanceDuePreview)}
                    </span>
                  </div>
                </div>
                {!receipt && (
                  <button
                    type="button"
                    data-testid="clear-selected-service-btn"
                    onClick={handleClearBookingSelection}
                    className="mt-3 w-full rounded-lg border border-[#DFD8CA] px-3 py-1.5 text-center text-[11.5px] font-semibold text-[#686C77] transition-colors hover:border-[#9E7322] hover:text-[#111318] dark:border-[#242A36] dark:text-[#9CA1AE] dark:hover:text-white"
                  >
                    {lang === 'bn'
                      ? 'সার্ভিস নির্বাচন বাতিল করুন (বুকিং না করলে বন্ধ রাখুন)'
                      : 'Cancel Selected Service (Close Advance Desk)'}
                  </button>
                )}
              </div>
            </div>

            {/* Right Booking Checkout Form OR Confirmed Official Order Receipt */}
            <div className="lg:col-span-7">
              {!receipt ? (
                <form
                  onSubmit={handleSubmitBooking}
                  noValidate
                  data-testid="service-order-form"
                  className="rounded-2xl border border-[#DFD8CA] bg-white p-5 shadow-[0_20px_50px_-28px_rgba(11,13,18,0.16)] sm:p-7 dark:border-[#242A36] dark:bg-[#0E1117]"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#EDE8DE] pb-4 dark:border-[#1E232E]">
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="h-5 w-5 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
                      <h4 className="font-editorial text-lg font-bold text-[#111318] dark:text-[#F6F3EC]">
                        {lang === 'bn'
                          ? 'অর্ডার ও অগ্রিম পেমেন্ট ফর্ম'
                          : 'Order & Advance Deposit Details'}
                      </h4>
                    </div>
                    <span className="font-mono-tabular text-[11px] font-semibold text-[#9E7322] dark:text-[#E5C158]">
                      WhatsApp · +8801752736311
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-client-name"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn' ? 'আপনার নাম *' : 'Your Full Name *'}
                      </label>
                      <input
                        id="order-client-name"
                        data-testid="order-name-input"
                        type="text"
                        value={clientName}
                        onChange={(e) => {
                          setClientName(e.target.value);
                          if (errors.clientName) {
                            setErrors((prev) => ({ ...prev, clientName: undefined }));
                          }
                        }}
                        placeholder={lang === 'bn' ? 'যেমন: করিম উদ্দিন' : 'e.g., Karim Uddin'}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                      {errors.clientName && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.clientName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-client-phone"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn' ? 'মোবাইল / WhatsApp নম্বর *' : 'Mobile / WhatsApp Number *'}
                      </label>
                      <input
                        id="order-client-phone"
                        data-testid="order-phone-input"
                        type="tel"
                        value={clientPhone}
                        onChange={(e) => {
                          setClientPhone(e.target.value);
                          if (errors.clientPhone) {
                            setErrors((prev) => ({ ...prev, clientPhone: undefined }));
                          }
                        }}
                        placeholder="01XXXXXXXXX"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                      {errors.clientPhone && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.clientPhone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-org"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn' ? 'কোম্পানি / পেজের নাম' : 'Company / Page Name'}
                      </label>
                      <input
                        id="order-org"
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder={lang === 'bn' ? 'যেমন: Crescent Mart' : 'e.g., Crescent Trading'}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="order-advance-bdt"
                          className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                        >
                          {lang === 'bn' ? 'অগ্রিম পরিমাণ (৳ BDT) *' : 'Advance Deposit (৳ BDT) *'}
                        </label>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setAdvanceBdt(activeOrderSummary.suggestedAdvanceBdt)}
                            className="text-[#9E7322] underline-offset-2 hover:underline dark:text-[#E5C158]"
                          >
                            {lang === 'bn' ? 'নির্ধারিত' : 'Suggested'}
                          </button>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setAdvanceBdt(Math.round(activeOrderSummary.totalBdt * 0.5))}
                            className="text-[#9E7322] underline-offset-2 hover:underline dark:text-[#E5C158]"
                          >
                            50%
                          </button>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setAdvanceBdt(activeOrderSummary.totalBdt)}
                            className="text-[#9E7322] underline-offset-2 hover:underline dark:text-[#E5C158]"
                          >
                            100%
                          </button>
                        </div>
                      </div>
                      <input
                        id="order-advance-bdt"
                        data-testid="order-advance-input"
                        type="number"
                        min={300}
                        step={50}
                        value={advanceBdt}
                        onChange={(e) => setAdvanceBdt(Number(e.target.value))}
                        className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm font-bold text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#E5C158]"
                      />
                      {errors.advanceBdt && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.advanceBdt}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-sender-number"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn'
                          ? `${paymentMethod === 'nagad' ? 'নগদ' : 'বিকাশ'} প্রেরক নম্বর / শেষ ৪ ডিজিট *`
                          : `Sender ${paymentMethod === 'nagad' ? 'Nagad' : 'bKash'} Number or Last 4 Digits *`}
                      </label>
                      <input
                        id="order-sender-number"
                        data-testid="order-sender-input"
                        type="text"
                        value={senderNumber}
                        onChange={(e) => {
                          setSenderNumber(e.target.value);
                          if (errors.senderNumber) {
                            setErrors((prev) => ({ ...prev, senderNumber: undefined }));
                          }
                        }}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: 017XXXXXXXX বা শেষ ৪ ডিজিট 5678'
                            : 'e.g., 017XXXXXXXX or last 4 digits 5678'
                        }
                        className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                      {errors.senderNumber && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.senderNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="order-trx-id"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn'
                          ? `${paymentMethod === 'nagad' ? 'নগদ' : 'বিকাশ'} ট্রানজেকশন নম্বর (TrxID) *`
                          : `${paymentMethod === 'nagad' ? 'Nagad' : 'bKash'} Transaction ID (TrxID) *`}
                      </label>
                      <input
                        id="order-trx-id"
                        data-testid="order-trx-input"
                        type="text"
                        value={transactionId}
                        onChange={(e) => {
                          setTransactionId(e.target.value);
                          if (errors.transactionId) {
                            setErrors((prev) => ({ ...prev, transactionId: undefined }));
                          }
                        }}
                        placeholder={lang === 'bn' ? 'যেমন: BH84K92LP' : 'e.g., BH84K92LP'}
                        className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                      {errors.transactionId && (
                        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {errors.transactionId}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="order-deadline"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn' ? 'কবে নাগাদ ডেলিভারি চান?' : 'Target Delivery Date'}
                      </label>
                      <input
                        id="order-deadline"
                        type="text"
                        value={deadlineNote}
                        onChange={(e) => setDeadlineNote(e.target.value)}
                        placeholder={lang === 'bn' ? 'যেমন: আগামী ৩ দিনের মধ্যে' : 'e.g., Within 3 days'}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="order-brief"
                        className="block text-xs font-semibold text-[#111318] dark:text-[#E5E2DC]"
                      >
                        {lang === 'bn' ? 'প্রজেক্টের সংক্ষিপ্ত নির্দেশনা' : 'Project Brief / Notes'}
                      </label>
                      <input
                        id="order-brief"
                        type="text"
                        value={projectBrief}
                        onChange={(e) => setProjectBrief(e.target.value)}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: আমাদের শপের ঈদ অফার পোস্টার ও ২টি ভিডিও'
                            : 'e.g., Logo color, website reference, or content link'
                        }
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#DFD8CA] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#111318] outline-none focus:border-[#9E7322] dark:border-[#242A36] dark:bg-[#141822] dark:text-[#F6F3EC]"
                      />
                    </div>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#31353F] dark:text-[#D5D2CA]">
                    <input
                      type="checkbox"
                      checked={autoSendWhatsApp}
                      onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
                      className="h-4 w-4 rounded border-[#DFD8CA] accent-[#0B0D12] dark:accent-[#D4AF37]"
                    />
                    <span>
                      {lang === 'bn'
                        ? 'সাবমিট করার সাথে সাথেই যাচাইয়ের জন্য আমাদের WhatsApp (+8801752736311) খুলুন'
                        : 'Open our WhatsApp (+8801752736311) immediately to submit payment proof'}
                    </span>
                  </label>

                  {Object.values(errors).some(Boolean) && (
                    <div
                      role="alert"
                      data-testid="order-validation-alert"
                      className="mt-4 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-500/40 dark:bg-red-950/35 dark:text-red-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                      <div>
                        <p className="font-bold">
                          {lang === 'bn'
                            ? 'রিসিপ্ট তৈরি করতে অনুগ্রহ করে লাল চিহ্নিত ঘরগুলো পূরণ করুন:'
                            : 'Please complete the required fields below to generate your receipt:'}
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px]">
                          {Object.values(errors)
                            .filter(Boolean)
                            .map((errMsg, idx) => (
                              <li key={idx}>{errMsg}</li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    data-testid="submit-order-booking-btn"
                    className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B0D12] px-5 py-3 text-sm font-bold text-[#F6F3EC] shadow-[0_14px_30px_-12px_rgba(11,13,18,0.5)] transition-all hover:bg-[#181E2B] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D] dark:hover:from-[#E5C158] dark:hover:to-[#C9A24D]"
                  >
                    <Clock className="h-4 w-4 shrink-0 text-[#E5C158] dark:text-[#07090D]" aria-hidden="true" />
                    <span>
                      {lang === 'bn'
                        ? 'বুকিং সাবমিট ও পেন্ডিং রিসিপ্ট তৈরি করুন'
                        : 'Submit Booking & Issue Pending Receipt'}
                    </span>
                  </button>
                </form>
              ) : (
                /* BOOKING & PAYMENT PENDING VERIFICATION RECEIPT (OR RECEIVED IF CONFIRMED) */
                (() => {
                  const isReceived = receipt.paymentStatus === 'received';
                  return (
                    <div
                      data-testid="order-receipt-card"
                      className="rounded-2xl border border-[#D4AF37]/55 bg-[#0B0D12] p-5 text-[#F6F3EC] shadow-[0_28px_70px_-20px_rgba(11,13,18,0.78)] sm:p-7"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p
                            data-testid="receipt-payment-status"
                            className={`font-mono-tabular flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] ${
                              isReceived ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {isReceived ? (
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {isReceived
                                ? lang === 'bn'
                                  ? 'পেমেন্ট গ্রহণ সম্পন্ন (PAYMENT RECEIVED)'
                                  : 'PAYMENT RECEIVED & VERIFIED'
                                : lang === 'bn'
                                  ? 'পেমেন্ট যাচাইকরণ অপেক্ষমাণ (PENDING)'
                                  : 'PAYMENT PENDING VERIFICATION'}
                            </span>
                          </p>
                          <h4 className="font-editorial mt-1 text-xl font-bold text-white sm:text-2xl">
                            {receipt.packageTitle}
                          </h4>
                        </div>
                        <div className="text-left sm:text-right">
                          <span
                            data-testid="receipt-order-id"
                            className="font-mono-tabular block text-sm font-bold text-[#E5C158]"
                          >
                            {receipt.orderId}
                          </span>
                          {receipt.verificationCode && (
                            <span
                              className={`font-mono-tabular block text-[11px] font-semibold ${
                                isReceived ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {receipt.verificationCode} · {isReceived ? 'RECEIVED' : 'PENDING'}
                            </span>
                          )}
                          <span className="text-[11px] text-[#B0B4C0]">{receipt.issuedAt}</span>
                        </div>
                      </div>

                      <div
                        data-testid="receipt-pending-notice"
                        className={`mt-3.5 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          isReceived
                            ? 'border-emerald-500/35 bg-emerald-950/40 text-emerald-200'
                            : 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                        }`}
                      >
                        {isReceived ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                        )}
                        <span>
                          {isReceived
                            ? lang === 'bn'
                              ? 'পেমেন্ট গ্রহণ সম্পন্ন হয়েছে। ধন্যবাদ! আপনার অর্ডারের কাজ শুরু হয়েছে।'
                              : 'Payment received & confirmed. Thank you! Execution on your order has officially begun.'
                            : lang === 'bn'
                              ? 'এটি একটি পেমেন্ট পেন্ডিং রিসিপ্ট (Pending)। আমরা 01752736311 নম্বরে টাকা গ্রহণ ও যাচাই সম্পন্ন করলে আপনার হোয়াটসঅ্যাপে আরেকটি চূড়ান্ত (Payment Received) রিসিপ্ট পাঠাবো।'
                              : 'Pending Verification: This is a preliminary booking receipt. Once we receive and verify your payment on 01752736311, we will send your Final Payment Received Receipt directly to your WhatsApp.'}
                        </span>
                      </div>

                      {/* Official A4 Receipt Status & Instant Preview Trigger */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-[11.5px] font-medium text-[#D4D0C5]">
                        <div className="flex items-center gap-2">
                          <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                          <span>
                            {preparingAssets
                              ? lang === 'bn'
                                ? 'অফিশিয়াল A4 রিসিপ্ট PDF ও ইমেজ তৈরি হচ্ছে...'
                                : 'Preparing Official A4 Receipt PDF & PNG...'
                              : receiptAssets?.pdfUrl
                                ? lang === 'bn'
                                  ? 'অফিশিয়াল A4 রিসিপ্ট PDF ও ইমেজ প্রস্তুত — নিচ থেকে প্রিভিউ বা ডাউনলোড করুন।'
                                  : 'Official A4 Receipt PDF & PNG ready — preview, print, download, or send to WhatsApp below.'
                                : lang === 'bn'
                                  ? 'রিসিপ্ট প্রস্তুত — প্রিভিউ ও প্রিন্ট করতে নিচের বাটনে ট্যাপ করুন।'
                                  : 'Receipt issued — tap Preview & Print or Download below.'}
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid="open-receipt-modal-btn"
                          onClick={() => setReceiptModalOpen(true)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/45 bg-[#151923] px-2.5 py-1 text-[11px] font-bold text-[#E5C158] hover:bg-[#1E2432]"
                        >
                          <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'A4 প্রিভিউ ও প্রিন্ট' : 'Preview & Print A4'}</span>
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                        <div>
                          <p className="text-[#9CA1AE]">{lang === 'bn' ? 'ক্লায়েন্ট' : 'Client'}</p>
                          <p className="mt-0.5 font-semibold text-white">
                            {receipt.clientName} ({receipt.clientPhone})
                          </p>
                        </div>
                        <div>
                          <p className="text-[#9CA1AE]">{lang === 'bn' ? 'পেমেন্ট মাধ্যম ও প্রাপক' : 'Channel & Recipient'}</p>
                          <p className="mt-0.5 font-semibold text-[#E5C158]">
                            {receipt.paymentMethod === 'bkash'
                              ? lang === 'bn'
                                ? `বিকাশ Send Money · ${receipt.paymentAccount}`
                                : `bKash Send Money · ${receipt.paymentAccount}`
                              : receipt.paymentMethod === 'nagad'
                                ? lang === 'bn'
                                  ? `নগদ Send Money · ${receipt.paymentAccount}`
                                  : `Nagad Send Money · ${receipt.paymentAccount}`
                                : `${getPaymentChannelById(receipt.paymentMethod).shortLabel[lang]} · ${receipt.paymentAccount}`}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#9CA1AE]">
                            {lang === 'bn'
                              ? `প্রেরকের নম্বর (শেষ ৪: ${receipt.senderLast4 || '—'})`
                              : `Sender Number (Last 4: ${receipt.senderLast4 || '—'})`}
                          </p>
                          <p className="font-mono-tabular mt-0.5 font-semibold text-white">
                            {receipt.senderNumber}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#9CA1AE]">{lang === 'bn' ? 'ট্রানজেকশন নম্বর (TrxID)' : 'Transaction ID (TrxID)'}</p>
                          <p className="font-mono-tabular mt-0.5 font-semibold text-white">
                            {receipt.transactionId}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
                        <div>
                          <p className="text-[10.5px] text-[#B0B4C0]">
                            {lang === 'bn' ? 'মোট বাজেট' : 'Total Quote'}
                          </p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-white sm:text-base">
                            {formatBdt(receipt.totalBdt)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] text-[#B0B4C0]">
                            {isReceived
                              ? lang === 'bn'
                                ? 'গৃহীত অগ্রিম'
                                : 'Advance Received'
                              : lang === 'bn'
                                ? 'দাবিকৃত অগ্রিম (পেন্ডিং)'
                                : 'Claimed Advance (Pending)'}
                          </p>
                          <p
                            className={`font-mono-tabular mt-0.5 text-sm font-bold sm:text-base ${
                              isReceived ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {formatBdt(receipt.advanceBdt)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] text-[#B0B4C0]">
                            {lang === 'bn' ? 'বাকি প্রাপ্য' : 'Balance Due'}
                          </p>
                          <p className="font-mono-tabular mt-0.5 text-sm font-bold text-[#E5C158] sm:text-base">
                            {formatBdt(receipt.dueBdt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <a
                          href={whatsAppReceiptHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="receipt-whatsapp-dispatch-link"
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-500 sm:col-span-2 sm:text-sm"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {isReceived
                              ? lang === 'bn'
                                ? 'WhatsApp-এ ফাইনাল রিসিপ্ট পাঠান'
                                : 'Send Final Receipt to WhatsApp'
                              : lang === 'bn'
                                ? 'পেমেন্ট যাচাইয়ের জন্য WhatsApp-এ পাঠান'
                                : 'Send Pending Proof to WhatsApp'}
                          </span>
                        </a>

                        <a
                          href={receiptAssets?.pdfUrl || receiptAssets?.pdfDataUrl || '#'}
                          download={
                            receiptAssets?.filename ||
                            `${isReceived ? 'Payment_Received_Receipt' : 'Pending_Order_Receipt'}_${receipt.orderId}.pdf`
                          }
                          data-testid="download-order-pdf-btn"
                          onClick={(e) => void handleDownloadOrderPdfClick(e)}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-4 py-2.5 text-xs font-bold text-[#07090D] transition-all hover:from-[#E5C158] hover:to-[#C9A24D] sm:text-sm"
                        >
                          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {downloadingPdf || preparingAssets
                              ? lang === 'bn'
                                ? 'PDF তৈরি হচ্ছে...'
                                : 'Preparing PDF...'
                              : isReceived
                                ? lang === 'bn'
                                  ? 'ফাইনাল PDF ডাউনলোড'
                                  : 'Download Final PDF'
                                : lang === 'bn'
                                  ? 'পেন্ডিং PDF ডাউনলোড'
                                  : 'Download Pending PDF'}
                          </span>
                        </a>

                        <a
                          href={receiptAssets?.pngUrl || receiptAssets?.pngDataUrl || '#'}
                          download={
                            receiptAssets?.pngFilename ||
                            `${isReceived ? 'Payment_Received_Receipt' : 'Pending_Order_Receipt'}_${receipt.orderId}.png`
                          }
                          data-testid="download-order-png-btn"
                          onClick={(e) => void handleDownloadOrderPngClick(e)}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#151923] px-4 py-2.5 text-xs font-bold text-[#E5C158] transition-colors hover:bg-[#1E2432] sm:text-sm"
                        >
                          <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'ইমেজ রিসিপ্ট সেভ (PNG)'
                              : 'Save Receipt Image (PNG)'}
                          </span>
                        </a>

                        <button
                          type="button"
                          data-testid="preview-print-receipt-btn"
                          onClick={() => setReceiptModalOpen(true)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
                        >
                          <Printer className="h-4 w-4 shrink-0 text-[#E5C158]" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'প্রিভিউ ও প্রিন্ট / Save PDF'
                              : 'Preview & Print / Save PDF'}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="copy-receipt-text-btn"
                          onClick={() => void handleCopyReceiptText()}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
                        >
                          {copiedReceiptText ? (
                            <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="h-4 w-4 shrink-0 text-[#E5C158]" aria-hidden="true" />
                          )}
                          <span>
                            {copiedReceiptText
                              ? lang === 'bn'
                                ? 'কপি হয়েছে'
                                : 'Receipt Copied'
                              : lang === 'bn'
                                ? 'রিসিপ্ট টেক্সট কপি'
                                : 'Copy Receipt Text'}
                          </span>
                        </button>
                      </div>

                      {downloadFeedback && (
                        <p
                          data-testid="receipt-download-feedback"
                          className="mt-2.5 text-center text-[11.5px] font-semibold text-emerald-300"
                        >
                          {downloadFeedback}
                        </p>
                      )}

                      {receiptAssets?.pngDataUrl && (
                        <button
                          type="button"
                          onClick={() => setReceiptModalOpen(true)}
                          className="mt-3 block w-full overflow-hidden rounded-xl border border-white/15 bg-white/5 p-2 text-left transition-colors hover:border-[#D4AF37]/50"
                        >
                          <p className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold text-[#E5C158]">
                            <span>
                              {lang === 'bn'
                                ? 'অফিশিয়াল A4 রিসিপ্ট শিট (বড় করে দেখতে ক্লিক করুন)'
                                : 'Official A4 Receipt Sheet (Click to Expand or Print)'}
                            </span>
                            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </p>
                          <img
                            src={receiptAssets.pngDataUrl}
                            alt={receipt.orderId}
                            className="mx-auto max-h-64 w-auto rounded-lg border border-white/10 bg-white object-contain"
                          />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setReceipt(null);
                          if (!hasSelectedService) {
                            setSelectedPackageId(null);
                          }
                        }}
                        className="mt-3 w-full py-2 text-center text-xs font-semibold text-[#C7C2B6] underline-offset-4 hover:text-[#E5C158] hover:underline"
                      >
                        {lang === 'bn'
                          ? 'নতুন আরেকটি সার্ভিস অর্ডার বা রিসিপ্ট বন্ধ করুন'
                          : 'Place another booking or close receipt'}
                      </button>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Work Reference Case Inspection Modal */}
      <AnimatePresence>
        {inspectedRef && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090D]/75 p-4 backdrop-blur-sm"
            onClick={() => setInspectedRef(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={inspectedRef.title[lang]}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#FAF8F3] text-[#111318] shadow-2xl dark:bg-[#0E1117] dark:text-[#F6F3EC]"
            >
              <div className="relative h-56 w-full overflow-hidden bg-[#0B0D12] sm:h-72">
                {inspectedRef.videoUrl ? (
                  <video
                    controls
                    autoPlay
                    playsInline
                    poster={resolvePublicAssetUrl(inspectedRef.imageUrl)}
                    src={resolvePublicAssetUrl(inspectedRef.videoUrl)}
                    aria-label={inspectedRef.title[lang]}
                    className="h-full w-full bg-black object-contain"
                  />
                ) : (
                  <img
                    src={resolvePublicAssetUrl(inspectedRef.imageUrl)}
                    alt={inspectedRef.title[lang]}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setInspectedRef(null)}
                  aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                  className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#07090D]/80 text-white hover:bg-[#07090D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                  {inspectedRef.clientContext[lang]} · {inspectedRef.turnaround[lang]}
                </p>
                <h4 className="font-editorial mt-1.5 text-lg font-bold leading-snug sm:text-xl">
                  {inspectedRef.title[lang]}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-[#454954] sm:text-sm dark:text-[#BEB9AE]">
                  {inspectedRef.summary[lang]}
                </p>

                <div className="mt-3.5 rounded-xl border border-[#DFD8CA] bg-white p-3.5 dark:border-[#242A36] dark:bg-[#131720]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7322] dark:text-[#E5C158]">
                    {lang === 'bn' ? 'অন্তর্ভুক্ত ডেলিভারেবলসমূহ' : 'Deliverables Included'}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs font-medium sm:text-sm">
                    {inspectedRef.deliverables[lang].map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
                  {inspectedRef.outcome[lang]}
                </div>

                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={() => handleSelectPackageForBooking(inspectedRef.linkedPackageId)}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B0D12] px-5 py-2.5 text-xs font-bold text-[#F6F3EC] hover:bg-[#1A202C] dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D]"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'এই সার্ভিসের প্যাকেজ অর্ডার করুন'
                        : 'Book Similar Package Now'}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Official A4 Receipt Preview, Print & Download Modal */}
      <ReceiptPreviewModal
        isOpen={receiptModalOpen}
        receipt={receipt}
        assets={receiptAssets}
        lang={lang}
        data={data}
        whatsAppHref={whatsAppReceiptHref}
        onClose={() => setReceiptModalOpen(false)}
      />
    </section>
  );
}
