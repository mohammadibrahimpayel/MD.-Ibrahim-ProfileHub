import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  DEFAULT_PORTFOLIO_DATA,
  type Language,
  type PortfolioData,
  type ReviewItem,
  type ThemeMode,
} from './data/portfolioData';
import {
  isStaticHostingRuntime,
  mergePortfolioDataWithDefaults,
  parseJsonResponseSafe,
  type MeetingMode,
} from './utils/portfolioLogic';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { ServiceShowcaseAndBooking } from './components/ServiceShowcaseAndBooking';
import { GallerySection } from './components/GallerySection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { RecruiterReadinessSection } from './components/RecruiterReadinessSection';
import { AboutAndCVSection } from './components/AboutAndCVSection';
import { FAQSection } from './components/FAQSection';
import { MeetingScheduler } from './components/MeetingScheduler';
import { VisitingCardSection } from './components/VisitingCardSection';
import { LiveChatWidget } from './components/LiveChatWidget';
import { MobileBottomDock } from './components/MobileBottomDock';
import { OwnerStudioModal } from './components/OwnerStudioModal';
import { InterviewShowcaseModal } from './components/InterviewShowcaseModal';
import { DisplaySettingsModal } from './components/DisplaySettingsModal';
import { Footer } from './components/Footer';
import type { ServiceWorkCategory } from './utils/serviceBookingLogic';

const STORAGE_DATA_KEY = 'ibrahim_portfolio_data_v1';
const STORAGE_LANG_KEY = 'ibrahim_portfolio_lang_v2';
const LEGACY_THEME_KEY = 'ibrahim_portfolio_theme_v1';

export default function App() {
  // Always start in crisp English and Light Mode whenever opened; users can switch language or Dark Mode inside Settings
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');

  const [portfolioData, setPortfolioData] = useState<PortfolioData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DATA_KEY);
      if (saved) {
        return mergePortfolioDataWithDefaults(
          JSON.parse(saved) as Partial<PortfolioData>
        );
      }
    } catch {
      // Ignore corrupt local storage
    }
    return DEFAULT_PORTFOLIO_DATA;
  });

  const [preselectedTopic, setPreselectedTopic] = useState('');
  const [preselectedMeetingMode, setPreselectedMeetingMode] =
    useState<MeetingMode>('zoom');
  const [packageCategoryFilter, setPackageCategoryFilter] =
    useState<ServiceWorkCategory>('all');
  const [pricingModeSignal, setPricingModeSignal] = useState<
    { mode: 'packages' | 'custom'; seq: number } | undefined
  >(undefined);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [interviewDeckOpen, setInterviewDeckOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ownerStudioOpen, setOwnerStudioOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('studio') === '1';
    }
    return false;
  });

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_THEME_KEY);
      localStorage.removeItem(STORAGE_LANG_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'bn'
        ? 'Ibrahim ProfileHub — সিভি, ভিজিটিং কার্ড, পোর্টফোলিও ও পূর্ণাঙ্গ প্রোফাইল'
        : 'Ibrahim ProfileHub — Official CV, Visiting Card, Portfolio & Career Profile';
  }, [lang]);

  useEffect(() => {
    if (isStaticHostingRuntime()) return;
    let active = true;
    fetch('/api/portfolio')
      .then((res) =>
        res.ok
          ? parseJsonResponseSafe<{ overrides?: Partial<PortfolioData> }>(res)
          : null
      )
      .then((json) => {
        if (active && json?.overrides) {
          const merged = mergePortfolioDataWithDefaults(
            json.overrides as Partial<PortfolioData>
          );
          setPortfolioData(merged);
          try {
            localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(merged));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch(() => {
        // Offline or server unavailable; keep local state
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id: string, meetingMode?: MeetingMode) => {
    if (meetingMode) {
      setPreselectedMeetingMode(meetingMode);
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectServiceTopic = (topicTitle: string) => {
    setPreselectedTopic(topicTitle);
    scrollToSection('schedule');
  };

  const handleExplorePackages = (category: ServiceWorkCategory) => {
    setPackageCategoryFilter(category);
    scrollToSection('packages');
  };

  const handleOpenCustomBuilder = () => {
    setPricingModeSignal((prev) => ({ mode: 'custom', seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleSavePortfolio = async (
    nextData: PortfolioData,
    passcode: string
  ) => {
    setPortfolioData(nextData);
    try {
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(nextData));
    } catch {
      // Ignore storage errors
    }
    if (isStaticHostingRuntime()) return;
    await fetch('/api/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode, data: nextData }),
    }).catch(() => {});
  };

  const handleResetPortfolio = async (passcode: string) => {
    setPortfolioData(DEFAULT_PORTFOLIO_DATA);
    try {
      localStorage.removeItem(STORAGE_DATA_KEY);
    } catch {
      // Ignore storage errors
    }
    if (isStaticHostingRuntime()) return;
    await fetch('/api/portfolio', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    }).catch(() => {});
  };

  const handleAddReview = (review: ReviewItem) => {
    setPortfolioData((prev) => {
      const next: PortfolioData = {
        ...prev,
        reviews: [review, ...prev.reviews],
      };
      try {
        localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F6F4EF] text-[#111318] transition-colors duration-200 dark:bg-[#07090D] dark:text-[#F4F1EA]">
        <Navbar
          lang={lang}
          brandTitle={portfolioData.profile.brandTitle[lang]}
          onOpenSettings={() => setSettingsOpen(true)}
          onScheduleClick={() => scrollToSection('schedule')}
          onOpenInterviewDeck={() => setInterviewDeckOpen(true)}
          onOpenCvModal={() => setCvModalOpen(true)}
          onOpenConnect={() => setChatOpen(true)}
        />

        <main>
          <div className="no-print">
            <HeroSection
              lang={lang}
              data={portfolioData}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenInterviewDeck={() => setInterviewDeckOpen(true)}
              onOpenCvModal={() => setCvModalOpen(true)}
            />

            <ServicesSection
              lang={lang}
              services={portfolioData.services}
              onSelectServiceTopic={handleSelectServiceTopic}
              onExplorePackages={handleExplorePackages}
              onOpenCustomBuilder={handleOpenCustomBuilder}
            />

            <ServiceShowcaseAndBooking
              lang={lang}
              data={portfolioData}
              externalCategoryFilter={packageCategoryFilter}
              externalPricingModeSignal={pricingModeSignal}
            />

            <GallerySection
              lang={lang}
              items={portfolioData.gallery}
              videoReel={portfolioData.videoReel}
            />
          </div>

          <TestimonialsSection
            lang={lang}
            reviews={portfolioData.reviews}
            onAddReview={handleAddReview}
          />

          <RecruiterReadinessSection
            lang={lang}
            data={portfolioData}
            onOpenInterviewDeck={() => setInterviewDeckOpen(true)}
            onInviteForRole={handleSelectServiceTopic}
          />

          <AboutAndCVSection
            lang={lang}
            data={portfolioData}
            cvPreviewOpen={cvModalOpen}
            onOpenCvModal={() => setCvModalOpen(true)}
            onCloseCvModal={() => setCvModalOpen(false)}
          />

          <FAQSection
            lang={lang}
            faqs={portfolioData.faqs}
            onAskQuestion={() => scrollToSection('schedule')}
          />

          <div className="no-print">
            <MeetingScheduler
              lang={lang}
              data={portfolioData}
              preselectedTopic={preselectedTopic}
              preselectedMeetingMode={preselectedMeetingMode}
            />
            <VisitingCardSection lang={lang} data={portfolioData} />
          </div>
        </main>

        <Footer
          lang={lang}
          data={portfolioData}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <LiveChatWidget
          lang={lang}
          data={portfolioData}
          isOpen={chatOpen}
          onOpenChange={setChatOpen}
          onScrollToSection={scrollToSection}
          onOpenCvModal={() => setCvModalOpen(true)}
        />

        <MobileBottomDock
          lang={lang}
          visible={!chatOpen && !cvModalOpen && !ownerStudioOpen && !interviewDeckOpen && !settingsOpen}
          onScrollToSection={scrollToSection}
          onOpenCvModal={() => setCvModalOpen(true)}
          onOpenInterviewDeck={() => setInterviewDeckOpen(true)}
          onOpenConnect={() => setChatOpen(true)}
        />

        <DisplaySettingsModal
          isOpen={settingsOpen}
          lang={lang}
          theme={theme}
          onClose={() => setSettingsOpen(false)}
          onChangeTheme={setTheme}
          onChangeLanguage={setLang}
          onOpenCvModal={() => setCvModalOpen(true)}
        />

        <InterviewShowcaseModal
          isOpen={interviewDeckOpen}
          lang={lang}
          data={portfolioData}
          onClose={() => setInterviewDeckOpen(false)}
          onOpenCvModal={() => setCvModalOpen(true)}
          onInviteForInterview={handleSelectServiceTopic}
        />

        <OwnerStudioModal
          isOpen={ownerStudioOpen}
          lang={lang}
          data={portfolioData}
          onClose={() => setOwnerStudioOpen(false)}
          onSave={handleSavePortfolio}
          onReset={handleResetPortfolio}
        />
      </div>
    </MotionConfig>
  );
}
