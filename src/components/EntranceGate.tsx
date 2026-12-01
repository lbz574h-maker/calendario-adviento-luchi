import { Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface EntranceGateProps {
  recipientName: string;
  senderName: string;
  onEnter: () => void;
}

export function EntranceGate({ recipientName, senderName, onEnter }: EntranceGateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#1e3a2b] via-[#12261c] to-[#2d0810] p-6 text-[#fdf6ec]"
    >
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        <p className="text-xs font-semibold tracking-widest text-amber-200 uppercase">
          Diciembre ha llegado
        </p>

        {/* Classic Crimson Christmas Front Door with Pine Wreath & Celeste Bow Accent */}
        <button
          type="button"
          onClick={onEnter}
          className="group relative mt-6 flex h-80 w-56 flex-col items-center justify-between overflow-hidden rounded-t-full border-4 border-amber-300/75 bg-gradient-to-b from-[#b91c2b] via-[#991522] to-[#6e0d17] p-6 shadow-2xl transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {/* Christmas Pine Wreath */}
          <div className="relative mt-3 flex h-24 w-24 items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-24 w-24 drop-shadow-md" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="34"
                fill="none"
                stroke="#14532d"
                strokeWidth="14"
              />
              <circle
                cx="50"
                cy="50"
                r="34"
                fill="none"
                stroke="#22c55e"
                strokeWidth="8"
                strokeDasharray="7 5"
                opacity="0.7"
              />
              {/* Gold & Celeste Berries + Bow */}
              <path
                d="M50 18 C36 8, 30 22, 46 24 C30 26, 36 38, 50 28 C64 38, 70 26, 54 24 C70 22, 64 8, 50 18 Z"
                fill="#7dd3fc"
                stroke="#0369a1"
                strokeWidth="1.2"
              />
              <circle cx="26" cy="40" r="3.5" fill="#fde047" />
              <circle cx="74" cy="42" r="3.5" fill="#fb7185" />
              <circle cx="38" cy="79" r="3.5" fill="#fde047" />
              <circle cx="62" cy="77" r="3.5" fill="#7dd3fc" />
            </svg>
          </div>

          {/* Warm Ivory Name Plaque */}
          <div className="w-full rounded-xl border-2 border-amber-300/80 bg-[#fbf4e8] px-4 py-2.5 text-[#2c0d14] shadow-md">
            <p className="text-[11px] font-semibold text-[#8c1d2e]">Para</p>
            <p className="font-display text-xl font-bold">{recipientName}</p>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Toca la puerta para entrar</span>
          </span>
        </button>

        <h1 className="mt-7 font-display text-2xl font-semibold text-[#fff9f0] sm:text-3xl">
          24 regalos navideños te esperan
        </h1>
        <p className="mt-2 text-sm text-amber-100/85">{senderName}</p>

        <button
          type="button"
          onClick={onEnter}
          className="mt-6 min-h-[44px] rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#2d0810] shadow-lg transition-colors hover:bg-amber-300"
        >
          Entrar y encender música navideña
        </button>
      </div>
    </motion.div>
  );
}
