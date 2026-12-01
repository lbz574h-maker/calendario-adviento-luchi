import {
  BookOpen,
  Camera,
  Check,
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
  Sparkles,
  Ticket,
  Utensils,
} from 'lucide-react';
import type { DoorPattern, GiftDoor, GiftType } from '../types/calendar.ts';

interface DoorTileProps {
  door: GiftDoor;
  isUnlocked: boolean;
  isToday: boolean;
  onSelect: (door: GiftDoor) => void;
}

export function getGiftTypeMeta(type: GiftType): {
  label: string;
  Icon: typeof Mail;
} {
  switch (type) {
    case 'envelope':
      return { label: 'Carta', Icon: Mail };
    case 'photo':
      return { label: 'Foto', Icon: Camera };
    case 'song':
      return { label: 'Canción', Icon: Music };
    case 'voucher':
      return { label: 'Vale', Icon: Ticket };
    case 'voice':
      return { label: 'Audio', Icon: Mic };
    case 'note':
      return { label: 'Nota', Icon: Sparkles };
    case 'candle':
      return { label: 'Vela', Icon: Flame };
    case 'riddle':
      return { label: 'Adivinanza', Icon: HelpCircle };
    case 'graduation':
      return { label: 'Graduación', Icon: GraduationCap };
    case 'book':
      return { label: 'Librito', Icon: BookOpen };
    case 'collage':
      return { label: 'Collage', Icon: Images };
    case 'anniversary':
      return { label: '9 Meses', Icon: Heart };
    case 'date-voucher':
      return { label: 'Cita & Vale', Icon: Ticket };
    case 'favorite-photo':
      return { label: 'Foto Favorita', Icon: Camera };
    case 'things-book':
      return { label: '100 Cosas', Icon: BookOpen };
    case 'video-memories':
      return { label: 'Videos', Icon: Film };
    case 'christmas-finale':
      return { label: 'Gran Final', Icon: Gift };
    case 'mystery-card':
      return { label: 'Misterio', Icon: HelpCircle };
    case 'love-video':
      return { label: 'Videito', Icon: Heart };
    case 'curious-video':
      return { label: 'Dato Curioso', Icon: Film };
    case 'kdrama-love':
      return { label: 'K-Drama 11:11', Icon: Sparkles };
    case 'reina-pepiada':
      return { label: 'Reina Pepiada', Icon: Heart };
    case 'dinner-22':
      return { label: 'Cena 22', Icon: Utensils };
    case 'cinema-vinyl':
      return { label: 'Cine & Vinilo', Icon: Music };
  }
}

interface GiftWrapTheme {
  boxClass: string;
  numberClass: string;
  subtextClass: string;
  ribbonVClass: string;
  ribbonHClass: string;
  bowFill: string;
  bowStroke: string;
  bowHighlight: string;
  ribbonCrossX: string; // percentage position
  ribbonCrossY: string;
}

function getGiftWrapTheme(
  pattern: DoorPattern,
  isUnlocked: boolean,
  isOpened: boolean,
): GiftWrapTheme {
  if (isOpened) {
    return {
      boxClass:
        'bg-[#fbf4e9] text-[#2c0d14] border border-amber-300/70 shadow-md hover:border-amber-200',
      numberClass: 'text-[#8c1d2e]',
      subtextClass: 'text-[#6e3b44]',
      ribbonVClass: '',
      ribbonHClass: '',
      bowFill: '#d4af37',
      bowStroke: '#926c15',
      bowHighlight: '#fef3c7',
      ribbonCrossX: '50%',
      ribbonCrossY: '50%',
    };
  }

  const lockedOverlay = !isUnlocked ? 'opacity-75 saturate-75' : '';

  switch (pattern) {
    case 'grand-finale':
      return {
        boxClass: `gold-shimmer-pattern text-[#3a2206] border border-amber-200/90 shadow-lg ${lockedOverlay}`,
        numberClass: 'text-[#3b2004]',
        subtextClass: 'text-[#4d2c08]',
        ribbonVClass:
          'bg-gradient-to-r from-[#f8efe0] via-[#fffdf8] to-[#e6d5b8] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#f8efe0] via-[#fffdf8] to-[#e6d5b8] shadow-sm',
        bowFill: '#f9f1e4',
        bowStroke: '#b98d34',
        bowHighlight: '#ffffff',
        ribbonCrossX: '54%',
        ribbonCrossY: '48%',
      };
    case 'christmas-red':
      return {
        boxClass: `bg-gradient-to-br from-[#c81e2b] via-[#a31621] to-[#7c0f18] text-white border border-amber-300/35 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#fff7eb]',
        subtextClass: 'text-amber-100/90',
        ribbonVClass:
          'bg-gradient-to-r from-[#b88628] via-[#f1d27a] to-[#a9781f] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#b88628] via-[#f1d27a] to-[#a9781f] shadow-sm',
        bowFill: '#e7c261',
        bowStroke: '#8d6212',
        bowHighlight: '#fef3c7',
        ribbonCrossX: '52%',
        ribbonCrossY: '48%',
      };
    case 'burgundy-velvet':
      return {
        boxClass: `bg-gradient-to-br from-[#641222] via-[#4a0b17] to-[#32060e] text-[#fdf6ec] border border-amber-400/30 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#f8e7c9]',
        subtextClass: 'text-amber-100/80',
        ribbonVClass:
          'bg-gradient-to-r from-[#aa7c23] via-[#e9c871] to-[#986b1a] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#aa7c23] via-[#e9c871] to-[#986b1a] shadow-sm',
        bowFill: '#dfb958',
        bowStroke: '#7f5710',
        bowHighlight: '#fef3c7',
        ribbonCrossX: '50%',
        ribbonCrossY: '48%',
      };
    case 'pine-green':
      return {
        boxClass: `bg-gradient-to-br from-[#1b543a] via-[#133e2b] to-[#0b271a] text-[#fdf6ec] border border-amber-300/35 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#f8ebd2]',
        subtextClass: 'text-emerald-100/85',
        ribbonVClass:
          'bg-gradient-to-r from-[#b52332] via-[#dc3545] to-[#911724] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#b52332] via-[#dc3545] to-[#911724] shadow-sm',
        bowFill: '#d63344',
        bowStroke: '#7d121d',
        bowHighlight: '#fda4af',
        ribbonCrossX: '52%',
        ribbonCrossY: '46%',
      };
    case 'candy-stripe':
      return {
        boxClass: `bg-[#a61b26] candy-stripe-pattern text-white border border-amber-200/45 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#fffaf0]',
        subtextClass: 'text-amber-100',
        ribbonVClass:
          'bg-gradient-to-r from-[#b88628] via-[#f4d787] to-[#a9781f] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#b88628] via-[#f4d787] to-[#a9781f] shadow-sm',
        bowFill: '#ebd082',
        bowStroke: '#8f6514',
        bowHighlight: '#ffffff',
        ribbonCrossX: '50%',
        ribbonCrossY: '50%',
      };
    case 'celeste-special':
      return {
        boxClass: `bg-gradient-to-br from-[#2b82b8] via-[#1b5f8e] to-[#114266] text-white border border-sky-200/50 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#f0f9ff]',
        subtextClass: 'text-sky-100',
        ribbonVClass:
          'bg-gradient-to-r from-[#c7a047] via-[#fae39c] to-[#b58a2d] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#c7a047] via-[#fae39c] to-[#b58a2d] shadow-sm',
        bowFill: '#f1d483',
        bowStroke: '#8d6616',
        bowHighlight: '#ffffff',
        ribbonCrossX: '50%',
        ribbonCrossY: '46%',
      };
    case 'gold-foil':
      return {
        boxClass: `gold-shimmer-pattern text-[#3a2206] border border-amber-200/75 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#3b2004]',
        subtextClass: 'text-[#4d2c08]',
        ribbonVClass:
          'bg-gradient-to-r from-[#8f1823] via-[#b91c2b] to-[#74111a] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#8f1823] via-[#b91c2b] to-[#74111a] shadow-sm',
        bowFill: '#b91c2b',
        bowStroke: '#640d15',
        bowHighlight: '#fda4af',
        ribbonCrossX: '50%',
        ribbonCrossY: '48%',
      };
    case 'ivory-gold':
    default:
      return {
        boxClass: `bg-gradient-to-br from-[#fbf4e8] via-[#f2e5d2] to-[#e7d4ba] text-[#2e0b13] border border-amber-400/45 shadow-md ${lockedOverlay}`,
        numberClass: 'text-[#9e1c2b]',
        subtextClass: 'text-[#5b2430]',
        ribbonVClass:
          'bg-gradient-to-r from-[#b8892c] via-[#ebd084] to-[#9f711c] shadow-sm',
        ribbonHClass:
          'bg-gradient-to-b from-[#b8892c] via-[#ebd084] to-[#9f711c] shadow-sm',
        bowFill: '#dfc16b',
        bowStroke: '#8b6216',
        bowHighlight: '#fffbeb',
        ribbonCrossX: '52%',
        ribbonCrossY: '48%',
      };
  }
}

function getSpanClasses(span: GiftDoor['span']) {
  switch (span) {
    case 'grand':
      return 'col-span-2 row-span-2 min-h-[256px]';
    case 'wide':
      return 'col-span-2 row-span-1 min-h-[144px]';
    case 'tall':
      return 'col-span-1 row-span-2 min-h-[256px]';
    default:
      return 'col-span-1 row-span-1 min-h-[144px]';
  }
}

function RibbonBowSvg({
  fill,
  stroke,
  highlight,
  large,
}: {
  fill: string;
  stroke: string;
  highlight: string;
  large?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 80 56"
      className={large ? 'h-14 w-20 drop-shadow-md' : 'h-10 w-14 drop-shadow-sm'}
      aria-hidden="true"
    >
      {/* Ribbon tails */}
      <path
        d="M36 30 L20 50 L29 48 L33 53 L40 34 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.3"
      />
      <path
        d="M44 30 L60 50 L51 48 L47 53 L40 34 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.3"
      />
      {/* Left bow loop */}
      <path
        d="M37 26 C22 10, 6 14, 10 27 C13 36, 26 35, 37 28 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
      <path
        d="M33 25 C22 16, 14 19, 16 25"
        fill="none"
        stroke={highlight}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Right bow loop */}
      <path
        d="M43 26 C58 10, 74 14, 70 27 C67 36, 54 35, 43 28 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
      <path
        d="M47 25 C58 16, 66 19, 64 25"
        fill="none"
        stroke={highlight}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Center knot */}
      <rect
        x="34"
        y="21"
        width="12"
        height="11"
        rx="4"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
      <circle cx="38" cy="24" r="1.5" fill={highlight} opacity="0.8" />
    </svg>
  );
}

export function DoorTile({ door, isUnlocked, isToday, onSelect }: DoorTileProps) {
  const isOpened = Boolean(door.openedAt);
  const theme = getGiftWrapTheme(door.pattern, isUnlocked, isOpened);
  const spanClass = getSpanClasses(door.span);
  const { label, Icon } = getGiftTypeMeta(door.type);

  return (
    <button
      type="button"
      onClick={() => onSelect(door)}
      aria-label={
        isOpened
          ? `Día ${door.day}: ${door.title}, ya abierto`
          : isUnlocked
            ? `Día ${door.day}: regalo listo para abrir`
            : `Día ${door.day}: se abre el ${door.day} de diciembre`
      }
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl p-4 text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2d0810] ${spanClass} ${theme.boxClass} ${
        isToday && !isOpened
          ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#2d0810]'
          : ''
      }`}
    >
      {/* Realistic Satin Gift Ribbons & Tied Bow on Unopened Presents */}
      {!isOpened && (
        <>
          <span
            aria-hidden="true"
            style={{ left: theme.ribbonCrossX }}
            className={`pointer-events-none absolute top-0 bottom-0 w-2.5 -translate-x-1/2 ${theme.ribbonVClass}`}
          />
          <span
            aria-hidden="true"
            style={{ top: theme.ribbonCrossY }}
            className={`pointer-events-none absolute right-0 left-0 h-2.5 -translate-y-1/2 ${theme.ribbonHClass}`}
          />
          <div
            aria-hidden="true"
            style={{ left: theme.ribbonCrossX, top: theme.ribbonCrossY }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 group-hover:scale-105"
          >
            <RibbonBowSvg
              fill={theme.bowFill}
              stroke={theme.bowStroke}
              highlight={theme.bowHighlight}
              large={door.day === 24}
            />
          </div>
        </>
      )}

      {/* Subtle Holly & Corner Ornament on Pine & Red Boxes */}
      {!isOpened && (door.pattern === 'pine-green' || door.pattern === 'christmas-red') && (
        <svg
          viewBox="0 0 36 36"
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 h-7 w-7 opacity-80"
        >
          <path d="M18 16 C12 10, 6 14, 10 20 C14 22, 18 18, 18 16 Z" fill="#15803d" />
          <path d="M18 16 C24 10, 30 14, 26 20 C22 22, 18 18, 18 16 Z" fill="#166534" />
          <circle cx="17" cy="17" r="2.2" fill="#f43f5e" />
          <circle cx="20.5" cy="18.5" r="2" fill="#fb7185" />
        </svg>
      )}

      {/* Top Row: Day Kickers / Status */}
      <div className="relative z-20 flex w-full items-start justify-between gap-2">
        {door.day === 24 && !isOpened ? (
          <span className="text-[11px] font-bold tracking-wider text-[#3b2004] uppercase">
            El gran día
          </span>
        ) : (
          <span className={`text-[11px] font-medium ${theme.subtextClass}`}>
            {door.pattern === 'celeste-special' && !isOpened
              ? 'Especial celeste'
              : isOpened
                ? label
                : ''}
          </span>
        )}

        <div className="flex items-center gap-1.5">
          {isOpened ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8c1d2e]">
              {door.isFavorite && (
                <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" aria-hidden="true" />
              )}
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Abierto</span>
            </span>
          ) : !isUnlocked ? (
            <span className={`inline-flex items-center gap-1 text-xs font-semibold ${theme.subtextClass}`}>
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span className="tabular-nums">{door.day} dic</span>
            </span>
          ) : isToday ? (
            <span className={`inline-flex items-center gap-1 text-xs font-bold ${theme.subtextClass}`}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hoy</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Bottom Row: Bold Expressive Numeral (like reference screenshots!) or Opened Preview */}
      <div className="relative z-20 mt-auto flex items-end justify-between gap-2 pt-4">
        {isOpened ? (
          <div className="w-full">
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`font-display text-2xl leading-none font-bold tabular-nums ${theme.numberClass}`}
              >
                {door.day}
              </span>
              <Icon className="h-4 w-4 text-[#8c1d2e]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-[#2c0d14]">
              {door.title}
            </p>
          </div>
        ) : (
          <>
            <span
              className={`font-display leading-none font-bold tracking-tight tabular-nums ${
                door.day === 24 ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'
              } ${theme.numberClass}`}
            >
              {door.day}
            </span>
            <span className={`text-[11px] font-medium ${theme.subtextClass}`}>
              {isUnlocked ? 'Abrir regalo' : 'Reservado'}
            </span>
          </>
        )}
      </div>
    </button>
  );
}
