import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  CheckCircle2,
  MessageSquarePlus,
  Quote,
  Star,
  X,
} from 'lucide-react';
import type { Language, ReviewItem } from '../data/portfolioData';
import {
  computeInitials,
  validateReviewForm,
  type ReviewFormValues,
} from '../utils/portfolioLogic';

interface TestimonialsSectionProps {
  lang: Language;
  reviews: ReviewItem[];
  onAddReview: (review: ReviewItem) => void;
}

export function TestimonialsSection({
  lang,
  reviews,
  onAddReview,
}: TestimonialsSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [values, setValues] = useState<ReviewFormValues>({
    authorName: '',
    organization: '',
    serviceTag: 'E-Commerce & Page Moderation',
    rating: 5,
    quote: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof ReviewFormValues, string>>
  >({});

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length
        ).toFixed(1)
      : '5.0';

  const serviceOptions =
    lang === 'bn'
      ? [
          'ই-কমার্স ও পেজ মডারেশন',
          'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং',
          'প্রোমোশনাল ভিডিও এডিটিং',
          'ওয়েবসাইট ডিজাইন ও আইটি সাপোর্ট',
          'অফিস অ্যাডমিন ও হিসাব ব্যবস্থাপনা',
        ]
      : [
          'E-Commerce & Page Moderation',
          'Graphic Design & Branding',
          'Promotional Video Editing',
          'Website Design & IT Support',
          'Office Admin & Accounts Support',
        ];

  useEffect(() => {
    const enOptions = [
      'E-Commerce & Page Moderation',
      'Graphic Design & Branding',
      'Promotional Video Editing',
      'Website Design & IT Support',
      'Office Admin & Accounts Support',
    ];
    const bnOptions = [
      'ই-কমার্স ও পেজ মডারেশন',
      'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং',
      'প্রোমোশনাল ভিডিও এডিটিং',
      'ওয়েবসাইট ডিজাইন ও আইটি সাপোর্ট',
      'অফিস অ্যাডমিন ও হিসাব ব্যবস্থাপনা',
    ];
    setValues((prev) => {
      const idx = (lang === 'bn' ? enOptions : bnOptions).indexOf(prev.serviceTag);
      if (idx === -1) return prev;
      return {
        ...prev,
        serviceTag: (lang === 'bn' ? bnOptions : enOptions)[idx],
      };
    });
  }, [lang]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateReviewForm(values, lang);
    setErrors(res.errors);
    if (!res.valid) return;

    const cleanName = values.authorName.trim();
    const cleanOrg = values.organization.trim();
    const cleanQuote = values.quote.trim();

    const newReview: ReviewItem = {
      id: `rev-${Date.now()}`,
      authorName: { en: cleanName, bn: cleanName },
      authorRole: {
        en: 'Client Feedback',
        bn: 'গ্রাহক মতামত',
      },
      organization: { en: cleanOrg, bn: cleanOrg },
      initials: computeInitials(cleanName),
      serviceTag: { en: values.serviceTag, bn: values.serviceTag },
      rating: values.rating,
      dateLabel: { en: 'Just Added', bn: 'সদ্য যুক্ত' },
      quote: { en: cleanQuote, bn: cleanQuote },
      verifiedLabel: { en: 'Submitted Review', bn: 'জমা দেওয়া রিভিউ' },
    };

    onAddReview(newReview);
    setValues({
      authorName: '',
      organization: '',
      serviceTag: serviceOptions[0],
      rating: 5,
      quote: '',
    });
    setFormOpen(false);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 4500);
  };

  return (
    <section
      id="reviews"
      className="no-print scroll-mt-20 border-b border-[#E3DDD1] py-12 sm:py-20 lg:py-24 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="mb-7 flex flex-col justify-between gap-4 border-b border-[#E3DDD1] pb-6 sm:mb-11 sm:gap-6 sm:pb-9 lg:flex-row lg:items-end dark:border-[#1E232E]"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'গ্রাহক ও পার্টনারদের আস্থা'
                : 'Client & Partner Trust'}
            </p>
            <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'ক্লায়েন্ট, ব্যবসা ও এজেন্সি টিমের অভিজ্ঞতা'
                : 'Trusted by Businesses & Agency Collaborators'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start sm:gap-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-[#DFD8CA] bg-[#FFFFFF] px-4 py-2.5 shadow-2xs sm:gap-3 dark:border-[#242A36] dark:bg-[#0E1117]">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                ))}
              </div>
              <div className="text-xs">
                <span className="font-mono-tabular font-bold text-[#111318] dark:text-[#F6F3EC]">
                  {avgRating} / 5.0
                </span>
                <span className="mx-1.5 text-[#9B9589] dark:text-[#5E6473]">·</span>
                <span className="text-[#575A63] dark:text-[#A4A8B4]">
                  {lang === 'bn'
                    ? `${reviews.length}টি রিভিউ`
                    : `${reviews.length} Reviews`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              aria-expanded={formOpen}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#D7CFBE] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] sm:min-h-0 sm:py-2.5 dark:border-[#2A303D] dark:bg-[#0E1117] dark:text-[#F4F1EA] dark:hover:border-[#E5C158] dark:hover:text-[#E5C158]"
            >
              {formOpen ? (
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]" aria-hidden="true" />
              )}
              <span>
                {formOpen
                  ? lang === 'bn'
                    ? 'ফর্ম বন্ধ করুন'
                    : 'Close Form'
                  : lang === 'bn'
                    ? 'আপনার রিভিউ দিন'
                    : 'Submit Review'}
              </span>
            </button>
          </div>
        </motion.div>

        {submittedNotice && (
          <div className="mb-8 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'আপনার মূল্যবান রিভিউ সফলভাবে যুক্ত হয়েছে! কৃতজ্ঞতা।'
                : 'Thank you! Your review has been published to the client feedback board.'}
            </span>
          </div>
        )}

        <AnimatePresence>
          {formOpen && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSubmit}
              noValidate
              className="mb-10 rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] p-6 shadow-xs dark:border-[#242A36] dark:bg-[#0E1117]"
            >
              <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#E3DDD1] pb-4 dark:border-[#1E232E]">
                <div>
                  <h3 className="font-editorial text-lg font-bold text-[#111318] dark:text-[#F6F3EC]">
                    {lang === 'bn'
                      ? 'কাজের অভিজ্ঞতা শেয়ার করুন'
                      : 'Share Verified Project Feedback'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#575A63] dark:text-[#A4A8B4]">
                    {lang === 'bn'
                      ? 'আমাদের সাথে কাজ করার বাস্তব অভিজ্ঞতা এখানে লিখুন।'
                      : 'Leave honest feedback based on work delivered with Md. Ibrahim or RNI Graphics.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="review-name"
                    className="block text-xs font-medium text-[#343741] dark:text-[#D5D2CA]"
                  >
                    {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    value={values.authorName}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, authorName: e.target.value }))
                    }
                    placeholder={lang === 'bn' ? 'যেমন: আরিফুর রহমান' : 'e.g. Arifur Rahman'}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D7CFBE] bg-[#FAF8F3] px-3 py-2 text-base text-[#111318] focus:border-[#9E7322] focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#2A303D] dark:bg-[#07090D] dark:text-[#F4F1EA] dark:focus:border-[#D4AF37]"
                  />
                  {errors.authorName && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.authorName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="review-org"
                    className="block text-xs font-medium text-[#343741] dark:text-[#D5D2CA]"
                  >
                    {lang === 'bn' ? 'প্রতিষ্ঠান / পদবি *' : 'Company / Role *'}
                  </label>
                  <input
                    id="review-org"
                    type="text"
                    value={values.organization}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        organization: e.target.value,
                      }))
                    }
                    placeholder={
                      lang === 'bn' ? 'যেমন: চট্টগ্রাম অনলাইন শপ' : 'e.g. Apex Commerce BD'
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D7CFBE] bg-[#FAF8F3] px-3 py-2 text-base text-[#111318] focus:border-[#9E7322] focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#2A303D] dark:bg-[#07090D] dark:text-[#F4F1EA] dark:focus:border-[#D4AF37]"
                  />
                  {errors.organization && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.organization}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="review-service"
                    className="block text-xs font-medium text-[#343741] dark:text-[#D5D2CA]"
                  >
                    {lang === 'bn' ? 'গৃহীত সার্ভিস' : 'Service Category'}
                  </label>
                  <select
                    id="review-service"
                    value={values.serviceTag}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, serviceTag: e.target.value }))
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D7CFBE] bg-[#FAF8F3] px-3 py-2 text-base text-[#111318] focus:border-[#9E7322] focus:outline-none sm:min-h-0 sm:text-sm dark:border-[#2A303D] dark:bg-[#07090D] dark:text-[#F4F1EA] dark:focus:border-[#D4AF37]"
                  >
                    {serviceOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#343741] dark:text-[#D5D2CA]">
                    {lang === 'bn' ? 'রেটিং নির্বাচন' : 'Rating'}
                  </span>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setValues((prev) => ({ ...prev, rating: num }))}
                        aria-label={`${num} ${lang === 'bn' ? 'স্টার' : 'stars'}`}
                        className="rounded p-1.5 transition-transform hover:scale-110 sm:p-1"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            num <= values.rating
                              ? 'fill-[#D4AF37] text-[#D4AF37]'
                              : 'text-[#D7CFBE] dark:text-[#353B49]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="review-quote"
                  className="block text-xs font-medium text-[#343741] dark:text-[#D5D2CA]"
                >
                  {lang === 'bn' ? 'আপনার মতামত *' : 'Your Review *'}
                </label>
                <textarea
                  id="review-quote"
                  rows={2}
                  value={values.quote}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, quote: e.target.value }))
                  }
                  placeholder={
                    lang === 'bn'
                      ? 'কাজের মান, সময়ানুবর্তিতা ও যোগাযোগ সম্পর্কে লিখুন...'
                      : 'Share brief details about turnaround, quality, and communication...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#D7CFBE] bg-[#FAF8F3] px-3 py-2 text-base text-[#111318] focus:border-[#9E7322] focus:outline-none sm:text-sm dark:border-[#2A303D] dark:bg-[#07090D] dark:text-[#F4F1EA] dark:focus:border-[#D4AF37]"
                />
                {errors.quote && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.quote}
                  </p>
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0B0D12] px-5 py-2.5 text-sm font-semibold text-[#F6F3EC] transition-colors hover:bg-[#161B24] sm:min-h-0 sm:w-auto dark:border-[#E5C158]/50 dark:bg-[#D4AF37] dark:text-[#0B0D12] dark:hover:bg-[#E5C158]"
                >
                  {lang === 'bn' ? 'রিভিউ প্রকাশ করুন' : 'Publish Review'}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Reviews Responsive Editorial Grid (Clean 1-col mobile, 2-col tablet & desktop) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          {reviews.map((review, idx) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0.94, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.35,
                delay: (idx % 4) * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] p-5 transition-all duration-200 hover:border-[#9E7322]/55 hover:shadow-[0_18px_40px_-24px_rgba(17,19,24,0.16)] sm:p-7 dark:border-[#242A36] dark:bg-[#0E1117] dark:hover:border-[#D4AF37]/45"
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4">
                  <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= review.rating
                            ? 'fill-[#D4AF37] text-[#D4AF37]'
                            : 'text-[#DDD6C7] dark:text-[#2D3340]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="font-mono-tabular text-[11px] font-medium text-[#7B766C] dark:text-[#8E93A2]">
                    {review.dateLabel[lang]}
                  </span>
                </div>

                <div className="relative">
                  <Quote
                    className="mb-2 h-4 w-4 text-[#9E7322]/45 sm:h-5 sm:w-5 dark:text-[#E5C158]/40"
                    aria-hidden="true"
                  />
                  <p className="text-[13.5px] leading-relaxed text-[#2D313B] sm:text-[15px] dark:text-[#E2DFD7]">
                    “{review.quote[lang]}”
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EDE8DE] pt-4 sm:mt-6 dark:border-[#1E232E]">
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="font-editorial flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#0B0D12] text-xs font-bold text-[#E5C158]"
                  >
                    {review.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-editorial truncate text-sm font-bold text-[#111318] dark:text-[#F6F3EC]">
                        {review.authorName[lang]}
                      </h3>
                      <BadgeCheck
                        className="h-3.5 w-3.5 shrink-0 text-[#9E7322] dark:text-[#E5C158]"
                        aria-label={review.verifiedLabel[lang]}
                      />
                    </div>
                    <p className="truncate text-xs text-[#6B6F7A] dark:text-[#989CA8]">
                      {review.authorRole[lang]} · {review.organization[lang]}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-medium text-[#9E7322] dark:text-[#E5C158]">
                  · {review.serviceTag[lang]}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
