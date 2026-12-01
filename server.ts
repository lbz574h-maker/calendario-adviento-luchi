import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { DEFAULT_CALENDAR_STATE, DEFAULT_DOORS } from './src/data/defaultCalendar.ts';
import type { AdventCalendarState, DoorPattern, GiftDoor } from './src/types/calendar.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'advent-calendar.json');

const VALID_PATTERNS = new Set<DoorPattern>([
  'christmas-red',
  'burgundy-velvet',
  'gold-foil',
  'ivory-gold',
  'pine-green',
  'candy-stripe',
  'celeste-special',
  'grand-finale',
]);

function migrateStateIfNeeded(parsed: AdventCalendarState): AdventCalendarState {
  let changed = false;
  const config = {
    ...DEFAULT_CALENDAR_STATE.config,
    ...parsed.config,
  };
  if (typeof parsed.config?.lockByDate !== 'boolean') {
    config.lockByDate = false;
    changed = true;
  }
  if (!parsed.config?.senderName || parsed.config.senderName === 'Con todo mi amor') {
    config.senderName = 'Con cariño, Luis';
    changed = true;
  }

  const doors = parsed.doors.map((door) => {
    const def = DEFAULT_DOORS.find((d) => d.day === door.day);
    if (!VALID_PATTERNS.has(door.pattern)) {
      changed = true;
      return {
        ...door,
        pattern: def ? def.pattern : 'christmas-red',
        span: def ? def.span : door.span,
        gridOrder: def ? def.gridOrder : door.gridOrder,
      };
    }
    const isPuzzleType =
      (door.type as string) === 'memory' ||
      (door.type as string) === 'scratch' ||
      (door.type as string) === 'puzzle';
    if (isPuzzleType && def) {
      changed = true;
      return {
        ...def,
        openedAt: door.openedAt,
        isFavorite: door.isFavorite,
        redeemedAt: door.redeemedAt,
        reactionNote: door.reactionNote,
      };
    }
    if (door.day === 1 && def && (!door.isCustomized || !door.audioDataUrl || !door.imageDataUrl)) {
      changed = true;
      return {
        ...def,
        isFavorite: door.isFavorite,
        reactionNote: door.reactionNote,
      };
    }
    if (
      def &&
      ((door.day === 2 &&
        (!door.isCustomized ||
          door.type !== 'graduation' ||
          !door.collageImages ||
          door.collageImages.length < 46)) ||
        (door.day === 3 && (!door.isCustomized || door.type !== 'mystery-card')) ||
        (door.day === 5 && (!door.isCustomized || door.type !== 'voucher')) ||
        (door.day === 6 && (!door.isCustomized || door.type !== 'love-video' || !door.videoUrl)) ||
        (door.day === 7 && (!door.isCustomized || door.type !== 'curious-video' || !door.videoUrl)) ||
        (door.day === 8 && (!door.isCustomized || door.type !== 'collage')) ||
        (door.day === 10 && (!door.isCustomized || door.type !== 'song')) ||
        (door.day === 11 &&
          (!door.isCustomized || door.type !== 'kdrama-love' || !door.audioDataUrl)) ||
        (door.day === 12 && (!door.isCustomized || door.type !== 'voucher' || !door.audioDataUrl)) ||
        (door.day === 13 &&
          (!door.isCustomized || door.type !== 'reina-pepiada' || !door.imageDataUrl)) ||
        (door.day === 14 && (!door.isCustomized || door.type !== 'date-voucher' || !door.audioDataUrl)) ||
        (door.day === 15 && (!door.isCustomized || door.type !== 'video-memories' || !door.videos || door.videos.length < 5)) ||
        (door.day === 16 && (!door.isCustomized || door.type !== 'book')) ||
        (door.day === 17 && (!door.isCustomized || !door.interactivePrompt)) ||
        (door.day === 18 && (!door.isCustomized || door.type !== 'favorite-photo' || !door.audioDataUrl)) ||
        (door.day === 20 && (!door.isCustomized || door.type !== 'things-book' || !door.audioDataUrl)) ||
        (door.day === 21 && (!door.isCustomized || door.type !== 'anniversary' || !door.audioDataUrl)) ||
        (door.day === 22 && (!door.isCustomized || door.type !== 'dinner-22')) ||
        (door.day === 23 &&
          (!door.isCustomized || door.type !== 'cinema-vinyl' || !door.audioDataUrl)) ||
        (door.day === 24 && (!door.isCustomized || door.type !== 'christmas-finale' || !door.imageDataUrl)))
    ) {
      changed = true;
      return {
        ...def,
        isFavorite: door.isFavorite,
        reactionNote: door.reactionNote,
      };
    }
    if (
      door.day === 2 &&
      door.songOptions?.some((s) => s.audioUrl.includes('Sing_of_the_Times_da4a3dcc.mpeg'))
    ) {
      changed = true;
      return {
        ...door,
        songOptions: door.songOptions.map((s) =>
          s.audioUrl.includes('Sing_of_the_Times_da4a3dcc.mpeg')
            ? { ...s, audioUrl: '/assets/aistudio/Sing_of_the_Times_134a4ccf.mpeg' }
            : s,
        ),
      };
    }
    if (!door.isCustomized && def && door.day === 4) {
      changed = true;
      return {
        ...def,
        openedAt: door.openedAt,
        isFavorite: door.isFavorite,
        redeemedAt: door.redeemedAt,
        reactionNote: door.reactionNote,
      };
    }
    return door;
  });

  const next = { ...parsed, config, doors };
  if (changed) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), 'utf-8');
  }
  return next;
}

function ensureDataFile(): AdventCalendarState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: AdventCalendarState = {
      ...DEFAULT_CALENDAR_STATE,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AdventCalendarState;
    if (!parsed || !Array.isArray(parsed.doors) || parsed.doors.length !== 24) {
      throw new Error('Invalid calendar file');
    }
    return migrateStateIfNeeded(parsed);
  } catch {
    const fallback: AdventCalendarState = {
      ...DEFAULT_CALENDAR_STATE,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writeCalendarState(state: AdventCalendarState): AdventCalendarState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const nextState: AdventCalendarState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
  return nextState;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '30mb' }));

  const assetsStaticHeaders = (res: express.Response, filePath: string) => {
    if (filePath.endsWith('.mpeg')) {
      res.setHeader('Content-Type', 'audio/mpeg');
    } else if (filePath.endsWith('.ogg')) {
      res.setHeader('Content-Type', 'audio/ogg');
    } else if (filePath.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
    }
  };

  if (process.env.NODE_ENV !== 'production') {
    app.use(
      '/assets',
      express.static(path.resolve(__dirname, 'public', 'assets'), {
        setHeaders: assetsStaticHeaders,
      }),
    );
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/calendar', (_req, res) => {
    const state = ensureDataFile();
    res.json(state);
  });

  app.put('/api/calendar/config', (req, res) => {
    const current = ensureDataFile();
    const updated = writeCalendarState({
      ...current,
      config: {
        ...current.config,
        ...req.body,
      },
    });
    res.json(updated);
  });

  app.put('/api/calendar/doors/:day', (req, res) => {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      res.status(400).json({ error: 'Día inválido' });
      return;
    }
    const current = ensureDataFile();
    const patch = req.body as Partial<GiftDoor>;
    const updatedDoors = current.doors.map((door) =>
      door.day === day
        ? {
            ...door,
            ...patch,
            day,
            isCustomized: patch.isCustomized ?? true,
          }
        : door,
    );
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  app.post('/api/calendar/doors/:day/open', (req, res) => {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      res.status(400).json({ error: 'Día inválido' });
      return;
    }
    const current = ensureDataFile();
    const now = new Date().toISOString();
    const updatedDoors = current.doors.map((door) =>
      door.day === day
        ? {
            ...door,
            openedAt: door.openedAt || now,
          }
        : door,
    );
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  app.post('/api/calendar/doors/:day/favorite', (req, res) => {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      res.status(400).json({ error: 'Día inválido' });
      return;
    }
    const current = ensureDataFile();
    const updatedDoors = current.doors.map((door) =>
      door.day === day
        ? {
            ...door,
            isFavorite: !door.isFavorite,
          }
        : door,
    );
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  app.post('/api/calendar/doors/:day/redeem', (req, res) => {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      res.status(400).json({ error: 'Día inválido' });
      return;
    }
    const current = ensureDataFile();
    const now = new Date().toISOString();
    const updatedDoors = current.doors.map((door) =>
      door.day === day
        ? {
            ...door,
            redeemedAt: door.redeemedAt || now,
          }
        : door,
    );
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  app.post('/api/calendar/doors/:day/reaction', (req, res) => {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      res.status(400).json({ error: 'Día inválido' });
      return;
    }
    const { reactionNote } = req.body as { reactionNote?: string };
    const current = ensureDataFile();
    const updatedDoors = current.doors.map((door) =>
      door.day === day
        ? {
            ...door,
            reactionNote: typeof reactionNote === 'string' ? reactionNote.slice(0, 400) : '',
          }
        : door,
    );
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  app.post('/api/calendar/reset-opened', (_req, res) => {
    const current = ensureDataFile();
    const updatedDoors = current.doors.map((door) => {
      const copy = { ...door };
      delete copy.openedAt;
      delete copy.isFavorite;
      delete copy.redeemedAt;
      delete copy.reactionNote;
      return copy;
    });
    const updated = writeCalendarState({
      ...current,
      doors: updatedDoors,
    });
    res.json(updated);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        setHeaders: assetsStaticHeaders,
      }),
    );
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
