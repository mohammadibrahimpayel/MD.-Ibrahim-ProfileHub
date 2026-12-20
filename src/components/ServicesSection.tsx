import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Clapperboard,
  Code2,
  Cpu,
  ExternalLink,
  FileSpreadsheet,
  Palette,
  Play,
  ShoppingBag,
} from 'lucide-react';
import type { Language, ServiceItem } from '../data/portfolioData';
import { resolvePublicAssetUrl } from '../utils/portfolioLogic';
import {
  SERVICE_PROOF_PREVIEWS,
  type ServiceWorkCategory,
} from '../utils/serviceBookingLogic';

interface ServicesSectionProps {
  lang: Language;
  services: ServiceItem[];
  onSelectServiceTopic: (topicTitle: string) => void;
  onExplorePackages?: (category: ServiceWorkCategory) => void;
  onOpenCustomBuilder?: () => void;
}

const SERVICE_ICONS: Record<string, typeof ShoppingBag> = {
  'srv-ecommerce': ShoppingBag,
  'srv-branding': Palette,
  'srv-web': Code2,
  'srv-video': Clapperboard,
  'srv-admin': FileSpreadsheet,
  'srv-research': Cpu,
};

const SERVICE_TO_CATEGORY: Record<string, ServiceWorkCategory> = {
  'srv-ecommerce': 'ecommerce',
  'srv-branding': 'graphic',
  'srv-web': 'web',
  'srv-video': 'video',
  'srv-admin': 'all',
  'srv-research': 'web',
};

export function ServicesSection({
  lang,
  services,
  onSelectServiceTopic,
  onExplorePackages,
  onOpenCustomBuilder,
}: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="scroll-mt-20 border-b border-[#E3DDD1] py-12 sm:py-20 lg:py-24 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between gap-3 border-b border-[#E3DDD1] pb-6 sm:gap-5 sm:pb-9 md:flex-row md:items-end dark:border-[#1E232E]"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'ব্যক্তিগত দক্ষতা ও সরাসরি সেবা'
                : 'Personal Capabilities & Direct Delivery'}
            </p>
            <h2 className="font-editorial mt-2 max-w-2xl text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'যেসব কাজ আমি ব্যক্তিগতভাবে দক্ষতার সাথে প্রদান করি'
                : 'Services I Personally Deliver with Executive Precision'}
            </h2>
          </div>
          <div className="flex flex-col items-start gap-2.5 md:items-end">
            <p className="max-w-md text-xs leading-relaxed text-[#575A63] sm:text-sm md:text-right dark:text-[#A4A8B4]">
              {lang === 'bn'
                ? 'প্রতিটি ডিজাইন, ভিডিও এডিট, ওয়েবসাইট ও ই-কমার্স কাজ আমি সরাসরি সম্পন্ন করি। নিচে Behance পোর্টফোলিও ও প্যাকেজ দেখুন।'
                : 'Every graphic, video edit, web build, and operations task is executed directly by me. Inspect my Behance portfolio & packages below.'}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://www.behance.net/mohammadibrahimeditz"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="services-behance-portfolio-link"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#14284B] underline-offset-4 hover:underline dark:text-[#9CB7E8]"
              >
                <span>
                  {lang === 'bn' ? 'Behance পোর্টফোলিও দেখুন' : 'Behance Portfolio'}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              {onExplorePackages && (
                <button
                  type="button"
                  onClick={() => onExplorePackages('all')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#9E7322] underline-offset-4 hover:underline dark:text-[#E5C158]"
                >
                  <span>
                    {lang === 'bn'
                      ? 'সার্ভিস প্যাকেজ ও কাজের প্রমাণ'
                      : 'View Packages & Direct Booking'}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              )}
              {onOpenCustomBuilder && (
                <button
                  type="button"
                  data-testid="services-customize-cta"
                  onClick={onOpenCustomBuilder}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DFD8CA] bg-white px-3 py-1.5 text-xs font-bold text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F6F3EC]"
                >
                  <span>
                    {lang === 'bn' ? 'নিজের মতো সার্ভিস সাজান' : 'Customize Service'}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Dynamic Asymmetric Corporate Capabilities Bento */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:mt-11 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12">
          {services.map((service, idx) => {
            const Icon = SERVICE_ICONS[service.id] ?? Cpu;
            const spanClasses = [
              'lg:col-span-7',
              'lg:col-span-5',
              'lg:col-span-5',
              'lg:col-span-7',
              'lg:col-span-6',
              'lg:col-span-6',
            ];
            const isSovereignDark = idx === 0 || idx === 3;
            const colSpan = spanClasses[idx % spanClasses.length];
            const mappedCategory = SERVICE_TO_CATEGORY[service.id] ?? 'all';
            const proofPreview = SERVICE_PROOF_PREVIEWS.find(
              (p) => p.serviceId === service.id
            );

            return (
              <motion.article
                key={service.id}
                data-testid={`service-card-${service.id}`}
                initial={{ opacity: 0.94, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: 0.28,
                  delay: idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`${colSpan} group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all duration-200 sm:p-7 ${
                  isSovereignDark
                    ? 'border-[#D4AF37]/30 bg-[#0B0D12] text-[#F6F3EC] shadow-[0_24px_60px_-24px_rgba(11,13,18,0.65)] hover:border-[#D4AF37]/60 dark:border-[#D4AF37]/35 dark:bg-[#0B0E15]'
                    : 'border-[#DFD8CA] bg-[#FFFFFF] text-[#111318] shadow-[0_14px_40px_-24px_rgba(17,19,24,0.12)] hover:border-[#9E7322]/60 dark:border-[#242A36] dark:bg-[#0E1117] dark:text-[#F6F3EC] dark:hover:border-[#D4AF37]/50'
                }`}
              >
                {/* Champagne Gold Top Hairline */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${
                    isSovereignDark
                      ? 'from-transparent via-[#D4AF37]/80 to-transparent'
                      : 'from-transparent via-[#9E7322]/45 to-transparent opacity-60 transition-opacity group-hover:opacity-100 dark:via-[#D4AF37]/60'
                  }`}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors sm:h-11 sm:w-11 ${
                        isSovereignDark
                          ? 'border-[#D4AF37]/35 bg-[#151922] text-[#E5C158] group-hover:bg-[#D4AF37] group-hover:text-[#0B0D12]'
                          : 'border-[#E3DDD1] bg-[#FAF8F3] text-[#9E7322] group-hover:border-[#0B0D12] group-hover:bg-[#0B0D12] group-hover:text-[#E5C158] dark:border-[#2A303D] dark:bg-[#141822] dark:text-[#E5C158] dark:group-hover:bg-[#D4AF37] dark:group-hover:text-[#0B0D12]'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <span
                      className={`font-editorial text-xl font-semibold tracking-tight transition-colors sm:text-2xl ${
                        isSovereignDark
                          ? 'text-[#E5C158]/80 group-hover:text-[#E5C158]'
                          : 'text-[#C6BEAF] group-hover:text-[#9E7322] dark:text-[#444A57] dark:group-hover:text-[#E5C158]'
                      }`}
                    >
                      {service.index}
                    </span>
                  </div>

                  <h3
                    className={`font-editorial mt-4 text-lg font-bold leading-snug sm:mt-5 sm:text-xl ${
                      isSovereignDark
                        ? 'text-[#F8F5EE]'
                        : 'text-[#111318] dark:text-[#F6F3EC]'
                    }`}
                  >
                    {service.title[lang]}
                  </h3>
                  <p
                    className={`mt-2 text-[13.5px] leading-relaxed sm:mt-2.5 sm:text-sm ${
                      isSovereignDark
                        ? 'text-[#C4C7D0]'
                        : 'text-[#575A63] dark:text-[#B0B4C0]'
                    }`}
                  >
                    {service.summary[lang]}
                  </p>

                  <ul
                    className={`mt-4 space-y-2 border-t pt-4 sm:mt-5 ${
                      isSovereignDark
                        ? 'border-white/10'
                        : 'border-[#EDE8DE] dark:border-[#1E232E]'
                    }`}
                  >
                    {service.deliverables[lang].map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        className={`flex items-start gap-2.5 text-xs font-medium leading-snug ${
                          isSovereignDark
                            ? 'text-[#E5E2DC]'
                            : 'text-[#31353F] dark:text-[#D5D2CA]'
                        }`}
                      >
                        <Check
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            isSovereignDark
                              ? 'text-[#E5C158]'
                              : 'text-[#9E7322] dark:text-[#E5C158]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {proofPreview && (
                    <button
                      type="button"
                      data-testid={`service-proof-preview-${service.id}`}
                      onClick={() => onExplorePackages?.(proofPreview.linkedCategory)}
                      className={`mt-4 flex w-full items-center gap-3 overflow-hidden rounded-xl border p-2 text-left transition-colors ${
                        isSovereignDark
                          ? 'border-white/15 bg-white/[0.04] hover:border-[#D4AF37]/60 hover:bg-white/[0.08]'
                          : 'border-[#E3DDD1] bg-[#FAF8F3] hover:border-[#9E7322]/60 hover:bg-[#F3EDE1] dark:border-[#242A36] dark:bg-[#131720] dark:hover:border-[#D4AF37]/60'
                      }`}
                    >
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-[#0B0D12]">
                        <img
                          src={resolvePublicAssetUrl(proofPreview.imageUrl)}
                          alt={proofPreview.proofTitle[lang]}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                        {proofPreview.videoUrl && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-[#E5C158]">
                            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-mono-tabular text-[10px] font-bold uppercase tracking-wider ${
                            isSovereignDark
                              ? 'text-[#E5C158]'
                              : 'text-[#9E7322] dark:text-[#E5C158]'
                          }`}
                        >
                          {proofPreview.proofBadge[lang]}
                        </p>
                        <p
                          className={`mt-0.5 line-clamp-2 text-[11.5px] font-semibold leading-snug ${
                            isSovereignDark
                              ? 'text-[#F6F3EC]'
                              : 'text-[#111318] dark:text-[#E5E2DC]'
                          }`}
                        >
                          {proofPreview.proofTitle[lang]}
                        </p>
                      </div>
                      <ArrowUpRight
                        className={`mr-1 h-4 w-4 shrink-0 ${
                          isSovereignDark
                            ? 'text-[#E5C158]'
                            : 'text-[#9E7322] dark:text-[#E5C158]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 pt-1 sm:mt-6 sm:pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectServiceTopic(service.title[lang])}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-semibold transition-colors sm:inline-flex sm:min-h-0 sm:w-auto sm:justify-start sm:border-0 sm:bg-transparent sm:p-0 ${
                      isSovereignDark
                        ? 'border-[#D4AF37]/35 bg-white/5 text-[#E5C158] hover:border-[#D4AF37]/70 hover:bg-white/10 sm:hover:bg-transparent sm:hover:text-[#F3D88B]'
                        : 'border-[#DFD8CA] bg-[#FAF8F3] text-[#9E7322] hover:border-[#9E7322]/60 hover:bg-[#F3EDE1] sm:hover:bg-transparent sm:hover:text-[#7F5A17] dark:border-[#242A36] dark:bg-[#131720] dark:text-[#E5C158] dark:hover:bg-[#1A202D] dark:sm:bg-transparent dark:hover:text-[#F3D88B]'
                    }`}
                  >
                    <span>
                      {lang === 'bn' ? 'পদে বা প্রজেক্টে আলোচনা করুন' : 'Discuss Role or Mandate'}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </button>

                  {onExplorePackages && (
                    <button
                      type="button"
                      onClick={() => onExplorePackages(mappedCategory)}
                      className={`inline-flex min-h-[38px] items-center gap-1 text-xs font-medium underline-offset-4 hover:underline sm:min-h-0 ${
                        isSovereignDark
                          ? 'text-[#D4D0C5] hover:text-white'
                          : 'text-[#575A63] hover:text-[#111318] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC]'
                      }`}
                    >
                      <span>
                        {lang === 'bn' ? 'প্যাকেজ ও রেফারেন্স' : 'Packages & Proof'}
                      </span>
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
