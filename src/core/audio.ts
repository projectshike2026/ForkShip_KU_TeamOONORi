import Phaser from 'phaser';
import { AUDIO_KEY } from '@/config/game';
import { bus } from '@/core/EventBus';

export interface AudioSettings {
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
}

const DEFAULTS: AudioSettings = {
  muted: false,
  sfxVolume: 0.65,
  musicVolume: 0.32,
};

function loadSettings(): AudioSettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULTS };
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: Boolean(parsed.muted),
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Phaser.Math.Clamp(parsed.sfxVolume, 0, 1)
          : DEFAULTS.sfxVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Phaser.Math.Clamp(parsed.musicVolume, 0, 1)
          : DEFAULTS.musicVolume,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(settings: AudioSettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Guarded audio controller (Challenge 11 compliant).
 *
 * Plays loaded WAV assets when present, persists mute/volume settings,
 * unlocks cleanly on user gesture, and never throws if audio files are absent.
 */
class AudioManager {
  private settings: AudioSettings = loadSettings();
  private activeMusic?: Phaser.Sound.BaseSound;
  private activeMusicKey = '';
  private gestureBound = false;

  get muted(): boolean {
    return this.settings.muted;
  }

  get sfxVolume(): number {
    return this.settings.sfxVolume;
  }

  get musicVolume(): number {
    return this.settings.musicVolume;
  }

  applyToScene(scene: Phaser.Scene): void {
    scene.sound.mute = this.settings.muted;
    this.syncMusicVolume();
  }

  bindAutoplayUnlock(scene: Phaser.Scene): void {
    if (this.gestureBound) return;
    this.gestureBound = true;

    const unlockAndPlay = () => {
      try {
        if (scene.sound.locked) scene.sound.unlock();
        if (this.activeMusic && !this.activeMusic.isPlaying) {
          this.activeMusic.play();
        }
      } catch {
        // ignore audio context unlock errors in headless browsers
      }
    };

    scene.input.keyboard?.on('keydown', unlockAndPlay);
    scene.input.on('pointerdown', unlockAndPlay);
  }

  playSfx(scene: Phaser.Scene, key: string, opts: { rate?: number; volume?: number } = {}): void {
    if (this.settings.muted || this.settings.sfxVolume <= 0) return;
    try {
      if (!scene.cache.audio.exists(key)) return;
      const vol = (opts.volume ?? 1) * this.settings.sfxVolume;
      scene.sound.play(key, { volume: vol, rate: opts.rate ?? 1 });
    } catch {
      // Missing or unsupported audio never crashes gameplay.
    }
  }

  playMusic(scene: Phaser.Scene, key: string): void {
    try {
      if (this.activeMusicKey === key && this.activeMusic?.isPlaying) return;

      if (this.activeMusic) {
        this.activeMusic.stop();
        this.activeMusic.destroy();
        this.activeMusic = undefined;
        this.activeMusicKey = '';
      }

      if (!scene.cache.audio.exists(key)) return;
      this.activeMusicKey = key;
      const music = scene.sound.add(key, {
        loop: true,
        volume: this.settings.musicVolume,
      });
      this.activeMusic = music;
      if (!scene.sound.locked) {
        music.play();
      }
    } catch {
      // Safe silent fallback
    }
  }

  duckMusic(ducked: boolean): void {
    if (!this.activeMusic || !('setVolume' in this.activeMusic)) return;
    const base = this.settings.musicVolume;
    (this.activeMusic as Phaser.Sound.WebAudioSound).setVolume(ducked ? base * 0.3 : base);
  }

  toggleMute(scene?: Phaser.Scene): boolean {
    this.settings.muted = !this.settings.muted;
    if (scene) scene.sound.mute = this.settings.muted;
    saveSettings(this.settings);
    bus.emit('audio:changed', { ...this.settings });
    return this.settings.muted;
  }

  setSfxVolume(value: number): void {
    this.settings.sfxVolume = Phaser.Math.Clamp(Math.round(value * 20) / 20, 0, 1);
    saveSettings(this.settings);
    bus.emit('audio:changed', { ...this.settings });
  }

  setMusicVolume(value: number): void {
    this.settings.musicVolume = Phaser.Math.Clamp(Math.round(value * 20) / 20, 0, 1);
    this.syncMusicVolume();
    saveSettings(this.settings);
    bus.emit('audio:changed', { ...this.settings });
  }

  private syncMusicVolume(): void {
    if (this.activeMusic && 'setVolume' in this.activeMusic) {
      (this.activeMusic as Phaser.Sound.WebAudioSound).setVolume(this.settings.musicVolume);
    }
  }
}

export const audio = new AudioManager();
