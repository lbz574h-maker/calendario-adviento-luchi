// Real Christmas Background Playlist + Web Audio Festive Chimes

export type CarolTrackId =
  | 'last-christmas'
  | 'happy-xmas'
  | 'snowman'
  | 'jingle-bell-rock'
  | 'all-i-want';

export interface CarolTrack {
  id: CarolTrackId;
  label: string;
  src: string;
}

const TRACK_LIST: CarolTrack[] = [
  {
    id: 'last-christmas',
    label: 'Last Christmas — Wham!',
    src: '/assets/aistudio/Last_Christmas_4af35a14.mpeg',
  },
  {
    id: 'happy-xmas',
    label: 'Happy Xmas (War Is Over) — John Lennon',
    src: '/assets/aistudio/Happy_Xmas_adff1359.mpeg',
  },
  {
    id: 'snowman',
    label: 'Snowman — Sia',
    src: '/assets/aistudio/Snowman_ff79deb2.mpeg',
  },
  {
    id: 'jingle-bell-rock',
    label: 'Jingle Bell Rock — Bobby Helms',
    src: '/assets/aistudio/Jingle_Bell_Rock_de03b52f.mpeg',
  },
  {
    id: 'all-i-want',
    label: 'All I Want for Christmas Is You — Mariah Carey',
    src: '/assets/aistudio/All_I_Want_for_Christmas_Is_You_c9889e73.mpeg',
  },
];

const N = {
  G3: 196.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  B4: 493.88,
  C4: 261.63,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};

type AudioStateListener = (state: { isPlaying: boolean; currentTrack: CarolTrackId }) => void;

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgAudio: HTMLAudioElement | null = null;
  private isAmbientPlaying = false;
  private isMuted = false;
  private currentTrack: CarolTrackId = 'last-christmas';
  private loadedTrack: CarolTrackId | null = null;
  private isSwitchingTrack = false;
  private listeners = new Set<AudioStateListener>();

  private notifyListeners() {
    const snapshot = {
      isPlaying: this.isAmbientPlaying,
      currentTrack: this.currentTrack,
    };
    this.listeners.forEach((cb) => cb(snapshot));
  }

  public subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private getTrackById(trackId: CarolTrackId): CarolTrack {
    return TRACK_LIST.find((t) => t.id === trackId) || TRACK_LIST[0];
  }

  private ensureBgAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgAudio) {
      const audio = new Audio();
      audio.preload = 'metadata';
      audio.volume = 0.42;
      audio.addEventListener('ended', () => {
        const idx = TRACK_LIST.findIndex((t) => t.id === this.currentTrack);
        const nextTrack = TRACK_LIST[(idx + 1) % TRACK_LIST.length];
        this.currentTrack = nextTrack.id;
        this.loadedTrack = null;
        if (this.isAmbientPlaying) {
          this.playCurrentTrack();
        } else {
          this.notifyListeners();
        }
      });
      audio.addEventListener('pause', () => {
        if (!this.isSwitchingTrack && !audio.ended && this.isAmbientPlaying) {
          this.isAmbientPlaying = false;
          this.notifyListeners();
        }
      });
      audio.addEventListener('error', () => {
        this.isAmbientPlaying = false;
        this.notifyListeners();
      });
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  private playCurrentTrack() {
    const audio = this.ensureBgAudio();
    if (!audio) return;

    const track = this.getTrackById(this.currentTrack);
    if (this.loadedTrack !== track.id) {
      this.isSwitchingTrack = true;
      audio.pause();
      audio.src = track.src;
      audio.load();
      this.loadedTrack = track.id;
      this.isSwitchingTrack = false;
    }
    audio.volume = this.isMuted ? 0 : 0.42;

    this.isAmbientPlaying = true;
    this.notifyListeners();

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        this.isAmbientPlaying = false;
        this.notifyListeners();
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, Math.floor(sr * 0.12), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.03));
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playWarmPianoNote(freq: number, volume = 0.09, durationSec = 1.4, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted || freq <= 0) return;

    const now = ctx.currentTime + delaySec;

    const oscFund = ctx.createOscillator();
    oscFund.type = 'triangle';
    oscFund.frequency.setValueAtTime(freq, now);

    const oscBell = ctx.createOscillator();
    oscBell.type = 'sine';
    oscBell.frequency.setValueAtTime(freq * 2, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + durationSec * 0.8);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.38);

    oscFund.connect(filter);
    filter.connect(g1);
    oscBell.connect(g2);
    g1.connect(this.masterGain);
    g2.connect(this.masterGain);

    oscFund.start(now);
    oscBell.start(now);
    oscFund.stop(now + durationSec + 0.05);
    oscBell.stop(now + durationSec + 0.05);
  }

  private playWarmChord(freqs: number[], durationSec = 1.6) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;

    const now = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.05 : 0.028, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + durationSec + 0.06);
    });
  }

  private playSleighBell() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.isMuted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6800, now);
    bp.Q.setValueAtTime(4.5, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.028, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public getTrackId(): CarolTrackId {
    return this.currentTrack;
  }

  public getTrackLabel(): string {
    return this.getTrackById(this.currentTrack).label;
  }

  public getTracks(): Array<{ id: CarolTrackId; label: string }> {
    return TRACK_LIST.map(({ id, label }) => ({ id, label }));
  }

  public setTrack(trackId: CarolTrackId) {
    const changed = this.currentTrack !== trackId;
    this.currentTrack = trackId;
    if (changed) {
      this.loadedTrack = null;
      if (this.bgAudio) {
        this.bgAudio.pause();
      }
    }
    if (this.isAmbientPlaying) {
      this.playCurrentTrack();
    } else {
      this.notifyListeners();
    }
  }

  public startAmbient() {
    if (this.isAmbientPlaying) return;
    this.isMuted = false;
    this.playCurrentTrack();
  }

  public stopAmbient() {
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    if (this.isAmbientPlaying) {
      this.isAmbientPlaying = false;
      this.notifyListeners();
    }
  }

  public toggleAmbient(): boolean {
    if (this.isAmbientPlaying) {
      this.stopAmbient();
      return false;
    }
    this.isMuted = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(0.72, this.ctx.currentTime);
    }
    this.startAmbient();
    return true;
  }

  public getIsAmbientPlaying(): boolean {
    return this.isAmbientPlaying;
  }

  public playSectionChime() {
    if (this.isMuted) return;
    this.playWarmPianoNote(N.G4, 0.05, 0.7, 0);
    this.playWarmPianoNote(N.D5, 0.045, 0.9, 0.08);
  }

  public playDoorOpenSound() {
    if (this.isMuted) return;
    this.playSleighBell();
    const notes = [N.G4, N.B4, N.D5, N.G5];
    notes.forEach((n, idx) => {
      this.playWarmPianoNote(n, 0.075, 1.5, idx * 0.07);
    });
    this.playWarmChord([N.G3, N.B3, N.D4], 1.8);
  }

  public playSealBreakSound() {
    if (this.isMuted) return;
    this.playWarmPianoNote(N.D5, 0.065, 0.9, 0);
    this.playWarmPianoNote(N.G5, 0.065, 1.2, 0.08);
  }

  public playCandleStepSound(step: number) {
    if (this.isMuted) return;
    const scale = [N.C5, N.E5, N.G5, N.G5];
    this.playWarmPianoNote(scale[Math.min(step, 3)], 0.075, 1.2, 0);
    if (step >= 3) {
      this.playSleighBell();
      this.playWarmChord([N.C4, N.E4, N.G4], 1.8);
    }
  }

  public playVoucherRedeemSound() {
    if (this.isMuted) return;
    this.playSleighBell();
    [N.C5, N.E5, N.G5].forEach((n, idx) => {
      this.playWarmPianoNote(n, 0.07, 1.5, idx * 0.06);
    });
  }
}

export const audioEngine = new ChristmasAudioEngine();
