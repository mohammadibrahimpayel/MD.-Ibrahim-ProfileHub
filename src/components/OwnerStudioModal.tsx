import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_PORTFOLIO_DATA,
  type Language,
  type PortfolioData,
} from '../data/portfolioData';
import {
  copyTextToClipboard,
  triggerBlobUrlDownload,
  verifyOwnerPasscode,
} from '../utils/portfolioLogic';
import {
  buildClientFinalReceiptWhatsAppUrl,
  buildServiceOrderReceiptAssets,
  confirmServiceOrderReceiptPayment,
  downloadServiceOrderPdf,
  formatBdt,
  type ServiceOrderReceipt,
  type ServiceOrderReceiptAssets,
} from '../utils/serviceBookingLogic';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';

const STORAGE_ORDERS_KEY = 'ibrahim_service_orders_v1';

interface OwnerStudioModalProps {
  isOpen: boolean;
  lang: Language;
  data: PortfolioData;
  onClose: () => void;
  onSave: (nextData: PortfolioData, passcode: string) => Promise<void>;
  onReset: (passcode: string) => Promise<void>;
}

export function OwnerStudioModal({
  isOpen,
  lang,
  data,
  onClose,
  onSave,
  onReset,
}: OwnerStudioModalProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [unlockedPasscode, setUnlockedPasscode] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [draft, setDraft] = useState<PortfolioData>(data);
  const [statusMessage, setStatusMessage] = useState('');
  const [newPhotoTitleEn, setNewPhotoTitleEn] = useState('');
  const [newPhotoTitleBn, setNewPhotoTitleBn] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [savedOrders, setSavedOrders] = useState<ServiceOrderReceipt[]>([]);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [previewOrder, setPreviewOrder] = useState<ServiceOrderReceipt | null>(null);
  const [previewAssets, setPreviewAssets] = useState<ServiceOrderReceiptAssets | null>(null);
  const previewBlobUrlsRef = useRef<string[]>([]);

  const revokePreviewUrls = (urls: string[]) => {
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
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ServiceOrderReceipt[];
        if (Array.isArray(parsed)) setSavedOrders(parsed);
      }
    } catch {
      // Ignore storage errors
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewOrder) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, previewOrder]);

  useEffect(() => {
    return () => {
      for (const u of previewBlobUrlsRef.current) {
        try {
          if (u.startsWith('blob:')) URL.revokeObjectURL(u);
        } catch {
          // Ignore unmount revoke failures
        }
      }
    };
  }, []);

  if (!isOpen) return null;

  const persistOrdersAndSync = (updated: ServiceOrderReceipt[]) => {
    setSavedOrders(updated);
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('ibrahim-orders-updated'));
    } catch {
      // Ignore storage errors
    }
  };

  const prepareOrderPreview = async (order: ServiceOrderReceipt) => {
    setPreviewOrder(order);
    setBusyOrderId(order.orderId);
    const assets = await buildServiceOrderReceiptAssets(order, lang, data);
    setBusyOrderId(null);
    if (previewBlobUrlsRef.current.length > 0) {
      revokePreviewUrls(previewBlobUrlsRef.current);
    }
    const nextUrls: string[] = [];
    if (assets?.pdfUrl) nextUrls.push(assets.pdfUrl);
    if (assets?.pngUrl?.startsWith('blob:')) nextUrls.push(assets.pngUrl);
    previewBlobUrlsRef.current = nextUrls;
    setPreviewAssets(assets);
  };

  const handleConfirmOrderPayment = async (order: ServiceOrderReceipt) => {
    setBusyOrderId(order.orderId);
    const finalReceipt = confirmServiceOrderReceiptPayment(order, lang, data);
    const updated = savedOrders.map((o) =>
      o.orderId === order.orderId ? finalReceipt : o
    );
    persistOrdersAndSync(updated);
    setOrderFeedback(
      lang === 'bn'
        ? `${finalReceipt.orderId} পেমেন্ট গ্রহণ নিশ্চিত হয়েছে — নিচ থেকে WhatsApp, PDF বা PNG পাঠান।`
        : `${finalReceipt.orderId} marked PAYMENT RECEIVED — Final PDF, PNG, Preview & WhatsApp dispatch ready.`
    );
    await prepareOrderPreview(finalReceipt);
  };

  const handleDownloadOrderPdf = async (order: ServiceOrderReceipt) => {
    setBusyOrderId(order.orderId);
    const ok = await downloadServiceOrderPdf(order, lang, data);
    setBusyOrderId(null);
    setOrderFeedback(
      ok
        ? lang === 'bn'
          ? `${order.orderId} অফিশিয়াল PDF ডাউনলোড শুরু হয়েছে।`
          : `Official PDF download started for ${order.orderId}.`
        : lang === 'bn'
          ? 'ডাউনলোড ব্লক হলে Preview & Print ব্যবহার করে Save as PDF করুন।'
          : 'Browser blocked auto-download — click Preview & Print to Save as PDF.'
    );
  };

  const handleDownloadOrderPng = async (order: ServiceOrderReceipt) => {
    setBusyOrderId(order.orderId);
    const assets = await buildServiceOrderReceiptAssets(order, lang, data);
    setBusyOrderId(null);
    if (!assets) {
      setOrderFeedback(
        lang === 'bn' ? 'রিসিপ্ট ইমেজ তৈরি করা যায়নি।' : 'Could not render receipt image.'
      );
      return;
    }
    const ok =
      triggerBlobUrlDownload(assets.pngUrl, assets.pngFilename) ||
      triggerBlobUrlDownload(assets.pngDataUrl, assets.pngFilename);
    window.setTimeout(() => {
      if (assets.pdfUrl) URL.revokeObjectURL(assets.pdfUrl);
      if (assets.pngUrl.startsWith('blob:')) URL.revokeObjectURL(assets.pngUrl);
    }, 30000);
    setOrderFeedback(
      ok
        ? lang === 'bn'
          ? `${assets.pngFilename} সেভ হয়েছে।`
          : `Saved ${assets.pngFilename}.`
        : lang === 'bn'
          ? 'Preview ওপেন করে ইমেজ সেভ বা প্রিন্ট করুন।'
          : 'Open Preview to save or print receipt.'
    );
  };

  const handleCopyOrderText = async (order: ServiceOrderReceipt) => {
    const ok = await copyTextToClipboard(order.whatsappText);
    if (ok) {
      setCopiedOrderId(order.orderId);
      setOrderFeedback(
        lang === 'bn'
          ? `${order.orderId} রিসিপ্ট টেক্সট কপি হয়েছে।`
          : `Receipt details copied for ${order.orderId}.`
      );
      setTimeout(() => setCopiedOrderId(null), 2000);
    } else {
      setOrderFeedback(
        lang === 'bn'
          ? 'ক্লিপবোর্ড কপি অনুমোদিত নয়।'
          : 'Clipboard access blocked by browser.'
      );
    }
  };

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (verifyOwnerPasscode(passcodeInput)) {
      setUnlockedPasscode(passcodeInput.trim());
      setDraft(data);
      setAuthError('');
    } else {
      setAuthError(
        lang === 'bn'
          ? 'পাসকোড সঠিক নয়। শুধুমাত্র ওনার এক্সেস করতে পারবেন।'
          : 'Incorrect passcode. Only the portfolio owner can unlock customization.'
      );
    }
  };

  const handlePortraitFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          profile: { ...prev.profile, portraitUrl: reader.result as string },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddGalleryPhoto = () => {
    if (!newPhotoUrl.trim() || !newPhotoTitleEn.trim()) return;
    const item = {
      id: `gal-${Date.now()}`,
      category: 'setup' as const,
      imageUrl: newPhotoUrl.trim(),
      title: {
        en: newPhotoTitleEn.trim(),
        bn: newPhotoTitleBn.trim() || newPhotoTitleEn.trim(),
      },
      subtitle: { en: 'Custom Showcase', bn: 'কাস্টম গ্যালারি' },
      description: {
        en: 'Added directly via Owner Studio.',
        bn: 'ওনার স্টুডিও থেকে যুক্ত করা হয়েছে।',
      },
      dateLabel: { en: 'Portfolio Update', bn: 'পোর্টফোলিও আপডেট' },
      aspect: 'standard' as const,
    };
    setDraft((prev) => ({ ...prev, gallery: [...prev.gallery, item] }));
    setNewPhotoTitleEn('');
    setNewPhotoTitleBn('');
    setNewPhotoUrl('');
  };

  const handleSaveAll = async () => {
    if (!unlockedPasscode) return;
    await onSave(draft, unlockedPasscode);
    setStatusMessage(
      lang === 'bn'
        ? 'সব পরিবর্তন সফলভাবে সেভ হয়েছে।'
        : 'All customizations saved successfully.'
    );
    setTimeout(() => setStatusMessage(''), 2500);
  };

  const handleResetAll = async () => {
    if (!unlockedPasscode) return;
    await onReset(unlockedPasscode);
    setStatusMessage(
      lang === 'bn'
        ? 'ডিফল্ট তথ্য পুনরুদ্ধার করা হয়েছে।'
        : 'Restored to default portfolio settings.'
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner Studio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {lang === 'bn'
                ? 'ওনার কাস্টমাইজেশন স্টুডিও'
                : 'Owner Customization Studio'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Owner Studio"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!unlockedPasscode ? (
          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {lang === 'bn'
                ? 'গ্রাহক বা ভিজিটররা এই প্যানেল পরিবর্তন করতে পারবেন না। শুধুমাত্র ওনার পাসকোড দিয়ে লগইন করে টেক্সট ও ছবি আপডেট করতে পারবেন।'
                : 'Visitors cannot modify this portfolio. Enter your owner passcode to edit texts, profile photo, or gallery images.'}
            </p>
            <div>
              <label
                htmlFor="owner-passcode"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {lang === 'bn' ? 'ওনার পাসকোড' : 'Owner Passcode'}
              </label>
              <input
                id="owner-passcode"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              {authError && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {lang === 'bn' ? 'স্টুডিও আনলক করুন' : 'Unlock Owner Studio'}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Hero Headline (English)
                </label>
                <input
                  type="text"
                  value={draft.profile.heroHeadline.en}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        heroHeadline: {
                          ...prev.profile.heroHeadline,
                          en: e.target.value,
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Hero Headline (বাংলা)
                </label>
                <input
                  type="text"
                  value={draft.profile.heroHeadline.bn}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        heroHeadline: {
                          ...prev.profile.heroHeadline,
                          bn: e.target.value,
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  About Bio (English)
                </label>
                <textarea
                  rows={3}
                  value={draft.profile.aboutSummary.en}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        aboutSummary: {
                          ...prev.profile.aboutSummary,
                          en: e.target.value,
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  About Bio (বাংলা)
                </label>
                <textarea
                  rows={3}
                  value={draft.profile.aboutSummary.bn}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        aboutSummary: {
                          ...prev.profile.aboutSummary,
                          bn: e.target.value,
                        },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Profile Portrait Replacement */}
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Profile Portrait Photo
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={draft.profile.portraitUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, portraitUrl: e.target.value },
                    }))
                  }
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePortraitFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Social Links Editor */}
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Social & Profile URLs
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    LinkedIn URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.linkedin}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, linkedin: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    Facebook Profile URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.facebook}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, facebook: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    Personal Official Facebook Page URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.facebookPersonalPage ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, facebookPersonalPage: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    RNI Graphics Official Facebook Page URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.facebookRniGraphicsPage ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, facebookRniGraphicsPage: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    Official YouTube Channel URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.youtubeChannel ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, youtubeChannel: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    Instagram URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.instagram}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, instagram: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    Behance URL
                  </label>
                  <input
                    type="text"
                    value={draft.contact.behance}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, behance: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
              </div>
            </div>

            {/* Gallery Manager */}
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Gallery Photos ({draft.gallery.length})
              </p>
              <div className="mt-3 space-y-2">
                {draft.gallery.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs dark:border-zinc-800"
                  >
                    <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {item.title[lang]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          gallery: prev.gallery.filter((g) => g.id !== item.id),
                        }))
                      }
                      aria-label={`Remove ${item.title[lang]}`}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Title (EN)"
                  value={newPhotoTitleEn}
                  onChange={(e) => setNewPhotoTitleEn(e.target.value)}
                  className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
                <input
                  type="text"
                  placeholder="শিরোনাম (বাংলা)"
                  value={newPhotoTitleBn}
                  onChange={(e) => setNewPhotoTitleBn(e.target.value)}
                  className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Image URL"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddGalleryPhoto}
                    aria-label="Add gallery photo"
                    className="inline-flex shrink-0 items-center justify-center rounded-lg bg-zinc-900 px-3 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Pending Orders & Final Payment Received Receipt Issuer */}
            <div className="rounded-xl border border-amber-300/60 bg-amber-50/40 p-4 dark:border-amber-700/40 dark:bg-amber-950/20">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {lang === 'bn'
                  ? `অর্ডার পেমেন্ট যাচাই ও চূড়ান্ত WhatsApp রিসিপ্ট (${savedOrders.length})`
                  : `Order Payment Verification & Final WhatsApp Receipt (${savedOrders.length})`}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                {lang === 'bn'
                  ? 'টাকা গ্রহণ নিশ্চিত হলে পেমেন্ট কনফার্ম করুন এবং ক্লায়েন্টের WhatsApp-এ ফাইনাল পেমেন্ট রিসিপ্ট, PDF ও ইমেজ পাঠান।'
                  : 'Once you receive payment on 01752736311, confirm below to issue the Final Payment Received A4 Receipt, PDF, PNG & WhatsApp link.'}
              </p>

              {orderFeedback && (
                <p
                  role="status"
                  className="mt-2.5 rounded-lg border border-emerald-500/35 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  {orderFeedback}
                </p>
              )}

              {savedOrders.length === 0 ? (
                <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {lang === 'bn'
                    ? 'এই ব্রাউজারে এখনো কোনো পেন্ডিং অর্ডার জমা হয়নি।'
                    : 'No client orders saved on this browser yet.'}
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {savedOrders.map((order) => {
                    const isPaid = order.paymentStatus === 'received';
                    const isBusy = busyOrderId === order.orderId;
                    const clientWaUrl = buildClientFinalReceiptWhatsAppUrl(order);
                    return (
                      <div
                        key={order.orderId}
                        data-testid={`owner-order-card-${order.orderId}`}
                        className="rounded-lg border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                            {order.orderId} · {order.clientName} ({order.clientPhone})
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {isPaid ? 'PAYMENT RECEIVED' : 'PENDING'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                          {order.packageTitle} · Advance: {formatBdt(order.advanceBdt)} · TrxID: {order.transactionId} · {order.verificationCode}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {!isPaid ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`confirm-order-btn-${order.orderId}`}
                              onClick={() => void handleConfirmOrderPayment(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {lang === 'bn'
                                  ? 'পেমেন্ট গ্রহণ নিশ্চিত করুন'
                                  : 'Confirm Payment Received'}
                              </span>
                            </button>
                          ) : (
                            <a
                              href={clientWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`send-final-wa-btn-${order.orderId}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {lang === 'bn'
                                  ? 'WhatsApp-এ ফাইনাল রিসিপ্ট পাঠান'
                                  : 'Send Final Receipt on WhatsApp'}
                              </span>
                            </a>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`preview-order-btn-${order.orderId}`}
                            onClick={() => void prepareOrderPreview(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-950/50"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>{lang === 'bn' ? 'প্রিভিউ / প্রিন্ট' : 'Preview & Print'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDownloadOrderPdf(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span>PDF</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDownloadOrderPng(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            <ImageIcon className="h-3 w-3" aria-hidden="true" />
                            <span>PNG</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleCopyOrderText(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            {copiedOrderId === order.orderId ? (
                              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{copiedOrderId === order.orderId ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {statusMessage && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {statusMessage}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Defaults
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>

      <ReceiptPreviewModal
        isOpen={Boolean(previewOrder)}
        receipt={previewOrder}
        assets={previewAssets}
        lang={lang}
        data={data}
        whatsAppHref={
          previewOrder ? buildClientFinalReceiptWhatsAppUrl(previewOrder) : '#'
        }
        whatsAppLabel={
          previewOrder?.paymentStatus === 'received'
            ? lang === 'bn'
              ? 'ক্লায়েন্টের WhatsApp-এ ফাইনাল রিসিপ্ট পাঠান'
              : 'Send Final Receipt to Client WhatsApp'
            : lang === 'bn'
              ? 'ক্লায়েন্টকে WhatsApp-এ মেসেজ দিন'
              : 'Message Client on WhatsApp'
        }
        onClose={() => {
          setPreviewOrder(null);
          setPreviewAssets(null);
        }}
      />
    </div>
  );
}
