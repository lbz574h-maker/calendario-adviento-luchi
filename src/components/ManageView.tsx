import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Image as ImageIcon,
  Lock,
  Mic,
  Music,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Square,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  CalendarConfig,
  DoorPattern,
  GiftDoor,
  GiftType,
} from '../types/calendar.ts';
import { getGiftTypeMeta } from './DoorTile.tsx';

interface ManageViewProps {
  doors: GiftDoor[];
  config: CalendarConfig;
  onSaveDoor: (day: number, patch: Partial<GiftDoor>) => Promise<void>;
  onUpdateConfig: (patch: Partial<CalendarConfig>) => Promise<void>;
  onResetOpened: () => Promise<void>;
  onPreviewDoor: (door: GiftDoor) => void;
}

const GIFT_TYPES: Array<{ value: GiftType; label: string }> = [
  { value: 'envelope', label: 'Carta con sobre' },
  { value: 'mystery-card', label: 'Tarjeta de misterio (Día 3)' },
  { value: 'photo', label: 'Foto Polaroid' },
  { value: 'song', label: 'Nuestra canción (Vinilo)' },
  { value: 'graduation', label: 'Especial de Graduación' },
  { value: 'love-video', label: 'Videito de amor (Día 6)' },
  { value: 'curious-video', label: 'Dato curioso + video (Día 7)' },
  { value: 'kdrama-love', label: 'K-Drama Celeste 11:11 (Día 11)' },
  { value: 'reina-pepiada', label: 'Reina Pepiada + Vale (Día 13)' },
  { value: 'book', label: 'Librito de razones' },
  { value: 'collage', label: 'Collage de recuerdos' },
  { value: 'anniversary', label: 'Especial 9 Meses / Aniversario' },
  { value: 'date-voucher', label: 'Recuerdo de Cita + Vale' },
  { value: 'favorite-photo', label: 'Foto Favorita + Vinilo' },
  { value: 'things-book', label: 'Librito 100 Cosas + Vinilo' },
  { value: 'video-memories', label: 'Nuestros Videos Favoritos' },
  { value: 'dinner-22', label: 'Vale Cena 11+11=22 (Día 22)' },
  { value: 'cinema-vinyl', label: 'Cine Navideño + Vinilo (Día 23)' },
  { value: 'christmas-finale', label: 'Gran Final de Navidad' },
  { value: 'voucher', label: 'Vale / Cupón romántico' },
  { value: 'voice', label: 'Nota de voz / Audio' },
  { value: 'note', label: 'Nota doblada' },
  { value: 'candle', label: 'Vela de deseos' },
  { value: 'riddle', label: 'Adivinanza / Recuerdo' },
];

const DOOR_PATTERNS: Array<{ value: DoorPattern; label: string }> = [
  { value: 'christmas-red', label: 'Rojo navideño y lazo dorado' },
  { value: 'burgundy-velvet', label: 'Burdeos terciopelo y oro' },
  { value: 'ivory-gold', label: 'Marfil festivo y lazo dorado' },
  { value: 'pine-green', label: 'Verde pino y lazo rojo' },
  { value: 'candy-stripe', label: 'Rayas caramelo navideño' },
  { value: 'celeste-special', label: 'Celeste especial de Luciana' },
  { value: 'gold-foil', label: 'Papel dorado y lazo rojo' },
  { value: 'grand-finale', label: 'Gala dorada de Nochebuena' },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function readAudioToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ManageView({
  doors,
  config,
  onSaveDoor,
  onUpdateConfig,
  onResetOpened,
  onPreviewDoor,
}: ManageViewProps) {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [draft, setDraft] = useState<GiftDoor>(doors[0]);
  const [configDraft, setConfigDraft] = useState<CalendarConfig>(config);
  const [activeTab, setActiveTab] = useState<'doors' | 'settings'>('doors');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const sortedDoors = [...doors].sort((a, b) => a.day - b.day);
  const customizedCount = doors.filter((d) => d.isCustomized).length;

  useEffect(() => {
    const found = doors.find((d) => d.day === selectedDay);
    if (found) setDraft(found);
  }, [selectedDay, doors]);

  useEffect(() => {
    setConfigDraft(config);
  }, [config]);

  const handleSaveCurrentDoor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveDoor(draft.day, {
        ...draft,
        isCustomized: true,
      });
      setSavedNotice(`Sorpresa del Día ${draft.day} guardada correctamente.`);
      setTimeout(() => setSavedNotice(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateConfig(configDraft);
      setSavedNotice('Configuración general guardada.');
      setTimeout(() => setSavedNotice(null), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    setDraft((prev) => ({ ...prev, imageDataUrl: dataUrl }));
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setRecordingError('El archivo de audio debe pesar menos de 15 MB.');
      return;
    }
    setRecordingError(null);
    const dataUrl = await readAudioToDataUrl(file);
    setDraft((prev) => ({ ...prev, audioDataUrl: dataUrl }));
  };

  const handleGraduationSongUpload = async (
    songIdx: number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setRecordingError('Cada canción debe pesar menos de 15 MB.');
      return;
    }
    setRecordingError(null);
    const dataUrl = await readAudioToDataUrl(file);
    setDraft((prev) => {
      const nextSongs = [...(prev.songOptions || [])];
      if (!nextSongs[songIdx]) return prev;
      nextSongs[songIdx] = { ...nextSongs[songIdx], audioUrl: dataUrl };
      return { ...prev, songOptions: nextSongs };
    });
  };

  const startRecording = async () => {
    setRecordingError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setDraft((prev) => ({ ...prev, audioDataUrl: String(reader.result) }));
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setRecordingError(
        'No se pudo acceder al micrófono. Verifica los permisos o sube un archivo de audio.',
      );
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  return (
    <section aria-labelledby="manage-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-amber-300/25 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-amber-300">Estudio del creador</p>
          <h1
            id="manage-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#fff9f0]"
          >
            Gestionar sorpresas de {config.recipientName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-amber-100/80">
            Todas las cajas están desbloqueadas mientras preparas tus regalos. Edita mensajes, elige
            el papel navideño de cada caja, sube fotos o graba audios.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300/30 bg-[#24070e]/90 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('doors')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'doors'
                ? 'bg-amber-400 text-[#2c0d14]'
                : 'text-amber-100/85 hover:bg-white/10'
            }`}
          >
            24 Cajas ({customizedCount}/24 editadas)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'settings'
                ? 'bg-amber-400 text-[#2c0d14]'
                : 'text-amber-100/85 hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Ajustes y bloqueo</span>
          </button>
        </div>
      </div>

      {activeTab === 'settings' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-5 rounded-3xl border border-amber-300/60 bg-[#fbf4e8] p-6 text-[#2c0d14] lg:col-span-8"
          >
            <h2 className="font-display text-xl font-semibold text-[#2c0d14]">
              Dedicatoria y bloqueo por fecha
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">Nombre de ella</span>
                <input
                  type="text"
                  value={configDraft.recipientName}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, recipientName: e.target.value }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">Tu firma o apodo</span>
                <input
                  type="text"
                  value={configDraft.senderName}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, senderName: e.target.value }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-[#5c363e]">Título de bienvenida</span>
              <input
                type="text"
                value={configDraft.welcomeTitle}
                onChange={(e) =>
                  setConfigDraft((p) => ({ ...p, welcomeTitle: e.target.value }))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5c363e]">Mensaje principal</span>
              <textarea
                rows={3}
                value={configDraft.welcomeMessage}
                onChange={(e) =>
                  setConfigDraft((p) => ({ ...p, welcomeMessage: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-amber-300 bg-white p-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
              />
            </label>

            {/* Explicit Date Lock Toggle */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-white p-4 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[#2c0d14]">
                  {configDraft.lockByDate ? (
                    <Lock className="h-4 w-4 text-[#8c1d2e]" />
                  ) : (
                    <Unlock className="h-4 w-4 text-emerald-700" />
                  )}
                  <span>Bloquear cajas futuras según la fecha de diciembre</span>
                </p>
                <p className="mt-1 text-xs text-[#6e474f]">
                  Déjalo desactivado mientras agregas y editas regalos. Actívalo solo cuando vayas a
                  entregárselo a {config.recipientName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setConfigDraft((p) => ({ ...p, lockByDate: !p.lockByDate }))
                }
                className={`min-h-[40px] shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  configDraft.lockByDate
                    ? 'bg-[#8c1d2e] text-white'
                    : 'bg-emerald-700 text-white'
                }`}
              >
                {configDraft.lockByDate ? 'Bloqueo activo' : 'Todas desbloqueadas'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>Guardar ajustes</span>
              </button>
              {savedNotice && (
                <span className="text-xs font-semibold text-emerald-800">{savedNotice}</span>
              )}
            </div>
          </form>

          <div className="flex flex-col justify-between rounded-3xl border border-amber-300/60 bg-[#fbf4e8] p-6 text-[#2c0d14] lg:col-span-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#2c0d14]">
                Reiniciar regalos abiertos
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5c363e]">
                Si abriste cajas para probar cómo se ven o escuchan, puedes volver a envolver todas
                las cajas antes de enviarle el enlace final a {config.recipientName}. Tus textos,
                fotos y audios editados se mantendrán intactos.
              </p>
            </div>

            <div className="mt-6 border-t border-amber-300/60 pt-5">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 transition-colors hover:bg-rose-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Volver a envolver todas las cajas</span>
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-rose-800">
                    ¿Confirmas reiniciar el historial de regalos abiertos?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onResetOpened();
                        setConfirmReset(false);
                        setSavedNotice('Todas las cajas vuelven a estar envueltas para estrenar.');
                        setTimeout(() => setSavedNotice(null), 3000);
                      }}
                      className="min-h-[40px] flex-1 rounded-xl bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                      Sí, reiniciar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[40px] flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-[#2c0d14] hover:bg-amber-50"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          {/* Left Column: 24-Day Selector List */}
          <div className="max-h-[72vh] overflow-y-auto rounded-3xl border border-amber-300/60 bg-[#fbf4e8] p-3 text-[#2c0d14]">
            <div className="divide-y divide-amber-200/70">
              {sortedDoors.map((d) => {
                const { Icon } = getGiftTypeMeta(d.type);
                const active = d.day === selectedDay;
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDay(d.day)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                      active ? 'bg-amber-200/60 text-[#2c0d14]' : 'hover:bg-white/70'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold tabular-nums ${
                        active
                          ? 'bg-[#8c1d2e] text-white'
                          : 'bg-white text-[#8c1d2e] border border-amber-300/70'
                      }`}
                    >
                      {d.day}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#2c0d14]">{d.title}</p>
                      <div className="flex items-center gap-1.5 text-xs text-[#6e474f]">
                        <Icon className="h-3 w-3 text-[#8c1d2e]" />
                        <span>{d.isCustomized ? 'Personalizado' : 'Idea sugerida'}</span>
                        {d.openedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-emerald-800">Abierto</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected Day Editor */}
          <form
            onSubmit={handleSaveCurrentDoor}
            className="space-y-6 rounded-3xl border border-amber-300/60 bg-[#fbf4e8] p-6 text-[#2c0d14] sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-300/60 pb-4">
              <div>
                <p className="text-xs font-semibold text-[#8c1d2e] tabular-nums">
                  Editando {draft.day} de diciembre
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#2c0d14]">
                  Regalo del Día {draft.day}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onPreviewDoor(draft)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-4 py-2 text-xs font-semibold text-[#2c0d14] transition-colors hover:bg-amber-50"
              >
                <Eye className="h-4 w-4 text-[#8c1d2e]" />
                <span>Vista previa del regalo</span>
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">Título de la sorpresa</span>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">Subtítulo corto</span>
                <input
                  type="text"
                  value={draft.subtitle}
                  onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">
                  Experiencia al abrir
                </span>
                <select
                  value={draft.type}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, type: e.target.value as GiftType }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                >
                  {GIFT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#5c363e]">
                  Envoltura de la caja
                </span>
                <select
                  value={draft.pattern}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, pattern: e.target.value as DoorPattern }))
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                >
                  {DOOR_PATTERNS.map((pat) => (
                    <option key={pat.value} value={pat.value}>
                      {pat.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {(draft.type === 'photo' ||
              draft.type === 'song' ||
              draft.type === 'envelope' ||
              draft.type === 'graduation' ||
              draft.type === 'collage' ||
              draft.type === 'anniversary' ||
              draft.type === 'voucher' ||
              draft.type === 'date-voucher' ||
              draft.type === 'favorite-photo' ||
              draft.type === 'kdrama-love' ||
              draft.type === 'reina-pepiada' ||
              draft.type === 'cinema-vinyl' ||
              draft.type === 'christmas-finale') && (
              <div className="space-y-4 rounded-2xl border border-amber-300/70 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#2c0d14]">
                      {draft.type === 'song'
                        ? 'Foto vuestra para el marco de la canción'
                        : draft.type === 'envelope'
                          ? 'Foto adjunta en la carta (opcional)'
                          : draft.type === 'graduation'
                            ? 'Foto principal de graduación'
                            : draft.type === 'collage'
                              ? 'Foto principal destacada del collage'
                              : draft.type === 'anniversary'
                                ? 'Foto principal de vuestros 9 meses'
                                : draft.type === 'voucher'
                                  ? 'Imagen de referencia del vale (opcional)'
                                  : draft.type === 'date-voucher'
                                    ? 'Foto principal del recuerdo de cita'
                                    : draft.type === 'favorite-photo'
                                      ? 'Tu foto favorita juntos'
                                      : draft.type === 'kdrama-love'
                                        ? 'Captura o foto de nuestro K-Drama'
                                        : draft.type === 'reina-pepiada'
                                          ? 'Foto de nuestras rositas / San Valentín'
                                          : draft.type === 'cinema-vinyl'
                                            ? 'Imagen opcional para el vale de cine'
                                            : draft.type === 'christmas-finale'
                                              ? 'Foto principal de Navidad juntos'
                                              : 'Foto para la Polaroid'}
                    </p>
                    <p className="text-xs text-[#6e474f]">
                      Sube una foto desde tu galería o computadora
                    </p>
                  </div>
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-[#fbf4e8] px-4 py-2 text-xs font-semibold text-[#8c1d2e] hover:bg-amber-50">
                    <ImageIcon className="h-4 w-4" />
                    <span>{draft.imageDataUrl ? 'Cambiar foto' : 'Subir foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {draft.imageDataUrl && (
                  <div className="flex items-center gap-4">
                    <img
                      src={draft.imageDataUrl}
                      alt="Vista previa"
                      className="h-20 w-24 rounded-xl border border-amber-200 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, imageDataUrl: undefined }))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Quitar foto</span>
                    </button>
                  </div>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">
                    Frase debajo de la foto
                  </span>
                  <input
                    type="text"
                    value={draft.imageCaption || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, imageCaption: e.target.value }))}
                    placeholder="Ej. Nuestra primera tarde juntos"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {(draft.type === 'voice' ||
              draft.type === 'song' ||
              draft.type === 'envelope' ||
              draft.type === 'anniversary' ||
              draft.type === 'voucher' ||
              draft.type === 'date-voucher' ||
              draft.type === 'favorite-photo' ||
              draft.type === 'things-book' ||
              draft.type === 'kdrama-love' ||
              draft.type === 'reina-pepiada' ||
              draft.type === 'cinema-vinyl') && (
              <div className="space-y-4 rounded-2xl border border-amber-300/70 bg-white p-4">
                {(draft.type === 'song' ||
                  draft.type === 'anniversary' ||
                  draft.type === 'voucher' ||
                  draft.type === 'date-voucher' ||
                  draft.type === 'favorite-photo' ||
                  draft.type === 'things-book' ||
                  draft.type === 'kdrama-love' ||
                  draft.type === 'reina-pepiada' ||
                  draft.type === 'cinema-vinyl') && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#5c363e]">
                        Título de canción
                      </span>
                      <input
                        type="text"
                        value={draft.songTitle || ''}
                        onChange={(e) => setDraft((p) => ({ ...p, songTitle: e.target.value }))}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#5c363e]">Artista</span>
                      <input
                        type="text"
                        value={draft.songArtist || ''}
                        onChange={(e) => setDraft((p) => ({ ...p, songArtist: e.target.value }))}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3 text-sm"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-semibold text-[#5c363e]">
                        Enlace de Spotify o YouTube (opcional)
                      </span>
                      <input
                        type="url"
                        value={draft.songUrl || ''}
                        onChange={(e) => setDraft((p) => ({ ...p, songUrl: e.target.value }))}
                        placeholder="https://open.spotify.com/..."
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3 text-sm"
                      />
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {(draft.type === 'voice' || draft.type === 'envelope') && (
                    <button
                      type="button"
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                        isRecording
                          ? 'bg-rose-700 text-white'
                          : 'bg-[#8c1d2e] text-white hover:bg-[#6e1523]'
                      }`}
                    >
                      {isRecording ? (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          <span>Detener grabación</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          <span>Grabar mi voz ahora</span>
                        </>
                      )}
                    </button>
                  )}

                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-[#fbf4e8] px-4 py-2 text-xs font-semibold text-[#8c1d2e] hover:bg-amber-50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Subir archivo de audio</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                  </label>

                  {draft.audioDataUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, audioDataUrl: undefined }))}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      Quitar audio
                    </button>
                  )}
                </div>

                {recordingError && <p className="text-xs text-rose-700">{recordingError}</p>}

                {draft.audioDataUrl && (
                  <audio src={draft.audioDataUrl} controls className="w-full" />
                )}
              </div>
            )}

            {draft.type === 'graduation' && (
              <div className="space-y-4 rounded-2xl border border-amber-300/70 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-[#8c1d2e]" />
                  <p className="text-xs font-semibold text-[#8c1d2e]">
                    Canciones de graduación ({draft.songOptions?.length || 0})
                  </p>
                </div>
                {recordingError && <p className="text-xs text-rose-700">{recordingError}</p>}
                <div className="space-y-3">
                  {(draft.songOptions || []).map((song, idx) => (
                    <div
                      key={idx}
                      className="space-y-2.5 rounded-xl border border-amber-200 bg-[#fbf4e8] p-3"
                    >
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-[11px] font-semibold text-[#5c363e]">
                            Canción #{idx + 1} · Título
                          </span>
                          <input
                            type="text"
                            value={song.title}
                            onChange={(e) =>
                              setDraft((prev) => {
                                const nextSongs = [...(prev.songOptions || [])];
                                nextSongs[idx] = { ...nextSongs[idx], title: e.target.value };
                                return { ...prev, songOptions: nextSongs };
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-amber-300 bg-white px-3 text-xs"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-semibold text-[#5c363e]">Artista</span>
                          <input
                            type="text"
                            value={song.artist}
                            onChange={(e) =>
                              setDraft((prev) => {
                                const nextSongs = [...(prev.songOptions || [])];
                                nextSongs[idx] = { ...nextSongs[idx], artist: e.target.value };
                                return { ...prev, songOptions: nextSongs };
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-amber-300 bg-white px-3 text-xs"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#8c1d2e] hover:bg-amber-50">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Cambiar archivo de audio</span>
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={(e) => handleGraduationSongUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                        <audio src={song.audioUrl} controls className="h-9 max-w-full flex-1" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(draft.type === 'voucher' ||
              draft.type === 'date-voucher' ||
              draft.type === 'reina-pepiada' ||
              draft.type === 'dinner-22' ||
              draft.type === 'cinema-vinyl') && (
              <div className="grid gap-4 rounded-2xl border border-amber-300/70 bg-white p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">
                    Texto principal del vale
                  </span>
                  <input
                    type="text"
                    value={draft.voucherLabel || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, voucherLabel: e.target.value }))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">Condición o detalle</span>
                  <input
                    type="text"
                    value={draft.voucherDetail || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, voucherDetail: e.target.value }))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>
              </div>
            )}

            {draft.type === 'riddle' && (
              <div className="grid gap-4 rounded-2xl border border-amber-300/70 bg-white p-4">
                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">Pregunta o pista</span>
                  <input
                    type="text"
                    value={draft.riddleClue || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, riddleClue: e.target.value }))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">Respuesta oculta</span>
                  <input
                    type="text"
                    value={draft.riddleAnswer || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, riddleAnswer: e.target.value }))}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>
              </div>
            )}

            {(draft.type === 'book' || draft.type === 'things-book') && (
              <div className="space-y-4 rounded-2xl border border-amber-300/70 bg-white p-4">
                <p className="text-xs font-semibold text-[#8c1d2e]">
                  Páginas del librito interactivo
                </p>
                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">Portada / Título inicial</span>
                  <input
                    type="text"
                    value={draft.bookIntro || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, bookIntro: e.target.value }))}
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>

                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-[#5c363e]">
                    Páginas de razones
                  </span>
                  {(draft.bookPages || []).map((pg, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <input
                        type="text"
                        value={pg.numberLabel}
                        onChange={(e) => {
                          const next = [...(draft.bookPages || [])];
                          next[idx] = { ...next[idx], numberLabel: e.target.value };
                          setDraft((p) => ({ ...p, bookPages: next }));
                        }}
                        className="min-h-[40px] w-16 shrink-0 rounded-xl border border-amber-300 bg-[#fbf4e8] px-2.5 text-center text-sm font-semibold"
                      />
                      <textarea
                        rows={3}
                        value={pg.text}
                        onChange={(e) => {
                          const next = [...(draft.bookPages || [])];
                          next[idx] = { ...next[idx], text: e.target.value };
                          setDraft((p) => ({ ...p, bookPages: next }));
                        }}
                        className="flex-1 rounded-xl border border-amber-300 bg-[#fbf4e8] p-2.5 text-sm leading-relaxed"
                      />
                    </div>
                  ))}
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#5c363e]">Frase final de cierre</span>
                  <input
                    type="text"
                    value={draft.bookOutro || ''}
                    onChange={(e) => setDraft((p) => ({ ...p, bookOutro: e.target.value }))}
                    className="mt-1.5 min-h-[40px] w-full rounded-xl border border-amber-300 bg-[#fbf4e8] px-3.5 text-sm"
                  />
                </label>
              </div>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-[#5c363e]">
                Mensaje romántico dentro de la caja
              </span>
              <textarea
                rows={4}
                required
                value={draft.message}
                onChange={(e) => setDraft((p) => ({ ...p, message: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-amber-300 bg-white p-3.5 text-sm leading-relaxed text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5c363e]">
                Mensaje de la notificación diaria
              </span>
              <input
                type="text"
                required
                value={draft.notificationMessage}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, notificationMessage: e.target.value }))
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-amber-300/60 pt-4">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <Check className="h-4 w-4" />
                  <span>{savedNotice}</span>
                </span>
              ) : (
                <span className="text-xs text-[#6e474f]">
                  Los cambios se guardan inmediatamente para {config.recipientName}.
                </span>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Guardando...' : `Guardar Día ${draft.day}`}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
