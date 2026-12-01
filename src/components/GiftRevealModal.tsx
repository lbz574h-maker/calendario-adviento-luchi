import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Disc3,
  ExternalLink,
  Film,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HelpCircle,
  Images,
  Lock,
  Mail,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Ticket,
  TreePine,
  Utensils,
  Wand2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GiftDoor } from '../types/calendar.ts';
import { audioEngine } from '../utils/audioEngine.ts';
import { getGiftTypeMeta } from './DoorTile.tsx';

function getEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('open.spotify.com')) {
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts.length >= 2) {
        return `https://open.spotify.com/embed/${parts[0]}/${parts[1]}?utm_source=generator`;
      }
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

interface GiftRevealModalProps {
  door: GiftDoor | null;
  isUnlocked: boolean;
  senderName: string;
  onClose: () => void;
  onOpenDoor: (day: number) => void;
  onToggleFavorite: (day: number) => void;
  onRedeemVoucher: (day: number) => void;
  onSaveReaction: (day: number, note: string) => void;
}

const WAVE_BARS = [16, 28, 22, 36, 18, 34, 24, 38, 20, 32, 26, 36, 18, 30, 22, 28, 16, 26];

const BURST_SPARKS = [
  { x: -85, y: -70, color: 'bg-amber-300' },
  { x: 88, y: -75, color: 'bg-sky-300' },
  { x: -115, y: 10, color: 'bg-amber-200' },
  { x: 112, y: -8, color: 'bg-amber-300' },
  { x: -50, y: -102, color: 'bg-sky-200' },
  { x: 54, y: -96, color: 'bg-rose-200' },
];

export function GiftRevealModal({
  door,
  isUnlocked,
  senderName,
  onClose,
  onOpenDoor,
  onToggleFavorite,
  onRedeemVoucher,
  onSaveReaction,
}: GiftRevealModalProps) {
  const [stageRevealed, setStageRevealed] = useState(false);
  const [isOpeningAnim, setIsOpeningAnim] = useState(false);
  const [candleSparks, setCandleSparks] = useState(0);
  const [riddleShown, setRiddleShown] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [selectedSongIdx, setSelectedSongIdx] = useState(0);
  const [bookPageIdx, setBookPageIdx] = useState(0);
  const [bookDir, setBookDir] = useState(1);
  const [thingsShowAll, setThingsShowAll] = useState(false);
  const [collageLightboxIdx, setCollageLightboxIdx] = useState<number | null>(null);
  const [collageStoryStep, setCollageStoryStep] = useState(0);
  const [gradSlideIdx, setGradSlideIdx] = useState(0);
  const [gradSlideDir, setGradSlideDir] = useState(1);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [ticketCut, setTicketCut] = useState(false);
  const [demoVinylSpin, setDemoVinylSpin] = useState(false);
  const [reactionDraft, setReactionDraft] = useState('');
  const [reactionSavedFeedback, setReactionSavedFeedback] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gradAudioRef = useRef<HTMLAudioElement | null>(null);
  const gradPlayTokenRef = useRef(0);
  const gradLoadedIdxRef = useRef<number | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const reactionInputRef = useRef<HTMLInputElement | null>(null);

  const stopGraduationAudio = () => {
    gradPlayTokenRef.current += 1;
    gradLoadedIdxRef.current = null;
    if (gradAudioRef.current) {
      gradAudioRef.current.onplay = null;
      gradAudioRef.current.onpause = null;
      gradAudioRef.current.onended = null;
      gradAudioRef.current.onerror = null;
      gradAudioRef.current.pause();
      gradAudioRef.current.removeAttribute('src');
      gradAudioRef.current.load();
      gradAudioRef.current = null;
    }
    setIsAudioPlaying(false);
  };

  const startGraduationSong = (idx: number, optionsOverride?: GiftDoor['songOptions']) => {
    const options = optionsOverride || door?.songOptions || [];
    const chosen = options[idx];
    if (!chosen) return;

    // If the same song is already loaded, toggle pause/resume cleanly
    if (gradAudioRef.current && gradLoadedIdxRef.current === idx) {
      if (!gradAudioRef.current.paused) {
        gradAudioRef.current.pause();
        setIsAudioPlaying(false);
      } else {
        audioEngine.stopAmbient();
        const token = gradPlayTokenRef.current;
        setIsAudioPlaying(true);
        void gradAudioRef.current.play().catch(() => {
          if (gradPlayTokenRef.current === token) {
            setIsAudioPlaying(false);
          }
        });
      }
      return;
    }

    // Tear down any previous audio instance so stale events cannot override new playback
    const token = ++gradPlayTokenRef.current;
    if (gradAudioRef.current) {
      gradAudioRef.current.onplay = null;
      gradAudioRef.current.onpause = null;
      gradAudioRef.current.onended = null;
      gradAudioRef.current.onerror = null;
      gradAudioRef.current.pause();
      gradAudioRef.current.removeAttribute('src');
      gradAudioRef.current.load();
      gradAudioRef.current = null;
    }

    audioEngine.stopAmbient();
    gradLoadedIdxRef.current = idx;
    setSelectedSongIdx(idx);

    const nextAudio = new Audio(chosen.audioUrl);
    nextAudio.preload = 'auto';
    nextAudio.onplay = () => {
      if (gradPlayTokenRef.current === token) {
        setIsAudioPlaying(true);
      }
    };
    nextAudio.onpause = () => {
      if (gradPlayTokenRef.current === token) {
        setIsAudioPlaying(false);
      }
    };
    nextAudio.onended = () => {
      if (gradPlayTokenRef.current === token) {
        setIsAudioPlaying(false);
      }
    };
    nextAudio.onerror = () => {
      if (gradPlayTokenRef.current === token) {
        setIsAudioPlaying(false);
      }
    };

    gradAudioRef.current = nextAudio;
    setIsAudioPlaying(true);
    void nextAudio.play().catch(() => {
      if (gradPlayTokenRef.current === token) {
        setIsAudioPlaying(false);
      }
    });
  };

  useEffect(() => {
    if (!door) return;
    const alreadyOpened = Boolean(door.openedAt);
    // Every gift type has its own original opening animation when opened fresh
    const needsInteractiveStep = isUnlocked && !alreadyOpened;

    stopGraduationAudio();
    setStageRevealed(!needsInteractiveStep);
    setIsOpeningAnim(false);
    setCandleSparks(alreadyOpened ? 3 : 0);
    setRiddleShown(false);
    setIsAudioPlaying(false);
    setSelectedSongIdx(0);
    setBookPageIdx(0);
    setBookDir(1);
    setThingsShowAll(false);
    setCollageLightboxIdx(null);
    setCollageStoryStep(0);
    setGradSlideIdx(0);
    setGradSlideDir(1);
    setActiveVideoIdx(0);
    setTicketCut(Boolean(door.redeemedAt));
    setDemoVinylSpin(false);
    setReactionDraft(door.reactionNote || '');
    setReactionSavedFeedback(false);

    if (isUnlocked) {
      audioEngine.playDoorOpenSound();
      if (!alreadyOpened) {
        onOpenDoor(door.day);
      }
    }

    return () => {
      if (animTimerRef.current) {
        clearTimeout(animTimerRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      stopGraduationAudio();
    };
  }, [door?.day, isUnlocked]);

  // Auto-play default song when entering music-enabled gifts
  useEffect(() => {
    if (!isUnlocked || !stageRevealed || gradAudioRef.current) return;
    if (door?.type === 'graduation' && door.songOptions && door.songOptions.length > 0) {
      startGraduationSong(0, door.songOptions);
    } else if (
      (door?.type === 'song' ||
        door?.type === 'voucher' ||
        door?.type === 'anniversary' ||
        door?.type === 'date-voucher' ||
        door?.type === 'favorite-photo' ||
        door?.type === 'things-book' ||
        door?.type === 'kdrama-love' ||
        door?.type === 'reina-pepiada' ||
        door?.type === 'cinema-vinyl') &&
      door.audioDataUrl
    ) {
      startGraduationSong(0, [
        {
          title:
            door.songTitle ||
            (door.type === 'date-voucher'
              ? 'Heart to Heart'
              : door.type === 'favorite-photo'
                ? 'Sin Tu Amor'
                : door.type === 'voucher'
                  ? 'Last Christmas'
                  : door.type === 'things-book'
                    ? "I Just Can't Stop Loving You"
                    : door.type === 'kdrama-love'
                      ? 'ONLY'
                      : door.type === 'reina-pepiada'
                        ? 'Reina Pepiada'
                        : door.type === 'cinema-vinyl'
                          ? "Can't Help Falling in Love"
                          : door.type === 'song'
                            ? 'Nuestra Canción'
                            : 'Amor'),
          artist: door.songArtist || '',
          audioUrl: door.audioDataUrl,
        },
      ]);
    }
  }, [door?.day, door?.type, isUnlocked, stageRevealed]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (collageLightboxIdx !== null) {
          setCollageLightboxIdx(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, collageLightboxIdx]);

  if (!door) return null;

  const { label, Icon } = getGiftTypeMeta(door.type);

  const triggerAnimatedReveal = (delayMs = 880) => {
    if (isOpeningAnim) return;
    audioEngine.playSealBreakSound();
    setIsOpeningAnim(true);
    if (door.type === 'graduation' && door.songOptions && door.songOptions.length > 0 && !gradAudioRef.current) {
      startGraduationSong(0, door.songOptions);
    } else if (
      (door.type === 'song' ||
        door.type === 'voucher' ||
        door.type === 'anniversary' ||
        door.type === 'date-voucher' ||
        door.type === 'favorite-photo' ||
        door.type === 'things-book' ||
        door.type === 'kdrama-love' ||
        door.type === 'reina-pepiada' ||
        door.type === 'cinema-vinyl') &&
      door.audioDataUrl &&
      !gradAudioRef.current
    ) {
      startGraduationSong(0, [
        {
          title:
            door.songTitle ||
            (door.type === 'date-voucher'
              ? 'Heart to Heart'
              : door.type === 'favorite-photo'
                ? 'Sin Tu Amor'
                : door.type === 'voucher'
                  ? 'Last Christmas'
                  : door.type === 'things-book'
                    ? "I Just Can't Stop Loving You"
                    : door.type === 'kdrama-love'
                      ? 'ONLY'
                      : door.type === 'reina-pepiada'
                        ? 'Reina Pepiada'
                        : door.type === 'cinema-vinyl'
                          ? "Can't Help Falling in Love"
                          : door.type === 'song'
                            ? 'Nuestra Canción'
                            : 'Amor'),
          artist: door.songArtist || '',
          audioUrl: door.audioDataUrl,
        },
      ]);
    }
    if (animTimerRef.current) {
      clearTimeout(animTimerRef.current);
    }
    animTimerRef.current = window.setTimeout(() => {
      audioEngine.playDoorOpenSound();
      setStageRevealed(true);
      setIsOpeningAnim(false);
    }, delayMs);
  };

  const handleReplayAnimation = () => {
    if (audioRef.current) audioRef.current.pause();
    stopGraduationAudio();
    setIsOpeningAnim(false);
    setCandleSparks(0);
    setBookPageIdx(0);
    setThingsShowAll(false);
    setCollageStoryStep(0);
    setActiveVideoIdx(0);
    setTicketCut(false);
    setDemoVinylSpin(false);
    setStageRevealed(false);
  };

  const handlePopSpark = () => {
    const next = Math.min(3, candleSparks + 1);
    setCandleSparks(next);
    audioEngine.playCandleStepSound(next);
    if (next >= 3) {
      setTimeout(() => setStageRevealed(true), 520);
    }
  };

  const handleToggleAudio = () => {
    if (door.audioDataUrl && audioRef.current) {
      if (isAudioPlaying) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      } else {
        audioEngine.stopAmbient();
        setIsAudioPlaying(true);
        void audioRef.current.play().catch(() => {
          setIsAudioPlaying(false);
        });
      }
      return;
    }

    if (isAudioPlaying) {
      audioEngine.stopAmbient();
      setIsAudioPlaying(false);
    } else {
      audioEngine.startAmbient();
      setIsAudioPlaying(true);
    }
  };

  const handleSelectGraduationSong = (idx: number) => {
    startGraduationSong(idx);
  };

  const handleRedeem = () => {
    audioEngine.playVoucherRedeemSound();
    onRedeemVoucher(door.day);
  };

  const handleReactionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReaction(door.day, reactionDraft.trim());
    setReactionSavedFeedback(true);
    setTimeout(() => setReactionSavedFeedback(false), 2400);
  };

  const formattedDay = String(door.day).padStart(2, '0');

  // Book pagination helpers
  const bookReasons = door.bookPages || [];
  const totalBookSpreads = bookReasons.length + 2; // intro + reasons + outro
  const goToBookPage = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalBookSpreads - 1, nextIdx));
    if (clamped === bookPageIdx) return;
    setBookDir(clamped > bookPageIdx ? 1 : -1);
    setBookPageIdx(clamped);
    audioEngine.playSectionChime();
  };

  // 100-Cosas chaptered booklet helpers (10 items per chapter + cover + "Te amo" outro)
  const thingsChunkSize = 10;
  const totalThingsChapters = Math.ceil(bookReasons.length / thingsChunkSize);
  const totalThingsSpreads = totalThingsChapters + 2;
  const goToThingsPage = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalThingsSpreads - 1, nextIdx));
    if (clamped === bookPageIdx) return;
    setBookDir(clamped > bookPageIdx ? 1 : -1);
    setBookPageIdx(clamped);
    audioEngine.playSectionChime();
  };

  // Collage photos + dynamic story paragraphs
  const allCollagePhotos = [
    ...(door.imageDataUrl
      ? [{ url: door.imageDataUrl, caption: door.imageCaption || door.title }]
      : []),
    ...(door.collageImages || []),
  ];
  const storySegments = door.message
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#180308]/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-modal-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-amber-300/70 bg-[#fbf4e8] p-6 text-[#2c0d14] shadow-2xl sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar sorpresa"
            className="absolute top-5 right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-amber-300 bg-white text-[#5c232d] transition-colors hover:bg-amber-50 hover:text-[#2c0d14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <X className="h-5 w-5" />
          </button>

          {/* HEADER */}
          {door.type === 'song' && isUnlocked ? (
            <div className="flex flex-col items-center pt-1 text-center">
              <div className="relative flex flex-col items-center rounded-xl border-2 border-dashed border-[#b91c2b] bg-[#b91c2b] px-5 py-2 text-white shadow-md">
                <span className="font-display text-2xl leading-none font-bold tabular-nums">
                  {formattedDay}
                </span>
                <svg viewBox="0 0 44 20" className="mt-1 h-4 w-9" aria-hidden="true">
                  <path
                    d="M22 10 C12 2, 4 6, 8 13 C11 17, 18 14, 22 11 C26 14, 33 17, 36 13 C40 6, 32 2, 22 10 Z"
                    fill="#fef3c7"
                  />
                  <circle cx="22" cy="10" r="3" fill="#fbbf24" />
                </svg>
              </div>
              <p className="mt-3 text-xs font-semibold tracking-wide text-[#8c1d2e]">
                {door.subtitle || 'Regalo Especial'}
              </p>
              <h2
                id="gift-modal-title"
                className="font-display text-3xl font-semibold italic text-[#8c1d2e]"
              >
                {door.title}
              </h2>
              {door.imageCaption && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-white/90 px-4 py-2 text-xs italic text-[#6e3b44] shadow-xs">
                  {door.imageCaption}
                </div>
              )}
            </div>
          ) : (
            <div className="pr-12">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8c1d2e]">
                <Icon className="h-4 w-4 text-[#b45309]" aria-hidden="true" />
                <span className="tabular-nums">{door.day} de diciembre</span>
                <span aria-hidden="true">·</span>
                <span>{label}</span>
                <span aria-hidden="true">·</span>
                <span>{door.subtitle}</span>
              </div>
              <h2
                id="gift-modal-title"
                className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#2c0d14] sm:text-3xl"
              >
                {isUnlocked ? door.title : `Regalo del ${door.day} de diciembre`}
              </h2>
            </div>
          )}

          {/* LOCKED VIEW */}
          {!isUnlocked ? (
            <div className="mt-6 rounded-2xl border border-amber-300/70 bg-white/80 p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-[#8c1d2e]">
                <Lock className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#2c0d14]">
                Aún falta un poquito para abrir este regalo
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#5c363e]">
                Esta caja se abrirá el{' '}
                <strong className="font-semibold text-[#8c1d2e]">{door.day} de diciembre</strong>.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#8c1d2e] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
              >
                Volver al calendario
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* ============================================================
                  PRE-REVEAL ORIGINAL OPENING ANIMATIONS FOR EVERY GIFT TYPE
                 ============================================================ */}

              {/* 1. ENVELOPE: 3D Wax-Seal & Rising Letter */}
              {!stageRevealed && door.type === 'envelope' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#8b1724] via-[#6e101a] to-[#4a0910] px-6 py-9 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.4, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-2.5 w-2.5 rounded-full ${sp.color} shadow-[0_0_8px_rgba(253,224,71,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="relative mt-4 h-44 w-72 sm:w-80" style={{ perspective: '1000px' }}>
                    <div className="absolute inset-0 rounded-2xl border-2 border-amber-200/80 bg-[#e9d7bc] shadow-2xl" />
                    <motion.div
                      initial={{ y: 14, scale: 0.94, opacity: 0.9 }}
                      animate={
                        isOpeningAnim
                          ? { y: -58, scale: 1.02, opacity: 1 }
                          : { y: 14, scale: 0.94, opacity: 0.9 }
                      }
                      transition={{
                        delay: isOpeningAnim ? 0.24 : 0,
                        duration: 0.62,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="absolute inset-x-3.5 top-3 z-10 flex h-36 flex-col items-center justify-center rounded-xl border border-amber-300/80 bg-[#fffdf8] px-4 shadow-md"
                    >
                      <Heart className="h-5 w-5 fill-[#b91c2b] text-[#b91c2b]" />
                      <p className="mt-1.5 font-display text-sm font-semibold text-[#8c1d2e]">
                        Para Luciana
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6e474f]">
                        {door.subtitle || 'Carta navideña'}
                      </p>
                    </motion.div>

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
                    >
                      <div
                        className="absolute inset-0 bg-[#fbf4e8]"
                        style={{ clipPath: 'polygon(0 0, 50% 56%, 0 100%)' }}
                      />
                      <div
                        className="absolute inset-0 bg-[#f4e7d2]"
                        style={{ clipPath: 'polygon(100% 0, 50% 56%, 100% 100%)' }}
                      />
                      <div
                        className="absolute inset-0 border-t border-amber-300/60 bg-gradient-to-t from-[#f2e2c8] to-[#fbf4e8]"
                        style={{ clipPath: 'polygon(0 100%, 50% 44%, 100% 100%)' }}
                      />
                    </div>

                    <motion.div
                      initial={{ rotateX: 0 }}
                      animate={isOpeningAnim ? { rotateX: 180 } : { rotateX: 0 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d' }}
                      className={`pointer-events-none absolute inset-x-0 top-0 h-28 ${
                        isOpeningAnim ? 'z-[5]' : 'z-30'
                      }`}
                    >
                      <div
                        className="h-full w-full rounded-t-2xl bg-gradient-to-b from-[#fffaf1] to-[#eedcc0] shadow-md"
                        style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                      />
                    </motion.div>

                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(950)}
                      disabled={isOpeningAnim}
                      animate={
                        isOpeningAnim
                          ? { scale: 0, opacity: 0, rotate: -18 }
                          : { scale: [1, 1.05, 1], opacity: 1, rotate: 0 }
                      }
                      transition={
                        isOpeningAnim
                          ? { duration: 0.3, ease: 'easeIn' }
                          : { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }
                      }
                      aria-label="Romper sello de lacre y abrir carta"
                      className="absolute top-[42%] left-1/2 z-40 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-[#dc2626] via-[#b91c2b] to-[#7f101a] text-amber-200 shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform hover:scale-110 active:scale-95"
                    >
                      <Heart className="h-7 w-7 fill-amber-200 text-amber-200" />
                    </motion.button>
                  </div>

                  <p className="mt-6 text-sm font-medium text-amber-100">
                    {isOpeningAnim
                      ? 'Abriendo tu carta con mucho cariño...'
                      : 'Toca el sello de corazón para abrir tu carta'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(950)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300 disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo sobre...' : 'Romper sello y abrir carta'}
                  </button>
                </div>
              )}

              {/* 2. GRADUATION: Cap Toss & Golden Diploma Celebration */}
              {!stageRevealed && door.type === 'graduation' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#0e294b] via-[#133b69] to-[#0a1d36] px-6 py-10 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 10 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x * 1.15, y: sp.y * 1.15 }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_10px_rgba(125,211,252,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  <motion.div
                    animate={
                      isOpeningAnim
                        ? { y: -95, rotate: 360, scale: 1.25, opacity: 0 }
                        : { y: [0, -6, 0], rotate: [-2, 2, -2] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
                        : { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
                    }
                    className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-amber-300/60 bg-amber-400/15 shadow-[0_0_28px_rgba(251,191,36,0.3)]"
                  >
                    <GraduationCap className="h-14 w-14 text-amber-300" />
                  </motion.div>

                  {/* Rolled Diploma */}
                  <motion.div
                    animate={isOpeningAnim ? { scale: 1.1, y: 10 } : { scale: 1 }}
                    className="mt-5 flex items-center gap-2 rounded-full border border-amber-300/60 bg-[#fff9ec] px-5 py-2 text-xs font-bold tracking-wide text-[#0e294b] shadow-md"
                  >
                    <span>DIPLOMA DE GRADUADA · PROMOCIÓN</span>
                  </motion.div>

                  <p className="mt-5 font-display text-lg text-sky-100">
                    {isOpeningAnim ? '¡Lo lograste, mi graduada hermosa!' : 'Un homenaje especial para tu graduación'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(920)}
                    disabled={isOpeningAnim}
                    className="mt-5 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#0e294b] shadow-md transition-colors hover:bg-amber-300 disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Celebrando tu logro...' : '¡Lanzar birrete y abrir regalo!'}
                  </button>
                </div>
              )}

              {/* 3. BOOK: 3D Hardcover Love Book Opening */}
              {!stageRevealed && door.type === 'book' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#4a0c19] via-[#340811] to-[#23050b] px-6 py-10 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.4, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-2.5 w-2.5 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="relative h-56 w-44" style={{ perspective: '1200px' }}>
                    {/* Inner Cream Page Backing */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center rounded-r-xl rounded-l-sm border-2 border-amber-300/60 bg-[#fdf7eb] p-4 text-[#2c0d14] shadow-xl">
                      <Heart className="h-6 w-6 fill-[#8c1d2e] text-[#8c1d2e]" />
                      <p className="mt-2 font-display text-sm italic text-[#8c1d2e]">Para ti...</p>
                    </div>

                    {/* Swinging Hardcover */}
                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(920)}
                      disabled={isOpeningAnim}
                      initial={{ rotateY: 0 }}
                      animate={isOpeningAnim ? { rotateY: -150 } : { rotateY: [0, -6, 0] }}
                      transition={
                        isOpeningAnim
                          ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
                          : { repeat: Infinity, duration: 3.2, ease: 'easeInOut' }
                      }
                      style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
                      aria-label="Abrir librito de razones"
                      className="absolute inset-0 flex flex-col items-center justify-between rounded-r-xl rounded-l-sm border-2 border-amber-300/80 bg-gradient-to-br from-[#8c1d2e] via-[#6e1221] to-[#4a0b15] p-5 text-center shadow-2xl"
                    >
                      <div className="h-full w-full rounded-lg border border-amber-300/45 p-3 flex flex-col items-center justify-between">
                        <span className="text-[10px] font-bold tracking-widest text-amber-200 uppercase">
                          Edición Luciana
                        </span>
                        <div>
                          <BookOpen className="mx-auto h-9 w-9 text-amber-300" />
                          <p className="mt-2 font-display text-xs leading-snug font-semibold text-[#fff8ec]">
                            {door.bookIntro || '10 razones por las que me gustas y te amo'}
                          </p>
                        </div>
                        <span className="text-[11px] italic text-amber-200/85">Con amor, Luis</span>
                      </div>
                    </motion.button>
                  </div>

                  <p className="mt-6 text-sm text-amber-100">
                    {isOpeningAnim
                      ? 'Abriendo la primera página...'
                      : 'Toca la portada del librito para leerlo página por página'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(920)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300 disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo páginas...' : 'Abrir librito'}
                  </button>
                </div>
              )}

              {/* 4. COLLAGE: Tied Polaroid Stack Fanning Out */}
              {!stageRevealed && door.type === 'collage' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#174631] via-[#103424] to-[#0a2318] px-6 py-10 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.4, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-2.5 w-2.5 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="relative h-44 w-56">
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: -70, y: -12, rotate: -18, opacity: 0.9 }
                          : { x: -12, y: 4, rotate: -8 }
                      }
                      transition={{ duration: 0.7 }}
                      className="absolute inset-x-6 top-2 h-36 rounded-xl border border-amber-200 bg-white/95 shadow-lg"
                    />
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 70, y: -10, rotate: 18, opacity: 0.9 }
                          : { x: 12, y: 4, rotate: 8 }
                      }
                      transition={{ duration: 0.7 }}
                      className="absolute inset-x-6 top-2 h-36 rounded-xl border border-amber-200 bg-white/95 shadow-lg"
                    />
                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(860)}
                      disabled={isOpeningAnim}
                      animate={isOpeningAnim ? { scale: 1.08, y: -14 } : { scale: 1 }}
                      transition={{ duration: 0.6 }}
                      className="relative z-10 mx-auto mt-2 flex h-36 w-44 flex-col items-center justify-center rounded-xl border-2 border-amber-300 bg-[#fff9f0] p-3 text-[#2c0d14] shadow-xl"
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-[#1b5f8e]">
                        <Images className="h-8 w-8" />
                      </div>
                      <p className="mt-2 font-display text-xs font-semibold text-[#8c1d2e]">
                        6 recuerdos especiales
                      </p>
                      <span className="mt-1 rounded-full bg-amber-300/70 px-2.5 py-0.5 text-[10px] font-bold text-[#2c0d14]">
                        Atados con amor
                      </span>
                    </motion.button>
                  </div>

                  <p className="mt-4 text-sm text-emerald-100">
                    {isOpeningAnim
                      ? 'Desplegando nuestro collage de recuerdos...'
                      : 'Desata el lazo para desplegar todas las fotos'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(860)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300 disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Desplegando fotos...' : 'Desatar y ver collage'}
                  </button>
                </div>
              )}

              {/* 5. SONG: Vinyl Sliding Out of Sleeve */}
              {!stageRevealed && door.type === 'song' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#991b27] via-[#75111b] to-[#4a0910] px-6 py-10 text-center text-white shadow-inner">
                  <div className="relative flex h-44 w-64 items-center justify-center">
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 68, rotate: 360, scale: 1.05 }
                          : { x: 34, rotate: 20 }
                      }
                      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                      className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-neutral-800 bg-neutral-950 shadow-2xl"
                    >
                      <div className="h-24 w-24 rounded-full border border-white/15" />
                      <div className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-[#b91c2b] text-amber-200">
                        <Disc3 className="h-6 w-6" />
                      </div>
                    </motion.div>

                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(880)}
                      disabled={isOpeningAnim}
                      className="relative z-10 -ml-20 flex h-40 w-40 flex-col items-center justify-center rounded-xl border-2 border-amber-300/80 bg-[#fff9f2] p-3 text-[#8c1d2e] shadow-2xl"
                    >
                      <Music className="h-9 w-9 text-[#b91c2b]" />
                      <p className="mt-2 font-display text-sm font-semibold leading-tight">
                        {door.songTitle || 'Nuestra canción'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5c363e]">{door.songArtist}</p>
                    </motion.button>
                  </div>

                  <p className="mt-4 text-sm text-amber-100">
                    {isOpeningAnim
                      ? 'Preparando el tocadiscos...'
                      : 'Saca el disco de vinilo para escuchar esta dedicatoria'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(880)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                  >
                    {isOpeningAnim ? 'Colocando vinilo...' : 'Sacar disco y abrir'}
                  </button>
                </div>
              )}

              {/* 6. PHOTO: Instant Camera Flash & Developing Polaroid */}
              {!stageRevealed && door.type === 'photo' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#3d111a] to-[#24070d] px-6 py-10 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <motion.div
                      initial={{ opacity: 0.95 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.55 }}
                      className="pointer-events-none absolute inset-0 z-30 bg-white"
                    />
                  )}
                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(780)}
                    disabled={isOpeningAnim}
                    animate={isOpeningAnim ? { scale: 1.06, y: -8 } : { scale: 1 }}
                    className="flex h-32 w-44 flex-col items-center justify-center rounded-2xl border-2 border-amber-300 bg-[#fbf4e8] p-4 text-[#2c0d14] shadow-2xl"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#8c1d2e] bg-[#2c0d14] text-amber-300">
                      <Camera className="h-7 w-7" />
                    </div>
                    <span className="mt-2 font-display text-xs font-semibold text-[#8c1d2e]">
                      Cámara de recuerdos
                    </span>
                  </motion.button>
                  <p className="mt-5 text-sm text-amber-100">
                    {isOpeningAnim ? '¡Clic! Revelando Polaroid...' : 'Toma la instantánea para revelar la foto'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(780)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                  >
                    {isOpeningAnim ? 'Revelando foto...' : 'Revelar foto Polaroid'}
                  </button>
                </div>
              )}

              {/* 7. VOUCHER: Golden Ticket Tear-Along Perforation (Extra royal styling on Day 5) */}
              {!stageRevealed && door.type === 'voucher' && (
                <div
                  className={`relative flex flex-col items-center overflow-hidden rounded-3xl border px-6 py-10 text-center text-white shadow-inner ${
                    door.day === 5
                      ? 'border-sky-300/70 bg-gradient-to-b from-[#0b2f4d] via-[#174f7a] to-[#3f0e22]'
                      : 'border-amber-300/70 bg-gradient-to-b from-[#5a1220] to-[#320810]'
                  }`}
                >
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.5, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.78, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_12px_rgba(253,224,71,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  {door.day === 5 && (
                    <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                      <Crown className="h-3.5 w-3.5 text-amber-300" />
                      <span>Pase VIP · Día 5 para Luchi</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(820)}
                    disabled={isOpeningAnim}
                    aria-label="Cortar ticket navideño"
                    className="group flex items-center transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-90"
                  >
                    <motion.div
                      animate={isOpeningAnim ? { x: -24, rotate: -8, opacity: 0.7 } : { x: 0 }}
                      transition={{ duration: 0.65 }}
                      className={`flex h-32 w-52 flex-col items-center justify-center rounded-l-2xl border-2 border-r-0 border-dashed px-3.5 py-4 text-[#2c0d14] shadow-xl ${
                        door.day === 5
                          ? 'border-sky-400 bg-gradient-to-br from-[#f0f9ff] via-[#fffdf7] to-[#fef3c7]'
                          : 'border-amber-400 bg-[#fff8ec]'
                      }`}
                    >
                      {door.day === 5 ? (
                        <Crown className="h-7 w-7 text-[#0369a1]" />
                      ) : (
                        <Ticket className="h-7 w-7 text-[#b45309]" />
                      )}
                      <p className="mt-1.5 font-display text-xs font-bold text-[#8c1d2e]">
                        {door.day === 5 ? 'VALE SÍ A TODO' : 'VALE NAVIDEÑO'}
                      </p>
                      <span className="mt-0.5 line-clamp-2 text-[10px] font-semibold text-[#5c363e]">
                        {door.day === 12 ? 'Salida Navideña · 12 Dic' : door.voucherLabel || door.title}
                      </span>
                    </motion.div>
                    <motion.div
                      animate={isOpeningAnim ? { x: 36, rotate: 16, opacity: 0 } : { x: 0 }}
                      transition={{ duration: 0.65 }}
                      className="flex h-32 w-20 flex-col items-center justify-center rounded-r-2xl border-2 border-dashed border-amber-400 bg-amber-300 text-[#2c0d14] shadow-xl"
                    >
                      <Scissors className="h-5 w-5 transition-transform group-hover:rotate-12" />
                      <span className="mt-1 text-[10px] font-bold uppercase">Cortar</span>
                    </motion.div>
                  </button>
                  <p className="mt-5 text-sm text-amber-100">
                    {isOpeningAnim
                      ? 'Cortando tu cupón especial...'
                      : door.day === 5
                        ? 'Corta este ticket VIP para activar tus deseos del día :3'
                        : 'Toca o corta el talón dorado para ver tu vale'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(820)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                  >
                    {isOpeningAnim ? 'Validando vale...' : 'Cortar y abrir vale'}
                  </button>
                </div>
              )}

              {/* 8. VOICE: Retro Christmas Cassette Winding */}
              {!stageRevealed && door.type === 'voice' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#1a4d6e] to-[#0f2f45] px-6 py-10 text-center text-white shadow-inner">
                  <motion.div
                    animate={isOpeningAnim ? { scale: 1.07 } : { scale: 1 }}
                    className="flex h-32 w-56 flex-col justify-between rounded-2xl border-2 border-amber-300 bg-[#fbf4e8] p-4 text-[#2c0d14] shadow-2xl"
                  >
                    <div className="rounded-lg bg-[#8c1d2e] px-2 py-1 text-[10px] font-bold text-amber-100">
                      NOTA DE VOZ · PARA LUCIANA
                    </div>
                    <div className="flex items-center justify-around">
                      {[0, 1].map((reel) => (
                        <motion.span
                          key={reel}
                          animate={isOpeningAnim ? { rotate: 360 } : { rotate: 0 }}
                          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                          className="flex h-9 w-9 items-center justify-center rounded-full border-4 border-[#2c0d14] bg-amber-200"
                        >
                          <span className="h-2 w-2 rounded-full bg-[#2c0d14]" />
                        </motion.span>
                      ))}
                    </div>
                  </motion.div>
                  <p className="mt-5 text-sm text-sky-100">
                    {isOpeningAnim ? 'Reproduciendo cinta navideña...' : 'Pon el cassette para escuchar el mensaje'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(820)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                  >
                    {isOpeningAnim ? 'Iniciando cinta...' : 'Poner cassette y escuchar'}
                  </button>
                </div>
              )}

              {/* 9. FOLDED NOTE: Origami Unfold */}
              {!stageRevealed && door.type === 'note' && (
                <div className="flex flex-col items-center rounded-3xl border border-amber-300/70 bg-[#f3e7d5] p-8 text-center">
                  <motion.div
                    animate={
                      isOpeningAnim
                        ? { rotateX: 0, scale: 1.15, rotate: 0 }
                        : { rotateX: 12, scale: 1, rotate: 2 }
                    }
                    transition={{ duration: 0.65 }}
                    className="flex h-28 w-44 flex-col items-center justify-center rounded-xl border border-amber-400/70 bg-white shadow-md"
                  >
                    <Sparkles className="h-7 w-7 text-[#8c1d2e]" />
                    <span className="mt-2 font-display text-sm font-semibold text-[#2c0d14]">
                      Nota doblada
                    </span>
                  </motion.div>
                  <p className="mt-5 text-sm text-[#5c363e]">
                    Hay un mensaje guardado dentro de esta nota navideña.
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(680)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-[#8c1d2e] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
                  >
                    {isOpeningAnim ? 'Desdoblando...' : 'Desdoblar nota'}
                  </button>
                </div>
              )}

              {/* 10. CANDLE WISH INTERACTION (Upgraded 3 Glowing Candles Ritual) */}
              {!stageRevealed && door.type === 'candle' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-[#0b291e] via-[#133e2b] to-[#1f0a12] px-6 py-9 text-center text-white shadow-2xl">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 50% 35%, rgba(251,191,36,0.22), transparent 55%)',
                    }}
                  />
                  <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-amber-400/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Ritual de los 3 deseos · 17 de diciembre</span>
                  </span>

                  {/* 3 Interactive Christmas Candles */}
                  <div className="relative z-10 mt-6 flex items-end justify-center gap-5 sm:gap-7">
                    {[1, 2, 3].map((step) => {
                      const lit = candleSparks >= step;
                      const heightClass = step === 2 ? 'h-24' : 'h-18';
                      return (
                        <button
                          key={step}
                          type="button"
                          disabled={lit}
                          onClick={handlePopSpark}
                          aria-label={`Soplar y pedir deseo en vela ${step}`}
                          className="group flex flex-col items-center focus-visible:outline-none"
                        >
                          {/* Glowing Animated Flame */}
                          <div className="relative flex h-12 w-12 items-center justify-center">
                            {lit ? (
                              <motion.div
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: [1, 1.16, 0.96, 1], y: [0, -3, 0], opacity: 1 }}
                                transition={{ repeat: Infinity, duration: 1.6 + step * 0.2 }}
                                className="flex flex-col items-center"
                              >
                                <span className="absolute inset-0 rounded-full bg-amber-300/35 blur-md" />
                                <Flame className="relative h-9 w-9 fill-amber-300 text-amber-200 drop-shadow-[0_0_16px_rgba(253,224,71,0.95)]" />
                              </motion.div>
                            ) : (
                              <Flame className="h-8 w-8 text-emerald-200/35 transition-transform group-hover:scale-110 group-hover:text-amber-200/75" />
                            )}
                          </div>

                          {/* Candle Body */}
                          <div
                            className={`relative w-12 rounded-t-xl border-2 transition-all ${heightClass} ${
                              lit
                                ? 'border-amber-200 bg-gradient-to-b from-[#fffdf6] via-[#fde68a] to-[#f59e0b] shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                                : 'border-emerald-200/35 bg-gradient-to-b from-[#fff7e6]/80 to-[#d6c2a1]/80 group-hover:border-amber-300/80'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="mx-auto mt-1 block h-1.5 w-6 rounded-full bg-amber-900/20"
                            />
                            <span className="mt-3 block font-display text-xs font-bold text-[#4a0b15]">
                              #{step}
                            </span>
                          </div>
                          <div className="h-2.5 w-14 rounded-b-lg bg-amber-400/90 shadow-md" />
                        </button>
                      );
                    })}
                  </div>

                  <p className="relative z-10 mt-6 font-display text-lg font-semibold text-amber-100">
                    {candleSparks >= 3
                      ? '¡Deseos mágicos concedidos! Abriendo...'
                      : `Toca cada velita para pedir un deseo (${candleSparks}/3)`}
                  </p>
                  <p className="relative z-10 mt-1 text-xs text-emerald-100/85">
                    Cuando prendas y soples las 3 velitas, tengo una preguntita para ti :3
                  </p>
                  <div className="relative z-10 mt-5 flex items-center gap-3">
                    {[1, 2, 3].map((step) => {
                      const lit = candleSparks >= step;
                      return (
                        <button
                          key={step}
                          type="button"
                          disabled={lit}
                          onClick={handlePopSpark}
                          aria-label={`Velita ${step}`}
                          className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all ${
                            lit
                              ? 'scale-105 border-amber-200 bg-amber-300 text-[#2c0d14] shadow-[0_0_16px_rgba(253,224,71,0.7)]'
                              : 'border-amber-200/60 bg-white/10 text-amber-100 hover:scale-105 hover:bg-white/20'
                          }`}
                        >
                          {lit ? <Check className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 11. RIDDLE: Shaking Crystal Snowglobe */}
              {!stageRevealed && door.type === 'riddle' && (
                <div className="flex flex-col items-center rounded-3xl border border-amber-300/70 bg-gradient-to-b from-[#4a0b17] to-[#2b060d] p-8 text-center text-white shadow-inner">
                  <motion.div
                    animate={
                      isOpeningAnim
                        ? { rotate: [-12, 12, -10, 10, 0], scale: [1, 1.08, 1] }
                        : { rotate: 0 }
                    }
                    transition={{ duration: 0.7 }}
                    className="flex flex-col items-center"
                  >
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-sky-200/70 bg-gradient-to-b from-sky-300/25 to-white/10 shadow-[0_0_24px_rgba(125,211,252,0.3)]">
                      <HelpCircle className="h-11 w-11 text-amber-300" />
                    </div>
                    <div className="mt-1 h-4 w-20 rounded-md bg-amber-400/90" />
                  </motion.div>
                  <p className="mt-5 text-sm text-amber-100">
                    {isOpeningAnim
                      ? 'Agitando la bola de nieve mágica...'
                      : 'Agita la bola de nieve para descubrir la adivinanza'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(780)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                  >
                    {isOpeningAnim ? 'Revelando pista...' : 'Agitar bola de nieve'}
                  </button>
                </div>
              )}

              {/* 12. ANNIVERSARY (DAY 21 · 9 MESES): Glowing Heart Medallion & Floating Petals */}
              {!stageRevealed && door.type === 'anniversary' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border-2 border-rose-300/60 bg-gradient-to-b from-[#69102b] via-[#47091c] to-[#26030d] px-6 py-10 text-center text-white shadow-inner">
                  {/* Ambient floating twinkling hearts & stars */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    {[
                      { left: '12%', top: '18%', delay: 0 },
                      { left: '84%', top: '22%', delay: 0.7 },
                      { left: '20%', top: '76%', delay: 1.2 },
                      { left: '78%', top: '72%', delay: 0.4 },
                      { left: '50%', top: '12%', delay: 1.5 },
                    ].map((pt, idx) => (
                      <motion.div
                        key={idx}
                        animate={{ y: [0, -10, 0], opacity: [0.35, 0.85, 0.35], scale: [0.9, 1.15, 0.9] }}
                        transition={{ repeat: Infinity, duration: 3 + idx * 0.4, delay: pt.delay }}
                        style={{ left: pt.left, top: pt.top }}
                        className="absolute"
                      >
                        <Heart className="h-4 w-4 fill-rose-300/70 text-rose-200/80" />
                      </motion.div>
                    ))}
                  </div>

                  {/* Burst sparks & hearts on click */}
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -110, y: -80, color: 'text-rose-300 fill-rose-400' },
                        { x: 112, y: -76, color: 'text-amber-300 fill-amber-300' },
                        { x: -130, y: 12, color: 'text-pink-200 fill-pink-300' },
                        { x: 128, y: 18, color: 'text-rose-200 fill-rose-300' },
                        { x: -65, y: -115, color: 'text-amber-200 fill-amber-200' },
                        { x: 68, y: -110, color: 'text-sky-200 fill-sky-300' },
                        { x: -80, y: 85, color: 'text-rose-300 fill-rose-400' },
                        { x: 82, y: 82, color: 'text-amber-300 fill-amber-300' },
                      ].map((sp, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.5, x: sp.x, y: sp.y, rotate: idx % 2 === 0 ? 25 : -25 }}
                          transition={{ duration: 0.95, ease: 'easeOut' }}
                          className="absolute top-1/2 left-1/2"
                        >
                          <Heart className={`h-5 w-5 ${sp.color} drop-shadow-[0_0_8px_rgba(251,113,133,0.9)]`} />
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-rose-300/40 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-widest text-rose-100 uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Nuestro día 21 · Luciana & Luis</span>
                  </span>

                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(1020)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { scale: [1, 1.24, 0.2], rotate: [0, -6, 12], opacity: [1, 1, 0] }
                        : { scale: [1, 1.06, 1] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                    }
                    aria-label="Abrir sorpresa de 9 meses"
                    className="relative z-10 mt-6 flex h-36 w-36 flex-col items-center justify-center rounded-full border-2 border-amber-300/80 bg-gradient-to-br from-[#e11d48] via-[#be123c] to-[#881337] shadow-[0_0_40px_rgba(244,63,94,0.55)] transition-transform hover:scale-105 active:scale-95"
                  >
                    <span className="absolute -inset-2 rounded-full border border-rose-200/35" aria-hidden="true" />
                    <Heart className="h-11 w-11 fill-amber-200 text-amber-200 drop-shadow-sm" />
                    <span className="mt-1 font-display text-lg font-bold tracking-tight text-white">
                      9 Meses
                    </span>
                    <span className="text-[10px] font-semibold tracking-wider text-rose-100 uppercase">
                      21 · Mi vida
                    </span>
                  </motion.button>

                  <p className="relative z-10 mt-6 font-display text-lg text-rose-100">
                    {isOpeningAnim
                      ? 'Abriendo nuestros 9 meses juntos...'
                      : 'Toca nuestro corazón del 21 para celebrar'}
                  </p>
                  <p className="relative z-10 mt-1 text-xs text-rose-200/80">
                    Incluye nuestra canción, nuestras fotitos y una carta solo para ti
                  </p>

                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(1020)}
                    disabled={isOpeningAnim}
                    className="relative z-10 mt-5 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-rose-300 px-7 py-2.5 text-sm font-bold text-[#3b0714] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo con amor...' : 'Abrir regalo de 9 meses'}
                  </button>
                </div>
              )}

              {/* 13. DATE-VOUCHER (DAY 14 · 14 FEB 10 MESES + VALE SALCHIPAPA): Ribbon-Tied Memory Box & Peeking Ticket */}
              {!stageRevealed && door.type === 'date-voucher' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-b from-[#661128] via-[#4a0c1d] to-[#133957] px-6 py-10 text-center text-white shadow-inner">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -100, y: -78, color: 'bg-amber-300' },
                        { x: 102, y: -74, color: 'bg-sky-300' },
                        { x: -118, y: 14, color: 'bg-rose-300' },
                        { x: 116, y: 16, color: 'bg-amber-200' },
                        { x: -58, y: -104, color: 'bg-pink-300' },
                        { x: 60, y: -100, color: 'bg-sky-200' },
                      ].map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.5, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.5, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_10px_rgba(251,191,36,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/40 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-widest text-sky-100 uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>14 de febrero → 14 de diciembre · 10 meses</span>
                  </span>

                  {/* Interactive Keepsake Box + Rising Golden Ticket */}
                  <div className="relative mt-6 h-44 w-64">
                    {/* Peeking Golden Salchipapa Voucher */}
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { y: -56, rotate: -6, scale: 1.06 }
                          : { y: [-4, -10, -4], rotate: 4 }
                      }
                      transition={
                        isOpeningAnim
                          ? { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
                          : { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                      }
                      className="mx-auto flex h-24 w-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-500 bg-[#fff9ec] px-3 text-[#2c0d14] shadow-xl"
                    >
                      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#9e1c2b] uppercase">
                        <Ticket className="h-3.5 w-3.5 text-[#b45309]" />
                        <span>Vale Sorpresa</span>
                      </div>
                      <p className="mt-1 font-display text-sm font-bold text-[#2c0d14]">
                        14 FEB · 1er Beso
                      </p>
                      <span className="mt-0.5 text-[10px] font-semibold text-[#1b5f8e]">
                        + Premio especial
                      </span>
                    </motion.div>

                    {/* Velvet Box Base */}
                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(940)}
                      disabled={isOpeningAnim}
                      animate={isOpeningAnim ? { scale: 1.04, y: 6 } : { scale: 1 }}
                      className="relative z-10 -mt-6 flex h-28 w-full flex-col items-center justify-center rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-[#8c1d2e] via-[#6e1523] to-[#4a0b15] px-4 shadow-2xl transition-transform hover:scale-[1.02]"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-gradient-to-r from-amber-500/80 via-amber-200 to-amber-500/80"
                      />
                      <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-200 bg-[#be123c] text-amber-200 shadow-md">
                        <Heart className="h-5 w-5 fill-amber-200" />
                      </div>
                      <span className="relative z-10 mt-1.5 rounded-full bg-[#2c0d14]/85 px-3 py-0.5 text-[10px] font-bold tracking-wide text-amber-200">
                        Nuestra primera cita · Vilu
                      </span>
                    </motion.button>
                  </div>

                  <p className="mt-5 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? 'Abriendo recuerdo del 14 de febrero y tu vale...'
                      : 'Toca la cajita del 14 para sacar el recuerdo y tu vale'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(940)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300 disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Sacando sorpresa...' : 'Abrir recuerdo y vale'}
                  </button>
                </div>
              )}

              {/* 14. FAVORITE-PHOTO (DAY 18 · CUMPLEAÑOS SORPRESA 19): Celeste Foil Curtain & Balloon Reveal */}
              {!stageRevealed && door.type === 'favorite-photo' && (
                <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border-2 border-sky-300/75 bg-gradient-to-b from-[#08213d] via-[#0e3963] to-[#175587] px-6 py-10 text-center text-white shadow-inner">
                  {/* Metallic Celeste Fringe Foil Curtains parting on click */}
                  <motion.div
                    aria-hidden="true"
                    animate={isOpeningAnim ? { x: '-92%', opacity: 0.2 } : { x: '0%', opacity: 0.88 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 bg-[repeating-linear-gradient(90deg,rgba(56,189,248,0.22)_0px,rgba(56,189,248,0.22)_4px,rgba(255,255,255,0.14)_4px,rgba(255,255,255,0.14)_7px,rgba(14,116,144,0.28)_7px,rgba(14,116,144,0.28)_11px)]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={isOpeningAnim ? { x: '92%', opacity: 0.2 } : { x: '0%', opacity: 0.88 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-y-0 right-0 z-10 w-1/2 bg-[repeating-linear-gradient(90deg,rgba(14,116,144,0.28)_0px,rgba(14,116,144,0.28)_4px,rgba(255,255,255,0.14)_4px,rgba(255,255,255,0.14)_7px,rgba(56,189,248,0.22)_7px,rgba(56,189,248,0.22)_11px)]"
                  />

                  {/* Top Balloon Arch */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative z-20 -mt-3 mb-4 flex items-center justify-center gap-1.5"
                  >
                    {[
                      'from-slate-200 to-slate-400',
                      'from-sky-300 to-sky-500',
                      'from-blue-400 to-blue-700',
                      'from-sky-200 to-cyan-400',
                      'from-slate-100 to-slate-300',
                      'from-sky-300 to-blue-600',
                    ].map((tone, bIdx) => (
                      <motion.span
                        key={bIdx}
                        animate={
                          isOpeningAnim
                            ? { y: -36, scale: 1.08, opacity: 0.2 }
                            : { y: [0, bIdx % 2 === 0 ? -5 : -3, 0] }
                        }
                        transition={
                          isOpeningAnim
                            ? { duration: 0.8 }
                            : { repeat: Infinity, duration: 2.4 + bIdx * 0.25, ease: 'easeInOut' }
                        }
                        className={`h-8 w-6 rounded-full bg-gradient-to-b ${tone} border border-white/40 shadow-md`}
                      />
                    ))}
                  </div>

                  {/* Confetti Sparks on Open */}
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -110, y: -82, color: 'bg-sky-300' },
                        { x: 108, y: -76, color: 'bg-slate-100' },
                        { x: -125, y: 12, color: 'bg-cyan-300' },
                        { x: 120, y: 18, color: 'bg-sky-200' },
                        { x: -60, y: -110, color: 'bg-white' },
                        { x: 64, y: -104, color: 'bg-blue-300' },
                      ].map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.5, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_12px_rgba(125,211,252,0.95)]`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Triangular Banner Flags */}
                  <div className="relative z-20 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#08213d]">
                    {['F', 'E', 'L', 'I', 'Z', '19'].map((ch, i) => (
                      <span
                        key={i}
                        className={`flex h-7 w-6 items-center justify-center rounded-b-md border border-sky-200/70 shadow-sm ${
                          ch === '19'
                            ? 'bg-gradient-to-b from-slate-100 to-slate-300 text-[#0b2a4a]'
                            : 'bg-[#fffdf9] text-[#0e3963]'
                        }`}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>

                  {/* Interactive Center Photo Locket Button */}
                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(960)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { scale: [1, 1.12, 1.04], rotate: [0, -3, 2, 0] }
                        : { y: [0, -5, 0] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.9, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
                    }
                    aria-label="Abrir mi foto favorita juntos"
                    className="relative z-20 mt-6 flex h-36 w-36 flex-col items-center justify-center rounded-3xl border-2 border-sky-200/85 bg-gradient-to-br from-[#e0f2fe] via-[#bae6fd] to-[#7dd3fc] p-3 text-[#08213d] shadow-[0_0_38px_rgba(56,189,248,0.5)] transition-transform hover:scale-105 active:scale-95"
                  >
                    <Camera className="h-10 w-10 text-[#0c4a6e]" />
                    <span className="mt-1.5 font-display text-sm font-bold leading-tight">
                      Foto Favorita
                    </span>
                    <span className="mt-0.5 text-[10px] font-bold tracking-wider text-[#0369a1] uppercase">
                      18 Dic · 3 Meses
                    </span>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-sky-100">
                    {isOpeningAnim
                      ? 'Abriendo nuestra cortina celeste y tu recuerdo sorpresa...'
                      : 'Toca para abrir la cortina celeste y revelar tu sorpresa del 18'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(960)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-sky-300 via-cyan-200 to-slate-100 px-6 py-2.5 text-sm font-bold text-[#08213d] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Revelando sorpresa...' : 'Abrir mi foto favorita'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #15: THINGS-BOOK (DAY 20 · VELVET 100 COSAS DIARY + MJ BAD VINYL) */}
              {isUnlocked && !stageRevealed && door.type === 'things-book' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#140c1c] via-[#2b1024] to-[#111827] px-6 py-10 text-center shadow-2xl">
                  {/* Starlight & Musical Sparkle Backdrop */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 22% 24%, rgba(251,191,36,0.35), transparent 44%), radial-gradient(circle at 80% 74%, rgba(225,29,72,0.35), transparent 46%)',
                    }}
                  />

                  {/* Golden & Crimson Sparks on Open */}
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -115, y: -86, color: 'bg-amber-300' },
                        { x: 112, y: -80, color: 'bg-rose-400' },
                        { x: -124, y: 18, color: 'bg-sky-300' },
                        { x: 122, y: 14, color: 'bg-amber-200' },
                        { x: -64, y: -114, color: 'bg-white' },
                        { x: 68, y: -108, color: 'bg-rose-300' },
                      ].map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.5, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.65, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.88, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_14px_rgba(251,191,36,0.95)]`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Top Velvet Ribbon Tag */}
                  <div className="relative z-20 inline-flex items-center gap-2 rounded-full border border-amber-300/45 bg-amber-400/15 px-4 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                    <Music className="h-3.5 w-3.5 text-amber-300" />
                    <span>Edición Especial · 20 de Diciembre</span>
                  </div>

                  {/* Interactive Velvet Diary + Peeking BAD Vinyl Disc */}
                  <div
                    className="relative z-20 mt-7 flex h-56 w-64 items-center justify-center"
                    style={{ perspective: 1000 }}
                  >
                    {/* Peeking MJ BAD Vinyl Disc sliding out */}
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 68, rotate: 220, scale: 1.05 }
                          : { x: 40, rotate: 18 }
                      }
                      transition={{ duration: 0.92, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-[5px] border-neutral-900 bg-neutral-950 shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
                    >
                      {door.albumArtUrl ? (
                        <img
                          src={door.albumArtUrl}
                          alt="Vinilo Michael Jackson BAD"
                          referrerPolicy="no-referrer"
                          className="h-full w-full scale-[1.2] rounded-full object-cover object-center"
                        />
                      ) : (
                        <div className="h-full w-full rounded-full bg-rose-900" />
                      )}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-2 rounded-full border border-white/15"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-300 bg-[#140c1c]"
                      />
                    </motion.div>

                    {/* Hardcover Gold-Embossed Diary Button */}
                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(960)}
                      disabled={isOpeningAnim}
                      animate={
                        isOpeningAnim
                          ? { rotateY: -145, x: -24, opacity: 0.85 }
                          : { y: [0, -4, 0] }
                      }
                      transition={
                        isOpeningAnim
                          ? { duration: 0.9, ease: [0.16, 1, 0.3, 1] }
                          : { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
                      }
                      style={{ transformOrigin: 'left center' }}
                      aria-label="Abrir librito de 100 cosas que me recuerdan a ti"
                      className="relative z-10 -ml-10 flex h-52 w-40 flex-col items-center justify-between rounded-r-2xl rounded-l-md border-2 border-amber-300/85 bg-gradient-to-br from-[#7e1529] via-[#590d1c] to-[#2e0610] p-4 text-center shadow-[0_18px_40px_rgba(0,0,0,0.65)] transition-transform hover:scale-[1.03] active:scale-95"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-2 w-1 rounded-full bg-amber-300/45"
                      />
                      <span className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/70 bg-amber-400/20 text-amber-200">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <div className="space-y-1.5 px-1">
                        <p className="font-display text-2xl font-bold leading-none text-amber-200">
                          100
                        </p>
                        <p className="font-display text-xs font-semibold leading-snug text-[#fff5e8]">
                          cosas que me recuerdan a ti
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-black/25 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                        <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                        <span>Para Luchi</span>
                      </span>
                    </motion.button>
                  </div>

                  <p className="relative z-20 mt-6 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? 'Girando tu vinilo de Michael Jackson y abriendo nuestro librito...'
                      : 'Toca el librito para descubrir las 100 cosas que me recuerdan a ti'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(960)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-amber-200 to-rose-200 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo librito...' : 'Abrir mi librito y música'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #16: VIDEO-MEMORIES (DAY 15 · ROMANTIC FILM CLAPPERBOARD & CINEMA CURTAINS) */}
              {isUnlocked && !stageRevealed && door.type === 'video-memories' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-rose-300/45 bg-gradient-to-b from-[#2b0913] via-[#4c0e1e] to-[#1a060b] px-6 py-10 text-center text-white shadow-2xl">
                  {/* Warm Cinema Fairy Lights */}
                  <div aria-hidden="true" className="mb-4 flex items-center justify-center gap-3">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ opacity: [0.45, 1, 0.45], scale: [0.9, 1.15, 0.9] }}
                        transition={{ repeat: Infinity, duration: 1.8, delay: idx * 0.16 }}
                        className={`h-2.5 w-2.5 rounded-full ${
                          idx % 2 === 0
                            ? 'bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]'
                            : 'bg-rose-300 shadow-[0_0_10px_rgba(253,164,175,0.9)]'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Burst Sparks on Open */}
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -115, y: -78, color: 'bg-amber-300' },
                        { x: 112, y: -76, color: 'bg-rose-300' },
                        { x: -120, y: 20, color: 'bg-amber-200' },
                        { x: 120, y: 18, color: 'bg-white' },
                        { x: -55, y: -108, color: 'bg-rose-400' },
                        { x: 58, y: -106, color: 'bg-amber-300' },
                      ].map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.5, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_12px_rgba(253,224,71,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/35 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                    <Film className="h-3.5 w-3.5 text-rose-300" />
                    <span>Cine de Nuestra Historia · 15 de Diciembre</span>
                  </div>

                  {/* Animated Film Clapperboard Button */}
                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(960)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { scale: [1, 1.08, 1.02], y: [0, -8, 0] }
                        : { y: [0, -4, 0] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.9, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                    }
                    aria-label="Abrir función de nuestros videos favoritos"
                    className="relative z-20 mt-7 flex h-44 w-56 flex-col overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-[#19080e] shadow-[0_18px_38px_rgba(0,0,0,0.6)] transition-transform hover:scale-[1.03] active:scale-95"
                  >
                    {/* Animated Clapper Top Bar */}
                    <motion.div
                      animate={isOpeningAnim ? { rotate: [0, -28, 0, -14, 0] } : { rotate: -6 }}
                      transition={{ duration: 0.85, ease: 'easeInOut' }}
                      style={{ transformOrigin: 'bottom left' }}
                      className="h-9 w-full border-b-2 border-amber-300/70"
                      title="Claqueta"
                    >
                      <div
                        className="h-full w-full"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(-45deg, #fbbf24 0 14px, #2b0913 14px 28px)',
                        }}
                      />
                    </motion.div>

                    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/70 bg-rose-700/70 text-amber-200 shadow-inner">
                        <Play className="h-6 w-6 translate-x-0.5 fill-amber-200" />
                      </div>
                      <p className="font-display text-sm font-bold text-amber-100">
                        Nuestros {door.videos?.length || 5} Videos
                      </p>
                      <p className="text-[11px] text-rose-200/85">
                        Luces, cámara... ¡nosotros!
                      </p>
                    </div>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? '¡Acción! Encendiendo el proyector de nuestros recuerdos...'
                      : 'Toca la claqueta para ver algunos de mis videos favoritos juntos :3'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(960)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-rose-200 to-amber-200 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Preparando función...' : 'Ver nuestros videos'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #17: CHRISTMAS-FINALE (DAY 24 · GRAND MAGIC NOCHEBUENA GIFT BOX) */}
              {isUnlocked && !stageRevealed && door.type === 'christmas-finale' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-amber-300/85 bg-gradient-to-b from-[#0b291e] via-[#5e0d1d] to-[#1a060b] px-6 py-10 text-center text-white shadow-2xl">
                  {/* Twinkling Christmas String Lights */}
                  <div aria-hidden="true" className="mb-3 flex items-center justify-center gap-2.5">
                    {Array.from({ length: 11 }).map((_, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.2, 0.85] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: idx * 0.14 }}
                        className={`h-3 w-3 rounded-full ${
                          idx % 3 === 0
                            ? 'bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.95)]'
                            : idx % 3 === 1
                              ? 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.95)]'
                              : 'bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,0.95)]'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Grand Burst Sparks on Open */}
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -135, y: -95, color: 'bg-amber-300' },
                        { x: 135, y: -92, color: 'bg-rose-300' },
                        { x: -145, y: 12, color: 'bg-emerald-300' },
                        { x: 145, y: 16, color: 'bg-amber-200' },
                        { x: -75, y: -125, color: 'bg-white' },
                        { x: 78, y: -122, color: 'bg-amber-300' },
                        { x: -92, y: 85, color: 'bg-rose-400' },
                        { x: 96, y: 84, color: 'bg-emerald-300' },
                      ].map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.8, x: sp.x, y: sp.y }}
                          transition={{ duration: 1.0, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3.5 w-3.5 rounded-full ${sp.color} shadow-[0_0_16px_rgba(253,224,71,0.95)]`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Festive Mini Banner Flags */}
                  <div className="relative z-20 flex flex-wrap items-center justify-center gap-1 text-[10px] font-bold tracking-wider">
                    {['F', 'E', 'L', 'I', 'Z', '★', 'N', 'A', 'V', 'I', 'D', 'A', 'D'].map(
                      (ch, i) => (
                        <span
                          key={i}
                          className={`flex h-6 w-5 items-center justify-center rounded-b-md border border-amber-200/60 shadow-sm ${
                            ch === '★'
                              ? 'bg-amber-300 text-[#4a0b15]'
                              : i % 2 === 0
                                ? 'bg-[#b91c2b] text-white'
                                : 'bg-[#14532d] text-amber-100'
                          }`}
                        >
                          {ch}
                        </span>
                      ),
                    )}
                  </div>

                  {/* Magic 3D Christmas Eve Gift Box */}
                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(1080)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { scale: [1, 1.08, 1.02] }
                        : { y: [0, -5, 0] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 1.0, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
                    }
                    aria-label="Abrir el gran regalo mágico de Navidad"
                    className="relative z-20 mt-8 flex h-44 w-48 flex-col items-center justify-end"
                  >
                    {/* Glowing Star & Bow on Lid */}
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { y: -64, rotate: -14, opacity: 0.9 }
                          : { y: 0, rotate: 0, opacity: 1 }
                      }
                      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-20 flex w-52 flex-col items-center"
                    >
                      <div className="mb-1 flex items-center justify-center gap-1 rounded-full border border-amber-200 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 px-3 py-1 text-[#4a0b15] shadow-[0_0_24px_rgba(252,211,77,0.8)]">
                        <Star className="h-4 w-4 fill-[#b91c2b] text-[#b91c2b]" />
                        <span className="text-[10px] font-extrabold uppercase tracking-wider">
                          Día 24
                        </span>
                        <Star className="h-4 w-4 fill-[#b91c2b] text-[#b91c2b]" />
                      </div>
                      {/* Box Lid */}
                      <div className="relative h-8 w-full rounded-xl border-2 border-amber-200 bg-gradient-to-r from-[#d4a52e] via-[#fde047] to-[#ca8a04] shadow-lg">
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-[#b91c2b]"
                        />
                      </div>
                    </motion.div>

                    {/* Box Base */}
                    <div className="relative -mt-1 flex h-28 w-44 flex-col items-center justify-center overflow-hidden rounded-b-2xl border-2 border-amber-200/90 bg-gradient-to-br from-[#b91c2b] via-[#991b1b] to-[#5f0f19] shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 shadow-xs"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 bg-gradient-to-b from-amber-300 via-yellow-200 to-amber-300 shadow-xs"
                      />
                      <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-200 bg-[#14532d] text-amber-200 shadow-md">
                        <Gift className="h-5 w-5" />
                      </span>
                    </div>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? 'Abriendo tu gran regalo mágico de Navidad...'
                      : 'Toca la gran caja dorada para abrir nuestra primera Navidad juntos'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(1080)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-200 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo el gran día...' : 'Abrir el Gran Regalo'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #18: MYSTERY-CARD (DAY 3 · SECRET CLUE ENVELOPE & GIFT BAG) */}
              {isUnlocked && !stageRevealed && door.type === 'mystery-card' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-gradient-to-b from-[#230b33] via-[#3a1252] to-[#160721] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_12px_rgba(253,224,71,0.9)]`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Floating question sparks */}
                  <div aria-hidden="true" className="mb-3 flex items-center justify-center gap-3 text-amber-300">
                    {['?', '✦', '?', '✦', '?'].map((sym, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 2, delay: idx * 0.2 }}
                        className="font-display text-sm font-bold"
                      >
                        {sym}
                      </motion.span>
                    ))}
                  </div>

                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(900)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { rotateY: 180, scale: [1, 1.15, 0.95] }
                        : { rotate: [-2, 2, -2], y: [0, -5, 0] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.8, ease: 'easeInOut' }
                    }
                    aria-label="Abrir tarjetita misteriosa del Día 3"
                    className="relative z-20 mt-2 flex h-44 w-56 flex-col items-center justify-center rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-[#4f1970] via-[#34104c] to-[#1f0830] p-5 shadow-[0_0_38px_rgba(216,180,254,0.35)] transition-transform hover:scale-105 active:scale-95"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-400/20 text-amber-200 shadow-inner">
                      <HelpCircle className="h-9 w-9" />
                    </div>
                    <p className="mt-3 font-display text-base font-bold text-amber-200">
                      ¿Qué será...?
                    </p>
                    <span className="mt-1 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold tracking-wider text-purple-100 uppercase">
                      Pista secreta · Día 3
                    </span>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-purple-100">
                    {isOpeningAnim
                      ? 'Descifrando la pista misteriosa...'
                      : 'Toca la tarjeta secreta para descubrir dónde está tu regalo jijiji'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(900)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-purple-200 px-6 py-2.5 text-sm font-bold text-[#230b33] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo pista...' : 'Descubrir pista secreta'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #19: LOVE-VIDEO (DAY 6 · KISSES & MORNING LOVE REEL) */}
              {isUnlocked && !stageRevealed && door.type === 'love-video' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-rose-300/65 bg-gradient-to-b from-[#7b112c] via-[#570b1e] to-[#2e050f] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {[
                        { x: -105, y: -76 },
                        { x: 108, y: -72 },
                        { x: -115, y: 18 },
                        { x: 118, y: 16 },
                        { x: -55, y: -104 },
                        { x: 58, y: -102 },
                      ].map((sp, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.88, ease: 'easeOut' }}
                          className="absolute top-1/2 left-1/2"
                        >
                          <Heart className="h-5 w-5 fill-rose-300 text-rose-200" />
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/40 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-wider text-rose-100 uppercase">
                    <Heart className="h-3.5 w-3.5 fill-rose-300 text-rose-200" />
                    <span>Buenos días amorcito · 6 de diciembre</span>
                  </span>

                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(900)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { scale: [1, 1.18, 0.85], rotate: [0, -4, 4, 0] }
                        : { scale: [1, 1.05, 1] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                        : { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }
                    }
                    aria-label="Abrir videito especial de besitos"
                    className="relative z-20 mt-6 flex h-40 w-56 flex-col items-center justify-center rounded-3xl border-2 border-rose-200/80 bg-gradient-to-br from-[#be123c] via-[#9f1239] to-[#680b23] p-4 shadow-[0_0_36px_rgba(251,113,133,0.45)] transition-transform hover:scale-105"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-200 bg-white/20 text-amber-100 shadow-inner">
                      <Play className="h-7 w-7 translate-x-0.5 fill-amber-100" />
                    </div>
                    <p className="mt-2.5 font-display text-sm font-bold text-white">
                      Videito de tus besitos
                    </p>
                    <span className="mt-0.5 text-[11px] text-rose-100/90">
                      Especial de buenos días &lt;3
                    </span>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-rose-100">
                    {isOpeningAnim
                      ? 'Preparando tus besitos en pantalla...'
                      : 'Toca el corazón para ver este videito especial'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(900)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-200 via-amber-200 to-rose-200 px-6 py-2.5 text-sm font-bold text-[#4a0918] shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-70"
                  >
                    {isOpeningAnim ? 'Abriendo videito...' : 'Ver videito de amor <3'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #20: CURIOUS-VIDEO (DAY 7 · CONFIDENTIAL DATO CURIOSO VAULT) */}
              {isUnlocked && !stageRevealed && door.type === 'curious-video' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-amber-300/75 bg-gradient-to-b from-[#1f2937] via-[#31102f] to-[#111827] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.82, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-300/45 bg-pink-500/20 px-4 py-1 text-[11px] font-extrabold tracking-widest text-pink-200 uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Confidencial · Dato Curioso 👀</span>
                  </span>

                  <motion.button
                    type="button"
                    onClick={() => triggerAnimatedReveal(860)}
                    disabled={isOpeningAnim}
                    animate={
                      isOpeningAnim
                        ? { rotate: [-4, 6, -3, 0], scale: [1, 1.12, 0.96] }
                        : { y: [0, -5, 0] }
                    }
                    transition={
                      isOpeningAnim
                        ? { duration: 0.8 }
                        : { repeat: Infinity, duration: 2.3, ease: 'easeInOut' }
                    }
                    aria-label="Abrir dato curioso del 7 de diciembre"
                    className="relative z-20 mt-6 flex h-40 w-56 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-gradient-to-br from-[#fef3c7] via-[#fde68a] to-[#fbcfe8] p-4 text-[#2c0d14] shadow-2xl transition-transform hover:scale-105"
                  >
                    <span className="rounded-md bg-[#8c1d2e] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-200 uppercase">
                      Top Secret · TikTok
                    </span>
                    <Film className="mt-3 h-9 w-9 text-[#8c1d2e]" />
                    <p className="mt-2 font-display text-sm font-bold text-[#2c0d14]">
                      Dato curioso + video
                    </p>
                  </motion.button>

                  <p className="relative z-20 mt-6 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? 'Desclasificando anécdota jajajaja...'
                      : 'Toca el archivo secreto para ver qué pasó ese día 👀'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(860)}
                    disabled={isOpeningAnim}
                    className="relative z-20 mt-4 min-h-[44px] rounded-xl bg-amber-300 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-colors hover:bg-amber-200"
                  >
                    {isOpeningAnim ? 'Abriendo archivo...' : 'Abrir dato curioso'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #21: KDRAMA-LOVE (DAY 11 · CELESTE K-DRAMA 11:11 + ONLY VINYL) */}
              {isUnlocked && !stageRevealed && door.type === 'kdrama-love' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-sky-200/80 bg-gradient-to-b from-[#0c3559] via-[#1b6496] to-[#3895cc] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.88, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color} shadow-[0_0_12px_rgba(186,230,253,0.95)]`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100/50 bg-white/15 px-4 py-1 text-[11px] font-bold tracking-wider text-sky-50 uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                    <span>11:11 · 우리의 K-드라마 · Especial Celeste</span>
                  </span>

                  {/* K-Drama Ticket + Peeking ONLY Vinyl */}
                  <div className="relative mt-7 flex h-44 w-64 items-center justify-center">
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 64, rotate: 240, scale: 1.05 }
                          : { x: 36, rotate: 16 }
                      }
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-neutral-900 bg-neutral-950 shadow-2xl"
                    >
                      {door.albumArtUrl ? (
                        <img
                          src={door.albumArtUrl}
                          alt="ONLY - LeeHi"
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full rounded-full bg-sky-700" />
                      )}
                      <span className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-sky-200 bg-[#0c3559]" />
                    </motion.div>

                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(940)}
                      disabled={isOpeningAnim}
                      animate={isOpeningAnim ? { x: -16, scale: 1.03 } : { y: [0, -4, 0] }}
                      transition={
                        isOpeningAnim
                          ? { duration: 0.7 }
                          : { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
                      }
                      aria-label="Abrir El amor de película"
                      className="relative z-10 -ml-20 flex h-40 w-44 flex-col items-center justify-center rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] p-4 text-[#0c3559] shadow-2xl"
                    >
                      <span className="text-[10px] font-extrabold tracking-widest text-[#0369a1] uppercase">
                        11 de Diciembre
                      </span>
                      <p className="mt-1.5 font-display text-base font-bold leading-tight text-[#082f49]">
                        El amor de película
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#0284c7] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Music className="h-3 w-3" />
                        <span>ONLY · LeeHi</span>
                      </span>
                    </motion.button>
                  </div>

                  <p className="mt-5 font-display text-base text-sky-50">
                    {isOpeningAnim
                      ? 'Reproduciendo ONLY y abriendo nuestro K-drama...'
                      : 'Toca para pedir un deseo a las 11:11 y abrir nuestro K-drama'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(940)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-[#0c3559] shadow-lg transition-colors hover:bg-sky-50"
                  >
                    {isOpeningAnim ? 'Iniciando K-drama...' : 'Abrir 11:11 y escuchar ONLY'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #22: REINA-PEPIADA (DAY 13 · SI/SI VALENTINE CARD & CROCHET ROSES) */}
              {isUnlocked && !stageRevealed && door.type === 'reina-pepiada' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-rose-300/75 bg-gradient-to-b from-[#6e1226] via-[#9e1c33] to-[#470917] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.88, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/45 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-wider text-amber-100 uppercase">
                    <Heart className="h-3.5 w-3.5 fill-rose-300 text-rose-200" />
                    <span>13 de diciembre · Mi Reina Pepiada &lt;3</span>
                  </span>

                  <div className="relative mt-7 flex h-44 w-64 items-center justify-center">
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 64, rotate: 240, scale: 1.05 }
                          : { x: 36, rotate: 16 }
                      }
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-neutral-900 bg-neutral-950 shadow-2xl"
                    >
                      {door.albumArtUrl ? (
                        <img
                          src={door.albumArtUrl}
                          alt="Reina Pepiada"
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full rounded-full bg-rose-800" />
                      )}
                      <span className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200 bg-[#470917]" />
                    </motion.div>

                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(920)}
                      disabled={isOpeningAnim}
                      animate={isOpeningAnim ? { scale: 1.05, rotate: -3 } : { y: [0, -4, 0] }}
                      transition={
                        isOpeningAnim
                          ? { duration: 0.65 }
                          : { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }
                      }
                      aria-label="Abrir tarjetita Sí o Sí de Reina Pepiada"
                      className="relative z-10 -ml-20 flex h-40 w-44 flex-col items-center justify-center rounded-2xl border-2 border-amber-300 bg-[#fff9f2] p-3.5 text-[#5c1220] shadow-2xl"
                    >
                      <p className="font-display text-xs font-bold leading-snug text-[#8c1d2e]">
                        ¿Quieres ser mi San Valentín?
                      </p>
                      <div className="mt-2.5 flex items-center gap-3 text-xs font-bold text-[#2c0d14]">
                        <span className="inline-flex items-center gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-sm border border-[#8c1d2e] bg-rose-100 text-[10px] text-[#8c1d2e]">
                            ✓
                          </span>
                          SÍ
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-sm border border-[#8c1d2e] bg-rose-100 text-[10px] text-[#8c1d2e]">
                            ✓
                          </span>
                          SÍ
                        </span>
                      </div>
                      <span className="mt-2.5 rounded-full bg-[#8c1d2e] px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                        + Vale para cortar
                      </span>
                    </motion.button>
                  </div>

                  <p className="mt-5 font-display text-base text-rose-100">
                    {isOpeningAnim
                      ? 'Abriendo el día que todo comenzó...'
                      : 'Toca la tarjetita del "Sí o Sí" para abrir tu recuerdo y vale'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(920)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-amber-300 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-colors hover:bg-amber-200"
                  >
                    {isOpeningAnim ? 'Abriendo recuerdo...' : 'Abrir Mi Reina Pepiada'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #23: DINNER-22 (DAY 22 · 11 + 11 = 22 MAGICAL CUTTABLE TICKET) */}
              {isUnlocked && !stageRevealed && door.type === 'dinner-22' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-amber-300/75 bg-gradient-to-b from-[#0b2340] via-[#153e6e] to-[#2e0c25] px-6 py-10 text-center text-white shadow-2xl">
                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.65, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-300/15 px-4 py-1 text-xs font-extrabold tracking-wider text-amber-200">
                    <Clock className="h-3.5 w-3.5 text-sky-200" />
                    <span>11:11 + 11:11 = 22</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(860)}
                    disabled={isOpeningAnim}
                    aria-label="Cortar ticket de cena 11 más 11 igual 22"
                    className="group mt-6 flex items-center transition-transform hover:scale-[1.03] active:scale-95"
                  >
                    <motion.div
                      animate={isOpeningAnim ? { x: -24, rotate: -7, opacity: 0.75 } : { x: 0 }}
                      transition={{ duration: 0.65 }}
                      className="flex h-32 w-52 flex-col items-center justify-center rounded-l-2xl border-2 border-r-0 border-dashed border-amber-300 bg-gradient-to-br from-[#fffdf7] via-[#fef3c7] to-[#e0f2fe] px-4 text-[#0b2340] shadow-xl"
                    >
                      <Utensils className="h-7 w-7 text-[#8c1d2e]" />
                      <p className="mt-1.5 font-display text-sm font-bold text-[#8c1d2e]">
                        CENA MÁGICA · 22
                      </p>
                      <span className="mt-0.5 text-[10px] font-semibold text-[#1b5f8e]">
                        Nuestro 11 + 11 multiplicado
                      </span>
                    </motion.div>
                    <motion.div
                      animate={isOpeningAnim ? { x: 36, rotate: 16, opacity: 0 } : { x: 0 }}
                      transition={{ duration: 0.65 }}
                      className="flex h-32 w-20 flex-col items-center justify-center rounded-r-2xl border-2 border-dashed border-amber-300 bg-amber-300 text-[#0b2340] shadow-xl"
                    >
                      <Scissors className="h-5 w-5 transition-transform group-hover:rotate-12" />
                      <span className="mt-1 text-[10px] font-bold uppercase">Cortar</span>
                    </motion.div>
                  </button>

                  <p className="mt-5 font-display text-base text-sky-100">
                    {isOpeningAnim
                      ? 'Activando nuestra cena del 22...'
                      : 'Corta el ticket mágico de nuestro número 22 para descubrir la sorpresa'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(860)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-200 px-6 py-2.5 text-sm font-bold text-[#0b2340] shadow-lg transition-transform hover:scale-[1.02]"
                  >
                    {isOpeningAnim ? 'Preparando mesa...' : 'Cortar vale de cena'}
                  </button>
                </div>
              )}

              {/* PRE-REVEAL #24: CINEMA-VINYL (DAY 23 · FESTIVE CINEMA + ELVIS VINYL STAGE) */}
              {isUnlocked && !stageRevealed && door.type === 'cinema-vinyl' && (
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#0e4028] via-[#7f1323] to-[#1f060c] px-6 py-10 text-center text-white shadow-2xl">
                  <div aria-hidden="true" className="mb-3 flex items-center justify-center gap-2.5">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.18, 0.9] }}
                        transition={{ repeat: Infinity, duration: 1.6, delay: idx * 0.14 }}
                        className={`h-2.5 w-2.5 rounded-full ${
                          idx % 3 === 0
                            ? 'bg-amber-300'
                            : idx % 3 === 1
                              ? 'bg-rose-400'
                              : 'bg-emerald-300'
                        }`}
                      />
                    ))}
                  </div>

                  {isOpeningAnim && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                      {BURST_SPARKS.map((sp, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1.6, x: sp.x, y: sp.y }}
                          transition={{ duration: 0.88, ease: 'easeOut' }}
                          className={`absolute top-1/2 left-1/2 h-3 w-3 rounded-full ${sp.color}`}
                        />
                      ))}
                    </div>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/45 bg-white/10 px-4 py-1 text-[11px] font-bold tracking-wider text-amber-100 uppercase">
                    <Film className="h-3.5 w-3.5 text-amber-300" />
                    <span>23 de diciembre · Cine Navideño & Elvis</span>
                  </span>

                  <div className="relative mt-6 flex h-44 w-64 items-center justify-center">
                    <motion.div
                      animate={
                        isOpeningAnim
                          ? { x: 64, rotate: 240, scale: 1.05 }
                          : { x: 38, rotate: 16 }
                      }
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-4 border-neutral-900 bg-neutral-950 shadow-2xl"
                    >
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#b91c2b] via-[#d97706] to-[#14532d]">
                        <Heart className="h-7 w-7 fill-amber-100 text-amber-100" />
                      </div>
                      <span className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200 bg-[#1f060c]" />
                    </motion.div>

                    <motion.button
                      type="button"
                      onClick={() => triggerAnimatedReveal(940)}
                      disabled={isOpeningAnim}
                      animate={isOpeningAnim ? { x: -16, scale: 1.04 } : { y: [0, -4, 0] }}
                      transition={
                        isOpeningAnim
                          ? { duration: 0.7 }
                          : { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }
                      }
                      aria-label="Abrir cine navideño y vinilo de Elvis"
                      className="relative z-10 -ml-20 flex h-40 w-44 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-gradient-to-br from-[#fffdf7] via-[#fef3c7] to-[#ffe4e6] p-3.5 text-[#2c0d14] shadow-2xl"
                    >
                      <span className="rounded-full bg-[#15803d] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                        Admit Two · Navidad
                      </span>
                      <Ticket className="mt-2.5 h-8 w-8 text-[#b91c2b]" />
                      <p className="mt-1.5 font-display text-sm font-bold leading-tight text-[#8c1d2e]">
                        Cine Navideño
                      </p>
                      <span className="mt-1 text-[10px] font-semibold text-[#5c363e]">
                        + Elvis Presley 🎶
                      </span>
                    </motion.button>
                  </div>

                  <p className="mt-5 font-display text-base text-amber-100">
                    {isOpeningAnim
                      ? 'Sonando Elvis y preparando tus entradas de cine...'
                      : 'Toca para escuchar Elvis y sacar tu ticket de cine navideño'}
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerAnimatedReveal(940)}
                    disabled={isOpeningAnim}
                    className="mt-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-200 px-6 py-2.5 text-sm font-bold text-[#2c0d14] shadow-lg transition-transform hover:scale-[1.02]"
                  >
                    {isOpeningAnim ? 'Preparando función...' : 'Abrir música y ticket de cine'}
                  </button>
                </div>
              )}

              {/* ============================================================
                  REVEALED CONTENT BY TYPE
                 ============================================================ */}
              {stageRevealed && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* DATE-VOUCHER DAY 14 EXPERIENCE (FEB 14 FIRST DATE + VILU + SALCHIPAPA VOUCHER) */}
                  {door.type === 'date-voucher' && (
                    <div className="space-y-6">
                      {/* 1. Header Banner + Main Photo (Red Roses & Holding Hands) */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#6e1226] via-[#8c1d2e] to-[#17466b] p-5 text-white shadow-xl sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/20 pb-3">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-200 uppercase">
                            <Heart className="h-4 w-4 fill-rose-300 text-rose-200" />
                            <span>14 de febrero · Primera cita & primer beso</span>
                          </span>
                          <span className="rounded-full border border-sky-200/40 bg-sky-300/20 px-3 py-0.5 text-[11px] font-bold text-sky-100">
                            ¡10 meses ya!
                          </span>
                        </div>

                        {door.imageDataUrl && (
                          <motion.button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            initial={{ opacity: 0, y: 12, rotate: -1.5 }}
                            animate={{ opacity: 1, y: 0, rotate: -0.5 }}
                            transition={{ duration: 0.4 }}
                            className="mx-auto mt-5 block w-full max-w-[290px] rounded-2xl border-4 border-[#fffaf2] bg-[#fffaf2] p-2.5 pb-4 text-[#2c0d14] shadow-2xl transition-transform hover:rotate-0 hover:scale-[1.02]"
                          >
                            <div
                              aria-hidden="true"
                              className="mx-auto -mt-5 mb-2 h-4 w-20 rounded-sm bg-rose-200/90 shadow-xs"
                            />
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || door.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[3/4] w-full rounded-xl object-cover object-center"
                            />
                            <p className="mt-3 text-center font-display text-base font-bold italic text-[#8c1d2e]">
                              {door.imageCaption || '14 de febrero · Nuestra primera cita y primer beso'}
                            </p>
                            <span className="mt-0.5 block text-[11px] font-medium text-[#6e474f]">
                              Toca la foto para ampliar
                            </span>
                          </motion.button>
                        )}
                      </div>

                      {/* 2. Paired Polaroid Memories (First Date Candid + Hijito Vilu) */}
                      {door.collageImages && door.collageImages.length > 0 && (
                        <div className="rounded-3xl border border-amber-300/80 bg-gradient-to-b from-[#fffaf5] to-[#f4f9fd] p-5 shadow-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-3">
                            <div>
                              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#8c1d2e] uppercase">
                                <Images className="h-4 w-4 text-[#1b5f8e]" />
                                <span>Recuerdos de ese día</span>
                              </p>
                              <p className="mt-0.5 text-xs text-[#6e474f]">
                                De los nervios del primer día al nacimiento de nuestro hijito Vilu
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {door.collageImages.map((photo, idx) => (
                              <motion.button
                                key={photo.url}
                                type="button"
                                onClick={() => setCollageLightboxIdx(idx + 1)}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.08 * idx, duration: 0.3 }}
                                className={`group rounded-2xl border border-amber-300/80 bg-white p-2.5 pb-4 text-center shadow-md transition-transform hover:scale-[1.03] ${
                                  idx % 2 === 0 ? '-rotate-1' : 'rotate-1'
                                }`}
                              >
                                <div
                                  aria-hidden="true"
                                  className={`mx-auto -mt-4 mb-2 h-3.5 w-16 rounded-sm ${
                                    idx % 2 === 0 ? 'bg-amber-200/90' : 'bg-sky-200/90'
                                  } shadow-2xs`}
                                />
                                <img
                                  src={photo.url}
                                  alt={photo.caption || `Recuerdo ${idx + 2}`}
                                  referrerPolicy="no-referrer"
                                  className="aspect-[4/5] w-full rounded-xl object-cover object-center"
                                />
                                {photo.caption && (
                                  <p className="mt-2.5 font-display text-xs font-semibold italic text-[#1b5f8e]">
                                    {photo.caption}
                                  </p>
                                )}
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3. Interactive Vinyl Turntable Player ("Heart to Heart") */}
                      {door.audioDataUrl && (
                        <div className="relative overflow-hidden rounded-3xl border-2 border-teal-300/60 bg-gradient-to-br from-[#0f2c36] via-[#163f4c] to-[#3f1125] p-5 text-white shadow-xl">
                          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                            {/* Turntable Platter + Tonearm */}
                            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-[#091c23]/80 p-2 shadow-inner">
                              {/* Spinning Vinyl Disc using the smiley image */}
                              <button
                                type="button"
                                onClick={() =>
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Heart to Heart',
                                      artist: door.songArtist || '',
                                      audioUrl: door.audioDataUrl!,
                                    },
                                  ])
                                }
                                aria-label={
                                  isAudioPlaying
                                    ? 'Pausar vinilo Heart to Heart'
                                    : 'Reproducir vinilo Heart to Heart'
                                }
                                className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[5px] border-neutral-900 bg-neutral-950 shadow-[0_0_24px_rgba(20,184,166,0.3)] transition-transform hover:scale-[1.03] ${
                                  isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                                }`}
                              >
                                {door.albumArtUrl ? (
                                  <img
                                    src={door.albumArtUrl}
                                    alt={door.songTitle || 'Vinilo Heart to Heart'}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full scale-[1.35] rounded-full object-cover object-center"
                                  />
                                ) : (
                                  <div className="h-full w-full rounded-full bg-teal-700" />
                                )}
                                {/* Vinyl Grooves */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-1.5 rounded-full border border-black/25"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-4 rounded-full border border-white/15"
                                />
                                {/* Center Spindle Hole */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200/80 bg-[#091c23] shadow-inner"
                                />
                              </button>

                              {/* Animated Turntable Tonearm */}
                              <motion.div
                                aria-hidden="true"
                                animate={{ rotate: isAudioPlaying ? 22 : -4 }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                                style={{ transformOrigin: 'top center' }}
                                className="pointer-events-none absolute top-2 right-2.5 flex flex-col items-center"
                              >
                                <span className="h-3 w-3 rounded-full border border-amber-200 bg-amber-300 shadow-xs" />
                                <span className="h-14 w-1 rounded-full bg-gradient-to-b from-amber-200 to-neutral-300 shadow-sm" />
                                <span className="h-2.5 w-1.5 -mt-0.5 rounded-sm bg-rose-400" />
                              </motion.div>
                            </div>

                            {/* Song Title, Quote & Play/Pause Controls */}
                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/35 bg-teal-400/15 px-3 py-0.5 text-[10px] font-bold tracking-wider text-teal-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>{isAudioPlaying ? 'Vinilo girando' : 'Toca play al vinilo'}</span>
                              </div>

                              <h3 className="mt-2 font-display text-xl font-bold text-white">
                                {door.songTitle || 'Heart to Heart'}
                              </h3>
                              <p className="text-xs font-medium text-teal-100/80">
                                {door.songArtist || 'Mac DeMarco'}
                              </p>

                              <p className="mt-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 font-display text-sm italic text-amber-100">
                                {door.songNote ||
                                  'Ese día cobró más sentido esta canción "de corazón a corazón" <3'}
                              </p>

                              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || 'Heart to Heart',
                                        artist: door.songArtist || '',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-[#2c0d14] shadow-md transition-transform hover:scale-[1.03] active:scale-95"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar vinilo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Reproducir vinilo</span>
                                    </>
                                  )}
                                </button>

                                <div className="flex h-6 items-end gap-1" aria-hidden="true">
                                  {WAVE_BARS.slice(0, 10).map((height, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        height: `${isAudioPlaying ? Math.max(5, (height + ((idx * 5) % 14)) % 22) : 5}px`,
                                      }}
                                      className={`w-1 rounded-full bg-teal-200 transition-all duration-300 ${
                                        isAudioPlaying ? 'opacity-100' : 'opacity-45'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 4. Verbatim Note Card */}
                      <div className="rounded-3xl border border-amber-300 bg-gradient-to-br from-[#fffdf9] to-[#fbf4e7] p-6 shadow-sm">
                        <div className="mb-3 flex items-center justify-between border-b border-amber-200/80 pb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#8c1d2e] uppercase">
                            <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                            <span>Notita del 14 · Para mi amorcito</span>
                          </span>
                          <span className="text-xs font-semibold text-[#1b5f8e]">14 Feb → 14 Dic</span>
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>

                      {/* 4. Redeemable Golden Salchipapa Voucher */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-amber-500 bg-gradient-to-br from-[#fffdf6] via-[#fef3d6] to-[#fde6b0] p-6 text-[#2c0d14] shadow-lg">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8c1d2e] px-3 py-0.5 text-[10px] font-bold tracking-wider text-amber-100 uppercase">
                              <Utensils className="h-3 w-3" />
                              <span>Vale Especial · 10 Meses</span>
                            </span>
                            <h3 className="mt-2.5 font-display text-2xl font-bold text-[#8c1d2e]">
                              {door.voucherLabel || 'Vale por una Salchipapa Especial'}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#5c363e]">
                              {door.voucherDetail ||
                                'Premio oficial por nuestros 10 meses de esa primera cita · Canjeable cuando quieras'}
                            </p>
                          </div>
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400 bg-white text-[#b45309] shadow-xs">
                            <Ticket className="h-6 w-6" aria-hidden="true" />
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-400/80 pt-4">
                          {door.redeemedAt ? (
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800">
                              <Check className="h-4 w-4" />
                              <span>
                                ¡Vale de salchipapa canjeado el{' '}
                                {new Date(door.redeemedAt).toLocaleDateString('es-ES', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                                !
                              </span>
                            </span>
                          ) : (
                            <>
                              <span className="text-xs font-medium text-[#5c363e]">
                                Incluye todas tus cremas favoritas
                              </span>
                              <button
                                type="button"
                                onClick={handleRedeem}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#6e1523]"
                              >
                                <Utensils className="h-4 w-4" />
                                <span>Canjear vale de salchipapa</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* FAVORITE-PHOTO DAY 18 EXPERIENCE (CUMPLEAÑOS SORPRESA #19 · MI FOTO FAVORITA) */}
                  {door.type === 'favorite-photo' && (
                    <div className="space-y-6">
                      {/* 1. Celeste & Silver Birthday Surprise Banner + Framed Polaroid Photo */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-sky-300/75 bg-gradient-to-b from-[#082340] via-[#103b66] to-[#165384] p-5 text-white shadow-xl sm:p-6">
                        {/* Subtle foil fringe shimmer top accent */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(90deg,rgba(125,211,252,0.5)_0px,rgba(125,211,252,0.5)_8px,rgba(241,245,249,0.7)_8px,rgba(241,245,249,0.7)_14px)]"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/20 pt-1 pb-3">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-sky-200 uppercase">
                            <Camera className="h-4 w-4 text-sky-300" />
                            <span>18 de diciembre · Hace exactamente 3 meses</span>
                          </span>
                          <span className="text-xs font-bold text-slate-100">
                            Cumpleaños Sorpresa #19
                          </span>
                        </div>

                        {/* Festive Bunting Flags */}
                        <div
                          aria-hidden="true"
                          className="mt-3 flex items-center justify-center gap-1.5 text-[10px] font-bold text-[#082340]"
                        >
                          {['F', 'E', 'L', 'I', 'Z', '·', '19'].map((letter, idx) => (
                            <span
                              key={idx}
                              className={`flex h-6 w-5 items-center justify-center rounded-b-md shadow-xs ${
                                letter === '19'
                                  ? 'bg-gradient-to-b from-slate-100 to-slate-300'
                                  : 'bg-[#fffdf8]'
                              }`}
                            >
                              {letter}
                            </span>
                          ))}
                        </div>

                        {door.imageDataUrl && (
                          <motion.button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            initial={{ opacity: 0, y: 12, rotate: -1.2 }}
                            animate={{ opacity: 1, y: 0, rotate: -0.4 }}
                            transition={{ duration: 0.4 }}
                            className="mx-auto mt-5 block w-full max-w-[310px] rounded-2xl border-4 border-[#fffdf9] bg-[#fffdf9] p-2.5 pb-4 text-[#082340] shadow-2xl transition-transform hover:rotate-0 hover:scale-[1.02]"
                          >
                            <div
                              aria-hidden="true"
                              className="mx-auto -mt-5 mb-2 h-4 w-20 rounded-sm bg-sky-200/95 shadow-xs"
                            />
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || door.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[3/4] w-full rounded-xl object-cover object-center"
                            />
                            <p className="mt-3 text-center font-display text-base font-bold italic text-[#0c4a6e]">
                              {door.imageCaption || 'Mi foto favorita · Mi cumpleaños sorpresa #19'}
                            </p>
                            <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                              Toca la foto para ampliar
                            </span>
                          </motion.button>
                        )}
                      </div>

                      {/* 2. Spinning Vinyl Turntable Player (Day 18 Song + Star Band Cover) */}
                      {door.audioDataUrl && (
                        <div className="relative overflow-hidden rounded-3xl border-2 border-sky-300/60 bg-gradient-to-br from-[#07192c] via-[#0f2f4f] to-[#1a436e] p-5 text-white shadow-xl">
                          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                            {/* Turntable Platter + Tonearm */}
                            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-sky-200/20 bg-[#051220]/85 p-2 shadow-inner">
                              <button
                                type="button"
                                onClick={() =>
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Sin Tu Amor',
                                      artist: door.songArtist || '',
                                      audioUrl: door.audioDataUrl!,
                                    },
                                  ])
                                }
                                aria-label={
                                  isAudioPlaying
                                    ? 'Pausar vinilo del 18'
                                    : 'Reproducir vinilo del 18'
                                }
                                className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[6px] border-neutral-900 bg-neutral-950 shadow-[0_0_26px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.03] ${
                                  isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                                }`}
                              >
                                {door.albumArtUrl ? (
                                  <img
                                    src={door.albumArtUrl}
                                    alt={door.songTitle || 'Disco de vinilo'}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full rounded-full object-cover object-center"
                                  />
                                ) : (
                                  <div className="h-full w-full rounded-full bg-sky-700" />
                                )}
                                {/* Vinyl Grooves */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-1.5 rounded-full border border-black/30"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-4 rounded-full border border-white/20"
                                />
                                {/* Silver Center Spindle Hole */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-slate-200 bg-[#051220] shadow-inner"
                                />
                              </button>

                              {/* Animated Silver Turntable Tonearm */}
                              <motion.div
                                aria-hidden="true"
                                animate={{ rotate: isAudioPlaying ? 22 : -4 }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                                style={{ transformOrigin: 'top center' }}
                                className="pointer-events-none absolute top-2 right-2.5 flex flex-col items-center"
                              >
                                <span className="h-3 w-3 rounded-full border border-slate-100 bg-slate-300 shadow-xs" />
                                <span className="h-14 w-1 rounded-full bg-gradient-to-b from-slate-200 to-sky-200 shadow-sm" />
                                <span className="h-2.5 w-1.5 -mt-0.5 rounded-sm bg-sky-400" />
                              </motion.div>
                            </div>

                            {/* Song Title & Controls */}
                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>
                                  {isAudioPlaying ? 'Sonando para ti' : 'Toca play al vinilo'}
                                </span>
                              </div>

                              <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                                {door.songTitle || 'Sin Tu Amor'}
                              </h3>
                              <p className="text-xs font-medium text-sky-100/80">
                                {door.songArtist || 'Nuestra canción del 18'}
                              </p>

                              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || 'Sin Tu Amor',
                                        artist: door.songArtist || '',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-300 to-slate-100 px-4 py-2 text-xs font-bold text-[#07192c] shadow-md transition-transform hover:scale-[1.03] active:scale-95"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar vinilo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Reproducir vinilo</span>
                                    </>
                                  )}
                                </button>

                                <div className="flex h-6 items-end gap-1" aria-hidden="true">
                                  {WAVE_BARS.slice(0, 10).map((height, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        height: `${isAudioPlaying ? Math.max(5, (height + ((idx * 5) % 14)) % 22) : 5}px`,
                                      }}
                                      className={`w-1 rounded-full bg-sky-300 transition-all duration-300 ${
                                        isAudioPlaying ? 'opacity-100' : 'opacity-45'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. Decorated Verbatim Love Letter Card */}
                      <div className="rounded-3xl border border-sky-300/90 bg-gradient-to-br from-[#fafdff] via-[#f3f9ff] to-[#eaf4ff] p-6 shadow-sm">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 pb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#0c4a6e] uppercase">
                            <Heart className="h-3.5 w-3.5 fill-sky-500 text-sky-600" />
                            <span>Para mi Luchi bonita · 18 de diciembre</span>
                          </span>
                          <span className="text-xs font-semibold text-[#0369a1]">
                            18 Sep → 18 Dic
                          </span>
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#0c2742]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#0c4a6e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* ANNIVERSARY DAY 21 EXPERIENCE (9 MESES · LUCIANA & LUIS) */}
                  {door.type === 'anniversary' && (
                    <div className="space-y-6">
                      {/* 1. Romantic Twilight Celebration Banner + Main Hero Photo */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-rose-300/80 bg-gradient-to-b from-[#54112c] via-[#7a193b] to-[#38091b] p-5 text-white shadow-xl sm:p-6">
                        {/* Decorative Floating Hearts Backdrop */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-45">
                          <motion.div
                            animate={{ y: [0, -8, 0], opacity: [0.5, 1, 0.5] }}
                            transition={{ repeat: Infinity, duration: 3.6 }}
                            className="absolute top-4 right-5"
                          >
                            <Heart className="h-5 w-5 fill-rose-300 text-rose-200" />
                          </motion.div>
                          <motion.div
                            animate={{ y: [0, 6, 0], opacity: [0.4, 0.9, 0.4] }}
                            transition={{ repeat: Infinity, duration: 4.2, delay: 0.8 }}
                            className="absolute bottom-6 left-4"
                          >
                            <Sparkles className="h-5 w-5 text-amber-300" />
                          </motion.div>
                          <motion.div
                            animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.4, 0.85, 0.4] }}
                            transition={{ repeat: Infinity, duration: 3.1, delay: 0.4 }}
                            className="absolute bottom-8 right-6"
                          >
                            <Heart className="h-4 w-4 fill-amber-200 text-amber-200" />
                          </motion.div>
                        </div>

                        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-rose-200/25 pb-3">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-200 uppercase">
                            <Heart className="h-4 w-4 fill-rose-400 text-rose-300" />
                            <span>Feliz 21 · 9 Meses Contigo</span>
                          </span>
                          <span className="rounded-full border border-rose-200/40 bg-rose-400/20 px-3 py-0.5 text-[11px] font-bold text-rose-100">
                            Luciana & Luis
                          </span>
                        </div>

                        {door.imageDataUrl && (
                          <motion.button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            initial={{ opacity: 0, scale: 0.94, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                            className="group relative z-10 mx-auto mt-5 block w-full max-w-[300px] -rotate-1 rounded-2xl border-4 border-[#fff9f3] bg-[#fff9f3] p-2.5 pb-4 text-[#2c0d14] shadow-2xl transition-transform hover:rotate-0 hover:scale-[1.02]"
                          >
                            <div
                              aria-hidden="true"
                              className="mx-auto -mt-5 mb-2 flex h-5 w-24 items-center justify-center rounded-sm bg-gradient-to-r from-rose-200 via-pink-100 to-sky-200 shadow-xs"
                            >
                              <Heart className="h-3 w-3 fill-[#b91c2b] text-[#b91c2b]" />
                            </div>
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || door.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[3/4] w-full rounded-xl object-cover object-center"
                            />
                            <p className="mt-3 text-center font-display text-lg font-bold italic text-[#8c1d2e]">
                              {door.imageCaption || 'Nuestros 9 meses · Te amo mi vida'}
                            </p>
                            <span className="mt-0.5 block text-[11px] font-medium text-[#6e474f]">
                              Toca la foto para ampliarla
                            </span>
                          </motion.button>
                        )}
                      </div>

                      {/* 2. Spinning Vinyl Player for "Amor" (Auto-plays by default) */}
                      {door.audioDataUrl && (
                        <div className="relative overflow-hidden rounded-3xl border-2 border-rose-300/80 bg-gradient-to-r from-[#8c1632] via-[#a31b3d] to-[#681026] p-4 text-white shadow-lg sm:p-5">
                          <div className="flex items-center gap-4">
                            {/* Album Art + Peeking Spinning Vinyl */}
                            <div className="relative flex shrink-0 items-center pr-4">
                              <div
                                aria-hidden="true"
                                className={`absolute right-0 flex h-14 w-14 items-center justify-center rounded-full border-2 border-neutral-700 bg-neutral-950 shadow-md ${
                                  isAudioPlaying ? 'animate-spin-slow' : ''
                                }`}
                              >
                                <div className="h-5 w-5 rounded-full bg-rose-500" />
                              </div>
                              {door.albumArtUrl ? (
                                <img
                                  src={door.albumArtUrl}
                                  alt={door.songTitle || 'Portada de Amor'}
                                  referrerPolicy="no-referrer"
                                  className="relative z-10 h-16 w-16 rounded-xl border-2 border-amber-200 object-cover shadow-md"
                                />
                              ) : (
                                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-xl border-2 border-amber-200 bg-[#4a0b17]">
                                  <Music className="h-7 w-7 text-amber-200" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-amber-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>{isAudioPlaying ? 'Sonando para ti' : 'Nuestra canción del 21'}</span>
                              </div>
                              <p className="mt-0.5 truncate font-display text-lg font-bold text-white">
                                {door.songTitle || 'Amor'}
                              </p>
                              <p className="truncate text-xs text-rose-100/90">
                                {door.songArtist || 'Emmanuel Cortés'}
                              </p>
                              <div className="mt-2 flex h-5 items-end gap-1" aria-hidden="true">
                                {WAVE_BARS.slice(0, 12).map((height, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      height: `${isAudioPlaying ? Math.max(5, (height + ((idx * 5) % 12)) % 20) : 6}px`,
                                    }}
                                    className={`w-1 rounded-full bg-amber-200/90 transition-all duration-300 ${
                                      isAudioPlaying ? 'opacity-100' : 'opacity-50'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                startGraduationSong(0, [
                                  {
                                    title: door.songTitle || 'Amor',
                                    artist: door.songArtist || '',
                                    audioUrl: door.audioDataUrl!,
                                  },
                                ])
                              }
                              aria-label={isAudioPlaying ? 'Pausar canción Amor' : 'Reproducir canción Amor'}
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-300 text-[#3b0714] shadow-md transition-transform hover:scale-105 active:scale-95"
                            >
                              {isAudioPlaying ? (
                                <Pause className="h-5 w-5" />
                              ) : (
                                <Play className="h-5 w-5 translate-x-0.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* 3. Creative Scrapbook Gallery of Their 4 Milestone Photos */}
                      {door.collageImages && door.collageImages.length > 0 && (
                        <div className="rounded-3xl border border-rose-200 bg-gradient-to-b from-[#fffaf5] to-[#fdf1ee] p-5 shadow-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200/80 pb-3">
                            <div>
                              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#8c1d2e] uppercase">
                                <Images className="h-4 w-4 text-rose-600" />
                                <span>Nuestros capítulos en fotos</span>
                              </p>
                              <p className="mt-0.5 text-xs text-[#6e474f]">
                                Un pequeño recorrido por nuestros mesesitos juntos (toca cualquier foto)
                              </p>
                            </div>
                            <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-[#8c1d2e]">
                              4 recuerdos
                            </span>
                          </div>

                          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {door.collageImages.map((photo, idx) => {
                              const tapeColors = [
                                'bg-rose-200/90',
                                'bg-sky-200/90',
                                'bg-amber-200/90',
                                'bg-pink-200/90',
                              ];
                              const tiltClass = idx % 2 === 0 ? '-rotate-1' : 'rotate-1';
                              return (
                                <motion.button
                                  key={photo.url}
                                  type="button"
                                  onClick={() => setCollageLightboxIdx(idx + 1)}
                                  initial={{ opacity: 0, y: 14, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  transition={{ delay: 0.08 * idx, duration: 0.35 }}
                                  className={`group relative rounded-2xl border border-amber-300/80 bg-white p-2.5 pb-4 text-left shadow-md transition-all hover:z-10 hover:rotate-0 hover:scale-[1.03] ${tiltClass}`}
                                >
                                  <div
                                    aria-hidden="true"
                                    className={`mx-auto -mt-4 mb-2 h-3.5 w-16 rounded-sm ${tapeColors[idx % tapeColors.length]} shadow-2xs`}
                                  />
                                  <div className="relative overflow-hidden rounded-xl bg-rose-50">
                                    <img
                                      src={photo.url}
                                      alt={photo.caption || `Recuerdo ${idx + 1}`}
                                      referrerPolicy="no-referrer"
                                      className="aspect-[4/5] w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    <span className="absolute top-2 left-2 rounded-full bg-[#38091b]/80 px-2.5 py-0.5 font-display text-[11px] font-bold text-amber-200 backdrop-blur-xs">
                                      0{idx + 1}
                                    </span>
                                  </div>
                                  {photo.caption && (
                                    <p className="mt-2.5 text-center font-display text-xs font-semibold italic text-[#6e1523]">
                                      {photo.caption}
                                    </p>
                                  )}
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 4. Verbatim Love Letter Card for Day 21 */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-rose-300/80 bg-gradient-to-br from-[#fffdf9] via-[#fff7f4] to-[#fbeee9] p-6 shadow-md">
                        <div className="mb-4 flex items-center justify-between border-b border-rose-200 pb-3">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#8c1d2e] uppercase">
                            <Heart className="h-4 w-4 fill-rose-600 text-rose-600" />
                            <span>Carta de nuestros 9 meses</span>
                          </span>
                          <span className="text-xs font-semibold text-rose-700">21 · Para mi Luchi</span>
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <div className="mt-5 flex items-center justify-between border-t border-rose-200/70 pt-3">
                          <p className="font-display text-sm italic text-[#8c1d2e]">
                            — {senderName}
                          </p>
                          <div className="flex items-center gap-1 text-rose-500" aria-hidden="true">
                            <Heart className="h-3.5 w-3.5 fill-rose-500" />
                            <Heart className="h-3 w-3 fill-rose-400" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* GRADUATION DAY 2 EXPERIENCE */}
                  {door.type === 'graduation' && (
                    <div className="space-y-5">
                      <div className="overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#0e294b] via-[#133863] to-[#0b1f38] p-5 text-white shadow-lg">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/25 pb-3">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-300 uppercase">
                            <GraduationCap className="h-4 w-4" />
                            <span>Clase Graduada · Con todo mi orgullo</span>
                          </span>
                          <span className="rounded-full bg-sky-300/20 px-3 py-0.5 text-[11px] font-semibold text-sky-200">
                            Mi baby lo logró
                          </span>
                        </div>

                        {door.imageDataUrl && (
                          <button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            className="mx-auto mt-5 block w-full max-w-[270px] -rotate-1 rounded-2xl border-4 border-[#fffaf0] bg-[#fffaf0] p-2.5 pb-4 text-[#2c0d14] shadow-2xl transition-transform hover:scale-[1.02]"
                          >
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || door.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[3/4] w-full rounded-xl object-cover object-top"
                            />
                            {door.imageCaption && (
                              <p className="mt-3 text-center font-display text-lg font-bold italic text-[#0e294b]">
                                {door.imageCaption}
                              </p>
                            )}
                          </button>
                        )}
                      </div>

                      {/* PASS-THROUGH SCHOOL MEMORIES COLLAGE CAROUSEL */}
                      {door.collageImages && door.collageImages.length > 0 && (
                        <div className="rounded-3xl border border-amber-300/80 bg-white p-5 shadow-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-3">
                            <div>
                              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#0e294b] uppercase">
                                <Images className="h-4 w-4 text-[#b45309]" />
                                <span>Collage de recuerdos del colegio</span>
                              </p>
                              <p className="mt-0.5 text-xs text-[#6e474f]">
                                Ve pasando cada fotito de esta etapa tan linda
                              </p>
                            </div>
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-[#8c1d2e] tabular-nums">
                              {gradSlideIdx + 1} / {door.collageImages.length}
                            </span>
                          </div>

                          {/* Interactive Polaroid Deck */}
                          <div className="relative mx-auto mt-5 max-w-sm">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-2 -rotate-3 rounded-2xl border border-amber-200 bg-[#fbf4e8] shadow-sm"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-2 rotate-2 rounded-2xl border border-amber-200 bg-[#f6ebd9] shadow-sm"
                            />

                            <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-[#fffdf9] p-3 pb-4 shadow-md">
                              <AnimatePresence mode="wait">
                                <motion.div
                                  key={door.collageImages[gradSlideIdx]?.url || gradSlideIdx}
                                  initial={{ opacity: 0, x: gradSlideDir * 44, rotate: gradSlideDir * 2 }}
                                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                                  exit={{ opacity: 0, x: -gradSlideDir * 44, rotate: -gradSlideDir * 2 }}
                                  transition={{ duration: 0.24, ease: 'easeOut' }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setCollageLightboxIdx(gradSlideIdx + 1)}
                                    className="block w-full overflow-hidden rounded-xl bg-[#0e294b]/5"
                                    aria-label={`Ampliar foto ${gradSlideIdx + 1}`}
                                  >
                                    <img
                                      src={door.collageImages[gradSlideIdx]?.url}
                                      alt={`Recuerdo escolar ${gradSlideIdx + 1}`}
                                      referrerPolicy="no-referrer"
                                      className="h-72 w-full rounded-xl object-contain"
                                    />
                                  </button>
                                </motion.div>
                              </AnimatePresence>

                              <div className="mt-3 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGradSlideDir(-1);
                                    setGradSlideIdx(
                                      (prev) =>
                                        (prev - 1 + door.collageImages!.length) %
                                        door.collageImages!.length,
                                    );
                                    audioEngine.playSectionChime();
                                  }}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 py-2 text-xs font-semibold text-[#2c0d14] transition-colors hover:bg-amber-100"
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                  <span>Anterior</span>
                                </button>

                                <span className="text-[11px] font-medium text-[#6e474f]">
                                  Toca la foto para ampliar
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setGradSlideDir(1);
                                    setGradSlideIdx(
                                      (prev) => (prev + 1) % door.collageImages!.length,
                                    );
                                    audioEngine.playSectionChime();
                                  }}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#0e294b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173f70]"
                                >
                                  <span>Siguiente</span>
                                  <ChevronRight className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Scrollable Thumbnail Filmstrip */}
                          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                            {door.collageImages.map((photo, idx) => (
                              <button
                                key={photo.url}
                                type="button"
                                onClick={() => {
                                  setGradSlideDir(idx >= gradSlideIdx ? 1 : -1);
                                  setGradSlideIdx(idx);
                                }}
                                aria-label={`Ver recuerdo ${idx + 1}`}
                                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                                  idx === gradSlideIdx
                                    ? 'border-[#0e294b] ring-2 ring-amber-400 scale-105'
                                    : 'border-amber-200 opacity-70 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={photo.url}
                                  alt={`Miniatura ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  className="h-full w-full object-cover object-top"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3-SONG SELECTOR FOR GRADUATION */}
                      {door.songOptions && door.songOptions.length > 0 && (
                        <div className="rounded-2xl border border-amber-300/80 bg-white p-5 shadow-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold tracking-wide text-[#8c1d2e] uppercase">
                                Elige tu canción de graduación
                              </p>
                              <p className="text-xs text-[#6e474f]">
                                Toca cualquiera de estas 3 canciones para acompañarte al leer
                              </p>
                            </div>
                            <Music className="h-5 w-5 text-[#b45309]" />
                          </div>

                          <div className="mt-4 space-y-2.5">
                            {door.songOptions.map((song, idx) => {
                              const isCurrent = selectedSongIdx === idx;
                              const playingThis = isCurrent && isAudioPlaying;
                              return (
                                <button
                                  key={song.audioUrl + idx}
                                  type="button"
                                  onClick={() => handleSelectGraduationSong(idx)}
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                                    isCurrent
                                      ? 'border-[#0e294b] bg-[#0e294b] text-white shadow-sm'
                                      : 'border-amber-200 bg-[#fbf4e8] text-[#2c0d14] hover:border-amber-400 hover:bg-amber-50'
                                  }`}
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span
                                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                        isCurrent
                                          ? 'bg-amber-400 text-[#0e294b]'
                                          : 'bg-[#8c1d2e] text-white'
                                      }`}
                                    >
                                      {playingThis ? (
                                        <Pause className="h-4 w-4" />
                                      ) : (
                                        <Play className="h-4 w-4 translate-x-0.5" />
                                      )}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold">{song.title}</p>
                                      <p
                                        className={`truncate text-xs ${
                                          isCurrent ? 'text-sky-200' : 'text-[#6e474f]'
                                        }`}
                                      >
                                        {song.artist}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="shrink-0 text-[11px] font-semibold">
                                    {playingThis
                                      ? 'Sonando'
                                      : isCurrent
                                        ? 'Reanudar'
                                        : 'Escuchar'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* INTERACTIVE BOOK (DAY 18) */}
                  {door.type === 'book' && (
                    <div className="space-y-4">
                      <div className="relative overflow-hidden rounded-3xl border-4 border-[#6e1523] bg-[#f8eedb] p-5 shadow-xl sm:p-7">
                        {/* Subtle Book Spine & Inner Border */}
                        <div className="flex items-center justify-between border-b border-amber-300/70 pb-3 text-xs font-semibold text-[#8c1d2e]">
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-[#b45309]" />
                            <span>Librito para Luciana</span>
                          </span>
                          <span className="tabular-nums text-[#6e474f]">
                            Página {bookPageIdx + 1} de {totalBookSpreads}
                          </span>
                        </div>

                        <div className="relative mt-5 min-h-[220px] flex items-center justify-center">
                          <AnimatePresence mode="wait" custom={bookDir}>
                            <motion.div
                              key={bookPageIdx}
                              initial={{ opacity: 0, x: bookDir * 36 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -bookDir * 36 }}
                              transition={{ duration: 0.22, ease: 'easeOut' }}
                              className="w-full rounded-2xl border border-amber-300/80 bg-[#fffdf9] p-6 text-center shadow-inner sm:p-8"
                            >
                              {bookPageIdx === 0 ? (
                                <div className="space-y-4 py-4">
                                  <Heart className="mx-auto h-9 w-9 fill-[#b91c2b] text-[#b91c2b]" />
                                  <h3 className="font-display text-2xl leading-snug font-semibold text-[#8c1d2e]">
                                    {door.bookIntro ||
                                      '10 razones por las que me gustas y por las que te amo'}
                                  </h3>
                                  <p className="text-xs text-[#6e474f]">
                                    Toca “Pasar página” para ir leyendo cada una
                                  </p>
                                </div>
                              ) : bookPageIdx <= bookReasons.length ? (
                                <div className="space-y-4 py-3">
                                  <span className="inline-flex h-12 min-w-[48px] items-center justify-center rounded-full bg-[#8c1d2e] px-3 font-display text-xl font-bold text-amber-200 shadow-xs">
                                    {bookReasons[bookPageIdx - 1]?.numberLabel}
                                  </span>
                                  <p
                                    className={`font-display leading-relaxed text-[#2c0d14] ${
                                      (bookReasons[bookPageIdx - 1]?.text.length || 0) > 220
                                        ? 'text-base sm:text-lg'
                                        : 'text-xl'
                                    }`}
                                  >
                                    {bookReasons[bookPageIdx - 1]?.text}
                                  </p>
                                </div>
                              ) : (
                                <div className="space-y-4 py-4">
                                  <Sparkles className="mx-auto h-8 w-8 text-amber-500" />
                                  <p className="font-display text-xl leading-relaxed font-semibold italic text-[#8c1d2e]">
                                    “
                                    {door.bookOutro ||
                                      'Solo son unas cuantas razones para amarte de las miles que hay, te amo mucho Luchi'}
                                    ”
                                  </p>
                                  <p className="text-xs font-medium text-[#5c363e]">
                                    — {senderName}
                                  </p>
                                </div>
                              )}
                            </motion.div>
                          </AnimatePresence>
                        </div>

                        {/* Page Navigation Controls */}
                        <div className="mt-5 flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => goToBookPage(bookPageIdx - 1)}
                            disabled={bookPageIdx === 0}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-[#2c0d14] transition-colors hover:bg-amber-50 disabled:opacity-40"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            <span>Anterior</span>
                          </button>

                          <div className="hidden items-center gap-1.5 sm:flex">
                            {Array.from({ length: totalBookSpreads }).map((_, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => goToBookPage(idx)}
                                aria-label={`Ir a página ${idx + 1}`}
                                className={`h-2.5 rounded-full transition-all ${
                                  idx === bookPageIdx
                                    ? 'w-5 bg-[#8c1d2e]'
                                    : 'w-2.5 bg-amber-300 hover:bg-amber-400'
                                }`}
                              />
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => goToBookPage(bookPageIdx + 1)}
                            disabled={bookPageIdx >= totalBookSpreads - 1}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#8c1d2e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6e1523] disabled:opacity-40"
                          >
                            <span>Pasar página</span>
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* THINGS-BOOK (DAY 20 · 100 COSAS QUE ME RECUERDAN A TI + MJ BAD SPINNING VINYL) */}
                  {door.type === 'things-book' && (
                    <div className="space-y-6">
                      {/* 1. Pinned Spinning Vinyl Turntable Player (MJ BAD + I Just Can't Stop Loving You) */}
                      {door.audioDataUrl && (
                        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/65 bg-gradient-to-br from-[#140c1c] via-[#341123] to-[#111827] p-5 text-white shadow-xl sm:p-6">
                          <div className="flex flex-col items-center gap-5 sm:flex-row">
                            {/* Spinning Vinyl Turntable Platter */}
                            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-amber-300/35 bg-black/35 p-2 shadow-inner">
                              <button
                                type="button"
                                onClick={() =>
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || "I Just Can't Stop Loving You",
                                      artist: door.songArtist || 'Michael Jackson',
                                      audioUrl: door.audioDataUrl!,
                                    },
                                  ])
                                }
                                aria-label={
                                  isAudioPlaying
                                    ? 'Pausar vinilo de Michael Jackson'
                                    : 'Reproducir vinilo de Michael Jackson'
                                }
                                className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[5px] border-neutral-900 bg-neutral-950 shadow-[0_0_26px_rgba(251,191,36,0.3)] transition-transform hover:scale-[1.03] ${
                                  isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                                }`}
                              >
                                {door.albumArtUrl ? (
                                  <img
                                    src={door.albumArtUrl}
                                    alt={door.songTitle || 'Michael Jackson BAD'}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full scale-[1.22] rounded-full object-cover object-center"
                                  />
                                ) : (
                                  <div className="h-full w-full rounded-full bg-rose-900" />
                                )}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-1.5 rounded-full border border-black/30"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-4 rounded-full border border-white/15"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200/90 bg-[#140c1c] shadow-inner"
                                />
                              </button>

                              {/* Animated Turntable Tonearm */}
                              <motion.div
                                aria-hidden="true"
                                animate={{ rotate: isAudioPlaying ? 22 : -4 }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                                style={{ transformOrigin: 'top center' }}
                                className="pointer-events-none absolute top-2 right-2.5 flex flex-col items-center"
                              >
                                <span className="h-3 w-3 rounded-full border border-amber-200 bg-amber-300 shadow-xs" />
                                <span className="h-14 w-1 rounded-full bg-gradient-to-b from-amber-200 to-neutral-300 shadow-sm" />
                                <span className="-mt-0.5 h-2.5 w-1.5 rounded-sm bg-rose-400" />
                              </motion.div>
                            </div>

                            {/* Track Details + Controls + Luis's Chat Note */}
                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-0.5 text-[10px] font-bold tracking-wider text-amber-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>
                                  {isAudioPlaying
                                    ? 'Vinilo girando mientras lees'
                                    : 'Toca play al vinilo'}
                                </span>
                              </div>

                              <h3 className="mt-2 font-display text-xl font-bold text-white">
                                {door.songTitle || "I Just Can't Stop Loving You"}
                              </h3>
                              <p className="text-xs font-medium text-amber-100/80">
                                {door.songArtist || 'Michael Jackson'}
                              </p>

                              <p className="mt-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 font-display text-sm leading-relaxed italic text-amber-100">
                                “{door.songNote || door.message}”
                              </p>

                              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || "I Just Can't Stop Loving You",
                                        artist: door.songArtist || 'Michael Jackson',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-[#2c0d14] shadow-md transition-transform hover:scale-[1.03] active:scale-95"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar vinilo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Reproducir vinilo</span>
                                    </>
                                  )}
                                </button>

                                {isAudioPlaying && (
                                  <div aria-hidden="true" className="flex h-4 items-end gap-0.5">
                                    {[0, 1, 2, 3].map((bar) => (
                                      <motion.span
                                        key={bar}
                                        animate={{ height: ['35%', '100%', '45%'] }}
                                        transition={{
                                          repeat: Infinity,
                                          duration: 0.72,
                                          delay: bar * 0.14,
                                        }}
                                        className="w-1 rounded-full bg-amber-300"
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 2. Decorated 100-Cosas Interactive Booklet */}
                      <div className="relative overflow-hidden rounded-3xl border-4 border-[#6e1523] bg-gradient-to-b from-[#fbf1df] via-[#f8eedb] to-[#f4e4c8] p-5 shadow-xl sm:p-7">
                        {/* Decorative Corner Sparkles */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/75 pb-3.5 text-xs font-semibold text-[#8c1d2e]">
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-[#b45309]" />
                            <span>{door.bookIntro || '100 cosas que me recuerdan a ti'}</span>
                          </span>

                          <div className="flex items-center gap-2">
                            {!thingsShowAll && (
                              <span className="rounded-full border border-amber-300/80 bg-white/80 px-2.5 py-0.5 text-[11px] tabular-nums text-[#6e474f]">
                                Página {Math.min(bookPageIdx + 1, totalThingsSpreads)} de {totalThingsSpreads}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setThingsShowAll((prev) => !prev);
                                audioEngine.playSectionChime();
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-[#8c1d2e]/30 bg-white px-3 py-1 text-[11px] font-bold text-[#8c1d2e] shadow-xs transition-colors hover:bg-rose-50"
                            >
                              <Sparkles className="h-3 w-3 text-amber-500" />
                              <span>{thingsShowAll ? 'Modo librito' : 'Ver las 100 juntas'}</span>
                            </button>
                          </div>
                        </div>

                        {thingsShowAll ? (
                          <div className="mt-5 space-y-5">
                            <div className="rounded-2xl border border-amber-300/80 bg-[#fffdf9] p-4 text-center shadow-xs">
                              <p className="font-display text-lg font-bold text-[#8c1d2e]">
                                {door.bookIntro || '100 cosas que me recuerdan a ti'}
                              </p>
                              <p className="mt-1 text-xs text-[#6e474f]">
                                Cada detalle, antojo, canción y momento que tiene tu nombre en mi mente
                              </p>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {bookReasons.map((item, idx) => (
                                <div
                                  key={`${item.numberLabel}-${idx}`}
                                  className={`flex items-start gap-3 rounded-2xl border p-3 shadow-xs ${
                                    idx % 3 === 0
                                      ? 'border-rose-200/90 bg-gradient-to-br from-[#fffdf9] to-[#fff4f6]'
                                      : idx % 3 === 1
                                        ? 'border-sky-200/90 bg-gradient-to-br from-[#fffdf9] to-[#f1f8fe]'
                                        : 'border-amber-200/90 bg-gradient-to-br from-[#fffdf9] to-[#fef9eb]'
                                  }`}
                                >
                                  <span className="inline-flex h-8 min-w-[38px] shrink-0 items-center justify-center rounded-full bg-[#8c1d2e] px-2 font-display text-xs font-bold text-amber-200 shadow-xs">
                                    {item.numberLabel}
                                  </span>
                                  <p className="pt-0.5 text-sm leading-snug font-medium text-[#2c0d14]">
                                    {item.text}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="rounded-2xl border-2 border-amber-300/85 bg-gradient-to-br from-[#8c1d2e] via-[#701322] to-[#3f0b14] p-6 text-center text-white shadow-lg">
                              <Heart className="mx-auto h-7 w-7 fill-rose-300 text-rose-200" />
                              <p className="mt-2 font-display text-3xl font-bold text-amber-200">
                                {door.bookOutro || 'Te amo'}
                              </p>
                              <p className="mt-2 text-xs leading-relaxed text-rose-100/90">
                                {door.message}
                              </p>
                              <p className="mt-3 font-display text-xs italic text-amber-200/90">
                                — {senderName}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <>
                            {/* Chaptered Booklet Pages */}
                            <div className="relative mt-5 min-h-[280px]">
                              <AnimatePresence mode="wait" custom={bookDir}>
                                <motion.div
                                  key={bookPageIdx}
                                  initial={{ opacity: 0, x: bookDir * 36 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={{ opacity: 0, x: -bookDir * 36 }}
                                  transition={{ duration: 0.24, ease: 'easeOut' }}
                                  className="w-full rounded-2xl border border-amber-300/85 bg-[#fffdf9] p-5 shadow-inner sm:p-7"
                                >
                                  {bookPageIdx === 0 ? (
                                    <div className="space-y-4 py-6 text-center">
                                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-300 bg-rose-50 shadow-xs">
                                        <Heart className="h-7 w-7 fill-[#b91c2b] text-[#b91c2b]" />
                                      </div>
                                      <p className="text-[11px] font-bold tracking-widest text-[#b45309] uppercase">
                                        Librito para mi Luchi
                                      </p>
                                      <h3 className="font-display text-2xl leading-snug font-bold text-[#8c1d2e] sm:text-3xl">
                                        {door.bookIntro || '100 cosas que me recuerdan a ti'}
                                      </h3>
                                      <p className="mx-auto max-w-md text-sm leading-relaxed text-[#5c363e]">
                                        Cada capítulo guarda pedacitos de ti, de tus gustos, tus risas y todo lo que me hace sonreír cuando pienso en ti.
                                      </p>
                                      <div className="pt-2">
                                        <button
                                          type="button"
                                          onClick={() => goToThingsPage(1)}
                                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-colors hover:bg-[#6e1523]"
                                        >
                                          <span>Empezar a leer (Capítulo 1)</span>
                                          <ChevronRight className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : bookPageIdx <= totalThingsChapters ? (
                                    (() => {
                                      const chapterIdx = bookPageIdx - 1;
                                      const sliceStart = chapterIdx * thingsChunkSize;
                                      const chapterItems = bookReasons.slice(
                                        sliceStart,
                                        sliceStart + thingsChunkSize,
                                      );
                                      const firstNum =
                                        chapterItems[0]?.numberLabel.replace('-', '') || '';
                                      const lastNum =
                                        chapterItems[chapterItems.length - 1]?.numberLabel.replace(
                                          '-',
                                          '',
                                        ) || '';
                                      return (
                                        <div className="space-y-4">
                                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
                                            <span className="font-display text-base font-bold text-[#8c1d2e]">
                                              Capítulo {bookPageIdx} · Del {firstNum} al {lastNum}
                                            </span>
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#8c1d2e]">
                                              {chapterItems.length} recuerdos
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                            {chapterItems.map((item, idx) => (
                                              <div
                                                key={`${item.numberLabel}-${idx}`}
                                                className={`flex items-start gap-2.5 rounded-xl border p-3 shadow-2xs ${
                                                  idx % 3 === 0
                                                    ? 'border-rose-200/85 bg-[#fff8f9]'
                                                    : idx % 3 === 1
                                                      ? 'border-sky-200/85 bg-[#f4faff]'
                                                      : 'border-amber-200/85 bg-[#fffcf2]'
                                                }`}
                                              >
                                                <span className="inline-flex h-7 min-w-[36px] shrink-0 items-center justify-center rounded-full bg-[#8c1d2e] px-2 font-display text-xs font-bold text-amber-200">
                                                  {item.numberLabel}
                                                </span>
                                                <p className="pt-0.5 text-sm leading-snug font-medium text-[#2c0d14]">
                                                  {item.text}
                                                </p>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <div className="space-y-4 py-6 text-center">
                                      <Sparkles className="mx-auto h-9 w-9 text-amber-500" />
                                      <p className="font-display text-3xl leading-relaxed font-bold text-[#8c1d2e] sm:text-4xl">
                                        {door.bookOutro || 'Te amo'}
                                      </p>
                                      <p className="mx-auto max-w-md rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4 text-sm leading-relaxed text-[#4b232c]">
                                        “{door.message}”
                                      </p>
                                      <p className="text-xs font-semibold italic text-[#5c363e]">
                                        — {senderName}
                                      </p>
                                    </div>
                                  )}
                                </motion.div>
                              </AnimatePresence>
                            </div>

                            {/* Quick Chapter Pills Strip */}
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                              {Array.from({ length: totalThingsSpreads }).map((_, idx) => {
                                const labelText =
                                  idx === 0
                                    ? 'Portada'
                                    : idx <= totalThingsChapters
                                      ? `Cap. ${idx}`
                                      : 'Te amo';
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => goToThingsPage(idx)}
                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                                      idx === bookPageIdx
                                        ? 'bg-[#8c1d2e] text-amber-200 shadow-xs'
                                        : 'border border-amber-300/70 bg-white/80 text-[#5c363e] hover:bg-amber-50'
                                    }`}
                                  >
                                    {labelText}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Page Navigation Controls */}
                            <div className="mt-4 flex items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => goToThingsPage(bookPageIdx - 1)}
                                disabled={bookPageIdx === 0}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-[#2c0d14] transition-colors hover:bg-amber-50 disabled:opacity-40"
                              >
                                <ChevronLeft className="h-4 w-4" />
                                <span>Anterior</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => goToThingsPage(bookPageIdx + 1)}
                                disabled={bookPageIdx >= totalThingsSpreads - 1}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#8c1d2e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6e1523] disabled:opacity-40"
                              >
                                <span>Pasar página</span>
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* VIDEO-MEMORIES (DAY 15 · FAVORITE VIDEOS THEATER PLAYER + PLAYLIST) */}
                  {door.type === 'video-memories' && (
                    <div className="space-y-6">
                      {/* 1. Cinema Stage + Active Video Player */}
                      {(() => {
                        const videos = door.videos || [];
                        const currentIdx = Math.min(activeVideoIdx, Math.max(0, videos.length - 1));
                        const currentVideo = videos[currentIdx];
                        return (
                          <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-b from-[#2b0913] via-[#450d1d] to-[#17060b] p-5 text-white shadow-xl sm:p-6">
                            {/* Top Romantic Theater Banner */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                              <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-amber-200 uppercase">
                                <Film className="h-4 w-4 text-rose-300" />
                                <span>Cine de Nuestra Historia</span>
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/40 bg-rose-400/20 px-3 py-0.5 text-[11px] font-bold text-rose-100">
                                <Heart className="h-3 w-3 fill-rose-300 text-rose-300" />
                                <span>
                                  Recuerdo {currentIdx + 1} de {videos.length}
                                </span>
                              </span>
                            </div>

                            {/* Cute Love Ribbon Badges */}
                            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
                              {[
                                'Nuestras risas :3',
                                'Nuestros besitos',
                                'Contigo siempre',
                                'Te amo infinito ❤️',
                              ].map((badge, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-full border border-amber-200/30 bg-white/10 px-3 py-0.5 text-amber-100"
                                >
                                  {badge}
                                </span>
                              ))}
                            </div>

                            {currentVideo && (
                              <div className="mt-4 space-y-3">
                                <div className="overflow-hidden rounded-2xl border-2 border-amber-300/55 bg-black shadow-2xl">
                                  <video
                                    key={currentVideo.videoUrl}
                                    src={currentVideo.videoUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    onPlay={() => audioEngine.stopAmbient()}
                                    className="mx-auto max-h-[440px] w-full bg-black object-contain"
                                  />
                                </div>

                                <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 sm:flex-row">
                                  <div className="text-center sm:text-left">
                                    <h3 className="font-display text-lg font-bold text-amber-200">
                                      {currentVideo.title}
                                    </h3>
                                    {currentVideo.subtitle && (
                                      <p className="mt-0.5 text-xs text-rose-100/90">
                                        {currentVideo.subtitle}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveVideoIdx((prev) =>
                                          prev > 0 ? prev - 1 : videos.length - 1,
                                        );
                                        audioEngine.playSectionChime();
                                      }}
                                      aria-label="Video anterior"
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-200/40 bg-black/30 px-3 py-1.5 text-xs font-bold text-amber-100 transition-colors hover:bg-black/50"
                                    >
                                      <ChevronLeft className="h-4 w-4" />
                                      <span>Anterior</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveVideoIdx((prev) =>
                                          prev < videos.length - 1 ? prev + 1 : 0,
                                        );
                                        audioEngine.playSectionChime();
                                      }}
                                      aria-label="Siguiente video"
                                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-[#2c0d14] shadow-sm transition-transform hover:scale-[1.02]"
                                    >
                                      <span>Siguiente</span>
                                      <ChevronRight className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Video Playlist Selector */}
                            {videos.length > 1 && (
                              <div className="mt-4 space-y-2">
                                <p className="text-[11px] font-bold tracking-wider text-amber-200/90 uppercase">
                                  Elige un recuerdo para reproducir
                                </p>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {videos.map((vid, idx) => {
                                    const active = idx === currentIdx;
                                    return (
                                      <button
                                        key={vid.videoUrl}
                                        type="button"
                                        onClick={() => {
                                          setActiveVideoIdx(idx);
                                          audioEngine.playSectionChime();
                                        }}
                                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                                          active
                                            ? 'border-amber-300 bg-gradient-to-r from-amber-300/25 to-rose-400/20 shadow-md'
                                            : 'border-white/15 bg-white/5 hover:bg-white/10'
                                        }`}
                                      >
                                        <span
                                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                            active
                                              ? 'bg-amber-300 text-[#2c0d14]'
                                              : 'bg-rose-800/70 text-amber-100'
                                          }`}
                                        >
                                          {active ? (
                                            <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                                          ) : (
                                            String(idx + 1).padStart(2, '0')
                                          )}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                          <p className="truncate text-xs font-bold text-white">
                                            {vid.title}
                                          </p>
                                          {vid.subtitle && (
                                            <p className="truncate text-[11px] text-rose-100/75">
                                              {vid.subtitle}
                                            </p>
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* 2. Sweet Love Note Card */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-rose-200 bg-gradient-to-b from-[#fffdf9] to-[#fff4f6] p-6 shadow-md">
                        <div className="mb-3 flex items-center justify-between border-b border-rose-200/80 pb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8c1d2e]">
                            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                            <span>Nuestra historia juntitos</span>
                          </span>
                          <Sparkles className="h-4 w-4 text-amber-500" />
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* CHRISTMAS-FINALE (DAY 24 · EL GRAN DÍA · FESTIVE HERO + FRAMED PHOTO + GRAND LETTER) */}
                  {door.type === 'christmas-finale' && (
                    <div className="space-y-6">
                      {/* 1. Festive Nochebuena Hero Banner with Lights, Bunting & Keepsake Photo */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/85 bg-gradient-to-b from-[#0b2e21] via-[#6e1222] to-[#3d0811] p-5 text-white shadow-2xl sm:p-7">
                        {/* Twinkling Fairy Bulbs */}
                        <div aria-hidden="true" className="mb-3 flex items-center justify-center gap-3">
                          {Array.from({ length: 11 }).map((_, idx) => (
                            <motion.span
                              key={idx}
                              animate={{ opacity: [0.45, 1, 0.45], scale: [0.9, 1.18, 0.9] }}
                              transition={{ repeat: Infinity, duration: 1.7, delay: idx * 0.15 }}
                              className={`h-2.5 w-2.5 rounded-full ${
                                idx % 3 === 0
                                  ? 'bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.95)]'
                                  : idx % 3 === 1
                                    ? 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.95)]'
                                    : 'bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,0.95)]'
                              }`}
                            />
                          ))}
                        </div>

                        {/* "FELIZ NAVIDAD" Pennants */}
                        <div className="flex flex-wrap items-center justify-center gap-1 text-[11px] font-extrabold tracking-wider">
                          {['F', 'E', 'L', 'I', 'Z', '🎄', 'N', 'A', 'V', 'I', 'D', 'A', 'D'].map(
                            (ch, i) => (
                              <span
                                key={i}
                                className={`flex h-7 w-6 items-center justify-center rounded-b-lg border border-amber-200/70 shadow-sm ${
                                  ch === '🎄'
                                    ? 'bg-amber-300 text-xs'
                                    : i % 2 === 0
                                      ? 'bg-[#c81e2b] text-white'
                                      : 'bg-[#166534] text-amber-100'
                                }`}
                              >
                                {ch}
                              </span>
                            ),
                          )}
                        </div>

                        <div className="mt-4 text-center">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/45 bg-amber-300/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                            <TreePine className="h-3.5 w-3.5 text-emerald-300" />
                            <span>Día 24 · El Gran Final Mágico</span>
                            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                          </span>
                          <h3 className="mt-2.5 font-display text-2xl font-bold text-amber-100 sm:text-3xl">
                            ¡Feliz Navidad, mi Luciana!
                          </h3>
                        </div>

                        {/* Framed Nochebuena Couple Portrait */}
                        {door.imageDataUrl && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.45 }}
                            className="relative mx-auto mt-5 max-w-md rounded-2xl border-[3px] border-amber-300 bg-[#fffdf7] p-3 pb-4 text-[#2c0d14] shadow-[0_20px_44px_rgba(0,0,0,0.45)]"
                          >
                            <div className="relative overflow-hidden rounded-xl border border-amber-200">
                              <img
                                src={door.imageDataUrl}
                                alt={door.imageCaption || 'Nuestra primera Navidad juntos'}
                                referrerPolicy="no-referrer"
                                className="max-h-[460px] w-full object-cover object-center"
                              />
                              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#b91c2b]/90 px-3 py-1 text-[11px] font-bold text-amber-100 shadow-sm backdrop-blur-xs">
                                <Heart className="h-3 w-3 fill-amber-200 text-amber-200" />
                                <span>24 de Diciembre</span>
                              </span>
                              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#14532d]/90 px-3 py-1 text-[11px] font-bold text-amber-100 shadow-sm backdrop-blur-xs">
                                <Sparkles className="h-3 w-3 text-amber-300" />
                                <span>1ra Navidad</span>
                              </span>
                            </div>
                            <p className="mt-3 text-center font-display text-base font-semibold italic text-[#8c1d2e]">
                              “{door.imageCaption || 'Nuestra primera Navidad juntos · ¡Feliz Navidad!'}”
                            </p>
                          </motion.div>
                        )}
                      </div>

                      {/* 2. Grand Finale Handwritten-Style Parchment Letter */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-[#fffdf9] via-[#fcf5e8] to-[#f8ebd4] p-6 shadow-xl sm:p-8">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/75 pb-3.5">
                          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-[#8c1d2e] uppercase">
                            <Gift className="h-4 w-4 text-[#b45309]" />
                            <span>Carta Final · 24 Días de Amor</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#8c1d2e] px-3 py-0.5 text-[11px] font-bold text-amber-200">
                            <Heart className="h-3 w-3 fill-rose-300 text-rose-300" />
                            <span>Para mi reina hermosa</span>
                          </span>
                        </div>

                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#2c0d14] sm:text-base">
                          {door.message}
                        </p>

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-amber-300/70 pt-4">
                          <p className="font-display text-base font-semibold italic text-[#8c1d2e]">
                            — {senderName}
                          </p>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/30 bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-900">
                            <TreePine className="h-3.5 w-3.5 text-emerald-700" />
                            <span>Nuestra primera Navidad de muchas</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MYSTERY-CARD (DAY 3 · SECRET HOUSE GIFT CLUE + BRING A BAG) */}
                  {door.type === 'mystery-card' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-br from-[#2b0f3f] via-[#4a1869] to-[#1c0829] p-6 text-white shadow-xl sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-200 uppercase">
                            <HelpCircle className="h-4 w-4 text-amber-300" />
                            <span>Misión secreta · 3 de diciembre</span>
                          </span>
                          <span className="rounded-full border border-purple-200/40 bg-purple-300/20 px-3 py-0.5 text-[11px] font-bold text-purple-100">
                            ¿Qué será? 👀
                          </span>
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-300 text-[#2b0f3f]">
                              <Gift className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="text-[11px] font-bold tracking-wide text-amber-200 uppercase">
                                Ubicación
                              </p>
                              <p className="text-sm font-semibold text-white">En mi casita 🏠</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-200 text-[#2b0f3f]">
                              <ShoppingBag className="h-5 w-5" />
                            </div>
                            <div>
                              <p className="text-[11px] font-bold tracking-wide text-purple-200 uppercase">
                                Requisito secreto
                              </p>
                              <p className="text-sm font-semibold text-white">Traer una bolsita 🛍️</p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 rounded-2xl border-2 border-dashed border-amber-300/80 bg-[#fffaf0] p-5 text-[#2c0d14] shadow-lg">
                          <p className="font-display text-lg font-semibold leading-relaxed text-[#3a1252]">
                            “{door.message}”
                          </p>
                          <p className="mt-3 font-display text-sm italic text-[#8c1d2e]">
                            — {senderName}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LOVE-VIDEO (DAY 6 · KISSES & MORNING LOVE VIDEO) */}
                  {door.type === 'love-video' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-rose-300/80 bg-gradient-to-b from-[#7f102c] via-[#5e0b20] to-[#360612] p-5 text-white shadow-xl sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-rose-100 uppercase">
                            <Heart className="h-4 w-4 fill-rose-300 text-rose-200" />
                            <span>Besitos de buenos días · 6 de diciembre</span>
                          </span>
                          <span className="rounded-full bg-rose-400/25 px-3 py-0.5 text-[11px] font-bold text-rose-100">
                            Para sonreír &lt;3
                          </span>
                        </div>

                        {door.videoUrl && (
                          <div className="mx-auto mt-5 max-w-[300px] overflow-hidden rounded-2xl border-4 border-rose-200/85 bg-black shadow-2xl">
                            <video
                              src={door.videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="max-h-[420px] w-full object-contain"
                            />
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border-2 border-rose-200 bg-gradient-to-b from-[#fffafb] to-[#fff0f3] p-6 shadow-sm">
                        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#9f1239]">
                          <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                          <span>Con todo mi amor para ti</span>
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* CURIOUS-VIDEO (DAY 7 · DATO CURIOSO TIKTOK CONFESSION) */}
                  {door.type === 'curious-video' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#291430] via-[#4a183b] to-[#1a0d22] p-5 text-white shadow-xl sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-200 uppercase">
                            <Sparkles className="h-4 w-4 text-amber-300" />
                            <span>Dato curioso · 7 de diciembre</span>
                          </span>
                          <span className="rounded-full border border-pink-300/40 bg-pink-400/20 px-3 py-0.5 text-[11px] font-bold text-pink-100">
                            Confesión 👀
                          </span>
                        </div>

                        {door.videoUrl && (
                          <div className="mx-auto mt-5 max-w-[300px] overflow-hidden rounded-2xl border-4 border-amber-300/85 bg-black shadow-2xl">
                            <video
                              src={door.videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="max-h-[430px] w-full object-contain"
                            />
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#fffdf7] to-[#fef3c7]/50 p-6 shadow-sm">
                        <div className="mb-3 flex items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#8c1d2e] uppercase">
                            <Film className="h-4 w-4 text-[#b45309]" />
                            <span>Dato curioso de ese día</span>
                          </span>
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-[#8c1d2e]">
                            JAJAJAJ 👀
                          </span>
                        </div>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* KDRAMA-LOVE (DAY 11 · CELESTE K-DRAMA + 11:11 + ONLY SPINNING VINYL) */}
                  {door.type === 'kdrama-love' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-sky-300 bg-gradient-to-b from-[#cdeeff] via-[#e6f6ff] to-[#bfe7ff] p-5 text-[#082f49] shadow-xl sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-300/70 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#0369a1] uppercase">
                            <Sparkles className="h-4 w-4 text-[#0284c7]" />
                            <span>El amor de película · 11:11</span>
                          </span>
                          <span className="rounded-full border border-sky-400/50 bg-white/80 px-3 py-0.5 text-[11px] font-bold text-[#0369a1]">
                            우리의 K-드라마 💙
                          </span>
                        </div>

                        {/* Spinning ONLY (LeeHi) Turntable */}
                        <div className="mt-5 rounded-2xl border border-sky-300/70 bg-gradient-to-br from-[#0e446b] via-[#135c8f] to-[#082d4a] p-4 text-white shadow-lg">
                          <div className="flex flex-col items-center gap-4 sm:flex-row">
                            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border border-sky-200/25 bg-[#07243b]/90 p-2 shadow-inner">
                              <button
                                type="button"
                                onClick={() =>
                                  door.audioDataUrl &&
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'ONLY',
                                      artist: door.songArtist || 'LeeHi',
                                      audioUrl: door.audioDataUrl,
                                    },
                                  ])
                                }
                                aria-label={isAudioPlaying ? 'Pausar ONLY' : 'Reproducir ONLY'}
                                className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-[5px] border-neutral-900 bg-neutral-950 shadow-xl ${
                                  isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                                }`}
                              >
                                {door.albumArtUrl ? (
                                  <img
                                    src={door.albumArtUrl}
                                    alt={door.songTitle || 'ONLY'}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="h-full w-full rounded-full bg-sky-700" />
                                )}
                                <span className="pointer-events-none absolute inset-3 rounded-full border border-white/20" />
                                <span className="pointer-events-none absolute h-3.5 w-3.5 rounded-full border-2 border-sky-200 bg-[#07243b]" />
                              </button>
                              <motion.div
                                aria-hidden="true"
                                animate={{ rotate: isAudioPlaying ? 20 : -5 }}
                                transition={{ duration: 0.45 }}
                                style={{ transformOrigin: 'top center' }}
                                className="pointer-events-none absolute top-2 right-2 flex flex-col items-center"
                              >
                                <span className="h-2.5 w-2.5 rounded-full bg-sky-200" />
                                <span className="h-12 w-1 rounded-full bg-sky-100" />
                                <span className="-mt-0.5 h-2 w-1.5 rounded-sm bg-amber-300" />
                              </motion.div>
                            </div>

                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>{isAudioPlaying ? 'Sonando nuestro K-drama' : 'Dale play al vinilo'}</span>
                              </p>
                              <h3 className="mt-1 font-display text-xl font-bold text-white">
                                {door.songTitle || 'ONLY'}
                              </h3>
                              <p className="text-xs font-medium text-sky-100/85">
                                {door.songArtist || 'LeeHi'}
                              </p>
                              {door.audioDataUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || 'ONLY',
                                        artist: door.songArtist || 'LeeHi',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-200 px-4 py-1.5 text-xs font-bold text-[#082f49] shadow-sm transition-transform hover:scale-[1.03]"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar ONLY</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Escuchar ONLY</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Rave Screenshot */}
                        {door.imageDataUrl && (
                          <button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            className="mx-auto mt-5 block w-full max-w-[260px] rounded-2xl border-4 border-white bg-white p-2 pb-3 text-center shadow-lg transition-transform hover:scale-[1.02]"
                          >
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || 'Nuestro K-drama en Rave'}
                              referrerPolicy="no-referrer"
                              className="max-h-72 w-full rounded-xl object-cover object-top"
                            />
                            <p className="mt-2 font-display text-xs font-semibold italic text-[#0369a1]">
                              {door.imageCaption || 'Nuestros primeros k-dramas en Rave'}
                            </p>
                            <span className="mt-0.5 block text-[10px] text-[#4b6f84]">
                              Toca la captura para verla en grande
                            </span>
                          </button>
                        )}
                      </div>

                      {/* Celeste Love Message Card */}
                      <div className="rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-[#f4fbff] to-[#e4f4ff] p-6 text-[#082f49] shadow-sm">
                        <h4 className="mb-3 font-display text-lg font-bold text-[#0369a1]">
                          El amor de película 💙 11:11
                        </h4>
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#0c3559]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#0369a1]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* REINA-PEPIADA (DAY 13 · ROSES PHOTO + REINA PEPIADA VINYL + CUTTABLE COOKING VOUCHER) */}
                  {door.type === 'reina-pepiada' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-rose-300/80 bg-gradient-to-b from-[#7a1228] via-[#5e0c1d] to-[#3a0712] p-5 text-white shadow-xl sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-rose-100 uppercase">
                            <Heart className="h-4 w-4 fill-rose-300 text-rose-200" />
                            <span>13 de diciembre · Mi Reina Pepiada &lt;3</span>
                          </span>
                          <span className="rounded-full bg-amber-300/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                            El día que todo comenzó
                          </span>
                        </div>

                        {door.imageDataUrl && (
                          <button
                            type="button"
                            onClick={() => setCollageLightboxIdx(0)}
                            className="mx-auto mt-5 block w-full max-w-[290px] rounded-2xl border-4 border-[#fffaf2] bg-[#fffaf2] p-2.5 pb-4 text-[#2c0d14] shadow-2xl transition-transform hover:scale-[1.02]"
                          >
                            <img
                              src={door.imageDataUrl}
                              alt={door.imageCaption || '¿Quieres ser mi San Valentín?'}
                              referrerPolicy="no-referrer"
                              className="max-h-80 w-full rounded-xl object-cover object-center"
                            />
                            <p className="mt-2.5 font-display text-sm font-semibold italic text-[#8c1d2e]">
                              “{door.imageCaption || '¿Quieres ser mi San Valentín? Sí / Sí'}”
                            </p>
                          </button>
                        )}
                      </div>

                      {/* Reina Pepiada Spinning Vinyl Player */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/75 bg-gradient-to-br from-[#2b0914] via-[#5c1125] to-[#1a060b] p-5 text-white shadow-xl">
                        <div className="flex flex-col items-center gap-5 sm:flex-row">
                          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border border-amber-200/25 bg-black/40 p-2 shadow-inner">
                            <button
                              type="button"
                              onClick={() => {
                                if (door.audioDataUrl) {
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Reina Pepiada',
                                      artist: door.songArtist || 'Álvaro Díaz',
                                      audioUrl: door.audioDataUrl,
                                    },
                                  ]);
                                } else {
                                  setDemoVinylSpin((s) => !s);
                                }
                              }}
                              aria-label="Reproducir o girar vinilo Reina Pepiada"
                              className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-[5px] border-neutral-900 bg-neutral-950 shadow-xl ${
                                (door.audioDataUrl ? isAudioPlaying : demoVinylSpin)
                                  ? 'animate-[spin_6s_linear_infinite]'
                                  : ''
                              }`}
                            >
                              {door.albumArtUrl ? (
                                <img
                                  src={door.albumArtUrl}
                                  alt="Reina Pepiada - Álvaro Díaz"
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full rounded-full object-cover"
                                />
                              ) : (
                                <div className="h-full w-full rounded-full bg-rose-700" />
                              )}
                              <span className="pointer-events-none absolute inset-3 rounded-full border border-white/20" />
                              <span className="pointer-events-none absolute h-3.5 w-3.5 rounded-full border-2 border-amber-200 bg-[#2b0914]" />
                            </button>
                            <motion.div
                              aria-hidden="true"
                              animate={{
                                rotate: (door.audioDataUrl ? isAudioPlaying : demoVinylSpin) ? 20 : -5,
                              }}
                              transition={{ duration: 0.45 }}
                              style={{ transformOrigin: 'top center' }}
                              className="pointer-events-none absolute top-2 right-2 flex flex-col items-center"
                            >
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                              <span className="h-12 w-1 rounded-full bg-amber-100" />
                              <span className="-mt-0.5 h-2 w-1.5 rounded-sm bg-rose-400" />
                            </motion.div>
                          </div>

                          <div className="min-w-0 flex-1 text-center sm:text-left">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                              <Disc3
                                className={`h-3.5 w-3.5 ${
                                  (door.audioDataUrl ? isAudioPlaying : demoVinylSpin)
                                    ? 'animate-spin'
                                    : ''
                                }`}
                              />
                              <span>
                                {door.audioDataUrl
                                  ? isAudioPlaying
                                    ? 'Sonando para ti'
                                    : 'Toca play al vinilo'
                                  : 'Vinilo listo (sube el MP3 en Gestionar)'}
                              </span>
                            </p>
                            <h3 className="mt-1 font-display text-xl font-bold text-white">
                              {door.songTitle || 'Reina Pepiada'}
                            </h3>
                            <p className="text-xs font-medium text-rose-100/85">
                              {door.songArtist || 'Álvaro Díaz'}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                if (door.audioDataUrl) {
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Reina Pepiada',
                                      artist: door.songArtist || 'Álvaro Díaz',
                                      audioUrl: door.audioDataUrl,
                                    },
                                  ]);
                                } else {
                                  setDemoVinylSpin((s) => !s);
                                }
                              }}
                              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-300 px-4 py-1.5 text-xs font-bold text-[#2c0d14] shadow-sm transition-transform hover:scale-[1.03]"
                            >
                              {(door.audioDataUrl ? isAudioPlaying : demoVinylSpin) ? (
                                <>
                                  <Pause className="h-4 w-4" />
                                  <span>Pausar vinilo</span>
                                </>
                              ) : (
                                <>
                                  <Play className="h-4 w-4 translate-x-0.5" />
                                  <span>{door.audioDataUrl ? 'Reproducir vinilo' : 'Girar vinilo'}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Message Card */}
                      <div className="rounded-2xl border border-amber-300 bg-white p-6 shadow-sm">
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>

                      {/* Cuttable Voucher: Cocinarte lo que quieras */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-amber-500/90 bg-gradient-to-br from-[#fffdf8] via-[#fef2e4] to-[#fde4d4] p-5 shadow-md">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div>
                            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#9e1c2b] uppercase">
                              <Utensils className="h-3.5 w-3.5 text-[#b45309]" />
                              <span>Ticket para cortar · Reina Pepiada</span>
                            </p>
                            <h3 className="mt-1 font-display text-2xl font-bold text-[#2c0d14]">
                              {door.voucherLabel || 'Cocinarte lo que quieras'}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#6e474f]">
                              {door.voucherDetail || 'Válido cuando tú quieras'}
                            </p>
                          </div>

                          {!ticketCut && !door.redeemedAt ? (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playSealBreakSound();
                                setTicketCut(true);
                              }}
                              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border-2 border-dashed border-amber-500 bg-amber-300 px-4 py-2 text-xs font-extrabold text-[#2c0d14] shadow-sm transition-transform hover:scale-105"
                            >
                              <Scissors className="h-4 w-4" />
                              <span>Cortar ticket</span>
                            </button>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                              <Check className="h-4 w-4" />
                              <span>¡Ticket cortado!</span>
                            </span>
                          )}
                        </div>

                        {(ticketCut || door.redeemedAt) && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-400 pt-3.5">
                            {door.redeemedAt ? (
                              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                                <Check className="h-4 w-4" />
                                <span>
                                  Vale canjeado el{' '}
                                  {new Date(door.redeemedAt).toLocaleDateString('es-ES', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </span>
                            ) : (
                              <>
                                <span className="text-xs font-medium text-[#6e474f]">
                                  ¿Qué platillo te provoco preparar hoy, mi amor?
                                </span>
                                <button
                                  type="button"
                                  onClick={handleRedeem}
                                  className="min-h-[42px] rounded-xl bg-[#8c1d2e] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#6e1523]"
                                >
                                  Canjear vale ahora
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* DINNER-22 (DAY 22 · 11 + 11 = 22 DINNER VOUCHER) */}
                  {door.type === 'dinner-22' && (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/85 bg-gradient-to-br from-[#0b2340] via-[#133b66] to-[#3b102c] p-6 text-white shadow-xl">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-200 uppercase">
                            <Clock className="h-4 w-4 text-sky-200" />
                            <span>11 + 11 = 22 · Día Mágico</span>
                          </span>
                          <span className="rounded-full bg-amber-300/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                            x2 Amor 💛💙
                          </span>
                        </div>

                        <div className="mt-5 rounded-2xl border-2 border-dashed border-amber-300 bg-gradient-to-br from-[#fffdf7] via-[#fef6e4] to-[#e6f5ff] p-6 text-[#0b2340] shadow-lg">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <span className="inline-block rounded-full bg-[#0369a1] px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                                Vale especial · 22 Dic
                              </span>
                              <h3 className="mt-2 font-display text-2xl font-bold text-[#8c1d2e]">
                                {door.voucherLabel || 'Vale por una cena juntos'}
                              </h3>
                              <p className="mt-1 text-xs font-medium text-[#4b5e73]">
                                {door.voucherDetail}
                              </p>
                            </div>
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-white text-[#b45309] shadow-xs">
                              <Utensils className="h-6 w-6" />
                            </div>
                          </div>

                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-400/70 pt-4">
                            {door.redeemedAt ? (
                              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                                <Check className="h-4 w-4" />
                                <span>
                                  Cena confirmada el{' '}
                                  {new Date(door.redeemedAt).toLocaleDateString('es-ES', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </span>
                            ) : (
                              <>
                                <span className="text-xs font-medium text-[#4b5e73]">
                                  Válido para nuestra noche especial del 22
                                </span>
                                <button
                                  type="button"
                                  onClick={handleRedeem}
                                  className="min-h-[44px] rounded-xl bg-[#8c1d2e] px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#6e1523]"
                                >
                                  Canjear cena ahora
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-sky-200 bg-gradient-to-b from-[#fffdf9] to-[#f0f9ff] p-6 shadow-sm">
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#0c3559]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* CINEMA-VINYL (DAY 23 · ELVIS AUTOPLAY VINYL + CUTTABLE CHRISTMAS CINEMA TICKET) */}
                  {door.type === 'cinema-vinyl' && (
                    <div className="space-y-5">
                      {/* Colorful Christmas Cinema & Elvis Vinyl Turntable */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/85 bg-gradient-to-br from-[#0e4429] via-[#7b1322] to-[#1a0b12] p-5 text-white shadow-2xl">
                        <div className="flex flex-col items-center gap-5 sm:flex-row">
                          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-amber-200/30 bg-[#12080d]/90 p-2 shadow-inner">
                            <button
                              type="button"
                              onClick={() =>
                                door.audioDataUrl &&
                                startGraduationSong(0, [
                                  {
                                    title: door.songTitle || "Can't Help Falling in Love",
                                    artist: door.songArtist || 'Elvis Presley',
                                    audioUrl: door.audioDataUrl,
                                  },
                                ])
                              }
                              aria-label={isAudioPlaying ? 'Pausar Elvis' : 'Reproducir Elvis'}
                              className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[6px] border-neutral-900 bg-neutral-950 shadow-[0_0_26px_rgba(251,191,36,0.35)] ${
                                isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                              }`}
                            >
                              {door.albumArtUrl ? (
                                <img
                                  src={door.albumArtUrl}
                                  alt={door.songTitle || "Can't Help Falling in Love"}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full rounded-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#c81e2b] via-[#d97706] to-[#15803d] p-2 text-center">
                                  <Heart className="h-6 w-6 fill-amber-100 text-amber-100" />
                                  <span className="mt-1 font-display text-[9px] font-bold tracking-wider text-amber-50 uppercase">
                                    Elvis · Navidad
                                  </span>
                                </div>
                              )}
                              <span className="pointer-events-none absolute inset-1.5 rounded-full border border-white/15" />
                              <span className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200 bg-[#12080d]" />
                            </button>

                            <motion.div
                              aria-hidden="true"
                              animate={{ rotate: isAudioPlaying ? 22 : -4 }}
                              transition={{ duration: 0.45 }}
                              style={{ transformOrigin: 'top center' }}
                              className="pointer-events-none absolute top-2 right-2.5 flex flex-col items-center"
                            >
                              <span className="h-3 w-3 rounded-full border border-amber-100 bg-amber-300" />
                              <span className="h-14 w-1 rounded-full bg-gradient-to-b from-amber-200 to-neutral-200" />
                              <span className="-mt-0.5 h-2.5 w-1.5 rounded-sm bg-rose-400" />
                            </motion.div>
                          </div>

                          <div className="min-w-0 flex-1 text-center sm:text-left">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                              <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                              <span>{isAudioPlaying ? 'Sonando para ti' : 'Toca play al vinilo'}</span>
                            </p>
                            <h3 className="mt-1 font-display text-xl font-bold text-white">
                              {door.songTitle || "Can't Help Falling in Love"}
                            </h3>
                            <p className="text-xs font-medium text-amber-100/85">
                              {door.songArtist || 'Elvis Presley'}
                            </p>

                            {door.audioDataUrl && (
                              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || "Can't Help Falling in Love",
                                        artist: door.songArtist || 'Elvis Presley',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-[#2c0d14] shadow-md transition-transform hover:scale-[1.03]"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar vinilo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Reproducir vinilo</span>
                                    </>
                                  )}
                                </button>
                                <div className="flex h-6 items-end gap-1" aria-hidden="true">
                                  {WAVE_BARS.slice(0, 10).map((height, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        height: `${isAudioPlaying ? Math.max(5, (height + ((idx * 5) % 14)) % 22) : 5}px`,
                                      }}
                                      className={`w-1 rounded-full bg-amber-200 transition-all duration-300 ${
                                        isAudioPlaying ? 'opacity-100' : 'opacity-45'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Cuttable Christmas Cinema Ticket */}
                      <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-emerald-600/75 bg-gradient-to-br from-[#fffdf7] via-[#fef2e4] to-[#ecfdf5] p-5 shadow-md">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#15803d] uppercase">
                              <Film className="h-4 w-4 text-[#b91c2b]" />
                              <span>Cine Navideño · Admit Two</span>
                            </div>
                            <h3 className="mt-1 font-display text-2xl font-bold text-[#2c0d14]">
                              {door.voucherLabel || 'Ticket para ir al cine en época navideña'}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#5c363e]">
                              {door.voucherDetail}
                            </p>
                          </div>

                          {!ticketCut && !door.redeemedAt ? (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playSealBreakSound();
                                setTicketCut(true);
                              }}
                              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border-2 border-dashed border-[#b91c2b] bg-gradient-to-r from-[#c81e2b] to-[#15803d] px-4 py-2 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105"
                            >
                              <Scissors className="h-4 w-4" />
                              <span>Cortar ticket</span>
                            </button>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
                              <Check className="h-4 w-4" />
                              <span>¡Entrada cortada! 🍿</span>
                            </span>
                          )}
                        </div>

                        {(ticketCut || door.redeemedAt) && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-emerald-600/40 pt-3.5">
                            {door.redeemedAt ? (
                              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                                <Check className="h-4 w-4" />
                                <span>
                                  Cita de cine confirmada el{' '}
                                  {new Date(door.redeemedAt).toLocaleDateString('es-ES', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </span>
                            ) : (
                              <>
                                <span className="text-xs font-medium text-[#5c363e]">
                                  ¿Qué peli navideña vemos abrazaditos, mi amor?
                                </span>
                                <button
                                  type="button"
                                  onClick={handleRedeem}
                                  className="min-h-[42px] rounded-xl bg-[#8c1d2e] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#6e1523]"
                                >
                                  Canjear ticket de cine
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Colorful Festive Message Card */}
                      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#fffdf9] via-[#fff5eb] to-[#ecfdf5] p-6 shadow-sm">
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                          {door.message}
                        </p>
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* SIBLINGS COLLAGE + DYNAMIC STORY (DAY 8) */}
                  {door.type === 'collage' && (
                    <div className="space-y-5">
                      {/* Main Hero Photo (Luis with her brother on monkey bars) */}
                      {door.imageDataUrl && (
                        <motion.button
                          type="button"
                          onClick={() => setCollageLightboxIdx(0)}
                          initial={{ opacity: 0, y: 12, rotate: -1 }}
                          animate={{ opacity: 1, y: 0, rotate: -0.5 }}
                          className="group relative mx-auto block w-full max-w-xs rounded-2xl border border-amber-300 bg-white p-3 pb-4 text-center shadow-lg transition-transform hover:scale-[1.01]"
                        >
                          <div
                            aria-hidden="true"
                            className="mx-auto -mt-5 mb-2 h-4 w-24 rounded-sm bg-sky-200/90 shadow-xs"
                          />
                          <img
                            src={door.imageDataUrl}
                            alt={door.imageCaption || door.title}
                            referrerPolicy="no-referrer"
                            className="aspect-[3/4] w-full rounded-xl object-cover object-center"
                          />
                          <p className="mt-3 font-display text-sm font-semibold italic text-[#8c1d2e]">
                            {door.imageCaption || '8 de febrero · Con tus 3 pequeños'}
                          </p>
                          <span className="mt-1 block text-[11px] text-[#6e474f]">
                            Toca cualquier foto para verla en grande
                          </span>
                        </motion.button>
                      )}

                      {/* Collage Grid of the 5 Sibling Photos */}
                      {door.collageImages && door.collageImages.length > 0 && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {door.collageImages.map((photo, idx) => {
                            const tiltClass =
                              idx % 3 === 0
                                ? '-rotate-1'
                                : idx % 3 === 1
                                  ? 'rotate-1'
                                  : '-rotate-0.5';
                            return (
                              <motion.button
                                key={photo.url}
                                type="button"
                                onClick={() => setCollageLightboxIdx(idx + 1)}
                                initial={{ opacity: 0, scale: 0.92, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                transition={{ delay: 0.08 * idx, duration: 0.3 }}
                                className={`rounded-xl border border-amber-300/80 bg-white p-2 pb-3 text-center shadow-md transition-transform hover:z-10 hover:scale-105 ${tiltClass}`}
                              >
                                <img
                                  src={photo.url}
                                  alt={photo.caption || `Recuerdo ${idx + 2}`}
                                  referrerPolicy="no-referrer"
                                  className="aspect-square w-full rounded-lg object-cover object-top"
                                />
                                {photo.caption && (
                                  <p className="mt-2 line-clamp-1 font-display text-[11px] italic text-[#5c363e]">
                                    {photo.caption}
                                  </p>
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      )}

                      {/* Dynamic Interactive Story Message Reveal */}
                      <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-[#fffdf9] to-[#f8eedb] p-5 shadow-sm">
                        <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8c1d2e]">
                            <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                            <span>Recuerdo interactivo · 8 de febrero</span>
                          </span>
                          {storySegments.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCollageStoryStep((prev) =>
                                  prev < storySegments.length ? storySegments.length : 0,
                                )
                              }
                              className="text-xs font-semibold text-[#8c1d2e] hover:underline"
                            >
                              {collageStoryStep >= storySegments.length
                                ? 'Modo paso a paso'
                                : 'Ver todo junto'}
                            </button>
                          )}
                        </div>

                        <div className="mt-4 space-y-3">
                          {storySegments.map((seg, idx) => {
                            const visible =
                              collageStoryStep >= storySegments.length || idx <= collageStoryStep;
                            if (!visible) return null;
                            return (
                              <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35 }}
                                className="rounded-xl border border-amber-200/80 bg-white/90 p-4 text-[15px] leading-relaxed text-[#3a161e] shadow-2xs"
                              >
                                {seg}
                              </motion.div>
                            );
                          })}
                        </div>

                        {collageStoryStep < storySegments.length - 1 && (
                          <button
                            type="button"
                            onClick={() => setCollageStoryStep((s) => s + 1)}
                            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6e1523]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Seguir leyendo recuerdo</span>
                          </button>
                        )}
                        <p className="mt-4 font-display text-sm italic text-[#8c1d2e]">
                          — {senderName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* PHOTO POLAROID */}
                  {door.type === 'photo' && (
                    <div className="mx-auto max-w-sm rounded-2xl border border-amber-300/70 bg-white p-4 pb-6 shadow-md">
                      {door.imageDataUrl ? (
                        <img
                          src={door.imageDataUrl}
                          alt={door.imageCaption || door.title}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#641222] via-[#8c1d2e] to-[#133e2b] p-6 text-center text-white">
                          <Camera className="h-10 w-10 text-amber-200" />
                          <p className="mt-2 text-xs text-amber-100">
                            Espacio para vuestra foto favorita (súbela en Gestionar)
                          </p>
                        </div>
                      )}
                      <p className="mt-4 text-center font-display text-base italic text-[#2c0d14]">
                        {door.imageCaption || door.title}
                      </p>
                    </div>
                  )}

                  {/* NUESTRA CANCIÓN (Postage-Stamp & Red Player Card) */}
                  {door.type === 'song' && (
                    <div className="space-y-4">
                      <div className="relative mx-auto max-w-md">
                        <div
                          aria-hidden="true"
                          className={`absolute top-1/2 -left-10 hidden h-36 w-36 -translate-y-1/2 items-center justify-center rounded-full border-4 border-neutral-800 bg-neutral-950 shadow-xl sm:flex ${
                            isAudioPlaying ? 'animate-spin-slow' : ''
                          }`}
                        >
                          <div className="h-24 w-24 rounded-full border border-white/10" />
                          <div className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-[#b91c2b] text-amber-200">
                            <Music className="h-4 w-4" />
                          </div>
                        </div>

                        <div className="relative z-10 rounded-2xl border-4 border-[#b91c2b] bg-[#fff9f2] p-4 shadow-lg">
                          <div className="rounded-xl border-2 border-dotted border-[#b91c2b]/45 p-3">
                            {door.imageDataUrl && (
                              <div className="overflow-hidden rounded-xl border border-amber-200 bg-black/5">
                                <img
                                  src={door.imageDataUrl}
                                  alt={door.songTitle || 'Nuestra canción'}
                                  referrerPolicy="no-referrer"
                                  className="aspect-[4/3] w-full object-cover object-center"
                                />
                              </div>
                            )}

                            <div className="mt-3 flex items-center gap-3">
                              {door.albumArtUrl ? (
                                <img
                                  src={door.albumArtUrl}
                                  alt={door.songArtist || 'Portada del álbum'}
                                  referrerPolicy="no-referrer"
                                  className="h-14 w-14 shrink-0 rounded-lg border border-amber-300 object-cover shadow-xs"
                                />
                              ) : (
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#b91c2b] text-amber-200">
                                  <Music className="h-6 w-6" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-lg font-semibold text-[#8c1d2e]">
                                  {door.songTitle || 'Nuestra canción especial'}
                                </p>
                                <p className="truncate text-xs font-medium text-[#5c363e]">
                                  {door.songArtist || 'Selección navideña romántica'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mx-auto flex max-w-md items-center justify-between gap-4 rounded-2xl bg-[#b91c2b] px-5 py-3.5 text-white shadow-md">
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold tracking-wider text-amber-100 uppercase">
                            {isAudioPlaying ? 'Sonando para ti' : 'Play the music'}
                          </p>
                          <div className="mt-2 flex h-8 items-center gap-1" aria-hidden="true">
                            {WAVE_BARS.map((height, idx) => (
                              <span
                                key={idx}
                                style={{
                                  height: `${isAudioPlaying ? Math.max(8, (height + ((idx * 7) % 14)) % 32) : Math.round(height * 0.65)}px`,
                                }}
                                className={`w-1 rounded-full bg-white/90 transition-all duration-300 ${
                                  isAudioPlaying ? 'opacity-100' : 'opacity-70'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={
                            door.audioDataUrl
                              ? () =>
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Nuestra Canción',
                                      artist: door.songArtist || '',
                                      audioUrl: door.audioDataUrl!,
                                    },
                                  ])
                              : handleToggleAudio
                          }
                          aria-label={isAudioPlaying ? 'Pausar canción' : 'Reproducir canción'}
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#b91c2b] shadow-md transition-transform hover:scale-105 active:scale-95"
                        >
                          {isAudioPlaying ? (
                            <Pause className="h-5 w-5" />
                          ) : (
                            <Play className="h-5 w-5 translate-x-0.5" />
                          )}
                        </button>
                      </div>

                      {door.songUrl && (
                        <div className="flex justify-center">
                          <a
                            href={door.songUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-[#8c1d2e] transition-colors hover:bg-amber-50"
                          >
                            <span>Abrir en Spotify / YouTube</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}

                      {(() => {
                        const embedSrc = getEmbedUrl(door.songUrl);
                        if (!embedSrc) return null;
                        return (
                          <div className="overflow-hidden rounded-xl border border-amber-300/70">
                            <iframe
                              src={embedSrc}
                              title={door.songTitle || 'Reproductor musical'}
                              width="100%"
                              height={embedSrc.includes('spotify') ? '152' : '200'}
                              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                              loading="lazy"
                              className="border-0"
                            />
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* VOICE MEMO */}
                  {door.type === 'voice' && (
                    <div className="rounded-2xl border border-amber-300/70 bg-white p-5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handleToggleAudio}
                            aria-label={isAudioPlaying ? 'Pausar audio' : 'Reproducir audio'}
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#8c1d2e] text-white transition-colors hover:bg-[#6e1523]"
                          >
                            {isAudioPlaying ? (
                              <Pause className="h-5 w-5" />
                            ) : (
                              <Play className="h-5 w-5 translate-x-0.5" />
                            )}
                          </button>
                          <div>
                            <p className="text-sm font-semibold text-[#2c0d14]">
                              {door.audioDataUrl
                                ? 'Nota de voz personalizada'
                                : 'Melodía navideña de buenos días'}
                            </p>
                            <p className="text-xs text-[#6e474f]">
                              {door.audioDataUrl
                                ? 'Grabado especialmente para ti'
                                : 'Puedes subir un archivo de audio desde Gestionar'}
                            </p>
                          </div>
                        </div>
                        <Mic className="h-5 w-5 text-[#8c1d2e]" aria-hidden="true" />
                      </div>
                      {door.audioDataUrl && (
                        <audio
                          ref={audioRef}
                          src={door.audioDataUrl}
                          onPlay={() => {
                            audioEngine.stopAmbient();
                            setIsAudioPlaying(true);
                          }}
                          onPause={() => setIsAudioPlaying(false)}
                          onEnded={() => setIsAudioPlaying(false)}
                          onError={() => setIsAudioPlaying(false)}
                          className="mt-3 w-full"
                          controls
                        />
                      )}
                    </div>
                  )}

                  {/* VOUCHER (With optional Reference Image + Spinning Vinyl Song on Day 12 + VIP Crown on Day 5) */}
                  {door.type === 'voucher' && (
                    <div className="space-y-5">
                      <div
                        className={`relative overflow-hidden rounded-3xl border-2 border-dashed p-6 shadow-md ${
                          door.day === 5
                            ? 'border-sky-400 bg-gradient-to-br from-[#f0f9ff] via-[#fffdf7] to-[#fef3c7]'
                            : 'border-amber-500/85 bg-gradient-to-br from-[#fffdf8] via-[#fbf2e2] to-[#f7e7cb]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-xs font-bold tracking-wide text-[#9e1c2b] uppercase">
                              {door.day === 5
                                ? 'TICKET VIP PARA LUCIANA · UN SÍ A TODO'
                                : 'VALE NAVIDEÑO PARA LUCIANA'}
                            </p>
                            <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#2c0d14]">
                              {door.voucherLabel || door.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#6e474f]">
                              {door.voucherDetail || 'Canjeable cuando tú quieras'}
                            </p>
                          </div>
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-white text-[#b45309] shadow-xs">
                            {door.day === 5 ? (
                              <Crown className="h-6 w-6 text-[#0369a1]" aria-hidden="true" />
                            ) : (
                              <Ticket className="h-6 w-6" aria-hidden="true" />
                            )}
                          </div>
                        </div>

                        {door.imageDataUrl && (
                          <div className="mt-5">
                            <motion.button
                              type="button"
                              onClick={() => setCollageLightboxIdx(0)}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.35 }}
                              className="mx-auto block w-full max-w-[260px] rounded-2xl border-4 border-white bg-white p-2 pb-3 text-center shadow-lg transition-transform hover:scale-[1.02]"
                            >
                              <img
                                src={door.imageDataUrl}
                                alt={door.imageCaption || door.voucherLabel || door.title}
                                referrerPolicy="no-referrer"
                                className="aspect-[3/4] w-full rounded-xl object-cover object-center"
                              />
                              <p className="mt-2 font-display text-xs font-semibold italic text-[#8c1d2e]">
                                {door.imageCaption || 'Imagen de referencia'}
                              </p>
                              <span className="mt-0.5 block text-[10px] font-medium text-[#6e474f]">
                                Toca la imagen para ampliar
                              </span>
                            </motion.button>
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-400/70 pt-4">
                          {door.redeemedAt ? (
                            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                              <Check className="h-4 w-4" />
                              <span>
                                Vale canjeado el{' '}
                                {new Date(door.redeemedAt).toLocaleDateString('es-ES', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </span>
                          ) : (
                            <>
                              <span className="text-xs text-[#6e474f]">
                                Listo para usar cuando prefieras
                              </span>
                              <button
                                type="button"
                                onClick={handleRedeem}
                                className="min-h-[44px] rounded-xl bg-[#8c1d2e] px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#6e1523]"
                              >
                                Canjear vale ahora
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {door.audioDataUrl && (
                        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/75 bg-gradient-to-br from-[#133828] via-[#1c4b36] to-[#6e1523] p-5 text-white shadow-xl">
                          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                            {/* Turntable Platter + Tonearm */}
                            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-amber-200/20 bg-[#0b2319]/85 p-2 shadow-inner">
                              <button
                                type="button"
                                onClick={() =>
                                  startGraduationSong(0, [
                                    {
                                      title: door.songTitle || 'Last Christmas',
                                      artist: door.songArtist || 'Wham!',
                                      audioUrl: door.audioDataUrl!,
                                    },
                                  ])
                                }
                                aria-label={
                                  isAudioPlaying
                                    ? 'Pausar vinilo Last Christmas'
                                    : 'Reproducir vinilo Last Christmas'
                                }
                                className={`relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[6px] border-neutral-900 bg-neutral-950 shadow-[0_0_24px_rgba(251,191,36,0.3)] transition-transform hover:scale-[1.03] ${
                                  isAudioPlaying ? 'animate-[spin_6s_linear_infinite]' : ''
                                }`}
                              >
                                {door.albumArtUrl ? (
                                  <img
                                    src={door.albumArtUrl}
                                    alt={door.songTitle || 'Vinilo navideño'}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full rounded-full object-cover object-center"
                                  />
                                ) : (
                                  <div className="h-full w-full rounded-full bg-emerald-800" />
                                )}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-1.5 rounded-full border border-black/30"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-4 rounded-full border border-white/20"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-amber-200 bg-[#0b2319] shadow-inner"
                                />
                              </button>

                              {/* Animated Golden Turntable Tonearm */}
                              <motion.div
                                aria-hidden="true"
                                animate={{ rotate: isAudioPlaying ? 22 : -4 }}
                                transition={{ duration: 0.45, ease: 'easeOut' }}
                                style={{ transformOrigin: 'top center' }}
                                className="pointer-events-none absolute top-2 right-2.5 flex flex-col items-center"
                              >
                                <span className="h-3 w-3 rounded-full border border-amber-100 bg-amber-300 shadow-xs" />
                                <span className="h-14 w-1 rounded-full bg-gradient-to-b from-amber-200 to-neutral-200 shadow-sm" />
                                <span className="h-2.5 w-1.5 -mt-0.5 rounded-sm bg-rose-400" />
                              </motion.div>
                            </div>

                            {/* Song Title & Controls */}
                            <div className="min-w-0 flex-1 text-center sm:text-left">
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                                <Disc3 className={`h-3.5 w-3.5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                                <span>
                                  {isAudioPlaying ? 'Sonando para ti' : 'Toca play al vinilo'}
                                </span>
                              </div>

                              <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                                {door.songTitle || 'Last Christmas'}
                              </h3>
                              <p className="text-xs font-medium text-amber-100/80">
                                {door.songArtist || 'Wham!'}
                              </p>

                              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startGraduationSong(0, [
                                      {
                                        title: door.songTitle || 'Last Christmas',
                                        artist: door.songArtist || 'Wham!',
                                        audioUrl: door.audioDataUrl!,
                                      },
                                    ])
                                  }
                                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-[#2c0d14] shadow-md transition-transform hover:scale-[1.03] active:scale-95"
                                >
                                  {isAudioPlaying ? (
                                    <>
                                      <Pause className="h-4 w-4" />
                                      <span>Pausar vinilo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-4 w-4 translate-x-0.5" />
                                      <span>Reproducir vinilo</span>
                                    </>
                                  )}
                                </button>

                                <div className="flex h-6 items-end gap-1" aria-hidden="true">
                                  {WAVE_BARS.slice(0, 10).map((height, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        height: `${isAudioPlaying ? Math.max(5, (height + ((idx * 5) % 14)) % 22) : 5}px`,
                                      }}
                                      className={`w-1 rounded-full bg-amber-200 transition-all duration-300 ${
                                        isAudioPlaying ? 'opacity-100' : 'opacity-45'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* RIDDLE */}
                  {door.type === 'riddle' && (
                    <div className="rounded-2xl border border-amber-300/70 bg-white p-6">
                      <div className="flex items-start gap-3">
                        <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#8c1d2e]" />
                        <p className="text-base font-medium text-[#2c0d14]">
                          {door.riddleClue || '¿Cuál es nuestro recuerdo más bonito?'}
                        </p>
                      </div>
                      {riddleShown ? (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-[#fbf4e8] p-4 text-sm leading-relaxed text-[#2c0d14]">
                          {door.riddleAnswer || 'Nuestro momento favorito juntos.'}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playSealBreakSound();
                            setRiddleShown(true);
                          }}
                          className="mt-4 min-h-[44px] rounded-xl bg-[#8c1d2e] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
                        >
                          Ver respuesta
                        </button>
                      )}
                    </div>
                  )}

                  {/* CANDLE LIT BANNER & INTERACTIVE WISH PROMPT (DAY 17) */}
                  {door.type === 'candle' && (
                    <div className="space-y-4">
                      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300/75 bg-gradient-to-r from-[#0e3424] via-[#175138] to-[#2d0c18] p-5 text-white shadow-xl">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/60 bg-amber-300/20">
                            <Flame className="h-7 w-7 fill-amber-300 text-amber-200" />
                          </div>
                          <div>
                            <p className="font-display text-lg font-bold text-amber-100">
                              ¡Tus 3 velitas navideñas brillan por ti!
                            </p>
                            <p className="text-xs text-emerald-100/90">
                              Que cada deseo que pediste se cumpla a mi lado.
                            </p>
                          </div>
                        </div>

                        {door.interactivePrompt && (
                          <div className="mt-4 rounded-2xl border border-amber-200/50 bg-white/10 p-4 backdrop-blur-xs">
                            <p className="flex items-center gap-2 font-display text-base font-bold text-amber-200">
                              <Wand2 className="h-4 w-4 shrink-0 text-amber-300" />
                              <span>{door.interactivePrompt}</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                reactionInputRef.current?.scrollIntoView({
                                  behavior: 'smooth',
                                  block: 'center',
                                });
                                setTimeout(() => reactionInputRef.current?.focus(), 220);
                              }}
                              className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-1.5 text-xs font-bold text-[#2c0d14] shadow-sm transition-transform hover:scale-[1.02]"
                            >
                              <Gift className="h-3.5 w-3.5" />
                              <span>Escribir mi deseo aquí abajo</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* OPTIONAL EMBEDDED PHOTO FOR ENVELOPES / NOTES / ETC. */}
                  {door.type !== 'photo' &&
                    door.type !== 'song' &&
                    door.type !== 'graduation' &&
                    door.type !== 'collage' &&
                    door.type !== 'anniversary' &&
                    door.type !== 'voucher' &&
                    door.type !== 'date-voucher' &&
                    door.type !== 'favorite-photo' &&
                    door.type !== 'things-book' &&
                    door.type !== 'video-memories' &&
                    door.type !== 'christmas-finale' &&
                    door.type !== 'mystery-card' &&
                    door.type !== 'love-video' &&
                    door.type !== 'curious-video' &&
                    door.type !== 'kdrama-love' &&
                    door.type !== 'reina-pepiada' &&
                    door.type !== 'dinner-22' &&
                    door.type !== 'cinema-vinyl' &&
                    door.imageDataUrl && (
                      <motion.div
                        initial={{ opacity: 0, rotate: -1.5, y: 10 }}
                        animate={{ opacity: 1, rotate: -0.5, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.08 }}
                        className="relative mx-auto max-w-sm rounded-2xl border border-amber-300/80 bg-white p-3.5 pb-5 shadow-md"
                      >
                        <div
                          aria-hidden="true"
                          className="mx-auto -mt-5 mb-2 h-4 w-20 rounded-sm bg-sky-200/85 shadow-xs"
                        />
                        <img
                          src={door.imageDataUrl}
                          alt={door.imageCaption || door.title}
                          referrerPolicy="no-referrer"
                          className="max-h-80 w-full rounded-xl object-cover object-center"
                        />
                        {door.imageCaption && (
                          <p className="mt-3 text-center font-display text-base italic text-[#8c1d2e]">
                            “{door.imageCaption}”
                          </p>
                        )}
                      </motion.div>
                    )}

                  {/* OPTIONAL EMBEDDED AUDIO PLAYER FOR ENVELOPES / NOTES / ETC. */}
                  {door.type !== 'voice' &&
                    door.type !== 'song' &&
                    door.type !== 'graduation' &&
                    door.type !== 'anniversary' &&
                    door.type !== 'voucher' &&
                    door.type !== 'date-voucher' &&
                    door.type !== 'favorite-photo' &&
                    door.type !== 'things-book' &&
                    door.type !== 'video-memories' &&
                    door.type !== 'christmas-finale' &&
                    door.type !== 'mystery-card' &&
                    door.type !== 'love-video' &&
                    door.type !== 'curious-video' &&
                    door.type !== 'kdrama-love' &&
                    door.type !== 'reina-pepiada' &&
                    door.type !== 'dinner-22' &&
                    door.type !== 'cinema-vinyl' &&
                    door.audioDataUrl && (
                      <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-r from-[#8c1d2e] to-[#681220] p-4 text-white shadow-md">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={handleToggleAudio}
                              aria-label={isAudioPlaying ? 'Pausar audio' : 'Reproducir audio'}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#2c0d14] shadow-sm transition-transform hover:scale-105 active:scale-95"
                            >
                              {isAudioPlaying ? (
                                <Pause className="h-5 w-5" />
                              ) : (
                                <Play className="h-5 w-5 translate-x-0.5" />
                              )}
                            </button>
                            <div>
                              <p className="text-sm font-semibold text-[#fff9f0]">
                                Escucha mi audio para ti
                              </p>
                              <p className="text-xs text-amber-100/85">
                                Grabado especialmente por {senderName.replace(/^Con cariño,\s*/i, '')}
                              </p>
                            </div>
                          </div>
                          <Mic className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                        </div>
                        <audio
                          ref={audioRef}
                          src={door.audioDataUrl}
                          onPlay={() => {
                            audioEngine.stopAmbient();
                            setIsAudioPlaying(true);
                          }}
                          onPause={() => setIsAudioPlaying(false)}
                          onEnded={() => setIsAudioPlaying(false)}
                          onError={() => setIsAudioPlaying(false)}
                          controls
                          className="mt-3 h-10 w-full rounded-lg"
                        />
                      </div>
                    )}

                  {/* STANDARD MESSAGE CARD (Skipped on custom card types) */}
                  {door.type !== 'book' &&
                    door.type !== 'collage' &&
                    door.type !== 'anniversary' &&
                    door.type !== 'date-voucher' &&
                    door.type !== 'favorite-photo' &&
                    door.type !== 'things-book' &&
                    door.type !== 'video-memories' &&
                    door.type !== 'christmas-finale' &&
                    door.type !== 'mystery-card' &&
                    door.type !== 'love-video' &&
                    door.type !== 'curious-video' &&
                    door.type !== 'kdrama-love' &&
                    door.type !== 'reina-pepiada' &&
                    door.type !== 'dinner-22' &&
                    door.type !== 'cinema-vinyl' && (
                    <div
                      className={`rounded-2xl border p-6 shadow-xs ${
                        door.type === 'envelope'
                          ? 'border-amber-300 bg-gradient-to-b from-[#fffdf9] to-[#fbf4e7]'
                          : 'border-amber-200 bg-white'
                      }`}
                    >
                      {door.type === 'envelope' && (
                        <div className="mb-4 flex items-center justify-between border-b border-amber-200/80 pb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8c1d2e]">
                            <Mail className="h-3.5 w-3.5 text-[#b45309]" />
                            <span>Carta de Navidad</span>
                          </span>
                        </div>
                      )}
                      <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#3a161e]">
                        {door.message}
                      </p>
                      <p className="mt-5 font-display text-sm italic text-[#8c1d2e]">
                        — {senderName}
                      </p>
                    </div>
                  )}

                  {/* FAVORITE, REPLAY ANIMATION & REACTION BAR */}
                  <div className="border-t border-amber-300/60 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(door.day)}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                            door.isFavorite
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-amber-300 bg-white text-[#2c0d14] hover:bg-amber-50'
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              door.isFavorite ? 'fill-rose-600 text-rose-600' : 'text-[#8c1d2e]'
                            }`}
                          />
                          <span>
                            {door.isFavorite ? 'Guardado en favoritos' : 'Guardar en favoritos'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleReplayAnimation}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#8c1d2e] transition-colors hover:bg-amber-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Volver a ver animación</span>
                        </button>
                      </div>

                      {door.openedAt && (
                        <span className="text-xs text-[#6e474f] tabular-nums">
                          Abierto el{' '}
                          {new Date(door.openedAt).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleReactionSubmit} className="mt-4 flex gap-2">
                      <input
                        ref={reactionInputRef}
                        type="text"
                        value={reactionDraft}
                        onChange={(e) => setReactionDraft(e.target.value)}
                        placeholder={
                          door.interactivePrompt
                            ? 'Escribe aquí lo que quieres que te regale yo :3...'
                            : 'Escribe una reacción o notita sobre este regalo...'
                        }
                        aria-label="Tu reacción sobre este regalo"
                        className="min-h-[44px] flex-1 rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] placeholder:text-slate-400 focus:border-[#8c1d2e] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#8c1d2e] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
                      >
                        <Send className="h-4 w-4" />
                        <span className="hidden sm:inline">
                          {reactionSavedFeedback ? 'Guardado' : 'Guardar'}
                        </span>
                      </button>
                    </form>
                    {reactionSavedFeedback && (
                      <p className="mt-1.5 text-xs font-medium text-emerald-800">
                        Reacción guardada en el historial.
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </motion.div>

        {/* FULL-RESOLUTION COLLAGE LIGHTBOX */}
        {collageLightboxIdx !== null && allCollagePhotos[collageLightboxIdx] && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setCollageLightboxIdx(null)}
          >
            <div
              className="relative max-w-lg w-full rounded-2xl bg-white p-3 pb-5 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setCollageLightboxIdx(null)}
                aria-label="Cerrar foto"
                className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={allCollagePhotos[collageLightboxIdx].url}
                alt={allCollagePhotos[collageLightboxIdx].caption || 'Recuerdo'}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-full rounded-xl object-contain bg-black/5"
              />
              {allCollagePhotos[collageLightboxIdx].caption && (
                <p className="mt-3 font-display text-base italic text-[#8c1d2e]">
                  {allCollagePhotos[collageLightboxIdx].caption}
                </p>
              )}
              <div className="mt-3 flex items-center justify-between gap-2 px-2">
                <button
                  type="button"
                  onClick={() =>
                    setCollageLightboxIdx(
                      (collageLightboxIdx - 1 + allCollagePhotos.length) % allCollagePhotos.length,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-[#2c0d14] hover:bg-amber-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Anterior</span>
                </button>
                <span className="text-xs text-[#6e474f] tabular-nums">
                  {collageLightboxIdx + 1} / {allCollagePhotos.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCollageLightboxIdx((collageLightboxIdx + 1) % allCollagePhotos.length)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-[#2c0d14] hover:bg-amber-50"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
}
