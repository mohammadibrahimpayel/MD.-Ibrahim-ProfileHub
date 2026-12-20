import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  MessageCircle,
  Printer,
  Share2,
  ShieldCheck,
  Clock,
  X,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import { copyTextToClipboard, triggerBlobUrlDownload } from '../utils/portfolioLogic';
import {
  buildServiceOrderReceiptAssets,
  downloadServiceOrderHtmlFallback,
  downloadServiceOrderPdf,
  formatBdt,
  getPaymentChannelById,
  type ServiceOrderReceipt,
  type ServiceOrderReceiptAssets,
} from '../utils/serviceBookingLogic';

interface ReceiptPreviewModalProps {
  isOpen: boolean;
  receipt: ServiceOrderReceipt | null;
  assets: ServiceOrderReceiptAssets | null;
  lang: Language;
  data: PortfolioData;
  whatsAppHref: string;
  whatsAppLabel?: string;
  onClose: () => void;
}

function OfficialReceiptHtmlSheet({
  receipt,
  lang,
  data,
  isPrintMode = false,
}: {
  receipt: ServiceOrderReceipt;
  lang: Language;
  data: PortfolioData;
  isPrintMode?: boolean;
}) {
  const isReceived = receipt.paymentStatus === 'received';
  const channel = getPaymentChannelById(receipt.paymentMethod);

  return (
    <div
      data-testid={isPrintMode ? undefined : 'receipt-html-preview-sheet'}
      className={`${
        isPrintMode ? 'html-receipt-sheet ' : ''
      }mx-auto w-full max-w-[680px] overflow-hidden rounded-xl border-2 border-[#C9A24D] bg-white text-[#0B0D12] shadow-xl`}
    >
      {/* Header Band */}
      <div className="border-b-4 border-[#D4AF37] bg-[#0B0D12] px-6 py-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p
              className={`font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] ${
                isReceived ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {isReceived
                ? 'FINAL OFFICIAL RECEIPT · PAYMENT RECEIVED'
                : 'ORDER BOOKING · PAYMENT PENDING VERIFICATION'}
            </p>
            <h3 className="font-editorial mt-1 text-2xl font-bold text-white">
              {data.profile.brandTitle[lang]}
            </h3>
            <p className="mt-0.5 text-xs text-[#C7C2B6]">
              {data.profile.name[lang]} · RNI Graphics · {data.contact.whatsappPrimary}
            </p>
          </div>
          <div className="font-mono text-left sm:text-right">
            <p className="text-sm font-bold text-[#E5C158]">{receipt.orderId}</p>
            <p
              className={`mt-0.5 text-xs font-bold ${
                isReceived ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {receipt.verificationCode} · {isReceived ? 'RECEIVED' : 'PENDING'}
            </p>
            <p className="mt-1 text-[11px] text-[#C7C2B6]">{receipt.issuedAt}</p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5 p-6">
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs font-bold ${
            isReceived
              ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
              : 'border-amber-500 bg-amber-50 text-amber-900'
          }`}
        >
          {isReceived
            ? lang === 'bn'
              ? 'স্ট্যাটাস: পেমেন্ট গ্রহণ ও যাচাই সম্পন্ন (PAYMENT RECEIVED)'
              : 'STATUS: PAYMENT RECEIVED & VERIFIED — THANK YOU'
            : lang === 'bn'
              ? 'স্ট্যাটাস: পেমেন্ট পেন্ডিং (PENDING) — 01752736311 যাচাই শেষে WhatsApp-এ ফাইনাল রিসিপ্ট পাঠানো হবে'
              : 'STATUS: PAYMENT PENDING — Final Receipt will be sent via WhatsApp once verified on 01752736311'}
        </div>

        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E7322]">
            CLIENT & ORDER SUMMARY
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'ক্লায়েন্টের নাম' : 'Client Name'}
              </p>
              <p className="text-sm font-bold text-[#0B0D12]">{receipt.clientName}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'ফোন / WhatsApp' : 'Phone / WhatsApp'}
              </p>
              <p className="font-mono text-sm font-bold text-[#0B0D12]">{receipt.clientPhone}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'প্রতিষ্ঠান' : 'Organization'}
              </p>
              <p className="text-sm font-bold text-[#0B0D12]">{receipt.organization}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'প্রত্যাশিত সময়' : 'Target Timeline'}
              </p>
              <p className="text-sm font-bold text-[#0B0D12]">{receipt.deadlineNote}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#EDE8DD] pt-4">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E7322]">
            SELECTED SERVICE & SCOPE
          </p>
          <p className="mt-1.5 text-base font-bold text-[#0B0D12]">{receipt.packageTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#4A4E58]">{receipt.packageSummary}</p>
        </div>

        <div className="rounded-xl border-2 border-[#D4AF37] bg-[#0B0D12] p-4 text-white">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#E5C158]">
            {isReceived ? 'CONFIRMED PAYMENT LEDGER' : 'BOOKING & PENDING ADVANCE LEDGER'}
          </p>
          <div className="mt-3 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="text-[#C7C2B6]">
                {lang === 'bn' ? 'মোট প্যাকেজ মূল্য' : 'Total Order Quote'}
              </span>
              <span className="font-mono font-bold text-white">{formatBdt(receipt.totalBdt)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="text-[#C7C2B6]">
                {isReceived
                  ? lang === 'bn'
                    ? 'গৃহীত অগ্রিম (Received)'
                    : 'Advance Received'
                  : lang === 'bn'
                    ? 'দাবিকৃত অগ্রিম (Pending)'
                    : 'Claimed Advance (Pending)'}
              </span>
              <span
                className={`font-mono font-bold ${
                  isReceived ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {formatBdt(receipt.advanceBdt)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#C7C2B6]">
                {lang === 'bn' ? 'বাকি প্রাপ্য (ডেলিভারি শেষে)' : 'Balance Due on Delivery'}
              </span>
              <span className="font-mono font-bold text-[#E5C158]">{formatBdt(receipt.dueBdt)}</span>
            </div>
          </div>
        </div>

        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E7322]">
            {isReceived
              ? 'VERIFIED PAYMENT DETAILS'
              : 'SUBMITTED SEND MONEY REFERENCE (PENDING VERIFICATION)'}
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Channel'}
              </p>
              <p className="text-sm font-bold text-[#0B0D12]">{channel.shortLabel[lang]}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'প্রাপক একাউন্ট নম্বর' : 'Recipient Account'}
              </p>
              <p className="font-mono text-sm font-bold text-[#0B0D12]">{receipt.paymentAccount}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn'
                  ? `সেন্ডার নম্বর (শেষ ৪: ${receipt.senderLast4})`
                  : `Sender (Last 4: ${receipt.senderLast4})`}
              </p>
              <p className="font-mono text-sm font-bold text-[#0B0D12]">{receipt.senderNumber}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#6A6E78]">
                {lang === 'bn' ? 'TrxID / ট্রানজেকশন নম্বর' : 'Transaction ID (TrxID)'}
              </p>
              <p className="font-mono text-sm font-bold text-[#0B0D12]">{receipt.transactionId}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDE8DD] pt-4 text-xs text-[#555964]">
          <div>
            <p className="font-editorial text-lg font-bold italic text-[#9E7322]">Md. Ibrahim</p>
            <p>
              Founder, RNI Graphics · {data.contact.whatsappPrimary} · {data.contact.email}
            </p>
          </div>
          <span className="font-mono rounded border border-[#DFD8CA] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-bold text-[#0B0D12]">
            {receipt.verificationCode}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ReceiptPreviewModal({
  isOpen,
  receipt,
  assets,
  lang,
  data,
  whatsAppHref,
  whatsAppLabel,
  onClose,
}: ReceiptPreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !receipt) return null;

  const isReceived = receipt.paymentStatus === 'received';

  const handleCopyText = async () => {
    const ok = await copyTextToClipboard(receipt.whatsappText);
    if (ok) {
      setCopied(true);
      setFeedback(
        lang === 'bn'
          ? 'অফিশিয়াল রিসিপ্টের সম্পূর্ণ তথ্য কপি হয়েছে।'
          : 'Full official receipt details copied to clipboard.'
      );
      setTimeout(() => setCopied(false), 2000);
    } else {
      setFeedback(
        lang === 'bn'
          ? 'কপি করা সম্ভব হয়নি — অনুগ্রহ করে প্রিন্ট বা ডাউনলোড ব্যবহার করুন।'
          : 'Unable to copy — please use Print or Download instead.'
      );
    }
  };

  const handlePrintReceipt = () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const body = document.body;
    body.classList.add('printing-receipt-mode');
    const cleanup = () => {
      body.classList.remove('printing-receipt-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setFeedback(
      lang === 'bn'
        ? 'প্রিন্ট / Save as PDF ডায়ালগ চালু হচ্ছে...'
        : 'Opening Print / Save as PDF dialog...'
    );
    setTimeout(() => {
      try {
        window.print();
      } catch {
        downloadServiceOrderHtmlFallback(receipt, lang, data);
      } finally {
        setTimeout(cleanup, 1200);
      }
    }, 60);
  };

  const handleFallbackDownloadPng = async () => {
    if (assets?.pngUrl || assets?.pngDataUrl) {
      triggerBlobUrlDownload(assets.pngUrl || assets.pngDataUrl, assets.pngFilename);
      setFeedback(
        lang === 'bn'
          ? `ইমেজ রিসিপ্ট সেভ হয়েছে (${assets.pngFilename})`
          : `Image receipt saved (${assets.pngFilename})`
      );
      return;
    }
    setBusy(true);
    const built = await buildServiceOrderReceiptAssets(receipt, lang, data);
    setBusy(false);
    if (built?.pngUrl || built?.pngDataUrl) {
      triggerBlobUrlDownload(built.pngUrl || built.pngDataUrl, built.pngFilename);
      setFeedback(
        lang === 'bn'
          ? `ইমেজ রিসিপ্ট সেভ হয়েছে (${built.pngFilename})`
          : `Image receipt saved (${built.pngFilename})`
      );
    } else {
      downloadServiceOrderHtmlFallback(receipt, lang, data);
      setFeedback(
        lang === 'bn'
          ? 'অফিশিয়াল প্রিন্টেবল রিসিপ্ট HTML ফাইল ডাউনলোড হয়েছে — প্রিন্ট/সেভ করুন।'
          : 'Printable Official Receipt HTML saved — open to print or save as PDF.'
      );
    }
  };

  const handleShareReceipt = async () => {
    if (!canShareFiles) {
      await handleCopyText();
      return;
    }
    try {
      if (assets?.pdfBlob && typeof File !== 'undefined' && navigator.canShare) {
        const pdfFile = new File([assets.pdfBlob], assets.filename, {
          type: 'application/pdf',
        });
        if (navigator.canShare({ files: [pdfFile] })) {
          await navigator.share({
            title: `${receipt.orderId} · ${receipt.packageTitle}`,
            text: receipt.whatsappText,
            files: [pdfFile],
          });
          return;
        }
      }
      await navigator.share({
        title: `${receipt.orderId} · ${receipt.packageTitle}`,
        text: receipt.whatsappText,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const printPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <div aria-hidden="true" className="print-receipt-portal hidden">
            {assets?.pngDataUrl ? (
              <img src={assets.pngDataUrl} alt={`${receipt.orderId} A4 Receipt`} />
            ) : (
              <OfficialReceiptHtmlSheet receipt={receipt} lang={lang} data={data} isPrintMode />
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {printPortal}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          lang === 'bn'
            ? `অফিশিয়াল রিসিপ্ট প্রিভিউ — ${receipt.orderId}`
            : `Official A4 Receipt Preview — ${receipt.orderId}`
        }
        data-testid="order-receipt-preview-modal"
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs sm:p-5"
        onClick={onClose}
      >
        <div
          className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#090B10] text-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-[2px] w-full bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />

          {/* Modal Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E232E] px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase ${
                    isReceived
                      ? 'bg-emerald-950/80 text-emerald-300 ring-1 ring-emerald-500/40'
                      : 'bg-amber-950/80 text-amber-300 ring-1 ring-amber-500/40'
                  }`}
                >
                  {isReceived ? (
                    <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isReceived ? 'PAYMENT RECEIVED' : 'PENDING VERIFICATION'}
                  </span>
                </span>
                <span className="font-mono-tabular text-xs font-bold text-[#E5C158]">
                  {receipt.orderId} · {receipt.verificationCode}
                </span>
              </div>
              <p className="font-editorial mt-1 truncate text-sm font-bold text-white sm:text-base">
                {receipt.packageTitle}
              </p>
            </div>

            <button
              type="button"
              data-testid="close-receipt-modal-btn"
              onClick={onClose}
              aria-label={lang === 'bn' ? 'রিসিপ্ট প্রিভিউ বন্ধ করুন' : 'Close Receipt Preview'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#242A36] text-[#DFD8CA] hover:bg-[#141822] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Modal Body: High-Res A4 PNG if ready, or instant HTML A4 Sheet (never blank or stuck loading) */}
          <div className="flex-1 overflow-y-auto bg-[#0D1017] p-3 sm:p-6">
            {assets?.pngDataUrl || assets?.pngUrl ? (
              <img
                src={assets.pngDataUrl || assets.pngUrl}
                alt={`${receipt.orderId} Official Payment Receipt`}
                className="mx-auto w-full max-w-[680px] rounded-xl border border-[#242A36] bg-white shadow-xl"
              />
            ) : (
              <OfficialReceiptHtmlSheet receipt={receipt} lang={lang} data={data} />
            )}
          </div>

          {/* Modal Footer Action Bar */}
          <div className="border-t border-[#1E232E] bg-[#0B0D12] px-4 py-3 sm:px-6">
            {feedback && (
              <p
                data-testid="modal-receipt-feedback"
                className="mb-2 text-center text-[11.5px] font-semibold text-emerald-300"
              >
                {feedback}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {assets?.pdfUrl ? (
                  <a
                    href={assets.pdfUrl}
                    download={assets.filename}
                    data-testid="modal-download-pdf-btn"
                    onClick={() =>
                      setFeedback(
                        lang === 'bn'
                          ? `PDF ডাউনলোড হয়েছে (${assets.filename})`
                          : `PDF download started (${assets.filename})`
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-3.5 py-2 text-xs font-bold text-[#07090D] hover:from-[#E5C158] hover:to-[#C9A24D]"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF'}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="modal-download-pdf-btn"
                    onClick={async () => {
                      setBusy(true);
                      const ok = await downloadServiceOrderPdf(receipt, lang, data, assets);
                      setBusy(false);
                      setFeedback(
                        ok
                          ? lang === 'bn'
                            ? 'অফিশিয়াল রিসিপ্ট ডাউনলোড শুরু হয়েছে।'
                            : 'Official receipt download started.'
                          : lang === 'bn'
                            ? 'ডাউনলোড ব্লক হলে "প্রিন্ট / PDF" বাটন থেকে Save as PDF করুন।'
                            : 'Tap "Print / Save PDF" to save an A4 PDF copy.'
                      );
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8862D] px-3.5 py-2 text-xs font-bold text-[#07090D] disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF'}</span>
                  </button>
                )}

                {assets?.pngUrl ? (
                  <a
                    href={assets.pngUrl}
                    download={assets.pngFilename}
                    data-testid="modal-download-png-btn"
                    onClick={() =>
                      setFeedback(
                        lang === 'bn'
                          ? `ইমেজ রিসিপ্ট সেভ হয়েছে (${assets.pngFilename})`
                          : `Image receipt saved (${assets.pngFilename})`
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#151923] px-3.5 py-2 text-xs font-bold text-[#E5C158] hover:bg-[#1E2432]"
                  >
                    <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'PNG সেভ' : 'Save PNG'}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="modal-download-png-btn"
                    onClick={() => void handleFallbackDownloadPng()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#151923] px-3.5 py-2 text-xs font-bold text-[#E5C158] hover:bg-[#1E2432] disabled:opacity-60"
                  >
                    <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'PNG সেভ' : 'Save PNG'}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="modal-print-receipt-btn"
                  onClick={handlePrintReceipt}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print / Save PDF'}</span>
                </button>

                <button
                  type="button"
                  data-testid="modal-copy-receipt-btn"
                  onClick={() => void handleCopyText()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? lang === 'bn'
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : lang === 'bn'
                        ? 'তথ্য কপি'
                        : 'Copy Receipt'}
                  </span>
                </button>

                {canShareFiles && (
                  <button
                    type="button"
                    onClick={() => void handleShareReceipt()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0 text-[#E5C158]" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
                  </button>
                )}
              </div>

              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {whatsAppLabel ??
                    (isReceived
                      ? lang === 'bn'
                        ? 'WhatsApp-এ ফাইনাল রিসিপ্ট'
                        : 'Final Receipt on WhatsApp'
                      : lang === 'bn'
                        ? 'WhatsApp-এ প্রুফ পাঠান'
                        : 'Send Proof to WhatsApp')}
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
