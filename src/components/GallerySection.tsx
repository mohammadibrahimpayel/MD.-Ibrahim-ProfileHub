import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Film,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  GalleryCategory,
  GalleryItem,
  Language,
  ProfileVideoReel,
} from '../data/portfolioData';
import {
  filterGalleryItems,
  resolvePublicAssetUrl,
} from '../utils/portfolioLogic';
import { BrandMark } from './BrandLogo';

interface GallerySectionProps {
  lang: Language;
  items: GalleryItem[];
  videoReel?: ProfileVideoReel;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function GallerySection({ lang, items, videoReel }: GallerySectionProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isPlayingReel, setIsPlayingReel] = useState(false);
  const [isMutedReel, setIsMutedReel] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(30.5);
  const [activeChapterTime, setActiveChapterTime] = useState(0);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isCinemaFullscreen, setIsCinemaFullscreen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const isVideoFullscreen = isNativeFullscreen || isCinemaFullscreen;

  const filteredItems = filterGalleryItems(items, activeCategory);

  const categories: Array<{ id: GalleryCategory; label: string; count: number }> = [
    { id: 'all', label: lang === 'bn' ? 'সবগুলো' : 'All Work', count: items.length },
    {
      id: 'setup',
      label: lang === 'bn' ? 'স্টুডিও ও ক্যাম্পাস' : 'Studio & Campus',
      count: filterGalleryItems(items, 'setup').length,
    },
    {
      id: 'design',
      label: lang === 'bn' ? 'টিম ও ব্র্যান্ডিং' : 'Team & Branding',
      count: filterGalleryItems(items, 'design').length,
    },
    {
      id: 'media',
      label: lang === 'bn' ? 'প্রোডাকশন ও প্রোফাইল' : 'Media & Profile',
      count: filterGalleryItems(items, 'media').length,
    },
  ];

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, filteredItems.length]);

  const syncMatchedChapter = (time: number) => {
    if (!videoReel) return;
    let matched = 0;
    for (const ch of videoReel.chapters) {
      if (time >= ch.timeSeconds - 0.15) {
        matched = ch.timeSeconds;
      }
    }
    setActiveChapterTime(matched);
  };

  const handleToggleReelPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !video.muted;
    video.muted = next;
    setIsMutedReel(next);
  };

  const handleCycleSpeed = () => {
    const video = videoRef.current;
    const currentIdx = SPEED_OPTIONS.indexOf(
      playbackRate as (typeof SPEED_OPTIONS)[number]
    );
    const nextRate = SPEED_OPTIONS[(currentIdx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
    if (video) {
      video.playbackRate = nextRate;
    }
  };

  const handleSeekTo = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(durationSec || 30, nextTime));
    const video = videoRef.current;
    if (video) {
      video.currentTime = clamped;
    }
    setCurrentTimeSec(clamped);
    syncMatchedChapter(clamped);
  };

  const handleStepChapter = (delta: -1 | 1) => {
    if (!videoReel || videoReel.chapters.length === 0) return;
    const chapters = videoReel.chapters;
    const idx = chapters.findIndex((c) => c.timeSeconds === activeChapterTime);
    const baseIdx = idx === -1 ? 0 : idx;
    const targetIdx = (baseIdx + delta + chapters.length) % chapters.length;
    handleJumpChapter(chapters[targetIdx].timeSeconds);
  };

  useEffect(() => {
    const syncNativeFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement || null;
      setIsNativeFullscreen(Boolean(fsEl));
    };

    document.addEventListener('fullscreenchange', syncNativeFullscreen);
    document.addEventListener('webkitfullscreenchange', syncNativeFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncNativeFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncNativeFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!isCinemaFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCinemaFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isCinemaFullscreen]);

  const handleToggleFullscreen = () => {
    const doc = document as Document & {
      fullscreenEnabled?: boolean;
      webkitFullscreenEnabled?: boolean;
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    if (isVideoFullscreen) {
      if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
        doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
        try {
          doc.webkitExitFullscreen();
        } catch {
          // Ignore webkit exit errors
        }
      }
      setIsCinemaFullscreen(false);
      return;
    }

    const stage = stageContainerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;

    if (!stage) return;

    const canNative =
      doc.fullscreenEnabled !== false && typeof stage.requestFullscreen === 'function';

    if (canNative) {
      try {
        const result = stage.requestFullscreen();
        if (result && typeof result.then === 'function') {
          result
            .then(() => {
              // Confirm browser actually entered native fullscreen (iframes sometimes resolve silently)
              window.setTimeout(() => {
                if (!document.fullscreenElement) {
                  setIsCinemaFullscreen(true);
                }
              }, 120);
            })
            .catch(() => {
              setIsCinemaFullscreen(true);
            });
          return;
        }
      } catch {
        setIsCinemaFullscreen(true);
        return;
      }
    }

    setIsCinemaFullscreen(true);
  };

  const handleJumpChapter = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seconds;
    setCurrentTimeSec(seconds);
    setActiveChapterTime(seconds);
    video.play().catch(() => {});
  };

  const activeChapterIndex = videoReel
    ? Math.max(
        0,
        videoReel.chapters.findIndex((c) => c.timeSeconds === activeChapterTime)
      )
    : 0;
  const activeChapterObj =
    videoReel?.chapters[activeChapterIndex] ?? videoReel?.chapters[0];
  const progressPercent =
    durationSec > 0
      ? Math.min(100, Math.max(0, (currentTimeSec / durationSec) * 100))
      : 0;

  const activeItem =
    selectedIndex !== null ? filteredItems[selectedIndex] ?? null : null;
  const resolvedVideoUrl = videoReel
    ? resolvePublicAssetUrl(videoReel.videoUrl)
    : '';
  const resolvedPosterUrl = videoReel
    ? resolvePublicAssetUrl(videoReel.posterUrl)
    : '';

  return (
    <section
      id="gallery"
      className="scroll-mt-20 border-b border-[#E3DDD1] py-12 sm:py-20 lg:py-24 dark:border-[#1E232E]"
    >
      <div className="studio-container">
        <motion.div
          initial={{ opacity: 0.94, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between gap-4 border-b border-[#E3DDD1] pb-6 sm:gap-6 sm:pb-9 lg:flex-row lg:items-end dark:border-[#1E232E]"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7322] sm:text-xs dark:text-[#E5C158]">
              {lang === 'bn'
                ? 'ক্রিয়েটিভ এজেন্সি ও টিম শোকেস'
                : 'Creative Agency · Team Showcase & Film'}
            </p>
            <h2 className="font-editorial mt-2 text-balance text-2xl font-bold tracking-tight text-[#111318] sm:text-4xl dark:text-[#F6F3EC]">
              {lang === 'bn'
                ? 'নেতৃত্ব, টিমওয়ার্ক ও বাস্তব ডিজিটাল প্রোডাকশনের মুহূর্ত'
                : 'Craft, Leadership & Behind-the-Scenes Execution'}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#575A63] dark:text-[#A4A8B4]">
              {lang === 'bn'
                ? 'RNI Graphics টিম পরিচালনা ও সম্মাননা অর্জন থেকে শুরু করে মাল্টি-ডিভাইস স্টুডিও অপারেশন এবং কম্পিউটার সায়েন্স অধ্যয়ন—প্রতিটি ফ্রেমেই আমাদের নিষ্ঠা ও টিমওয়ার্কের প্রতিফলন।'
                : 'From RNI Graphics leadership awards and multi-device studio operations to Computer Science studies—every frame reflects disciplined teamwork and client accountability.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'গ্যালারি ফিল্টার' : 'Gallery categories'}
            className="no-scrollbar flex w-full shrink-0 flex-nowrap items-center gap-1 self-start overflow-x-auto rounded-xl border border-[#DFD8CA] bg-[#EFECE3] p-1 sm:w-auto lg:self-end dark:border-[#242A36] dark:bg-[#0E1117]"
          >
            {categories.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setSelectedIndex(null);
                  }}
                  className={`relative min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150 sm:min-h-0 ${
                    active
                      ? 'text-[#F6F3EC] dark:text-[#07090D]'
                      : 'text-[#575A63] hover:text-[#111318] dark:text-[#A4A8B4] dark:hover:text-[#F6F3EC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="gallery-tab-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#0B0D12] shadow-xs dark:bg-[#E5C158]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        active
                          ? 'text-[#E5C158] dark:text-[#07090D]/80'
                          : 'text-[#8C877D] dark:text-[#666C7A]'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Featured Executive Profile Showreel — Sovereign Cinema Studio Player */}
        {videoReel && (
          <motion.div
            initial={{ opacity: 0.94 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`relative mt-7 rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] shadow-[0_24px_60px_-24px_rgba(11,13,18,0.18)] sm:mt-11 dark:border-[#242A36] dark:bg-[#0E1117] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] ${
              isCinemaFullscreen ? '' : 'overflow-hidden'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
              {/* Left 7 Columns: Dedicated Obsidian Cinema Theater Stage */}
              <div
                ref={stageContainerRef}
                onMouseEnter={() => setIsStageHovered(true)}
                onMouseLeave={() => setIsStageHovered(false)}
                role={isCinemaFullscreen ? 'dialog' : undefined}
                aria-modal={isCinemaFullscreen ? true : undefined}
                aria-label={isCinemaFullscreen ? videoReel.title[lang] : undefined}
                className={
                  isCinemaFullscreen
                    ? 'fixed inset-0 z-[70] flex h-dvh w-screen flex-col justify-between bg-black'
                    : isNativeFullscreen
                      ? 'relative flex h-full w-full flex-col justify-between bg-black'
                      : 'relative flex flex-col justify-between bg-[#080A0F] lg:col-span-7'
                }
              >
                {/* Studio Top Strip */}
                <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#080A0F]/95 px-4 py-2.5 text-xs text-zinc-300">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandMark className="h-6 w-6 shrink-0" inverted />
                    <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[#E5C158]">
                      0{activeChapterIndex + 1}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="truncate font-medium text-[#F6F3EC]">
                      {activeChapterObj
                        ? activeChapterObj.label[lang]
                        : videoReel.kicker[lang]}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px] text-zinc-400">
                    <span>720p HD</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-zinc-200">
                      {formatTimeSec(currentTimeSec)} / {formatTimeSec(durationSec)}
                    </span>
                    {isVideoFullscreen && (
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label={
                          lang === 'bn' ? 'পূর্ণ স্ক্রিন বন্ধ করুন' : 'Exit fullscreen'
                        }
                        className="ml-1 inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-white transition-colors hover:border-[#D4AF37] hover:bg-zinc-800"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'বন্ধ করুন' : 'Exit'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Cinema Video Surface */}
                <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-[#D4AF37]/12 blur-3xl"
                  />

                  <video
                    ref={videoRef}
                    src={resolvedVideoUrl}
                    poster={resolvedPosterUrl}
                    playsInline
                    preload="metadata"
                    onClick={handleToggleReelPlay}
                    onDoubleClick={handleToggleFullscreen}
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) {
                        setDurationSec(d);
                      }
                    }}
                    onPlay={() => setIsPlayingReel(true)}
                    onPause={() => setIsPlayingReel(false)}
                    onEnded={() => {
                      setIsPlayingReel(false);
                      setCurrentTimeSec(0);
                      setActiveChapterTime(0);
                    }}
                    onVolumeChange={(e) => setIsMutedReel(e.currentTarget.muted)}
                    onTimeUpdate={(e) => {
                      const current = e.currentTarget.currentTime;
                      setCurrentTimeSec(current);
                      syncMatchedChapter(current);
                    }}
                    aria-label={videoReel.title[lang]}
                    className={`relative z-0 cursor-pointer bg-black object-contain ${
                      isVideoFullscreen
                        ? 'h-full w-full max-h-full max-w-full'
                        : 'aspect-video w-full'
                    }`}
                  />

                  {/* Centered Interactive Play Trigger Overlay */}
                  <AnimatePresence>
                    {(!isPlayingReel || isStageHovered) && currentTimeSec < 0.25 && !isPlayingReel && (
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        onClick={handleToggleReelPlay}
                        aria-label={
                          lang === 'bn'
                            ? 'প্রোফাইল ভিডিও প্লে করুন'
                            : 'Play Executive Showreel'
                        }
                        className="group/play absolute inset-0 z-10 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/35"
                      >
                        <span className="relative flex h-16 w-16 items-center justify-center">
                          <motion.span
                            aria-hidden="true"
                            animate={{ scale: [1, 1.32, 1], opacity: [0.55, 0, 0.55] }}
                            transition={{
                              duration: 2.6,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="absolute inset-0 rounded-full bg-[#D4AF37]/45"
                          />
                          <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#F3D88B]/60 bg-[#0B0D12]/90 text-[#E5C158] shadow-[0_14px_36px_rgba(212,175,55,0.42)] backdrop-blur-sm transition-transform duration-200 group-hover/play:scale-105">
                            <Play className="ml-0.5 h-7 w-7 fill-[#E5C158]" aria-hidden="true" />
                          </span>
                        </span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                {/* Custom Studio Control Dock & Interactive Seekable Scrubber */}
                <div className="relative z-10 border-t border-white/10 bg-[#0B0D12] px-3 pb-3 pt-2.5 text-zinc-200 sm:px-4">
                  {/* Interactive Chapter-Indexed Seek Scrubber */}
                  <div className="group/scrub relative flex h-4 items-center">
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-zinc-800 transition-all group-hover/scrub:h-2">
                      <div
                        className="h-full bg-gradient-to-r from-[#9E7322] via-[#D4AF37] to-[#E5C158] transition-[width] duration-100"
                        style={{ width: `${progressPercent}%` }}
                      />
                      {videoReel.chapters.slice(1).map((ch) => {
                        const pct =
                          durationSec > 0
                            ? Math.min(99, (ch.timeSeconds / durationSec) * 100)
                            : 0;
                        return (
                          <span
                            key={ch.timeLabel}
                            aria-hidden="true"
                            style={{ left: `${pct}%` }}
                            className="absolute inset-y-0 w-0.5 bg-zinc-950/80"
                          />
                        );
                      })}
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={durationSec || 30.5}
                      step={0.1}
                      value={Math.min(currentTimeSec, durationSec || 30.5)}
                      onChange={(e) => handleSeekTo(Number(e.target.value))}
                      aria-label={lang === 'bn' ? 'ভিডিও টাইমলাইন স্ক্রাবার' : 'Seek showreel timeline'}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>

                  {/* Single-Row Unified Studio Transport Bar */}
                  <div className="mt-1.5 flex items-center justify-between gap-1 sm:gap-2">
                    <div className="flex items-center gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={handleToggleReelPlay}
                        aria-label={
                          isPlayingReel
                            ? lang === 'bn'
                              ? 'ভিডিও পজ করুন'
                              : 'Pause video'
                            : lang === 'bn'
                              ? 'ভিডিও প্লে করুন'
                              : 'Play video'
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[#D4AF37] text-[#07090D] transition-colors hover:bg-[#E5C158] sm:h-8 sm:w-8"
                      >
                        {isPlayingReel ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStepChapter(-1)}
                        aria-label={lang === 'bn' ? 'আগের দৃশ্য' : 'Previous scene'}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:h-8 sm:w-8"
                      >
                        <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStepChapter(1)}
                        aria-label={lang === 'bn' ? 'পরের দৃশ্য' : 'Next scene'}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:h-8 sm:w-8"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <span className="font-mono-tabular pl-1 text-[11px] text-zinc-400 sm:pl-1.5">
                        {formatTimeSec(currentTimeSec)} / {formatTimeSec(durationSec)}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={handleCycleSpeed}
                        aria-label={
                          lang === 'bn'
                            ? `প্লেব্যাক স্পিড ${playbackRate}x`
                            : `Playback speed ${playbackRate}x`
                        }
                        className="font-mono-tabular inline-flex h-9 items-center justify-center rounded-md px-2 text-[11px] font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:h-8"
                      >
                        {playbackRate}x
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-label={
                          isMutedReel
                            ? lang === 'bn'
                              ? 'শব্দ চালু করুন'
                              : 'Unmute video'
                            : lang === 'bn'
                              ? 'নীরব করুন'
                              : 'Mute video'
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:h-8 sm:w-8"
                      >
                        {isMutedReel ? (
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label={
                          isVideoFullscreen
                            ? lang === 'bn'
                              ? 'পূর্ণ স্ক্রিন বন্ধ করুন'
                              : 'Exit fullscreen'
                            : lang === 'bn'
                              ? 'পূর্ণ স্ক্রিন করুন'
                              : 'Fullscreen video'
                        }
                        title={
                          isVideoFullscreen
                            ? lang === 'bn'
                              ? 'পূর্ণ স্ক্রিন বন্ধ করুন'
                              : 'Exit fullscreen'
                            : lang === 'bn'
                              ? 'পূর্ণ স্ক্রিন'
                              : 'Fullscreen'
                        }
                        className={`inline-flex h-9 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium transition-colors sm:h-8 ${
                          isVideoFullscreen
                            ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                            : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        {isVideoFullscreen ? (
                          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 5 Columns: Narrative & Interactive Scene Switcher */}
              <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#6B6F7A] dark:text-[#989CA8]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#9E7322] dark:text-[#E5C158]">
                      <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{videoReel.kicker[lang]}</span>
                    </span>
                    <span className="font-mono-tabular shrink-0">{videoReel.durationLabel[lang]}</span>
                  </div>

                  <h3 className="font-editorial mt-2 text-balance text-lg font-bold tracking-tight text-[#111318] sm:mt-2.5 sm:text-xl dark:text-[#F6F3EC]">
                    {videoReel.title[lang]}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#575A63] sm:mt-2.5 dark:text-[#B0B4C0]">
                    {videoReel.tagline[lang]}
                  </p>

                  <div className="mt-4 sm:mt-5">
                    <p className="text-xs font-medium text-[#6B6F7A] dark:text-[#989CA8]">
                      {lang === 'bn' ? 'ভিডিও চ্যাপ্টার (ট্যাপ করে দেখুন)' : 'Jump to Scene'}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {videoReel.chapters.map((chapter, chIdx) => {
                        const active = activeChapterTime === chapter.timeSeconds;
                        return (
                          <motion.button
                            key={chapter.timeLabel}
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleJumpChapter(chapter.timeSeconds)}
                            className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'border-[#9E7322] font-semibold text-[#7A5512] dark:border-[#D4AF37] dark:text-[#E5C158]'
                                : 'border-[#E3DDD1] text-[#3B3F4A] hover:border-[#9E7322]/50 hover:bg-[#FAF8F3] dark:border-[#242A36] dark:text-[#D5D2CA] dark:hover:border-[#D4AF37]/40 dark:hover:bg-[#131720]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="reel-chapter-active"
                                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                className="absolute inset-0 bg-[#FAF4E8] dark:bg-[#1C170D]"
                              />
                            )}
                            <span className="relative z-10 flex min-w-0 items-center gap-1.5">
                              <span className="font-mono-tabular text-[10px] opacity-65">
                                0{chIdx + 1}
                              </span>
                              <span className="truncate">{chapter.label[lang]}</span>
                            </span>
                            <span className="relative z-10 shrink-0 font-mono text-[11px] opacity-75 tabular-nums">
                              {chapter.timeLabel}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#E3DDD1] pt-4 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3 sm:pt-5 dark:border-[#1E232E]">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleToggleReelPlay}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4AF37]/40 bg-[#0B0D12] px-3.5 py-2 text-xs font-semibold text-[#F6F3EC] transition-colors hover:bg-[#161B24] sm:min-h-0 sm:px-4 dark:bg-[#D4AF37] dark:text-[#07090D] dark:hover:bg-[#E5C158]"
                  >
                    {isPlayingReel ? (
                      <>
                        <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'পজ করুন' : 'Pause Video'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'ভিডিও প্লে করুন' : 'Play Showreel'}</span>
                      </>
                    )}
                  </motion.button>

                  <motion.a
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    href={resolvedVideoUrl}
                    download="Md_Ibrahim_Profile_Showreel.mp4"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D7CFBE] bg-[#FAF8F3] px-3.5 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#9E7322] hover:bg-[#F3EDE1] sm:min-h-0 sm:px-4 dark:border-[#2A303D] dark:bg-[#080A0F] dark:text-[#F4F1EA] dark:hover:border-[#E5C158]/50 dark:hover:bg-[#131720]"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'ভিডিও ডাউনলোড' : 'Download MP4'}</span>
                  </motion.a>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Media-First Editorial Bento Grid (Full 1-col Magazine on Mobile, Bento on Desktop) */}
        <motion.div layout className="mt-6 grid grid-cols-1 gap-4 sm:mt-9 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, idx) => {
              const isWide = item.aspect === 'wide' && activeCategory === 'all';
              const hasFailed = Boolean(failedImages[item.id]);
              const resolvedItemUrl = resolvePublicAssetUrl(item.imageUrl);

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.26, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className={isWide ? 'sm:col-span-2 lg:col-span-2' : 'col-span-1'}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`${item.title[lang]} — ${lang === 'bn' ? 'বড় করে দেখুন' : 'Open preview'}`}
                    className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#FFFFFF] text-left shadow-xs transition-all duration-300 hover:border-[#9E7322]/60 hover:shadow-[0_20px_44px_-22px_rgba(11,13,18,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8862D] dark:border-[#242A36] dark:bg-[#0E1117] dark:hover:border-[#D4AF37]/50 dark:hover:shadow-[0_20px_44px_-22px_rgba(0,0,0,0.85)]"
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#EFECE3] lg:aspect-auto lg:h-64 2xl:h-72 dark:bg-[#141822] ${
                        isWide ? 'aspect-[16/10] sm:aspect-[16/9]' : 'aspect-[16/10]'
                      }`}
                    >
                      {!hasFailed ? (
                        <img
                          src={resolvedItemUrl}
                          alt={item.title[lang]}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] ${
                            item.focalPoint === 'top'
                              ? 'object-top'
                              : item.focalPoint === 'upper'
                                ? 'object-[50%_24%]'
                                : 'object-center'
                          }`}
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 p-4 text-center sm:p-6 dark:from-zinc-800 dark:to-zinc-900">
                          <ImageIcon className="h-7 w-7 text-zinc-500 sm:h-8 sm:w-8" aria-hidden="true" />
                          <span className="mt-2 text-xs font-medium text-zinc-700 sm:text-sm dark:text-zinc-200">
                            {item.title[lang]}
                          </span>
                        </div>
                      )}

                      {/* Subtle Studio Sheen Sweep on Hover */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                      />

                      {/* Bottom Studio Gradient Scrim with In-Frame Metadata */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-3 pt-11 text-white sm:gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold tracking-wide text-[#E5C158] drop-shadow-xs">
                            {item.subtitle[lang]}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-zinc-200 drop-shadow-xs">
                            {item.dateLabel[lang]}
                          </p>
                        </div>
                        <span className="font-mono-tabular shrink-0 text-[11px] font-medium text-white/85">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Top-Right Hover Expand Trigger Badge */}
                      <div className="pointer-events-none absolute right-3 top-3 hidden translate-y-1 items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#0B0D12]/80 px-2.5 py-1.5 text-[11px] font-medium text-[#E5C158] opacity-0 backdrop-blur-sm transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 sm:inline-flex">
                        <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'দেখুন' : 'View'}</span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <h3 className="font-editorial text-[15px] font-bold leading-snug text-[#111318] transition-colors group-hover:text-[#9E7322] sm:text-base dark:text-[#F6F3EC] dark:group-hover:text-[#E5C158]">
                          {item.title[lang]}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#575A63] sm:mt-2 sm:text-sm dark:text-[#B0B4C0]">
                          {item.description[lang]}
                        </p>
                      </div>
                    </div>
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* High-Resolution Animated Lightbox Modal with Filmstrip */}
      <AnimatePresence>
        {activeItem && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title[lang]}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 backdrop-blur-md sm:p-5"
            onClick={() => setSelectedIndex(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#090B10] text-white shadow-2xl 2xl:max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3">
                <div className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
                  <span className="truncate font-semibold text-[#E5C158]">
                    {activeItem.subtitle[lang]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="hidden truncate sm:inline">{activeItem.dateLabel[lang]}</span>
                  <span aria-hidden="true" className="hidden sm:inline">
                    ·
                  </span>
                  <span className="font-mono-tabular shrink-0 text-zinc-200">
                    {selectedIndex + 1} / {filteredItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label={lang === 'bn' ? 'প্রিভিউ বন্ধ করুন' : 'Close preview'}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:h-9 sm:w-9"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black px-2 py-2 sm:px-6">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeItem.id}
                    src={resolvePublicAssetUrl(activeItem.imageUrl)}
                    alt={activeItem.title[lang]}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto max-h-[54vh] w-auto rounded-lg object-contain sm:max-h-[58vh]"
                  />
                </AnimatePresence>

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex(
                          (selectedIndex - 1 + filteredItems.length) %
                            filteredItems.length
                        )
                      }
                      aria-label={lang === 'bn' ? 'আগের ছবি' : 'Previous photo'}
                      className="absolute left-2.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-zinc-900/85 text-white backdrop-blur-sm transition-transform hover:scale-105 hover:bg-zinc-800 sm:left-3"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex((selectedIndex + 1) % filteredItems.length)
                      }
                      aria-label={lang === 'bn' ? 'পরের ছবি' : 'Next photo'}
                      className="absolute right-2.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-zinc-900/85 text-white backdrop-blur-sm transition-transform hover:scale-105 hover:bg-zinc-800 sm:right-3"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="shrink-0 border-t border-white/10 bg-[#090B10] px-4 py-3.5 sm:px-5 sm:py-4">
                <h3 className="font-editorial text-base font-bold text-[#F6F3EC] sm:text-lg">
                  {activeItem.title[lang]}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {activeItem.description[lang]}
                </p>

                {filteredItems.length > 1 && (
                  <div
                    role="listbox"
                    aria-label={lang === 'bn' ? 'গ্যালারি থাম্বনেইল' : 'Gallery thumbnails'}
                    className="no-scrollbar mt-3.5 flex items-center gap-2 overflow-x-auto pb-1"
                  >
                    {filteredItems.map((thumb, tIdx) => {
                      const isCurrent = tIdx === selectedIndex;
                      return (
                        <button
                          key={thumb.id}
                          type="button"
                          onClick={() => setSelectedIndex(tIdx)}
                          aria-label={thumb.title[lang]}
                          aria-selected={isCurrent}
                          className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition-all duration-150 ${
                            isCurrent
                              ? 'scale-[1.03] border-[#D4AF37] ring-2 ring-[#D4AF37]/45'
                              : 'border-zinc-800 opacity-60 hover:border-zinc-600 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={resolvePublicAssetUrl(thumb.imageUrl)}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
