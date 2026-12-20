import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, HelpCircle } from 'lucide-react';
import type { FaqCategory, FaqItem, Language } from '../data/portfolioData';
import { filterFaqItems } from '../utils/portfolioLogic';

interface FAQSectionProps {
  lang: Language;
  faqs: FaqItem[];
  onAskQuestion: () => void;
}

export function FAQSection({ lang, faqs, onAskQuestion }: FAQSectionProps) {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>('all');
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  const tabs: Array<{ id: FaqCategory; label: string }> = [
    { id: 'all', label: lang === 'bn' ? 'সব প্রশ্ন' : 'All Questions' },
    { id: 'it-web', label: lang === 'bn' ? 'আইটি ও ওয়েব' : 'IT & Web' },
    { id: 'agency-design', label: lang === 'bn' ? 'ডিজাইন ও পেজ' : 'Design & E-Commerce' },
    { id: 'hiring', label: lang === 'bn' ? 'নিয়োগ ও প্রক্রিয়া' : 'Hiring & Process' },
  ];

  const visibleFaqs = filterFaqItems(faqs, activeCategory);

  return (
    <section
      id="faq"
      className="no-print scroll-mt-20 border-b border-[#E3DDD1] py-12 sm:py-20 lg:py-24 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        <div className="grid grid-cols-1 gap-7 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Column */}
          <motion.div
            initial={{ opacity: 0.94, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="lg:sticky lg:top-24">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
                {lang === 'bn'
                  ? 'সাধারণ জিজ্ঞাসা ও সমাধান'
                  : 'IT Support & Service FAQ'}
              </p>
              <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
                {lang === 'bn'
                  ? 'আইটি সাপোর্ট, সার্ভিস ও নিয়োগ নিয়ে সাধারণ প্রশ্নোত্তর'
                  : 'Clear Answers on IT Support, Agency Workflow & Hiring'}
              </h2>
              <p className="mt-3 text-[13.5px] leading-relaxed text-[#575A63] sm:mt-4 sm:text-sm dark:text-[#A4A8B4]">
                {lang === 'bn'
                  ? 'প্রজেক্ট ডেলিভারি সময়, ই-কমার্স পেজ মডারেশন, অফিস সাপোর্ট এবং ২৪/৭ যোগাযোগ সংক্রান্ত গুরুত্বপূর্ণ তথ্য এখানে সাজানো হয়েছে।'
                  : 'Quick answers regarding turnaround times, e-commerce page operations, website prototyping, Chattogram & remote availability, and 24/7 support.'}
              </p>

              {/* Category Filter Tabs */}
              <div
                role="tablist"
                aria-label={lang === 'bn' ? 'প্রশ্নোত্তর বিভাগ' : 'FAQ categories'}
                className="no-scrollbar mt-5 flex flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-[#DFD8CA] bg-[#EFECE3] p-1 sm:mt-6 sm:flex-wrap dark:border-[#242A36] dark:bg-[#0E1117]"
              >
                {tabs.map((tab) => {
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => {
                        setActiveCategory(tab.id);
                        const nextList = filterFaqItems(faqs, tab.id);
                        if (
                          nextList.length > 0 &&
                          !nextList.some((f) => f.id === openId)
                        ) {
                          setOpenId(nextList[0].id);
                        }
                      }}
                      className={`relative min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150 sm:min-h-0 ${
                        active
                          ? 'text-[#F6F3EC] dark:text-[#07090D]'
                          : 'text-[#575A63] hover:text-[#111318] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="faq-tab-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#0B0D12] dark:bg-[#E5C158]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] p-5 shadow-2xs dark:border-[#242A36] dark:bg-[#0E1117]">
                <div className="flex items-start gap-3">
                  <HelpCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7322] dark:text-[#E5C158]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#111318] dark:text-[#F6F3EC]">
                      {lang === 'bn'
                        ? 'আপনার নির্দিষ্ট কোনো প্রশ্ন রয়েছে?'
                        : 'Have a specific role or IT requirement?'}
                    </p>
                    <p className="mt-1 text-xs text-[#575A63] dark:text-[#A4A8B4]">
                      {lang === 'bn'
                        ? "সরাসরি মিটিং সিডিউল করুন অথবা নিচের ডানদিকের Ibrahim's Instant Desk-এ জিজ্ঞাসা করুন।"
                        : "Schedule a direct call or ask via Ibrahim's Instant Desk anytime."}
                    </p>
                    <button
                      type="button"
                      onClick={onAskQuestion}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E7322] transition-colors hover:text-[#7D5915] dark:text-[#E5C158] dark:hover:text-[#F3D88B]"
                    >
                      <span>
                        {lang === 'bn'
                          ? 'সরাসরি যোগাযোগ সেকশনে যান'
                          : 'Go to Contact & Scheduler'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Accordion Column */}
          <motion.div
            initial={{ opacity: 0.94, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="divide-y divide-[#EDE8DE] overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] shadow-2xs dark:divide-[#1E232E] dark:border-[#242A36] dark:bg-[#0E1117]">
              {visibleFaqs.map((item) => {
                const isOpen = openId === item.id;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div key={item.id} className="transition-colors hover:bg-[#FAF8F3] dark:hover:bg-[#131720]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="flex min-h-[56px] w-full items-start justify-between gap-4 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B8862D] sm:px-6 sm:py-5"
                    >
                      <span className="font-editorial text-sm font-bold leading-snug text-[#111318] sm:text-base dark:text-[#F6F3EC]">
                        {item.question[lang]}
                      </span>
                      <ChevronDown
                        className={`mt-0.5 h-4 w-4 shrink-0 text-[#7B766C] transition-transform duration-200 dark:text-[#989CA8] ${
                          isOpen ? 'rotate-180 text-[#9E7322] dark:text-[#E5C158]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-4 text-[13.5px] leading-relaxed text-[#575A63] sm:px-6 sm:pb-5 sm:text-sm dark:text-[#B8BCC8]">
                            {item.answer[lang]}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
