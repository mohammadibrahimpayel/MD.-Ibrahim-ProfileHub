import {
  DEFAULT_PORTFOLIO_DATA,
  type FaqCategory,
  type FaqItem,
  type GalleryCategory,
  type GalleryItem,
  type Language,
  type PortfolioData,
} from '../data/portfolioData';

export function resolvePublicAssetUrl(
  assetUrl: string,
  baseOverride?: string
): string {
  if (!assetUrl) return '';
  if (/^(https?:|data:|blob:)/i.test(assetUrl)) return assetUrl;
  if (!assetUrl.startsWith('/assets/') && !assetUrl.startsWith('/src/assets/')) {
    return assetUrl;
  }
  const rawBase =
    baseOverride ??
    (typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
      : undefined) ??
    '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}${assetUrl.slice(1)}`;
}

export function isStaticHostingRuntime(hostname?: string): boolean {
  const host =
    hostname ??
    (typeof window !== 'undefined' ? window.location.hostname || '' : '');
  const lower = host.toLowerCase();
  return lower.endsWith('.github.io') || lower === 'github.io';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted iframes, HTTP contexts, or mobile WebViews
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export type MeetingMode = 'zoom' | 'offline';

export interface MeetingFormValues {
  name: string;
  organization: string;
  contact: string;
  topic: string;
  meetingMode?: MeetingMode;
  zoomLink?: string;
  meetingLocation?: string;
  date: string;
  timeSlot: string;
  notes: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof MeetingFormValues, string>>;
}

export interface ChatActionLink {
  label: string;
  type: 'whatsapp' | 'email' | 'scroll' | 'cv' | 'view-cv' | 'tel';
  href?: string;
  targetId?: string;
}

export interface SupportReply {
  text: string;
  actions: ChatActionLink[];
  directMatch?: boolean;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface ChatInlineSegment {
  text: string;
  bold: boolean;
}

export interface ChatBlock {
  type: 'paragraph' | 'list';
  segments?: ChatInlineSegment[];
  items?: ChatInlineSegment[][];
}

export interface ChatAssistantPersona {
  id: 'primary' | 'secondary' | 'tertiary';
  name: {
    en: string;
    bn: string;
  };
  title: {
    en: string;
    bn: string;
  };
  voiceGender: 'female' | 'male';
}

export const LIVE_CHAT_BRAND_NAME = "Ibrahim's Instant Desk";

export const CHAT_ASSISTANT_PERSONAS: ChatAssistantPersona[] = [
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
];

// Primary representative leads most turns, with rotating shifts across active desk personas
const ASSISTANT_ROTATION_PATTERN = [0, 0, 1, 0, 2, 0] as const;

export function getAssistantPersonaByStep(
  step: number,
  personasOverride?: ChatAssistantPersona[]
): ChatAssistantPersona {
  const pool =
    Array.isArray(personasOverride) && personasOverride.length > 0
      ? personasOverride
      : CHAT_ASSISTANT_PERSONAS;
  const safeStep = Number.isFinite(step) ? Math.abs(Math.floor(step)) : 0;
  const patternIdx =
    ASSISTANT_ROTATION_PATTERN[safeStep % ASSISTANT_ROTATION_PATTERN.length];
  return pool[patternIdx % pool.length] ?? pool[0] ?? CHAT_ASSISTANT_PERSONAS[0];
}

export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\n+/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function preparePhoneSpeechText(text: string, lang: Language): string {
  let cleaned = stripMarkdownForSpeech(text)
    // Remove common UI emojis so TTS doesn't pronounce symbol names
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (lang === 'bn') {
    cleaned = cleaned
      .replace(/২৪\/৭|24\/7/g, 'চব্বিশ ঘণ্টা')
      // Phonetic Bangla equivalents for crisp, natural native speech without English stumbles
      .replace(/মোঃ\s*/g, 'মোহাম্মদ ')
      .replace(/(^|\s)ডঃ\s*/g, '$1ডক্টর ')
      .replace(/(^|\s)নং(?=\s|[.,।]|$)/g, '$1নম্বর')
      .replace(/(^|\s)তাং(?=\s|[.,।]|$)/g, '$1তারিখ')
      .replace(/(^|\s)ইঞ্জিঃ\s*/g, '$1ইঞ্জিনিয়ার ')
      .replace(/\bMd\.\s*/gi, 'মোহাম্মদ ')
      .replace(/\bIbrahim's Instant Desk\b/gi, 'ইব্রাহিম ইনস্ট্যান্ট ডেস্ক')
      .replace(/\bIbrahim ProfileHub\b/gi, 'ইব্রাহিম প্রোফাইল হাব')
      .replace(/\bCAREERSPACE Connect\b/gi, 'ইব্রাহিম ইনস্ট্যান্ট ডেস্ক')
      .replace(/\bCAREERSPACE\b/gi, 'প্রোফাইল হাব')
      .replace(/\bRNI Graphics\b/gi, 'আর এন আই গ্রাফিক্স')
      .replace(/\bTechjafra\b|\bTechZafra\b/gi, 'টেকজাফরা')
      .replace(/\bAirCon Expert\b/gi, 'এয়ারকন এক্সপার্ট')
      .replace(/\bGadget Land\b/gi, 'গ্যাজেট ল্যান্ড')
      .replace(/\bAryan Mahmud\b/gi, 'আরিয়ান মাহমুদ')
      .replace(/\bTahmid Hasan\b/gi, 'তাহমিদ হাসান')
      .replace(/\bRayan Chowdhury\b/gi, 'রায়ান চৌধুরী')
      .replace(/\bSend Money\b/gi, 'সেন্ড মানি')
      .replace(/\bPayment Received\b/gi, 'পেমেন্ট রিসিভড')
      .replace(/\bPending Verification\b/gi, 'পেন্ডিং ভেরিফিকেশন')
      .replace(/\bGoogle Workspace\b/gi, 'গুগল ওয়ার্কস্পেস')
      .replace(/\bGoogle Maps\b/gi, 'গুগল ম্যাপস')
      .replace(/\bMS Office\b/gi, 'এমএস অফিস')
      .replace(/\bPremiere Pro\b/gi, 'প্রিমিয়ার প্রো')
      .replace(/\bPhotoshop\b/gi, 'ফটোশপ')
      .replace(/\bIllustrator\b/gi, 'ইলাস্ট্রেটর')
      .replace(/\bCapCut\b/gi, 'ক্যাপকাট')
      .replace(/\bCanva\b/gi, 'ক্যানভা')
      .replace(/\bTypeScript\b/gi, 'টাইপস্ক্রিপ্ট')
      .replace(/\bReact\b/gi, 'রিয়্যাক্ট')
      .replace(/\bbKash\b/gi, 'বিকাশ')
      .replace(/\bNagad\b/gi, 'নগদ')
      .replace(/\bTrxID\b/gi, 'ট্রানজেকশন আইডি')
      .replace(/\bWhatsApp\b/gi, 'হোয়াটসঅ্যাপ')
      .replace(/\bYouTube\b/gi, 'ইউটিউব')
      .replace(/\bMessenger\b/gi, 'মেসেঞ্জার')
      .replace(/\bZoom\b/gi, 'জুম')
      .replace(/\bPDF\b/gi, 'পিডিএফ')
      .replace(/\bPNG\b/gi, 'পিএনজি')
      .replace(/\bJPG\b/gi, 'জেপিজি')
      .replace(/\bA4\b/gi, 'এ ফোর')
      .replace(/\bQR\b/gi, 'কিউআর')
      .replace(/\bSMS\b/gi, 'এসএমএস')
      .replace(/\bPIN\b/gi, 'পিন')
      .replace(/\bOTP\b/gi, 'ওটিপি')
      .replace(/\bBDT\b/gi, 'টাকা')
      .replace(/\bCV\b/gi, 'সিভি')
      .replace(/\bCST\b/gi, 'সিএসটি')
      .replace(/\bNPC\b/gi, 'ন্যাশনাল পলিটেকনিক কলেজ')
      .replace(/\bSSC\b/gi, 'এসএসসি')
      .replace(/\bICT\b/gi, 'আইসিটি')
      .replace(/\bAI\b/gi, 'এআই')
      .replace(/\bIT\b/gi, 'আইটি')
      .replace(/\bHD\b/gi, 'এইচডি')
      .replace(/\bUI\b/gi, 'ইউআই')
      .replace(/\bFacebook\b/gi, 'ফেসবুক')
      .replace(/\bLinkedIn\b/gi, 'লিংকডইন')
      .replace(/\bInstagram\b/gi, 'ইনস্টাগ্রাম')
      .replace(/\bBehance\b/gi, 'বিহ্যান্স')
      .replace(/\bGmail\b/gi, 'জিমেইল')
      .replace(/\bOnline\b/gi, 'অনলাইন')
      .replace(/\bOffline\b/gi, 'অফলাইন')
      .replace(/\bChattogram\b/gi, 'চট্টগ্রাম')
      .replace(/\bHalishahar\b/gi, 'হালিশহর')
      .replace(/\bSandwip\b/gi, 'সন্দ্বীপ')
      .replace(/\bO\+/gi, 'ও পজিটিভ')
      .replace(/৳\s*([\d,০-৯]+)/g, '$1 টাকা')
      .replace(/৳/g, 'টাকা')
      // Convert em-dashes, separators, and slashes into natural spoken pauses
      .replace(/\s*[—–·|]\s*/g, ', ')
      .replace(/\s*\/\s*/g, ' বা ');
  } else {
    cleaned = cleaned.replace(/24\/7/g, '24 7');
    cleaned = cleaned.replace(/\s*—\s*/g, ', ');
  }

  // Format phone numbers with natural spoken spacing (e.g., +8801752736311 -> 01752 736 311)
  cleaned = cleaned.replace(/\+?880(1\d{3})(\d{3})(\d{3})/g, '0$1 $2 $3');
  cleaned = cleaned.replace(/\+?880(96\d{2})(\d{3})(\d{3})/g, '0$1 $2 $3');
  cleaned = cleaned.replace(/\b(01\d{3})(\d{3})(\d{3})\b/g, '$1 $2 $3');
  cleaned = cleaned.replace(/\b(096\d{2})(\d{3})(\d{3})\b/g, '$1 $2 $3');

  return cleaned.replace(/\s{2,}/g, ' ').trim();
}

export function buildVoiceCallGreeting(
  lang: Language,
  assistantName: string
): string {
  const safeName =
    assistantName.trim() || CHAT_ASSISTANT_PERSONAS[0].name[lang];
  return lang === 'bn'
    ? `হ্যালো? আসসালামু আলাইকুম! আমি ${safeName} বলছি, মোহাম্মদ ইব্রাহিমের অ্যাসিস্ট্যান্ট। ২৪/৭ যেকোনো প্রয়োজনেই সরাসরি কথা বলতে পারেন—বলুন, আজ আপনাকে কীভাবে সাহায্য করতে পারি?`
    : `Hello? Hi there, this is ${safeName}, Assistant to Mohammad Ibrahim. We're here 24/7 whenever you need us—go ahead, how can I help you today?`;
}

export function buildCallLanguageSwitchedMessage(
  lang: Language,
  assistantName: string
): string {
  const safeName =
    assistantName.trim() || CHAT_ASSISTANT_PERSONAS[0].name[lang];
  return lang === 'bn'
    ? `নিশ্চয়ই, এখন বাংলায় কথা বলছি। আমি ${safeName}—বলুন, কোন বিষয়ে জানতে চান?`
    : `Of course, let's switch to English. I'm ${safeName}—go ahead, how can I help?`;
}

/**
 * Normalizes NFC/NFD Bangla dotted characters (য় -> য+়, ড় -> ড+়, ঢ় -> ঢ+়)
 * and strips zero-width joiners so Bangla keyboards (Avro, Ridmik, Gboard, macOS)
 * always match keyword patterns consistently.
 */
export function normalizeBanglaUnicode(text: string): string {
  return text
    .replace(/\u09DF/g, '\u09AF\u09BC')
    .replace(/\u09DC/g, '\u09A1\u09BC')
    .replace(/\u09DD/g, '\u09A2\u09BC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
}

export function formatCallDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface CallbackPhoneValidation {
  valid: boolean;
  normalized: string;
  e164: string;
  error?: string;
}

export function normalizeToE164Phone(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  if (!trimmed) return '';

  const asciiDigitsConverted = trimmed.replace(/[\u09E6-\u09EF]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x09e6)
  );
  const hasLeadingPlus = asciiDigitsConverted.startsWith('+');
  const digitsOnly = asciiDigitsConverted.replace(/\D/g, '');
  if (!digitsOnly) return '';

  // Fix common BD "+017..." or "+880017..." typos cleanly
  if (hasLeadingPlus) {
    if (digitsOnly.startsWith('01') && digitsOnly.length === 11) {
      return `+880${digitsOnly.slice(1)}`;
    }
    if (digitsOnly.startsWith('88001') && digitsOnly.length === 14) {
      return `+880${digitsOnly.slice(4)}`;
    }
    return `+${digitsOnly}`;
  }

  if (digitsOnly.startsWith('00') && digitsOnly.length > 4) {
    return `+${digitsOnly.slice(2)}`;
  }

  // Standard Bangladesh 11-digit mobile (01XXXXXXXXX) or IP hotline (096XXXXXXXX)
  if (
    (digitsOnly.startsWith('01') || digitsOnly.startsWith('096')) &&
    digitsOnly.length === 11
  ) {
    return `+880${digitsOnly.slice(1)}`;
  }

  if (digitsOnly.startsWith('880') && digitsOnly.length === 13) {
    return `+${digitsOnly}`;
  }

  return `+${digitsOnly}`;
}

export function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function validateCallbackPhone(
  rawPhone: string,
  lang: Language
): CallbackPhoneValidation {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      e164: '',
      error:
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার মোবাইল বা হোয়াটসঅ্যাপ নাম্বার লিখুন।'
          : 'Please enter your mobile or phone number.',
    };
  }

  // Convert Bengali digits (০-৯) to ASCII digits cleanly
  const asciiDigitsConverted = trimmed.replace(/[\u09E6-\u09EF]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x09e6)
  );
  const cleaned = asciiDigitsConverted.replace(/[^\d+]/g, '');
  const digitsOnly = cleaned.replace(/\D/g, '');

  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return {
      valid: false,
      normalized: cleaned,
      e164: '',
      error:
        lang === 'bn'
          ? 'সঠিক মোবাইল নাম্বার দিন (কমপক্ষে ৭ থেকে ১৫ ডিজিট, যেমনঃ 017XXXXXXXX)।'
          : 'Please enter a valid 7 to 15 digit phone number (e.g. +88017XXXXXXXX).',
    };
  }

  return {
    valid: true,
    normalized: cleaned.startsWith('+') ? cleaned : digitsOnly,
    e164: normalizeToE164Phone(cleaned),
  };
}

export const CUSTOMER_CARE_TOPICS: Array<{
  id: string;
  label: { en: string; bn: string };
}> = [
  {
    id: 'general',
    label: {
      en: '24/7 Customer Care & Consultation',
      bn: '২৪/৭ কাস্টমার কেয়ার ও সাধারণ সহায়তা',
    },
  },
  {
    id: 'ecommerce',
    label: {
      en: 'Order & E-Commerce Page Support',
      bn: 'অর্ডার, ই-কমার্স ও পেজ সাপোর্ট',
    },
  },
  {
    id: 'web-design',
    label: {
      en: 'Website, Graphic Design & Video Quote',
      bn: 'ওয়েবসাইট, গ্রাফিক ডিজাইন ও ভিডিও',
    },
  },
  {
    id: 'career-cv',
    label: {
      en: 'Hiring, Office Admin & CV Inquiry',
      bn: 'চাকরি, অফিস অ্যাডমিন ও সিভি তথ্য',
    },
  },
  {
    id: 'urgent',
    label: {
      en: 'Urgent Project / Direct Hotline',
      bn: 'জরুরি প্রজেক্ট ও সরাসরি হটলাইন',
    },
  },
];

export function buildAiCallbackGreeting(
  lang: Language,
  assistantName: string,
  phoneNumber: string,
  callerName?: string,
  topic?: string,
  appNumber?: string
): string {
  const safeName =
    assistantName.trim() || CHAT_ASSISTANT_PERSONAS[0].name[lang];
  const safePhone = phoneNumber.trim();
  const safeAppNumber = appNumber?.trim() || '+8809611525249';
  const safeCaller = callerName?.trim();
  const safeTopic = topic?.trim();

  if (lang === 'bn') {
    const callerIntro = safeCaller ? ` ${safeCaller}` : '';
    const topicPhrase = safeTopic ? ` (“${safeTopic}” নিয়ে)` : '';
    return `হ্যালো? আসসালামু আলাইকুম${callerIntro}! আমি ${safeName} বলছি—মোহাম্মদ ইব্রাহিমের অ্যাসিস্ট্যান্ট। অ্যাপস-এর নাম্বার ${safeAppNumber} থেকে আপনার দেওয়া ${safePhone} নাম্বারে ২৪/৭ এআই কাস্টমার কেয়ার কল ব্যাক করলাম${topicPhrase}। বলুন, কীভাবে সাহায্য করতে পারি?`;
  }

  const callerIntroEn = safeCaller ? ` ${safeCaller}` : '';
  const topicPhraseEn = safeTopic ? ` about "${safeTopic}"` : '';
  return `Hello${callerIntroEn}? Hi, this is ${safeName}, Assistant to Mohammad Ibrahim, calling your number ${safePhone} back from our app's 24/7 number ${safeAppNumber} with 24/7 AI Customer Care${topicPhraseEn}. Go ahead, how can I help you?`;
}

export function mapTwilioDigitToQuery(
  digits: string,
  lang: Language
): string | null {
  const clean = digits.trim();
  if (!clean) return null;
  if (clean === '1') {
    return lang === 'bn'
      ? 'ওয়েবসাইট, গ্রাফিক ডিজাইন ও ভিডিও এডিটিং সার্ভিস ও রেট বলুন'
      : 'Tell me about website, graphic design, video editing services and pricing';
  }
  if (clean === '2') {
    return lang === 'bn'
      ? 'মোহাম্মদ ইব্রাহিমের সিভি ও ২০১৬ থেকে আইটি অভিজ্ঞতা সম্পর্কে বলুন'
      : 'Tell me about Mohammad Ibrahim CV and IT experience since 2016';
  }
  if (clean === '3') {
    return lang === 'bn'
      ? 'ই-কমার্স অর্ডার ও সোশ্যাল পেজ মডারেশন সাপোর্ট সম্পর্কে বলুন'
      : 'Tell me about e-commerce order handling and social page support';
  }
  if (clean === '4' || clean === '0') {
    return lang === 'bn'
      ? 'হোয়াটসঅ্যাপ ও সরাসরি যোগাযোগের নাম্বার দিন'
      : 'Share direct WhatsApp and hotline contact numbers';
  }
  return null;
}

export function filterGalleryItems(
  items: GalleryItem[],
  category: GalleryCategory
): GalleryItem[] {
  if (category === 'all') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

export function validateMeetingForm(
  values: MeetingFormValues,
  lang: Language
): ValidationResult {
  const errors: Partial<Record<keyof MeetingFormValues, string>> = {};

  if (!values.name.trim()) {
    errors.name =
      lang === 'bn'
        ? 'আপনার পূর্ণ নাম লিখুন।'
        : 'Please enter your full name.';
  }

  if (!values.contact.trim()) {
    errors.contact =
      lang === 'bn'
        ? 'ফোন নম্বর বা ইমেইল ঠিকানা লিখুন।'
        : 'Please provide a phone number or email address.';
  }

  if (!values.date.trim()) {
    errors.date =
      lang === 'bn'
        ? 'মিটিংয়ের তারিখ নির্বাচন করুন।'
        : 'Please select a preferred meeting date.';
  }

  if (!values.timeSlot.trim()) {
    errors.timeSlot =
      lang === 'bn'
        ? 'একটি সময় নির্বাচন করুন।'
        : 'Please choose a time slot.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildMeetingSummaryText(
  values: MeetingFormValues,
  lang: Language,
  receiptId?: string
): string {
  const mode: MeetingMode = values.meetingMode === 'offline' ? 'offline' : 'zoom';
  const hasExplicitMode = values.meetingMode === 'zoom' || values.meetingMode === 'offline';
  const refLine = receiptId?.trim()
    ? lang === 'bn'
      ? `রিসিট আইডি: ${receiptId.trim()}`
      : `Receipt Ref: ${receiptId.trim()}`
    : null;

  if (lang === 'bn') {
    const modeLine = !hasExplicitMode
      ? null
      : mode === 'zoom'
        ? `সাক্ষাতের মাধ্যম: অনলাইন (Zoom ভিডিও মিটিং)`
        : `সাক্ষাতের মাধ্যম: অফলাইন (সরাসরি সাক্ষাৎ)`;
    const modeDetailLine = !hasExplicitMode
      ? null
      : mode === 'zoom'
        ? values.zoomLink?.trim()
          ? `Zoom লিংক: ${values.zoomLink.trim()}`
          : `Zoom লিংক: লিংক ছাড়াই অনুরোধ (সম্মতির পর ইব্রাহিম Zoom লিংক পাঠাবেন)`
        : `সাক্ষাতের স্থান: ${values.meetingLocation?.trim() || 'হালিশহর বি-ব্লক, চট্টগ্রাম (অথবা আপনার অফিস ঠিকানা)'}`;

    return [
      `নতুন মিটিং / সাক্ষাৎকারের আমন্ত্রণ — মোঃ ইব্রাহিম (Ibrahim ProfileHub · RNI Graphics)`,
      refLine,
      `নাম: ${values.name.trim()}`,
      values.organization.trim()
        ? `প্রতিষ্ঠান: ${values.organization.trim()}`
        : null,
      `যোগাযোগ: ${values.contact.trim()}`,
      modeLine,
      modeDetailLine,
      `বিষয়: ${values.topic}`,
      `তারিখ: ${values.date}`,
      `সময়: ${values.timeSlot}`,
      values.notes.trim() ? `বিস্তারিত: ${values.notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const modeLineEn = !hasExplicitMode
    ? null
    : mode === 'zoom'
      ? `Meeting Format: Online (Zoom Video Meeting)`
      : `Meeting Format: Offline (In-Person Meeting)`;
  const modeDetailLineEn = !hasExplicitMode
    ? null
    : mode === 'zoom'
      ? values.zoomLink?.trim()
        ? `Zoom Link: ${values.zoomLink.trim()}`
        : `Zoom Link: Requested without link (Host Md. Ibrahim will share Zoom link upon confirmation)`
      : `Meeting Location: ${values.meetingLocation?.trim() || 'Halishahar B-Block, Chattogram (or client office venue)'}`;

  return [
    `New Meeting Invitation — Md. Ibrahim (Ibrahim ProfileHub · RNI Graphics)`,
    refLine,
    `Name: ${values.name.trim()}`,
    values.organization.trim()
      ? `Organization: ${values.organization.trim()}`
      : null,
    `Contact: ${values.contact.trim()}`,
    modeLineEn,
    modeDetailLineEn,
    `Topic: ${values.topic}`,
    `Preferred Date: ${values.date}`,
    `Time Slot: ${values.timeSlot}`,
    values.notes.trim() ? `Notes: ${values.notes.trim()}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildMeetingCalendarIcs(
  values: MeetingFormValues,
  lang: Language,
  receiptId?: string
): string {
  const mode: MeetingMode = values.meetingMode === 'offline' ? 'offline' : 'zoom';
  const dateCompact = (values.date || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  let hour24 = 11;
  let minute = 0;
  const timeMatch = (values.timeSlot || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (timeMatch) {
    let h = Number(timeMatch[1]);
    const m = Number(timeMatch[2]);
    const meridiem = (timeMatch[3] || '').toUpperCase();
    if (meridiem === 'PM' && h < 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    hour24 = h;
    minute = m;
  }
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const startStamp = `${dateCompact}T${pad2(hour24)}${pad2(minute)}00`;
  const endHour = (hour24 + 1) % 24;
  const endStamp = `${dateCompact}T${pad2(endHour)}${pad2(minute)}00`;

  const location =
    mode === 'zoom'
      ? values.zoomLink?.trim() || 'Online Zoom Video Meeting (Host will share Zoom link)'
      : values.meetingLocation?.trim() || 'Halishahar B-Block, Chattogram (In-Person)';

  const summaryTitle =
    mode === 'zoom'
      ? `Zoom Meeting: ${values.topic} — Md. Ibrahim`
      : `In-Person Meeting: ${values.topic} — Md. Ibrahim`;

  const description = buildMeetingSummaryText(values, lang, receiptId).replace(/\n/g, '\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ibrahim ProfileHub//Meeting Invite//EN',
    'BEGIN:VEVENT',
    `UID:${receiptId || `profilehub-${dateCompact}-${pad2(hour24)}${pad2(minute)}`}@ibrahim`,
    `DTSTART;TZID=Asia/Dhaka:${startStamp}`,
    `DTEND;TZID=Asia/Dhaka:${endStamp}`,
    `SUMMARY:${summaryTitle}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildSmsUrl(phone: string, message: string): string {
  const e164 = normalizeToE164Phone(phone) || phone.replace(/[^\d+]/g, '');
  return `sms:${e164}?body=${encodeURIComponent(message)}`;
}

export function buildEmailMailtoUrl(
  email: string,
  subject: string,
  body: string
): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export interface MeetingReceipt {
  receiptId: string;
  issuedAtIso: string;
  issuedAtLabel: string;
  brandTitle: string;
  subBrand: string;
  hostName: string;
  hostPhone: string;
  hostHotline: string;
  hostEmail: string;
  customerName: string;
  customerOrganization: string;
  customerContact: string;
  topic: string;
  meetingMode: MeetingMode;
  meetingModeLabel: string;
  locationOrLinkLabel: string;
  hasCustomZoomLink: boolean;
  date: string;
  timeSlot: string;
  notes: string;
  statusLabel: string;
  summaryText: string;
  smsText: string;
  whatsappReceiptText: string;
}

export function generateMeetingReceiptId(values: MeetingFormValues): string {
  const dateCompact = (values.date || new Date().toISOString().split('T')[0]).replace(/-/g, '').slice(0, 8);
  const seed = `${values.name.trim()}|${values.contact.trim()}|${values.date}|${values.timeSlot}|${values.meetingMode || 'zoom'}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  return `CS-${dateCompact}-${suffix}`;
}

export function buildMeetingSmsText(
  values: MeetingFormValues,
  receiptId: string,
  lang: Language
): string {
  const mode: MeetingMode = values.meetingMode === 'offline' ? 'offline' : 'zoom';
  if (lang === 'bn') {
    const modeDetail =
      mode === 'zoom'
        ? values.zoomLink?.trim()
          ? `Zoom: ${values.zoomLink.trim()}`
          : 'Zoom (লিংক ছাড়া রিকুয়েস্ট)'
        : `অফলাইন: ${values.meetingLocation?.trim() || 'হালিশহর, চট্টগ্রাম'}`;
    return `[${receiptId}] আসসালামু আলাইকুম ইব্রাহিম, ${values.name.trim()} (${values.contact.trim()}) মিটিং আমন্ত্রণ পাঠিয়েছেন। ${modeDetail} | তারিখ: ${values.date}, ${values.timeSlot} | বিষয়: ${values.topic}।`;
  }
  const modeDetailEn =
    mode === 'zoom'
      ? values.zoomLink?.trim()
        ? `Zoom: ${values.zoomLink.trim()}`
        : 'Online Zoom (No link needed)'
      : `Offline: ${values.meetingLocation?.trim() || 'Halishahar, Chattogram'}`;
  return `[${receiptId}] Meeting invite for Md. Ibrahim from ${values.name.trim()} (${values.contact.trim()}). ${modeDetailEn} | ${values.date} @ ${values.timeSlot} | Topic: ${values.topic}.`;
}

export function buildMeetingReceipt(
  values: MeetingFormValues,
  lang: Language,
  data: PortfolioData,
  overrides?: { receiptId?: string; issuedAtIso?: string }
): MeetingReceipt {
  const mode: MeetingMode = values.meetingMode === 'offline' ? 'offline' : 'zoom';
  const receiptId = overrides?.receiptId?.trim() || generateMeetingReceiptId(values);
  const issuedAtIso = overrides?.issuedAtIso || new Date().toISOString();
  const dateObj = new Date(issuedAtIso);
  const issuedAtLabel = Number.isNaN(dateObj.getTime())
    ? issuedAtIso
    : dateObj.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });

  const hasCustomZoomLink = mode === 'zoom' && Boolean(values.zoomLink?.trim());
  const meetingModeLabel =
    lang === 'bn'
      ? mode === 'zoom'
        ? 'অনলাইন (Zoom ভিডিও মিটিং)'
        : 'অফলাইন (সরাসরি সাক্ষাৎ)'
      : mode === 'zoom'
        ? 'Online (Zoom Video Meeting)'
        : 'Offline (In-Person Meeting)';

  const locationOrLinkLabel =
    mode === 'zoom'
      ? values.zoomLink?.trim() ||
        (lang === 'bn'
          ? 'লিংক ছাড়াই কনফার্মড — সম্মতির পর ইব্রাহিম Zoom লিংক পাঠাবেন'
          : 'No Link Required — Host Md. Ibrahim will share Zoom link upon confirmation')
      : values.meetingLocation?.trim() ||
        (lang === 'bn'
          ? 'হালিশহর বি-ব্লক, চট্টগ্রাম (অথবা আপনার অফিস ঠিকানা)'
          : 'Halishahar B-Block, Chattogram (or client office)');

  const summaryText = buildMeetingSummaryText(values, lang, receiptId);
  const smsText = buildMeetingSmsText(values, receiptId, lang);

  const baseReceipt: Omit<MeetingReceipt, 'whatsappReceiptText'> = {
    receiptId,
    issuedAtIso,
    issuedAtLabel,
    brandTitle: data.profile.brandTitle[lang] || 'Ibrahim ProfileHub',
    subBrand:
      lang === 'bn'
        ? 'RNI Graphics · ২৪/৭ এক্সিকিউটিভ ক্লায়েন্ট ডেস্ক'
        : 'RNI Graphics · 24/7 Executive Client Desk',
    hostName: data.profile.name[lang],
    hostPhone: data.contact.whatsappPrimary,
    hostHotline: data.contact.serviceHotlines24x7[0] || '+8809611525249',
    hostEmail: data.contact.email,
    customerName: values.name.trim(),
    customerOrganization: values.organization.trim(),
    customerContact: values.contact.trim(),
    topic: values.topic,
    meetingMode: mode,
    meetingModeLabel,
    locationOrLinkLabel,
    hasCustomZoomLink,
    date: values.date,
    timeSlot: values.timeSlot,
    notes: values.notes.trim(),
    statusLabel:
      lang === 'bn'
        ? 'রিকুয়েস্ট গৃহীত · অটোমেটিক রিসিট ইস্যুড'
        : 'REQUEST RECEIVED · AUTOMATIC RECEIPT ISSUED',
    summaryText,
    smsText,
  };

  return {
    ...baseReceipt,
    whatsappReceiptText: buildWhatsAppReceiptMessage(baseReceipt, lang),
  };
}

export function buildWhatsAppReceiptMessage(
  receipt: Omit<MeetingReceipt, 'whatsappReceiptText'> | MeetingReceipt,
  lang: Language
): string {
  if (lang === 'bn') {
    return [
      `*${receipt.brandTitle}*`,
      `_${receipt.subBrand}_`,
      `━━━━━━━━━━━━━━━━━━`,
      `*অফিশিয়াল ক্লায়েন্ট মিটিং রিসিপ্ট*`,
      `*রিসিপ্ট নং:* \`${receipt.receiptId}\``,
      `*ইস্যুর সময়:* ${receipt.issuedAtLabel}`,
      `*স্ট্যাটাস:* ✓ কনফার্মড ক্লায়েন্ট রিসিপ্ট`,
      `━━━━━━━━━━━━━━━━━━`,
      `*গ্রাহকের নাম:* ${receipt.customerName}`,
      receipt.customerOrganization
        ? `*প্রতিষ্ঠান:* ${receipt.customerOrganization}`
        : null,
      `*যোগাযোগ:* ${receipt.customerContact}`,
      `*মিটিং মাধ্যম:* ${receipt.meetingModeLabel}`,
      receipt.meetingMode === 'zoom'
        ? `*Zoom লিংক:* ${receipt.locationOrLinkLabel}`
        : `*সাক্ষাতের স্থান:* ${receipt.locationOrLinkLabel}`,
      `*আলোচনার বিষয়:* ${receipt.topic}`,
      `*তারিখ ও সময়:* ${receipt.date} · ${receipt.timeSlot}`,
      receipt.notes ? `*বিশেষ নোট:* ${receipt.notes}` : null,
      `━━━━━━━━━━━━━━━━━━`,
      `_সরাসরি ক্লায়েন্ট রিসিপ্ট · ${receipt.hostName} (${receipt.hostPhone})_`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `*${receipt.brandTitle}*`,
    `_${receipt.subBrand}_`,
    `━━━━━━━━━━━━━━━━━━`,
    `*OFFICIAL CLIENT MEETING RECEIPT*`,
    `*Receipt No:* \`${receipt.receiptId}\``,
    `*Issued At:* ${receipt.issuedAtLabel}`,
    `*Status:* ✓ Confirmed Client Receipt`,
    `━━━━━━━━━━━━━━━━━━`,
    `*Client Name:* ${receipt.customerName}`,
    receipt.customerOrganization
      ? `*Organization:* ${receipt.customerOrganization}`
      : null,
    `*Client Contact:* ${receipt.customerContact}`,
    `*Meeting Format:* ${receipt.meetingModeLabel}`,
    receipt.meetingMode === 'zoom'
      ? `*Zoom Link:* ${receipt.locationOrLinkLabel}`
      : `*Venue:* ${receipt.locationOrLinkLabel}`,
    `*Topic:* ${receipt.topic}`,
    `*Date & Time:* ${receipt.date} · ${receipt.timeSlot}`,
    receipt.notes ? `*Notes:* ${receipt.notes}` : null,
    `━━━━━━━━━━━━━━━━━━`,
    `_Direct Client Receipt · ${receipt.hostName} (${receipt.hostPhone})_`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildMeetingReceiptHtml(
  receipt: MeetingReceipt,
  lang: Language
): string {
  const titleText =
    lang === 'bn'
      ? 'অফিশিয়াল মিটিং বুকিং রিসিট'
      : 'OFFICIAL MEETING SCHEDULE RECEIPT';
  const rows: Array<[string, string]> = [
    [lang === 'bn' ? 'রিসিট নম্বর' : 'Receipt Reference', receipt.receiptId],
    [lang === 'bn' ? 'ইস্যুর সময়' : 'Issued Timestamp', receipt.issuedAtLabel],
    [lang === 'bn' ? 'গ্রাহকের নাম' : 'Client / Guest', receipt.customerName],
    ...(receipt.customerOrganization
      ? [[lang === 'bn' ? 'প্রতিষ্ঠান' : 'Organization', receipt.customerOrganization] as [string, string]]
      : []),
    [lang === 'bn' ? 'গ্রাহকের যোগাযোগ' : 'Guest Contact', receipt.customerContact],
    [lang === 'bn' ? 'মিটিংয়ের মাধ্যম' : 'Meeting Format', receipt.meetingModeLabel],
    [
      receipt.meetingMode === 'zoom'
        ? lang === 'bn'
          ? 'Zoom লিংক স্ট্যাটাস'
          : 'Zoom Link Status'
        : lang === 'bn'
          ? 'সাক্ষাতের স্থান'
          : 'Meeting Venue',
      receipt.locationOrLinkLabel,
    ],
    [lang === 'bn' ? 'আলোচনার বিষয়' : 'Topic / Agenda', receipt.topic],
    [lang === 'bn' ? 'নির্ধারিত তারিখ ও সময়' : 'Date & Time Slot', `${receipt.date} · ${receipt.timeSlot}`],
    ...(receipt.notes
      ? [[lang === 'bn' ? 'বিশেষ নোট' : 'Notes', receipt.notes] as [string, string]]
      : []),
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) =>
        `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(val)}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(receipt.brandTitle)} — ${escapeHtml(receipt.receiptId)}</title>
  <style>
    @page { size: A5 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #09090b; background: #f4f4f5; }
    .receipt { max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 14px; overflow: hidden; box-shadow: 0 12px 30px rgba(9, 9, 11, 0.08); }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: #09090b; color: #fafafa; padding: 22px 24px; border-bottom: 4px solid #2563eb; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .mark { width: 42px; height: 42px; flex: 0 0 42px; }
    .brand h1 { margin: 0; font-size: 18px; letter-spacing: -0.02em; }
    .brand p { margin: 3px 0 0; font-size: 11px; color: #93c5fd; font-weight: 600; }
    .badge { padding: 6px 10px; border-radius: 999px; background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.45); color: #6ee7b7; font-size: 10px; font-weight: 700; letter-spacing: 0.05em; white-space: nowrap; }
    .body { padding: 22px 24px; }
    .subhead { margin: 0 0 14px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #1d4ed8; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 4px; border-bottom: 1px solid #f4f4f5; vertical-align: top; }
    th { width: 36%; color: #52525b; font-weight: 600; }
    td { color: #09090b; font-weight: 500; }
    .host { margin-top: 18px; padding: 14px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 12px; color: #334155; line-height: 1.6; }
    .host strong { color: #09090b; }
    .foot { padding: 12px 24px; background: #fafafa; border-top: 1px solid #e4e4e7; font-size: 11px; color: #71717a; display: flex; justify-content: space-between; gap: 12px; }
    @media print { body { background: #fff; padding: 0; } .receipt { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="head">
      <div class="brand">
        <svg class="mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="64" height="64" rx="14" fill="#18181b" stroke="#2563eb" stroke-width="2.5"/>
          <path d="M19 41V23.5L27 33.5L35 23.5V41" stroke="#fafafa" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M43 24V41" stroke="#3b82f6" stroke-width="3.8" stroke-linecap="round"/>
          <rect x="41" y="18.5" width="4" height="3.2" rx="1" fill="#60a5fa"/>
        </svg>
        <div>
          <h1>${escapeHtml(receipt.brandTitle)}</h1>
          <p>${escapeHtml(receipt.subBrand)}</p>
        </div>
      </div>
      <span class="badge">${escapeHtml(receipt.statusLabel)}</span>
    </div>
    <div class="body">
      <p class="subhead">${escapeHtml(titleText)}</p>
      <table>${rowsHtml}</table>
      <div class="host">
        <strong>${escapeHtml(receipt.hostName)}</strong> · WhatsApp / SMS: ${escapeHtml(receipt.hostPhone)} · 24/7 Hotline: ${escapeHtml(receipt.hostHotline)}<br/>
        Email: ${escapeHtml(receipt.hostEmail)}
      </div>
    </div>
    <div class="foot">
      <span>${escapeHtml(receipt.receiptId)}</span>
      <span>${escapeHtml(lang === 'bn' ? 'স্বয়ংক্রিয়ভাবে জেনারেটেড গ্রাহক রিসিট' : 'Auto-Generated Branded Customer Receipt')}</span>
    </div>
  </div>
</body>
</html>`;
}

export function downloadMeetingReceiptHtml(
  receipt: MeetingReceipt,
  lang: Language
): boolean {
  try {
    const html = buildMeetingReceiptHtml(receipt, lang);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt_${receipt.receiptId}_Ibrahim_ProfileHub.html`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Builds a valid, standards-compliant single-page A4 PDF (%PDF-1.4)
 * embedding a baseline JPEG image via /DCTDecode so Bengali & English
 * typography renders identically across every PDF viewer with zero font bugs.
 */
export function buildSinglePagePdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number,
  pageWidthPt = 595.28,
  pageHeightPt = 841.89
): Uint8Array {
  const encoder = new TextEncoder();
  const safeW = Math.max(1, Math.round(imgWidth));
  const safeH = Math.max(1, Math.round(imgHeight));
  const safePageW = Number(pageWidthPt.toFixed(2));
  const safePageH = Number(pageHeightPt.toFixed(2));

  const chunks: Uint8Array[] = [];
  let offset = 0;
  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushAscii = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  // PDF 1.4 header + binary comment bytes
  pushAscii('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets: number[] = [0];

  // 1: Catalog
  offsets[1] = offset;
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = offset;
  pushAscii('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page (default A4 Portrait: 595.28 x 841.89 pt)
  offsets[3] = offset;
  pushAscii(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${safePageW} ${safePageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: JPEG Image XObject
  offsets[4] = offset;
  pushAscii(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${safeW} /Height ${safeH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushAscii('\nendstream\nendobj\n');

  // 5: Page Content Stream drawing the image edge-to-edge on the page
  const contentStream = `q\n${safePageW} 0 0 ${safePageH} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5] = offset;
  pushAscii(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // Cross-reference table
  const xrefOffset = offset;
  pushAscii('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushAscii(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushAscii(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const output = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  return output;
}

function loadImageWithTimeout(src: string, timeoutMs = 1200): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function renderMeetingMemoCanvas(
  receipt: MeetingReceipt,
  lang: Language
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;

  // Wait briefly for web fonts (Hind Siliguri / Plus Jakarta Sans) so Bengali glyphs shape cleanly
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 350)),
    ]);
  }

  const width = 1240;
  const height = 1754; // Exact A4 portrait proportion (1:1.4145)
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSans =
    lang === 'bn'
      ? "'Hind Siliguri', 'DM Sans', system-ui, -apple-system, sans-serif"
      : "'Plus Jakarta Sans', 'DM Sans', 'Hind Siliguri', system-ui, sans-serif";
  const fontMono = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

  // Crisp paper background + subtle executive outer frame
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 42, 42, width - 84, height - 84, 18);
  ctx.stroke();

  // Top Executive Memo Masthead
  ctx.save();
  drawRoundedRectPath(ctx, 44, 44, width - 88, 224, 16);
  ctx.clip();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(44, 44, width - 88, 224);

  // Subtle decorative diagonal accent bar on right of masthead
  ctx.fillStyle = '#172554';
  ctx.beginPath();
  ctx.moveTo(width - 420, 44);
  ctx.lineTo(width - 44, 44);
  ctx.lineTo(width - 44, 268);
  ctx.lineTo(width - 480, 268);
  ctx.closePath();
  ctx.fill();

  // Blue bottom stripe on masthead
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(44, 258, width - 88, 10);
  ctx.restore();

  // Draw official brand emblem (image if available, clean vector MI mark fallback)
  const emblemImg = await loadImageWithTimeout(
    resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png')
  );
  if (emblemImg) {
    ctx.save();
    drawRoundedRectPath(ctx, 84, 88, 114, 114, 20);
    ctx.clip();
    ctx.drawImage(emblemImg, 84, 88, 114, 114);
    ctx.restore();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, 84, 88, 114, 114, 20);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, 84, 88, 114, 114, 20);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fafafa';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(112, 166);
    ctx.lineTo(112, 126);
    ctx.lineTo(132, 148);
    ctx.lineTo(152, 126);
    ctx.lineTo(152, 166);
    ctx.stroke();

    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(170, 130);
    ctx.lineTo(170, 166);
    ctx.stroke();
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(166, 112, 8, 7);
  }

  // Brand Title & Sub-brand
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 38px ${fontSans}`;
  ctx.fillText(receipt.brandTitle, 222, 134);

  ctx.fillStyle = '#93c5fd';
  ctx.font = `600 22px ${fontSans}`;
  ctx.fillText(receipt.subBrand, 222, 172);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = `500 18px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'হালিশহর বি-ব্লক, চট্টগ্রাম · ২৪/৭ অনলাইন ও অফলাইন সেবা'
      : 'Halishahar B-Block, Chattogram · 24/7 Online & In-Person Desk',
    222,
    206
  );

  // Right-side contact block inside masthead
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 19px ${fontMono}`;
  ctx.fillText(`WhatsApp: ${receipt.hostPhone}`, width - 84, 124);
  ctx.fillText(`24/7 Hotline: ${receipt.hostHotline}`, width - 84, 158);
  ctx.fillStyle = '#93c5fd';
  ctx.font = `500 18px ${fontSans}`;
  ctx.fillText(receipt.hostEmail, width - 84, 194);
  ctx.textAlign = 'left';

  // Centered Memo Title Pill / Voucher Banner
  const bannerW = 620;
  const bannerX = (width - bannerW) / 2;
  ctx.fillStyle = '#eff6ff';
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, bannerX, 298, bannerW, 64, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = `700 25px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'অফিশিয়াল মিটিং বুকিং মেমো / রিসিপ্ট'
      : 'OFFICIAL MEETING SCHEDULE MEMO / RECEIPT',
    width / 2,
    339
  );
  ctx.textAlign = 'left';

  // Memo Reference Strip (Memo No | Issued Date | Status)
  const stripY = 392;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 84, stripY, width - 168, 92, 12);
  ctx.fill();
  ctx.stroke();

  // Column dividers in strip
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(465, stripY + 14);
  ctx.lineTo(465, stripY + 78);
  ctx.moveTo(855, stripY + 14);
  ctx.lineTo(855, stripY + 78);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `600 16px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'মেমো / রিসিপ্ট নং (MEMO NO.)' : 'MEMO / RECEIPT NO.', 110, stripY + 34);
  ctx.fillText(lang === 'bn' ? 'ইস্যুর তারিখ ও সময়' : 'ISSUED DATE & TIME', 490, stripY + 34);
  ctx.fillText(lang === 'bn' ? 'বুকিং স্ট্যাটাস' : 'BOOKING STATUS', 880, stripY + 34);

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 24px ${fontMono}`;
  ctx.fillText(receipt.receiptId, 110, stripY + 70);

  ctx.font = `600 20px ${fontSans}`;
  ctx.fillText(receipt.issuedAtLabel, 490, stripY + 70);

  // Confirmed green badge inside strip
  ctx.fillStyle = '#dcfce7';
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 880, stripY + 43, 250, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#15803d';
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText(
    lang === 'bn' ? '✓ কনফার্মড রিসিপ্ট' : '✓ CONFIRMED RECEIPT',
    904,
    stripY + 67
  );

  // Client / Guest Details Memo Block
  const guestY = 514;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 84, guestY, width - 168, 164, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f1f5f9';
  drawRoundedRectPath(ctx, 85, guestY + 1, width - 170, 44, 11);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(
    lang === 'bn' ? 'গ্রাহক / অতিথির তথ্য (CLIENT / GUEST DETAILS)' : 'CLIENT / GUEST DETAILS',
    110,
    guestY + 30
  );

  ctx.fillStyle = '#475569';
  ctx.font = `600 18px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'গ্রাহকের নাম:' : 'Guest Name:', 110, guestY + 86);
  ctx.fillText(lang === 'bn' ? 'যোগাযোগ:' : 'Contact:', 110, guestY + 132);

  ctx.fillStyle = '#09090b';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText(receipt.customerName, 260, guestY + 86);
  ctx.font = `600 21px ${fontMono}`;
  ctx.fillText(receipt.customerContact, 260, guestY + 132);

  ctx.fillStyle = '#475569';
  ctx.font = `600 18px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'প্রতিষ্ঠান:' : 'Organization:', 680, guestY + 86);
  ctx.fillText(lang === 'bn' ? 'হোস্ট / প্রতিনিধি:' : 'Host:', 680, guestY + 132);

  ctx.fillStyle = '#09090b';
  ctx.font = `600 21px ${fontSans}`;
  ctx.fillText(
    receipt.customerOrganization || (lang === 'bn' ? 'ব্যক্তিগত / উল্লেখ নেই' : 'Individual'),
    820,
    guestY + 86
  );
  ctx.fillText(receipt.hostName, 820, guestY + 132);

  // Word-wrap helper for crisp Bangla + English multi-line table cells
  const wrapLines = (text: string, maxWidth: number, font: string): string[] => {
    ctx.font = font;
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return ['—'];
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  // Classic Memo Ledger Table (SL | Particulars | Schedule Details)
  const tableX = 84;
  const tableW = width - 168;
  const colSlW = 90;
  const colLabelW = 310;
  const colValX = tableX + colSlW + colLabelW;
  const colValW = tableW - colSlW - colLabelW - 30;
  let tableY = 710;

  // Table header bar
  ctx.fillStyle = '#0f172a';
  drawRoundedRectPath(ctx, tableX, tableY, tableW, 54, 10);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'নং' : 'SL', tableX + 26, tableY + 34);
  ctx.fillText(lang === 'bn' ? 'বিবরণ (PARTICULARS)' : 'PARTICULARS', tableX + colSlW + 18, tableY + 34);
  ctx.fillText(lang === 'bn' ? 'সিডিউল ও মিটিংয়ের তথ্য (DETAILS)' : 'MEETING & SCHEDULE DETAILS', colValX + 18, tableY + 34);

  tableY += 54;

  const memoRows: Array<{ sl: string; label: string; value: string; highlight?: boolean }> = [
    {
      sl: '01',
      label: lang === 'bn' ? 'মিটিংয়ের মাধ্যম' : 'Meeting Format',
      value: receipt.meetingModeLabel,
      highlight: true,
    },
    {
      sl: '02',
      label:
        receipt.meetingMode === 'zoom'
          ? lang === 'bn'
            ? 'Zoom লিংক স্ট্যাটাস'
            : 'Zoom Link Status'
          : lang === 'bn'
            ? 'সাক্ষাতের স্থান'
            : 'Meeting Venue',
      value: receipt.locationOrLinkLabel,
    },
    {
      sl: '03',
      label: lang === 'bn' ? 'আলোচনার বিষয়' : 'Consultation Topic',
      value: receipt.topic,
    },
    {
      sl: '04',
      label: lang === 'bn' ? 'নির্ধারিত তারিখ ও সময়' : 'Scheduled Date & Time',
      value: `${receipt.date}  ·  ${receipt.timeSlot}`,
      highlight: true,
    },
    ...(receipt.notes
      ? [
          {
            sl: '05',
            label: lang === 'bn' ? 'সংক্ষিপ্ত বার্তা / নোট' : 'Client Notes / Agenda',
            value: receipt.notes,
          },
        ]
      : []),
    {
      sl: receipt.notes ? '06' : '05',
      label: lang === 'bn' ? 'সিডিউল / পরামর্শ ফি' : 'Consultation Charge',
      value:
        lang === 'bn'
          ? 'BDT 0.00 (ফ্রি প্রাথমিক কনসালটেশন ও বুকিং)'
          : 'BDT 0.00 (Complimentary Consultation & Booking)',
    },
  ];

  const valFont = `600 20px ${fontSans}`;
  const labelFont = `600 19px ${fontSans}`;

  for (let i = 0; i < memoRows.length; i++) {
    const row = memoRows[i];
    const wrappedVal = wrapLines(row.value, colValW, valFont);
    const rowH = Math.max(66, wrappedVal.length * 30 + 34);

    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    ctx.fillRect(tableX, tableY, tableW, rowH);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tableX, tableY, tableW, rowH);

    // Vertical column borders
    ctx.beginPath();
    ctx.moveTo(tableX + colSlW, tableY);
    ctx.lineTo(tableX + colSlW, tableY + rowH);
    ctx.moveTo(colValX, tableY);
    ctx.lineTo(colValX, tableY + rowH);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = `700 19px ${fontMono}`;
    ctx.fillText(row.sl, tableX + 28, tableY + 40);

    ctx.fillStyle = '#334155';
    ctx.font = labelFont;
    ctx.fillText(row.label, tableX + colSlW + 18, tableY + 40);

    ctx.fillStyle = row.highlight ? '#1d4ed8' : '#09090b';
    ctx.font = valFont;
    for (let li = 0; li < wrappedVal.length; li++) {
      ctx.fillText(wrappedVal[li], colValX + 18, tableY + 40 + li * 30);
    }

    tableY += rowH;
  }

  // Instructions / Dispatch Notice Box
  const noteBoxY = Math.min(tableY + 34, 1280);
  ctx.fillStyle = '#eff6ff';
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 84, noteBoxY, width - 168, 128, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e3a8a';
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'গুরুত্বপূর্ণ নির্দেশনা ও সরাসরি যোগাযোগ:'
      : 'Important Notes & Direct Confirmation Channels:',
    110,
    noteBoxY + 36
  );

  ctx.fillStyle = '#1e40af';
  ctx.font = `500 18px ${fontSans}`;
  const noteLine1 =
    lang === 'bn'
      ? '• এই মেমো রিসিপ্টটি আপনার সিডিউল অনুরোধের অফিশিয়াল প্রমাণপত্র। কোনো Zoom লিংক না দিলেও কনফার্মেশনের পর লিংক পাঠানো হবে।'
      : '• This official memo receipt confirms your schedule request. If no Zoom link was entered, Md. Ibrahim will share it upon confirmation.';
  const noteLine2 =
    lang === 'bn'
      ? `• তাৎক্ষণিক সমন্বয়ের জন্য WhatsApp / SMS: ${receipt.hostPhone} অথবা ২৪/৭ হটলাইন: ${receipt.hostHotline}।`
      : `• For immediate coordination, reach WhatsApp / SMS: ${receipt.hostPhone} or 24/7 Hotline: ${receipt.hostHotline}.`;

  const n1Lines = wrapLines(noteLine1, width - 220, `500 18px ${fontSans}`);
  let ny = noteBoxY + 68;
  for (const l of n1Lines.slice(0, 2)) {
    ctx.fillText(l, 110, ny);
    ny += 26;
  }
  ctx.fillText(noteLine2, 110, Math.min(ny + 4, noteBoxY + 112));

  // Official Verification Rubber Stamp (Left-Center) & Authorized Signature (Right)
  const sigY = 1480;

  // Draw double-ring circular VERIFIED brand stamp
  ctx.save();
  ctx.translate(235, sigY + 46);
  ctx.rotate(-0.14);
  ctx.strokeStyle = 'rgba(22, 163, 74, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(22, 163, 74, 0.08)';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#15803d';
  ctx.font = `800 18px ${fontSans}`;
  ctx.fillText('VERIFIED', 0, -8);
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillText('PROFILEHUB', 0, 14);
  ctx.font = `600 11px ${fontSans}`;
  ctx.fillText('RNI GRAPHICS', 0, 32);
  ctx.restore();

  // Middle Guest Acknowledgement Block
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(460, sigY + 78);
  ctx.lineTo(740, sigY + 78);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = `600 18px ${fontSans}`;
  ctx.fillText(receipt.customerName, 600, sigY + 62);
  ctx.fillStyle = '#64748b';
  ctx.font = `500 16px ${fontSans}`;
  ctx.fillText(lang === 'bn' ? 'গ্রাহকের নাম / রেফারেন্স' : 'Guest / Client Reference', 600, sigY + 104);

  // Right Authorized Signature Block (with crisp calligraphic stroke)
  ctx.save();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(895, sigY + 52);
  ctx.bezierCurveTo(912, sigY + 10, 932, sigY + 66, 956, sigY + 34);
  ctx.bezierCurveTo(975, sigY + 12, 985, sigY + 58, 1018, sigY + 42);
  ctx.bezierCurveTo(1042, sigY + 30, 1062, sigY + 56, 1098, sigY + 46);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(855, sigY + 78);
  ctx.lineTo(1145, sigY + 78);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText(receipt.hostName, 1000, sigY + 104);
  ctx.fillStyle = '#475569';
  ctx.font = `500 15px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'প্রতিষ্ঠাতা, RNI Graphics · ProfileHub'
      : 'Founder, RNI Graphics · ProfileHub',
    1000,
    sigY + 128
  );
  ctx.textAlign = 'left';

  // Bottom Memo Footer Rule
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, height - 102);
  ctx.lineTo(width - 84, height - 102);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `600 16px ${fontMono}`;
  ctx.fillText(`MEMO REF: ${receipt.receiptId}`, 84, height - 68);

  ctx.textAlign = 'right';
  ctx.font = `500 16px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'স্বয়ংক্রিয়ভাবে জেনারেটেড ব্র্যান্ডেড মেমো রিসিপ্ট (PDF) · Ibrahim ProfileHub'
      : 'Auto-Generated Branded Memo Receipt (PDF) · Ibrahim ProfileHub',
    width - 84,
    height - 68
  );
  ctx.textAlign = 'left';

  return canvas;
}

export interface MeetingReceiptPdfAssets {
  pdfBlob: Blob;
  pdfBytes: Uint8Array;
  pdfUrl: string;
  previewDataUrl: string;
  filename: string;
}

export async function buildMeetingReceiptPdfAssets(
  receipt: MeetingReceipt,
  lang: Language
): Promise<MeetingReceiptPdfAssets | null> {
  try {
    const canvas = await renderMeetingMemoCanvas(receipt, lang);
    if (!canvas) return null;

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64Part = jpegDataUrl.split(',')[1];
    if (!base64Part) return null;

    const jpegBytes = base64ToUint8Array(base64Part);
    const pdfBytes = buildSinglePagePdfFromJpeg(
      jpegBytes,
      canvas.width,
      canvas.height
    );
    if (!isValidPdfBytes(pdfBytes)) return null;

    const pdfBlob = new Blob([new Uint8Array(pdfBytes)], {
      type: 'application/pdf',
    });
    const pdfUrl = URL.createObjectURL(pdfBlob);
    const filename = `Memo_Receipt_${receipt.receiptId}_Ibrahim_ProfileHub.pdf`;

    return {
      pdfBlob,
      pdfBytes,
      pdfUrl,
      previewDataUrl: jpegDataUrl,
      filename,
    };
  } catch {
    return null;
  }
}

export function triggerBlobUrlDownload(url: string, filename: string): boolean {
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      try {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
      } catch {
        // Ignore cleanup failures
      }
    }, 1200);
    return true;
  } catch {
    return false;
  }
}

export async function downloadMeetingReceiptPdf(
  receipt: MeetingReceipt,
  lang: Language,
  existingAssets?: MeetingReceiptPdfAssets | null
): Promise<MeetingReceiptPdfAssets | null> {
  const assets =
    existingAssets ?? (await buildMeetingReceiptPdfAssets(receipt, lang));
  if (!assets) return null;
  triggerBlobUrlDownload(assets.pdfUrl, assets.filename);
  return assets;
}

export async function downloadMeetingReceiptPng(
  receipt: MeetingReceipt,
  lang: Language
): Promise<boolean> {
  try {
    const canvas = await renderMeetingMemoCanvas(receipt, lang);
    if (!canvas) return false;
    const filename = `Memo_Receipt_${receipt.receiptId}_Ibrahim_ProfileHub.png`;
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    });
    if (blob) {
      const blobUrl = URL.createObjectURL(blob);
      const ok = triggerBlobUrlDownload(blobUrl, filename);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 6000);
      return ok;
    }
    const pngUrl = canvas.toDataURL('image/png');
    return triggerBlobUrlDownload(pngUrl, filename);
  } catch {
    return false;
  }
}

function escapeVCardValue(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildVCardContent(data: PortfolioData, lang: Language): string {
  const emails = getContactEmails(data.contact);
  const fullNameEn = data.profile.name.en.trim() || 'Md. Ibrahim';
  const brand = data.profile.brandTitle.en.trim() || 'Ibrahim ProfileHub';
  const roleTitle =
    lang === 'bn'
      ? 'প্রতিষ্ঠাতা, RNI Graphics · কম্পিউটার সায়েন্স শিক্ষার্থী'
      : 'Founder, RNI Graphics · Computer Science & Technology';
  const presentAddr = data.profile.presentAddress.en.trim();
  const noteText =
    lang === 'bn'
      ? `অফিশিয়াল ডিজিটাল ভিজিটিং কার্ড, সিভি ও পোর্টফোলিও — ${brand} · পিতা: ${data.profile.fatherName.bn} · রক্তের গ্রুপ: ${data.profile.bloodGroup.en}`
      : `Official Digital Visiting Card, CV & Full Profile — ${brand} · Blood Group: ${data.profile.bloodGroup.en}`;

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:Ibrahim;Md.;;;`,
    `FN:${escapeVCardValue(fullNameEn)}`,
    `ORG:${escapeVCardValue(`${brand};RNI Graphics`)}`,
    `TITLE:${escapeVCardValue(roleTitle)}`,
  ];

  data.contact.personalNumbers.forEach((phone, idx) => {
    lines.push(
      `TEL;TYPE=CELL${idx === 0 ? ',PREF,VOICE' : ',VOICE'}:${phone.replace(/\s+/g, '')}`
    );
  });

  data.contact.serviceHotlines24x7.forEach((hotline) => {
    lines.push(`TEL;TYPE=WORK,VOICE:${hotline.replace(/\s+/g, '')}`);
  });

  emails.forEach((email, idx) => {
    lines.push(`EMAIL;TYPE=INTERNET${idx === 0 ? ',PREF' : ''}:${email}`);
  });

  if (presentAddr) {
    lines.push(`ADR;TYPE=WORK:;;${escapeVCardValue(presentAddr)};Chattogram;;;Bangladesh`);
  }

  if (data.contact.linkedin) {
    lines.push(`URL;TYPE=LinkedIn:${normalizeExternalUrl(data.contact.linkedin)}`);
  }
  if (data.contact.facebook) {
    lines.push(`URL;TYPE=Facebook:${normalizeExternalUrl(data.contact.facebook)}`);
  }
  if (data.contact.facebookPersonalPage) {
    lines.push(
      `URL;TYPE=FacebookPage:${normalizeExternalUrl(data.contact.facebookPersonalPage)}`
    );
  }
  if (data.contact.facebookRniGraphicsPage) {
    lines.push(
      `URL;TYPE=RNIGraphics:${normalizeExternalUrl(data.contact.facebookRniGraphicsPage)}`
    );
  }
  if (data.contact.youtubeChannel) {
    lines.push(
      `URL;TYPE=YouTube:${normalizeExternalUrl(data.contact.youtubeChannel)}`
    );
  }
  if (data.contact.behance) {
    lines.push(`URL;TYPE=Behance:${normalizeExternalUrl(data.contact.behance)}`);
  }

  lines.push(`NOTE:${escapeVCardValue(noteText)}`);
  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadVCardFile(data: PortfolioData, lang: Language): boolean {
  try {
    const vcf = buildVCardContent(data, lang);
    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const ok = triggerBlobUrlDownload(url, 'Md_Ibrahim_Visiting_Card.vcf');
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return ok;
  } catch {
    return false;
  }
}

export async function renderVisitingCardCanvas(
  data: PortfolioData,
  lang: Language
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;

  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 350)),
    ]);
  }

  const width = 1050;
  const height = 600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontSans =
    lang === 'bn'
      ? '"Hind Siliguri", "Plus Jakarta Sans", sans-serif'
      : '"Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';

  // Deep obsidian executive card canvas
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#09090b');
  bg.addColorStop(0.55, '#111827');
  bg.addColorStop(1, '#09090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid & ambient glow
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < width; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 48; gy < height; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Top cobalt-to-gold hairline rule
  const topBar = ctx.createLinearGradient(0, 0, width, 0);
  topBar.addColorStop(0, '#2563eb');
  topBar.addColorStop(0.55, '#f59e0b');
  topBar.addColorStop(1, '#2563eb');
  ctx.fillStyle = topBar;
  ctx.fillRect(0, 0, width, 10);

  // Inner executive border frame
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 26, 30, width - 52, height - 60, 18);
  ctx.stroke();

  // Load portrait & emblem gracefully
  const [portraitImg, emblemImg] = await Promise.all([
    loadImageWithTimeout(resolvePublicAssetUrl(data.profile.portraitUrl), 1200),
    loadImageWithTimeout(resolvePublicAssetUrl('/assets/brand/md-ibrahim-emblem.png'), 900),
  ]);

  // Left identity panel
  const leftX = 64;
  if (emblemImg) {
    ctx.save();
    drawRoundedRectPath(ctx, leftX, 62, 54, 54, 12);
    ctx.clip();
    ctx.drawImage(emblemImg, leftX, 62, 54, 54);
    ctx.restore();
  }

  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText(data.profile.brandTitle[lang], emblemImg ? leftX + 68 : leftX, 86);

  ctx.fillStyle = '#93c5fd';
  ctx.font = `600 14px ${fontMono}`;
  ctx.fillText('OFFICIAL DIGITAL VISITING CARD · CV & PROFILE', emblemImg ? leftX + 68 : leftX, 110);

  // Name & Headline Role
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 48px ${fontSans}`;
  ctx.fillText(data.profile.name[lang], leftX, 198);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 22px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'প্রতিষ্ঠাতা, RNI Graphics · কম্পিউটার সায়েন্স (CST)'
      : 'Founder, RNI Graphics · Computer Science & Tech',
    leftX,
    236
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 17px ${fontSans}`;
  ctx.fillText(
    lang === 'bn'
      ? 'ই-কমার্স অপারেশন · গ্রাফিক ডিজাইন · ভিডিও এডিটিং · এআই ওয়েব ডেভেলপমেন্ট'
      : 'E-Commerce Ops · Brand Design · Commercial Video · AI Web Solutions',
    leftX,
    268
  );

  // Horizontal divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX, 298);
  ctx.lineTo(710, 298);
  ctx.stroke();

  // Contact Details Grid (2 columns inside left area)
  const emails = getContactEmails(data.contact);
  const contactItems: Array<[string, string]> = [
    [lang === 'bn' ? 'ব্যক্তিগত ফোন / WhatsApp' : 'DIRECT / WHATSAPP', data.contact.personalNumbers.join(' · ')],
    [lang === 'bn' ? '২৪/৭ সার্ভিস হটলাইন' : '24/7 SERVICE HOTLINE', data.contact.serviceHotlines24x7.join(' · ')],
    [lang === 'bn' ? 'ইমেইল (Gmail)' : 'OFFICIAL EMAILS', emails.join(' · ')],
    [lang === 'bn' ? 'বর্তমান ঠিকানা' : 'LOCATION', data.profile.presentAddress[lang]],
  ];

  let cy = 336;
  for (const [label, val] of contactItems) {
    ctx.fillStyle = '#60a5fa';
    ctx.font = `700 13px ${fontMono}`;
    ctx.fillText(label, leftX, cy);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 19px ${fontSans}`;
    ctx.fillText(val, leftX, cy + 24);
    cy += 58;
  }

  // Right Executive Portrait Frame
  const frameX = 758;
  const frameY = 74;
  const frameW = 228;
  const frameH = 310;

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.clip();
  if (portraitImg) {
    const imgRatio = portraitImg.width / portraitImg.height;
    const boxRatio = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;
    if (imgRatio > boxRatio) {
      drawW = frameH * imgRatio;
      drawX = frameX - (drawW - frameW) / 2;
    } else {
      drawH = frameW / imgRatio;
      drawY = frameY - (drawH - frameH) * 0.14;
    }
    ctx.drawImage(portraitImg, drawX, drawY, drawW, drawH);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 20);
  ctx.stroke();

  // Verified Credentials Box below portrait
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, frameX, 404, frameW, 130, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 13px ${fontMono}`;
  ctx.fillText('VERIFIED CREDENTIALS', frameX + 18, 432);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 16px ${fontSans}`;
  ctx.fillText(`${lang === 'bn' ? 'রক্তের গ্রুপ:' : 'Blood:'} ${data.profile.bloodGroup.en}`, frameX + 18, 464);
  ctx.fillText(`${lang === 'bn' ? 'প্রতিষ্ঠা:' : 'Agency:'} RNI Graphics`, frameX + 18, 492);
  ctx.fillStyle = '#93c5fd';
  ctx.font = `600 14px ${fontMono}`;
  ctx.fillText('24/7 ONLINE & OFFLINE', frameX + 18, 520);

  return canvas;
}

export async function downloadVisitingCardPdf(
  data: PortfolioData,
  lang: Language
): Promise<boolean> {
  try {
    const canvas = await renderVisitingCardCanvas(data, lang);
    if (!canvas) return false;
    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const base64Part = jpegDataUrl.split(',')[1];
    if (!base64Part) return false;
    const jpegBytes = base64ToUint8Array(base64Part);
    // Standard landscape visiting card PDF dimensions (360 x 205.71 pt)
    const pdfBytes = buildSinglePagePdfFromJpeg(
      jpegBytes,
      canvas.width,
      canvas.height,
      360,
      205.71
    );
    if (!isValidPdfBytes(pdfBytes)) return false;
    const blob = new Blob([new Uint8Array(pdfBytes)], {
      type: 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const ok = triggerBlobUrlDownload(url, 'Md_Ibrahim_Visiting_Card.pdf');
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return ok;
  } catch {
    return false;
  }
}

export async function downloadVisitingCardPng(
  data: PortfolioData,
  lang: Language
): Promise<boolean> {
  try {
    const canvas = await renderVisitingCardCanvas(data, lang);
    if (!canvas) return false;
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    });
    if (blob) {
      const url = URL.createObjectURL(blob);
      const ok = triggerBlobUrlDownload(url, 'Md_Ibrahim_Visiting_Card.png');
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return ok;
    }
    const pngUrl = canvas.toDataURL('image/png');
    return triggerBlobUrlDownload(pngUrl, 'Md_Ibrahim_Visiting_Card.png');
  } catch {
    return false;
  }
}

export function getContactEmails(contact: PortfolioData['contact']): string[] {
  const candidates = [
    contact.email,
    ...(Array.isArray(contact.emails) ? contact.emails : []),
  ]
    .map((e) => (typeof e === 'string' ? e.trim() : ''))
    .filter(Boolean);
  return Array.from(new Set(candidates));
}

export function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function detectConversationLanguage(
  query: string,
  fallbackLang: Language
): Language {
  const trimmed = normalizeBanglaUnicode(query).trim();
  if (!trimmed) return fallbackLang;

  // Bengali Unicode block
  if (/[\u0980-\u09FF]/.test(trimmed)) {
    return 'bn';
  }

  const lower = trimmed.toLowerCase();
  const banglishPattern =
    /\b(kemon|acchen|achen|assalamu|salam|amar|amake|amader|apnar|apni|tumi|tomar|tomader|kothay|kothai|thikana|basha|basa|bari|gram|boyos|bochor|porashona|koto|kotodin|taka|lagbe|lagbo|chai|chao|parben|paren|parbe|korben|koren|koro|korbo|korbe|banate|banaben|banano|diben|daw|dao|ache|achen|thaken|thako|jogajog|chobi|dhonnobad|bhalo|valo|sundor|ki\s+kor\w*|ki\s+kaj|kaj\s+kor\w*|bolun|bolen|bolte|janaben|jante|dekhte|dekhao|dakhao|shomporke|somporke|kivabe|keno|kokhon|kobe|bhai|vaia|vai|ekta|ektu|hobe|hobey|naki|jonno|baba|abbu|ammu|rokto|sakhat|dekha|kotha)\b/i;
  if (banglishPattern.test(lower)) {
    return 'bn';
  }

  // English letters without Banglish markers
  if (/[a-z]{3,}/i.test(trimmed)) {
    return 'en';
  }

  return fallbackLang;
}

export async function parseJsonResponseSafe<T = unknown>(
  res: Response
): Promise<T | null> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function generateInstantSupportReply(
  query: string,
  lang: Language,
  data: PortfolioData,
  assistantName?: string
): SupportReply {
  const normalizedQuery = normalizeBanglaUnicode(query);
  const replyLang = detectConversationLanguage(normalizedQuery, lang);
  const resolvedAssistant =
    assistantName?.trim() || CHAT_ASSISTANT_PERSONAS[0].name[replyLang];
  const q = normalizedQuery.toLowerCase();
  const waHref = buildWhatsAppUrl(
    data.contact.whatsappPrimary,
    replyLang === 'bn'
      ? `আসসালামু আলাইকুম ইব্রাহিম, আপনার ওয়েবসাইট থেকে যোগাযোগ করছি: ${query}`
      : `Hello Md. Ibrahim, reaching out via your portfolio: ${query}`
  );

  const isThanks =
    /^(thanks|thank you|thx|ok|okay|great|awesome|perfect|ধন্যবাদ|শুভকামনা|ঠিক আছে|দারুণ|চমৎকার|ভালো থাকবেন)(?=$|\s|[!,.?।])/i.test(
      q.trim()
    );
  const isIdentityQuestion =
    /(who\s*(are\s*you|am\s*i\s*(talking|chatting))|your\s*name|what('s|\s+is)\s+your\s+name|are\s+you\s+(a\s+)?(bot|robot|ai|human)|tomar\s*nam|apnar\s*nam|tumi\s*ke|apni\s*ke|ke\s*bolchen|nam\s*ki|নাম\s*ক[িী]|আপনার\s*পরিচয়|আপনি\s*কে|তুমি\s*কে|কে\s*বলছেন|রোবট)/i.test(
      q
    );
  const isHowAreYou =
    /(how are you|how's it going|what's up|কেমন আছেন|কি অবস্থা|কী অবস্থা|কেমন আছ|kemon achen|kemon acchen|kemon acho)/i.test(
      q
    );
  const isGreeting =
    /^(hi|hello|hey|salam|assalam|assalamu|good\s*(morning|afternoon|evening)|হ্যালো|হাই|সালাম|আসসালামু|ওহে)(?=$|\s|[!,.?।])/i.test(
      q.trim()
    );
  const isUrgent =
    /urgent|emergency|asap|right\s*now|immediately|জরুরি|জরুরী|অর্জেন্ট|এখনই|তাড়াতাড়ি/.test(
      q
    );
  const isPersonalFamilyBio =
    /father|mother|parent|family|blood|religion|nationality|language|age|born|birth|birthday|baba|abbu|ammu|rokto|boyos|বাবা|পিতা|মা\s|মাতা|মায়ের|মায়ের|বাবার|পরিবার|রক্ত|ব্লাড|ধর্ম|জাতীয়তা|ভাষা|বয়স|জন্ম/.test(
      q
    );
  const isLocationBio =
    /sandwip|halishahar|mushapur|chattogram|chittagong|where\s*(are\s*you|do\s*you\s*live|is\s*he\s*from)|basha|basa|thikana|bari|সন্দ্বীপ|হালিশহর|মুছাপুর|চট্টগ্রাম|বাসা|বাড়ি|কোথায়\s*থাকেন|বাড়ি\s*কোথায়|ঠিকানা/.test(
      q
    );
  const isBioLocation = isPersonalFamilyBio || isLocationBio;
  const isZoomOrOfflineMeeting =
    /zoom|জুম|offline|অফলাইন|online\s*meet|video\s*call|ভিডিও\s*কল|সরাসরি\s*সাক্ষাৎ|সরাসরি\s*দেখা|মুখোমুখি|আমন্ত্রণ|ইনভাইট|invite|google\s*meet/.test(
      q
    );
  const isSchedule =
    isZoomOrOfflineMeeting ||
    /meet|schedule|book|appointment|slot|মিটিং|সিডিউল|সাক্ষাৎ|সাক্ষাৎকার/.test(q);
  const isSocialProfiles =
    /facebook|linkedin|instagram|behance|youtube|yt\b|social|fb|লিংকডইন|ফেসবুক|ইনস্টাগ্রাম|বিহ্যান্স|ইউটিউব|চ্যানেল|সোশ্যাল|লিংক|আইডি/.test(
      q
    );
  const isPaymentBooking =
    /bkash|nagad|01752736311|send\s*money|trxid|receipt|booking\s*money|payment\s*(verify|method|safe|security|problem|issue)|বিকাশ|নগদ|সেন্ড\s*মানি|রিসিপ্ট|রসিদ|অগ্রিম|পেমেন্ট|টাকা\s*পাঠা/i.test(
      q
    );
  const isPersonalAiNote =
    /personal\s*ai|nijer\s*ai|parosnal\s*ai|own\s*ai|private\s*ai|নিজের\s*(বানানো\s*)?(এআই|ai)|পার্সোনাল\s*(এআই|ai)/i.test(
      q
    );
  const isPartnerBrands =
    /aircon|techzafra|techjafra|gadget\s*land|partner|client\s*work|case\s*stud|নমুনা|স্যাম্পল|গ্যাজেট\s*ল্যান্ড|এয়ারকন|টেকজাফরা/i.test(
      q
    );
  const isHrInterviewLogistics =
    /notice\s*period|when\s*can\s*(you|he)\s*(join|start)|immediate\s*join|joining|relocate|salary\s*expectation|expected\s*salary|shift|flexible|strength|weakness|why\s*(should\s*we\s*)?hire|why\s*ibrahim|teamwork|under\s*pressure|deadline|probation|অবিলম্বে|কবে\s*জয়েন|যোগদান|বেতন\s*(কত|প্রত্যাশা)|শিফট|চাপের\s*মধ্যে|কেন\s*(নেব|হায়ার|নিয়োগ)|দুর্বলতা|শক্তি/i.test(
      q
    );
  const isPricing =
    /price|pricing|rate|cost|salary|fee|budget|charge|package|quote|discount|logo|thumbnail|koto|taka|দাম|টাকা|বেতন|খরচ|চার্জ|বাজেট|রেট|ফি|কত\s*লাগবে|প্যাকেজ|ডিসকাউন্ট|ছাড়|ছাড়/.test(
      q
    );
  const isTurnaround =
    /fast|delivery|turnaround|how\s*long|kotodin|koto\s*din|remote|onsite|on-site|availability|hours|সময়|কতদিন|ডেলিভারি|রিমোট|চট্টগ্রাম|অ্যাভেইলেবল|kothay/.test(
      q
    );
  const isShowreel =
    /video|reel|showreel|gallery|photo|portfolio|behance|linkedin|sample|chobi|ভিডিও|গ্যালারি|ছবি|পোর্টফোলিও/.test(
      q
    );
  const isCvOnly =
    /^(?:.*\b)?(cv|resume|curriculum|biodata|সিভি|বায়োডাটা|জীবনবৃত্তান্ত|রিজিউম|রেজুমে)(?:\b.*)?$/i.test(q) &&
    !/office|accounts|moderator|salary|বেতন|hire|চাকরি/.test(q);
  const isExperience2016 =
    /2016|ict|research|story|journey|background|about\s*(him|ibrahim|you)|who\s*is\s*(he|him|ibrahim|mohammad)|experience|২০১৬|আইটি|তথ্য ও যোগাযোগ|তথ্যপ্রযুক্তি|গবেষণা|অভিজ্ঞতা|অনলাইন|ইব্রাহিম\s*(সম্পর্কে|শম্পর্কে)|পরিচয়|পরিচিতি|shomporke|somporke|rni\s*graphics|techjafra|টেকজাফরা/.test(
      q
    );
  const isSkillsQuery =
    /skill|skills|software|tool|tools|photoshop|illustrator|premiere|capcut|canva|react|typing|দক্ষতা|স্কিল|সফটওয়্যার|টুলস|কোন\s*কোন\s*কাজ/.test(
      q
    );
  const isReviewsQuery =
    /review|reviews|testimonial|feedback|rating|trust|why\s*hire|রিভিউ|মতামত|গ্রাহক|কেন\s*নেব|কাজের\s*মান/.test(
      q
    );
  const isHire =
    /hire|job|interview|cv|resume|role|admin|moderator|office|accounts|typing|excel|অফিস|চাকরি|চাকুরী|সিভি|নিয়োগ|মডারেটর|হিসাব|টাইপিং/.test(
      q
    ) && !/^(schedule\s*interview|ইন্টারভিউ\s*সিডিউল)$/i.test(q.trim());
  const isServices =
    /service|design|graphic|website|web|ai|marketing|brand|rni|techjafra|banate|banaben|ki\s*kaj|kaj\s*kor|সার্ভিস|ডিজাইন|ওয়েবসাইট|মার্কেটিং|এজেন্সি|ক[িী]\s*(ক[িী]\s*)?কাজ|কাজ\s*করেন|পোস্টার|ব্যানার|লোগো|এডিটিং|এডিট|ফ্রিল্যান্সিং|ব্যবসা|সেবা/.test(
      q
    );
  const isEcommerceSupport =
    /e-?commerce|order|page\s*(support|admin|moderation)|inbox|courier|customer\s*care|ই-?কমার্স|অর্ডার|পেইজ|পেজ|ইনবক্স|কুরিয়ার|মডারেশন|কাস্টমার\s*কেয়ার/.test(
      q
    );
  const isEducation =
    /study|education|college|npc|ssc|course|certificate|robi|school|porashona|পড়াশোনা|পড়ালেখা|শিক্ষা|কোর্স|সার্টিফিকেট|রবি|কলেজ|ডিপ্লোমা|স্কুল/.test(
      q
    );
  const isAboutIbrahimGeneral =
    /(ইব্রাহিম|পায়েল|ibrahim|payel|owner|founder|মালিক|প্রতিষ্ঠাতা)/i.test(q) &&
    /(কে\b|সম্পর্কে|জানতে|পরিচয়|বিস্তারিত|who|about|profile|bio|detail|কাজ|কি\s*কর)/i.test(
      q
    ) &&
    !isBioLocation &&
    !isSocialProfiles &&
    !isSchedule &&
    !isSkillsQuery &&
    !isReviewsQuery &&
    !isEducation &&
    !isPricing &&
    !isTurnaround &&
    !isPaymentBooking &&
    !isPersonalAiNote &&
    !isPartnerBrands &&
    !isHrInterviewLogistics;
  const isContact =
    /contact|phone|call|callback|number|whatsapp|email|address|24\/7|hotline|jogajog|যোগাযোগ|নম্বর|নাম্বার|ফোন|ঠিকানা|হোয়াটসঅ্যাপ|ইমেইল|জিমেইল|কলব্যাক|কল\s*বেক|কল\s*(করুন|দিন|দাও)|কথা\s*বলতে/.test(
      q
    );

  const warmPrefix = isHowAreYou
    ? replyLang === 'bn'
      ? 'আলহামদুলিল্লাহ, ভালো আছি! জিজ্ঞাসা করার জন্য ধন্যবাদ। '
      : 'Doing great, thank you for asking! '
    : isGreeting &&
        (isUrgent ||
          isPaymentBooking ||
          isPersonalAiNote ||
          isPartnerBrands ||
          isHrInterviewLogistics ||
          isBioLocation ||
          isAboutIbrahimGeneral ||
          isExperience2016 ||
          isCvOnly ||
          isPricing ||
          isTurnaround ||
          isShowreel ||
          isSchedule ||
          isSocialProfiles ||
          isSkillsQuery ||
          isReviewsQuery ||
          isHire ||
          isServices ||
          isEcommerceSupport ||
          isEducation ||
          isContact)
      ? replyLang === 'bn'
        ? 'ওয়ালাইকুমুস সালাম! '
        : 'Hello and welcome! '
      : '';

  const hasSubstantiveTopic =
    isUrgent ||
    isPaymentBooking ||
    isPersonalAiNote ||
    isPartnerBrands ||
    isHrInterviewLogistics ||
    isBioLocation ||
    isAboutIbrahimGeneral ||
    isCvOnly ||
    isExperience2016 ||
    isSchedule ||
    isSocialProfiles ||
    isSkillsQuery ||
    isReviewsQuery ||
    isPricing ||
    isTurnaround ||
    isShowreel ||
    isHire ||
    isServices ||
    isEcommerceSupport ||
    isEducation ||
    isContact;

  if (isIdentityQuestion && !hasSubstantiveTopic) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `আমি মোহাম্মদ ইব্রাহিমের অ্যাসিস্ট্যান্ট **${resolvedAssistant}** বলছি। ইব্রাহিমের প্রোফাইল, সার্ভিস, রেট, সিভি কিংবা Zoom ও অফলাইন মিটিং—যেকোনো বিষয়ে আমি আপনাকে সরাসরি সাহায্য করতে পারি।`
          : `I am **${resolvedAssistant}**, Assistant to Mohammad Ibrahim. I'm right here to help with Ibrahim's profile, services, rates, CV, or Zoom & in-person meetings.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'সরাসরি হোয়াটসঅ্যাপ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isHowAreYou && !hasSubstantiveTopic) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `আলহামদুলিল্লাহ, খুব ভালো আছি! আমি **${resolvedAssistant}** বলছি। আপনি কেমন আছেন? ইব্রাহিমের প্রজেক্ট, সার্ভিস, সিভি কিংবা Zoom/অফলাইন মিটিং—কোন বিষয়ে সাহায্য করতে পারি?`
          : `Doing great, thank you for asking! I am **${resolvedAssistant}**. How can I help you today—would you like to review the CV, explore services, or invite Ibrahim for a Zoom/offline meeting?`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Zoom / Offline Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
        {
          label: replyLang === 'bn' ? 'সরাসরি হোয়াটসঅ্যাপ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isThanks && !hasSubstantiveTopic) {
    return {
      text:
        replyLang === 'bn'
          ? `আপনাকেও অসংখ্য ধন্যবাদ! যেকোনো প্রয়োজনে কিংবা সরাসরি কথা বলতে ২৪/৭ হটলাইন (**${data.contact.serviceHotlines24x7[0]}**) বা হোয়াটসঅ্যাপে যেকোনো সময় নক করতে পারেন। আপনার দিনটি শুভ হোক।`
          : `You're very welcome! Feel free to reach out anytime—our 24/7 desk (**${data.contact.serviceHotlines24x7[0]}**) and WhatsApp are always open whenever you need assistance.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'Chat on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  // Multi-intent smart composition: if the visitor asks 2+ distinct things in one message,
  // compose a cohesive, human-like response answering every part seamlessly.
  const intentCount = [
    isServices,
    isEcommerceSupport,
    isPricing,
    isTurnaround,
    isBioLocation,
    isExperience2016,
    isSchedule,
    isContact || isUrgent,
    isEducation,
    isHire,
  ].filter(Boolean).length;

  if (intentCount >= 2 && !isCvOnly) {
    const parts: string[] = [];
    const actions: ChatActionLink[] = [];
    const seenActions = new Set<string>();
    const addAction = (act: ChatActionLink) => {
      const key = `${act.type}:${act.targetId ?? act.label}`;
      if (!seenActions.has(key) && actions.length < 3) {
        seenActions.add(key);
        actions.push(act);
      }
    };

    if (isUrgent) {
      parts.push(
        replyLang === 'bn'
          ? `জরুরি কাজের জন্য এখনই ২৪/৭ হটলাইন (**${data.contact.serviceHotlines24x7[0]}**) বা হোয়াটসঅ্যাপ (**${data.contact.whatsappPrimary}**) চালু আছে—তাৎক্ষণিক রেসপন্স পাবেন।`
          : `For urgent support, Md. Ibrahim's 24/7 hotline (**${data.contact.serviceHotlines24x7[0]}**) and WhatsApp (**${data.contact.whatsappPrimary}**) are open right now for immediate turnaround.`
      );
      addAction({
        label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
        type: 'tel',
        href: `tel:${data.contact.serviceHotlines24x7[0]}`,
      });
    }

    if (isBioLocation) {
      parts.push(
        replyLang === 'bn'
          ? `**মোঃ ইব্রাহিম** (জন্ম: **${data.profile.birthDate.bn}**, রক্তের গ্রুপ: **${data.profile.bloodGroup.bn}**) — পিতা: **${data.profile.fatherName.bn}**, মাতা: **${data.profile.motherName.bn}**। বর্তমান ঠিকানা **${data.profile.presentAddress.bn}** ও স্থায়ী ঠিকানা **${data.profile.permanentAddress.bn}**।`
          : `**Md. Ibrahim** (born **${data.profile.birthDate.en}**, Blood Group: **${data.profile.bloodGroup.en}**) — Parents: **${data.profile.fatherName.en}** & **${data.profile.motherName.en}**. Living in **${data.profile.presentAddress.en}** (permanent: ${data.profile.permanentAddress.en}).`
      );
    }

    if (isExperience2016) {
      parts.push(
        replyLang === 'bn'
          ? `**২০১৬ সাল থেকেই** তিনি আইটি ও তথ্যপ্রযুক্তি, অনলাইন কাজ এবং আধুনিক টেকনোলজি নিয়ে গবেষণা করছেন, পাশাপাশি নিজ এজেন্সি **RNI Graphics** প্রতিষ্ঠা এবং **TechZafra**, **AirCon Expert** ও **Gadget Land**-এর মতো প্রতিষ্ঠানে কাজ করেছেন।`
          : `**Since 2016**, he has continuously researched IT, ICT, and online workflows while founding **RNI Graphics** and partnering with brands like **TechZafra**, **AirCon Expert**, and **Gadget Land**.`
      );
    }

    if (isSchedule) {
      parts.push(
        replyLang === 'bn'
          ? `**Zoom ও অফলাইন মিটিং:** মিটিং সিডিউল ফর্ম থেকে অনলাইন **Zoom মিটিং** কিংবা **অফলাইনে সরাসরি সাক্ষাতের** আমন্ত্রণ জানাতে পারেন।`
          : `**Zoom & Offline Meetings:** Use the Meeting Scheduler to send an **Online Zoom** invite or book an **Offline In-Person** meeting.`
      );
      addAction({
        label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Zoom / Offline Meeting',
        type: 'scroll',
        targetId: 'schedule',
      });
    }

    if (isServices) {
      parts.push(
        replyLang === 'bn'
          ? `তিনি মূলত **এআই-সমর্থিত ওয়েবসাইট ও ল্যান্ডিং পেজ**, প্রফেশনাল **গ্রাফিক ডিজাইন ও ব্র্যান্ডিং**, **মার্কেটিং ভিডিও এডিটিং/রিলস** এবং **ই-কমার্স পেজ অ্যাডমিন ও অফিস আইটি সাপোর্ট** সেবা দেন।`
          : `He delivers **AI-assisted websites & landing pages**, **business graphic design & branding**, **marketing video editing/reels**, and **e-commerce page administration & office IT support**.`
      );
    }

    if (isEcommerceSupport && !isServices) {
      parts.push(
        replyLang === 'bn'
          ? `**অর্ডার ও ই-কমার্স কাস্টমার কেয়ার:** দ্রুত অর্ডার গ্রহণ, কনফার্মেশন কল, গ্রাহকের ইনবক্স ও কমেন্ট সমাধান, কুরিয়ার সমন্বয় এবং দৈনিক বিক্রয় ও হিসাব সংরক্ষণের সম্পূর্ণ সাপোর্ট দেওয়া হয়।`
          : `**Order & E-Commerce Customer Care:** Rapid order intake, confirmation calls, inbox & comment resolution, courier coordination, and daily ledger reporting.`
      );
    }

    if (isHire && !isServices && !isEcommerceSupport) {
      parts.push(
        replyLang === 'bn'
          ? `ন্যাশনাল পলিটেকনিক কলেজে (CST) অধ্যয়নরত ইব্রাহিম অফিস অ্যাডমিন, হিসাব-নিকাশ, দ্রুত বাংলা-ইংরেজি টাইপিং ও ই-কমার্স পেজ মডারেশনের জন্য প্রস্তুত।`
          : `Studying CST at National Polytechnic College, Ibrahim is ready for E-Commerce Moderation, Office Admin & Accounts, and bilingual typing roles.`
      );
      addAction({
        label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
        type: 'view-cv',
      });
    }

    if (isEducation) {
      parts.push(
        replyLang === 'bn'
          ? `বর্তমানে ন্যাশনাল পলিটেকনিক কলেজে **কম্পিউটার সায়েন্স (CST) ডিপ্লোমা** করছেন এবং **২০২৬** সালে অক্সফোর্ড মডার্ন স্কুল অ্যান্ড কলেজ থেকে বিজ্ঞান বিভাগে এসএসসি উত্তীর্ণ হয়েছেন।`
          : `He is pursuing a Diploma in **Computer Science & Technology (CST)** at National Polytechnic College after completing SSC (Science, 2026) at Oxford Modern School & College.`
      );
    }

    if (isPricing) {
      parts.push(
        replyLang === 'bn'
          ? `**রেডি প্যাকেজ ও বাজেট:** প্রিমিয়াম লোগো **৳১,২০০**, ৯-পয়েন্ট ফেসবুক পেজ সেটআপ **৳১,৮০০**, ৬টি পোস্ট/থাম্বনেইল **৳২,৪০০**, ব্র্যান্ডিং স্যুইট **৳৪,৫০০**, ৮টি ভিডিও এডিটিং **৳৮,৫০০** ও ওয়েবসাইট **৳১৪,৫০০** (কাস্টম বান্ডেলে ২+ সার্ভিসে **১০% ডিসকাউন্ট** ও বিকাশ/নগদ **01752736311** বুকিং)।`
          : `**Pricing & Ready Packages:** Logo **৳1,200**, 9-Point FB Page Setup **৳1,800**, 6 Posts/Thumbnails **৳2,400**, Branding Suite **৳4,500**, 8 Videos **৳8,500**, and Flagship Website **৳14,500** (**10% Custom Bundle discount** on 2+ items).`
      );
    }

    if (isTurnaround) {
      parts.push(
        replyLang === 'bn'
          ? `**ডেলিভারি সময়:** গ্রাফিক্স সাধারণত **২৪ ঘণ্টায়**, ভিডিও এডিটিং **২৪–৪৮ ঘণ্টায়** এবং পূর্ণাঙ্গ ওয়েবসাইট/ল্যান্ডিং পেজ **২–৪ দিনে** ডেলিভারি দেওয়া হয় (চট্টগ্রামে সরাসরি ও সারা দেশে ২৪/৭ রিমোট)।`
          : `**Turnaround:** Graphics within **24h**, video edits in **24–48h**, and responsive websites/landing pages in **2–4 days** (Chattogram on-site & 24/7 remote).`
      );
      addAction({
        label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
        type: 'tel',
        href: `tel:${data.contact.serviceHotlines24x7[0]}`,
      });
    }

    if (isContact && !isUrgent) {
      const emailList = getContactEmails(data.contact).join(', ');
      parts.push(
        replyLang === 'bn'
          ? `যোগাযোগ: হটলাইন **${data.contact.serviceHotlines24x7[0]}**, হোয়াটসঅ্যাপ **${data.contact.whatsappPrimary}**, জিমেইল **${emailList}**।`
          : `Reach him directly via 24/7 hotline **${data.contact.serviceHotlines24x7[0]}**, WhatsApp **${data.contact.whatsappPrimary}**, or Gmail **${emailList}**.`
      );
      addAction({
        label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
        type: 'tel',
        href: `tel:${data.contact.serviceHotlines24x7[0]}`,
      });
    }

    addAction({
      label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে আলোচনা' : 'Chat on WhatsApp',
      type: 'whatsapp',
      href: waHref,
    });
    addAction({
      label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
      type: 'view-cv',
    });
    addAction({
      label: replyLang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF',
      type: 'cv',
      href: data.profile.cvPdfUrl,
    });

    return {
      directMatch: true,
      text: `${warmPrefix}${parts.join('\n')}`,
      actions,
    };
  }

  if (isPersonalAiNote) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}পাবলিক পোর্টফোলিও ও ক্লায়েন্ট সেবার এই ২৪/৭ ডেস্কের পাশাপাশি **মোঃ ইব্রাহিম** নিজের দৈনন্দিন প্রোডাক্টিভিটি, কোডিং এবং ডিজাইন-অপারেশন দ্রুততর করতে তার **ব্যক্তিগত প্রাইভেট এআই ওয়ার্কফ্লো অ্যাসিস্ট্যান্ট** সিস্টেমও তৈরি করেছেন ও ব্যবহার করেন। আপনার প্রতিষ্ঠানের প্রজেক্টেও তিনি দ্রুত এবং নির্ভুল এআই-সমর্থিত সাপোর্ট দিতে প্রস্তুত।`
          : `${warmPrefix}Alongside this 24/7 executive portfolio desk, **Md. Ibrahim** also engineered his own private personal AI workflow assistant to accelerate his daily research, creative production, and technical delivery. He brings that same structured AI efficiency directly to every client project and office team.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সার্ভিস ও প্যাকেজ' : 'Explore Services & Packages',
          type: 'scroll',
          targetId: 'packages',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isPaymentBooking) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}সার্ভিস অর্ডার কনফার্ম করতে কেবল **Verified bKash বা Nagad Send Money (01752736311)** ব্যবহার করবেন—মিটিং বা সিভি দেখার জন্য কোনো টাকা লাগে না।\n- **সুরক্ষা:** কোনোভাবেই বুকিং ফর্মে বিকাশ/নগদের PIN বা OTP চাওয়া হয় না।\n- **তাৎক্ষণিক রিসিপ্ট:** অর্ডার সাবমিট করলেই **Pending Verification** রিসিপ্ট (PDF, PNG ও A4 প্রিন্ট) তৈরি হয় এবং ট্রানজেকশন যাচাইয়ের পর হোয়াটসঅ্যাপে **Payment Received** ফাইনাল রিসিপ্ট ইস্যু করা হয়।`
          : `${warmPrefix}Service advance booking strictly applies when you commission a service package and uses verified **bKash or Nagad Send Money on 01752736311** only (meetings and CV downloads are always free).\n- **100% Safe:** Our booking desk never asks for your PIN or OTP.\n- **Instant Receipt:** Submitting your TrxID immediately issues a downloadable PDF/PNG/A4 **Pending Verification** receipt, followed by an official **Payment Received** receipt upon confirmation.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'প্যাকেজ ও রিসিপ্ট বুকিং' : 'View Packages & Booking',
          type: 'scroll',
          targetId: 'packages',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে যাচাই' : 'Verify on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isUrgent) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}অবশ্যই! জরুরি প্রজেক্ট বা তাৎক্ষণিক সাপোর্টের জন্য আমাদের **২৪/৭ সার্ভিস হটলাইন (${data.contact.serviceHotlines24x7[0]})** অথবা **হোয়াটসঅ্যাপ (${data.contact.whatsappPrimary})** এখনই খোলা আছে—সরাসরি কল বা মেসেজ করলে সাথে সাথেই কাজ শুরু করা যাবে।`
          : `${warmPrefix}Certainly! For urgent work or immediate coordination, call our **24/7 Service Hotline (${data.contact.serviceHotlines24x7[0]})** or message **WhatsApp (${data.contact.whatsappPrimary})** right now for immediate attention.`,
      actions: [
        {
          label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
          type: 'tel',
          href: `tel:${data.contact.serviceHotlines24x7[0]}`,
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে মেসেজ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isHrInterviewLogistics && !isPricing) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**চাকরি ও ইন্টারভিউ প্রস্তুতি (Md. Ibrahim):**\n- **যোগদান ও সময়:** স্বল্প নোটিশে বা তাৎক্ষণিক জয়েনিংয়ে প্রস্তুত; ফুল-টাইম, পার্ট-টাইম ও হাইব্রিড শিফটে নমনীয়।\n- **লোকেশন:** হালিশহর, আগ্রাবাদ, জিইসি ও নাসিরাবাদসহ চট্টগ্রামে অন-সাইট অফিস এবং সারা দেশে ২৪/৭ রিমোট সাপোর্ট।\n- **মূল শক্তি:** কম্পিউটার সায়েন্স (CST) পটভূমি, ২০১৬ সাল থেকে আইটি অভিজ্ঞতা, নির্ভুল হিসাব, দ্রুত টাইপিং ও সময়নিষ্ঠ ডেলিভারি।`
          : `${warmPrefix}**Hiring & Interview Readiness (Md. Ibrahim):**\n- **Onboarding & Shifts:** Available for immediate or short-notice joining; flexible across full-time, part-time, and hybrid schedules.\n- **Location:** On-site across Chattogram (Halishahar, Agrabad, GEC, Nasirabad) as well as 24/7 remote execution.\n- **Core Strengths:** CST engineering discipline, practical IT & agency leadership since 2016, fast bilingual accuracy, and calm execution under tight deadlines.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'ইন্টারভিউ সিডিউল' : 'Book Interview',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  if (isPartnerBrands && !isPricing && !isServices) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**পার্টনার ও প্রজেক্ট নমুনা:** মোঃ ইব্রাহিম **AirCon Expert** (কর্পোরেট ব্র্যান্ডিং ও সোশ্যাল ক্যাম্পেইন), **TechZafra** (আইসিটি, এআই ওয়েব ও ভিডিও কনটেন্ট) এবং **Gadget Land - গ্যাজেট ল্যান্ড** (ডিজিটাল রিটেইল ও প্রোমোশনাল ডিজাইন)-এর সাথে সফলভাবে কাজ করেছেন। পোর্টফোলিওর স্যাম্পল ওয়ার্ক সেকশনে সবগুলো নমুনা ও প্রমোশনাল ভিডিও দেখতে পারবেন।`
          : `${warmPrefix}**Verified Partner Case Studies:** Md. Ibrahim has delivered high-impact creative and digital campaigns for **AirCon Expert** (corporate branding & HVAC service graphics), **TechZafra** (ICT/AI web workflows & video), and **Gadget Land** (tech retail creatives & e-commerce promos). Explore verified samples right inside the Service Packages & Sample Work section.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'স্যাম্পল ওয়ার্ক দেখুন' : 'View Sample Work',
          type: 'scroll',
          targetId: 'packages',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে আলোচনা' : 'Discuss on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isBioLocation) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**মোঃ ইব্রাহিম** (${data.profile.nationality.bn}, ${data.profile.religion.bn}):\n- **জন্মতারিখ ও রক্তের গ্রুপ:** ${data.profile.birthDate.bn} · ${data.profile.bloodGroup.bn}\n- **পিতা ও মাতা:** ${data.profile.fatherName.bn} ও ${data.profile.motherName.bn}\n- **বর্তমান ঠিকানা:** ${data.profile.presentAddress.bn} · **স্থায়ী ঠিকানা:** ${data.profile.permanentAddress.bn}\n- **ভাষা:** ${data.profile.languages.bn}`
          : `${warmPrefix}**Md. Ibrahim** (${data.profile.nationality.en}, ${data.profile.religion.en}):\n- **Born & Blood Group:** ${data.profile.birthDate.en} · ${data.profile.bloodGroup.en}\n- **Parents:** ${data.profile.fatherName.en} & ${data.profile.motherName.en}\n- **Present Address:** ${data.profile.presentAddress.en} · **Permanent:** ${data.profile.permanentAddress.en}\n- **Languages:** ${data.profile.languages.en}`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'Chat on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isSocialProfiles) {
    const personalFbPage =
      data.contact.facebookPersonalPage ||
      DEFAULT_PORTFOLIO_DATA.contact.facebookPersonalPage;
    const rniFbPage =
      data.contact.facebookRniGraphicsPage ||
      DEFAULT_PORTFOLIO_DATA.contact.facebookRniGraphicsPage;
    const youtubeChannel =
      data.contact.youtubeChannel ||
      DEFAULT_PORTFOLIO_DATA.contact.youtubeChannel;
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**মোঃ ইব্রাহিমের অফিশিয়াল সোশ্যাল প্রোফাইল, ফেসবুক পেজ ও ইউটিউব চ্যানেল:**\n- **YouTube চ্যানেল:** ${youtubeChannel}\n- **পার্সোনাল অফিশিয়াল ফেসবুক পেজ:** ${personalFbPage}\n- **RNI Graphics অফিশিয়াল ফেসবুক পেজ:** ${rniFbPage}\n- **Facebook প্রোফাইল:** ${data.contact.facebook}\n- **LinkedIn:** ${data.contact.linkedin}\n- **Instagram:** ${data.contact.instagram}\n- **Behance পোর্টফোলিও:** ${data.contact.behance}`
          : `${warmPrefix}**Md. Ibrahim's Official Social Profiles, Facebook Pages & YouTube Channel:**\n- **YouTube Channel:** ${youtubeChannel}\n- **Personal Official Facebook Page:** ${personalFbPage}\n- **RNI Graphics Official Facebook Page:** ${rniFbPage}\n- **Facebook Profile:** ${data.contact.facebook}\n- **LinkedIn:** ${data.contact.linkedin}\n- **Instagram:** ${data.contact.instagram}\n- **Behance Portfolio:** ${data.contact.behance}`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সরাসরি হোয়াটসঅ্যাপ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
      ],
    };
  }

  if (isSchedule) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}নিশ্চয়ই! কোনো লিংক ছাড়াই সরাসরি **অনলাইন Zoom ভিডিও মিটিং / ইন্টারভিউ** অথবা **চট্টগ্রামে অফলাইনে সরাসরি সাক্ষাতের** সিডিউল রিকুয়েস্ট পাঠাতে পারেন। ফর্ম সাবমিট করলেই সাথে সাথে **Ibrahim ProfileHub · RNI Graphics** ব্র্যান্ডিং থেকে একটি **অটোমেটিক গ্রাহক রিসিট** তৈরি হবে এবং সরাসরি আমাদের হোয়াটসঅ্যাপে (**${data.contact.whatsappPrimary}**) পাঠাতে পারবেন।`
          : `${warmPrefix}Certainly! You can schedule an **Online Zoom Interview** or an **Offline In-Person Meeting** in Chattogram (no Zoom link required). Submitting instantly issues an **automatic Ibrahim ProfileHub · RNI Graphics branded receipt** and opens direct dispatch via WhatsApp (**${data.contact.whatsappPrimary}**), Email (**${data.contact.email}**), or SMS.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং আমন্ত্রণ' : 'Invite to Zoom / Offline Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
        {
          label: replyLang === 'bn' ? 'সরাসরি হোয়াটসঅ্যাপ' : 'WhatsApp Now',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isCvOnly) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}অবশ্যই! নিচের **"সিভি দেখুন"** বাটনে ক্লিক করে আপনি এখনই মোঃ ইব্রাহিমের সম্পূর্ণ A4 অফিশিয়াল সিভি প্রিভিউ করতে পারেন, অথবা **"PDF ডাউনলোড"** বাটনে ক্লিক করে সরাসরি অফিশিয়াল PDF ফাইলটি ডাউনলোড করতে পারেন।`
          : `${warmPrefix}Certainly! Click **View Official CV** below to inspect Md. Ibrahim's complete A4 Curriculum Vitae in the interactive reader, or click **Download PDF** to save the verified file immediately.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF',
          type: 'cv',
          href: data.profile.cvPdfUrl,
        },
      ],
    };
  }

  if (isExperience2016 || isAboutIbrahimGeneral) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**মোঃ ইব্রাহিম** ন্যাশনাল পলিটেকনিক কলেজ (চট্টগ্রাম)-এর কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি (CST) বিভাগের শিক্ষার্থী এবং **RNI Graphics** এজেন্সির প্রতিষ্ঠাতা। **২০১৬ সাল থেকেই** তিনি আইটি সেক্টর ও অনলাইন প্রযুক্তি নিয়ে গবেষণা করছেন এবং **TechZafra**, **AirCon Expert** ও **Gadget Land - গ্যাজেট ল্যান্ড**-সহ অসংখ্য প্রতিষ্ঠানে ভিডিও এডিটর, গ্রাফিক ডিজাইনার ও ডিজিটাল অপারেশন লিড হিসেবে কাজ করেছেন।`
          : `${warmPrefix}**Md. Ibrahim** is a Computer Science & Technology (CST) student at National Polytechnic College, Chattogram, and Founder of **RNI Graphics**. Active in IT, ICT, and online workflows **since 2016**, he has partnered with **TechZafra**, **AirCon Expert**, and **Gadget Land** delivering graphic design, video editing, AI websites, and 24/7 digital operations.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Book Zoom / Offline Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
        {
          label: replyLang === 'bn' ? '৩০ সেকেন্ড শো-রিল' : 'Watch 30s Showreel',
          type: 'scroll',
          targetId: 'gallery',
        },
      ],
    };
  }

  if (isPricing) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}কাজের ধরন, মাসিক ই-কমার্স মডারেশন অথবা প্রজেক্টের পরিধি অনুযায়ী সাশ্রয়ী ও নমনীয় বাজেট নির্ধারণ করা হয়:\n- **রেডি প্যাকেজ (৳ BDT):** প্রিমিয়াম লোগো **৳১,২০০** · ৯-পয়েন্ট ফেসবুক পেজ সেটআপ **৳১,৮০০** · ৬টি পোস্ট/থাম্বনেইল **৳২,৪০০** · ব্র্যান্ডিং স্যুইট **৳৪,৫০০** · ৮টি ভিডিও এডিটিং **৳৮,৫০০** · কর্পোরেট ওয়েবসাইট **৳১৪,৫০০**।\n- **কাস্টম বান্ডেল অফার:** কাস্টম বিল্ডারে ২ বা তার বেশি সার্ভিস একসাথে নিলে স্বয়ংক্রিয় **১০% ডিসকাউন্ট** ও বিকাশ/নগদ (**01752736311**) বুকিং সুবিধা রয়েছে।`
          : `${warmPrefix}Rates and compensation are flexible based on engagement scope:\n- **Ready Packages (BDT):** Custom Business Logo **৳1,200** · 9-Point FB Page Setup **৳1,800** · 6 Posts/Thumbnails **৳2,400** · Complete Branding Suite **৳4,500** · 8 Commercial Videos **৳8,500** · Flagship Website **৳14,500**.\n- **Custom Bundle Offer & Roles:** Select 2+ services in the Custom Builder for an instant **10% bundle discount**, or message on WhatsApp (**${data.contact.whatsappPrimary}**) for full/part-time salary & retainer quotes.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'প্যাকেজ ও বুকিং দেখুন' : 'View Packages & Booking',
          type: 'scroll',
          targetId: 'packages',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে বাজেট আলোচনা' : 'Discuss Quote on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
        {
          label: replyLang === 'bn' ? 'মিটিং সিডিউল' : 'Book Consultation',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  if (isTurnaround) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}ডেলিভারি সময় ও কাজের অবস্থান:\n- **সোশ্যাল পোস্ট ও গ্রাফিক্স:** সাধারণত ২৪ ঘণ্টার মধ্যে\n- **ভিডিও এডিটিং ও রিলস:** ২৪–৪৮ ঘণ্টা\n- **ল্যান্ডিং পেজ ও ওয়েবসাইট:** ২–৪ দিন\nহালিশহর বি-ব্লক, চট্টগ্রামে সরাসরি অফিস এবং সারা দেশে **২৪/৭ রিমোট সাপোর্ট**—উভয় ক্ষেত্রেই প্রস্তুত।`
          : `${warmPrefix}Typical delivery & availability:\n- **Social Graphics & Captions:** Within 24 hours\n- **Marketing Video Edits & Reels:** 24–48 hours\n- **Responsive Web & Landing Pages:** 2–4 days\nBased in Halishahar B-Block, Chattogram — available for local on-site roles and **24/7 remote execution**.`,
      actions: [
        {
          label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
          type: 'tel',
          href: `tel:${data.contact.serviceHotlines24x7[0]}`,
        },
        {
          label: replyLang === 'bn' ? 'মিটিং সিডিউল' : 'Schedule Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  if (isShowreel) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}গ্যালারি সেকশনে মোঃ ইব্রাহিমের ৩০ সেকেন্ডের এক্সিকিউটিভ প্রোফাইল ভিডিও শো-রিল, RNI Graphics সম্মাননা ও স্টুডিও কাজের ছবিগুলো দেখতে পারেন। পাশাপাশি **Behance** ও **LinkedIn**-এও কাজের স্যাম্পল রয়েছে।`
          : `${warmPrefix}Watch Md. Ibrahim's 30-second Executive Profile Showreel and behind-the-scenes studio & RNI Graphics agency photography right in the Gallery section, or explore additional work on Behance and LinkedIn.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'ভিডিও শো-রিল দেখুন' : 'Watch Showreel',
          type: 'scroll',
          targetId: 'gallery',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'Message on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isEcommerceSupport) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}ই-কমার্স ও পেজ সাপোর্টের আওতায় দ্রুত অর্ডার গ্রহণ, কনফার্মেশন কল, গ্রাহকের ইনবক্স ও কমেন্ট সমাধান, কুরিয়ার সমন্বয় এবং দৈনিক বিক্রয় ও হিসাব সংরক্ষণের সম্পূর্ণ সাপোর্ট দেওয়া হয়। সরাসরি সেবা নিতে চাইলে হোয়াটসঅ্যাপে বার্তা দিন বা ২৪/৭ কল করুন।`
          : `${warmPrefix}Our E-Commerce & Customer Care support includes rapid order intake, confirmation calls, inbox & comment resolution, courier coordination, and daily ledger reporting. Reach out on WhatsApp or call our 24/7 hotline anytime to get started.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে আলোচনা' : 'Discuss on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
        {
          label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
          type: 'tel',
          href: `tel:${data.contact.serviceHotlines24x7[0]}`,
        },
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
      ],
    };
  }

  if (isSkillsQuery) {
    const skillList = data.skills.map((s) => s.name[replyLang]).join(', ');
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**মোঃ ইব্রাহিমের প্রধান কারিগরি দক্ষতা:** ${skillList}। আধুনিক এআই টুলস, দ্রুত বাংলা-ইংরেজি টাইপিং ও ডিজাইন-ভিডিও সফটওয়্যার ব্যবহার করে নির্ভুলভাবে প্রজেক্ট সম্পন্ন করেন।`
          : `${warmPrefix}**Md. Ibrahim's Core Technical Skills:** ${skillList}. Backed by continuous hands-on AI workflow optimization and bilingual documentation accuracy.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সার্ভিসগুলো দেখুন' : 'View Services',
          type: 'scroll',
          targetId: 'services',
        },
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
      ],
    };
  }

  if (isReviewsQuery) {
    const firstReview = data.reviews[0];
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}**RNI Graphics**, **TechZafra**, **AirCon Expert**, **Gadget Land** এবং আরও অনেক কোম্পানির সাথে কাজের অভিজ্ঞতায় ইব্রাহিম ৫-স্টার রেটিং পেয়েছেন। ক্লায়েন্টদের মতে সময়মতো ডেলিভারি, ২৪/৭ সহজলভ্যতা এবং পরিচ্ছন্ন ডিজাইন-অপারেশন তার বড় শক্তি${firstReview ? ` (যেমন: ${firstReview.organization.bn} — "${firstReview.quote.bn}")` : ''}।`
          : `${warmPrefix}With verified client partnerships across **RNI Graphics**, **TechZafra**, **AirCon Expert**, **Gadget Land**, and numerous regional businesses, Ibrahim maintains 5-star feedback for on-time delivery, 24/7 availability, and structured digital operations.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'ক্লায়েন্ট রিভিউ দেখুন' : 'Read Testimonials',
          type: 'scroll',
          targetId: 'reviews',
        },
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Book Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  if (isHire) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}কম্পিউটার সায়েন্স (CST)-এ অধ্যয়নরত মোঃ ইব্রাহিম (প্রতিষ্ঠাতা, RNI Graphics) ই-কমার্স পেজ অ্যাডমিন, অর্ডার কনফার্মেশন, অফিস হিসাব-নিকাশ, সোশ্যাল মিডিয়া মার্কেটিং, গ্রাফিক ডিজাইন, ভিডিও এডিটিং এবং এআই-সমর্থিত ওয়েব ডেভেলপমেন্টে কাজ করতে সম্পূর্ণ প্রস্তুত। নিচের বাটন থেকে তার অফিশিয়াল পিডিএফ সিভি দেখতে বা ডাউনলোড করতে পারেন।`
          : `${warmPrefix}Pursuing his Diploma in CST at National Polytechnic College and founding RNI Graphics, Md. Ibrahim is ready for E-Commerce & Page Moderation, Office Administration & Accounts, Digital Design, Video Editing, and AI Web Prototyping. Preview or download his official PDF CV below.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'PDF ডাউনলোড' : 'Download Official CV',
          type: 'cv',
          href: data.profile.cvPdfUrl,
        },
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন সাক্ষাৎকার' : 'Book Zoom / Offline Interview',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  if (isServices) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}RNI Graphics, TechZafra, AirCon Expert এবং Gadget Land-এর বাস্তব প্রজেক্ট অভিজ্ঞতার ভিত্তিতে ইব্রাহিম যেসব সেবা দেন:\n- সোশ্যাল মিডিয়া পোস্ট ডিজাইন ও পূর্ণাঙ্গ ব্র্যান্ডিং (লোগো, ব্যানার, আইডি ও বিজনেস কার্ড)\n- প্রোমোশনাল ভিডিও এডিটিং ও ইউটিউব থাম্বনেইল\n- প্রফেশনাল ফেসবুক পেইজ সেটআপ ও এআই-সমর্থিত ওয়েবসাইট\n- পূর্ণাঙ্গ ই-কমার্স পেজ ম্যানেজমেন্ট ও হিসাব-নিকাশ`
          : `${warmPrefix}Drawing from hands-on creative & strategic partnerships with RNI Graphics, TechZafra, AirCon Expert, and Gadget Land, Ibrahim delivers:\n- Complete brand identity suites (Logo PNG, Facebook Banner, Social Posts, ID & Business Cards)\n- Commercial video editing & High-CTR YouTube thumbnails\n- 9-point Facebook Business Page setup & AI-assisted websites\n- Full-cycle e-commerce page administration & IT support`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সার্ভিসগুলো দেখুন' : 'View Capabilities',
          type: 'scroll',
          targetId: 'services',
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে প্রজেক্ট আলোচনা' : 'Discuss on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
      ],
    };
  }

  if (isEducation) {
    const courseNames = data.courses.map((c) => c.title[replyLang]).join(', ');
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}শিক্ষাগত যোগ্যতা: বর্তমানে ন্যাশনাল পলিটেকনিক কলেজে কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি (CST)-এ ডিপ্লোমা চলমান এবং ২০২৬ সালে অক্সফোর্ড মডার্ন স্কুল অ্যান্ড কলেজ (চট্টগ্রাম) থেকে বিজ্ঞান বিভাগে এসএসসি উত্তীর্ণ। সম্পন্ন কোর্স: ${courseNames} (রবি ১০ মিনিট স্কুলসহ)।`
          : `${warmPrefix}Education: Ongoing Diploma in Engineering (Computer Science & Technology) at National Polytechnic College, Chattogram; SSC (Science, 2026) from Oxford Modern School & College. Certified training: ${courseNames}.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'অফিশিয়াল সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF',
          type: 'cv',
          href: data.profile.cvPdfUrl,
        },
      ],
    };
  }

  if (isContact) {
    const emailList = getContactEmails(data.contact).join(', ');
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `${warmPrefix}২৪/৭ সার্ভিস হটলাইন: **${data.contact.serviceHotlines24x7.join(', ')}**। ব্যক্তিগত ও হোয়াটসঅ্যাপ নম্বর: **${data.contact.personalNumbers.join(', ')}**। জিমেইল: **${emailList}**। বর্তমান ঠিকানা: ${data.profile.presentAddress.bn}।`
          : `${warmPrefix}24/7 Service Hotlines: **${data.contact.serviceHotlines24x7.join(', ')}**. Personal & WhatsApp: **${data.contact.personalNumbers.join(', ')}**. Gmail: **${emailList}**. Present location: ${data.profile.presentAddress.en}.`,
      actions: [
        {
          label: replyLang === 'bn' ? '২৪/৭ কল করুন' : 'Call 24/7 Hotline',
          type: 'tel',
          href: `tel:${data.contact.serviceHotlines24x7[0]}`,
        },
        {
          label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে মেসেজ' : 'Message on WhatsApp',
          type: 'whatsapp',
          href: waHref,
        },
        {
          label: replyLang === 'bn' ? 'ইমেইল পাঠান' : 'Send Email',
          type: 'email',
          href: buildEmailMailtoUrl(
            data.contact.email,
            'Inquiry from Portfolio Website',
            query
          ),
        },
      ],
    };
  }

  if (isGreeting) {
    return {
      directMatch: true,
      text:
        replyLang === 'bn'
          ? `ওয়ালাইকুমুস সালাম! আমি **${resolvedAssistant}** বলছি। ডিজাইন, ভিডিও, ওয়েবসাইট প্রজেক্ট, সিভি দেখা কিংবা Zoom ও অফলাইন মিটিং—যেকোনো প্রশ্ন করতে পারেন, এখনই সাহায্য করছি।`
          : `Hello and welcome! I am **${resolvedAssistant}**. Whether you're planning a design, video, or web project, need IT support, want to preview the CV, or book a Zoom/offline meeting, let me know how I can help.`,
      actions: [
        {
          label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
          type: 'view-cv',
        },
        {
          label: replyLang === 'bn' ? 'PDF ডাউনলোড' : 'Download Official CV',
          type: 'cv',
          href: data.profile.cvPdfUrl,
        },
        {
          label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Book Zoom / Offline Meeting',
          type: 'scroll',
          targetId: 'schedule',
        },
      ],
    };
  }

  // Dynamic FAQ & Service matching across PortfolioData before falling back
  const stopWords = new Set([
    'about', 'what', 'when', 'where', 'which', 'how', 'does', 'can', 'will', 'your', 'with',
    'that', 'this', 'from', 'they', 'have', 'make', 'build', 'need', 'want', 'আমার', 'আপনার',
    'আপনি', 'ইব্রাহিম', 'মোঃ', 'মোহাম্মদ', 'সম্পর্কে', 'কী', 'কি', 'কেন', 'কোন', 'কেমন',
    'কিভাবে', 'কত', 'একটু', 'একটি', 'একটা', 'বলুন', 'জানতে', 'চাই', 'বানাতে', 'করতে', 'লাগে',
    'হয়', 'হবে', 'পারে', 'থাকে', 'দিতে', 'নিতে',
  ]);
  const queryTokens = normalizedQuery
    .toLowerCase()
    .split(/[\s,।?!.;:/()\-–—]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (queryTokens.length > 0) {
    let bestFaqScore = 0;
    let bestFaq: PortfolioData['faqs'][number] | null = null;
    for (const faq of data.faqs) {
      const hay = normalizeBanglaUnicode(
        `${faq.question.bn} ${faq.answer.bn} ${faq.question.en} ${faq.answer.en}`
      ).toLowerCase();
      let score = 0;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 2 : 1;
      }
      if (score > bestFaqScore) {
        bestFaqScore = score;
        bestFaq = faq;
      }
    }
    if (bestFaq && bestFaqScore >= 4) {
      return {
        directMatch: true,
        text: bestFaq.answer[replyLang],
        actions: [
          {
            label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Book Meeting',
            type: 'scroll',
            targetId: 'schedule',
          },
          {
            label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে চ্যাট' : 'Chat on WhatsApp',
            type: 'whatsapp',
            href: waHref,
          },
        ],
      };
    }

    let bestServiceScore = 0;
    let bestService: PortfolioData['services'][number] | null = null;
    for (const srv of data.services) {
      const hay = normalizeBanglaUnicode(
        `${srv.title.bn} ${srv.summary.bn} ${srv.deliverables.bn.join(' ')} ${srv.title.en} ${srv.summary.en} ${srv.deliverables.en.join(' ')}`
      ).toLowerCase();
      let score = 0;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 2 : 1;
      }
      if (score > bestServiceScore) {
        bestServiceScore = score;
        bestService = srv;
      }
    }
    if (bestService && bestServiceScore >= 4) {
      return {
        directMatch: true,
        text:
          replyLang === 'bn'
            ? `**${bestService.title.bn}:** ${bestService.summary.bn}\n- ${bestService.deliverables.bn.join('\n- ')}`
            : `**${bestService.title.en}:** ${bestService.summary.en}\n- ${bestService.deliverables.en.join('\n- ')}`,
        actions: [
          {
            label: replyLang === 'bn' ? 'প্যাকেজ ও বুকিং দেখুন' : 'View Packages & Booking',
            type: 'scroll',
            targetId: 'packages',
          },
          {
            label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে আলোচনা' : 'Discuss on WhatsApp',
            type: 'whatsapp',
            href: waHref,
          },
        ],
      };
    }

    // Dynamic search across Experience, Education, Courses, Skills, and Reviews
    type IndexedRecord = { hay: string; bnText: string; enText: string; targetId?: string };
    const extraRecords: IndexedRecord[] = [
      ...data.experience.map((exp) => ({
        hay: `${exp.role.bn} ${exp.organization.bn} ${exp.highlights.bn.join(' ')} ${exp.role.en} ${exp.organization.en} ${exp.highlights.en.join(' ')}`,
        bnText: `**${exp.role.bn} (${exp.organization.bn}, ${exp.period.bn}):** ${exp.highlights.bn[0] || ''}`,
        enText: `**${exp.role.en} (${exp.organization.en}, ${exp.period.en}):** ${exp.highlights.en[0] || ''}`,
        targetId: 'experience',
      })),
      ...data.education.map((edu) => ({
        hay: `${edu.degree.bn} ${edu.institution.bn} ${edu.details.bn} ${edu.degree.en} ${edu.institution.en} ${edu.details.en}`,
        bnText: `**${edu.degree.bn} (${edu.institution.bn}):** ${edu.details.bn}`,
        enText: `**${edu.degree.en} (${edu.institution.en}):** ${edu.details.en}`,
        targetId: 'education',
      })),
      ...data.courses.map((course) => ({
        hay: `${course.title.bn} ${course.provider.bn} ${course.status.bn} ${course.title.en} ${course.provider.en} ${course.status.en}`,
        bnText: `**${course.title.bn} (${course.provider.bn}):** ${course.status.bn}`,
        enText: `**${course.title.en} (${course.provider.en}):** ${course.status.en}`,
        targetId: 'education',
      })),
      ...data.skills.map((skill) => ({
        hay: `${skill.name.bn} ${skill.category.bn} ${skill.name.en} ${skill.category.en}`,
        bnText: `**${skill.name.bn}:** ${skill.category.bn}`,
        enText: `**${skill.name.en}:** ${skill.category.en}`,
        targetId: 'skills',
      })),
    ];

    let bestExtraScore = 0;
    let bestExtra: IndexedRecord | null = null;
    for (const rec of extraRecords) {
      const hay = normalizeBanglaUnicode(rec.hay).toLowerCase();
      let score = 0;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 2 : 1;
      }
      if (score > bestExtraScore) {
        bestExtraScore = score;
        bestExtra = rec;
      }
    }
    if (bestExtra && bestExtraScore >= 4) {
      return {
        directMatch: true,
        text: replyLang === 'bn' ? bestExtra.bnText : bestExtra.enText,
        actions: [
          ...(bestExtra.targetId
            ? [
                {
                  label: replyLang === 'bn' ? 'বিস্তারিত দেখুন' : 'View Section',
                  type: 'scroll' as const,
                  targetId: bestExtra.targetId,
                },
              ]
            : []),
          {
            label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
            type: 'view-cv',
          },
          {
            label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে চ্যাট' : 'Chat on WhatsApp',
            type: 'whatsapp',
            href: waHref,
          },
        ],
      };
    }
  }

  return {
    directMatch: false,
    text:
      replyLang === 'bn'
        ? `অবশ্যই সাহায্য করছি! আমি **${resolvedAssistant}** (${data.profile.name.bn}-এর অ্যাসিস্ট্যান্ট)। ইব্রাহিমের প্রোফাইল (CST, RNI Graphics), ডিজাইন-ভিডিও-ওয়েব সেবা, প্যাকেজ রেট, বিকাশ/নগদ বুকিং ও সিভি সম্পর্কে যেকোনো প্রশ্ন করতে পারেন, কিংবা **Zoom বা অফলাইনে সরাসরি মিটিং**-এর আমন্ত্রণ পাঠাতে পারেন অথবা ২৪/৭ হটলাইন (**${data.contact.serviceHotlines24x7[0]}**) ও হোয়াটসঅ্যাপে যোগাযোগ করতে পারেন।`
        : `I'd be happy to help with that! I'm **${resolvedAssistant}**, assisting **${data.profile.name.en}**. Ask me anything about his background (NPC CST, RNI Graphics), service packages, bKash/Nagad booking, or official CV—or send a **Zoom or Offline Meeting** invite or reach our 24/7 line at **${data.contact.serviceHotlines24x7[0]}**.`,
    actions: [
      {
        label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
        type: 'view-cv',
      },
      {
        label: replyLang === 'bn' ? 'Zoom / অফলাইন মিটিং' : 'Zoom / Offline Meeting',
        type: 'scroll',
        targetId: 'schedule',
      },
      {
        label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে চ্যাট' : 'Chat on WhatsApp',
        type: 'whatsapp',
        href: waHref,
      },
    ],
  };
}

export function formatReplyForHumanVoice(text: string, lang: Language): string {
  let spoken = preparePhoneSpeechText(text, lang);
  if (lang === 'bn') {
    spoken = spoken
      .replace(/নিচের\s*"সিভি দেখুন"\s*বাটনে ক্লিক করে/g, 'স্ক্রিনের সিভি অপশন থেকে')
      .replace(/"PDF ডাউনলোড"\s*বাটনে ক্লিক করে/g, 'পিডিএফ হিসেবে')
      .replace(/গ্যালারি সেকশনে/g, 'পোর্টফোলিওতে');
  } else {
    spoken = spoken
      .replace(/Click\s+View Official CV\s+below/gi, 'You can view his official CV right on the screen')
      .replace(/click\s+Download PDF/gi, 'download the PDF copy');
  }
  return spoken.replace(/\s{2,}/g, ' ').trim();
}

export function generateHumanVoiceCallReply(
  query: string,
  lang: Language,
  data: PortfolioData,
  assistantName?: string
): SupportReply {
  const normalizedQuery = normalizeBanglaUnicode(query);
  const replyLang = detectConversationLanguage(normalizedQuery, lang);
  const resolvedAssistant =
    assistantName?.trim() || CHAT_ASSISTANT_PERSONAS[0].name[replyLang];
  const q = normalizedQuery.toLowerCase();
  const baseReply = generateInstantSupportReply(query, replyLang, data, resolvedAssistant);

  let naturalText = '';
  let directMatch = baseReply.directMatch !== false;
  if (/bkash|nagad|01752736311|send\s*money|trxid|receipt|payment\s*(verify|safe)|বিকাশ|নগদ|রিসিপ্ট|রসিদ|অগ্রিম|পেমেন্ট/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `সার্ভিস বুকিংয়ে কেবল বিকাশ বা নগদ সেন্ড মানি নম্বর 01752 736 311 ব্যবহৃত হয় এবং কখনো পিন বা ওটিপি লাগে না। সাবমিট করলেই সাথে সাথে ডাউনলোডযোগ্য রিসিপ্ট পেয়ে যাবেন।`
        : `Service booking supports verified bKash or Nagad Send Money on 01752 736 311 only, never asking for a PIN. Submitting issues an instant downloadable PDF and PNG receipt.`;
  } else if (/personal\s*ai|nijer\s*ai|parosnal\s*ai|own\s*ai|নিজের\s*(বানানো\s*)?(এআই|ai)|পার্সোনাল\s*(এআই|ai)/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `এই ২৪/৭ ডেস্কের পাশাপাশি মোঃ ইব্রাহিম নিজের দৈনন্দিন কাজের জন্য একটি ব্যক্তিগত প্রাইভেট এআই অ্যাসিস্ট্যান্টও তৈরি করেছেন, যা প্রজেক্ট ডেলিভারিতে দারুণ গতি আনে।`
        : `Alongside this client desk, Md. Ibrahim built his own private personal AI assistant for daily workflows, helping deliver client work even faster.`;
  } else if (/notice\s*period|immediate|joining|salary\s*expectation|shift|strength|why\s*hire|কবে\s*জয়েন|যোগদান|বেতন\s*কত|শিফট|কেন\s*নেব/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `মোহাম্মদ ইব্রাহিম স্বল্প নোটিশে বা অবিলম্বে চট্টগ্রামে সরাসরি অফিসে কিংবা রিমোটে যোগ দিতে প্রস্তুত। কম্পিউটার সায়েন্স পটভূমি, হিসাব-নিকাশ ও দ্রুত ডিজিটাল কাজ তার মূল শক্তি।`
        : `Mohammad Ibrahim can join immediately in Chattogram on-site or remotely, offering Computer Science training, fast bilingual typing, accounts, and creative delivery.`;
  } else if (/skill|software|tool|photoshop|illustrator|premiere|capcut|canva|দক্ষতা|সফটওয়্যার|টুলস/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `ইব্রাহিম ফটোশপ, ইলাস্ট্রেটর, প্রিমিয়ার প্রো, ক্যাপকাট, ক্যানভা, এমএস অফিস এবং আধুনিক ওয়েব ও এআই টুলসে অত্যন্ত দক্ষ।`
        : `Ibrahim works fluently with Photoshop, Illustrator, Premiere Pro, CapCut, Canva, Microsoft Office, Google Workspace, and modern AI web tools.`;
  } else if (/zoom|জুম|offline|অফলাইন|online\s*meet|সরাসরি\s*দেখা|সাক্ষাৎ|মিটিং|আমন্ত্রণ/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `অবশ্যই, পোর্টফোলিওর মিটিং সিডিউল থেকেই সরাসরি অনলাইন জুম মিটিং কিংবা চট্টগ্রামে অফলাইনে সরাসরি সাক্ষাতের আমন্ত্রণ পাঠাতে পারবেন। কোনটা আপনার জন্য সুবিধাজনক, জুম না সরাসরি দেখা?`
        : `Certainly! You can send an invitation right from the scheduler for either an online Zoom meeting or an offline in-person meeting. Which format works better for you?`;
  } else if (/father|mother|parent|blood|age|born|birthday|baba|abbu|ammu|বাবা|পিতা|মাতা|মায়ের|মায়ের|বাবার|রক্ত|বয়স|জন্ম|সন্দ্বীপ|হালিশহর|ঠিকানা/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `জানিয়ে দিচ্ছি, মোহাম্মদ ইব্রাহিমের জন্ম চব্বিশে এপ্রিল দুই হাজার সাত এবং রক্তের গ্রুপ ও পজিটিভ। বাবার নাম নাছির মিয়া আর মায়ের নাম রোকছানা বেগম। বর্তমানে হালিশহর বি-ব্লক চট্টগ্রামে থাকেন, স্থায়ী ঠিকানা সন্দ্বীপ।`
        : `Mohammad Ibrahim was born on 24 April 2007 with blood group O positive. His father is Nasir Mia and mother is Roksana Begum, and he lives in Halishahar B-Block, Chattogram.`;
  } else if (/e-?commerce|order|page|ই-?কমার্স|অর্ডার|পেইজ|পেজ|ইনবক্স|কুরিয়ার/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `অবশ্যই, ই-কমার্স ও পেজ সাপোর্টের জন্য আমরা দ্রুত অর্ডার নেওয়া, কনফার্মেশন কল, ইনবক্স সামলানো এবং কুরিয়ার সমন্বয়—সবকিছুই গুছিয়ে করে দিই।`
        : `Sure thing! For e-commerce and page management, we handle order intake, confirmation calls, quick inbox replies, and courier coordination.`;
  } else if (/cv|resume|বায়োডাটা|সিভি/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `একদম সহজ! আপনি স্ক্রিনে সিভি দেখুন অপশনে ট্যাপ করলেই এখনই পুরো সিভি দেখতে পারবেন, আর চাইলে পিডিএফ হিসেবে সেভও করতে পারবেন।`
        : `Of course! You can open the complete official CV right on your screen or save it as a PDF anytime.`;
  } else if (/2016|২০১৬|অভিজ্ঞতা|গবেষণা|আইটি|সম্পর্কে|পরিচয়|ইব্রাহিম কে|aircon|techzafra|gadget\s*land/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `বলছি—মোহাম্মদ ইব্রাহিম ন্যাশনাল পলিটেকনিক কলেজে কম্পিউটার সায়েন্সে ডিপ্লোমা করছেন এবং আর এন আই গ্রাফিক্সের প্রতিষ্ঠাতা। টেকজাফরা, এয়ারকন এক্সপার্ট ও গ্যাজেট ল্যান্ডসহ নানা প্রতিষ্ঠানে কাজ করেছেন।`
        : `Alongside studying Computer Science at National Polytechnic College, Ibrahim founded RNI Graphics and delivered campaigns for TechZafra, AirCon Expert, and Gadget Land.`;
  } else if (/সার্ভিস|সেবা|প্রজেক্ট|কাজ করেন|ki kaj|service|work|project/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `নিশ্চয়ই, আমরা বিজনেস ওয়েবসাইট, গ্রাফিক ডিজাইন, প্রোমোশনাল ভিডিও এডিটিং, ই-কমার্স পেজ ম্যানেজমেন্ট ও অফিস আইটি সাপোর্ট সেবা দিয়ে থাকি। কোন কাজটি নিয়ে জানতে চান?`
        : `We provide business websites, corporate graphic design, promotional video editing, e-commerce page operations, and IT support. Which service can I share details on?`;
  } else if (/rate|price|cost|salary|package|logo|discount|দাম|টাকা|বেতন|বাজেট|রেট|সময়|ডেলিভারি|প্যাকেজ|লোগো/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `রেডি প্যাকেজে লোগো ১ হাজার ২০০ টাকা, ফেসবুক পেজ ১ হাজার ৮০০ টাকা ও ওয়েবসাইট ১৪ হাজার ৫০০ টাকা। সাধারণত গ্রাফিক্স চব্বিশ ঘণ্টায়, ভিডিও এক থেকে দুই দিনে আর ওয়েবসাইট দুই থেকে চার দিনে ডেলিভারি দেওয়া হয়।`
        : `Ready packages start at 1,200 Taka for a logo, 1,800 Taka for Facebook page setup, and 14,500 Taka for websites. Graphics take 24 hours, videos one to two days, and websites two to four days.`;
  } else if (/contact|phone|whatsapp|hotline|হোয়াটসঅ্যাপ|নাম্বার|যোগাযোগ|হটলাইন/i.test(q)) {
    directMatch = true;
    naturalText =
      replyLang === 'bn'
        ? `সরাসরি কথা বলতে হোয়াটসঅ্যাপ নাম্বার 01752 736 311, আর আমাদের চব্বিশ ঘণ্টার হটলাইন 09611 525 249 সবসময় খোলা আছে।`
        : `You can call our 24/7 hotline at 09611 525 249, or message directly on WhatsApp at 01752 736 311 anytime.`;
  } else {
    naturalText = formatReplyForHumanVoice(baseReply.text, replyLang);
  }

  return {
    text: naturalText,
    actions: baseReply.actions,
    directMatch,
  };
}

export function verifyOwnerPasscode(input: string): boolean {
  return input.trim() === 'ibrahim2007';
}

export function isValidPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 // F
  );
}

export async function downloadCvPdf(
  preferredUrl: string,
  filename = 'Curriculum_Vitae_Md_Ibrahim.pdf'
): Promise<boolean> {
  const resolvedPreferred = resolvePublicAssetUrl(preferredUrl);
  const urlsToTry = [
    resolvedPreferred,
    isStaticHostingRuntime() ? '' : '/api/cv/download',
  ].filter(Boolean);

  for (const url of urlsToTry) {
    try {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) continue;
      const arrayBuffer = await res.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      if (!isValidPdfBytes(bytes)) continue;

      const blob = new Blob([bytes], { type: 'application/pdf' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      return true;
    } catch {
      // Try next candidate URL
    }
  }

  return false;
}

export function buildChatHistoryPayload(
  messages: Array<{ id: string; sender: 'user' | 'desk'; text: string; isError?: boolean }>
): ChatHistoryTurn[] {
  return messages
    .filter((m) => m.id !== 'welcome' && !m.isError && m.text.trim().length > 0)
    .slice(-10)
    .map((m) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      text: m.text.trim(),
    }));
}

export function extractSupportActions(
  userQuery: string,
  replyText: string,
  lang: Language,
  data: PortfolioData
): ChatActionLink[] {
  const normalizedQuery = normalizeBanglaUnicode(userQuery);
  const normalizedReply = normalizeBanglaUnicode(replyText);
  const replyLang = detectConversationLanguage(normalizedQuery, lang);
  const combined = `${normalizedQuery} ${normalizedReply}`.toLowerCase();
  const baseReply = generateInstantSupportReply(normalizedQuery, replyLang, data);
  const actions: ChatActionLink[] = [];
  const seen = new Set<string>();

  const addIfMissing = (action: ChatActionLink) => {
    const key = `${action.type}:${action.targetId ?? action.label}`;
    if (!seen.has(key) && actions.length < 3) {
      seen.add(key);
      actions.push(action);
    }
  };

  if (/cv|resume|curriculum|সিভি|রিজিউম/.test(combined)) {
    const wantsDownloadFirst = /download|pdf|ডাউনলোড|পিডিএফ/.test(combined);
    if (wantsDownloadFirst) {
      addIfMissing({
        label: replyLang === 'bn' ? 'অফিসিয়াল সিভি ডাউনলোড' : 'Download Official CV',
        type: 'cv',
        href: data.profile.cvPdfUrl,
      });
    } else {
      addIfMissing({
        label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
        type: 'view-cv',
      });
    }
  }

  if (/whatsapp|হোয়াটসঅ্যাপ|8801752/.test(combined)) {
    addIfMissing({
      label: replyLang === 'bn' ? 'হোয়াটসঅ্যাপে মেসেজ' : 'Message on WhatsApp',
      type: 'whatsapp',
      href: buildWhatsAppUrl(
        data.contact.whatsappPrimary,
        replyLang === 'bn'
          ? `আসসালামু আলাইকুম ইব্রাহিম, আপনার ${LIVE_CHAT_BRAND_NAME} থেকে যোগাযোগ করছি।`
          : `Hello Md. Ibrahim, reaching out from ${LIVE_CHAT_BRAND_NAME}.`
      ),
    });
  }

  if (/meet|schedule|book|interview|মিটিং|সিডিউল|সাক্ষাৎ/.test(combined)) {
    addIfMissing({
      label: replyLang === 'bn' ? 'মিটিং সিডিউল' : 'Schedule Meeting',
      type: 'scroll',
      targetId: 'schedule',
    });
  }

  if (/video|reel|showreel|gallery|ভিডিও|গ্যালারি/.test(combined)) {
    addIfMissing({
      label: replyLang === 'bn' ? 'শো-রিল দেখুন' : 'Watch Showreel',
      type: 'scroll',
      targetId: 'gallery',
    });
  }

  if (/cv|resume|curriculum|সিভি|রিজিউম/.test(combined)) {
    addIfMissing({
      label: replyLang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
      type: 'view-cv',
    });
    addIfMissing({
      label: replyLang === 'bn' ? 'অফিসিয়াল সিভি ডাউনলোড' : 'Download Official CV',
      type: 'cv',
      href: data.profile.cvPdfUrl,
    });
  }

  for (const fallbackAct of baseReply.actions) {
    addIfMissing(fallbackAct);
  }

  return actions.slice(0, 3);
}

export function buildChatTranscriptSummary(
  messages: Array<{ id: string; sender: 'user' | 'desk'; text: string; isError?: boolean }>,
  lang: Language
): string {
  const userQueries = messages
    .filter((m) => m.sender === 'user' && !m.isError && m.text.trim().length > 0)
    .slice(-5)
    .map((m) => `- ${m.text.trim()}`);

  if (userQueries.length === 0) {
    return lang === 'bn'
      ? `আসসালামু আলাইকুম ইব্রাহিম, আপনার ${LIVE_CHAT_BRAND_NAME} থেকে যোগাযোগ করছি।`
      : `Hello Md. Ibrahim, reaching out from ${LIVE_CHAT_BRAND_NAME} on your portfolio.`;
  }

  return lang === 'bn'
    ? `আসসালামু আলাইকুম ইব্রাহিম, আপনার ${LIVE_CHAT_BRAND_NAME}-এ নিচের বিষয়ে আলোচনা করছিলাম:\n${userQueries.join('\n')}`
    : `Hello Md. Ibrahim, following up from ${LIVE_CHAT_BRAND_NAME} on your portfolio:\n${userQueries.join('\n')}`;
}

function parseInlineBold(line: string): ChatInlineSegment[] {
  const parts: ChatInlineSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.slice(lastIndex, match.index), bold: false });
    }
    if (match[1]) {
      parts.push({ text: match[1], bold: true });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex), bold: false });
  }

  return parts.length > 0 ? parts : [{ text: line, bold: false }];
}

export function parseChatBlocks(text: string): ChatBlock[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ChatBlock[] = [];
  let currentList: ChatInlineSegment[][] = [];

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({ type: 'list', items: currentList });
      currentList = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const bulletMatch = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bulletMatch) {
      currentList.push(parseInlineBold(bulletMatch[1].trim()));
    } else {
      flushList();
      blocks.push({ type: 'paragraph', segments: parseInlineBold(line) });
    }
  }

  flushList();
  return blocks;
}

export function filterFaqItems(
  items: FaqItem[],
  category: FaqCategory
): FaqItem[] {
  if (category === 'all') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

export interface ReviewFormValues {
  authorName: string;
  organization: string;
  serviceTag: string;
  rating: number;
  quote: string;
}

export interface ReviewValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ReviewFormValues, string>>;
}

export function validateReviewForm(
  values: ReviewFormValues,
  lang: Language
): ReviewValidationResult {
  const errors: Partial<Record<keyof ReviewFormValues, string>> = {};

  if (!values.authorName.trim()) {
    errors.authorName =
      lang === 'bn'
        ? 'আপনার নাম লিখুন।'
        : 'Please enter your name.';
  }

  if (!values.organization.trim()) {
    errors.organization =
      lang === 'bn'
        ? 'প্রতিষ্ঠান বা পদবি উল্লেখ করুন।'
        : 'Please specify your company or role.';
  }

  if (values.rating < 1 || values.rating > 5) {
    errors.rating =
      lang === 'bn'
        ? '১ থেকে ৫-এর মধ্যে রেটিং দিন।'
        : 'Please select a rating between 1 and 5.';
  }

  if (values.quote.trim().length < 15) {
    errors.quote =
      lang === 'bn'
        ? 'অনুগ্রহ করে কমপক্ষে ১৫ অক্ষরের একটি সংক্ষিপ্ত মতামত লিখুন।'
        : 'Please write at least 15 characters describing your experience.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function computeInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'CL';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  }
  const first = Array.from(parts[0])[0] ?? '';
  const last = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

const CURRENT_GALLERY_VERSION = 4;
const REMOVED_LEGACY_GALLERY_IDS = new Set([
  'gal-workstation',
  'gal-portrait',
  'gal-design',
  'gal-gear',
]);

export function mergePortfolioDataWithDefaults(
  raw: Partial<PortfolioData> | null | undefined
): PortfolioData {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_PORTFOLIO_DATA;
  }

  let mergedGallery = DEFAULT_PORTFOLIO_DATA.gallery;
  if (Array.isArray(raw.gallery) && raw.gallery.length > 0) {
    if ((raw.galleryVersion ?? 1) >= CURRENT_GALLERY_VERSION) {
      mergedGallery = raw.gallery;
    } else {
      const defaultIds = new Set(DEFAULT_PORTFOLIO_DATA.gallery.map((g) => g.id));
      const customExtras = raw.gallery.filter(
        (g) => !defaultIds.has(g.id) && !REMOVED_LEGACY_GALLERY_IDS.has(g.id)
      );
      mergedGallery = [...DEFAULT_PORTFOLIO_DATA.gallery, ...customExtras];
    }
  }

  return {
    ...DEFAULT_PORTFOLIO_DATA,
    ...raw,
    galleryVersion: CURRENT_GALLERY_VERSION,
    profile: {
      ...DEFAULT_PORTFOLIO_DATA.profile,
      ...(raw.profile ?? {}),
      brandTitle:
        !raw.profile?.brandTitle ||
        raw.profile.brandTitle.en === 'Md. Ibrahim' ||
        raw.profile.brandTitle.bn === 'মোঃ ইব্রাহিম' ||
        /careerspace/i.test(raw.profile.brandTitle.en) ||
        /careerspace/i.test(raw.profile.brandTitle.bn)
          ? DEFAULT_PORTFOLIO_DATA.profile.brandTitle
          : raw.profile.brandTitle,
    },
    contact: {
      ...DEFAULT_PORTFOLIO_DATA.contact,
      ...(raw.contact ?? {}),
      facebookPersonalPage:
        raw.contact?.facebookPersonalPage?.trim() ||
        DEFAULT_PORTFOLIO_DATA.contact.facebookPersonalPage,
      facebookRniGraphicsPage:
        raw.contact?.facebookRniGraphicsPage?.trim() ||
        DEFAULT_PORTFOLIO_DATA.contact.facebookRniGraphicsPage,
      youtubeChannel:
        raw.contact?.youtubeChannel?.trim() ||
        DEFAULT_PORTFOLIO_DATA.contact.youtubeChannel,
      emails: Array.from(
        new Set(
          [
            raw.contact?.email || DEFAULT_PORTFOLIO_DATA.contact.email,
            ...(Array.isArray(raw.contact?.emails) && raw.contact.emails.length > 0
              ? raw.contact.emails
              : DEFAULT_PORTFOLIO_DATA.contact.emails ?? []),
          ]
            .map((e) => (typeof e === 'string' ? e.trim() : ''))
            .filter(Boolean)
        )
      ),
    },
    metrics:
      Array.isArray(raw.metrics) && raw.metrics.length > 0
        ? raw.metrics
        : DEFAULT_PORTFOLIO_DATA.metrics,
    services:
      Array.isArray(raw.services) && raw.services.length > 0
        ? raw.services
        : DEFAULT_PORTFOLIO_DATA.services,
    education:
      Array.isArray(raw.education) && raw.education.length > 0
        ? raw.education
        : DEFAULT_PORTFOLIO_DATA.education,
    experience:
      Array.isArray(raw.experience) && raw.experience.length > 0
        ? raw.experience
        : DEFAULT_PORTFOLIO_DATA.experience,
    courses:
      Array.isArray(raw.courses) && raw.courses.length > 0
        ? raw.courses
        : DEFAULT_PORTFOLIO_DATA.courses,
    skills:
      Array.isArray(raw.skills) && raw.skills.length > 0
        ? raw.skills
        : DEFAULT_PORTFOLIO_DATA.skills,
    gallery: mergedGallery,
    reviews:
      Array.isArray(raw.reviews) && raw.reviews.length > 0
        ? raw.reviews
        : DEFAULT_PORTFOLIO_DATA.reviews,
    faqs:
      Array.isArray(raw.faqs) && raw.faqs.length > 0
        ? raw.faqs
        : DEFAULT_PORTFOLIO_DATA.faqs,
    videoReel: raw.videoReel ?? DEFAULT_PORTFOLIO_DATA.videoReel,
    assistantPersonas:
      Array.isArray(raw.assistantPersonas) && raw.assistantPersonas.length > 0
        ? DEFAULT_PORTFOLIO_DATA.assistantPersonas!.map((defItem, idx) => {
            const candidate = raw.assistantPersonas?.[idx];
            if (!candidate) return defItem;
            const rawEn = candidate.name?.en?.trim() || '';
            const rawBn = candidate.name?.bn?.trim() || '';
            const isLegacyFemale =
              /^(nadia|zarin|sadia|mahira|nabanita|tanisha|farhana|tasnim|nusrat|ayesha|priya|ananya|anika|maya|sarah|sophia|emma|mim|tania|rina|sumaiya|lamia|mehjabin|shila|rupa|zara|saba)\b/i.test(rawEn) ||
              /^(নাদিয়া|জারিন|সাদিয়া|মাহিরা|নবনীতা|তানিশা|ফারহানা|তাসনিম|নুসরাত|আয়েশা|প্রিয়া|অনন্যা|আনিকা|মায়া|সারা|সোফিয়া|এমা|মিম|তানিয়া|রিনা|সুমাইয়া|লামিয়া|মেহজাবিন|শিলা|রূপা|জারা|সাবা)/.test(rawBn);
            return {
              id: defItem.id,
              name: {
                en: !rawEn || isLegacyFemale ? defItem.name.en : rawEn,
                bn: !rawBn || isLegacyFemale ? defItem.name.bn : rawBn,
              },
              title: {
                en: candidate.title?.en?.trim() || defItem.title.en,
                bn: candidate.title?.bn?.trim() || defItem.title.bn,
              },
              voiceGender: 'male',
            };
          })
        : DEFAULT_PORTFOLIO_DATA.assistantPersonas,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPrintableCvHtml(
  data: PortfolioData,
  lang: Language
): string {
  const name = escapeHtml(data.profile.name[lang]);
  const roleHeadline = escapeHtml(
    lang === 'bn'
      ? 'আইটি সাপোর্ট, ডিজিটাল অপারেশন ও ই-কমার্স এক্সিকিউটিভ'
      : 'IT Support, Digital Operations & E-Commerce Executive'
  );
  const contactLine = escapeHtml(
    `${data.contact.personalNumbers.join(' · ')} · ${getContactEmails(data.contact).join(' · ')} · ${data.profile.presentAddress[lang]}`
  );
  const objective = escapeHtml(data.profile.aboutSummary[lang]);

  const experienceHtml = data.experience
    .map(
      (exp) => `
        <div class="item">
          <div class="item-head">
            <strong>${escapeHtml(exp.role[lang])}</strong>
            <span>${escapeHtml(exp.period[lang])}</span>
          </div>
          <div class="org">${escapeHtml(exp.organization[lang])}</div>
          <ul>
            ${exp.highlights[lang].map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>
      `
    )
    .join('');

  const educationHtml = data.education
    .map(
      (edu) => `
        <div class="item">
          <div class="item-head">
            <strong>${escapeHtml(edu.degree[lang])}</strong>
            <span>${escapeHtml(edu.period[lang])}</span>
          </div>
          <div class="org">${escapeHtml(edu.institution[lang])}</div>
          <p>${escapeHtml(edu.details[lang])}</p>
        </div>
      `
    )
    .join('');

  const coursesHtml = data.courses
    .map(
      (c) =>
        `<li><span>${escapeHtml(c.title[lang])} — ${escapeHtml(c.provider[lang])}</span><strong>${escapeHtml(c.status[lang])}</strong></li>`
    )
    .join('');

  const skillsHtml = data.skills
    .map(
      (s) =>
        `<li><span>${escapeHtml(s.name[lang])}</span><strong>${escapeHtml(s.category[lang])}</strong></li>`
    )
    .join('');

  const particulars = [
    [lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name', data.profile.name[lang]],
    [lang === 'bn' ? 'পিতা' : "Father's Name", data.profile.fatherName[lang]],
    [lang === 'bn' ? 'মাতা' : "Mother's Name", data.profile.motherName[lang]],
    [lang === 'bn' ? 'জন্মতারিখ' : 'Date of Birth', data.profile.birthDate[lang]],
    [lang === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group', data.profile.bloodGroup[lang]],
    [lang === 'bn' ? 'জাতীয়তা' : 'Nationality', data.profile.nationality[lang]],
    [lang === 'bn' ? 'ধর্ম' : 'Religion', data.profile.religion[lang]],
    [lang === 'bn' ? 'বর্তমান ঠিকানা' : 'Present Address', data.profile.presentAddress[lang]],
    [lang === 'bn' ? 'স্থায়ী ঠিকানা' : 'Permanent Address', data.profile.permanentAddress[lang]],
    [lang === 'bn' ? 'ভাষাগত দক্ষতা' : 'Languages', data.profile.languages[lang]],
  ]
    .map(
      ([k, v]) =>
        `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>Curriculum Vitae — ${name}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #09090b; background: #fff; font-size: 13px; line-height: 1.5; }
    .sheet { max-width: 820px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; }
    .header { display: flex; align-items: center; gap: 16px; background: #09090b; color: #fafafa; padding: 22px 26px; }
    .mark { width: 44px; height: 44px; flex: 0 0 44px; }
    .header h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    .header .role { margin-top: 3px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #60a5fa; font-weight: 700; }
    .header .meta { margin-top: 6px; font-size: 11.5px; color: #d4d4d8; }
    .body { padding: 22px 26px; }
    h2 { margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1.5px solid #e4e4e7; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.08em; color: #1d4ed8; }
    h2:first-child { margin-top: 0; }
    .grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 24px; margin-top: 12px; }
    .item { margin-bottom: 12px; }
    .item-head { display: flex; justify-content: space-between; gap: 8px; }
    .item-head span { font-size: 11.5px; color: #52525b; }
    .org { font-size: 12px; font-weight: 600; color: #2563eb; margin: 2px 0 4px; }
    ul { margin: 4px 0 0; padding-left: 16px; }
    li { margin-bottom: 3px; color: #3f3f46; }
    .kv-list { list-style: none; padding: 0; margin: 6px 0 0; }
    .kv-list li { display: flex; justify-content: space-between; gap: 8px; padding: 4px 0; border-bottom: 1px solid #f4f4f5; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { text-align: left; padding: 4px 0; border-bottom: 1px solid #f4f4f5; vertical-align: top; }
    th { width: 42%; color: #52525b; font-weight: 600; }
    @media print { body { padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <svg class="mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#18181b" stroke="#2563eb" stroke-width="2"/>
        <path d="M19 41V23.5L27 33.5L35 23.5V41" stroke="#fafafa" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M43 24V41" stroke="#3b82f6" stroke-width="3.8" stroke-linecap="round"/>
        <rect x="41" y="18.5" width="4" height="3.2" rx="1" fill="#60a5fa"/>
      </svg>
      <div>
        <h1>${name}</h1>
        <div class="role">${roleHeadline}</div>
        <div class="meta">${contactLine}</div>
      </div>
    </div>
    <div class="body">
      <h2>${escapeHtml(lang === 'bn' ? 'ক্যারিয়ার সারসংক্ষেপ' : 'Career Summary')}</h2>
      <p>${objective}</p>
      <div class="grid">
        <div>
          <h2>${escapeHtml(lang === 'bn' ? 'কর্মঅভিজ্ঞতা ও নেতৃত্ব' : 'Experience & Leadership')}</h2>
          ${experienceHtml}
          <h2>${escapeHtml(lang === 'bn' ? 'শিক্ষাগত যোগ্যতা' : 'Education')}</h2>
          ${educationHtml}
        </div>
        <div>
          <h2>${escapeHtml(lang === 'bn' ? 'ব্যক্তিগত তথ্যাবলি' : 'Personal Particulars')}</h2>
          <table>${particulars}</table>
          <h2>${escapeHtml(lang === 'bn' ? 'প্রশিক্ষণ ও কোর্স' : 'Certified Courses')}</h2>
          <ul class="kv-list">${coursesHtml}</ul>
          <h2>${escapeHtml(lang === 'bn' ? 'কারিগরি দক্ষতা' : 'Core Skills')}</h2>
          <ul class="kv-list">${skillsHtml}</ul>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadPrintableCvHtml(
  data: PortfolioData,
  lang: Language,
  filename = 'Curriculum_Vitae_Md_Ibrahim_Printable.html'
): boolean {
  try {
    const html = buildPrintableCvHtml(data, lang);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return true;
  } catch {
    return false;
  }
}

export type HiringRoleId =
  | 'office-it'
  | 'ecommerce-admin'
  | 'creative-media'
  | 'web-ai';

export interface HiringRoleTrack {
  id: HiringRoleId;
  index: string;
  label: { en: string; bn: string };
  targetRoleTitle: { en: string; bn: string };
  scheduleTopic: { en: string; bn: string };
  summary: { en: string; bn: string };
  dayOneDeliverables: { en: string[]; bn: string[] };
  toolsAndProof: { en: string[]; bn: string[] };
  readinessNote: { en: string; bn: string };
}

export const HIRING_ROLE_TRACKS: HiringRoleTrack[] = [
  {
    id: 'office-it',
    index: '01',
    label: {
      en: 'Office & IT Executive',
      bn: 'অফিস ও আইটি এক্সিকিউটিভ',
    },
    targetRoleTitle: {
      en: 'Computer Operator, Office Executive & IT Support',
      bn: 'কম্পিউটার অপারেটর, অফিস এক্সিকিউটিভ ও আইটি সাপোর্ট',
    },
    scheduleTopic: {
      en: 'Job Interview — Office & IT Executive Role',
      bn: 'চাকরির ইন্টারভিউ — অফিস ও আইটি এক্সিকিউটিভ পদ',
    },
    summary: {
      en: 'Immediate reliability for daily office documentation, computerized accounts, fast Bangla-English typing, file governance, and everyday IT troubleshooting.',
      bn: 'দৈনন্দিন অফিস ডকুমেন্টেশন, কম্পিউটারাইজড হিসাব-নিকাশ, দ্রুত বাংলা-ইংরেজি টাইপিং, ফাইল ব্যবস্থাপনা এবং তাৎক্ষণিক আইটি সমস্যার সমাধানে প্রথম দিন থেকেই প্রস্তুত।',
    },
    dayOneDeliverables: {
      en: [
        'Error-free bilingual (Bangla & English) official letters, reports, and data sheets',
        'Organized computerized daily accounts, ledger entries, and digital archiving',
        'Proactive computer maintenance, software setup, and AI-accelerated office workflows',
      ],
      bn: [
        'নির্ভুল বাংলা ও ইংরেজি অফিশিয়াল চিঠি, রিপোর্ট এবং দ্রুত ডেটা এন্ট্রি',
        'কম্পিউটারাইজড দৈনিক আয়-ব্যয়ের হিসাব, লেজার ও ফাইল সংরক্ষণ',
        'অফিসের কম্পিউটার, সফটওয়্যার ও দৈনন্দিন আইটি সাপোর্ট এবং এআই ওয়ার্কফ্লো',
      ],
    },
    toolsAndProof: {
      en: [
        'Diploma in Computer Science & Technology (National Polytechnic College, Chattogram)',
        'Hands-on IT, ICT & digital systems mastery with disciplined documentation',
        'Multi-device workstation readiness (Windows, macOS, cloud docs & spreadsheets)',
      ],
      bn: [
        'ডিপ্লোমা ইন কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি (ন্যাশনাল পলিটেকনিক কলেজ, চট্টগ্রাম)',
        'আইটি, তথ্যপ্রযুক্তি ও অফিস কম্পিউটার অপারেশনে দীর্ঘদিনের বাস্তব দক্ষতা',
        'ডেস্কটপ, ল্যাপটপ, স্প্রেডশিট ও ক্লাউড ফাইল ম্যানেজমেন্টে সম্পূর্ণ পারদর্শী',
      ],
    },
    readinessNote: {
      en: 'Open to Offline (On-Site Office) & Online (Remote) Jobs in Chattogram',
      bn: 'চট্টগ্রামে অফলাইন (অফিস) ও অনলাইন (রিমোট) — ২ ভাবেই চাকরিতে প্রস্তুত',
    },
  },
  {
    id: 'ecommerce-admin',
    index: '02',
    label: {
      en: 'E-Commerce & Page Manager',
      bn: 'ই-কমার্স ও পেজ ম্যানেজার',
    },
    targetRoleTitle: {
      en: 'E-Commerce Operations, Moderator & Customer Support Lead',
      bn: 'ই-কমার্স অপারেশন, পেজ মডারেটর ও কাস্টমার সাপোর্ট',
    },
    scheduleTopic: {
      en: 'Job Interview — E-Commerce & Page Manager Role',
      bn: 'চাকরির ইন্টারভিউ — ই-কমার্স ও পেজ ম্যানেজার পদ',
    },
    summary: {
      en: 'End-to-end Facebook/Instagram page governance: rapid inbox conversion, polite order confirmation calls, courier booking, and clean daily sales accounting.',
      bn: 'ফেসবুক ও ইনস্টাগ্রাম পেজের পূর্ণাঙ্গ পরিচালনা—দ্রুত ইনবক্স রিপ্লাই, অর্ডার কনফার্মেশন কল, কুরিয়ার বুকিং ও দৈনিক বিক্রয় হিসাবের নির্ভুল রিপোর্টিং।',
    },
    dayOneDeliverables: {
      en: [
        'Fast, courteous customer inbox & comment conversion that turns inquiries into orders',
        'Order verification phone calls, parcel tracking, and courier coordination',
        'Structured daily sales summary, stock updates, and ad-ready Bangla/English captions',
      ],
      bn: [
        'গ্রাহকের ইনবক্স ও কমেন্টে দ্রুত ও বিনয়ী সাড়া দিয়ে অর্ডার কনভার্সন বৃদ্ধি',
        'অর্ডার কনফার্মেশন কল, পার্সেল ট্র্যাকিং ও কুরিয়ার সার্ভিস সমন্বয়',
        'প্রতিদিনের বিক্রয় রিপোর্ট, স্টক আপডেট এবং আকর্ষণীয় বাংলা-ইংরেজি পোস্ট ক্যাপশন',
      ],
    },
    toolsAndProof: {
      en: [
        'Certified in Basic Digital Marketing & Freelancing workflows',
        'Founder of RNI Graphics — experienced in handling real clients & daily operations',
        'Proven bilingual communication and 24/7 responsive support mindset',
      ],
      bn: [
        'বেসিক ডিজিটাল মার্কেটিং ও ফ্রিল্যান্সিং প্রফেশনাল কোর্স সম্পন্ন',
        'RNI Graphics পরিচালনার মাধ্যমে বাস্তব ক্লায়েন্ট ও অর্ডার ব্যবস্থাপনার অভিজ্ঞতা',
        'দ্রুত যোগাযোগ, বাংলা-ইংরেজি কপি ও ২৪/৭ সাপোর্ট মানসিকতা',
      ],
    },
    readinessNote: {
      en: 'Can manage your company Facebook page, orders & daily ledger from Day 1',
      bn: 'প্রথম দিন থেকেই কোম্পানির পেজ, অর্ডার কনফার্মেশন ও দৈনিক হিসাব সামলাতে সক্ষম',
    },
  },
  {
    id: 'creative-media',
    index: '03',
    label: {
      en: 'Graphic & Video Creator',
      bn: 'গ্রাফিক ও ভিডিও ক্রিয়েটর',
    },
    targetRoleTitle: {
      en: 'Graphic Designer, Video Editor & Brand Content Executive',
      bn: 'গ্রাফিক ডিজাইনার, ভিডিও এডিটর ও ব্র্যান্ড কনটেন্ট এক্সিকিউটিভ',
    },
    scheduleTopic: {
      en: 'Job Interview — Graphic Design & Video Editing Role',
      bn: 'চাকরির ইন্টারভিউ — গ্রাফিক ডিজাইন ও ভিডিও এডিটিং পদ',
    },
    summary: {
      en: 'In-house visual engine: corporate social ads, print branding, high-retention promotional reels, and product photography without needing an outside agency.',
      bn: 'বাইরের এজেন্সি ছাড়াই কোম্পানির ভেতরেই সোশ্যাল মিডিয়া অ্যাড, কর্পোরেট ব্যানার, মার্কেটিং ভিডিও রিলস এবং প্রোডাক্ট ফটোগ্রাফির পূর্ণাঙ্গ সমাধান।',
    },
    dayOneDeliverables: {
      en: [
        'Daily social media campaign posters, banners, packaging & corporate brand layouts',
        'High-retention promotional videos, Facebook/Instagram reels & clean audio-color polish',
        'In-house product photography and short-form video shoots for rapid campaigns',
      ],
      bn: [
        'নিয়মিত ফেসবুক ক্যাম্পেইন পোস্টার, ব্যানার, ভিজিটিং কার্ড ও কর্পোরেট ব্র্যান্ড ডিজাইন',
        'হাই-রিটেনশন প্রোমোশনাল ভিডিও, মার্কেটিং রিলস এবং পরিচ্ছন্ন সাউন্ড-কালার এডিটিং',
        'প্রতিষ্ঠানের পণ্যের মোবাইল ফটোগ্রাফি ও ভিডিওগ্রাফি প্রোডাকশন',
      ],
    },
    toolsAndProof: {
      en: [
        'Founder & Creative Lead, RNI Graphics (Est. 2020) — Honorary Appreciation Award 2026',
        'Video Editor & Graphic Designer for Gadget Land & official partner brands TechZafra and AirCon Expert',
        'Robi 10 Minute School Mobile Photography & Videography + Creative Media Certification',
      ],
      bn: [
        'প্রতিষ্ঠাতা ও ক্রিয়েটিভ লিড, RNI Graphics (২০২০ থেকে) — অ্যাপ্রিসিয়েশন অ্যাওয়ার্ড ২০২৬',
        'Gadget Land - গ্যাজেট ল্যান্ড-এ ভিডিও এডিটর ও গ্রাফিক ডিজাইনার এবং TechZafra ও AirCon Expert-এর সাথে অফিশিয়াল পার্টনারশিপ',
        'রবি ১০ মিনিট স্কুল (ফটোগ্রাফি-ভিডিওগ্রাফি) ও ক্রিয়েটিভ মিডিয়া সার্টিফিকেট',
      ],
    },
    readinessNote: {
      en: 'Replaces external agency costs with fast 24–48h in-house creative output',
      bn: 'এজেন্সির বাড়তি খরচ ছাড়াই ২৪–৪৮ ঘণ্টায় ইন-হাউস ডিজাইন ও ভিডিও ডেলিভারি',
    },
  },
  {
    id: 'web-ai',
    index: '04',
    label: {
      en: 'Web & AI Operations',
      bn: 'ওয়েব ও এআই অপারেশন',
    },
    targetRoleTitle: {
      en: 'Junior AI Web Builder & Digital Systems Coordinator',
      bn: 'জুনিয়র এআই ওয়েব ডেভেলপার ও ডিজিটাল সিস্টেম কো-অর্ডিনেটর',
    },
    scheduleTopic: {
      en: 'Job Interview — Web & AI Operations Role',
      bn: 'চাকরির ইন্টারভিউ — ওয়েব ও এআই অপারেশন পদ',
    },
    summary: {
      en: 'Rapid AI-assisted company landing pages, responsive portfolios, interactive tools, and modern AI workflow automation built by a CST engineering student.',
      bn: 'কম্পিউটার সায়েন্স শিক্ষার্থীর কারিগরি দক্ষতা ও আধুনিক এআই টুলস ব্যবহার করে দ্রুত কোম্পানির ওয়েবসাইট, ল্যান্ডিং পেজ এবং ডিজিটাল অটোমেশন তৈরি।',
    },
    dayOneDeliverables: {
      en: [
        'Mobile-first company websites, product landing pages & interactive digital catalogs',
        'AI workflow automation for faster research, content drafting & customer support',
        'Live proof: this interactive CV, 24/7 voice/chat desk, and auto-PDF memo engine',
      ],
      bn: [
        'মোবাইল-ফ্রেন্ডলি কর্পোরেট ওয়েবসাইট, ল্যান্ডিং পেজ ও ডিজিটাল প্রোডাক্ট ক্যাটালগ',
        'রিসার্চ, কনটেন্ট ও কাস্টমার সাপোর্টের জন্য আধুনিক এআই অটোমেশন ওয়ার্কফ্লো',
        'বাস্তব প্রমাণ: এই ইন্টারঅ্যাক্টিভ সিভি অ্যাপ, ২৪/৭ লাইভ সাপোর্ট ও অটো-PDF রিসিপ্ট সিস্টেম',
      ],
    },
    toolsAndProof: {
      en: [
        'Computer Science & Technology (CST) student at National Polytechnic College',
        'Hands-on builder of live responsive web apps, interactive CV & automated PDF tools',
        'Continuous applied AI & ICT research geared toward business productivity',
      ],
      bn: [
        'ন্যাশনাল পলিটেকনিক কলেজে কম্পিউটার সায়েন্স অ্যান্ড টেকনোলজি (CST) অধ্যয়নরত',
        'লাইভ রেসপন্সিভ ওয়েব অ্যাপ, ডিজিটাল ভিজিটিং কার্ড ও অটো-PDF সিস্টেম নির্মাণের বাস্তব প্রমাণ',
        'ব্যবসায়িক গতি বাড়াতে আধুনিক এআই ও আইটি টুলসের নিয়মিত গবেষণা ও প্রয়োগ',
      ],
    },
    readinessNote: {
      en: 'This entire interactive web portfolio itself is live proof of execution speed',
      bn: 'এই সম্পূর্ণ ইন্টারঅ্যাক্টিভ ওয়েব সিভিটিই আমার বাস্তব কাজের সরাসরি প্রমাণ',
    },
  },
];

export function getHiringRoleTrackById(id: HiringRoleId): HiringRoleTrack {
  return (
    HIRING_ROLE_TRACKS.find((track) => track.id === id) ?? HIRING_ROLE_TRACKS[0]
  );
}

export function buildInterviewShareText(
  data: PortfolioData,
  lang: Language,
  pageUrl: string
): string {
  const cleanUrl = pageUrl.split('#')[0];
  const ytUrl = data.contact.youtubeChannel
    ? normalizeExternalUrl(data.contact.youtubeChannel)
    : '';
  if (lang === 'bn') {
    return [
      `আসসালামু আলাইকুম, আমি ${data.profile.name.bn} (${data.profile.brandTitle.bn})।`,
      `চট্টগ্রামে অফলাইন (অফিস) ও অনলাইন (রিমোট) — ২ ভাবেই চাকরির জন্য আমার ইন্টারঅ্যাক্টিভ সিভি, ভিজিটিং কার্ড ও কাজের প্রমাণ নিচের লিংকে দেখুন:`,
      cleanUrl,
      ...(ytUrl ? [`YouTube চ্যানেল: ${ytUrl}`] : []),
      `সরাসরি যোগাযোগ: ${data.contact.whatsappPrimary} | ইমেইল: ${data.contact.email}`,
    ].join('\n');
  }
  return [
    `Hello, I am ${data.profile.name.en} (${data.profile.brandTitle.en}).`,
    `Available for BOTH Offline (On-Site) & Online (Remote) jobs in Chattogram — view my interactive CV, Digital Visiting Card & verified proof:`,
    cleanUrl,
    ...(ytUrl ? [`YouTube Channel: ${ytUrl}`] : []),
    `Direct Contact: ${data.contact.whatsappPrimary} | Email: ${data.contact.email}`,
  ].join('\n');
}
