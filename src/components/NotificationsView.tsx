import { useState } from 'react';
import { Bell, BellRing, Check, Clock, Copy, Sparkles } from 'lucide-react';
import type { CalendarConfig, GiftDoor } from '../types/calendar.ts';

interface NotificationsViewProps {
  doors: GiftDoor[];
  config: CalendarConfig;
  activeDecemberDay: number;
  onUpdateConfig: (patch: Partial<CalendarConfig>) => void;
  onSelectDoor: (door: GiftDoor) => void;
}

export function NotificationsView({
  doors,
  config,
  activeDecemberDay,
  onUpdateConfig,
  onSelectDoor,
}: NotificationsViewProps) {
  const [permissionState, setPermissionState] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default',
  );
  const [copiedDay, setCopiedDay] = useState<number | null>(null);
  const [testToast, setTestToast] = useState<string | null>(null);

  const visibleDoors = [...doors]
    .filter((d) => !config.lockByDate || d.day <= Math.max(1, activeDecemberDay))
    .sort((a, b) => a.day - b.day);

  const previewDoor =
    doors.find((d) => d.day === Math.max(1, activeDecemberDay)) || doors[0];

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setTestToast(
        'Este navegador no soporta notificaciones nativas, pero siempre verás el aviso dentro de la app.',
      );
      return;
    }

    const result = await Notification.requestPermission();
    setPermissionState(result);

    if (result === 'granted') {
      onUpdateConfig({ browserNotificationsEnabled: true });
      new Notification(`Para ${config.recipientName}`, {
        body: previewDoor.notificationMessage,
      });
      setTestToast('Notificaciones diarias activadas. ¡Ya enviamos una prueba!');
    } else {
      setTestToast(
        'Permiso no concedido. Puedes activar los permisos en la configuración de tu navegador.',
      );
    }
    setTimeout(() => setTestToast(null), 4000);
  };

  const handleTestNotification = () => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification(`Buenos días, ${config.recipientName} · Día ${previewDoor.day}`, {
        body: previewDoor.notificationMessage,
      });
      setTestToast('Notificación enviada a tu pantalla.');
    } else {
      setTestToast(
        `Vista previa: "${previewDoor.notificationMessage}" — Activa las notificaciones arriba para recibirlas en el sistema.`,
      );
    }
    setTimeout(() => setTestToast(null), 4000);
  };

  const handleCopyWhatsApp = async (door: GiftDoor) => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `${door.notificationMessage}\n\nAbre tu regalo del Día ${door.day} aquí: ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDay(door.day);
      setTimeout(() => setCopiedDay(null), 2200);
    } catch {
      setCopiedDay(null);
    }
  };

  return (
    <section aria-labelledby="notifications-heading" className="space-y-8">
      <div className="border-b border-amber-300/25 pb-6">
        <p className="text-xs font-semibold text-amber-300">Recordatorios diarios de diciembre</p>
        <h1
          id="notifications-heading"
          className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#fff9f0]"
        >
          Notificaciones románticas de cada mañana
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-amber-100/80">
          Cada día de diciembre {config.recipientName} recibe un mensaje único para recordarle abrir
          su regalo. Configura la hora, activa los avisos en el dispositivo o copia el mensaje para
          enviárselo por WhatsApp.
        </p>
      </div>

      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-amber-300/60 bg-[#fbf4e8] p-6 text-[#2c0d14] shadow-lg lg:col-span-7">
          <div>
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#8c1d2e]">
              <BellRing className="h-5 w-5 text-[#b45309]" />
              <span>Configuración de recordatorio diario</span>
            </div>
            <p className="mt-2 text-sm text-[#5c363e]">
              Cuando {config.recipientName} abra el calendario en su celular o laptop y active los
              avisos, recibirá la alerta automática a la hora elegida.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#5c363e]">
                  <Clock className="h-3.5 w-3.5 text-[#8c1d2e]" />
                  <span>Hora del aviso diario</span>
                </span>
                <input
                  type="time"
                  value={config.notificationTime}
                  onChange={(e) => onUpdateConfig({ notificationTime: e.target.value })}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3.5 text-sm font-semibold text-[#2c0d14] focus:border-[#8c1d2e] focus:outline-none"
                />
              </label>

              <div className="flex flex-col justify-end">
                <p className="text-xs text-[#6e474f]">Estado en este dispositivo</p>
                <p className="mt-1 text-sm font-semibold text-[#2c0d14]">
                  {permissionState === 'granted'
                    ? 'Permiso concedido'
                    : permissionState === 'denied'
                      ? 'Bloqueado en navegador'
                      : 'Pendiente de activar'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-amber-300/60 pt-5">
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
            >
              <Bell className="h-4 w-4" />
              <span>
                {permissionState === 'granted'
                  ? 'Recordatorios activos'
                  : 'Activar notificaciones diarias'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400 bg-white px-4 py-2.5 text-sm font-semibold text-[#2c0d14] transition-colors hover:bg-amber-50"
            >
              <Sparkles className="h-4 w-4 text-[#b45309]" />
              <span>Probar notificación ahora</span>
            </button>
          </div>

          {testToast && (
            <p className="mt-3 text-xs font-semibold text-[#8c1d2e]">{testToast}</p>
          )}
        </div>

        {/* Live Lock Screen Preview */}
        <div className="flex flex-col justify-center rounded-3xl border border-amber-300/40 bg-gradient-to-br from-[#133e2b] via-[#0e2d1f] to-[#4a0b17] p-6 text-white shadow-lg lg:col-span-5">
          <p className="text-center text-xs font-medium text-amber-200">
            Vista previa de la mañana ({config.notificationTime})
          </p>
          <p className="mt-1 text-center font-display text-4xl font-semibold tracking-tight tabular-nums">
            {config.notificationTime}
          </p>
          <p className="text-center text-xs text-amber-100/80">
            {previewDoor.day} de diciembre · Calendario de {config.recipientName}
          </p>

          <div className="mt-6 rounded-2xl border border-amber-200/70 bg-[#fbf4e8] p-4 text-[#2c0d14] shadow-xl">
            <div className="flex items-center justify-between text-xs text-[#6e474f]">
              <span className="font-bold text-[#8c1d2e]">Para {config.recipientName}</span>
              <span className="tabular-nums">{config.notificationTime}</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#2c0d14]">
              Tu sorpresa del día {previewDoor.day} ya está lista
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5c363e]">
              {previewDoor.notificationMessage}
            </p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-display text-xl font-semibold text-[#fff9f0]">
          Mensajes diarios configurados ({visibleDoors.length})
        </h2>
        <div className="mt-4 divide-y divide-amber-200 rounded-3xl border border-amber-300/60 bg-[#fbf4e8] text-[#2c0d14]">
          {visibleDoors.map((door) => (
            <div
              key={door.day}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-[#6e474f]">
                  <span className="font-bold text-[#8c1d2e] tabular-nums">
                    {door.day} de diciembre
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{door.openedAt ? 'Ya abierto' : 'Listo para abrir'}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-[#2c0d14]">
                  {door.notificationMessage}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyWhatsApp(door)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#2c0d14] transition-colors hover:bg-amber-50"
                >
                  {copiedDay === door.day ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#8c1d2e]" />
                      <span>Copiar para WhatsApp</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDoor(door)}
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#8c1d2e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6e1523]"
                >
                  Abrir día {door.day}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
