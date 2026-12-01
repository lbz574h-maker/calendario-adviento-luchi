import { useState } from 'react';
import { Calendar, Check, Heart, Sparkles, Ticket } from 'lucide-react';
import type { GiftDoor } from '../types/calendar.ts';
import { getGiftTypeMeta } from './DoorTile.tsx';

interface HistoryViewProps {
  doors: GiftDoor[];
  onSelectDoor: (door: GiftDoor) => void;
  onGoToCalendar: () => void;
}

type HistoryFilter = 'all' | 'favorites' | 'vouchers';

export function HistoryView({ doors, onSelectDoor, onGoToCalendar }: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const openedDoors = doors
    .filter((d) => Boolean(d.openedAt))
    .sort((a, b) => new Date(b.openedAt!).getTime() - new Date(a.openedAt!).getTime());

  const favoriteCount = openedDoors.filter((d) => d.isFavorite).length;
  const redeemedCount = openedDoors.filter((d) => Boolean(d.redeemedAt)).length;

  const filtered = openedDoors.filter((d) => {
    if (filter === 'favorites') return Boolean(d.isFavorite);
    if (filter === 'vouchers') return d.type === 'voucher';
    return true;
  });

  return (
    <section aria-labelledby="history-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-6 border-b border-amber-300/25 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-amber-300">Baúl de recuerdos navideños</p>
          <h1
            id="history-heading"
            className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#fff9f0]"
          >
            Historial de regalos abiertos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-amber-100/80">
            Aquí quedan guardadas todas las sorpresas que ya abriste, tus favoritas y los vales
            románticos canjeados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-amber-200/75">Abiertos</p>
            <p className="font-display text-2xl font-semibold text-white tabular-nums">
              {openedDoors.length}/24
            </p>
          </div>
          <div className="h-8 w-px bg-amber-300/25" aria-hidden="true" />
          <div>
            <p className="text-xs text-amber-200/75">Favoritos</p>
            <p className="font-display text-2xl font-semibold text-rose-300 tabular-nums">
              {favoriteCount}
            </p>
          </div>
          <div className="h-8 w-px bg-amber-300/25" aria-hidden="true" />
          <div>
            <p className="text-xs text-amber-200/75">Vales canjeados</p>
            <p className="font-display text-2xl font-semibold text-amber-300 tabular-nums">
              {redeemedCount}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl border border-amber-300/30 bg-[#24070e]/90 p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === 'all'
                ? 'bg-amber-400 text-[#2c0d14]'
                : 'text-amber-100/85 hover:bg-white/10'
            }`}
          >
            Todos ({openedDoors.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('favorites')}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === 'favorites'
                ? 'bg-amber-400 text-[#2c0d14]'
                : 'text-amber-100/85 hover:bg-white/10'
            }`}
          >
            Favoritos ({favoriteCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('vouchers')}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === 'vouchers'
                ? 'bg-amber-400 text-[#2c0d14]'
                : 'text-amber-100/85 hover:bg-white/10'
            }`}
          >
            Vales ({openedDoors.filter((d) => d.type === 'voucher').length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-amber-300/40 bg-[#fbf4e8] p-10 text-center text-[#2c0d14]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-[#8c1d2e]">
            <Calendar className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[#2c0d14]">
            {openedDoors.length === 0
              ? 'Todavía no has abierto ninguna caja'
              : 'No hay regalos en esta categoría aún'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5c363e]">
            {openedDoors.length === 0
              ? 'Vuelve al calendario navideño y abre cualquier caja de regalo para empezar tu historial.'
              : 'Cuando marques favoritos o canjees vales aparecerán ordenados aquí.'}
          </p>
          <button
            type="button"
            onClick={onGoToCalendar}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8c1d2e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6e1523]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Ir al calendario</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((door) => {
            const { label, Icon } = getGiftTypeMeta(door.type);
            return (
              <button
                key={door.day}
                type="button"
                onClick={() => onSelectDoor(door)}
                className="flex flex-col justify-between rounded-2xl border border-amber-300/60 bg-[#fbf4e8] p-5 text-left text-[#2c0d14] shadow-md transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6e474f]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#8c1d2e]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">Día {door.day}</span>
                      <span aria-hidden="true">·</span>
                      <span>{label}</span>
                    </span>

                    <div className="flex items-center gap-2">
                      {door.isFavorite && (
                        <Heart className="h-4 w-4 fill-rose-600 text-rose-600" aria-label="Favorito" />
                      )}
                      {door.redeemedAt && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Canjeado</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-[#2c0d14]">
                    {door.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#5c363e]">
                    {door.message}
                  </p>
                </div>

                <div className="mt-4 border-t border-amber-300/60 pt-3">
                  {door.reactionNote ? (
                    <p className="line-clamp-2 text-xs italic text-[#8c1d2e]">
                      Tu nota: “{door.reactionNote}”
                    </p>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-[#6e474f]">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span className="tabular-nums">
                          Abierto{' '}
                          {new Date(door.openedAt!).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </span>
                      <span className="font-semibold text-[#8c1d2e]">Volver a abrir</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
