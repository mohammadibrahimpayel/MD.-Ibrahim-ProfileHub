export type Language = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';
export type GalleryCategory = 'all' | 'setup' | 'design' | 'media';
export type FaqCategory = 'all' | 'it-web' | 'agency-design' | 'hiring';

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: LocalizedText;
  summary: LocalizedText;
  deliverables: {
    en: string[];
    bn: string[];
  };
}

export interface EducationItem {
  id: string;
  degree: LocalizedText;
  institution: LocalizedText;
  period: LocalizedText;
  details: LocalizedText;
}

export interface ExperienceItem {
  id: string;
  role: LocalizedText;
  organization: LocalizedText;
  period: LocalizedText;
  highlights: {
    en: string[];
    bn: string[];
  };
}

export interface CourseItem {
  id: string;
  title: LocalizedText;
  provider: LocalizedText;
  status: LocalizedText;
}

export interface GalleryItem {
  id: string;
  category: Exclude<GalleryCategory, 'all'>;
  imageUrl: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  dateLabel: LocalizedText;
  aspect: 'wide' | 'standard';
  focalPoint?: 'top' | 'upper' | 'center';
}

export interface ReviewItem {
  id: string;
  authorName: LocalizedText;
  authorRole: LocalizedText;
  organization: LocalizedText;
  initials: string;
  serviceTag: LocalizedText;
  rating: number;
  dateLabel: LocalizedText;
  quote: LocalizedText;
  verifiedLabel: LocalizedText;
}

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: LocalizedText;
  answer: LocalizedText;
}

export interface VideoReelChapter {
  timeSeconds: number;
  timeLabel: string;
  label: LocalizedText;
}

export interface ProfileVideoReel {
  videoUrl: string;
  posterUrl: string;
  durationLabel: LocalizedText;
  kicker: LocalizedText;
  title: LocalizedText;
  tagline: LocalizedText;
  chapters: VideoReelChapter[];
}

export interface AssistantPersonaEntry {
  id: 'primary' | 'secondary' | 'tertiary';
  name: LocalizedText;
  title: LocalizedText;
  voiceGender: 'female' | 'male';
}

export interface PortfolioData {
  profile: {
    name: LocalizedText;
    brandTitle: LocalizedText;
    kicker: LocalizedText;
    heroHeadline: LocalizedText;
    heroLead: LocalizedText;
    portraitUrl: string;
    cvPdfUrl: string;
    availabilityLabel: LocalizedText;
    aboutSummary: LocalizedText;
    fatherName: LocalizedText;
    motherName: LocalizedText;
    birthDate: LocalizedText;
    bloodGroup: LocalizedText;
    nationality: LocalizedText;
    religion: LocalizedText;
    presentAddress: LocalizedText;
    permanentAddress: LocalizedText;
    languages: LocalizedText;
  };
  contact: {
    email: string;
    emails?: string[];
    whatsappPrimary: string;
    personalNumbers: string[];
    serviceHotlines24x7: string[];
    linkedin: string;
    instagram: string;
    facebook: string;
    facebookPersonalPage?: string;
    facebookRniGraphicsPage?: string;
    youtubeChannel?: string;
    behance: string;
  };
  metrics: Array<{
    value: LocalizedText;
    label: LocalizedText;
  }>;
  services: ServiceItem[];
  education: EducationItem[];
  experience: ExperienceItem[];
  courses: CourseItem[];
  skills: Array<{
    name: LocalizedText;
    category: LocalizedText;
  }>;
  gallery: GalleryItem[];
  reviews: ReviewItem[];
  faqs: FaqItem[];
  videoReel?: ProfileVideoReel;
  assistantPersonas?: AssistantPersonaEntry[];
  galleryVersion?: number;
}

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  galleryVersion: 4,
  profile: {
    name: {
      en: 'Md. Ibrahim',
      bn: 'মোঃ ইব্রাহিম',
    },
    brandTitle: {
      en: 'Ibrahim ProfileHub',
      bn: 'Ibrahim ProfileHub',
    },
    kicker: {
      en: 'Computer Science Engineer-in-Training · RNI Graphics Founder · Chattogram',
      bn: 'কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি · প্রতিষ্ঠাতা, RNI Graphics · চট্টগ্রাম',
    },
    heroHeadline: {
      en: 'Precision Digital Operations, Brand Media & AI Web Execution',
      bn: 'আধুনিক ডিজিটাল অপারেশন, ব্র্যান্ড মিডিয়া ও এআই-সমর্থিত ওয়েব সমাধান',
    },
    heroLead: {
      en: 'Computer Science & Technology scholar at National Polytechnic College, Founder of RNI Graphics, and an active IT & ICT researcher since 2016. Combining nearly a decade of hands-on online and technology expertise with corporate brand design, video production, e-commerce operations, and AI-accelerated web development.',
      bn: 'ন্যাশনাল পলিটেকনিক কলেজের কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি বিভাগের শিক্ষার্থী, RNI Graphics-এর প্রতিষ্ঠাতা এবং ২০১৬ সাল থেকে আইটি সেক্টর, তথ্য ও যোগাযোগ প্রযুক্তি ও অনলাইন কার্যক্রমে নিরবচ্ছিন্ন গবেষণায় যুক্ত। দীর্ঘদিনের বাস্তব প্রযুক্তিগত অভিজ্ঞতার সমন্বয়ে ই-কমার্স ম্যানেজমেন্ট, কর্পোরেট ব্র্যান্ড ডিজাইন, মার্কেটিং ভিডিও ও আধুনিক ওয়েব সমাধান প্রদান করি।',
    },
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2025-08-01_at_20.22.55_2de43de6_5f145837.jpg',
    cvPdfUrl: '/assets/aistudio/Curriculum_Vitae_-_Md._Ibrahim__6__eb9c964b.pdf',
    availabilityLabel: {
      en: 'Open to High-Impact On-Site (Chattogram) & Remote Roles · Immediate Value',
      bn: 'চট্টগ্রামে অফিস (অন-সাইট) ও রিমোট কর্পোরেট পদের জন্য প্রস্তুত · প্রথম দিন থেকেই কার্যকর অবদান',
    },
    aboutSummary: {
      en: 'Since 2016, from a young age, I have been deeply immersed in the IT sector, Information & Communication Technology (ICT), online digital workflows, and continuous technology research—constantly learning, testing, and applying emerging tools in real work. Building on that foundation, I founded and led RNI Graphics with collaborative teams, partnered with companies including TechZafra, AirCon Expert, and Gadget Land as a Video Editor & Graphic Designer, and am pursuing a Diploma in Computer Science & Technology.',
      bn: '২০১৬ সাল থেকে, ছোটবেলা থেকেই আইটি সেক্টর, তথ্য ও যোগাযোগ প্রযুক্তি (ICT), অনলাইনে নানাবিধ কাজ এবং আধুনিক টেকনোলজি নিয়ে আমি গভীরভাবে চিন্তাভাবনা, গবেষণা ও নিয়মিত জ্ঞানার্জন করে আসছি—এবং তা বাস্তব কাজে প্রয়োগ করছি। এই দীর্ঘ অভিজ্ঞতার ভিত্তিতে নিজস্ব এজেন্সি RNI Graphics প্রতিষ্ঠার পাশাপাশি TechZafra, AirCon Expert ও Gadget Land - গ্যাজেট ল্যান্ডসহ অসংখ্য প্রতিষ্ঠানের সাথে গ্রাফিক ডিজাইন, ভিডিও এডিটিং ও ডিজিটাল অপারেশনে কাজ করেছি।',
    },
    fatherName: {
      en: 'Nasir Mia (Expatriate)',
      bn: 'নাছির মিয়া (প্রবাসী)',
    },
    motherName: {
      en: 'Roksana Begum (Housewife)',
      bn: 'রোকছানা বেগম (গৃহিণী)',
    },
    birthDate: {
      en: '24 April 2007',
      bn: '২৪ এপ্রিল ২০০৭',
    },
    bloodGroup: {
      en: 'O+ (Positive)',
      bn: 'O+ (ও পজিটিভ)',
    },
    nationality: {
      en: 'Bangladeshi',
      bn: 'বাংলাদেশী',
    },
    religion: {
      en: 'Islam',
      bn: 'ইসলাম',
    },
    presentAddress: {
      en: 'Halishahar B-Block, Chattogram',
      bn: 'হালিশহর বি-ব্লক, চট্টগ্রাম',
    },
    permanentAddress: {
      en: 'Mushapur, Sandwip, Chattogram',
      bn: 'মুছাপুর, সন্দ্বীপ, চট্টগ্রাম',
    },
    languages: {
      en: 'Bengali (Native), English (Working)',
      bn: 'বাংলা (মাতৃভাষা), ইংরেজি (কার্যকর দক্ষতা)',
    },
  },
  contact: {
    email: 'mohammadibrahimbd23@gmail.com',
    emails: ['mohammadibrahimbd23@gmail.com', 'rnigraphicsbd@gmail.com'],
    whatsappPrimary: '+8801752736311',
    personalNumbers: ['+8801752736311', '+8801887133164'],
    serviceHotlines24x7: ['+8809611525249', '+8809697136311'],
    linkedin: 'https://www.linkedin.com/in/mohammad-ibrahim-payel',
    instagram: 'https://www.instagram.com/mohammad_ibrahim_payel',
    facebook: 'https://www.facebook.com/mohammadibrahimpayel1',
    facebookPersonalPage: 'https://www.facebook.com/mohammadibrahimeditz',
    facebookRniGraphicsPage: 'https://www.facebook.com/rnigraphics',
    youtubeChannel: 'https://www.youtube.com/@mohammadibrahimeditz225',
    behance: 'https://www.behance.net/mohammadibrahimeditz',
  },
  metrics: [
    {
      value: { en: 'Since 2016', bn: '২০১৬ থেকে' },
      label: { en: 'IT, ICT & Online Tech Research', bn: 'আইটি, তথ্যপ্রযুক্তি ও অনলাইন গবেষণা' },
    },
    {
      value: { en: 'RNI Graphics', bn: 'RNI Graphics' },
      label: { en: 'Agency Founder & Team Lead', bn: 'প্রতিষ্ঠাতা ও ক্রিয়েটিভ লিড' },
    },
    {
      value: { en: 'Diploma CST', bn: 'ডিপ্লোমা (CST)' },
      label: { en: 'National Polytechnic College', bn: 'ন্যাশনাল পলিটেকনিক কলেজ' },
    },
    {
      value: { en: '24/7 Support', bn: '২৪/৭ সাপোর্ট' },
      label: { en: 'Dedicated Client & IT Support', bn: 'নিরবচ্ছিন্ন ক্লায়েন্ট ও আইটি সাপোর্ট' },
    },
  ],
  services: [
    {
      id: 'srv-ecommerce',
      index: '01.',
      title: {
        en: 'E-Commerce Operations & Page Management',
        bn: 'ই-কমার্স অপারেশন ও সোশ্যাল পেজ ম্যানেজমেন্ট',
      },
      summary: {
        en: 'Full-cycle store & page governance: rapid inbox response, order verification calls, courier coordination, and accurate daily sales ledgers.',
        bn: 'অর্ডার গ্রহণ, কনফার্মেশন কল, গ্রাহকের দ্রুত ইনবক্স সমাধান, কুরিয়ার সমন্বয় এবং দৈনিক বিক্রয় ও হিসাবের সুশৃঙ্খল রেকর্ড সংরক্ষণ।',
      },
      deliverables: {
        en: ['Order Intake & Verification', 'SLA-Focused Inbox Management', 'Daily Sales & Ledger Reporting'],
        bn: ['অর্ডার গ্রহণ ও কনফার্মেশন', 'দ্রুত ইনবক্স ও কমেন্ট ম্যানেজমেন্ট', 'দৈনিক বিক্রয় ও লেজার রিপোর্টিং'],
      },
    },
    {
      id: 'srv-branding',
      index: '02.',
      title: {
        en: 'Corporate Graphic Design & Brand Identity',
        bn: 'কর্পোরেট গ্রাফিক ডিজাইন ও ব্র্যান্ড আইডেন্টিটি',
      },
      summary: {
        en: 'High-clarity Facebook & Instagram campaign visuals, executive promotional layouts, and persuasive bilingual copy engineered for brand authority.',
        bn: 'ফেসবুক ও ইনস্টাগ্রামের জন্য আধুনিক ক্যাম্পেইন ভিজ্যুয়াল, কর্পোরেট লেআউট এবং নির্ভুল বাংলা-ইংরেজি ক্যাপশনের মাধ্যমে ব্র্যান্ডের আস্থা বৃদ্ধি।',
      },
      deliverables: {
        en: ['Campaign Post & Ad Creatives', 'Executive Bilingual Copywriting', 'Cohesive Brand Guidelines'],
        bn: ['ক্যাম্পেইন ও অ্যাড ক্রিয়েটিভ ডিজাইন', 'প্রফেশনাল বাংলা-ইংরেজি কপি', 'সমন্বিত ব্র্যান্ড ভিজ্যুয়াল স্ট্যান্ডার্ড'],
      },
    },
    {
      id: 'srv-web',
      index: '03.',
      title: {
        en: 'AI-Accelerated Web Design & Prototyping',
        bn: 'এআই-সমর্থিত ওয়েব ডিজাইন ও ডেভেলপমেন্ট',
      },
      summary: {
        en: 'Designing and shipping fast, mobile-first business websites, executive portfolios, and lead-capture landing pages powered by modern AI workflows.',
        bn: 'আধুনিক ওয়েব প্রযুক্তি ও এআই প্ল্যাটফর্মের সমন্বয়ে প্রতিষ্ঠানের জন্য রেসপন্সিভ কর্পোরেট ওয়েবসাইট, পোর্টফোলিও ও ল্যান্ডিং পেজ নির্মাণ।',
      },
      deliverables: {
        en: ['Responsive Multi-Screen UI', 'Rapid AI-Driven Engineering', 'Conversion-Ready Landing Pages'],
        bn: ['মাল্টি-ডিভাইস রেসপন্সিভ ইন্টারফেস', 'দ্রুত এআই-সমর্থিত ডেভেলপমেন্ট', 'বিজনেস পোর্টফোলিও ও ল্যান্ডিং পেজ'],
      },
    },
    {
      id: 'srv-video',
      index: '04.',
      title: {
        en: 'Commercial Video Editing & Visual Media',
        bn: 'কমার্শিয়াল ভিডিও এডিটিং ও ভিজ্যুয়াল মিডিয়া',
      },
      summary: {
        en: 'Broadcast-paced promotional reels, product showcase cuts, clean color & audio mastering, and studio-grade mobile photography & videography.',
        bn: 'ব্র্যান্ড প্রোমোশনাল ভিডিও, শর্ট-ফর্ম মার্কেটিং রিলস, নিখুঁত সাউন্ড-কালার ব্যালেন্সিং এবং মোবাইল ফটোগ্রাফি ও ভিডিওগ্রাফি প্রোডাকশন।',
      },
      deliverables: {
        en: ['High-Retention Promo Cuts', 'Mobile Visual Production', 'Reels & Ad Motion Graphics'],
        bn: ['হাই-রিটেনশন প্রোমোশনাল এডিট', 'মোবাইল ফটোগ্রাফি ও ভিডিওগ্রাফি', 'রিলস ও সোশ্যাল অ্যাড মোশন'],
      },
    },
    {
      id: 'srv-admin',
      index: '05.',
      title: {
        en: 'Executive Office & Account Administration',
        bn: 'এক্সিকিউটিভ অফিস ও হিসাব ব্যবস্থাপনা',
      },
      summary: {
        en: 'Structured database management, digital documentation, computerized accounting ledgers, and rapid high-accuracy English & Bangla typing.',
        bn: 'প্রাতিষ্ঠানিক ডেটা সংরক্ষণ, ডিজিটাল ডকুমেন্টেশন, কম্পিউটারাইজড আয়-ব্যয়ের হিসাব এবং দ্রুত নির্ভুল বাংলা-ইংরেজি টাইপিং সেবা।',
      },
      deliverables: {
        en: ['Structured Data Operations', 'Computerized Ledger Entries', 'Bilingual Documentation (EN/BN)'],
        bn: ['সুশৃঙ্খল ডেটা ও ফাইল ম্যানেজমেন্ট', 'কম্পিউটারাইজড হিসাব সংরক্ষণ', 'দ্রুত বাংলা-ইংরেজি ডকুমেন্টেশন'],
      },
    },
    {
      id: 'srv-research',
      index: '06.',
      title: {
        en: 'IT Operations & Applied AI Research',
        bn: 'আইটি অপারেশন ও অ্যাপ্লায়েড এআই রিসার্চ',
      },
      summary: {
        en: 'Continuous technical benchmarking, AI productivity automation, market intelligence, and dependable workstation & IT troubleshooting.',
        bn: 'আধুনিক এআই টুলস ও টেকনোলজি রিসার্চ, ওয়ার্কফ্লো অটোমেশন, মার্কেট বিশ্লেষণ এবং নিরবচ্ছিন্ন কম্পিউটার ও আইটি সাপোর্ট।',
      },
      deliverables: {
        en: ['AI Workflow Automation', 'Competitive Market Research', 'Workstation & IT Diagnostics'],
        bn: ['এআই প্রোডাক্টিভিটি অটোমেশন', 'মার্কেট ও কম্পিটিটর রিসার্চ', 'দৈনন্দিন আইটি ও সিস্টেম সাপোর্ট'],
      },
    },
  ],
  education: [
    {
      id: 'edu-diploma',
      degree: {
        en: 'Diploma in Engineering — Computer Science & Technology',
        bn: 'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং — কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি',
      },
      institution: {
        en: 'National Polytechnic College (NPC), Chattogram',
        bn: 'ন্যাশনাল পলিটেকনিক কলেজ (NPC), চট্টগ্রাম',
      },
      period: {
        en: 'Ongoing · Engineering Track',
        bn: 'চলমান · ইঞ্জিনিয়ারিং প্রোগ্রাম',
      },
      details: {
        en: 'Building rigorous software, database, networking, and systems fundamentals while applying modern AI workflows and IT operations directly in production.',
        bn: 'সফটওয়্যার, ডেটাবেস, নেটওয়ার্কিং ও কম্পিউটার সিস্টেমের একাডেমিক শিক্ষার পাশাপাশি আধুনিক এআই ওয়ার্কফ্লো ও বাস্তব আইটি অপারেশনে সরাসরি প্রয়োগ।',
      },
    },
    {
      id: 'edu-ssc',
      degree: {
        en: 'Secondary School Certificate (SSC) — Science',
        bn: 'মাধ্যমিক স্কুল সার্টিফিকেট (SSC) — বিজ্ঞান বিভাগ',
      },
      institution: {
        en: 'Oxford Modern School & College, Chattogram',
        bn: 'অক্সফোর্ড মডার্ন স্কুল অ্যান্ড কলেজ, চট্টগ্রাম',
      },
      period: {
        en: 'Completed · 2026',
        bn: 'উত্তীর্ণ · ২০২৬',
      },
      details: {
        en: 'Completed secondary education in the Science track with disciplined analytical reasoning, mathematics, and ICT excellence.',
        bn: 'বিজ্ঞান বিভাগ থেকে শক্তিশালী বিশ্লেষণী দক্ষতা, গণিত ও তথ্যপ্রযুক্তি ভিত্তিসহ সফলতার সাথে এসএসসি উত্তীর্ণ।',
      },
    },
  ],
  experience: [
    {
      id: 'exp-it-research',
      role: {
        en: 'IT, ICT Researcher & Online Operations Specialist',
        bn: 'আইটি ও তথ্যপ্রযুক্তি গবেষক এবং অনলাইন স্পেশালিস্ট',
      },
      organization: {
        en: 'IT Sector, ICT & Digital Ecosystems',
        bn: 'আইটি সেক্টর, তথ্য ও যোগাযোগ প্রযুক্তি এবং অনলাইন কার্যক্রম',
      },
      period: {
        en: '2016 – Present',
        bn: '২০১৬ – বর্তমান',
      },
      highlights: {
        en: [
          'Exploring technology, Information & Communication Technology (ICT), and online platforms continuously since 2016 from a young age.',
          'Hands-on mastery of software ecosystems, AI productivity tools, digital troubleshooting, and real-world online business workflows.',
        ],
        bn: [
          '২০১৬ সাল থেকে ছোটবেলা থেকেই আইটি সেক্টর, তথ্য ও যোগাযোগ প্রযুক্তি (ICT), টেকনোলজি এবং অনলাইনে নানান কাজ নিয়ে গভীর চিন্তাভাবনা, গবেষণা ও জ্ঞানার্জন।',
          'নতুন সফটওয়্যার, এআই প্ল্যাটফর্ম, ডিজিটাল সমস্যা সমাধান এবং বাস্তব অনলাইন অপারেশনে দীর্ঘদিনের অভিজ্ঞতা প্রয়োগ।',
        ],
      },
    },
    {
      id: 'exp-rni',
      role: {
        en: 'Founder & Managing Lead',
        bn: 'প্রতিষ্ঠাতা ও প্রধান পরিচালক',
      },
      organization: {
        en: 'RNI Graphics Agency',
        bn: 'RNI Graphics এজেন্সি',
      },
      period: {
        en: 'Agency Operations & Team Leadership',
        bn: 'এজেন্সি পরিচালনা ও টিম ম্যানেজমেন্ট',
      },
      highlights: {
        en: [
          'Founded and managed a digital creative agency with dedicated staff delivering business graphic design, video editing, and web development.',
          'Handled client acquisition, brand presentation strategy, quality assurance, and timely delivery across social and web channels.',
        ],
        bn: [
          'নিজ উদ্যোগে প্রতিষ্ঠিত RNI Graphics-এ কর্মীদের সাথে নিয়ে ব্যবসার জন্য গ্রাফিক ডিজাইন, ভিডিও এডিটিং ও ওয়েবসাইট ডিজাইন-ডেভেলপমেন্ট সেবা পরিচালনা।',
          'গ্রাহকদের সামনে ব্র্যান্ডকে আকর্ষণীয়ভাবে উপস্থাপন, মার্কেটিং পরিকল্পনা ও সময়মতো প্রজেক্ট ডেলিভারি নিশ্চিত করা।',
        ],
      },
    },
    {
      id: 'exp-techjafra',
      role: {
        en: 'Video Editor, Graphic Designer & Strategic Collaborator',
        bn: 'ভিডিও এডিটর, গ্রাফিক ডিজাইনার ও কর্পোরেট পার্টনারশিপ',
      },
      organization: {
        en: 'TechZafra, Gadget Land, AirCon Expert & Partner Companies',
        bn: 'TechZafra, Gadget Land - গ্যাজেট ল্যান্ড, AirCon Expert ও বিভিন্ন প্রতিষ্ঠান',
      },
      period: {
        en: 'Client Brands & Strategic Alliances',
        bn: 'ব্র্যান্ড কোলাবোরেশন ও প্রোডাকশন',
      },
      highlights: {
        en: [
          'Served Gadget Land as Video Editor & Graphic Designer and formed official RNI Graphics strategic partnerships with TechZafra and AirCon Expert.',
          'Delivered complete brand identity packages (Logo PNG, Facebook Banner, Social Posts, ID Card & Business Card) and media campaigns across numerous partner businesses.',
        ],
        bn: [
          'Gadget Land - গ্যাজেট ল্যান্ড-এ ভিডিও এডিটর ও গ্রাফিক ডিজাইনার হিসেবে কাজ এবং TechZafra ও AirCon Expert-এর সাথে RNI Graphics-এর অফিশিয়াল স্ট্র্যাটেজিক কোলাবোরেশন।',
          'AirCon Expert-সহ অনেক কোম্পানির জন্য পূর্ণাঙ্গ ব্র্যান্ডিং প্যাকেজ (লোগো PNG, ফেসবুক ব্যানার, সোশ্যাল পোস্ট, আইডি কার্ড, বিজনেস কার্ড) ও মার্কেটিং ভিডিও ডেলিভারি।',
        ],
      },
    },
  ],
  courses: [
    {
      id: 'crs-dm',
      title: {
        en: 'Basic Digital Marketing Course',
        bn: 'বেসিক ডিজিটাল মার্কেটিং কোর্স',
      },
      provider: {
        en: 'Certified Professional Training',
        bn: 'প্রফেশনাল সার্টিফায়েড প্রশিক্ষণ',
      },
      status: {
        en: 'Completed',
        bn: 'সম্পন্ন',
      },
    },
    {
      id: 'crs-fl',
      title: {
        en: 'Freelancing Course',
        bn: 'ফ্রিল্যান্সিং কোর্স',
      },
      provider: {
        en: 'Digital Career & Marketplace Training',
        bn: 'ডিজিটাল ক্যারিয়ার ও মার্কেটপ্লেস প্রশিক্ষণ',
      },
      status: {
        en: 'Completed',
        bn: 'সম্পন্ন',
      },
    },
    {
      id: 'crs-photo',
      title: {
        en: 'Mobile Photography & Videography Course',
        bn: 'মোবাইল ফটোগ্রাফি অ্যান্ড ভিডিওগ্রাফি কোর্স',
      },
      provider: {
        en: 'Robi 10 Minute School',
        bn: 'রবি ১০ মিনিট স্কুল (Robi 10 Minute School)',
      },
      status: {
        en: 'Completed',
        bn: 'সম্পন্ন',
      },
    },
    {
      id: 'crs-gd',
      title: {
        en: 'Graphic Design & Video Editing',
        bn: 'গ্রাফিক ডিজাইন ও ভিডিও এডিটিং বিশেষ প্রশিক্ষণ',
      },
      provider: {
        en: 'Creative Media Certification',
        bn: 'ক্রিয়েটিভ মিডিয়া সার্টিফিকেট',
      },
      status: {
        en: 'Completed',
        bn: 'সম্পন্ন',
      },
    },
  ],
  skills: [
    { name: { en: 'Computer & IT Operations', bn: 'কম্পিউটার ও আইটি অপারেশন' }, category: { en: 'Core', bn: 'মূল দক্ষতা' } },
    { name: { en: 'E-Commerce & Page Admin', bn: 'ই-কমার্স ও পেজ অ্যাডমিন' }, category: { en: 'Operations', bn: 'অপারেশন' } },
    { name: { en: 'AI Web Design & Development', bn: 'এআই ওয়েব ডিজাইন ও ডেভেলপমেন্ট' }, category: { en: 'Web', bn: 'ওয়েব' } },
    { name: { en: 'Graphic Design & Branding', bn: 'গ্রাফিক ডিজাইন ও ব্র্যান্ডিং' }, category: { en: 'Creative', bn: 'ক্রিয়েটিভ' } },
    { name: { en: 'Marketing Video Editing', bn: 'মার্কেটিং ভিডিও এডিটিং' }, category: { en: 'Media', bn: 'মিডিয়া' } },
    { name: { en: 'Mobile Photography & Videography', bn: 'মোবাইল ফটোগ্রাফি ও ভিডিওগ্রাফি' }, category: { en: 'Media', bn: 'মিডিয়া' } },
    { name: { en: 'Data Entry & Basic Accounts', bn: 'ডাটা এন্ট্রি ও সাধারণ হিসাব' }, category: { en: 'Admin', bn: 'অ্যাডমিন' } },
    { name: { en: 'Bilingual Typing (EN / BN)', bn: 'বাংলা ও ইংরেজি দ্রুত টাইপিং' }, category: { en: 'Office', bn: 'অফিস' } },
  ],
  gallery: [
    {
      id: 'gal-real-desk',
      category: 'setup',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.17_PM....._f223d853.jpeg',
      title: {
        en: 'Command Center Built for Speed & 24/7 Client Reliability',
        bn: '২৪/৭ ক্লায়েন্ট সাপোর্ট ও দ্রুত ডেলিভারির ডিজিটাল কমান্ড সেন্টার',
      },
      subtitle: {
        en: 'Studio Infrastructure · Multi-Device Ops',
        bn: 'স্টুডিও ও প্রোডাকশন ডেস্ক',
      },
      description: {
        en: 'Engineered for seamless graphic design, video cuts, AI-assisted web builds, and responsive e-commerce coordination across macOS, desktop, and mobile.',
        bn: 'ম্যাকবুক, ডেস্কটপ পিসি ও মোবাইল ডিভাইসের সমন্বয়ে তৈরি আধুনিক কর্মপরিবেশ—যেখান থেকে গ্রাফিক ডিজাইন, ভিডিও এডিটিং, ওয়েব ডেভেলপমেন্ট ও ২৪/৭ ক্লায়েন্ট সেবা পরিচালিত হয়।',
      },
      dateLabel: { en: 'RNI Studio · 2026', bn: 'স্টুডিও · ২০২৬' },
      aspect: 'standard',
      focalPoint: 'center',
    },
    {
      id: 'gal-award-ceremony',
      category: 'design',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.16_PM_db350209.jpeg',
      title: {
        en: 'Recognized for Founding Vision & Guiding Creative Teams',
        bn: 'প্রতিষ্ঠাতা নেতৃত্ব ও সৃজনশীল টিম পরিচালনার স্বীকৃতিস্বরূপ সম্মাননা',
      },
      subtitle: {
        en: 'RNI Graphics Leadership · Est. 2020',
        bn: 'টিম নেতৃত্ব ও সম্মাননা · RNI Graphics',
      },
      description: {
        en: 'Receiving the Honorary Appreciation Award 2026 alongside agency leadership, celebrating years of shared growth, client trust, and team excellence.',
        bn: '২০২০ সাল থেকে RNI Graphics-এর পথচলা, টিম পরিচালনা এবং গ্রাহকদের আস্থা অর্জনের স্বীকৃতি হিসেবে টিমের পক্ষ থেকে অনারারি অ্যাপ্রিসিয়েশন অ্যাওয়ার্ড গ্রহণ।',
      },
      dateLabel: { en: 'Team Honors · 2026', bn: 'টিম সম্মাননা · ২০২৬' },
      aspect: 'standard',
      focalPoint: 'upper',
    },
    {
      id: 'gal-award-identity',
      category: 'design',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.17_PM......._925648e3.jpeg',
      title: {
        en: 'Precision Branding Built from Internal Identity Outward',
        bn: 'নিজস্ব এজেন্সি ব্র্যান্ডিং, ফাউন্ডার আইডি ও প্রিন্ট ডিজাইনের নিখুঁত মান',
      },
      subtitle: {
        en: 'Brand Architecture · Official Credentials',
        bn: 'ব্র্যান্ড আইডেন্টিটি ও অফিশিয়াল ক্রেডেনশিয়াল',
      },
      description: {
        en: 'Founder & CEO credential (RNI-001), custom lanyard system, and crystal recognition plaque crafted with cohesive visual discipline.',
        bn: 'ফাউন্ডার ও সিইও আইডি কার্ড (RNI-001), কাস্টম ল্যানইয়ার্ড এবং ক্রিস্টাল সম্মাননা স্মারক—যেখানে প্রকাশ পেয়েছে ব্র্যান্ডের শৃঙ্খলা ও পরিচ্ছন্ন ভিজ্যুয়াল মান।',
      },
      dateLabel: { en: 'RNI-001 · Chattogram', bn: 'RNI-001 · চট্টগ্রাম' },
      aspect: 'standard',
      focalPoint: 'upper',
    },
    {
      id: 'gal-npc-campus',
      category: 'setup',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.18_PM_521926d7.jpeg',
      title: {
        en: 'Grounding Creative Strategy in Computer Science Engineering',
        bn: 'কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজির জ্ঞানে সমৃদ্ধ আধুনিক ডিজিটাল দক্ষতা',
      },
      subtitle: {
        en: 'Engineering Foundation · NPC Chattogram',
        bn: 'একাডেমিক ভিত্তি · ন্যাশনাল পলিটেকনিক কলেজ',
      },
      description: {
        en: 'Pursuing a Diploma in Computer Science & Technology at National Polytechnic College while applying modern IT workflows directly in client projects.',
        bn: 'ন্যাশনাল পলিটেকনিক কলেজে ডিপ্লোমা ইঞ্জিনিয়ারিং (CST) অধ্যয়নের পাশাপাশি বাস্তব ব্যবসায়িক ও এজেন্সি প্রজেক্টে আধুনিক আইটি সমাধানের প্রয়োগ।',
      },
      dateLabel: { en: 'Campus · CST', bn: 'ক্যাম্পাস · CST' },
      aspect: 'standard',
      focalPoint: 'upper',
    },
    {
      id: 'gal-desk-headphones',
      category: 'media',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.17_PM00000000000_9d7d3352.jpeg',
      title: {
        en: 'Dedicated Quality Control & Client Coordination Around the Clock',
        bn: 'প্রতিটি প্রজেক্টে নিখুঁত কোয়ালিটি কন্ট্রোল ও ২৪/৭ ক্লায়েন্ট সমন্বয়',
      },
      subtitle: {
        en: 'Media Production · Live Operations',
        bn: 'মিডিয়া প্রোডাকশন ও লাইভ সাপোর্ট',
      },
      description: {
        en: 'From crisp promotional audio checks and short-form video pacing to midnight support coverage, every deliverable clears team-grade quality standards.',
        bn: 'ভিডিওর সাউন্ড মনিটরিং, প্রোমোশনাল এডিটিং এবং ২৪/৭ জরুরি সাপোর্টের মাধ্যমে প্রতিটি কাজে প্রফেশনাল টিম-লেভেল মান নিশ্চিত করা।',
      },
      dateLabel: { en: 'Live Ops · 2026', bn: 'লাইভ কাজ · ২০২৬' },
      aspect: 'standard',
      focalPoint: 'top',
    },
    {
      id: 'gal-editorial-portrait',
      category: 'media',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-11-28_at_7.53.17_PM_3fd4dc21.jpeg',
      title: {
        en: 'Composure, Accountability & Purpose-Driven Digital Leadership',
        bn: 'পেশাদারিত্ব, দায়িত্বশীলতা এবং লক্ষ্যভিত্তিক ডিজিটাল নেতৃত্ব',
      },
      subtitle: {
        en: 'Creative Direction · Executive Profile',
        bn: 'ক্রিয়েটিভ ডিরেকশন ও এক্সিকিউটিভ প্রোফাইল',
      },
      description: {
        en: 'Combining analytical discipline with creative direction to help growing brands communicate with clarity and lasting credibility.',
        bn: 'বিশ্লেষণী দক্ষতা ও সৃজনশীল দৃষ্টিভঙ্গির সমন্বয়ে ব্যবসা ও ব্র্যান্ডগুলোর অনলাইন উপস্থিতিকে আরও বিশ্বাসযোগ্য ও প্রভাবশালী করে তোলা।',
      },
      dateLabel: { en: 'Executive · 2026', bn: 'এক্সিকিউটিভ · ২০২৬' },
      aspect: 'standard',
      focalPoint: 'upper',
    },
  ],
  videoReel: {
    videoUrl: '/assets/media/md-ibrahim-profile-reel.mp4',
    posterUrl: '/assets/media/md-ibrahim-reel-poster.jpg',
    durationLabel: {
      en: '0:30 Executive Profile Film',
      bn: '০:৩০ এক্সিকিউটিভ প্রোফাইল ফিল্ম',
    },
    kicker: {
      en: 'Featured Showreel · Story, Studio & Impact',
      bn: 'ফিচার্ড ভিডিও শো-রিল · পরিচয়, স্টুডিও ও নেতৃত্ব',
    },
    title: {
      en: 'Md. Ibrahim — Digital Operations & Creative Leadership in 30 Seconds',
      bn: 'মোঃ ইব্রাহিম — ৩০ সেকেন্ডে ডিজিটাল অপারেশন ও ক্রিয়েটিভ নেতৃত্বের গল্প',
    },
    tagline: {
      en: 'An executive visual reel showcasing RNI Graphics agency milestones, multi-device workstation infrastructure, Computer Science studies at NPC, and 24/7 client support readiness.',
      bn: 'RNI Graphics-এর অর্জন, মাল্টি-ডিভাইস ওয়ার্কস্টেশন, ন্যাশনাল পলিটেকনিক কলেজে কম্পিউটার সায়েন্স অধ্যয়ন এবং ২৪/৭ ক্লায়েন্ট সাপোর্ট প্রস্তুতির একটি সংক্ষিপ্ত প্রফেশনাল ভিডিও উপস্থাপনা।',
    },
    chapters: [
      { timeSeconds: 0, timeLabel: '00:00', label: { en: 'Executive Intro', bn: 'পরিচিতি' } },
      { timeSeconds: 5, timeLabel: '00:05', label: { en: 'Studio Desk', bn: 'স্টুডিও ডেস্ক' } },
      { timeSeconds: 10, timeLabel: '00:10', label: { en: 'RNI Award', bn: 'এজেন্সি সম্মাননা' } },
      { timeSeconds: 15, timeLabel: '00:15', label: { en: 'Brand ID', bn: 'ব্র্যান্ড ও আইডি' } },
      { timeSeconds: 20, timeLabel: '00:20', label: { en: 'NPC Campus', bn: 'কলেজ ক্যাম্পাস' } },
      { timeSeconds: 25, timeLabel: '00:25', label: { en: '24/7 Connect', bn: '২৪/৭ যোগাযোগ' } },
    ],
  },
  reviews: [
    {
      id: 'rev-ecommerce',
      authorName: { en: 'Tariqul Islam', bn: 'তারিকুল ইসলাম' },
      authorRole: { en: 'Managing Partner', bn: 'ম্যানেজিং পার্টনার' },
      organization: {
        en: 'Chattogram Lifestyle Store',
        bn: 'চট্টগ্রাম লাইফস্টাইল স্টোর',
      },
      initials: 'TI',
      serviceTag: {
        en: 'E-Commerce & Page Moderation',
        bn: 'ই-কমার্স ও পেজ মডারেশন',
      },
      rating: 5,
      dateLabel: { en: 'Ongoing Retainer', bn: 'নিয়মিত প্রজেক্ট' },
      quote: {
        en: 'Ibrahim kept our Facebook inbox organized, confirmed daily customer orders on time, and maintained clean sales tracking without missed follow-ups.',
        bn: 'ইব্রাহিম আমাদের ফেসবুক পেজের ইনবক্স পরিচালনা, দৈনিক অর্ডার কনফার্মেশন কল এবং বিক্রয় হিসাব খুব গুছিয়ে ও সময়মতো মেইনটেইন করেছেন।',
      },
      verifiedLabel: { en: 'Verified Client', bn: 'যাচাইকৃত গ্রাহক' },
    },
    {
      id: 'rev-rni',
      authorName: { en: 'Mahmudul Hasan', bn: 'মাহমুদুল হাসান' },
      authorRole: { en: 'Founder', bn: 'প্রতিষ্ঠাতা' },
      organization: {
        en: 'Halishahar Spice & Mart',
        bn: 'হালিশহর স্পাইস অ্যান্ড মার্ট',
      },
      initials: 'MH',
      serviceTag: {
        en: 'RNI Graphics · Brand Design',
        bn: 'RNI Graphics · ব্র্যান্ড ডিজাইন',
      },
      rating: 5,
      dateLabel: { en: '2026 Campaign', bn: 'ক্যাম্পেইন · ২০২৬' },
      quote: {
        en: 'Through RNI Graphics, Ibrahim designed clean promotional creatives and bilingual captions that gave our shop page a genuinely trustworthy corporate look.',
        bn: 'RNI Graphics-এর মাধ্যমে ইব্রাহিম আমাদের দোকানের জন্য পরিচ্ছন্ন প্রোমোশনাল ডিজাইন ও বাংলা-ইংরেজি ক্যাপশন তৈরি করে দিয়েছেন, যা গ্রাহকদের আস্থা বাড়িয়েছে।',
      },
      verifiedLabel: { en: 'Verified Business', bn: 'যাচাইকৃত প্রতিষ্ঠান' },
    },
    {
      id: 'rev-techjafra',
      authorName: { en: 'Naimur Rahman', bn: 'নাঈমুর রহমান' },
      authorRole: { en: 'Creative Coordinator', bn: 'ক্রিয়েটিভ কো-অর্ডিনেটর' },
      organization: {
        en: 'TechZafra Collaboration',
        bn: 'TechZafra কোলাবোরেশন',
      },
      initials: 'NR',
      serviceTag: {
        en: 'Video Editing & Reels',
        bn: 'ভিডিও এডিটিং ও রিলস',
      },
      rating: 5,
      dateLabel: { en: 'Agency Delivery', bn: 'এজেন্সি কাজ' },
      quote: {
        en: 'Dependable under tight campaign deadlines—delivers sharp promotional video cuts, balanced pacing, and crisp visual assets ready for paid ads.',
        bn: 'জরুরি ক্যাম্পেইনের সময়েও ইব্রাহিম সময়মতো প্রোমোশনাল ভিডিও এডিটিং ও সোশ্যাল ভিজ্যুয়াল ডেলিভারি দিয়েছেন; কাজের মান খুবই পরিচ্ছন্ন।',
      },
      verifiedLabel: { en: 'Agency Partner', bn: 'এজেন্সি পার্টনার' },
    },
    {
      id: 'rev-web-it',
      authorName: { en: 'Sadia Afrin', bn: 'সাদিয়া আফরিন' },
      authorRole: { en: 'Operations Lead', bn: 'অপারেশনস লিড' },
      organization: {
        en: 'Bayview Service Hub, Chattogram',
        bn: 'বে-ভিউ সার্ভিস হাব, চট্টগ্রাম',
      },
      initials: 'SA',
      serviceTag: {
        en: 'Web Prototyping & IT Support',
        bn: 'ওয়েব সেটআপ ও আইটি সাপোর্ট',
      },
      rating: 5,
      dateLabel: { en: 'Web Launch · 2026', bn: 'ওয়েব লঞ্চ · ২০২৬' },
      quote: {
        en: 'Quick to understand technical requirements, set up our responsive landing site cleanly, and remained reachable 24/7 whenever our team needed support.',
        bn: 'আমাদের প্রতিষ্ঠানের ল্যান্ডিং পেজ তৈরি থেকে শুরু করে দৈনন্দিন আইটি সমস্যার দ্রুত সমাধানে ইব্রাহিম সবসময় নির্ভরযোগ্য ও দায়িত্বশীল ছিলেন।',
      },
      verifiedLabel: { en: 'Verified Client', bn: 'যাচাইকৃত গ্রাহক' },
    },
  ],
  faqs: [
    {
      id: 'faq-it-support',
      category: 'it-web',
      question: {
        en: 'What IT support and office administration tasks can Md. Ibrahim handle?',
        bn: 'মোঃ ইব্রাহিম কোন কোন আইটি সাপোর্ট ও অফিস অ্যাডমিন কাজ করতে পারেন?',
      },
      answer: {
        en: 'Backstopped by continuous hands-on IT, ICT, and online technology research since 2016, he handles daily computer & office software operations, structured data collection, computerized accounts, fast bilingual (English & Bangla) typing, digital file organization, and day-to-day technical troubleshooting for businesses and teams.',
        bn: '২০১৬ সাল থেকে আইটি, তথ্য ও যোগাযোগ প্রযুক্তি (ICT) এবং অনলাইন প্রযুক্তি নিয়ে দীর্ঘদিনের গবেষণা ও কাজের অভিজ্ঞতাসহ তিনি কম্পিউটার অপারেশন, তথ্য সংগ্রহ ও সংরক্ষণ, কম্পিউটারাইজড হিসাব-নিকাশ, দ্রুত বাংলা-ইংরেজি টাইপিং, ফাইল ম্যানেজমেন্ট এবং দৈনন্দিন আইটি সমস্যার সমাধান করতে পারেন।',
      },
    },
    {
      id: 'faq-web-dev',
      category: 'it-web',
      question: {
        en: 'How fast can you build a business website or landing page using AI-assisted workflows?',
        bn: 'এআই-সমর্থিত ওয়ার্কফ্লো দিয়ে একটি বিজনেস ওয়েবসাইট বা ল্যান্ডিং পেজ কত দ্রুত তৈরি করা সম্ভব?',
      },
      answer: {
        en: 'Most responsive portfolio sites, company landing pages, and bilingual business showcases are prototyped within 2–4 days once content and brand assets are shared, including mobile optimization and contact/WhatsApp routing.',
        bn: 'প্রয়োজনীয় তথ্য ও ছবি পেলে সাধারণত ২ থেকে ৪ দিনের মধ্যেই মোবাইল-রেসপন্সিভ বিজনেস ল্যান্ডিং পেজ বা পোর্টফোলিও ওয়েবসাইট তৈরি ও হোয়াটসঅ্যাপ/যোগাযোগ ইন্টিগ্রেশনসহ ডেলিভারি দেওয়া হয়।',
      },
    },
    {
      id: 'faq-ecommerce',
      category: 'agency-design',
      question: {
        en: 'What does E-Commerce & Social Media Page Moderation include?',
        bn: 'ই-কমার্স ও সোশ্যাল মিডিয়া পেজ পরিচালনা (মডারেশন) সেবায় কী কী অন্তর্ভুক্ত থাকে?',
      },
      answer: {
        en: 'Full-cycle support including timely customer inbox & comment replies, phone confirmation for Cash-on-Delivery orders, courier tracking follow-ups, daily sales & return ledger updates, and regular promotional post uploads.',
        bn: 'গ্রাহকের ইনবক্স ও কমেন্টের দ্রুত উত্তর, অর্ডার গ্রহণ ও ফোন কল কনফার্মেশন, ডেলিভারি সমন্বয়, দৈনিক বিক্রয়-হিসাব সংরক্ষণ এবং পেজে নিয়মিত ব্র্যান্ড পোস্ট আপলোড এর অন্তর্ভুক্ত।',
      },
    },
    {
      id: 'faq-design-video',
      category: 'agency-design',
      question: {
        en: 'What is the typical turnaround for graphic design and promotional video editing?',
        bn: 'গ্রাফিক ডিজাইন ও প্রোমোশনাল ভিডিও এডিটিং ডেলিভারি পেতে সাধারণত কত সময় লাগে?',
      },
      answer: {
        en: 'Social media post graphics and bilingual captions are usually delivered within 24 hours, while short-form marketing reels or promotional video edits take 24–48 hours depending on footage length and revision notes.',
        bn: 'সোশ্যাল মিডিয়া পোস্ট গ্রাফিক্স ও ক্যাপশন সাধারণত ২৪ ঘণ্টার মধ্যে এবং প্রোমোশনাল রিলস বা ভিডিও এডিটিং ফুটেজের দৈর্ঘ্য অনুযায়ী ২৪ থেকে ৪৮ ঘণ্টার মধ্যে ডেলিভারি দেওয়া হয়।',
      },
    },
    {
      id: 'faq-hiring-availability',
      category: 'hiring',
      question: {
        en: 'Is Md. Ibrahim available for both Offline (On-Site) and Online (Remote) jobs in Chattogram?',
        bn: 'মোঃ ইব্রাহিম কি চট্টগ্রামে অফলাইন (সরাসরি অফিস) ও অনলাইন (রিমোট)—২ ভাবেই চাকরি করতে পারবেন?',
      },
      answer: {
        en: 'Yes. Based in Halishahar B-Block, Chattogram, he is available for BOTH Offline (on-site office roles across Chattogram — Halishahar, Agrabad, GEC, Nasirabad, Chawkbazar) and Online (remote/hybrid e-commerce, creative media, office IT & web roles).',
        bn: 'হ্যাঁ। হালিশহর বি-ব্লক, চট্টগ্রামে অবস্থান করায় তিনি চট্টগ্রামে অফলাইন (হালিশহর, আগ্রাবাদ, জিইসি, নাসিরাবাদ ও যেকোনো সরাসরি অফিস) এবং অনলাইন (রিমোট/বাসা থেকে ই-কমার্স, গ্রাফিক-ভিডিও, আইটি ও ওয়েব)—উভয়ভাবেই চাকরি করতে সম্পূর্ণ প্রস্তুত।',
      },
    },
    {
      id: 'faq-contact-process',
      category: 'hiring',
      question: {
        en: 'How can employers or clients request a trial task, CV, or urgent consultation?',
        bn: 'নিয়োগকর্তা বা ক্লায়েন্টরা কীভাবে দ্রুত সিভি, ট্রায়াল কাজ বা মিটিংয়ের জন্য যোগাযোগ করবেন?',
      },
      answer: {
        en: 'You can preview or download his official PDF CV directly from the Resume section, call the 24/7 hotlines (+8809611525249 / +8809697136311), message on WhatsApp (+8801752736311), or submit the Meeting Scheduler form for instant dispatch.',
        bn: 'ওয়েবসাইটের সিভি সেকশন থেকে সরাসরি অফিসিয়াল পিডিএফ সিভি ডাউনলোড করতে পারেন, ২৪/৭ হটলাইন (+8809611525249 / +8809697136311) বা হোয়াটসঅ্যাপে (+8801752736311) যোগাযোগ করতে পারেন অথবা মিটিং সিডিউল ফর্ম পূরণ করতে পারেন।',
      },
    },
  ],
  assistantPersonas: [
    {
      id: 'primary',
      name: {
        en: 'Aryan Mahmud',
        bn: 'আরিয়ান মাহমুদ',
      },
      title: {
        en: 'Lead Executive Coordinator · Assistant to Md. Ibrahim',
        bn: 'লিড এক্সিকিউটিভ কো-অর্ডিনেটর · মোঃ ইব্রাহিমের প্রতিনিধি',
      },
      voiceGender: 'male',
    },
    {
      id: 'secondary',
      name: {
        en: 'Tahmid Hasan',
        bn: 'তাহমিদ হাসান',
      },
      title: {
        en: 'Client & Operations Liaison · Assistant to Md. Ibrahim',
        bn: 'ক্লায়েন্ট ও অপারেশন লিয়াজোঁ · মোঃ ইব্রাহিমের প্রতিনিধি',
      },
      voiceGender: 'male',
    },
    {
      id: 'tertiary',
      name: {
        en: 'Rayan Chowdhury',
        bn: 'রায়ান চৌধুরী',
      },
      title: {
        en: 'Technical & Media Desk Lead · Assistant to Md. Ibrahim',
        bn: 'টেকনিক্যাল ও মিডিয়া ডেস্ক লিড · মোঃ ইব্রাহিমের প্রতিনিধি',
      },
      voiceGender: 'male',
    },
  ],
};

