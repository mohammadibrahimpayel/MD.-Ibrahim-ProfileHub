import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, PortfolioData } from '../data/portfolioData';
import {
  buildCallLanguageSwitchedMessage,
  buildChatHistoryPayload,
  buildChatTranscriptSummary,
  buildVoiceCallGreeting,
  buildWhatsAppUrl,
  CHAT_ASSISTANT_PERSONAS,
  copyTextToClipboard,
  detectConversationLanguage,
  downloadCvPdf,
  extractSupportActions,
  formatCallDuration,
  formatReplyForHumanVoice,
  generateHumanVoiceCallReply,
  generateInstantSupportReply,
  getAssistantPersonaByStep,
  isStaticHostingRuntime,
  LIVE_CHAT_BRAND_NAME,
  parseChatBlocks,
  parseJsonResponseSafe,
  preparePhoneSpeechText,
  resolvePublicAssetUrl,
  stripMarkdownForSpeech,
  type ChatActionLink,
  type ChatAssistantPersona,
  type ChatInlineSegment,
  type MeetingMode,
} from '../utils/portfolioLogic';

interface ChatMessage {
  id: string;
  sender: 'user' | 'desk';
  assistantName?: string;
  text: string;
  timestamp: string;
  actions?: ChatActionLink[];
  isError?: boolean;
  retryQuery?: string;
}

interface CallTurn {
  id: string;
  speaker: 'caller' | 'assistant';
  name: string;
  text: string;
}

type CallPhase = 'connecting' | 'listening' | 'thinking' | 'speaking';

interface LiveChatWidgetProps {
  lang: Language;
  data: PortfolioData;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onScrollToSection: (id: string, meetingMode?: MeetingMode) => void;
  onOpenCvModal?: () => void;
}

const SESSION_STORAGE_KEY = 'ibrahim_live_chat_v5';
const PERSONA_STEP_KEY = 'ibrahim_live_chat_persona_step_v1';
const LEGACY_CUSTOM_ASSISTANTS_KEY = 'ibrahim_custom_assistants_v1';
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
const CONTAINS_BANGLA_SCRIPT_REGEX = /[\u0980-\u09F2\u09F4-\u09FF]/;

const LEGACY_FEMALE_ASSISTANT_RE =
  /^(nadia|zarin|sadia|mahira|nabanita|tanisha|farhana|tasnim|nusrat|ayesha|priya|ananya|anika|maya|sarah|sophia|emma|mim|tania|rina|sumaiya|lamia|mehjabin|shila|rupa|zara|saba)\b/i;
const LEGACY_FEMALE_ASSISTANT_BN_RE =
  /^(নাদিয়া|জারিন|সাদিয়া|মাহিরা|নবনীতা|তানিশা|ফারহানা|তাসনিম|নুসরাত|আয়েশা|প্রিয়া|অনন্যা|আনিকা|মায়া|সারা|সোফিয়া|এমা|মিম|তানিয়া|রিনা|সুমাইয়া|লামিয়া|মেহজাবিন|শিলা|রূপা|জারা|সাবা)/;

function isLegacyFemaleAssistantName(name?: string): boolean {
  if (!name) return false;
  const trimmed = name.trim();
  return (
    LEGACY_FEMALE_ASSISTANT_RE.test(trimmed) ||
    LEGACY_FEMALE_ASSISTANT_BN_RE.test(trimmed)
  );
}

const FEMALE_BROWSER_VOICE_RE =
  /\bfemale\b|\bwoman\b|zira|samantha|victoria|karen|tessa|moira|fiona|veena|lekha|tanisha|priya|aditi|heera|kalpana|swara|nisha|alice|kate|serena|amelia|emma|sarah|sophia|aria|jenny|ava|allison|susan|sally|catherine|martha|hazel|libby|sonia|natasha|google us english|google uk english female|google বাংলা|google hindi|bengali india female/i;
const MALE_BROWSER_VOICE_RE =
  /\bmale\b|\bman\b|pradeep|bashkar|prabhat|madhur|mohan|hemant|ravi|david|mark|daniel|alex|arthur|guy|rishi|george|james|paul|fred|aaron|thomas|oliver|ryan|matthew|andrew|christopher|eric|roger|steffan|brian|william|gordon|liam|reed|rocko|albert|eddy|grandpa|google uk english male/i;

function enforceReplyLanguagePurity(
  reply: string,
  targetLang: Language,
  fallbackReply: string
): string {
  const cleaned = reply.trim();
  if (!cleaned) return fallbackReply;
  if (targetLang === 'en' && CONTAINS_BANGLA_SCRIPT_REGEX.test(cleaned)) {
    return fallbackReply;
  }
  return cleaned;
}

function formatMessageTime(): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return '';
  }
}

function buildWelcomeMessage(
  lang: Language,
  cvPdfUrl: string,
  persona: ChatAssistantPersona
): ChatMessage {
  const assistantName = persona.name[lang];
  return {
    id: 'welcome',
    sender: 'desk',
    assistantName,
    timestamp: formatMessageTime(),
    text:
      lang === 'bn'
        ? `আসসালামু আলাইকুম! **Ibrahim's Instant Desk**-এ স্বাগতম। আমি **${assistantName}** (**ইব্রাহিমের প্রতিনিধি · টিম ইব্রাহিম**)। সিভি, দক্ষতা, ইন্টারভিউ সিডিউল কিংবা **২৪/৭ লাইভ ভয়েস কল**—যেকোনো প্রশ্ন করুন, এখনই সাহায্য করছি।`
        : `Welcome to **Ibrahim's Instant Desk**! I am **${assistantName}** (**Ibrahim's Representative · Team Ibrahim**). Our team responds 24/7—ask about his CV, skills, job availability (On-Site in Chattogram & Online), or schedule an interview right away.`,
    actions: [
      {
        label: lang === 'bn' ? 'সিভি দেখুন' : 'View Official CV',
        type: 'view-cv',
      },
      {
        label: lang === 'bn' ? 'PDF ডাউনলোড' : 'Download PDF',
        type: 'cv',
        href: cvPdfUrl,
      },
      {
        label: lang === 'bn' ? 'মিটিং সিডিউল' : 'Book Meeting',
        type: 'scroll',
        targetId: 'schedule',
      },
    ],
  };
}

function renderSegments(segments: ChatInlineSegment[]) {
  return segments.map((seg, i) =>
    seg.bold ? (
      <strong key={i} className="font-semibold">
        {seg.text}
      </strong>
    ) : (
      <span key={i}>{seg.text}</span>
    )
  );
}

export function LiveChatWidget({
  lang,
  data,
  isOpen: controlledOpen,
  onOpenChange,
  onScrollToSection,
  onOpenCvModal,
}: LiveChatWidgetProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen ?? internalOpen;
  const setIsOpen = (next: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };
  const resolvedPortraitUrl = resolvePublicAssetUrl(data.profile.portraitUrl);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeReplyLang, setActiveReplyLang] = useState<Language>(lang);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [personaStep, setPersonaStep] = useState<number>(() => {
    try {
      const savedStep = Number(sessionStorage.getItem(PERSONA_STEP_KEY));
      if (Number.isFinite(savedStep) && savedStep >= 0) {
        return savedStep;
      }
    } catch {
      // Ignore storage read errors
    }
    return 0;
  });
  const effectivePersonas = useMemo<ChatAssistantPersona[]>(() => {
    return CHAT_ASSISTANT_PERSONAS.map((persona) => ({
      ...persona,
      voiceGender: 'male' as const,
    }));
  }, []);
  const activePersona = getAssistantPersonaByStep(personaStep, effectivePersonas);

  // 24/7 Live Voice Call states
  const [callActive, setCallActive] = useState(false);
  const [callPhase, setCallPhase] = useState<CallPhase>('connecting');
  const [callLang, setCallLang] = useState<Language>(lang);
  const [callSeconds, setCallSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [callInput, setCallInput] = useState('');
  const [callMicHint, setCallMicHint] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isTranscribingVoice, setIsTranscribingVoice] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [callTurns, setCallTurns] = useState<CallTurn[]>([]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) =>
            m && isLegacyFemaleAssistantName(m.assistantName)
              ? { ...m, assistantName: activePersona.name[lang] }
              : m
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return [buildWelcomeMessage(lang, data.profile.cvPdfUrl, activePersona)];
  });

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const callLogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const callActiveRef = useRef(false);
  const callPhaseRef = useRef<CallPhase>('connecting');
  const micMutedRef = useRef(false);
  const speakerMutedRef = useRef(false);
  const callLangRef = useRef<Language>(lang);
  const callTimerRef = useRef<number | null>(null);
  const connectTimerRef = useRef<number | null>(null);
  const speechTimeoutRef = useRef<number | null>(null);
  const recognitionRestartTimerRef = useRef<number | null>(null);
  const speechSessionIdRef = useRef(0);
  const speechErrorCountRef = useRef(0);
  const triedAltBnLocaleRef = useRef(false);
  const interimTextRef = useRef('');
  const submittedInterimRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedAudioRef = useRef<HTMLAudioElement | null>(null);
  const sfxAudioCtxRef = useRef<AudioContext | null>(null);
  const activePcmSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const pcmAbortRef = useRef<AbortController | null>(null);
  const pendingAudioRef = useRef<{ text: string; lang: Language } | null>(null);
  const ttsClientCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightTtsRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const streamDisabledRef = useRef(false);
  const audioUnlockedRef = useRef(false);
  const ttsSeqRef = useRef(0);
  const callTurnSeqRef = useRef(0);
  const callAbortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const prewarmedGreetingKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    callActiveRef.current = callActive;
  }, [callActive]);

  useEffect(() => {
    callPhaseRef.current = callPhase;
  }, [callPhase]);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    speakerMutedRef.current = speakerMuted;
  }, [speakerMuted]);

  useEffect(() => {
    callLangRef.current = callLang;
  }, [callLang]);

  useEffect(() => {
    setActiveReplyLang(lang);
    if (!callActiveRef.current) {
      setCallLang(lang);
      callLangRef.current = lang;
    }
  }, [lang]);

  useEffect(() => {
    try {
      sessionStorage.setItem(PERSONA_STEP_KEY, String(personaStep));
    } catch {
      // Ignore storage write errors
    }
  }, [personaStep]);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_CUSTOM_ASSISTANTS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (isStaticHostingRuntime()) {
      setGeminiConfigured(false);
      return;
    }
    let active = true;
    fetch('/api/health')
      .then((res) =>
        res.ok
          ? parseJsonResponseSafe<{ geminiConfigured?: boolean }>(res)
          : null
      )
      .then((json) => {
        if (active) {
          setGeminiConfigured(Boolean(json?.geminiConfigured));
        }
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const welcome = buildWelcomeMessage(lang, data.profile.cvPdfUrl, activePersona);
    setMessages((prev) => {
      if (prev.length === 0) return [welcome];
      if (prev[0]?.id === 'welcome') {
        return [
          { ...welcome, timestamp: prev[0].timestamp || welcome.timestamp },
          ...prev.slice(1),
        ];
      }
      return prev;
    });
  }, [lang, data.profile.cvPdfUrl, activePersona]);

  useEffect(() => {
    try {
      const toStore = messages.filter((m) => !m.isError).slice(-20);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore storage write errors
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isSending, isStreaming]);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !geminiConfigured || isStaticHostingRuntime()) return;
    const greeting = buildVoiceCallGreeting(lang, activePersona.name[lang]);
    const key = `${lang}:phone:${activePersona.id}:${greeting}`;
    if (prewarmedGreetingKeysRef.current.has(key)) return;
    prewarmedGreetingKeysRef.current.add(key);
    void fetchTtsAudioDataUrl(greeting, lang, 'phone');
  }, [isOpen, geminiConfigured, lang, activePersona]);

  useEffect(() => {
    if (callLogRef.current) {
      if (callTurns.length <= 1) {
        callLogRef.current.scrollTop = 0;
      } else {
        callLogRef.current.scrollTop = callLogRef.current.scrollHeight;
      }
    }
  }, [callTurns, callPhase, callActive]);

  const getSharedSfxContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    try {
      if (!sfxAudioCtxRef.current || sfxAudioCtxRef.current.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        sfxAudioCtxRef.current = new AudioCtx();
      }
      if (sfxAudioCtxRef.current.state === 'suspended') {
        void sfxAudioCtxRef.current.resume().catch(() => {});
      }
      return sfxAudioCtxRef.current;
    } catch {
      return null;
    }
  };

  const primeAudioElement = (): HTMLAudioElement | null => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    getSharedSfxContext();
    if (!unlockedAudioRef.current) {
      unlockedAudioRef.current = new Audio();
      unlockedAudioRef.current.preload = 'auto';
    }
    if (!audioUnlockedRef.current && !activeAudioRef.current) {
      try {
        const audio = unlockedAudioRef.current;
        audio.muted = false;
        audio.volume = 1;
        audio.src = SILENT_WAV_DATA_URI;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            audioUnlockedRef.current = true;
          }).catch(() => {
            // Will retry on next interaction or use AudioContext decodeAudioData
          });
        } else {
          audioUnlockedRef.current = true;
        }
      } catch {
        // Ignore gesture unlock errors
      }
    }
    return unlockedAudioRef.current;
  };

  const stopActiveSpeech = () => {
    ttsSeqRef.current += 1;
    pcmAbortRef.current?.abort();
    pcmAbortRef.current = null;
    if (speechTimeoutRef.current) {
      window.clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    for (const src of activePcmSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped Web Audio buffer
      }
    }
    activePcmSourcesRef.current = [];
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.onended = null;
        activeAudioRef.current.onerror = null;
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {
        // Ignore audio cleanup errors
      }
      activeAudioRef.current = null;
    }
    setSpeakingMsgId(null);
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore speechSynthesis errors
    }
  };

  const stopVoiceRecognition = () => {
    speechSessionIdRef.current += 1;
    interimTextRef.current = '';
    setInterimTranscript('');
    if (recognitionRestartTimerRef.current) {
      window.clearTimeout(recognitionRestartTimerRef.current);
      recognitionRestartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
  };

  const stopManualRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore recorder stop errors
      }
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setIsRecordingVoice(false);
  };

  const cleanupCallResources = () => {
    callActiveRef.current = false;
    callTurnSeqRef.current += 1;
    callAbortRef.current?.abort();
    callAbortRef.current = null;
    if (callTimerRef.current) {
      window.clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (connectTimerRef.current) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
    stopActiveSpeech();
    stopVoiceRecognition();
    stopManualRecording();
  };

  useEffect(() => {
    return () => {
      cleanupCallResources();
    };
  }, []);

  const quickTopics =
    lang === 'bn'
      ? [
          'সিভি চাই',
          'ইন্টারভিউ সিডিউল',
          'দক্ষতা সম্পর্কে',
          'যোগাযোগ তথ্য',
        ]
      : [
          'Request CV',
          'Schedule Interview',
          'Ask About Skills',
          'Contact Details',
        ];

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    }
  };

  const handleResetChat = () => {
    abortRef.current?.abort();
    setIsSending(false);
    setIsStreaming(false);
    const nextStep = personaStep + 1;
    setPersonaStep(nextStep);
    const nextPersona = getAssistantPersonaByStep(nextStep, effectivePersonas);
    const fresh = [buildWelcomeMessage(lang, data.profile.cvPdfUrl, nextPersona)];
    setMessages(fresh);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
    inputRef.current?.focus();
  };

  const startVoiceRecognition = (localeOverride?: string) => {
    if (!callActiveRef.current || micMutedRef.current) return;
    stopVoiceRecognition();
    const mySessionId = speechSessionIdRef.current;

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        maxAlternatives: number;
        onresult:
          | ((e: {
              results: ArrayLike<
                ArrayLike<{ transcript: string }> & { isFinal?: boolean }
              >;
            }) => void)
          | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        maxAlternatives: number;
        onresult:
          | ((e: {
              results: ArrayLike<
                ArrayLike<{ transcript: string }> & { isFinal?: boolean }
              >;
            }) => void)
          | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
    };

    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setCallPhase('listening');
      callPhaseRef.current = 'listening';
      setCallMicHint(
        callLangRef.current === 'bn'
          ? 'লাইভ ভয়েস রেকর্ড করতে মাইক বাটনে ট্যাপ করুন অথবা নিচে লিখে পাঠান।'
          : 'Tap the Mic Record button below or type to talk live.'
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      const targetLocale =
        localeOverride || (callLangRef.current === 'bn' ? 'bn-BD' : 'en-US');
      recognition.lang = targetLocale;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      interimTextRef.current = '';
      submittedInterimRef.current = false;

      recognition.onresult = (event) => {
        if (mySessionId !== speechSessionIdRef.current || !callActiveRef.current) return;
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res?.[0]?.transcript?.trim() || '';
          if (!text) continue;
          if (res.isFinal) {
            finalText += `${finalText ? ' ' : ''}${text}`;
          } else {
            interimText += `${interimText ? ' ' : ''}${text}`;
          }
        }

        if (interimText) {
          interimTextRef.current = interimText;
          setInterimTranscript(interimText);
        }

        if (finalText) {
          submittedInterimRef.current = true;
          interimTextRef.current = '';
          setInterimTranscript('');
          speechErrorCountRef.current = 0;
          setCallMicHint(null);
          void submitVoiceCallQuery(finalText);
        }
      };

      recognition.onerror = (event) => {
        if (mySessionId !== speechSessionIdRef.current) return;
        const code = event?.error || '';
        if (code === 'aborted') return;

        if (
          code === 'language-not-supported' &&
          targetLocale === 'bn-BD' &&
          !triedAltBnLocaleRef.current
        ) {
          triedAltBnLocaleRef.current = true;
          recognitionRestartTimerRef.current = window.setTimeout(() => {
            if (
              mySessionId === speechSessionIdRef.current &&
              callActiveRef.current &&
              !micMutedRef.current
            ) {
              startVoiceRecognition('bn-IN');
            }
          }, 150);
          return;
        }

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          speechErrorCountRef.current = 99;
          setCallMicHint(
            callLangRef.current === 'bn'
              ? 'মাইক অনুমতি না থাকায় নিচের টপিকে ট্যাপ করুন বা লিখে পাঠান—উত্তর মুখে বলে শোনানো হবে।'
              : 'Mic access unavailable—tap a quick topic or type below for instant voice replies.'
          );
          return;
        }

        if (code === 'network' || code === 'audio-capture') {
          speechErrorCountRef.current += 1;
          if (speechErrorCountRef.current >= 3) {
            setCallMicHint(
              callLangRef.current === 'bn'
                ? 'মাইক সিগন্যাল দুর্বল—নিচের রেকর্ড বাটনে ট্যাপ করে কথা বলুন বা লিখে পাঠান।'
                : 'Mic connection unstable—use the Record button or type below.'
            );
          }
          return;
        }

        if (code === 'language-not-supported') {
          speechErrorCountRef.current = 99;
          setCallMicHint(
            callLangRef.current === 'bn'
              ? 'পাশের রেকর্ড বাটনে ট্যাপ করে বাংলায় কথা বলুন বা লিখে পাঠান।'
              : 'Tap the Record button next to Send or type below.'
          );
          return;
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        if (mySessionId !== speechSessionIdRef.current) return;

        // If mobile Chrome ended before marking isFinal, submit the captured spoken phrase
        const leftover = interimTextRef.current.trim();
        interimTextRef.current = '';
        setInterimTranscript('');
        if (
          !submittedInterimRef.current &&
          leftover.length >= 2 &&
          callActiveRef.current &&
          callPhaseRef.current === 'listening'
        ) {
          submittedInterimRef.current = true;
          speechErrorCountRef.current = 0;
          setCallMicHint(null);
          void submitVoiceCallQuery(leftover);
          return;
        }

        // Keep listening continuously on pauses/silences unless muted or mic denied
        if (
          callActiveRef.current &&
          !micMutedRef.current &&
          callPhaseRef.current === 'listening' &&
          speechErrorCountRef.current < 3
        ) {
          recognitionRestartTimerRef.current = window.setTimeout(() => {
            if (
              mySessionId === speechSessionIdRef.current &&
              callActiveRef.current &&
              !micMutedRef.current &&
              callPhaseRef.current === 'listening'
            ) {
              startVoiceRecognition(targetLocale);
            }
          }, 260);
        }
      };

      recognitionRef.current = recognition;
      setCallPhase('listening');
      callPhaseRef.current = 'listening';
      recognition.start();
    } catch {
      setCallPhase('listening');
      callPhaseRef.current = 'listening';
    }
  };

  const finishSpeakingTurn = () => {
    if (!callActiveRef.current) return;
    if (micMutedRef.current) {
      setCallPhase('listening');
      callPhaseRef.current = 'listening';
    } else {
      speechErrorCountRef.current = 0;
      setCallPhase('listening');
      callPhaseRef.current = 'listening';
      // 280ms echo-guard window so speaker tail never feeds back into the microphone
      if (recognitionRestartTimerRef.current) {
        window.clearTimeout(recognitionRestartTimerRef.current);
      }
      recognitionRestartTimerRef.current = window.setTimeout(() => {
        if (
          callActiveRef.current &&
          !micMutedRef.current &&
          callPhaseRef.current === 'listening'
        ) {
          startVoiceRecognition();
        }
      }, 280);
    }
  };

  const speakViaBrowserSpeech = (
    spokenText: string,
    targetLang: Language,
    options?: { allowOutsideCall?: boolean; onDone?: () => void }
  ) => {
    const allowOutsideCall = Boolean(options?.allowOutsideCall);
    const notifyDone = () => {
      if (options?.onDone) {
        options.onDone();
      } else {
        finishSpeakingTurn();
      }
    };

    if ((!allowOutsideCall && !callActiveRef.current) || speakerMutedRef.current) {
      notifyDone();
      return;
    }

    if (typeof window === 'undefined') {
      notifyDone();
      return;
    }

    if (!window.speechSynthesis) {
      if (!allowOutsideCall) {
        setCallMicHint(
          targetLang === 'bn'
            ? 'এই ব্রাউজারে বাংলা ভয়েস সাপোর্ট নেই—নিচে উত্তরটি পড়ুন।'
            : 'Voice playback is unavailable in this browser—please read the reply on screen.'
        );
      }
      speechTimeoutRef.current = window.setTimeout(notifyDone, 700);
      return;
    }

    const executeSpeak = (voices: SpeechSynthesisVoice[]) => {
      if ((!allowOutsideCall && !callActiveRef.current) || speakerMutedRef.current) {
        notifyDone();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume?.();

        const langPrefix = targetLang === 'bn' ? 'bn' : 'en';
        const matchingVoices = voices.filter((v) => {
          const vl = (v.lang || '').toLowerCase().replace('_', '-');
          if (vl.startsWith(langPrefix)) return true;
          if (targetLang === 'bn' && /bangla|bengali|বাংলা/i.test(v.name || '')) {
            return true;
          }
          return false;
        });

        // Only warn if voices loaded and truly zero Bengali voice exists; still attempt bn-BD utterance so mobile OS TTS engines can resolve it
        if (targetLang === 'bn' && voices.length > 0 && matchingVoices.length === 0 && !allowOutsideCall) {
          setCallMicHint(
            'ডিভাইসে বাংলা ভয়েস প্যাক না থাকলে সিস্টেম সেটিংস থেকে Bengali (Bangladesh) ডাউনলোড করুন।'
          );
        }

        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.lang =
          targetLang === 'bn'
            ? matchingVoices[0]?.lang || 'bn-BD'
            : matchingVoices[0]?.lang || 'en-US';

        const explicitMaleVoice = matchingVoices.find(
          (v) =>
            MALE_BROWSER_VOICE_RE.test(v.name) &&
            !FEMALE_BROWSER_VOICE_RE.test(v.name)
        );
        const nonFemaleVoice = matchingVoices.find(
          (v) => !FEMALE_BROWSER_VOICE_RE.test(v.name)
        );
        const preferredVoice =
          explicitMaleVoice || nonFemaleVoice || matchingVoices[0];

        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        const isExplicitMale =
          Boolean(preferredVoice) &&
          MALE_BROWSER_VOICE_RE.test(preferredVoice!.name) &&
          !FEMALE_BROWSER_VOICE_RE.test(preferredVoice!.name);
        // Slightly lower pitch when OS lacks an explicit male Bengali voice so fallback never sounds female
        utterance.rate =
          targetLang === 'bn' ? (isExplicitMale ? 0.94 : 0.92) : isExplicitMale ? 1.0 : 0.98;
        utterance.pitch = isExplicitMale ? 0.96 : targetLang === 'bn' ? 0.78 : 0.8;

        let resolved = false;
        const done = () => {
          if (resolved) return;
          resolved = true;
          if (speechTimeoutRef.current) {
            window.clearTimeout(speechTimeoutRef.current);
            speechTimeoutRef.current = null;
          }
          notifyDone();
        };

        utterance.onend = done;
        utterance.onerror = done;

        const estimatedMs = Math.min(Math.max(spokenText.length * 80, 2600), 16000);
        speechTimeoutRef.current = window.setTimeout(done, estimatedMs);

        // Chrome/Android silently drops utterances called synchronously right after cancel()
        window.setTimeout(() => {
          if ((!allowOutsideCall && !callActiveRef.current) || speakerMutedRef.current) {
            done();
            return;
          }
          try {
            window.speechSynthesis.resume?.();
            window.speechSynthesis.speak(utterance);
          } catch {
            done();
          }
        }, 60);
      } catch {
        notifyDone();
      }
    };

    try {
      const initialVoices = window.speechSynthesis.getVoices();
      if (initialVoices.length > 0) {
        executeSpeak(initialVoices);
        return;
      }

      let settled = false;
      const finishWait = () => {
        if (settled) return;
        settled = true;
        window.speechSynthesis.removeEventListener?.('voiceschanged', finishWait);
        executeSpeak(window.speechSynthesis.getVoices());
      };

      window.speechSynthesis.addEventListener?.('voiceschanged', finishWait);
      window.setTimeout(finishWait, 1000);
    } catch {
      notifyDone();
    }
  };

  const fetchTtsAudioDataUrl = async (
    spokenText: string,
    targetLang: Language,
    callStyle: 'phone' | 'clean' = 'phone'
  ): Promise<string | null> => {
    const clean = preparePhoneSpeechText(spokenText, targetLang).slice(0, 600);
    if (!clean) return null;

    const cacheKey = `${targetLang}:${callStyle}:${activePersona.id}:${activePersona.voiceGender}:${clean}`;
    const cached = ttsClientCacheRef.current.get(cacheKey);
    if (cached) return cached;

    if (isStaticHostingRuntime() || geminiConfigured === false) return null;

    const existing = inFlightTtsRef.current.get(cacheKey);
    if (existing) return existing;

    const pendingPromise = (async (): Promise<string | null> => {
      const controller = new AbortController();
      const ttsTimer = window.setTimeout(() => controller.abort(), targetLang === 'bn' ? 13500 : 11000);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text: clean,
            lang: targetLang,
            callStyle,
            assistantId: activePersona.id,
            voiceGender: activePersona.voiceGender,
          }),
        });
        window.clearTimeout(ttsTimer);
        if (!res.ok) return null;
        const json = await parseJsonResponseSafe<{
          audioBase64?: string;
          mimeType?: string;
        }>(res);
        if (json?.audioBase64) {
          const dataUrl = `data:${json.mimeType || 'audio/wav'};base64,${json.audioBase64}`;
          if (ttsClientCacheRef.current.size >= 40) {
            const oldest = ttsClientCacheRef.current.keys().next().value;
            if (oldest) ttsClientCacheRef.current.delete(oldest);
          }
          ttsClientCacheRef.current.set(cacheKey, dataUrl);
          return dataUrl;
        }
      } catch {
        window.clearTimeout(ttsTimer);
      }
      return null;
    })();

    inFlightTtsRef.current.set(cacheKey, pendingPromise);
    try {
      return await pendingPromise;
    } finally {
      inFlightTtsRef.current.delete(cacheKey);
    }
  };

  const playStreamingTtsPcm = async (
    spokenText: string,
    targetLang: Language,
    callStyle: 'phone' | 'clean',
    mySpeechSeq: number,
    onDone: () => void
  ): Promise<boolean> => {
    const clean = preparePhoneSpeechText(spokenText, targetLang).slice(0, 600);
    if (!clean) return false;

    const cacheKey = `${targetLang}:${callStyle}:${activePersona.id}:${activePersona.voiceGender}:${clean}`;
    // If complete audio is already cached/in-flight on client or stream returned 204/404, use /api/tts directly
    if (
      isStaticHostingRuntime() ||
      geminiConfigured === false ||
      streamDisabledRef.current ||
      ttsClientCacheRef.current.has(cacheKey) ||
      inFlightTtsRef.current.has(cacheKey)
    ) {
      return false;
    }

    const ctx = getSharedSfxContext();
    if (!ctx) return false;

    const controller = new AbortController();
    pcmAbortRef.current = controller;
    let firstByteTimer: number | null = window.setTimeout(
      () => {
        controller.abort();
      },
      targetLang === 'bn' ? 3900 : 3200
    );

    try {
      const res = await fetch('/api/tts/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text: clean,
          lang: targetLang,
          callStyle,
          assistantId: activePersona.id,
          voiceGender: activePersona.voiceGender,
        }),
      });
      if (firstByteTimer) {
        window.clearTimeout(firstByteTimer);
        firstByteTimer = null;
      }

      if (!res.ok || res.status === 204 || !res.body) {
        // Only disable streaming permanently when the endpoint itself is missing (404)
        if (res.status === 404) {
          streamDisabledRef.current = true;
        }
        return false;
      }
      if (mySpeechSeq !== ttsSeqRef.current) return true;

      if (ctx.state === 'suspended') {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((r) => setTimeout(r, 120)),
        ]);
      }
      if (ctx.state === 'suspended') {
        controller.abort();
        return false;
      }

      const reader = res.body.getReader();
      let leftoverByte: number | null = null;
      // Generous 100ms initial jitter buffer so Bengali syllables flow smoothly without gaps or clicks
      let nextStartTime = ctx.currentTime + 0.1;
      let receivedAnyAudio = false;
      let lastSource: AudioBufferSourceNode | null = null;
      const playbackRate = 1.0;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (mySpeechSeq !== ttsSeqRef.current) {
          controller.abort();
          return true;
        }
        if (!value || value.length === 0) continue;

        let combined: Uint8Array;
        if (leftoverByte !== null) {
          combined = new Uint8Array(value.length + 1);
          combined[0] = leftoverByte;
          combined.set(value, 1);
          leftoverByte = null;
        } else {
          combined = value;
        }

        if (combined.length % 2 === 1) {
          leftoverByte = combined[combined.length - 1];
          combined = combined.subarray(0, combined.length - 1);
        }
        if (combined.length < 2) continue;

        const sampleCount = combined.length / 2;
        const float32 = new Float32Array(sampleCount);
        const view = new DataView(combined.buffer, combined.byteOffset, combined.byteLength);
        for (let i = 0; i < sampleCount; i += 1) {
          float32[i] = view.getInt16(i * 2, true) / 32768;
        }

        const audioBuf = ctx.createBuffer(1, sampleCount, 24000);
        audioBuf.copyToChannel(float32, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuf;
        source.playbackRate.value = playbackRate;
        source.connect(ctx.destination);

        const startAt = Math.max(ctx.currentTime + 0.04, nextStartTime);
        source.start(startAt);
        nextStartTime = startAt + audioBuf.duration / playbackRate;

        receivedAnyAudio = true;
        lastSource = source;
        activePcmSourcesRef.current.push(source);
      }

      if (!receivedAnyAudio || !lastSource) {
        return false;
      }

      let finished = false;
      const finishOnce = () => {
        if (finished || mySpeechSeq !== ttsSeqRef.current) return;
        finished = true;
        if (speechTimeoutRef.current) {
          window.clearTimeout(speechTimeoutRef.current);
          speechTimeoutRef.current = null;
        }
        activePcmSourcesRef.current = [];
        onDone();
      };

      const remainingMs = Math.max(80, (nextStartTime - ctx.currentTime) * 1000 + 180);
      lastSource.onended = finishOnce;
      speechTimeoutRef.current = window.setTimeout(finishOnce, remainingMs);
      return true;
    } catch {
      return false;
    } finally {
      if (firstByteTimer) {
        window.clearTimeout(firstByteTimer);
      }
      if (pcmAbortRef.current === controller) {
        pcmAbortRef.current = null;
      }
    }
  };

  const applyNaturalPlaybackRate = (
    audio: HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean },
    targetLang: Language
  ) => {
    audio.preservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.playbackRate = 1.0;
  };

  const playDataUrlViaAudioContext = async (
    dataUrl: string,
    targetLang: Language,
    mySpeechSeq: number,
    onDone: () => void
  ): Promise<boolean> => {
    const ctx = getSharedSfxContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((r) => setTimeout(r, 220)),
        ]);
      }
      if (ctx.state === 'suspended') return false;

      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return false;
      const base64Part = dataUrl.slice(commaIdx + 1);
      const binary = atob(base64Part);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (mySpeechSeq !== ttsSeqRef.current) return true;

      const playbackRate = 1.0;
      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.playbackRate.value = playbackRate;
      source.connect(ctx.destination);

      let finished = false;
      const finishOnce = () => {
        if (finished || mySpeechSeq !== ttsSeqRef.current) return;
        finished = true;
        if (speechTimeoutRef.current) {
          window.clearTimeout(speechTimeoutRef.current);
          speechTimeoutRef.current = null;
        }
        activePcmSourcesRef.current = [];
        onDone();
      };

      activePcmSourcesRef.current.push(source);
      source.onended = finishOnce;
      source.start(ctx.currentTime + 0.01);
      const durationMs = Math.max(400, (decoded.duration / playbackRate) * 1000 + 220);
      speechTimeoutRef.current = window.setTimeout(finishOnce, durationMs);
      return true;
    } catch {
      return false;
    }
  };

  const playDataUrlWithFallback = async (
    dataUrl: string,
    targetLang: Language,
    mySpeechSeq: number,
    onDone: () => void
  ): Promise<'played' | 'blocked'> => {
    const audio = unlockedAudioRef.current || new Audio();
    audio.muted = false;
    audio.volume = 1;
    audio.src = dataUrl;
    applyNaturalPlaybackRate(audio, targetLang);
    activeAudioRef.current = audio;

    let handled = false;
    audio.onended = () => {
      if (handled) return;
      handled = true;
      if (activeAudioRef.current === audio) {
        activeAudioRef.current = null;
      }
      if (mySpeechSeq === ttsSeqRef.current) {
        onDone();
      }
    };
    audio.onerror = () => {
      if (handled) return;
      handled = true;
      if (activeAudioRef.current === audio) {
        activeAudioRef.current = null;
      }
      if (mySpeechSeq === ttsSeqRef.current) {
        void playDataUrlViaAudioContext(dataUrl, targetLang, mySpeechSeq, onDone).then((ok) => {
          if (!ok && mySpeechSeq === ttsSeqRef.current) {
            onDone();
          }
        });
      }
    };

    try {
      await audio.play();
      audioUnlockedRef.current = true;
      return 'played';
    } catch {
      if (activeAudioRef.current === audio) {
        activeAudioRef.current = null;
      }
      const playedViaWebAudio = await playDataUrlViaAudioContext(
        dataUrl,
        targetLang,
        mySpeechSeq,
        onDone
      );
      return playedViaWebAudio ? 'played' : 'blocked';
    }
  };

  const speakAssistantReply = async (rawText: string, targetLang: Language) => {
    if (!callActiveRef.current) return;
    const spoken = preparePhoneSpeechText(rawText, targetLang);
    if (!spoken) {
      finishSpeakingTurn();
      return;
    }

    if (speakerMutedRef.current) {
      finishSpeakingTurn();
      return;
    }

    stopVoiceRecognition();
    stopActiveSpeech();
    const mySpeechSeq = ttsSeqRef.current;
    setCallPhase('speaking');
    callPhaseRef.current = 'speaking';
    pendingAudioRef.current = null;
    setNeedsAudioUnlock(false);

    // Progressive low-latency PCM streaming when available (skipped automatically if cached/in-flight/204)
    const streamed = await playStreamingTtsPcm(spoken, targetLang, 'phone', mySpeechSeq, () => {
      if (mySpeechSeq === ttsSeqRef.current) {
        finishSpeakingTurn();
      }
    });
    if (streamed || !callActiveRef.current || mySpeechSeq !== ttsSeqRef.current) return;

    const dataUrl = await fetchTtsAudioDataUrl(spoken, targetLang, 'phone');
    if (!callActiveRef.current || mySpeechSeq !== ttsSeqRef.current) return;
    if (speakerMutedRef.current) {
      finishSpeakingTurn();
      return;
    }

    if (dataUrl) {
      const result = await playDataUrlWithFallback(dataUrl, targetLang, mySpeechSeq, () => {
        if (mySpeechSeq === ttsSeqRef.current) {
          finishSpeakingTurn();
        }
      });
      if (result === 'played') {
        return;
      }
      pendingAudioRef.current = { text: spoken, lang: targetLang };
      setNeedsAudioUnlock(true);
      finishSpeakingTurn();
      return;
    }

    speakViaBrowserSpeech(spoken, targetLang);
  };

  const speakChatMessage = async (msgId: string, rawText: string) => {
    if (speakingMsgId === msgId) {
      stopActiveSpeech();
      return;
    }
    stopActiveSpeech();
    primeAudioElement();
    const mySpeechSeq = ttsSeqRef.current;

    const targetLang = detectConversationLanguage(rawText, lang);
    const spoken = preparePhoneSpeechText(rawText, targetLang);
    if (!spoken) return;

    setSpeakingMsgId(msgId);
    const streamed = await playStreamingTtsPcm(spoken, targetLang, 'clean', mySpeechSeq, () => {
      setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
    });
    if (streamed || mySpeechSeq !== ttsSeqRef.current) return;

    const dataUrl = await fetchTtsAudioDataUrl(spoken, targetLang, 'clean');
    if (mySpeechSeq !== ttsSeqRef.current) return;

    if (dataUrl) {
      const result = await playDataUrlWithFallback(dataUrl, targetLang, mySpeechSeq, () => {
        setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
      });
      if (result === 'blocked') {
        setSpeakingMsgId(null);
      }
    } else {
      speakViaBrowserSpeech(spoken, targetLang, {
        allowOutsideCall: true,
        onDone: () => {
          setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
        },
      });
    }
  };

  const submitVoiceCallQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || !callActiveRef.current) return;

    callAbortRef.current?.abort();
    const turnSeq = ++callTurnSeqRef.current;

    primeAudioElement();
    stopActiveSpeech();
    stopVoiceRecognition();

    const replyLang = detectConversationLanguage(trimmed, callLangRef.current);
    setCallLang(replyLang);
    callLangRef.current = replyLang;
    setCallPhase('thinking');
    callPhaseRef.current = 'thinking';

    const assistantName = activePersona.name[replyLang];
    setCallTurns((prev) => [
      ...prev.slice(-8),
      {
        id: `c-u-${Date.now()}`,
        speaker: 'caller',
        name: replyLang === 'bn' ? 'আপনি' : 'You',
        text: trimmed,
      },
    ]);

    setMessages((prev) => [
      ...prev.filter((m) => !m.isError),
      {
        id: `u-call-${Date.now()}`,
        sender: 'user',
        text: `📞 ${trimmed}`,
        timestamp: formatMessageTime(),
      },
    ]);

    const fallback = generateHumanVoiceCallReply(
      trimmed,
      replyLang,
      data,
      assistantName
    );
    let finalReplyText = fallback.text;
    let finalActions = fallback.actions;

    // Direct verified topics respond immediately without delay.
    // Novel open questions hit Gemini /api/chat (gemini-3.1-flash-lite) cleanly.
    if (!fallback.directMatch && geminiConfigured) {
      const controller = new AbortController();
      callAbortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 2300);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            lang: replyLang,
            voiceMode: true,
            assistantName,
            history: buildChatHistoryPayload(messages),
            stream: false,
          }),
        });
        window.clearTimeout(timeoutId);

        if (res.ok) {
          const json = await parseJsonResponseSafe<{ reply?: string }>(res);
          if (json?.reply) {
            const voiceCandidate = formatReplyForHumanVoice(json.reply, replyLang);
            finalReplyText = enforceReplyLanguagePurity(
              voiceCandidate,
              replyLang,
              fallback.text
            );
            finalActions = extractSupportActions(trimmed, finalReplyText, replyLang, data);
          }
        } else if (res.status === 400 || res.status === 403 || res.status === 503) {
          setGeminiConfigured(false);
        }
      } catch {
        window.clearTimeout(timeoutId);
      } finally {
        if (callAbortRef.current === controller) {
          callAbortRef.current = null;
        }
      }
    }

    if (!callActiveRef.current || turnSeq !== callTurnSeqRef.current) return;

    const cleanDisplayText = stripMarkdownForSpeech(finalReplyText);
    setCallTurns((prev) => [
      ...prev.slice(-8),
      {
        id: `c-a-${Date.now()}`,
        speaker: 'assistant',
        name: assistantName,
        text: cleanDisplayText,
      },
    ]);

    setMessages((prev) => [
      ...prev,
      {
        id: `d-call-${Date.now() + 1}`,
        sender: 'desk',
        assistantName,
        timestamp: formatMessageTime(),
        text: finalReplyText,
        actions: finalActions,
      },
    ]);

    await speakAssistantReply(finalReplyText, replyLang);
  };

  const playCallPickupSound = () => {
    if (speakerMutedRef.current) return;
    const ctx = getSharedSfxContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore Web Audio errors
    }
  };

  const playCallHangupSound = () => {
    if (speakerMutedRef.current) return;
    const ctx = getSharedSfxContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.frequency.value = 425;
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore Web Audio errors
    }
  };

  const startLiveCall = () => {
    primeAudioElement();
    cleanupCallResources();
    setIsOpen(true);

    const initialCallLang = lang;
    const assistantName = activePersona.name[initialCallLang];
    const greeting = buildVoiceCallGreeting(initialCallLang, assistantName);

    // Pre-fetch greeting TTS immediately (deduplicated via inFlightTtsRef)
    void fetchTtsAudioDataUrl(greeting, initialCallLang, 'phone');

    setCallLang(initialCallLang);
    callLangRef.current = initialCallLang;
    setMicMuted(false);
    micMutedRef.current = false;
    setSpeakerMuted(false);
    speakerMutedRef.current = false;
    setNeedsAudioUnlock(false);
    pendingAudioRef.current = null;
    setCallMicHint(null);
    setInterimTranscript('');
    setCallSeconds(0);
    setCallPhase('connecting');
    callPhaseRef.current = 'connecting';
    setCallTurns([]);
    setCallActive(true);
    callActiveRef.current = true;

    playCallPickupSound();

    connectTimerRef.current = window.setTimeout(() => {
      if (!callActiveRef.current) return;

      callTimerRef.current = window.setInterval(() => {
        setCallSeconds((s) => s + 1);
      }, 1000);

      setCallTurns((prev) => [
        ...prev,
        {
          id: `c-greet-${Date.now()}`,
          speaker: 'assistant',
          name: assistantName,
          text: greeting,
        },
      ]);

      setMessages((prev) => [
        ...prev,
        {
          id: `d-call-greet-${Date.now()}`,
          sender: 'desk',
          assistantName,
          timestamp: formatMessageTime(),
          text: `📞 ${greeting}`,
        },
      ]);

      void speakAssistantReply(greeting, initialCallLang);
    }, 240);
  };

  const endLiveCall = () => {
    playCallHangupSound();
    cleanupCallResources();
    setCallActive(false);
    setCallPhase('listening');
    callPhaseRef.current = 'listening';
    setInterimTranscript('');
    setCallMicHint(null);
    triedAltBnLocaleRef.current = false;
    speechErrorCountRef.current = 0;
  };

  const toggleCallMicMute = () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    micMutedRef.current = nextMuted;
    if (nextMuted) {
      stopVoiceRecognition();
      stopManualRecording();
    } else if (callPhase === 'listening') {
      speechErrorCountRef.current = 0;
      startVoiceRecognition();
    }
  };

  const toggleCallSpeakerMute = () => {
    const nextMuted = !speakerMuted;
    setSpeakerMuted(nextMuted);
    speakerMutedRef.current = nextMuted;
    if (nextMuted) {
      stopActiveSpeech();
      if (callPhase === 'speaking') {
        finishSpeakingTurn();
      }
    }
  };

  const handleCallLanguageSwitch = (nextLang: Language) => {
    if (nextLang === callLang) return;
    primeAudioElement();
    setCallLang(nextLang);
    callLangRef.current = nextLang;
    triedAltBnLocaleRef.current = false;
    speechErrorCountRef.current = 0;
    setCallMicHint(null);
    stopActiveSpeech();
    stopVoiceRecognition();

    const assistantName = activePersona.name[nextLang];
    const switchText = buildCallLanguageSwitchedMessage(nextLang, assistantName);
    setCallTurns((prev) => [
      ...prev.slice(-8),
      {
        id: `c-lang-${Date.now()}`,
        speaker: 'assistant',
        name: assistantName,
        text: switchText,
      },
    ]);
    void speakAssistantReply(switchText, nextLang);
  };

  const toggleVoiceAudioRecord = async () => {
    if (isRecordingVoice) {
      stopManualRecording();
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setCallMicHint(
        callLangRef.current === 'bn'
          ? 'এই ব্রাউজারে অডিও রেকর্ডিং সাপোর্ট নেই—নিচে লিখে কথা বলুন।'
          : 'Audio recording unavailable on this browser—type below to talk live.'
      );
      return;
    }

    stopVoiceRecognition();
    stopActiveSpeech();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        mediaStreamRef.current = null;
        setIsRecordingVoice(false);

        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        recordedChunksRef.current = [];
        if (blob.size < 200 || !callActiveRef.current) return;

        if (isStaticHostingRuntime()) {
          setCallMicHint(
            callLangRef.current === 'bn'
              ? 'স্ট্যাটিক সাইটে ভয়েস ট্রান্সক্রিপশন উপলব্ধ নয়—নিচে বাংলায় লিখে বা দ্রুত টপিকে ট্যাপ করুন।'
              : 'Voice transcription is unavailable on static hosting—type below or tap a quick topic.'
          );
          return;
        }
        setIsTranscribingVoice(true);
        try {
          const base64DataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('read error'));
            reader.readAsDataURL(blob);
          });
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64DataUrl,
              mimeType: blob.type || 'audio/webm',
              lang: callLangRef.current,
            }),
          });
          const json = await parseJsonResponseSafe<{
            transcript?: string;
            fallback?: boolean;
          }>(res);
          const spokenText = json?.transcript?.trim();
          if (spokenText && callActiveRef.current) {
            setCallMicHint(null);
            await submitVoiceCallQuery(spokenText);
          } else if (json?.fallback && callActiveRef.current) {
            setCallMicHint(
              callLangRef.current === 'bn'
                ? 'ভয়েস ট্রান্সক্রিপশন ব্যস্ত আছে—নিচে বাংলায় লিখে বা দ্রুত টপিকে ট্যাপ করে কথা বলুন।'
                : 'Voice transcription busy—type below or tap a quick topic.'
            );
          } else if (callActiveRef.current) {
            setCallMicHint(
              callLangRef.current === 'bn'
                ? 'কথা স্পষ্ট বোঝা যায়নি—আবার চেষ্টা করুন বা লিখে পাঠান।'
                : 'Could not hear clearly—try again or type below.'
            );
          }
        } catch {
          if (callActiveRef.current) {
            setCallMicHint(
              callLangRef.current === 'bn'
                ? 'ভয়েস ট্রান্সক্রিপশন ব্যস্ত আছে—নিচে লিখে কথা বলুন।'
                : 'Voice transcription busy—type below to talk live.'
            );
          }
        } finally {
          setIsTranscribingVoice(false);
        }
      };

      recorder.start();
      setIsRecordingVoice(true);
      setCallMicHint(
        callLangRef.current === 'bn'
          ? 'বাংলায় বা ইংরেজিতে বলুন—শেষ হলে আবার লাল বাটনে ট্যাপ করুন।'
          : 'Speak in Bangla or English—tap the red button when finished.'
      );
    } catch {
      setCallMicHint(
        callLangRef.current === 'bn'
          ? 'মাইক্রোফোন অনুমতি পাওয়া যায়নি—ব্রাউজার পারমিশন দিন অথবা নিচে লিখুন।'
          : 'Microphone permission denied—allow mic access or type below.'
      );
    }
  };

  const handleCallInputSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!callInput.trim()) return;
    const text = callInput;
    setCallInput('');
    void submitVoiceCallQuery(text);
  };

  const sendQuery = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const replyLang = detectConversationLanguage(trimmed, lang);
    setActiveReplyLang(replyLang);

    const historySnapshot = buildChatHistoryPayload(
      isRetry ? messages.filter((m) => !m.isError) : messages
    );

    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: formatMessageTime(),
      };
      setMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
      setInput('');
    } else {
      setMessages((prev) => prev.filter((m) => !m.isError));
    }

    const userTurnCount = messages.filter((m) => m.sender === 'user').length + (isRetry ? 0 : 1);
    const turnStep = !isRetry && userTurnCount > 0 && userTurnCount % 3 === 0 ? personaStep + 1 : personaStep;
    if (turnStep !== personaStep) {
      setPersonaStep(turnStep);
    }
    const turnPersona = getAssistantPersonaByStep(turnStep, effectivePersonas);
    const turnAssistantName = turnPersona.name[replyLang];

    setIsSending(true);
    setIsStreaming(false);

    const instantFallback = generateInstantSupportReply(
      trimmed,
      replyLang,
      data,
      turnAssistantName
    );

    const appendInstantDeskReply = (replaceStreamingId?: string) => {
      setMessages((prev) => [
        ...(replaceStreamingId
          ? prev.filter((m) => m.id !== replaceStreamingId)
          : prev),
        {
          id: `d-${Date.now()}`,
          sender: 'desk',
          assistantName: turnAssistantName,
          timestamp: formatMessageTime(),
          text: instantFallback.text,
          actions: instantFallback.actions,
        },
      ]);
    };

    if (geminiConfigured && !instantFallback.directMatch) {
      const controller = new AbortController();
      abortRef.current = controller;
      const streamingId = `d-${Date.now()}`;
      let timedOutToInstant = false;
      let firstTokenReceived = false;

      const clearFirstTokenTimer = () => {
        window.clearTimeout(firstTokenTimer);
      };

      const firstTokenTimer = window.setTimeout(() => {
        if (!firstTokenReceived) {
          timedOutToInstant = true;
          controller.abort();
        }
      }, 4800);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            lang: replyLang,
            assistantName: turnAssistantName,
            history: historySnapshot,
            stream: true,
          }),
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();

        // Guard against proxy/CDN HTML (<!doctype html>) or temporary API errors:
        // silently resolve with verified bilingual profile desk knowledge
        if (
          !res.ok ||
          (!contentType.includes('text/event-stream') &&
            !contentType.includes('application/json'))
        ) {
          if (res.status === 400 || res.status === 403 || res.status === 503) {
            setGeminiConfigured(false);
          }
          clearFirstTokenTimer();
          appendInstantDeskReply();
          return;
        }

        if (contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let assembled = '';
          let addedBubble = false;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split('\n\n');
            buffer = events.pop() ?? '';

            for (const evt of events) {
              const line = evt
                .split('\n')
                .find((l) => l.startsWith('data:'));
              if (!line) continue;
              const rawPayload = line.slice(5).trim();
              if (!rawPayload) continue;

              let payload: { delta?: string; done?: boolean; reply?: string; error?: string };
              try {
                payload = JSON.parse(rawPayload);
              } catch {
                continue;
              }

              if (payload.error) {
                throw new Error(payload.error);
              }

              if (payload.delta) {
                if (!firstTokenReceived) {
                  firstTokenReceived = true;
                  clearFirstTokenTimer();
                }
                assembled += payload.delta;
                if (replyLang === 'en' && CONTAINS_BANGLA_SCRIPT_REGEX.test(assembled)) {
                  continue;
                }
                setIsStreaming(true);
                if (!addedBubble) {
                  addedBubble = true;
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: streamingId,
                      sender: 'desk',
                      assistantName: turnAssistantName,
                      timestamp: formatMessageTime(),
                      text: assembled,
                    },
                  ]);
                } else {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === streamingId ? { ...m, text: assembled } : m
                    )
                  );
                }
              }

              if (payload.done && payload.reply) {
                firstTokenReceived = true;
                clearFirstTokenTimer();
                assembled = payload.reply;
              }
            }
          }

          clearFirstTokenTimer();
          const finalReply = enforceReplyLanguagePurity(
            assembled,
            replyLang,
            instantFallback.text
          );
          if (!finalReply) {
            appendInstantDeskReply(streamingId);
            return;
          }

          const actions = extractSupportActions(trimmed, finalReply, replyLang, data);
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === streamingId);
            if (!exists) {
              return [
                ...prev,
                {
                  id: streamingId,
                  sender: 'desk',
                  assistantName: turnAssistantName,
                  timestamp: formatMessageTime(),
                  text: finalReply,
                  actions,
                },
              ];
            }
            return prev.map((m) =>
              m.id === streamingId ? { ...m, text: finalReply, actions } : m
            );
          });
          return;
        }

        const json = await parseJsonResponseSafe<{ reply?: string }>(res);
        clearFirstTokenTimer();
        if (json?.reply) {
          firstTokenReceived = true;
          const cleanJsonReply = enforceReplyLanguagePurity(
            json.reply,
            replyLang,
            instantFallback.text
          );
          const actions = extractSupportActions(trimmed, cleanJsonReply, replyLang, data);
          setMessages((prev) => [
            ...prev,
            {
              id: streamingId,
              sender: 'desk',
              assistantName: turnAssistantName,
              timestamp: formatMessageTime(),
              text: cleanJsonReply,
              actions,
            },
          ]);
          return;
        }

        appendInstantDeskReply(streamingId);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' && !timedOutToInstant) {
          return;
        }
        appendInstantDeskReply(streamingId);
      } finally {
        clearFirstTokenTimer();
        setIsSending(false);
        setIsStreaming(false);
        abortRef.current = null;
      }
      return;
    }

    // Immediate, natural bilingual support desk response
    await new Promise((r) => setTimeout(r, 45));
    appendInstantDeskReply();
    setIsSending(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuery(input);
  };

  const transcriptWhatsAppUrl = buildWhatsAppUrl(
    data.contact.whatsappPrimary,
    buildChatTranscriptSummary(messages, lang)
  );

  return (
    <div
      className={`no-print fixed z-50 ${
        isOpen
          ? 'inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:inset-auto sm:bottom-6 sm:right-6'
          : 'hidden sm:block sm:bottom-6 sm:right-6'
      }`}
    >
      <AnimatePresence mode="wait">
        {!isOpen ? (
          <motion.button
            key="chat-trigger"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.16 }}
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={
              lang === 'bn'
                ? `${LIVE_CHAT_BRAND_NAME} — ২৪/৭ লাইভ চ্যাট খুলুন`
                : `Open ${LIVE_CHAT_BRAND_NAME} 24/7 Chat`
            }
            className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#0B0D12] text-[#E5C158] shadow-[0_14px_34px_-8px_rgba(11,13,18,0.65)] transition-colors duration-150 hover:border-[#E5C158] hover:bg-[#161B26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] sm:h-auto sm:w-auto sm:gap-2 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm sm:font-semibold dark:border-[#E5C158]/70 dark:bg-gradient-to-r dark:from-[#D4AF37] dark:to-[#B8862D] dark:text-[#07090D] dark:hover:from-[#E5C158] dark:hover:to-[#C9A24D]"
          >
            <MessageCircle className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">
              {LIVE_CHAT_BRAND_NAME}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label={LIVE_CHAT_BRAND_NAME}
            className="flex h-[min(86dvh,640px)] w-full flex-col overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-2xl sm:h-[min(590px,calc(100dvh-5rem))] sm:w-[440px] 2xl:h-[min(650px,calc(100dvh-6rem))] 2xl:w-[464px] dark:border-[#242A36] dark:bg-[#090B10]"
          >
            {/* Ibrahim's Instant Desk Header with 24/7 Representative Support & Live Call Button */}
            <div className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#9E7322] via-[#F3D88B] to-[#9E7322]" />
            <div className="border-b border-[#1E232E] bg-[#080A0F] px-2.5 py-2.5 text-white sm:px-4 sm:py-3">
              <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                  <div className="relative shrink-0">
                    <img
                      src={resolvedPortraitUrl}
                      alt={data.profile.name[lang]}
                      className="h-8 w-8 rounded-full border border-[#D4AF37]/50 object-cover object-top sm:h-9 sm:w-9"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-editorial text-[13px] leading-snug font-bold tracking-tight text-white sm:text-sm">
                      {LIVE_CHAT_BRAND_NAME}
                    </h3>
                    <p className="text-[10px] leading-tight text-[#E5C158] sm:text-[10.5px]">
                      {(callActive ? callLang : lang) === 'bn'
                        ? '২৪/৭ প্রতিনিধি সাপোর্ট · দ্রুত উত্তর'
                        : '24/7 Representative Support · Fast Replies'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {callActive ? (
                    <button
                      type="button"
                      onClick={endLiveCall}
                      aria-label={callLang === 'bn' ? 'কল কাটুন' : 'End live call'}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-red-600 px-2 text-[10.5px] font-semibold text-white transition-colors hover:bg-red-500 sm:h-8 sm:px-2.5 sm:text-[11px]"
                    >
                      <PhoneOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{callLang === 'bn' ? 'কল কাটুন' : 'End'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startLiveCall()}
                      aria-label={
                        lang === 'bn'
                          ? '২৪/৭ লাইভ কল শুরু করুন'
                          : 'Start 24/7 Live Voice Call'
                      }
                      title={
                        lang === 'bn'
                          ? '২৪/৭ লাইভ ভয়েস কল'
                          : '24/7 Live Voice Call'
                      }
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-1.5 text-[10.5px] font-semibold text-white shadow-sm transition-colors hover:bg-emerald-500 sm:h-8 sm:px-2.5 sm:text-[11px]"
                    >
                      <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? '২৪/৭ কল' : '24/7 Call'}</span>
                    </button>
                  )}

                  <a
                    href={transcriptWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={
                      lang === 'bn'
                        ? 'পুরো চ্যাট হোয়াটসঅ্যাপে পাঠান'
                        : 'Send chat to WhatsApp'
                    }
                    title={lang === 'bn' ? 'হোয়াটসঅ্যাপে পাঠান' : 'Send to WhatsApp'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#242A36] bg-[#121620] text-emerald-400 transition-colors hover:border-emerald-500/50 hover:bg-[#1B2230] hover:text-emerald-300 sm:h-8 sm:w-8"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  {!callActive && messages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleResetChat}
                      aria-label={lang === 'bn' ? 'চ্যাট রিসেট করুন' : 'Clear conversation'}
                      title={lang === 'bn' ? 'নতুন চ্যাট' : 'Clear chat'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#989389] transition-colors hover:bg-[#1B2130] hover:text-white sm:h-8 sm:w-8"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (callActive) endLiveCall();
                      setIsOpen(false);
                    }}
                    aria-label={lang === 'bn' ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#989389] transition-colors hover:bg-[#1B2130] hover:text-white sm:h-8 sm:w-8"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {callActive ? (
              <div
                aria-label={
                  callLang === 'bn' ? '২৪/৭ লাইভ ভয়েস কল' : '24/7 Live Voice Call'
                }
                className="flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-b from-[#080A0F] via-[#0E121B] to-[#080A0F] text-white"
              >
                {/* Live Call Status + Language Toggle */}
                <div className="flex items-center justify-between border-b border-[#1E232E] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        callPhase === 'connecting'
                          ? 'animate-ping bg-[#E5C158]'
                          : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                      }`}
                    />
                    <span className="font-mono font-medium text-emerald-300">
                      {callPhase === 'connecting'
                        ? callLang === 'bn'
                          ? 'সংযোগ হচ্ছে...'
                          : 'Connecting...'
                        : `${callLang === 'bn' ? 'সংযুক্ত' : 'Live'} · ${formatCallDuration(callSeconds)}`}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label={
                      callLang === 'bn' ? 'কলের ভাষা' : 'Voice Call Language'
                    }
                    className="inline-flex rounded-lg border border-[#242A36] bg-[#121620] p-0.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => handleCallLanguageSwitch('bn')}
                      className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                        callLang === 'bn'
                          ? 'bg-emerald-600 text-white'
                          : 'text-[#A39F96] hover:text-white'
                      }`}
                    >
                      বাংলা
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCallLanguageSwitch('en')}
                      className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                        callLang === 'en'
                          ? 'bg-emerald-600 text-white'
                          : 'text-[#A39F96] hover:text-white'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                {/* Center Caller Avatar & Live Audio Wave */}
                <div className="flex shrink-0 flex-col items-center px-4 pt-2 pb-1.5 text-center">
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    {callPhase === 'speaking' && (
                      <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/25" />
                    )}
                    {callPhase === 'listening' && !micMuted && (
                      <span className="absolute inset-0 animate-pulse rounded-full ring-4 ring-[#D4AF37]/35" />
                    )}
                    <img
                      src={resolvedPortraitUrl}
                      alt={activePersona.name[callLang]}
                      className="relative h-12 w-12 rounded-full border-2 border-[#D4AF37]/75 object-cover object-top shadow-lg"
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-center gap-2">
                    <h4 className="font-editorial text-sm font-bold text-white sm:text-base">
                      {activePersona.name[callLang]}
                    </h4>
                  </div>

                  {/* Live Voice Equalizer HUD */}
                  <div
                    data-testid="call-audio-equalizer"
                    aria-hidden="true"
                    className="mt-1.5 flex h-5 items-center justify-center gap-1"
                  >
                    {[0, 1, 2, 3, 4].map((barIdx) => {
                      const heights =
                        callPhase === 'speaking'
                          ? [0.35, 0.95, 0.45, 1, 0.4]
                          : callPhase === 'thinking'
                            ? [0.35, 0.6, 0.35]
                            : callPhase === 'listening' && !micMuted
                              ? [0.25, 0.55, 0.3, 0.6, 0.25]
                              : [0.22, 0.22];
                      return (
                        <motion.span
                          key={barIdx}
                          className={`block h-4 w-1 origin-center rounded-full ${
                            callPhase === 'speaking'
                              ? 'bg-emerald-400'
                              : callPhase === 'thinking'
                                ? 'bg-[#E5C158]'
                                : callPhase === 'listening' && !micMuted
                                  ? 'bg-[#D4AF37]/85'
                                  : 'bg-[#424959]'
                          }`}
                          animate={{ scaleY: heights }}
                          transition={{
                            duration: callPhase === 'speaking' ? 0.52 : 0.9,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            delay: barIdx * 0.09,
                            ease: 'easeInOut',
                          }}
                        />
                      );
                    })}
                  </div>

                  <p className="mt-1 text-xs text-[#A39F96]">
                    {callPhase === 'connecting'
                      ? callLang === 'bn'
                        ? 'কল রিসিভ করা হচ্ছে...'
                        : 'Picking up your 24/7 call...'
                      : callPhase === 'speaking'
                        ? callLang === 'bn'
                          ? 'কথা বলছেন...'
                          : 'Speaking now...'
                        : callPhase === 'thinking'
                          ? callLang === 'bn'
                            ? 'উত্তর তৈরি হচ্ছে...'
                            : 'Preparing response...'
                          : micMuted
                            ? callLang === 'bn'
                              ? 'মাইক্রোফোন মিউট — লিখুন বা আনমিউট করুন'
                              : 'Mic muted — unmute or type below'
                            : callLang === 'bn'
                              ? 'শুনছি, বাংলা বা ইংরেজিতে বলুন...'
                              : 'Listening — speak in English or Bangla...'}
                  </p>
                </div>

                {/* Live Voice Transcript */}
                <div
                  ref={callLogRef}
                  className="mx-4 min-h-0 flex-1 space-y-2 overflow-y-auto rounded-xl border border-[#1E232E] bg-[#0D1017]/90 p-3 text-xs"
                >
                  {needsAudioUnlock && pendingAudioRef.current && (
                    <button
                      type="button"
                      onClick={() => {
                        primeAudioElement();
                        const pending = pendingAudioRef.current;
                        if (pending) {
                          void speakAssistantReply(pending.text, pending.lang);
                        }
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-600/30"
                    >
                      <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {callLang === 'bn'
                          ? 'বাংলা ভয়েস শুনতে এখানে ট্যাপ করুন'
                          : 'Tap to Hear AI Voice'}
                      </span>
                    </button>
                  )}
                  {callTurns.map((turn) => (
                    <div
                      key={turn.id}
                      className={`rounded-lg px-3 py-2 ${
                        turn.speaker === 'caller'
                          ? 'ml-6 bg-gradient-to-r from-[#D4AF37] to-[#B8862D] font-medium text-[#07090D]'
                          : 'mr-4 border border-[#1E232E] bg-[#121620] text-[#DFD8CA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="block text-[10px] font-semibold opacity-75">
                          {turn.name}
                        </span>
                        {turn.speaker === 'assistant' && (
                          <button
                            type="button"
                            onClick={() => {
                              primeAudioElement();
                              void speakAssistantReply(
                                turn.text,
                                detectConversationLanguage(turn.text, callLang)
                              );
                            }}
                            aria-label={callLang === 'bn' ? 'ভয়েস শুনুন' : 'Play voice'}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                          >
                            <Volume2 className="h-3 w-3" aria-hidden="true" />
                            <span>{callLang === 'bn' ? 'শুনুন' : 'Play'}</span>
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 leading-relaxed">{turn.text}</p>
                    </div>
                  ))}
                  {interimTranscript && (
                    <div className="ml-6 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-2 text-[#F4F1EA]">
                      <span className="block text-[10px] font-semibold opacity-75">
                        {callLang === 'bn' ? 'শুনছি...' : 'Listening...'}
                      </span>
                      <p className="mt-0.5 leading-relaxed">{interimTranscript}</p>
                    </div>
                  )}
                  {callMicHint && (
                    <p className="rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-1.5 text-[11px] text-[#E5C158]">
                      {callMicHint}
                    </p>
                  )}
                </div>

                {/* Quick Voice Topics + Fallback Speak/Type Input */}
                <div className="space-y-2 px-4 pt-2.5">
                  <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    {(callLang === 'bn'
                      ? [
                          'Zoom ও অফলাইন মিটিং',
                          'সিভি দেখুন',
                          'সেবা ও প্রজেক্ট',
                          'রেট ও সময়',
                          'হোয়াটসঅ্যাপ ও হটলাইন',
                        ]
                      : [
                          'Zoom or Offline Meet',
                          'View CV',
                          'Services & Work',
                          'Rates & timeline',
                          'Contact details',
                        ]
                    ).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void submitVoiceCallQuery(prompt)}
                        className="shrink-0 whitespace-nowrap rounded-md border border-[#242A36] bg-[#121620] px-2.5 py-1 text-[11px] font-medium text-[#DFD8CA] transition-colors hover:border-[#D4AF37] hover:text-white"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleCallInputSubmit} className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => void toggleVoiceAudioRecord()}
                      disabled={isTranscribingVoice}
                      aria-label={
                        isRecordingVoice
                          ? callLang === 'bn'
                            ? 'রেকর্ড থামান'
                            : 'Stop recording'
                          : callLang === 'bn'
                            ? 'বাংলা ভয়েস রেকর্ড করুন'
                            : 'Record voice message'
                      }
                      title={
                        isRecordingVoice
                          ? callLang === 'bn'
                            ? 'রেকর্ড বন্ধ করে পাঠান'
                            : 'Stop & send audio'
                          : callLang === 'bn'
                            ? 'চেপে/ক্লিক করে বাংলায় বলুন'
                            : 'Tap to record voice'
                      }
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isRecordingVoice
                          ? 'animate-pulse border-red-500 bg-red-600 text-white'
                          : 'border-[#242A36] bg-[#121620] text-emerald-400 hover:border-emerald-500 hover:text-white'
                      } disabled:opacity-45`}
                    >
                      {isRecordingVoice ? (
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <input
                      type="text"
                      value={callInput}
                      onChange={(e) => setCallInput(e.target.value)}
                      placeholder={
                        isTranscribingVoice
                          ? callLang === 'bn'
                            ? 'আপনার বাংলা কথা বোঝা হচ্ছে...'
                            : 'Transcribing your voice...'
                          : callLang === 'bn'
                            ? 'মুখে বলুন অথবা এখানে লিখে কথা বলুন...'
                            : 'Speak or type here to talk live...'
                      }
                      aria-label={
                        callLang === 'bn' ? 'কলের মধ্যে বার্তা লিখুন' : 'Talk or type message'
                      }
                      className="flex-1 rounded-lg border border-[#242A36] bg-[#121620] px-3 py-2 text-base text-[#F4F1EA] placeholder:text-[#787F8F] focus:border-[#D4AF37] focus:outline-none sm:text-xs"
                    />
                    <button
                      type="submit"
                      disabled={!callInput.trim()}
                      aria-label={callLang === 'bn' ? 'পাঠান' : 'Send'}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:opacity-45"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </div>

                {/* Bottom Call Controls Dock */}
                <div className="mt-2.5 flex items-center justify-center gap-2.5 border-t border-[#1E232E] bg-[#07090D] px-4 py-3 sm:gap-3">
                  <button
                    type="button"
                    onClick={toggleCallMicMute}
                    aria-label={
                      callLang === 'bn'
                        ? micMuted
                          ? 'মাইক আনমিউট করুন'
                          : 'মাইক মিউট করুন'
                        : micMuted
                          ? 'Unmute mic'
                          : 'Mute mic'
                    }
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        micMuted
                          ? 'bg-[#9E7322] text-white hover:bg-[#B8862D]'
                          : 'border border-[#242A36] bg-[#121620] text-[#E6E0D4] hover:bg-[#1B2130]'
                      }`}
                    >
                      {micMuted ? (
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Mic className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      )}
                      <span>
                        {micMuted
                          ? callLang === 'bn'
                            ? 'মাইক মিউট'
                            : 'Mic Off'
                          : callLang === 'bn'
                            ? 'মাইক চালু'
                            : 'Speak'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleCallSpeakerMute}
                      aria-label={
                        callLang === 'bn'
                          ? speakerMuted
                            ? 'স্পিকার চালু করুন'
                            : 'স্পিকার বন্ধ করুন'
                          : speakerMuted
                            ? 'Unmute speaker'
                            : 'Mute speaker'
                      }
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        speakerMuted
                          ? 'bg-[#242A36] text-[#DFD8CA] hover:bg-[#323A4A]'
                          : 'border border-[#242A36] bg-[#121620] text-[#E6E0D4] hover:bg-[#1B2130]'
                      }`}
                    >
                      {speakerMuted ? (
                        <VolumeX className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[#E5C158]" aria-hidden="true" />
                      )}
                    <span>
                      {speakerMuted
                        ? callLang === 'bn'
                          ? 'সাউন্ড বন্ধ'
                          : 'Muted'
                        : callLang === 'bn'
                          ? 'স্পিকার'
                          : 'Speaker'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={endLiveCall}
                    aria-label={callLang === 'bn' ? 'কল শেষ করুন' : 'End Call'}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-red-500 sm:min-h-0"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{callLang === 'bn' ? 'কল কাটুন' : 'End Call'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>

            {/* Active Representative Strip (Chat View) */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E3DDD1] bg-[#EFECE4] px-3 py-1.5 text-[10.5px] text-[#4E5461] sm:px-4 sm:text-[11px] dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#A39D90]">
              <span className="font-semibold text-[#9E7322] dark:text-[#E5C158]">
                {lang === 'bn'
                  ? `ইব্রাহিমের প্রতিনিধি · ${activePersona.name.bn}`
                  : `Ibrahim's Representative · ${activePersona.name.en}`}
              </span>
              <span className="font-mono-tabular text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                {lang === 'bn' ? '২৪/৭ সাপোর্ট' : '24/7 Desk'}
              </span>
            </div>

            {/* Messages Area */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3.5 overflow-y-auto bg-[#F6F4EF] p-4 dark:bg-[#07090D]"
            >
              {messages.map((msg) => {
                const blocks = parseChatBlocks(msg.text);
                const isUser = msg.sender === 'user';

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    {!isUser && !msg.isError && (
                      <span className="mb-1 px-1 text-[10px] font-semibold text-[#7A7468] dark:text-[#8E939E]">
                        {lang === 'bn'
                          ? `ইব্রাহিমের প্রতিনিধি · ${msg.assistantName || activePersona.name.bn}`
                          : `Ibrahim's Representative · ${msg.assistantName || activePersona.name.en}`}
                      </span>
                    )}
                    <div
                      className={`group relative max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                        isUser
                          ? 'rounded-br-sm bg-[#0B0D12] text-[#F6F3EC] shadow-sm dark:bg-gradient-to-br dark:from-[#E5C158] dark:to-[#B8892B] dark:text-[#07090D]'
                          : msg.isError
                            ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
                            : 'rounded-bl-sm border border-[#E3DDD1] bg-white text-[#1D222B] shadow-xs dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#E6E0D4]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        {blocks.map((block, bIdx) =>
                          block.type === 'list' && block.items ? (
                            <ul key={bIdx} className="list-disc space-y-1 pl-4">
                              {block.items.map((itemSegs, iIdx) => (
                                <li key={iIdx}>{renderSegments(itemSegs)}</li>
                              ))}
                            </ul>
                          ) : (
                            <p key={bIdx}>
                              {renderSegments(block.segments || [])}
                            </p>
                          )
                        )}
                      </div>

                      <div
                        className={`mt-1.5 flex items-center justify-between gap-3 text-[10px] ${
                          isUser
                            ? 'text-[#E5C158]/85 dark:text-[#07090D]/75'
                            : msg.isError
                              ? 'text-red-600/80 dark:text-red-300/80'
                              : 'text-[#7A7468] dark:text-[#8E939E]'
                        }`}
                      >
                        <span className="truncate">
                          {!isUser
                            ? `${lang === 'bn' ? 'টিম ইব্রাহিম' : 'Team Ibrahim'} · ${msg.timestamp}`
                            : msg.timestamp}
                        </span>
                        {!isUser && !msg.isError && msg.id !== 'welcome' && (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void speakChatMessage(msg.id, msg.text)}
                              aria-label={
                                speakingMsgId === msg.id
                                  ? lang === 'bn'
                                    ? 'ভয়েস থামান'
                                    : 'Stop voice'
                                  : lang === 'bn'
                                    ? 'ভয়েস শুনুন'
                                    : 'Listen voice'
                              }
                              className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                                speakingMsgId === msg.id
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                              }`}
                            >
                              {speakingMsgId === msg.id ? (
                                <>
                                  <Square className="h-2.5 w-2.5" aria-hidden="true" />
                                  {lang === 'bn' ? 'থামান' : 'Stop'}
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-2.5 w-2.5" aria-hidden="true" />
                                  {lang === 'bn' ? 'শুনুন' : 'Listen'}
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.text)}
                              aria-label={lang === 'bn' ? 'বার্তা কপি করুন' : 'Copy reply'}
                              className="inline-flex shrink-0 items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-emerald-500" aria-hidden="true" />
                                  {lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                                  {lang === 'bn' ? 'কপি' : 'Copy'}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {msg.isError && msg.retryQuery && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => sendQuery(msg.retryQuery!, true)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-zinc-900 dark:text-red-300 dark:hover:bg-red-950/60"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          {lang === 'bn' ? 'পুনরায় চেষ্টা করুন' : 'Retry'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const faq = generateInstantSupportReply(
                              msg.retryQuery!,
                              lang,
                              data,
                              activePersona.name[lang]
                            );
                            setMessages((prev) => [
                              ...prev.filter((m) => m.id !== msg.id),
                              {
                                id: `faq-${Date.now()}`,
                                sender: 'desk',
                                assistantName: activePersona.name[lang],
                                timestamp: formatMessageTime(),
                                text: faq.text,
                                actions: faq.actions,
                              },
                            ]);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E3DDD1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111318] hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A38] dark:bg-[#11151E] dark:text-[#E6E0D4] dark:hover:border-[#D4AF37] dark:hover:text-[#E5C158]"
                        >
                          {lang === 'bn'
                            ? 'তাৎক্ষণিক প্রোফাইল উত্তর'
                            : 'Instant Profile Answer'}
                        </button>
                      </div>
                    )}

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.actions.map((act, idx) =>
                          act.type === 'scroll' && act.targetId ? (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                const preferredMode: MeetingMode | undefined =
                                  act.targetId === 'schedule'
                                    ? /অফলাইন|offline/i.test(act.label) &&
                                      !/zoom/i.test(act.label)
                                      ? 'offline'
                                      : /zoom/i.test(act.label)
                                        ? 'zoom'
                                        : undefined
                                    : undefined;
                                onScrollToSection(act.targetId!, preferredMode);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E3DDD1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111318] transition-colors hover:border-[#9E7322] hover:text-[#9E7322] dark:border-[#242A38] dark:bg-[#11151E] dark:text-[#E6E0D4] dark:hover:border-[#D4AF37] dark:hover:text-[#E5C158]"
                            >
                              {act.targetId === 'schedule' && (
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                              )}
                              {act.label}
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ) : act.type === 'view-cv' ? (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                if (onOpenCvModal) {
                                  onOpenCvModal();
                                } else {
                                  onScrollToSection('resume');
                                }
                              }}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#0B0D12] bg-[#0B0D12] px-2.5 py-1 text-[11px] font-semibold text-[#E5C158] transition-colors hover:bg-[#1A1F29] dark:border-[#D4AF37] dark:bg-[#D4AF37] dark:text-[#07090D] dark:hover:bg-[#E5C158]"
                            >
                              <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {act.label}
                            </button>
                          ) : act.type === 'cv' ? (
                            <button
                              key={idx}
                              type="button"
                              onClick={async () => {
                                const ok = await downloadCvPdf(
                                  act.href || data.profile.cvPdfUrl
                                );
                                if (!ok) {
                                  setIsOpen(false);
                                  if (onOpenCvModal) {
                                    onOpenCvModal();
                                  } else {
                                    onScrollToSection('resume');
                                  }
                                }
                              }}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#D9C79E] bg-[#FBF8F1] px-2.5 py-1 text-[11px] font-semibold text-[#8E6518] transition-colors hover:bg-[#F3ECD9] dark:border-[#5C471B] dark:bg-[#16130B] dark:text-[#E5C158] dark:hover:bg-[#231D0F]"
                            >
                              <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {act.label}
                            </button>
                          ) : (
                            <a
                              key={idx}
                              href={act.href}
                              target={act.type === 'whatsapp' ? '_blank' : undefined}
                              rel={
                                act.type === 'whatsapp'
                                  ? 'noopener noreferrer'
                                  : undefined
                              }
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                act.type === 'whatsapp'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : 'border-[#D9C79E] bg-[#FBF8F1] text-[#8E6518] hover:bg-[#F3ECD9] dark:border-[#5C471B] dark:bg-[#16130B] dark:text-[#E5C158] dark:hover:bg-[#231D0F]'
                              }`}
                            >
                              {act.type === 'tel' && (
                                <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
                              )}
                              {act.type === 'email' && (
                                <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                              )}
                              {act.label}
                            </a>
                          )
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {isSending && !isStreaming && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#E3DDD1] bg-white px-3.5 py-2.5 text-xs text-[#5B606B] dark:border-[#1E232E] dark:bg-[#0E1117] dark:text-[#A39D90]">
                    <span className="flex gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9E7322] [animation-delay:-0.3s] dark:bg-[#D4AF37]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9E7322] [animation-delay:-0.15s] dark:bg-[#D4AF37]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9E7322] dark:bg-[#D4AF37]" />
                    </span>
                    <span className="ml-1">
                      {activeReplyLang === 'bn' ? 'উত্তর লেখা হচ্ছে...' : 'Typing response...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Recruiter Quick-Reply Chips */}
            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-t border-[#E3DDD1] bg-white px-3 py-2 sm:flex-wrap sm:overflow-visible dark:border-[#1E232E] dark:bg-[#0B0D12]">
              {quickTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={isSending}
                  onClick={() => sendQuery(topic)}
                  className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border border-[#E3DDD1] bg-[#FBF9F5] px-3 py-1 text-[11.5px] font-medium text-[#2A2F3A] transition-colors hover:border-[#9E7322] hover:bg-[#F3ECD9]/50 hover:text-[#9E7322] disabled:opacity-50 sm:min-h-0 dark:border-[#242A38] dark:bg-[#11151E] dark:text-[#E6E0D4] dark:hover:border-[#D4AF37] dark:hover:text-[#E5C158]"
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#E3DDD1] bg-white p-3 dark:border-[#1E232E] dark:bg-[#0B0D12]"
            >
              <label htmlFor="live-chat-input" className="sr-only">
                {lang === 'bn' ? 'আপনার প্রশ্ন লিখুন' : 'Type your message'}
              </label>
              <input
                ref={inputRef}
                id="live-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'প্রজেক্ট, Zoom/অফলাইন মিটিং বা ইব্রাহিম সম্পর্কে যেকোনো প্রশ্ন করুন...'
                    : 'Ask about Ibrahim, services, Zoom/offline meetings, or CV...'
                }
                className="flex-1 rounded-lg border border-[#D5CFC2] bg-[#FAF8F4] px-3 py-2 text-base text-[#111318] placeholder:text-[#848078] focus:border-[#9E7322] focus:outline-none sm:text-xs dark:border-[#242A38] dark:bg-[#11151E] dark:text-[#F4F1EA] dark:placeholder:text-[#787F8F] dark:focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label={lang === 'bn' ? 'পাঠান' : 'Send message'}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B0D12] text-[#E5C158] transition-colors hover:bg-[#1A1F29] disabled:opacity-50 dark:bg-gradient-to-r dark:from-[#E5C158] dark:to-[#B8892B] dark:text-[#07090D]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
