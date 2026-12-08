/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const BGM_START_OFFSET_SECONDS = 30;
export const DEFAULT_BRIGHTNESS = 1.0;
export const MIN_BRIGHTNESS = 0.55;
export const MAX_BRIGHTNESS = 1.75;

const AUDIO_PATHS = {
  bgm: '/assets/sound/backsound/backsound-horor.mp3',
  correct: '/assets/sound/sfx/correct.mp3',
  incorrect: '/assets/sound/sfx/incorrect.mp3',
  jumpscare: '/assets/sound/sfx/jumpscare.mp3',
  robotWalk: '/assets/sound/sfx/robot-walk.mp3',
} as const;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private lastStepTime: number = 0;

  // Independent Music (BGM) & SFX Volume controls (0.0 to 1.0)
  private musicVolume: number = 0.45;
  private sfxVolume: number = 0.75;

  // Fallback low drone (if browser restricts MP3 load in offline tests)
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;

  // Alarm oscillator for chase tension
  private alarmOsc: OscillatorNode | null = null;
  private alarmLfo: OscillatorNode | null = null;
  private alarmGain: GainNode | null = null;

  // HTML5 MP3 Audio tracks
  private bgmAudio: HTMLAudioElement | null = null;
  private shouldPlayBgm: boolean = false;
  private bgmResumeBound: boolean = false;

  private robotWalkAudio: HTMLAudioElement | null = null;
  private sfxCache: Partial<Record<'correct' | 'incorrect' | 'jumpscare', HTMLAudioElement>> = {};

  private initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getEffectiveMusicVol(): number {
    if (this.isMuted) return 0;
    return Math.max(0, Math.min(1, this.musicVolume));
  }

  private getEffectiveSfxVol(base: number): number {
    if (this.isMuted) return 0;
    return Math.max(0.0001, base * Math.max(0, Math.min(1, this.sfxVolume)));
  }

  private canPlaySfx(): boolean {
    return !this.isMuted && this.sfxVolume > 0.01;
  }

  public setMusicVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.musicVolume = clamped;
    const eff = this.getEffectiveMusicVol();

    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setValueAtTime(eff * 0.08, this.ctx.currentTime);
    }
    if (this.bgmAudio) {
      if (eff <= 0.005) {
        this.bgmAudio.volume = 0;
        if (!this.bgmAudio.paused) this.bgmAudio.pause();
      } else {
        if (this.bgmAudio.currentTime >= BGM_START_OFFSET_SECONDS - 0.15) {
          this.bgmAudio.volume = eff;
        }
        if (this.shouldPlayBgm && this.bgmAudio.paused) {
          this.playBgmFromSafeOffset();
        }
      }
    }
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setSfxVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.sfxVolume = clamped;

    if (this.alarmGain && this.ctx) {
      this.alarmGain.gain.setValueAtTime(
        this.canPlaySfx() ? 0.11 * clamped : 0,
        this.ctx.currentTime
      );
    }
    if (!this.canPlaySfx()) {
      this.stopRobotWalk();
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (this.bgmAudio) return this.bgmAudio;

    const audio = new Audio(AUDIO_PATHS.bgm);
    audio.preload = 'auto';
    // Loop handled manually so replay starts at 30s and skips the 0-30s watermark!
    audio.loop = false;
    audio.volume = 0;

    audio.addEventListener('loadedmetadata', () => {
      if (audio.currentTime < BGM_START_OFFSET_SECONDS) {
        try {
          audio.currentTime = BGM_START_OFFSET_SECONDS;
        } catch {}
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (audio.currentTime < BGM_START_OFFSET_SECONDS - 0.15) {
        // Strictly mute and skip past 0-30s watermark segment
        audio.volume = 0;
        try {
          audio.currentTime = BGM_START_OFFSET_SECONDS;
        } catch {}
      } else {
        audio.volume = this.shouldPlayBgm ? this.getEffectiveMusicVol() : 0;
      }
    });

    audio.addEventListener('seeked', () => {
      if (audio.currentTime >= BGM_START_OFFSET_SECONDS - 0.15) {
        audio.volume = this.shouldPlayBgm ? this.getEffectiveMusicVol() : 0;
      }
    });

    audio.addEventListener('ended', () => {
      const eff = this.getEffectiveMusicVol();
      if (!this.shouldPlayBgm || eff <= 0.005) return;
      try {
        audio.currentTime = BGM_START_OFFSET_SECONDS;
        audio.volume = eff;
        audio.play().catch(() => {});
      } catch {}
    });

    audio.addEventListener('error', () => {
      if (this.shouldPlayBgm) {
        this.startFallbackAmbience();
      }
    });

    if (!this.bgmResumeBound && typeof window !== 'undefined') {
      this.bgmResumeBound = true;
      const resumeIfNeeded = () => {
        if (
          this.shouldPlayBgm &&
          this.getEffectiveMusicVol() > 0.005 &&
          this.bgmAudio &&
          this.bgmAudio.paused
        ) {
          this.playBgmFromSafeOffset();
        }
      };
      window.addEventListener('pointerdown', resumeIfNeeded, { passive: true });
      window.addEventListener('keydown', resumeIfNeeded, { passive: true });
    }

    this.bgmAudio = audio;
    return audio;
  }

  private playBgmFromSafeOffset() {
    const audio = this.ensureBgmAudio();
    if (!audio) return;

    const eff = this.getEffectiveMusicVol();
    if (eff <= 0.005) return;

    const trySeekAndPlay = () => {
      const currentEff = this.getEffectiveMusicVol();
      if (!this.shouldPlayBgm || currentEff <= 0.005) return;
      try {
        if (audio.currentTime < BGM_START_OFFSET_SECONDS) {
          audio.volume = 0;
          audio.currentTime = BGM_START_OFFSET_SECONDS;
        } else {
          audio.volume = currentEff;
        }
        audio.play().catch(() => {});
      } catch {}
    };

    if (audio.readyState >= 1) {
      trySeekAndPlay();
    } else {
      audio.volume = 0;
      const onReady = () => {
        audio.removeEventListener('loadedmetadata', onReady);
        trySeekAndPlay();
      };
      audio.addEventListener('loadedmetadata', onReady);
      audio.load();
    }
  }

  private ensureSfxAudio(key: 'correct' | 'incorrect' | 'jumpscare'): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.sfxCache[key]) {
      const audio = new Audio(AUDIO_PATHS[key]);
      audio.preload = 'auto';
      this.sfxCache[key] = audio;
    }
    return this.sfxCache[key] || null;
  }

  private playMp3OneShot(
    key: 'correct' | 'incorrect' | 'jumpscare',
    baseVolume: number,
    fallbackFn?: () => void
  ) {
    if (!this.canPlaySfx()) return;
    const vol = Math.min(1, baseVolume * this.sfxVolume);
    const base = this.ensureSfxAudio(key);
    if (!base) {
      fallbackFn?.();
      return;
    }
    try {
      const player = base.paused ? base : (base.cloneNode(true) as HTMLAudioElement);
      player.currentTime = 0;
      player.volume = vol;
      const p = player.play();
      if (p !== undefined) {
        p.catch(() => fallbackFn?.());
      }
    } catch {
      fallbackFn?.();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setValueAtTime(this.getEffectiveMusicVol() * 0.08, this.ctx.currentTime);
    }
    if (this.alarmGain && this.ctx) {
      this.alarmGain.gain.setValueAtTime(
        this.canPlaySfx() ? 0.11 * this.sfxVolume : 0,
        this.ctx.currentTime
      );
    }
    if (this.bgmAudio) {
      if (muted || this.musicVolume <= 0.005) {
        this.bgmAudio.volume = 0;
        this.bgmAudio.pause();
      } else if (this.shouldPlayBgm) {
        this.playBgmFromSafeOffset();
      }
    }
    if (muted) {
      this.stopRobotWalk();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /** Starts the horror backsound starting strictly from 00:30 (skipping watermark). */
  public startAmbience() {
    this.shouldPlayBgm = true;
    if (this.getEffectiveMusicVol() <= 0.005) return;
    this.initContext();
    this.playBgmFromSafeOffset();
  }

  private startFallbackAmbience() {
    const eff = this.getEffectiveMusicVol();
    if (eff <= 0.005) return;
    this.initContext();
    if (!this.ctx || this.ambientGain) return;

    try {
      const t = this.ctx.currentTime;
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(eff * 0.08, t);

      this.ambientOsc1 = this.ctx.createOscillator();
      this.ambientOsc1.type = 'sine';
      this.ambientOsc1.frequency.setValueAtTime(55, t);

      this.ambientOsc2 = this.ctx.createOscillator();
      this.ambientOsc2.type = 'triangle';
      this.ambientOsc2.frequency.setValueAtTime(110, t);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, t);

      this.ambientOsc1.connect(filter);
      this.ambientOsc2.connect(filter);
      filter.connect(this.ambientGain);
      this.ambientGain.connect(this.ctx.destination);

      this.ambientOsc1.start();
      this.ambientOsc2.start();
    } catch {}
  }

  public stopAmbience() {
    this.shouldPlayBgm = false;
    if (this.bgmAudio) {
      try {
        this.bgmAudio.pause();
        this.bgmAudio.volume = 0;
        if (this.bgmAudio.readyState >= 1) {
          this.bgmAudio.currentTime = BGM_START_OFFSET_SECONDS;
        }
      } catch {}
    }
    this.stopRobotWalk();
    try {
      this.ambientOsc1?.stop();
      this.ambientOsc2?.stop();
      this.ambientOsc1?.disconnect();
      this.ambientOsc2?.disconnect();
      this.ambientGain?.disconnect();
    } catch {}
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientGain = null;
  }

  /** Controls looping metallic footsteps for the Robot Supervisor scaled by distance and sfxVolume. */
  public updateRobotWalk(active: boolean, distance: number) {
    if (!active || !this.canPlaySfx() || distance > 34) {
      if (this.robotWalkAudio && !this.robotWalkAudio.paused) {
        this.robotWalkAudio.pause();
      }
      return;
    }

    if (typeof Audio === 'undefined') return;
    if (!this.robotWalkAudio) {
      this.robotWalkAudio = new Audio(AUDIO_PATHS.robotWalk);
      this.robotWalkAudio.preload = 'auto';
      this.robotWalkAudio.loop = true;
    }

    const normalized = Math.max(0, Math.min(1, 1 - distance / 34));
    const baseVol = 0.05 + normalized * normalized * 0.55;
    this.robotWalkAudio.volume = Math.min(0.8, baseVol * this.sfxVolume);

    if (this.robotWalkAudio.paused) {
      this.robotWalkAudio.play().catch(() => {});
    }
  }

  public stopRobotWalk() {
    if (this.robotWalkAudio) {
      try {
        this.robotWalkAudio.pause();
        this.robotWalkAudio.currentTime = 0;
      } catch {}
    }
  }

  public playJumpscare() {
    this.playMp3OneShot('jumpscare', 0.72);
  }

  public playFootstep() {
    if (!this.canPlaySfx()) return;
    const now = Date.now();
    if (now - this.lastStepTime < 340) return;
    this.lastStepTime = now;

    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(85, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.08);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.09), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playClockTick() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.03);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.05), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playInteract() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.1);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.14), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playCorrect() {
    this.playMp3OneShot('correct', 0.72, () => this.playCorrectFallback());
  }

  private playCorrectFallback() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [
      { freq: 659.25, time: 0, dur: 0.15 },
      { freq: 987.77, time: 0.14, dur: 0.35 },
    ].forEach((n) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t + n.time);
      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.2), t + n.time);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.time + n.dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + n.time);
      osc.stop(t + n.time + n.dur);
    });
  }

  public playWrong() {
    this.playMp3OneShot('incorrect', 0.72, () => this.playWrongFallback());
  }

  private playWrongFallback() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.25);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.18), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.26);
  }

  public playKeyPickup() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);

      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.22), t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.26);
    });
  }

  public playRevive() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.07);
      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.2), t + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.3);
    });
  }

  public playFloorTransition() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.09);
      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.18), t + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.09);
      osc.stop(t + idx * 0.09 + 0.38);
    });
  }

  public playToastAlert() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, t + offset);
      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.09), t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.11);
    });
  }

  public playGateUnlocked() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.4);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.28), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playDoorLocked() {
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.setValueAtTime(110, t + 0.08);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.2), t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  public setRobotAlarm(active: boolean) {
    if (!active || !this.canPlaySfx()) {
      if (this.alarmOsc) {
        try {
          this.alarmOsc.stop();
          this.alarmOsc.disconnect();
          this.alarmLfo?.stop();
          this.alarmLfo?.disconnect();
          this.alarmGain?.disconnect();
        } catch {}
        this.alarmOsc = null;
        this.alarmLfo = null;
        this.alarmGain = null;
      }
      return;
    }

    if (this.alarmOsc) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const t = this.ctx.currentTime;
      this.alarmGain = this.ctx.createGain();
      this.alarmGain.gain.setValueAtTime(0.11 * this.sfxVolume, t);

      this.alarmOsc = this.ctx.createOscillator();
      this.alarmOsc.type = 'sawtooth';

      this.alarmLfo = this.ctx.createOscillator();
      this.alarmLfo.frequency.setValueAtTime(4, t);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(180, t);

      this.alarmOsc.frequency.setValueAtTime(660, t);
      this.alarmLfo.connect(lfoGain);
      lfoGain.connect(this.alarmOsc.frequency);

      this.alarmOsc.connect(this.alarmGain);
      this.alarmGain.connect(this.ctx.destination);

      this.alarmOsc.start(t);
      this.alarmLfo.start(t);
    } catch {}
  }

  public playGameOver() {
    this.setRobotAlarm(false);
    this.stopAmbience();
    if (!this.canPlaySfx()) return;
    this.playJumpscare();

    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 1.2);

    gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.32), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 1.25);
  }

  public playVictory() {
    this.setRobotAlarm(false);
    this.stopAmbience();
    if (!this.canPlaySfx()) return;
    this.initContext();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const melody = [
      { f: 523.25, time: 0, dur: 0.2 },
      { f: 659.25, time: 0.2, dur: 0.2 },
      { f: 783.99, time: 0.4, dur: 0.2 },
      { f: 1046.5, time: 0.6, dur: 0.5 },
      { f: 880.0, time: 1.1, dur: 0.2 },
      { f: 1046.5, time: 1.3, dur: 0.8 },
    ];

    melody.forEach((n) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, t + n.time);

      gain.gain.setValueAtTime(this.getEffectiveSfxVol(0.28), t + n.time);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.time + n.dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t + n.time);
      osc.stop(t + n.time + n.dur);
    });
  }
}

export const sound = new SoundEngine();
