import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Gift,
  History,
  Lock,
  Music,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { DoorTile } from './components/DoorTile.tsx';
import { EntranceGate } from './components/EntranceGate.tsx';
import { GiftRevealModal } from './components/GiftRevealModal.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { ManageView } from './components/ManageView.tsx';
import { NotificationsView } from './components/NotificationsView.tsx';
import { SnowCanvas } from './components/SnowCanvas.tsx';
import { DEFAULT_CALENDAR_STATE } from './data/defaultCalendar.ts';
import type { AdventCalendarState, CalendarConfig, GiftDoor } from './types/calendar.ts';
import { audioEngine, type CarolTrackId } from './utils/audioEngine.ts';

type ActiveSection = 'calendar' | 'history' | 'notifications' | 'manage';

function getRealDecemberDay(): number {
  const now = new Date();
  if (now.getMonth() === 11) {
    return Math.min(24, Math.max(1, now.getDate()));
  }
  return 0;
}

export default function App() {
  const [calendar, setCalendar] = useState<AdventCalendarState>(DEFAULT_CALENDAR_STATE);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<ActiveSection>('calendar');
  const [selectedDoor, setSelectedDoor] = useState<GiftDoor | null>(null);
  const [showEntrance, setShowEntrance] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('luciana_entered') !== '1';
  });
  const [isMusicPlaying, setIsMusicPlaying] = useState(() => audioEngine.getIsAmbientPlaying());
  const [currentTrack, setCurrentTrack] = useState<CarolTrackId>(() => audioEngine.getTrackId());
  const [mosaicOrder, setMosaicOrder] = useState(true);

  useEffect(() => {
    return audioEngine.subscribe(({ isPlaying, currentTrack: track }) => {
      setIsMusicPlaying(isPlaying);
      setCurrentTrack(track);
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/calendar')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdventCalendarState | null) => {
        if (active && data && Array.isArray(data.doors)) {
          setCalendar(data);
        }
      })
      .catch(() => {
        // Keep initial default state
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeDecemberDay = useMemo(() => getRealDecemberDay(), []);

  const isDoorUnlocked = useCallback(
    (day: number) => {
      if (!calendar.config.lockByDate) return true;
      return day <= activeDecemberDay;
    },
    [calendar.config.lockByDate, activeDecemberDay],
  );

  // Daily browser notification scheduler when permission granted
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const checkDailyNotification = () => {
      const todayDay = getRealDecemberDay();
      if (todayDay < 1 || todayDay > 24) return;

      const now = new Date();
      const [targetHour, targetMin] = calendar.config.notificationTime
        .split(':')
        .map((n) => Number(n));
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = (targetHour || 8) * 60 + (targetMin || 0);

      const storageKey = `luciana_notified_dec_${todayDay}`;
      if (nowMinutes >= targetMinutes && !localStorage.getItem(storageKey)) {
        const door = calendar.doors.find((d) => d.day === todayDay);
        if (door && !door.openedAt) {
          new Notification(`Para ${calendar.config.recipientName} · Día ${todayDay}`, {
            body: door.notificationMessage,
          });
          localStorage.setItem(storageKey, '1');
        }
      }
    };

    checkDailyNotification();
    const timer = window.setInterval(checkDailyNotification, 30000);
    return () => clearInterval(timer);
  }, [calendar.config.notificationTime, calendar.config.recipientName, calendar.doors]);

  const activeModalDoor = useMemo(() => {
    if (!selectedDoor) return null;
    return calendar.doors.find((d) => d.day === selectedDoor.day) || selectedDoor;
  }, [calendar.doors, selectedDoor]);

  const handleEnterCalendar = () => {
    sessionStorage.setItem('luciana_entered', '1');
    setShowEntrance(false);
    audioEngine.playDoorOpenSound();
    if (calendar.config.ambientMusicDefault && !audioEngine.getIsAmbientPlaying()) {
      const started = audioEngine.toggleAmbient();
      setIsMusicPlaying(started);
    }
  };

  const handleToggleMusic = () => {
    const playing = audioEngine.toggleAmbient();
    setIsMusicPlaying(playing);
  };

  const handleTrackChange = (trackId: CarolTrackId) => {
    setCurrentTrack(trackId);
    audioEngine.setTrack(trackId);
    if (!audioEngine.getIsAmbientPlaying()) {
      const playing = audioEngine.toggleAmbient();
      setIsMusicPlaying(playing);
    }
  };

  const handleNavChange = (section: ActiveSection) => {
    setActiveSection(section);
    audioEngine.playSectionChime();
  };

  const handleOpenDoor = async (day: number) => {
    const now = new Date().toISOString();
    setCalendar((prev) => ({
      ...prev,
      doors: prev.doors.map((d) => (d.day === day ? { ...d, openedAt: d.openedAt || now } : d)),
    }));
    const res = await fetch(`/api/calendar/doors/${day}/open`, { method: 'POST' });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleToggleFavorite = async (day: number) => {
    setCalendar((prev) => ({
      ...prev,
      doors: prev.doors.map((d) => (d.day === day ? { ...d, isFavorite: !d.isFavorite } : d)),
    }));
    const res = await fetch(`/api/calendar/doors/${day}/favorite`, { method: 'POST' });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleRedeemVoucher = async (day: number) => {
    const now = new Date().toISOString();
    setCalendar((prev) => ({
      ...prev,
      doors: prev.doors.map((d) =>
        d.day === day ? { ...d, redeemedAt: d.redeemedAt || now } : d,
      ),
    }));
    const res = await fetch(`/api/calendar/doors/${day}/redeem`, { method: 'POST' });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleSaveReaction = async (day: number, reactionNote: string) => {
    setCalendar((prev) => ({
      ...prev,
      doors: prev.doors.map((d) => (d.day === day ? { ...d, reactionNote } : d)),
    }));
    const res = await fetch(`/api/calendar/doors/${day}/reaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reactionNote }),
    });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleSaveDoor = async (day: number, patch: Partial<GiftDoor>) => {
    const res = await fetch(`/api/calendar/doors/${day}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleUpdateConfig = async (patch: Partial<CalendarConfig>) => {
    setCalendar((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
    const res = await fetch('/api/calendar/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const handleResetOpened = async () => {
    const res = await fetch('/api/calendar/reset-opened', { method: 'POST' });
    if (res.ok) {
      const updated = (await res.json()) as AdventCalendarState;
      setCalendar(updated);
    }
  };

  const sortedGridDoors = useMemo(() => {
    return [...calendar.doors].sort((a, b) =>
      mosaicOrder ? a.gridOrder - b.gridOrder : a.day - b.day,
    );
  }, [calendar.doors, mosaicOrder]);

  const openedCount = calendar.doors.filter((d) => Boolean(d.openedAt)).length;
  const todayTargetDay = Math.max(1, activeDecemberDay);
  const todayDoor = calendar.doors.find((d) => d.day === todayTargetDay) || calendar.doors[0];
  const daysUntilChristmas = Math.max(0, 24 - activeDecemberDay);

  return (
    <div className="christmas-backdrop relative min-h-screen text-[#fdf6ec] pb-20 md:pb-14">
      <SnowCanvas />

      <AnimatePresence>
        {showEntrance && (
          <EntranceGate
            recipientName={calendar.config.recipientName}
            senderName={calendar.config.senderName}
            onEnter={handleEnterCalendar}
          />
        )}
      </AnimatePresence>

      {/* STRICT 3-ZONE TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-amber-300/20 bg-[#27060d]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavChange('calendar')}
            className="font-display text-xl font-semibold tracking-tight text-[#fff7eb] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md"
          >
            Para {calendar.config.recipientName}
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-amber-100/80"
          >
            <button
              type="button"
              onClick={() => handleNavChange('calendar')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeSection === 'calendar'
                  ? 'font-semibold text-amber-300 underline decoration-amber-300 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Calendario
            </button>
            <button
              type="button"
              onClick={() => handleNavChange('history')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeSection === 'history'
                  ? 'font-semibold text-amber-300 underline decoration-amber-300 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Historial
            </button>
            <button
              type="button"
              onClick={() => handleNavChange('notifications')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeSection === 'notifications'
                  ? 'font-semibold text-amber-300 underline decoration-amber-300 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Notificaciones
            </button>
            <button
              type="button"
              onClick={() => handleNavChange('manage')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeSection === 'manage'
                  ? 'font-semibold text-amber-300 underline decoration-amber-300 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Gestionar
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (Music Toggle) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                isMusicPlaying
                  ? 'bg-amber-400 text-[#2c0d14] hover:bg-amber-300'
                  : 'border border-amber-300/45 bg-[#3e0b16] text-amber-100 hover:bg-[#52101e]'
              }`}
            >
              {isMusicPlaying ? (
                <>
                  <Volume2 className="h-4 w-4" />
                  <span>Pausar música</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span>Poner música navideña</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="relative z-20 mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {loading ? (
          <div className="py-24 text-center text-sm text-amber-100/80">
            Preparando los regalos de Navidad...
          </div>
        ) : (
          <>
            {activeSection === 'calendar' && (
              <div className="space-y-8">
                {/* FESTIVE CHRISTMAS HERO */}
                <section className="grid items-stretch gap-6 lg:grid-cols-12">
                  <div className="flex flex-col justify-between rounded-3xl border border-amber-300/35 bg-[#3c0a15]/85 p-6 shadow-xl backdrop-blur-sm sm:p-8 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
                        <span>Calendario de Adviento</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{openedCount} de 24 abiertos</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {daysUntilChristmas === 0
                            ? 'Hoy es Nochebuena'
                            : `${daysUntilChristmas} días para Nochebuena`}
                        </span>
                      </div>

                      <h1 className="mt-3 max-w-xl font-display text-3xl leading-tight font-semibold tracking-tight text-[#fff9f0] sm:text-4xl [text-wrap:balance]">
                        {calendar.config.welcomeTitle}
                      </h1>

                      <p className="mt-3 max-w-xl text-sm leading-relaxed text-amber-100/85 sm:text-[15px]">
                        {calendar.config.welcomeMessage}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedDoor(todayDoor)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#2c0d14] shadow-md transition-colors hover:bg-amber-300"
                      >
                        <Gift className="h-4 w-4" />
                        <span>
                          {todayDoor.openedAt
                            ? `Ver regalo del Día ${todayDoor.day}`
                            : `Abrir regalo del Día ${todayDoor.day}`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleNavChange('manage')}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300/40 bg-white/5 px-4 py-2.5 text-sm font-medium text-amber-100 transition-colors hover:bg-white/10"
                      >
                        <span>Editar y agregar sorpresas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowEntrance(true)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-200/85 hover:text-amber-200 hover:underline"
                      >
                        <span>Ver puerta de entrada</span>
                      </button>
                    </div>
                  </div>

                  {/* DAILY ROMANTIC NOTIFICATION CARD (Pine Green & Gold Christmas Accent) */}
                  <div className="flex flex-col justify-between rounded-3xl border border-amber-300/40 bg-gradient-to-br from-[#16422e] via-[#103223] to-[#0a2117] p-6 text-[#fff9f0] shadow-xl sm:p-8 lg:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-amber-200">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Bell className="h-3.5 w-3.5 text-amber-300" />
                          <span>Notificación romántica del día</span>
                        </span>
                        <span className="tabular-nums">
                          {activeDecemberDay >= 1
                            ? `${todayDoor.day} de diciembre`
                            : 'Día 1'}
                        </span>
                      </div>

                      <p className="mt-4 font-display text-xl leading-snug font-medium text-[#fff9f0]">
                        “{todayDoor.notificationMessage}”
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-amber-200/20 pt-4">
                      <span className="text-xs text-emerald-100/85">
                        {calendar.config.senderName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleNavChange('notifications')}
                        className="text-xs font-semibold text-amber-300 hover:underline"
                      >
                        Ver todos los avisos
                      </button>
                    </div>
                  </div>
                </section>

                {/* WORKSPACE TOOLBAR: Layout + Carol Track Selector + Lock Mode */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-y border-amber-300/20 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-amber-300/25 bg-[#24070e]/90 p-1">
                      <button
                        type="button"
                        onClick={() => setMosaicOrder(true)}
                        className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                          mosaicOrder
                            ? 'bg-amber-400 text-[#2c0d14]'
                            : 'text-amber-100/80 hover:bg-white/10'
                        }`}
                      >
                        Mosaico navideño
                      </button>
                      <button
                        type="button"
                        onClick={() => setMosaicOrder(false)}
                        className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                          !mosaicOrder
                            ? 'bg-amber-400 text-[#2c0d14]'
                            : 'text-amber-100/80 hover:bg-white/10'
                        }`}
                      >
                        Orden 1 al 24
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateConfig({ lockByDate: !calendar.config.lockByDate })
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        calendar.config.lockByDate
                          ? 'border-amber-300/40 bg-[#4c0f1b] text-amber-200'
                          : 'border-emerald-400/40 bg-[#133e2b] text-emerald-100'
                      }`}
                    >
                      {calendar.config.lockByDate ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Bloqueado por fecha</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          <span>Cajas desbloqueadas (modo edición)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Christmas Playlist Selector */}
                  <div className="flex items-center gap-2">
                    <Music className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <label className="flex items-center gap-2 text-xs text-amber-100/85">
                      <span className="hidden sm:inline">Música navideña:</span>
                      <select
                        value={currentTrack}
                        onChange={(e) => handleTrackChange(e.target.value as CarolTrackId)}
                        className="min-h-[38px] max-w-[260px] truncate rounded-xl border border-amber-300/35 bg-[#24070e] px-3 text-xs font-semibold text-amber-100 focus:border-amber-300 focus:outline-none"
                      >
                        {audioEngine.getTracks().map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {/* 24-DOOR FESTIVE CHRISTMAS GIFT GRID */}
                <section aria-label="Cajas del calendario de adviento">
                  <div className="grid auto-rows-[minmax(144px,auto)] grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
                    {sortedGridDoors.map((door) => {
                      const unlocked = isDoorUnlocked(door.day);
                      const isToday =
                        activeDecemberDay >= 1 && door.day === activeDecemberDay;
                      return (
                        <DoorTile
                          key={door.day}
                          door={door}
                          isUnlocked={unlocked}
                          isToday={isToday}
                          onSelect={(d) => setSelectedDoor(d)}
                        />
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {activeSection === 'history' && (
              <HistoryView
                doors={calendar.doors}
                onSelectDoor={(d) => setSelectedDoor(d)}
                onGoToCalendar={() => handleNavChange('calendar')}
              />
            )}

            {activeSection === 'notifications' && (
              <NotificationsView
                doors={calendar.doors}
                config={calendar.config}
                activeDecemberDay={activeDecemberDay}
                onUpdateConfig={handleUpdateConfig}
                onSelectDoor={(d) => setSelectedDoor(d)}
              />
            )}

            {activeSection === 'manage' && (
              <ManageView
                doors={calendar.doors}
                config={calendar.config}
                onSaveDoor={handleSaveDoor}
                onUpdateConfig={handleUpdateConfig}
                onResetOpened={handleResetOpened}
                onPreviewDoor={(d) => setSelectedDoor(d)}
              />
            )}
          </>
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Navegación móvil"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-16 grid-cols-4 border-t border-amber-300/25 bg-[#27060d]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => handleNavChange('calendar')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeSection === 'calendar' ? 'text-amber-300' : 'text-amber-100/70'
          }`}
        >
          <CalendarDays className="h-5 w-5" />
          <span>Calendario</span>
        </button>
        <button
          type="button"
          onClick={() => handleNavChange('history')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeSection === 'history' ? 'text-amber-300' : 'text-amber-100/70'
          }`}
        >
          <History className="h-5 w-5" />
          <span>Historial</span>
        </button>
        <button
          type="button"
          onClick={() => handleNavChange('notifications')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeSection === 'notifications' ? 'text-amber-300' : 'text-amber-100/70'
          }`}
        >
          <Bell className="h-5 w-5" />
          <span>Avisos</span>
        </button>
        <button
          type="button"
          onClick={() => handleNavChange('manage')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeSection === 'manage' ? 'text-amber-300' : 'text-amber-100/70'
          }`}
        >
          <SlidersHorizontal className="h-5 w-5" />
          <span>Gestionar</span>
        </button>
      </nav>

      {/* GIFT REVEAL MODAL */}
      {activeModalDoor && (
        <GiftRevealModal
          door={activeModalDoor}
          isUnlocked={
            activeSection === 'manage' ? true : isDoorUnlocked(activeModalDoor.day)
          }
          senderName={calendar.config.senderName}
          onClose={() => setSelectedDoor(null)}
          onOpenDoor={handleOpenDoor}
          onToggleFavorite={handleToggleFavorite}
          onRedeemVoucher={handleRedeemVoucher}
          onSaveReaction={handleSaveReaction}
        />
      )}
    </div>
  );
}
