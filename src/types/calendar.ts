export type GiftType =
  | 'envelope'
  | 'photo'
  | 'song'
  | 'voucher'
  | 'voice'
  | 'note'
  | 'candle'
  | 'riddle'
  | 'graduation'
  | 'book'
  | 'collage'
  | 'anniversary'
  | 'date-voucher'
  | 'favorite-photo'
  | 'things-book'
  | 'video-memories'
  | 'christmas-finale'
  | 'mystery-card'
  | 'love-video'
  | 'curious-video'
  | 'kdrama-love'
  | 'reina-pepiada'
  | 'dinner-22'
  | 'cinema-vinyl';

export type DoorPattern =
  | 'christmas-red'
  | 'burgundy-velvet'
  | 'gold-foil'
  | 'ivory-gold'
  | 'pine-green'
  | 'candy-stripe'
  | 'celeste-special'
  | 'grand-finale';

export type DoorSpan = 'normal' | 'wide' | 'tall' | 'grand';

export interface SongOption {
  title: string;
  artist: string;
  audioUrl: string;
}

export interface CollagePhoto {
  url: string;
  caption?: string;
}

export interface BookReasonPage {
  numberLabel: string;
  text: string;
}

export interface VideoMemory {
  title: string;
  subtitle?: string;
  videoUrl: string;
}

export interface GiftDoor {
  day: number;
  title: string;
  subtitle: string;
  type: GiftType;
  message: string;
  notificationMessage: string;
  pattern: DoorPattern;
  span: DoorSpan;
  gridOrder: number;
  isCustomized: boolean;
  // Type-specific optional fields
  imageDataUrl?: string;
  imageCaption?: string;
  albumArtUrl?: string;
  audioDataUrl?: string;
  songTitle?: string;
  songArtist?: string;
  songNote?: string;
  songUrl?: string;
  songOptions?: SongOption[];
  collageImages?: CollagePhoto[];
  videos?: VideoMemory[];
  videoUrl?: string;
  interactivePrompt?: string;
  bookIntro?: string;
  bookPages?: BookReasonPage[];
  bookOutro?: string;
  voucherLabel?: string;
  voucherDetail?: string;
  riddleClue?: string;
  riddleAnswer?: string;
  // Recipient interaction state
  openedAt?: string;
  isFavorite?: boolean;
  redeemedAt?: string;
  reactionNote?: string;
}

export interface CalendarConfig {
  recipientName: string;
  senderName: string;
  welcomeTitle: string;
  welcomeMessage: string;
  notificationTime: string; // HH:mm
  browserNotificationsEnabled: boolean;
  ambientMusicDefault: boolean;
  lockByDate: boolean;
}

export interface AdventCalendarState {
  config: CalendarConfig;
  doors: GiftDoor[];
  updatedAt: string;
}
