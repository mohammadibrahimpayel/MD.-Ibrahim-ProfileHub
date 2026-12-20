import type { Language, PortfolioData } from '../data/portfolioData';
import {
  buildSinglePagePdfFromJpeg,
  buildWhatsAppUrl,
  escapeXml,
  isValidPdfBytes,
  resolvePublicAssetUrl,
  triggerBlobUrlDownload,
} from './portfolioLogic';

export type ServiceWorkCategory = 'all' | 'graphic' | 'video' | 'web' | 'ecommerce';
export type PaymentMethodId = 'bkash' | 'nagad';
export type CustomWebTierId = 'none' | 'landing' | 'business' | 'ecommerce-web';

export interface ServicePackageItem {
  id: string;
  category: Exclude<ServiceWorkCategory, 'all'>;
  kindLabel: { en: string; bn: string };
  title: { en: string; bn: string };
  subtitle: { en: string; bn: string };
  priceBdt: number;
  advanceBdt: number;
  turnaround: { en: string; bn: string };
  featured?: boolean;
  deliverables: {
    en: string[];
    bn: string[];
  };
}

export interface WorkReferenceExample {
  id: string;
  category: Exclude<ServiceWorkCategory, 'all'>;
  imageUrl: string;
  videoUrl?: string;
  title: { en: string; bn: string };
  clientContext: { en: string; bn: string };
  summary: { en: string; bn: string };
  deliverables: { en: string[]; bn: string[] };
  turnaround: { en: string; bn: string };
  outcome: { en: string; bn: string };
  linkedPackageId: string;
  externalUrl?: string;
  externalLabel?: { en: string; bn: string };
}

export interface ServiceProofPreview {
  serviceId: string;
  imageUrl: string;
  videoUrl?: string;
  proofBadge: { en: string; bn: string };
  proofTitle: { en: string; bn: string };
  linkedCategory: ServiceWorkCategory;
  linkedPackageId: string;
}

export interface PaymentChannelInfo {
  id: PaymentMethodId;
  accentColor: string;
  badgeText: { en: string; bn: string };
  label: { en: string; bn: string };
  shortLabel: { en: string; bn: string };
  accountNumber: string;
  copyValue: string;
  endingHint: { en: string; bn: string };
  instructions: { en: string; bn: string };
}

export interface CustomPackageConfig {
  graphicCount: number;
  thumbnailCount?: number;
  videoCount: number;
  logoDesign?: boolean;
  bannerCoverDesign?: boolean;
  cardDesignSuite?: boolean;
  webTier: CustomWebTierId;
  fbPageSetup?: boolean;
  ecommerceOps: boolean;
  expressDelivery: boolean;
  customNote: string;
}

export interface CustomPackageQuote {
  items: Array<{ label: { en: string; bn: string }; amountBdt: number }>;
  subtotalBdt: number;
  discountBdt: number;
  expressFeeBdt: number;
  totalBdt: number;
  suggestedAdvanceBdt: number;
  estimatedDays: { en: string; bn: string };
  hasAnySelection: boolean;
}

export interface ServiceOrderFormValues {
  clientName: string;
  clientPhone: string;
  organization: string;
  packageTitle: string;
  packageSummary: string;
  totalBdt: number;
  advanceBdt: number;
  paymentMethod: PaymentMethodId;
  senderNumber: string;
  transactionId: string;
  deadlineNote: string;
  projectBrief: string;
}

export interface ServiceOrderValidation {
  valid: boolean;
  errors: Partial<
    Record<
      | 'clientName'
      | 'clientPhone'
      | 'advanceBdt'
      | 'packageTitle'
      | 'senderNumber'
      | 'transactionId',
      string
    >
  >;
}

export type ReceiptPaymentStatus = 'pending' | 'received';

export interface ServiceOrderReceipt {
  orderId: string;
  verificationCode: string;
  paymentStatus: ReceiptPaymentStatus;
  issuedAt: string;
  clientName: string;
  clientPhone: string;
  organization: string;
  packageTitle: string;
  packageSummary: string;
  totalBdt: number;
  advanceBdt: number;
  dueBdt: number;
  paymentMethod: PaymentMethodId;
  paymentAccount: string;
  senderNumber: string;
  senderLast4: string;
  transactionId: string;
  deadlineNote: string;
  projectBrief: string;
  whatsappText: string;
}

export const PAYMENT_CHANNELS: PaymentChannelInfo[] = [
  {
    id: 'bkash',
    accentColor: '#E2136E',
    badgeText: {
      en: 'bKash Verified · Send Money',
      bn: 'বিকাশ ভেরিফায়েড · সেন্ড মানি',
    },
    label: {
      en: 'bKash Personal · Send Money (01752736311)',
      bn: 'বিকাশ পার্সোনাল · সেন্ড মানি (01752736311)',
    },
    shortLabel: { en: 'bKash · 01752736311', bn: 'বিকাশ · 01752736311' },
    accountNumber: '01752736311',
    copyValue: '01752736311',
    endingHint: {
      en: 'Verified Personal bKash Account (Send Money Only): 01752736311',
      bn: 'ভেরিফায়েড বিকাশ পার্সোনাল অ্যাকাউন্ট (শুধুমাত্র Send Money): 01752736311',
    },
    instructions: {
      en: 'Open your bKash App → Send Money → enter 01752736311. Enter your sender number (or last 4 digits) & TrxID below to generate a verifiable Pending Receipt and notify our WhatsApp (+8801752736311).',
      bn: 'বিকাশ অ্যাপ খুলে Send Money → 01752736311 নম্বরে অগ্রিম পাঠান। এরপর নিচে আপনার প্রেরক নম্বর (বা শেষ ৪ ডিজিট) ও TrxID দিলে ভেরিফায়েবল পেন্ডিং রিসিপ্ট ও WhatsApp নিশ্চিতকরণ বার্তা তৈরি হবে।',
    },
  },
  {
    id: 'nagad',
    accentColor: '#F15A22',
    badgeText: {
      en: 'Nagad Verified · Send Money',
      bn: 'নগদ ভেরিফায়েড · সেন্ড মানি',
    },
    label: {
      en: 'Nagad Personal · Send Money (01752736311)',
      bn: 'নগদ পার্সোনাল · সেন্ড মানি (01752736311)',
    },
    shortLabel: { en: 'Nagad · 01752736311', bn: 'নগদ · 01752736311' },
    accountNumber: '01752736311',
    copyValue: '01752736311',
    endingHint: {
      en: 'Verified Personal Nagad Account (Send Money Only): 01752736311',
      bn: 'ভেরিফায়েড নগদ পার্সোনাল অ্যাকাউন্ট (শুধুমাত্র Send Money): 01752736311',
    },
    instructions: {
      en: 'Open your Nagad App → Send Money → enter 01752736311. Enter your sender number (or last 4 digits) & TrxID below to generate a verifiable Pending Receipt and notify our WhatsApp (+8801752736311).',
      bn: 'নগদ অ্যাপ খুলে Send Money → 01752736311 নম্বরে অগ্রিম পাঠান। এরপর নিচে আপনার প্রেরক নম্বর (বা শেষ ৪ ডিজিট) ও TrxID দিলে ভেরিফায়েবল পেন্ডিং রিসিপ্ট ও WhatsApp নিশ্চিতকরণ বার্তা তৈরি হবে।',
    },
  },
];

export const SERVICE_PACKAGES: ServicePackageItem[] = [
  {
    id: 'pkg-fb-page-setup',
    category: 'ecommerce',
    kindLabel: {
      en: 'Direct Personal Service · Facebook Page Setup',
      bn: 'ব্যক্তিগত সার্ভিস · ফেসবুক পেইজ সেটআপ',
    },
    title: {
      en: 'Professional Facebook Business Page Setup (9-Point Complete)',
      bn: 'প্রফেশনাল ফেসবুক পেইজ সেটআপ সার্ভিস (পূর্ণাঙ্গ ৯টি ফিচারসহ)',
    },
    subtitle: {
      en: 'Personally designed & configured end-to-end by me: New Page, Logo, Cover, Auto Reply, Google Map, Group, Contact Info & WhatsApp Button.',
      bn: 'অনলাইন ব্যবসায় সেল ও ব্র্যান্ড পরিচিতি বাড়াতে আমি সরাসরি তৈরি করে দিচ্ছি—নতুন পেইজ, লোগো-কভার, অটো মেসেজ, গুগল ম্যাপ, গ্রুপ ও WhatsApp বাটন।',
    },
    priceBdt: 1800,
    advanceBdt: 600,
    turnaround: { en: '24–48 Hours', bn: '২৪–৪৮ ঘণ্টা' },
    deliverables: {
      en: [
        'New Page + Linked Facebook Group + Polished Description',
        'Custom Attractive Logo & Cover Banner Designed by Me',
        'Auto Message, Google Map Location, Contact & WhatsApp Button',
      ],
      bn: [
        'নতুন পেইজ, ফেসবুক গ্রুপ ও প্রফেশনাল ডেসক্রিপশন সেটআপ',
        'আমার নিজের হাতে ডিজাইন করা আকর্ষণীয় লোগো ও কভার ব্যানার',
        'অটো মেসেজ, গুগল ম্যাপ লোকেশন, কন্টাক্ট ও WhatsApp বাটন',
      ],
    },
  },
  {
    id: 'pkg-logo-design',
    category: 'graphic',
    kindLabel: {
      en: 'Direct Personal Service · Logo Design',
      bn: 'ব্যক্তিগত সার্ভিস · কাস্টম লোগো ডিজাইন',
    },
    title: {
      en: 'Premium Quality Custom Logo Design (PNG & Brand Kit)',
      bn: 'প্রিমিয়াম কোয়ালিটি কাস্টম লোগো ডিজাইন (যেকোনো ব্যবসার জন্য)',
    },
    subtitle: {
      en: 'Crafted personally by Md. Ibrahim at an affordable rate to establish a distinct identity and lasting market trust for your business.',
      bn: 'আপনার প্রয়োজন ও পছন্দ অনুযায়ী সাশ্রয়ী মূল্যে আমার নিজের হাতে তৈরি অনন্য ব্র্যান্ড লোগো, যা বাজারে আপনার প্রতিষ্ঠানের অবস্থান দৃঢ় করবে।',
    },
    priceBdt: 1200,
    advanceBdt: 500,
    turnaround: { en: '24 Hours', bn: '২৪ ঘণ্টা' },
    deliverables: {
      en: [
        'Custom Concept Logo + Transparent PNG Export',
        'High-Resolution Print & Social Profile Formats',
        '2 Direct Concept Revisions Included',
      ],
      bn: [
        'কাস্টম লোগো কনসেপ্ট ও ট্রান্সপারেন্ট PNG ফাইল',
        'প্রিন্ট ও সোশ্যাল মিডিয়া প্রোফাইল উপযোগী HD ফরম্যাট',
        '২ বার সরাসরি পছন্দ অনুযায়ী রিভিশন সুবিধা',
      ],
    },
  },
  {
    id: 'pkg-branding-suite',
    category: 'graphic',
    kindLabel: {
      en: 'Direct Personal Service · Full Branding',
      bn: 'ব্যক্তিগত সার্ভিস · পূর্ণাঙ্গ ব্র্যান্ডিং প্যাকেজ',
    },
    title: {
      en: 'Complete Brand Identity Package ("AirCon Expert" Standard)',
      bn: 'পূর্ণাঙ্গ ব্র্যান্ডিং প্যাকেজ ("AirCon Expert" কর্পোরেট স্ট্যান্ডার্ড)',
    },
    subtitle: {
      en: 'Personally designed corporate suite: Logo (PNG), Facebook Banner, Social Media Post, Official ID Card & Business Card.',
      bn: 'সরাসরি আমার ডিজাইন করা পূর্ণাঙ্গ প্যাকেজ: লোগো (PNG), ফেসবুক ব্যানার, সোশ্যাল মিডিয়া পোস্ট, আইডি কার্ড ও বিজনেস কার্ড।',
    },
    priceBdt: 4500,
    advanceBdt: 1500,
    turnaround: { en: '3–4 Days', bn: '৩–৪ দিন' },
    featured: true,
    deliverables: {
      en: [
        'Logo Design (PNG) + Facebook Banner + Social Media Post',
        'Corporate ID Card Design + Business Card Design',
        'Consistent Typography & Print-Ready Exports',
      ],
      bn: [
        'লোগো ডিজাইন (PNG), ফেসবুক ব্যানার ও সোশ্যাল মিডিয়া পোস্ট',
        'অফিশিয়াল আইডি কার্ড ও প্রিমিয়াম বিজনেস কার্ড ডিজাইন',
        'ব্র্যান্ড কালার সমন্বয় ও প্রিন্ট-রেডি ফাইল ডেলিভারি',
      ],
    },
  },
  {
    id: 'pkg-thumbnail-social',
    category: 'graphic',
    kindLabel: {
      en: 'Direct Personal Service · Thumbnails & Posts',
      bn: 'ব্যক্তিগত সার্ভিস · থাম্বনেইল ও সোশ্যাল পোস্ট',
    },
    title: {
      en: 'High-CTR YouTube Thumbnails & Social Media Post Pack (6 Designs)',
      bn: 'ইউটিউব থাম্বনেইল ও সোশ্যাল মিডিয়া পোস্ট ডিজাইন প্যাকেজ (৬টি)',
    },
    subtitle: {
      en: '70% of video views depend on thumbnail design—I craft high-CTR thumbnails and promotional social posts engineered to double customer engagement.',
      bn: 'ভিডিওর ৭০% ভিউ নির্ভর করে থাম্বনেইলের ওপর—আমি সরাসরি তৈরি করে দিই হাই-CTR থাম্বনেইল ও প্রমোশনাল সোশ্যাল পোস্ট যা ক্রেতা আকর্ষণ দ্বিগুণ করবে।',
    },
    priceBdt: 2400,
    advanceBdt: 800,
    turnaround: { en: '48 Hours', bn: '৪৮ ঘণ্টা' },
    deliverables: {
      en: [
        '6 Custom YouTube Thumbnails or Social Ad Posts',
        'High-Contrast Typography & Lossless HD Export',
        'Bilingual Bengali & English Marketing Copy',
      ],
      bn: [
        '৬টি হাই-ক্লিক ইউটিউব থাম্বনেইল বা সোশ্যাল অ্যাড পোস্ট',
        'আকর্ষণীয় বাংলা/ইংরেজি টাইপোগ্রাফি ও HD কোয়ালিটি',
        'ক্যাম্পেইন উপযোগী প্রফেশনাল ক্যাপশন ড্রাফট',
      ],
    },
  },
  {
    id: 'pkg-video-pack',
    category: 'video',
    kindLabel: {
      en: 'Direct Personal Service · Video Editing',
      bn: 'ব্যক্তিগত সার্ভিস · ভিডিও এডিটিং প্যাকেজ',
    },
    title: {
      en: 'Commercial Video Editing & Promo Reels Package (8 Videos)',
      bn: 'মাসিক ব্র্যান্ড ভিডিও ও রিলস এডিটিং প্যাকেজ (৮টি)',
    },
    subtitle: {
      en: 'Edited directly by Md. Ibrahim: 8 commercial ads & short-form marketing reels with crisp color grading, motion titles & custom thumbnails.',
      bn: 'সরাসরি আমার এডিট করা ৮টি কমার্শিয়াল প্রোমো ভিডিও ও রিলস—নিখুঁত কালার গ্রেডিং, অডিও ও কাস্টম থাম্বনেইলসহ।',
    },
    priceBdt: 8500,
    advanceBdt: 2500,
    turnaround: { en: '5–7 Days', bn: '৫–৭ দিন' },
    featured: true,
    deliverables: {
      en: [
        '8 High-Retention Promo Reels & Product Ads',
        'Clean Audio Polishing, Subtitles & Color Grading',
        'Custom Thumbnail Included for Every Video',
      ],
      bn: [
        '৮টি কমার্শিয়াল প্রোমো ভিডিও ও প্রোডাক্ট রিলস',
        'নয়েজ-মুক্ত সাউন্ড, বাংলা/ইংরেজি সাবটাইটেল ও কালার গ্রেডিং',
        'প্রতিটি ভিডিওর সাথে আকর্ষণীয় কাস্টম থাম্বনেইল',
      ],
    },
  },
  {
    id: 'pkg-web-business',
    category: 'web',
    kindLabel: {
      en: 'Direct Personal Service · Web Design & Dev',
      bn: 'ব্যক্তিগত সার্ভিস · ওয়েবসাইট ডিজাইন ও ডেভেলপমেন্ট',
    },
    title: {
      en: 'Flagship Business Website + Online Booking & PDF Engine',
      bn: 'পূর্ণাঙ্গ বিজনেস ওয়েবসাইট + অনলাইন বুকিং ও PDF রিসিপ্ট সিস্টেম',
    },
    subtitle: {
      en: 'Designed & built personally by me: responsive corporate website with Light/Dark mode, EN/BN toggle, WhatsApp ordering & automatic PDF receipts.',
      bn: 'আমার নিজের ডিজাইন ও ডেভেলপ করা কর্পোরেট ওয়েবসাইট—বাংলা/ইংরেজি, লাইট/ডার্ক মোড, WhatsApp ও অটো PDF রিসিপ্টসহ।',
    },
    priceBdt: 14500,
    advanceBdt: 4500,
    turnaround: { en: '4–6 Days', bn: '৪–৬ দিন' },
    featured: true,
    deliverables: {
      en: [
        'Responsive Multi-Section Corporate Website UI',
        'Instant WhatsApp Dispatch + Automatic PDF Receipts',
        'GitHub Pages / Custom Domain Hosting + 30-Day Support',
      ],
      bn: [
        'লাক্সারি কর্পোরেট UI (মোবাইল, ট্যাব ও ডেস্কটপ উপযোগী)',
        'সরাসরি WhatsApp মেসেজ ও অটোমেটিক PDF রিসিপ্ট ইঞ্জিন',
        'জিরো-কস্ট ডিপ্লয়মেন্ট ও ৩০ দিন ব্যক্তিগত সাপোর্ট',
      ],
    },
  },
];

export const WORK_REFERENCES: WorkReferenceExample[] = [
  {
    id: 'ref-graphic-rni',
    category: 'graphic',
    imageUrl: '/src/assets/images/work_ref_aircon_branding_1797248877807.jpg',
    title: {
      en: 'AirCon Expert — Corporate Branding & Social Media Post Design',
      bn: 'AirCon Expert — পূর্ণাঙ্গ কর্পোরেট ব্র্যান্ডিং ও সোশ্যাল মিডিয়া পোস্ট',
    },
    clientContext: {
      en: 'Delivered Client Work · Full Brand Identity',
      bn: 'সম্পন্ন ক্লায়েন্ট কাজ · পূর্ণাঙ্গ ব্র্যান্ড আইডেন্টিটি',
    },
    summary: {
      en: 'Complete corporate identity delivered for AirCon Expert: Logo with PNG, Facebook Promotional Banner, AC Service Social Media Posts, Official Employee ID Card & Business Card.',
      bn: 'AirCon Expert-এর জন্য আমাদের সরাসরি করা পূর্ণাঙ্গ ব্র্যান্ডিং: লোগো (PNG), ফেসবুক প্রমোশনাল ব্যানার, এসি সার্ভিস সোশ্যাল মিডিয়া পোস্ট, অফিশিয়াল আইডি কার্ড ও বিজনেস কার্ড।',
    },
    deliverables: {
      en: [
        'Logo Design (PNG) + Facebook Service Banner',
        'Social Media Ad Posts + ID Card + Business Card',
        'Print-Ready CMYK & High-Resolution Digital Files',
      ],
      bn: [
        'লোগো ডিজাইন (PNG) ও ফেসবুক সার্ভিস ব্যানার',
        'সোশ্যাল মিডিয়া পোস্ট, আইডি কার্ড ও বিজনেস কার্ড',
        'প্রিন্ট-রেডি ও হাই-রেজুলেশন ডিজিটাল ফাইল ডেলিভারি',
      ],
    },
    turnaround: { en: 'Delivered in 72h', bn: '৭২ ঘণ্টায় ডেলিভারি' },
    outcome: {
      en: 'Cohesive corporate visual identity built to double customer trust and recall',
      bn: 'শক্তিশালী ব্র্যান্ডিং ও প্রচারণার মাধ্যমে ক্রেতা আকর্ষণ ও আস্থা বাড়ানোর প্রমাণিত ডিজাইন',
    },
    linkedPackageId: 'pkg-branding-suite',
  },
  {
    id: 'ref-ecommerce-ops',
    category: 'ecommerce',
    imageUrl: '/src/assets/images/work_ref_fb_page_setup_1797422098468.jpg',
    title: {
      en: 'Professional Facebook Page Setup (9-Point) & E-Commerce Storefront',
      bn: 'প্রফেশনাল ফেসবুক পেইজ সেটআপ (৯টি ফিচার) ও ই-কমার্স স্টোরফ্রন্ট',
    },
    clientContext: {
      en: 'Delivered Setup · Page + Map + WhatsApp',
      bn: 'সম্পন্ন পেইজ সেটআপ · অটো মেসেজ, ম্যাপ ও WhatsApp',
    },
    summary: {
      en: 'End-to-end Facebook business setup executed for online growth: New Page, Custom Logo & Cover Banner, Auto Message Reply, Google Maps Shop Location, Description, Group & WhatsApp Button.',
      bn: 'অনলাইন সেল বাড়াতে আমাদের করা পূর্ণাঙ্গ পেইজ সেটআপ: নতুন পেইজ, কাস্টম লোগো ও কভার ব্যানার, অটো মেসেজ রিপ্লাই, গুগল ম্যাপ লোকেশন, ডেসক্রিপশন, ফেসবুক গ্রুপ ও WhatsApp বাটন।',
    },
    deliverables: {
      en: [
        'New Page + Linked Group + Google Maps Location Pin',
        'Custom Logo, Promotional Cover Banner & Bio',
        'Auto Message Setup + Contact Info + WhatsApp Button',
      ],
      bn: [
        'নতুন পেইজ, ফেসবুক গ্রুপ ও গুগল ম্যাপ লোকেশন পিন',
        'আকর্ষণীয় লোগো, প্রমোশনাল কভার ও ডেসক্রিপশন',
        'অটো মেসেজ, কন্টাক্ট ইনফো ও অ্যাড WhatsApp বাটন',
      ],
    },
    turnaround: { en: '24–48h Setup', bn: '২৪–৪৮ ঘণ্টায় সেটআপ' },
    outcome: {
      en: 'Turns raw Facebook pages into verified storefronts that convert inbox leads immediately',
      bn: 'সাধারণ পেইজকে ক্রেতা-বান্ধব ও বিশ্বাসযোগ্য অনলাইন স্টোরে রূপান্তর',
    },
    linkedPackageId: 'pkg-fb-page-setup',
  },
  {
    id: 'ref-video-promo',
    category: 'video',
    imageUrl: '/src/assets/images/work_ref_video_thumbnails_1797248878589.jpg',
    videoUrl: '/assets/media/rni-commercial-edit-sample.mp4',
    title: {
      en: 'Commercial Video Edit Sample (Playable HD) & High-CTR YouTube Thumbnails',
      bn: 'কমার্শিয়াল ভিডিও এডিট নমুনা (প্লে করে দেখুন) ও হাই-CTR ইউটিউব থাম্বনেইল',
    },
    clientContext: {
      en: 'Playable Video Edit Sample · 0:13 HD',
      bn: 'বাস্তব এডিটেড ভিডিও নমুনা · ০:১৩ HD',
    },
    summary: {
      en: 'Watch our actual edited commercial showreel sample above and inspect our YouTube thumbnails (where ~70% of video views originate). Crafted with bold Bengali/English hooks, smooth motion cuts, color grading, and mastered audio.',
      bn: 'উপরের প্লেয়ার থেকেই আমাদের এডিট করা আসল কমার্শিয়াল ভিডিও নমুনা দেখুন ও শুনুন। সাথে রয়েছে হাই-CTR ইউটিউব থাম্বনেইল (যার ওপর ভিডিওর প্রায় ৭০% ভিউ নির্ভর করে), কালার গ্রেডিং ও পরিষ্কার সাউন্ড মিক্স।',
    },
    deliverables: {
      en: [
        'Playable 1280×720 HD Commercial Video Edit Sample',
        'High-CTR YouTube Thumbnails (Original HD PNG)',
        'Color Grading, Motion Titles & Clean Audio Mix',
      ],
      bn: [
        'প্লেয়েবল ১২৮০×৭২০ HD কমার্শিয়াল ভিডিও এডিট নমুনা',
        'হাই-CTR ইউটিউব থাম্বনেইল ও অরিজিনাল HD ডেলিভারি',
        'কালার গ্রেডিং, মোশন টাইটেল ও পরিষ্কার সাউন্ড মিক্স',
      ],
    },
    turnaround: { en: 'Delivered in 48h', bn: '৪৮ ঘণ্টায় ডেলিভারি' },
    outcome: {
      en: 'Engineered to boost click-through rates & hold viewer attention across YouTube and Reels',
      bn: 'ভিডিওতে সর্বোচ্চ ক্লিক-থ্রু রেট (CTR) ও দর্শক রিটেনশন নিশ্চিত করে',
    },
    linkedPackageId: 'pkg-video-pack',
  },
  {
    id: 'ref-web-platform',
    category: 'web',
    imageUrl: '/src/assets/images/work_ref_ibrahim_web_1797422101409.jpg',
    title: {
      en: 'Ibrahim ProfileHub & Executive Corporate Web Architecture',
      bn: 'Ibrahim ProfileHub ও এক্সিকিউটিভ কর্পোরেট ওয়েবসাইট',
    },
    clientContext: {
      en: 'Live Web Engineering Proof · Mobile + Desktop',
      bn: 'লাইভ ওয়েব ইঞ্জিনিয়ারিং প্রমাণ · মোবাইল ও ডেস্কটপ',
    },
    summary: {
      en: 'You are experiencing this live system built by us right now—featuring bilingual EN/BN switching, Light/Dark modes, 24/7 Instant Desk, and automatic WhatsApp + A4 PDF booking receipts.',
      bn: 'আপনি এখন যে ওয়েবসাইটটি ব্যবহার করছেন এটিই আমাদের কাজের বাস্তব প্রমাণ—বাংলা/ইংরেজি মোড, লাইট/ডার্ক থিম, ২৪/৭ চ্যাট ডেস্ক এবং সরাসরি WhatsApp ও PDF রিসিপ্ট সিস্টেম।',
    },
    deliverables: {
      en: ['Responsive Web App UI', 'Auto PDF & WhatsApp Receipts', 'GitHub Pages Static Deployment'],
      bn: ['মোবাইল ও ডেস্কটপ রেসপন্সিভ UI', 'অটো PDF ও WhatsApp রিসিপ্ট', 'জিরো-৪০৪ স্ট্যাটিক হোস্টিং সেটআপ'],
    },
    turnaround: { en: 'Live Production App', bn: 'লাইভ প্রোডাকশন প্রমাণ' },
    outcome: {
      en: '100% interactive live proof built to serve clients and executive tech teams',
      bn: 'সরাসরি ক্লায়েন্ট অর্ডার ও কর্পোরেট প্রদর্শনের বাস্তব ও জীবন্ত প্রমাণ',
    },
    linkedPackageId: 'pkg-web-business',
  },
];

export const SERVICE_PROOF_PREVIEWS: ServiceProofPreview[] = [
  {
    serviceId: 'srv-ecommerce',
    imageUrl: '/src/assets/images/work_ref_fb_page_setup_1797422098468.jpg',
    proofBadge: { en: 'Proof · 9-Point Setup', bn: 'প্রমাণ · ৯-পয়েন্ট সেটআপ' },
    proofTitle: {
      en: 'Facebook Business Page, Map Pin, Auto Reply & WhatsApp Button',
      bn: 'ফেসবুক বিজনেস পেজ, গুগল ম্যাপ, অটো রিপ্লাই ও WhatsApp সেটআপ',
    },
    linkedCategory: 'ecommerce',
    linkedPackageId: 'pkg-fb-page-setup',
  },
  {
    serviceId: 'srv-branding',
    imageUrl: '/src/assets/images/work_ref_aircon_branding_1797248877807.jpg',
    proofBadge: { en: 'Proof · AirCon Expert', bn: 'প্রমাণ · AirCon Expert' },
    proofTitle: {
      en: 'Logo PNG, Facebook Banner, Social Post, ID Card & Business Card',
      bn: 'লোগো PNG, ফেসবুক ব্যানার, সোশ্যাল পোস্ট, আইডি ও বিজনেস কার্ড',
    },
    linkedCategory: 'graphic',
    linkedPackageId: 'pkg-branding-suite',
  },
  {
    serviceId: 'srv-web',
    imageUrl: '/src/assets/images/work_ref_ibrahim_web_1797422101409.jpg',
    proofBadge: { en: 'Live Web Proof', bn: 'লাইভ ওয়েব প্রমাণ' },
    proofTitle: {
      en: 'Ibrahim ProfileHub — Bilingual Web App & Auto Receipt System',
      bn: 'Ibrahim ProfileHub — লাইভ ওয়েবসাইট ও অটো PDF রিসিপ্ট সিস্টেম',
    },
    linkedCategory: 'web',
    linkedPackageId: 'pkg-web-business',
  },
  {
    serviceId: 'srv-video',
    imageUrl: '/src/assets/images/work_ref_video_thumbnails_1797248878589.jpg',
    videoUrl: '/assets/media/rni-commercial-edit-sample.mp4',
    proofBadge: { en: 'Playable Video Edit · 0:13 HD', bn: 'প্লেয়েবল ভিডিও এডিট · ০:১৩ HD' },
    proofTitle: {
      en: 'Watch Commercial Edit Sample & High-CTR YouTube Thumbnails',
      bn: 'আমাদের এডিট করা কমার্শিয়াল ভিডিও নমুনা ও ইউটিউব থাম্বনেইল দেখুন',
    },
    linkedCategory: 'video',
    linkedPackageId: 'pkg-video-pack',
  },
  {
    serviceId: 'srv-admin',
    imageUrl: '/src/assets/images/service_proof_office_accounts_1797422099434.jpg',
    proofBadge: { en: 'Proof · Accounts & Docs', bn: 'প্রমাণ · হিসাব ও ডকুমেন্ট' },
    proofTitle: {
      en: 'Computerized Sales Ledger, Invoices & Bilingual Client Records',
      bn: 'কম্পিউটারাইজড হিসাব লেজার, ইনভয়েস ও বাংলা-ইংরেজি রেকর্ড শিট',
    },
    linkedCategory: 'all',
    linkedPackageId: 'pkg-fb-page-setup',
  },
  {
    serviceId: 'srv-research',
    imageUrl: '/src/assets/images/service_proof_it_ai_ops_1797249476433.jpg',
    proofBadge: { en: 'Proof · IT & AI Ops', bn: 'প্রমাণ · আইটি ও এআই অপারেশন' },
    proofTitle: {
      en: 'Workstation Diagnostics, AI Workflow Automation & Tech Research',
      bn: 'ওয়ার্কস্টেশন আইটি ডায়াগনস্টিকস ও এআই ওয়ার্কফ্লো অটোমেশন',
    },
    linkedCategory: 'web',
    linkedPackageId: 'pkg-web-business',
  },
];

export interface PartnerCollaborationItem {
  id: string;
  imageUrl: string;
  videoUrl?: string;
  companyName: { en: string; bn: string };
  partnershipTitle: { en: string; bn: string };
  roleTag: { en: string; bn: string };
  summary: { en: string; bn: string };
  deliverables: { en: string[]; bn: string[] };
  linkedPackageId: string;
  externalUrl?: string;
}

export const PARTNER_COLLABORATIONS: PartnerCollaborationItem[] = [
  {
    id: 'collab-aircon-expert',
    imageUrl: '/src/assets/images/work_ref_aircon_branding_1797248877807.jpg',
    companyName: {
      en: 'AirCon Expert',
      bn: 'AirCon Expert',
    },
    partnershipTitle: {
      en: 'RNI Graphics × AirCon Expert — Strategic Alliance & Full Branding',
      bn: 'RNI Graphics × AirCon Expert — স্ট্র্যাটেজিক অ্যালায়েন্স ও পূর্ণাঙ্গ ব্র্যান্ডিং',
    },
    roleTag: {
      en: 'Official Partnership · Corporate Identity',
      bn: 'অফিশিয়াল পার্টনারশিপ · পূর্ণাঙ্গ ব্র্যান্ডিং',
    },
    summary: {
      en: 'Formal strategic alliance expanding service capabilities & shared brand growth—delivered Logo (PNG), Facebook Banner, Social Media Posts, ID Card & Business Card.',
      bn: 'যৌথ প্রবৃদ্ধি ও সার্ভিস সক্ষমতা বাড়াতে অফিশিয়াল স্ট্র্যাটেজিক পার্টনারশিপ—তৈরি করা হয়েছে লোগো (PNG), ফেসবুক ব্যানার, সোশ্যাল পোস্ট, আইডি কার্ড ও বিজনেস কার্ড।',
    },
    deliverables: {
      en: ['Logo Design (PNG)', 'Facebook Banner & Social Posts', 'ID Card & Business Card'],
      bn: ['লোগো ডিজাইন (PNG)', 'ফেসবুক ব্যানার ও সোশ্যাল পোস্ট', 'আইডি কার্ড ও বিজনেস কার্ড'],
    },
    linkedPackageId: 'pkg-branding-suite',
  },
  {
    id: 'collab-techzafra',
    imageUrl: '/src/assets/images/partner_techzafra_collab_1797249474163.jpg',
    companyName: {
      en: 'TechZafra',
      bn: 'TechZafra (টেকজাফরা)',
    },
    partnershipTitle: {
      en: 'RNI Graphics × TechZafra — Creative & Tech Collaboration',
      bn: 'RNI Graphics × TechZafra — ডিজাইন ও টেকনোলজি কোলাবোরেশন',
    },
    roleTag: {
      en: 'Official Alliance · Design × Tech',
      bn: 'অফিশিয়াল পার্টনারশিপ · ডিজাইন × টেক',
    },
    summary: {
      en: 'Combining RNI Graphics creative identity & UI design expertise with TechZafra’s technological excellence to deliver modern SaaS & web visual solutions.',
      bn: 'RNI Graphics-এর ক্রিয়েটিভ ব্র্যান্ডিং ও UI ডিজাইন দক্ষতার সাথে TechZafra-এর টেকনোলজিক্যাল উৎকর্ষতার সমন্বয়ে আধুনিক ওয়েব ও ডিজিটাল সমাধান।',
    },
    deliverables: {
      en: ['Creative Brand Direction', 'Tech & Web Visual Solutions', 'Campaign Strategy & Media'],
      bn: ['ক্রিয়েটিভ ব্র্যান্ড ডিরেকশন', 'টেক ও ওয়েব ভিজ্যুয়াল সমাধান', 'ক্যাম্পেইন ও মিডিয়া সমন্বয়'],
    },
    linkedPackageId: 'pkg-web-business',
  },
  {
    id: 'collab-gadget-land',
    imageUrl: '/src/assets/images/partner_gadget_land_1797422102586.jpg',
    videoUrl: '/assets/media/rni-commercial-edit-sample.mp4',
    companyName: {
      en: 'Gadget Land',
      bn: 'Gadget Land — গ্যাজেট ল্যান্ড',
    },
    partnershipTitle: {
      en: 'Gadget Land — Special Offer Posters & Promotional Video Edits',
      bn: 'Gadget Land — স্পেশাল অফার পোস্টার ও কমার্শিয়াল ভিডিও এডিট',
    },
    roleTag: {
      en: 'Video Editor & Graphic Designer',
      bn: 'ভিডিও এডিটর ও গ্রাফিক ডিজাইনার',
    },
    summary: {
      en: 'Produced high-converting promotional product reels, tech showcase timeline edits, and crisp retail offer posters with BDT campaign pricing for Gadget Land.',
      bn: 'Gadget Land-এর প্রোডাক্ট প্রমোশনাল ভিডিও এডিটিং, রিলস ও আকর্ষণীয় অফার পোস্টার ডিজাইন—সরাসরি কাজের নমুনা উপরে প্লে করে দেখুন।',
    },
    deliverables: {
      en: ['Promotional Video Editing', 'Retail Ad & Offer Creatives', 'Consistent Brand Visuals'],
      bn: ['প্রমোশনাল ভিডিও এডিটিং', 'অফার ও প্রোডাক্ট পোস্টার ডিজাইন', 'ধারাবাহিক পেজ ভিজ্যুয়াল'],
    },
    linkedPackageId: 'pkg-video-pack',
  },
];

export const CUSTOM_WEB_TIERS: Array<{
  id: CustomWebTierId;
  label: { en: string; bn: string };
  priceBdt: number;
  days: number;
}> = [
  {
    id: 'none',
    label: { en: 'No Website Needed', bn: 'ওয়েবসাইট প্রয়োজন নেই' },
    priceBdt: 0,
    days: 0,
  },
  {
    id: 'landing',
    label: { en: 'Landing Page (1–3 Sections · ৳7,500)', bn: 'ল্যান্ডিং পেজ (৳৭,৫০০)' },
    priceBdt: 7500,
    days: 3,
  },
  {
    id: 'business',
    label: { en: 'Corporate Site + Receipts (৳15,000)', bn: 'বিজনেস ওয়েবসাইট + রিসিপ্ট (৳১৫,০০০)' },
    priceBdt: 15000,
    days: 5,
  },
  {
    id: 'ecommerce-web',
    label: { en: 'E-Commerce Showcase Web App (৳22,000)', bn: 'ই-কমার্স ওয়েব অ্যাপ (৳২২,০০০)' },
    priceBdt: 22000,
    days: 7,
  },
];

export function formatBdt(amount: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `৳${safe.toLocaleString('en-US')}`;
}

export function getPaymentChannelById(id: PaymentMethodId | string): PaymentChannelInfo {
  return PAYMENT_CHANNELS.find((ch) => ch.id === id) ?? PAYMENT_CHANNELS[0];
}

export function getServicePackageById(id: string): ServicePackageItem {
  return SERVICE_PACKAGES.find((p) => p.id === id) ?? SERVICE_PACKAGES[2] ?? SERVICE_PACKAGES[0];
}

export function filterWorkReferences(
  category: ServiceWorkCategory
): WorkReferenceExample[] {
  if (category === 'all') return WORK_REFERENCES;
  return WORK_REFERENCES.filter((item) => item.category === category);
}

export function calculateCustomPackageQuote(
  config: CustomPackageConfig
): CustomPackageQuote {
  const graphicCount = Math.max(0, Math.min(30, Math.floor(config.graphicCount || 0)));
  const thumbnailCount = Math.max(0, Math.min(30, Math.floor(config.thumbnailCount || 0)));
  const videoCount = Math.max(0, Math.min(20, Math.floor(config.videoCount || 0)));
  const webTier =
    CUSTOM_WEB_TIERS.find((t) => t.id === config.webTier) ?? CUSTOM_WEB_TIERS[0];

  const items: Array<{ label: { en: string; bn: string }; amountBdt: number }> = [];
  let subtotalBdt = 0;

  if (graphicCount > 0) {
    const amount = graphicCount * 500;
    subtotalBdt += amount;
    items.push({
      label: {
        en: `${graphicCount} × Graphic Design Creative`,
        bn: `${graphicCount}টি গ্রাফিক ডিজাইন ক্রিয়েটিভ`,
      },
      amountBdt: amount,
    });
  }

  if (thumbnailCount > 0) {
    const amount = thumbnailCount * 350;
    subtotalBdt += amount;
    items.push({
      label: {
        en: `${thumbnailCount} × High-CTR YouTube Thumbnail`,
        bn: `${thumbnailCount}টি হাই-CTR ইউটিউব থাম্বনেইল`,
      },
      amountBdt: amount,
    });
  }

  if (videoCount > 0) {
    const amount = videoCount * 1400;
    subtotalBdt += amount;
    items.push({
      label: {
        en: `${videoCount} × Commercial Video Edit`,
        bn: `${videoCount}টি কমার্শিয়াল ভিডিও এডিট`,
      },
      amountBdt: amount,
    });
  }

  if (config.logoDesign) {
    const logoAmount = 1200;
    subtotalBdt += logoAmount;
    items.push({
      label: {
        en: 'Custom Logo Design (PNG & Brand Kit)',
        bn: 'কাস্টম লোগো ডিজাইন (PNG ও ব্র্যান্ড কিট)',
      },
      amountBdt: logoAmount,
    });
  }

  if (config.bannerCoverDesign) {
    const bannerAmount = 500;
    subtotalBdt += bannerAmount;
    items.push({
      label: {
        en: 'Facebook Cover & Ad Banner Design',
        bn: 'ফেসবুক কভার ও অ্যাড ব্যানার ডিজাইন',
      },
      amountBdt: bannerAmount,
    });
  }

  if (config.cardDesignSuite) {
    const cardAmount = 800;
    subtotalBdt += cardAmount;
    items.push({
      label: {
        en: 'Business Card & Official ID Card Suite',
        bn: 'বিজনেস কার্ড ও অফিশিয়াল আইডি কার্ড ডিজাইন',
      },
      amountBdt: cardAmount,
    });
  }

  if (webTier.priceBdt > 0) {
    subtotalBdt += webTier.priceBdt;
    items.push({
      label: webTier.label,
      amountBdt: webTier.priceBdt,
    });
  }

  if (config.fbPageSetup) {
    const fbAmount = 1800;
    subtotalBdt += fbAmount;
    items.push({
      label: {
        en: 'Facebook Page Setup (9-Point: Logo, Cover, Auto Msg, Map, Group, WhatsApp)',
        bn: 'ফেসবুক পেইজ সেটআপ (লোগো, কভার, অটো মেসেজ, ম্যাপ, গ্রুপ ও WhatsApp)',
      },
      amountBdt: fbAmount,
    });
  }

  if (config.ecommerceOps) {
    const opsAmount = 3500;
    subtotalBdt += opsAmount;
    items.push({
      label: {
        en: 'E-Commerce Page & Order Setup (1 Week Sprint)',
        bn: 'ই-কমার্স পেজ ও অর্ডার সেটআপ (১ সপ্তাহ)',
      },
      amountBdt: opsAmount,
    });
  }

  // Multi-service bundle savings: 10% off when >= 2 categories or subtotal >= 10,000 BDT
  const activeCategoryCount =
    (graphicCount > 0 ? 1 : 0) +
    (thumbnailCount > 0 ? 1 : 0) +
    (videoCount > 0 ? 1 : 0) +
    (config.logoDesign ? 1 : 0) +
    (config.bannerCoverDesign ? 1 : 0) +
    (config.cardDesignSuite ? 1 : 0) +
    (webTier.priceBdt > 0 ? 1 : 0) +
    (config.fbPageSetup ? 1 : 0) +
    (config.ecommerceOps ? 1 : 0);

  const discountBdt =
    activeCategoryCount >= 2 || subtotalBdt >= 10000
      ? Math.round((subtotalBdt * 0.1) / 50) * 50
      : 0;

  const afterDiscount = Math.max(0, subtotalBdt - discountBdt);
  const expressFeeBdt =
    config.expressDelivery && afterDiscount > 0
      ? Math.round((afterDiscount * 0.2) / 50) * 50
      : 0;

  const totalBdt = afterDiscount + expressFeeBdt;
  const suggestedAdvanceBdt =
    totalBdt > 0
      ? Math.max(500, Math.round((totalBdt * 0.35) / 100) * 100)
      : 0;

  const rawDays =
    Math.ceil(graphicCount / 4) +
    Math.ceil(thumbnailCount / 4) +
    Math.ceil(videoCount * 0.75) +
    (config.logoDesign ? 1 : 0) +
    (config.bannerCoverDesign ? 1 : 0) +
    (config.cardDesignSuite ? 1 : 0) +
    webTier.days +
    (config.fbPageSetup ? 2 : 0) +
    (config.ecommerceOps ? 2 : 0);
  const minDays = Math.max(1, config.expressDelivery ? Math.ceil(rawDays * 0.65) : rawDays);
  const maxDays = Math.max(minDays + 1, minDays + 2);

  return {
    items,
    subtotalBdt,
    discountBdt,
    expressFeeBdt,
    totalBdt,
    suggestedAdvanceBdt,
    estimatedDays:
      totalBdt === 0
        ? { en: 'Select items', bn: 'আইটেম বাছাই করুন' }
        : { en: `${minDays}–${maxDays} Days`, bn: `${minDays}–${maxDays} দিন` },
    hasAnySelection: totalBdt > 0,
  };
}

function normalizeBanglaDigits(raw: string): string {
  return raw.replace(/[\u09E6-\u09EF]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x09e6)
  );
}

function sanitizeSafeText(raw: string, maxLen = 220): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function computeReceiptSecurityCode(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `SEC-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export function validateServiceOrderForm(
  values: ServiceOrderFormValues,
  lang: Language
): ServiceOrderValidation {
  const errors: ServiceOrderValidation['errors'] = {};

  if (!values.clientName.trim()) {
    errors.clientName =
      lang === 'bn'
        ? 'অনুগ্রহ করে আপনার নাম লিখুন।'
        : 'Please enter your full name.';
  }

  const normalizedPhone = normalizeBanglaDigits(values.clientPhone.trim());
  const digits = normalizedPhone.replace(/\D/g, '');
  if (!values.clientPhone.trim() || digits.length < 7) {
    errors.clientPhone =
      lang === 'bn'
        ? 'সঠিক মোবাইল বা হোয়াটসঅ্যাপ নাম্বার দিন।'
        : 'Please enter a valid mobile or WhatsApp number.';
  }

  if (!values.packageTitle.trim()) {
    errors.packageTitle =
      lang === 'bn'
        ? 'একটি সার্ভিস প্যাকেজ বা কাস্টম সার্ভিস নির্বাচন করুন।'
        : 'Please select a service package or customize deliverables.';
  }

  if (!Number.isFinite(values.advanceBdt) || values.advanceBdt < 300) {
    errors.advanceBdt =
      lang === 'bn'
        ? 'বুকিংয়ের জন্য ন্যূনতম অগ্রিম ৳৩০০ বা তার বেশি লিখুন।'
        : 'Minimum advance booking deposit is ৳300.';
  }

  // Enforce sender number / last 4 digits & valid TrxID for bKash / Nagad Send Money safety
  const senderDigits = normalizeBanglaDigits(values.senderNumber.trim()).replace(
    /\D/g,
    ''
  );
  if (senderDigits.length < 4) {
    errors.senderNumber =
      lang === 'bn'
        ? 'যে bKash বা Nagad নম্বর থেকে Send Money করেছেন তার পুরো নম্বর বা শেষ ৪ ডিজিট দিন।'
        : 'Enter your sender bKash/Nagad number or at least the last 4 digits.';
  }

  const trxClean = normalizeBanglaDigits(values.transactionId.trim())
    .replace(/[^A-Za-z0-9\-_]/g, '')
    .toUpperCase();
  if (trxClean.length < 6) {
    errors.transactionId =
      lang === 'bn'
        ? 'Send Money সম্পন্ন করে সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন (কমপক্ষে ৬ অক্ষর)।'
        : 'Enter a valid Transaction ID (TrxID, min 6 characters) after Send Money.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildServiceOrderReceipt(
  values: ServiceOrderFormValues,
  lang: Language,
  data: PortfolioData
): ServiceOrderReceipt {
  const channel = getPaymentChannelById(values.paymentMethod);
  const totalBdt = Math.max(0, Math.round(values.totalBdt));
  const advanceBdt = Math.max(0, Math.round(values.advanceBdt));
  const dueBdt = Math.max(0, totalBdt - advanceBdt);

  const now = new Date();
  const stamp = `${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const orderId = `ORD-${stamp}-${randomCode}`;
  const issuedAt = now.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const clientNameClean = sanitizeSafeText(values.clientName, 80);
  const clientPhoneClean = sanitizeSafeText(normalizeBanglaDigits(values.clientPhone), 32);
  const packageTitleClean = sanitizeSafeText(values.packageTitle, 120);
  const packageSummaryClean = sanitizeSafeText(values.packageSummary, 260);
  const senderNormalized = normalizeBanglaDigits(values.senderNumber.trim()).replace(
    /[^\d+]/g,
    ''
  );
  const senderDigitsOnly = senderNormalized.replace(/\D/g, '');
  const senderLast4 =
    senderDigitsOnly.length >= 4
      ? senderDigitsOnly.slice(-4)
      : senderDigitsOnly || '—';
  const senderClean = sanitizeSafeText(senderNormalized || values.senderNumber, 30) || '—';

  const trxNormalized = normalizeBanglaDigits(values.transactionId.trim())
    .replace(/[^A-Za-z0-9\-_]/g, '')
    .toUpperCase()
    .slice(0, 32);
  const trxClean = trxNormalized || 'PENDING';
  const orgClean = sanitizeSafeText(values.organization, 80) || '—';
  const deadlineClean =
    sanitizeSafeText(values.deadlineNote, 80) ||
    (lang === 'bn' ? 'স্ট্যান্ডার্ড প্রফেশনাল টাইমলাইন' : 'Standard Priority Timeline');
  const briefClean = sanitizeSafeText(values.projectBrief, 220) || '—';

  const verificationCode = computeReceiptSecurityCode(
    `${orderId}|${channel.accountNumber}|${senderLast4}|${trxClean}|${advanceBdt}|${totalBdt}`
  );

  const whatsappText =
    lang === 'bn'
      ? [
          `*${data.profile.brandTitle.bn} — অর্ডার বুকিং ও পেমেন্ট পেন্ডিং রিসিপ্ট (PENDING)*`,
          `অবস্থা: পেমেন্ট যাচাইকরণ অপেক্ষমাণ (PENDING VERIFICATION)`,
          `অর্ডার আইডি: ${orderId}`,
          `রেফারেন্স কোড: ${verificationCode}`,
          `তারিখ: ${issuedAt}`,
          `ক্লায়েন্ট: ${clientNameClean}`,
          `প্রতিষ্ঠান: ${orgClean}`,
          `মোবাইল/WhatsApp: ${clientPhoneClean}`,
          `প্যাকেজ: ${packageTitleClean}`,
          `বিবরণ: ${packageSummaryClean}`,
          `মোট বাজেট: ${formatBdt(totalBdt)}`,
          `দাবিকৃত অগ্রিম (যাচাই বাকি): ${formatBdt(advanceBdt)}`,
          `বাকি প্রাপ্য (ডেলিভারির পর): ${formatBdt(dueBdt)}`,
          `পেমেন্ট মাধ্যম: ${channel.label.bn}`,
          `প্রাপক একাউন্ট নম্বর: ${channel.accountNumber}`,
          `প্রেরকের নম্বর (শেষ ৪ ডিজিট: ${senderLast4}): ${senderClean}`,
          `ট্রানজেকশন নম্বর (TrxID): ${trxClean}`,
          `প্রত্যাশিত সময়: ${deadlineClean}`,
          `প্রজেক্ট নোট: ${briefClean}`,
          `বিঃদ্রঃ: এটি একটি পেমেন্ট পেন্ডিং রিসিপ্ট। টাকা গ্রহণ ও যাচাই সম্পন্ন হলে আপনার WhatsApp-এ ফাইনাল পেমেন্ট কনফার্মেশন রিসিপ্ট পাঠানো হবে।`,
        ].join('\n')
      : [
          `*${data.profile.brandTitle.en} — Order Booking & Payment Pending Receipt (PENDING)*`,
          `Status: PENDING PAYMENT VERIFICATION`,
          `Order ID: ${orderId}`,
          `Reference Code: ${verificationCode}`,
          `Issued: ${issuedAt}`,
          `Client: ${clientNameClean}`,
          `Organization: ${orgClean}`,
          `Phone/WhatsApp: ${clientPhoneClean}`,
          `Package: ${packageTitleClean}`,
          `Scope: ${packageSummaryClean}`,
          `Total Quote: ${formatBdt(totalBdt)}`,
          `Claimed Advance (Pending Verification): ${formatBdt(advanceBdt)}`,
          `Balance Due on Delivery: ${formatBdt(dueBdt)}`,
          `Payment Channel: ${channel.label.en}`,
          `Recipient Account: ${channel.accountNumber}`,
          `Sender Number (Last 4: ${senderLast4}): ${senderClean}`,
          `Transaction ID (TrxID): ${trxClean}`,
          `Target Timeline: ${deadlineClean}`,
          `Brief: ${briefClean}`,
          `Note: Payment is currently PENDING verification. Once received on ${channel.accountNumber}, we will send your Final Payment Received Receipt via WhatsApp.`,
        ].join('\n');

  return {
    orderId,
    verificationCode,
    paymentStatus: 'pending',
    issuedAt,
    clientName: clientNameClean,
    clientPhone: clientPhoneClean,
    organization: orgClean,
    packageTitle: packageTitleClean,
    packageSummary: packageSummaryClean,
    totalBdt,
    advanceBdt,
    dueBdt,
    paymentMethod: values.paymentMethod,
    paymentAccount: channel.accountNumber,
    senderNumber: senderClean,
    senderLast4,
    transactionId: trxClean,
    deadlineNote: deadlineClean,
    projectBrief: briefClean,
    whatsappText,
  };
}

export function confirmServiceOrderReceiptPayment(
  pendingReceipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData
): ServiceOrderReceipt {
  const channel = getPaymentChannelById(pendingReceipt.paymentMethod);
  const confirmedAt = new Date().toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const verificationCode = computeReceiptSecurityCode(
    `PAID|${pendingReceipt.orderId}|${pendingReceipt.paymentAccount}|${pendingReceipt.transactionId}|${pendingReceipt.advanceBdt}`
  );

  const whatsappText =
    lang === 'bn'
      ? [
          `*${data.profile.brandTitle.bn} — ফাইনাল পেমেন্ট কনফার্মেশন রিসিপ্ট (PAYMENT RECEIVED)*`,
          `অবস্থা: পেমেন্ট গ্রহণ সম্পন্ন (PAYMENT RECEIVED & VERIFIED)`,
          `অর্ডার আইডি: ${pendingReceipt.orderId}`,
          `ভেরিফিকেশন কোড: ${verificationCode}`,
          `নিশ্চিতকরণের সময়: ${confirmedAt}`,
          `ক্লায়েন্ট: ${pendingReceipt.clientName}`,
          `প্যাকেজ: ${pendingReceipt.packageTitle}`,
          `মোট বাজেট: ${formatBdt(pendingReceipt.totalBdt)}`,
          `গৃহীত অগ্রিম (Received): ${formatBdt(pendingReceipt.advanceBdt)}`,
          `বাকি প্রাপ্য (ডেলিভারির পর): ${formatBdt(pendingReceipt.dueBdt)}`,
          `পেমেন্ট মাধ্যম: ${channel.shortLabel.bn} (${pendingReceipt.paymentAccount})`,
          `TrxID: ${pendingReceipt.transactionId}`,
          `ধন্যবাদ! আপনার পেমেন্ট সফলভাবে গ্রহণ করা হয়েছে এবং আপনার কাজের প্রক্রিয়া শুরু হয়েছে।`,
        ].join('\n')
      : [
          `*${data.profile.brandTitle.en} — Final Official Receipt (PAYMENT RECEIVED)*`,
          `Status: PAYMENT RECEIVED & VERIFIED`,
          `Order ID: ${pendingReceipt.orderId}`,
          `Verification Code: ${verificationCode}`,
          `Confirmed At: ${confirmedAt}`,
          `Client: ${pendingReceipt.clientName}`,
          `Package: ${pendingReceipt.packageTitle}`,
          `Total Quote: ${formatBdt(pendingReceipt.totalBdt)}`,
          `Advance Received: ${formatBdt(pendingReceipt.advanceBdt)}`,
          `Balance Due on Delivery: ${formatBdt(pendingReceipt.dueBdt)}`,
          `Channel: ${channel.shortLabel.en} (${pendingReceipt.paymentAccount})`,
          `TrxID: ${pendingReceipt.transactionId}`,
          `Thank you! Your advance payment has been received and verified. Work has officially commenced.`,
        ].join('\n');

  return {
    ...pendingReceipt,
    paymentStatus: 'received',
    verificationCode,
    issuedAt: confirmedAt,
    whatsappText,
  };
}

export function buildServiceOrderWhatsAppUrl(
  receipt: ServiceOrderReceipt,
  whatsappPrimary: string
): string {
  return buildWhatsAppUrl(whatsappPrimary, receipt.whatsappText);
}

export function buildClientFinalReceiptWhatsAppUrl(
  receipt: ServiceOrderReceipt
): string {
  const normalized = normalizeBanglaDigits(receipt.clientPhone).replace(/[^\d+]/g, '');
  const digits = normalized.replace(/\D/g, '');
  const target =
    digits.startsWith('01') && digits.length === 11
      ? `88${digits}`
      : digits.startsWith('880')
        ? digits
        : digits;
  return buildWhatsAppUrl(target, receipt.whatsappText);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export interface ServiceOrderReceiptAssets {
  pdfBlob: Blob;
  pdfBytes: Uint8Array;
  pdfUrl: string;
  pdfDataUrl: string;
  pngUrl: string;
  pngDataUrl: string;
  filename: string;
  pngFilename: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function drawVerificationQrMatrix(
  ctx: CanvasRenderingContext2D,
  seed: string,
  x: number,
  y: number,
  size: number,
  darkColor: string
) {
  const cells = 11;
  const cell = size / cells;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 6, y - 6, size + 12, size + 12);
  ctx.strokeStyle = '#DFD8CA';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 6, y - 6, size + 12, size + 12);

  const isFinder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);

  ctx.fillStyle = darkColor;
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      let filled = false;
      if (isFinder(r, c)) {
        const lr = r >= cells - 3 ? r - (cells - 3) : r;
        const lc = c >= cells - 3 ? c - (cells - 3) : c;
        filled = lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1);
      } else {
        hash = Math.imul(hash ^ ((r + 1) * 73856093) ^ ((c + 1) * 19349663), 16777619);
        hash ^= hash >>> 13;
        filled = ((hash >>> 8) & 1) === 1;
      }
      if (filled) {
        ctx.fillRect(
          Math.round(x + c * cell),
          Math.round(y + r * cell),
          Math.max(1, Math.floor(cell - 0.5)),
          Math.max(1, Math.floor(cell - 0.5))
        );
      }
    }
  }
}

let cachedEmblemImagePromise: Promise<HTMLImageElement | null> | null = null;

function loadReceiptEmblemImage(): Promise<HTMLImageElement | null> {
  if (typeof document === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve(null);
  }
  if (cachedEmblemImagePromise) return cachedEmblemImagePromise;

  cachedEmblemImagePromise = (async () => {
    try {
      const emblemUrl = resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png');
      const emblemRes = await Promise.race([
        fetch(emblemUrl, { credentials: 'same-origin' }).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      if (!emblemRes || !emblemRes.ok) return null;
      const emblemBlob = await emblemRes.blob();
      const emblemObjectUrl = URL.createObjectURL(emblemBlob);
      return await new Promise<HTMLImageElement | null>((resolve) => {
        const emblem = new Image();
        let done = false;
        const finish = (ok: boolean) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          URL.revokeObjectURL(emblemObjectUrl);
          resolve(ok && emblem.naturalWidth > 0 ? emblem : null);
        };
        const timer = setTimeout(() => finish(false), 500);
        emblem.onload = () => finish(true);
        emblem.onerror = () => finish(false);
        emblem.src = emblemObjectUrl;
      });
    } catch {
      return null;
    }
  })().then((img) => {
    if (!img) cachedEmblemImagePromise = null;
    return img;
  });

  return cachedEmblemImagePromise;
}

export async function renderServiceOrderReceiptCanvas(
  receipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;

  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 150)),
    ]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSans =
    lang === 'bn'
      ? '"Hind Siliguri", "Plus Jakarta Sans", sans-serif'
      : '"Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  const fontSerif = '"Playfair Display", Georgia, serif';
  const fontMono = '"JetBrains Mono", monospace';

  // Alabaster Luxury Paper Surface
  ctx.fillStyle = '#F6F4EF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer Gold Hairline
  ctx.strokeStyle = '#C9A24D';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // Top Sovereign Obsidian Header Block
  ctx.fillStyle = '#0B0D12';
  ctx.fillRect(36, 36, canvas.width - 72, 236);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(36, 266, canvas.width - 72, 6);

  // Draw official brand emblem (cached blob image with crisp monogram fallback)
  const emblemImg = await loadReceiptEmblemImage();
  if (emblemImg) {
    ctx.drawImage(emblemImg, 84, 86, 92, 92);
  } else {
    ctx.fillStyle = '#151923';
    ctx.fillRect(84, 86, 92, 92);
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(84, 86, 92, 92);
    ctx.fillStyle = '#E5C158';
    ctx.font = `700 32px ${fontSerif}`;
    ctx.textAlign = 'center';
    ctx.fillText('MI', 130, 144);
    ctx.textAlign = 'left';
  }

  const isReceived = receipt.paymentStatus === 'received';

  ctx.fillStyle = isReceived ? '#6EE7B7' : '#FCD34D';
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText(
    isReceived
      ? 'FINAL OFFICIAL RECEIPT · PAYMENT RECEIVED'
      : 'ORDER BOOKING · PAYMENT PENDING VERIFICATION',
    198,
    110
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 40px ${fontSerif}`;
  ctx.fillText(data.profile.brandTitle[lang], 198, 160);

  ctx.fillStyle = '#C7C2B6';
  ctx.font = `500 20px ${fontSans}`;
  ctx.fillText(
    `${data.profile.name[lang]} · RNI Graphics · ${data.contact.whatsappPrimary}`,
    198,
    202
  );

  // Right Order ID badge
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E5C158';
  ctx.font = `700 22px ${fontMono}`;
  ctx.fillText(receipt.orderId, canvas.width - 84, 118);
  ctx.fillStyle = isReceived ? '#6EE7B7' : '#FCD34D';
  ctx.font = `700 17px ${fontMono}`;
  ctx.fillText(
    `${receipt.verificationCode} · ${isReceived ? 'RECEIVED' : 'PENDING'}`,
    canvas.width - 84,
    150
  );
  ctx.fillStyle = '#C7C2B6';
  ctx.font = `500 17px ${fontSans}`;
  ctx.fillText(receipt.issuedAt, canvas.width - 84, 184);
  ctx.textAlign = 'left';

  // White Inner Card
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(72, 304, canvas.width - 144, 1292);
  ctx.strokeStyle = '#DFD8CA';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 304, canvas.width - 144, 1292);

  let y = 334;
  const left = 114;
  const right = canvas.width - 114;
  const colMid = 640;

  // Explicit Payment Status Banner inside PDF (wrapped safely)
  const bannerText = isReceived
    ? lang === 'bn'
      ? 'স্ট্যাটাস: পেমেন্ট গ্রহণ ও যাচাই সম্পন্ন (PAYMENT RECEIVED)'
      : 'STATUS: PAYMENT RECEIVED & VERIFIED — THANK YOU'
    : lang === 'bn'
      ? 'স্ট্যাটাস: পেমেন্ট পেন্ডিং (PENDING) — যাচাই শেষে WhatsApp-এ ফাইনাল রিসিপ্ট যাবে'
      : 'STATUS: PAYMENT PENDING — Final Receipt will be sent via WhatsApp once verified';
  ctx.font = `700 18px ${fontSans}`;
  const bannerLines = wrapCanvasLines(ctx, bannerText, right - left - 44).slice(0, 2);
  const bannerH = bannerLines.length > 1 ? 82 : 66;
  ctx.fillStyle = isReceived ? '#ECFDF5' : '#FFFBEB';
  ctx.fillRect(left, y, right - left, bannerH);
  ctx.strokeStyle = isReceived ? '#10B981' : '#F59E0B';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, y, right - left, bannerH);
  ctx.fillStyle = isReceived ? '#065F46' : '#92400E';
  bannerLines.forEach((line, idx) => {
    const lineY = bannerLines.length > 1 ? y + 32 + idx * 28 : y + 40;
    ctx.fillText(line, left + 22, lineY);
  });
  y += bannerH + 34;

  // Client & Package Details
  ctx.fillStyle = '#9E7322';
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText('CLIENT & ORDER SUMMARY', left, y);
  y += 36;

  const pairs: Array<[string, string]> = [
    [lang === 'bn' ? 'ক্লায়েন্টের নাম' : 'Client Name', receipt.clientName],
    [lang === 'bn' ? 'ফোন / WhatsApp' : 'Phone / WhatsApp', receipt.clientPhone],
    [lang === 'bn' ? 'প্রতিষ্ঠান' : 'Organization', receipt.organization],
    [lang === 'bn' ? 'প্রত্যাশিত সময়' : 'Target Timeline', receipt.deadlineNote],
  ];

  pairs.forEach(([k, v], i) => {
    const px = i % 2 === 0 ? left : colMid;
    const py = y + Math.floor(i / 2) * 76;
    ctx.fillStyle = '#6A6E78';
    ctx.font = `600 16px ${fontSans}`;
    ctx.fillText(k, px, py);
    ctx.fillStyle = '#0B0D12';
    ctx.font = `700 21px ${fontSans}`;
    ctx.fillText(v.slice(0, 34), px, py + 30);
  });

  y += 166;
  ctx.strokeStyle = '#EDE8DD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(right, y);
  ctx.stroke();

  y += 42;
  ctx.fillStyle = '#9E7322';
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText('SELECTED SERVICE & SCOPE', left, y);
  y += 38;

  ctx.fillStyle = '#0B0D12';
  ctx.font = `700 26px ${fontSans}`;
  const titleLines = wrapCanvasLines(ctx, receipt.packageTitle, right - left).slice(0, 2);
  for (const line of titleLines) {
    ctx.fillText(line, left, y);
    y += 34;
  }

  ctx.fillStyle = '#4A4E58';
  ctx.font = `500 19px ${fontSans}`;
  const summaryLines = wrapCanvasLines(ctx, receipt.packageSummary, right - left).slice(0, 3);
  for (const line of summaryLines) {
    ctx.fillText(line, left, y);
    y += 28;
  }

  // Payment Breakdown Ledger
  y += 22;
  const ledgerHeight = 224;
  ctx.fillStyle = '#0B0D12';
  ctx.fillRect(left, y, right - left, ledgerHeight);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, y, right - left, ledgerHeight);

  const channel = getPaymentChannelById(receipt.paymentMethod);
  ctx.fillStyle = '#E5C158';
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText(
    isReceived ? 'CONFIRMED PAYMENT LEDGER' : 'BOOKING & PENDING ADVANCE LEDGER',
    left + 30,
    y + 40
  );

  const ledgerRows: Array<[string, string, string]> = [
    [
      lang === 'bn' ? 'মোট প্যাকেজ মূল্য' : 'Total Order Quote',
      formatBdt(receipt.totalBdt),
      '#FFFFFF',
    ],
    [
      isReceived
        ? lang === 'bn'
          ? 'গৃহীত অগ্রিম (Received)'
          : 'Advance Received'
        : lang === 'bn'
          ? 'দাবিকৃত অগ্রিম (Pending)'
          : 'Claimed Advance (Pending)',
      formatBdt(receipt.advanceBdt),
      isReceived ? '#6EE7B7' : '#FCD34D',
    ],
    [
      lang === 'bn' ? 'বাকি প্রাপ্য (ডেলিভারি শেষে)' : 'Balance Due on Delivery',
      formatBdt(receipt.dueBdt),
      '#E5C158',
    ],
  ];

  ledgerRows.forEach(([label, val, color], idx) => {
    const ly = y + 86 + idx * 44;
    ctx.fillStyle = '#C7C2B6';
    ctx.font = `600 20px ${fontSans}`;
    ctx.fillText(label, left + 30, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = `700 24px ${fontMono}`;
    ctx.fillText(val, right - 30, ly);
    ctx.textAlign = 'left';
  });

  y += ledgerHeight + 44;
  ctx.fillStyle = '#9E7322';
  ctx.font = `700 18px ${fontMono}`;
  ctx.fillText(
    isReceived
      ? 'VERIFIED PAYMENT & TRANSACTION DETAILS'
      : 'SUBMITTED SEND MONEY REFERENCE (PENDING VERIFICATION)',
    left,
    y
  );
  y += 38;

  const paymentDetails: Array<[string, string]> = [
    [lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Channel', channel.shortLabel[lang]],
    [lang === 'bn' ? 'প্রাপক একাউন্ট নম্বর' : 'Recipient Account', receipt.paymentAccount],
    [
      lang === 'bn'
        ? `সেন্ডার নম্বর (শেষ ৪: ${receipt.senderLast4})`
        : `Sender (Last 4: ${receipt.senderLast4})`,
      receipt.senderNumber,
    ],
    [lang === 'bn' ? 'TrxID / ট্রানজেকশন নম্বর' : 'Transaction ID (TrxID)', receipt.transactionId],
  ];

  paymentDetails.forEach(([k, v], i) => {
    const px = i % 2 === 0 ? left : colMid;
    const py = y + Math.floor(i / 2) * 72;
    ctx.fillStyle = '#6A6E78';
    ctx.font = `600 16px ${fontSans}`;
    ctx.fillText(k, px, py);
    ctx.fillStyle = '#0B0D12';
    ctx.font = `700 20px ${fontSans}`;
    ctx.fillText(v.slice(0, 36), px, py + 28);
  });

  y += 156;
  ctx.fillStyle = '#6A6E78';
  ctx.font = `600 16px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'প্রজেক্ট নোট / নির্দেশনা' : 'Project Notes', left, y);
  y += 28;
  ctx.fillStyle = '#222630';
  ctx.font = `500 18px ${fontSans}`;
  for (const line of wrapCanvasLines(ctx, receipt.projectBrief, right - left - 180).slice(0, 2)) {
    ctx.fillText(line, left, y);
    y += 26;
  }

  // Deterministic Verification QR Seal on bottom right of receipt card
  drawVerificationQrMatrix(
    ctx,
    `${receipt.orderId}|${receipt.verificationCode}|${receipt.transactionId}`,
    right - 134,
    1428,
    118,
    '#0B0D12'
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = isReceived ? '#065F46' : '#92400E';
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillText(receipt.verificationCode, right - 75, 1570);
  ctx.textAlign = 'left';

  // Footer Signature Line
  ctx.fillStyle = '#9E7322';
  ctx.font = `italic 700 30px ${fontSerif}`;
  ctx.fillText('Md. Ibrahim', left, 1656);
  ctx.fillStyle = '#555964';
  ctx.font = `500 17px ${fontSans}`;
  ctx.fillText(
    `Founder, RNI Graphics · ${data.contact.whatsappPrimary} · ${data.contact.email}`,
    left,
    1690
  );

  return canvas;
}

export async function buildServiceOrderReceiptAssets(
  receipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData
): Promise<ServiceOrderReceiptAssets | null> {
  try {
    const canvas = await renderServiceOrderReceiptCanvas(receipt, lang, data);
    if (!canvas) return null;

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    });
    const pngUrl = pngBlob ? URL.createObjectURL(pngBlob) : pngDataUrl;
    const base64 = jpegDataUrl.split(',')[1];
    if (!base64) return null;

    const pdfBytes = buildSinglePagePdfFromJpeg(
      base64ToBytes(base64),
      canvas.width,
      canvas.height
    );
    if (!isValidPdfBytes(pdfBytes)) return null;

    const pdfBlob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const pdfDataUrl = `data:application/pdf;base64,${bytesToBase64(pdfBytes)}`;
    const isReceived = receipt.paymentStatus === 'received';
    const prefix = isReceived ? 'Payment_Received_Receipt' : 'Pending_Order_Receipt';

    return {
      pdfBlob,
      pdfBytes,
      pdfUrl,
      pdfDataUrl,
      pngUrl,
      pngDataUrl,
      filename: `${prefix}_${receipt.orderId}.pdf`,
      pngFilename: `${prefix}_${receipt.orderId}.png`,
    };
  } catch {
    return null;
  }
}

export function buildServiceOrderReceiptHtml(
  receipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData
): string {
  const isReceived = receipt.paymentStatus === 'received';
  const channel = getPaymentChannelById(receipt.paymentMethod);
  const titleLabel = isReceived
    ? lang === 'bn'
      ? 'চূড়ান্ত অফিশিয়াল পেমেন্ট রিসিপ্ট'
      : 'Final Official Payment Receipt'
    : lang === 'bn'
      ? 'বুকিং ও পেমেন্ট পেন্ডিং রিসিপ্ট'
      : 'Booking & Pending Payment Receipt';
  const statusBanner = isReceived
    ? lang === 'bn'
      ? 'পেমেন্ট গ্রহণ ও যাচাই সম্পন্ন (PAYMENT RECEIVED)'
      : 'PAYMENT RECEIVED & VERIFIED — THANK YOU'
    : lang === 'bn'
      ? 'পেমেন্ট যাচাইকরণ অপেক্ষমাণ (PENDING) — ০১৭৫২৭৩৬৩১১ যাচাই শেষে WhatsApp-এ ফাইনাল রিসিপ্ট পাঠানো হবে'
      : 'PAYMENT PENDING VERIFICATION — Final Receipt will be sent via WhatsApp once verified on 01752736311';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeXml(receipt.orderId)} - ${escapeXml(titleLabel)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Plus Jakarta Sans', 'Hind Siliguri', Arial, sans-serif; background: #f6f4ef; color: #0b0d12; padding: 24px; }
  .sheet { max-width: 780px; margin: 0 auto; background: #ffffff; border: 2px solid #c9a24d; border-radius: 14px; overflow: hidden; }
  .header { background: #0b0d12; color: #ffffff; padding: 24px 28px; border-bottom: 4px solid #d4af37; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .status-tag { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; color: ${isReceived ? '#6ee7b7' : '#fcd34d'}; text-transform: uppercase; }
  .brand { font-size: 26px; font-weight: 700; margin: 6px 0 4px; font-family: 'Playfair Display', Georgia, serif; }
  .sub { font-size: 13px; color: #c7c2b6; }
  .right { text-align: right; font-family: monospace; }
  .order-id { font-size: 16px; font-weight: 700; color: #e5c158; }
  .sec { font-size: 12px; margin-top: 4px; color: ${isReceived ? '#6ee7b7' : '#fcd34d'}; }
  .body { padding: 24px 28px; }
  .banner { padding: 12px 16px; border-radius: 8px; border: 1.5px solid ${isReceived ? '#10b981' : '#f59e0b'}; background: ${isReceived ? '#ecfdf5' : '#fffbeb'}; color: ${isReceived ? '#065f46' : '#92400e'}; font-size: 13px; font-weight: 700; margin-bottom: 20px; }
  .section-title { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; color: #9e7322; text-transform: uppercase; margin: 18px 0 10px; font-family: monospace; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; }
  .label { font-size: 11px; color: #6a6e78; font-weight: 600; }
  .val { font-size: 15px; font-weight: 700; color: #0b0d12; margin-top: 3px; word-break: break-word; }
  .ledger { background: #0b0d12; color: #ffffff; border: 1.5px solid #d4af37; border-radius: 10px; padding: 16px 20px; margin: 20px 0; }
  .ledger-row { display: flex; justify-content: space-between; font-size: 15px; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
  .ledger-row:last-child { border-bottom: 0; }
  .footer { border-top: 1px solid #ede8dd; margin-top: 22px; padding-top: 16px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #555964; }
  @media print { body { background: #ffffff; padding: 0; } .sheet { border-radius: 0; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="status-tag">${isReceived ? 'FINAL OFFICIAL RECEIPT · PAYMENT RECEIVED' : 'ORDER BOOKING · PAYMENT PENDING VERIFICATION'}</div>
        <div class="brand">${escapeXml(data.profile.brandTitle[lang])}</div>
        <div class="sub">${escapeXml(data.profile.name[lang])} · RNI Graphics · ${escapeXml(data.contact.whatsappPrimary)}</div>
      </div>
      <div class="right">
        <div class="order-id">${escapeXml(receipt.orderId)}</div>
        <div class="sec">${escapeXml(receipt.verificationCode)} · ${isReceived ? 'RECEIVED' : 'PENDING'}</div>
        <div class="sub" style="margin-top:4px">${escapeXml(receipt.issuedAt)}</div>
      </div>
    </div>
    <div class="body">
      <div class="banner">${escapeXml(statusBanner)}</div>
      <div class="section-title">CLIENT &amp; ORDER SUMMARY</div>
      <div class="grid">
        <div><div class="label">${lang === 'bn' ? 'ক্লায়েন্ট' : 'Client Name'}</div><div class="val">${escapeXml(receipt.clientName)}</div></div>
        <div><div class="label">${lang === 'bn' ? 'ফোন / WhatsApp' : 'Phone / WhatsApp'}</div><div class="val">${escapeXml(receipt.clientPhone)}</div></div>
        <div><div class="label">${lang === 'bn' ? 'প্রতিষ্ঠান' : 'Organization'}</div><div class="val">${escapeXml(receipt.organization)}</div></div>
        <div><div class="label">${lang === 'bn' ? 'সময়সীমা' : 'Target Timeline'}</div><div class="val">${escapeXml(receipt.deadlineNote)}</div></div>
      </div>
      <div class="section-title">SELECTED SERVICE &amp; SCOPE</div>
      <div class="val" style="font-size:17px">${escapeXml(receipt.packageTitle)}</div>
      <p style="font-size:13px;color:#4a4e58;margin:6px 0 0">${escapeXml(receipt.packageSummary)}</p>
      <div class="ledger">
        <div class="ledger-row"><span>${lang === 'bn' ? 'মোট প্যাকেজ মূল্য' : 'Total Order Quote'}</span><strong>${escapeXml(formatBdt(receipt.totalBdt))}</strong></div>
        <div class="ledger-row"><span>${isReceived ? (lang === 'bn' ? 'গৃহীত অগ্রিম (Received)' : 'Advance Received') : (lang === 'bn' ? 'দাবিকৃত অগ্রিম (Pending)' : 'Claimed Advance (Pending)')}</span><strong style="color:${isReceived ? '#6ee7b7' : '#fcd34d'}">${escapeXml(formatBdt(receipt.advanceBdt))}</strong></div>
        <div class="ledger-row"><span>${lang === 'bn' ? 'বাকি প্রাপ্য (কাজ শেষে)' : 'Balance Due on Delivery'}</span><strong style="color:#e5c158">${escapeXml(formatBdt(receipt.dueBdt))}</strong></div>
      </div>
      <div class="section-title">${isReceived ? 'VERIFIED PAYMENT DETAILS' : 'SUBMITTED SEND MONEY REFERENCE (PENDING)'}</div>
      <div class="grid">
        <div><div class="label">${lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Payment Channel'}</div><div class="val">${escapeXml(channel.shortLabel[lang])}</div></div>
        <div><div class="label">${lang === 'bn' ? 'প্রাপক নম্বর' : 'Recipient Account'}</div><div class="val">${escapeXml(receipt.paymentAccount)}</div></div>
        <div><div class="label">${lang === 'bn' ? `প্রেরক (শেষ ৪: ${receipt.senderLast4})` : `Sender (Last 4: ${receipt.senderLast4})`}</div><div class="val">${escapeXml(receipt.senderNumber)}</div></div>
        <div><div class="label">TrxID</div><div class="val">${escapeXml(receipt.transactionId)}</div></div>
      </div>
      <div class="footer">
        <div><strong style="font-family:Georgia,serif;font-style:italic;font-size:18px;color:#9e7322">Md. Ibrahim</strong><br/>Founder, RNI Graphics · ${escapeXml(data.contact.email)}</div>
        <div style="font-family:monospace;font-weight:700">${escapeXml(receipt.verificationCode)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadServiceOrderHtmlFallback(
  receipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData
): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const html = buildServiceOrderReceiptHtml(receipt, lang, data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const prefix = receipt.paymentStatus === 'received' ? 'Payment_Received_Receipt' : 'Pending_Order_Receipt';
    const ok = triggerBlobUrlDownload(url, `${prefix}_${receipt.orderId}.html`);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return ok;
  } catch {
    return false;
  }
}

export async function downloadServiceOrderPdf(
  receipt: ServiceOrderReceipt,
  lang: Language,
  data: PortfolioData,
  prebuiltAssets?: ServiceOrderReceiptAssets | null
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    if (prebuiltAssets) {
      const ok = triggerBlobUrlDownload(prebuiltAssets.pdfUrl, prebuiltAssets.filename);
      if (ok) return true;
      return triggerBlobUrlDownload(prebuiltAssets.pdfDataUrl, prebuiltAssets.filename);
    }

    const assets = await buildServiceOrderReceiptAssets(receipt, lang, data);
    if (!assets) {
      return downloadServiceOrderHtmlFallback(receipt, lang, data);
    }
    const ok = triggerBlobUrlDownload(assets.pdfUrl, assets.filename);
    if (!ok) {
      triggerBlobUrlDownload(assets.pdfDataUrl, assets.filename);
    }
    setTimeout(() => URL.revokeObjectURL(assets.pdfUrl), 60000);
    return true;
  } catch {
    return downloadServiceOrderHtmlFallback(receipt, lang, data);
  }
}
