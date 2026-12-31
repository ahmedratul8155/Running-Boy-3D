/**
 * Procedural Web Audio Engine for Running Boy
 * Zero-dependency synthesizer for crisp SFX and slow, relaxing Lo-Fi background music
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private musicStep: number = 0;
  private isMusicPlaying: boolean = false;
  private isSkyMode: boolean = false;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      // Warm low-pass filter for Lo-Fi music warmth
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.setValueAtTime(1050, this.ctx.currentTime);
      this.musicFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime, 0.05);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playJump(isSneakers = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isSneakers ? 'triangle' : 'sine';
    const startFreq = isSneakers ? 180 : 220;
    const endFreq = isSneakers ? 560 : 420;

    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.17);

    gain.gain.setValueAtTime(isSneakers ? 0.3 : 0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isSneakers ? 0.28 : 0.19));

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + (isSneakers ? 0.29 : 0.2));
  }

  public playSlide() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.2);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.23);
  }

  public playLaneSwitch() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.07);

    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playCoin() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(987.77, t); // B5
    osc2.frequency.setValueAtTime(1318.51, t + 0.055); // E6

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc1.stop(t + 0.065);
    osc2.start(t + 0.055);
    osc2.stop(t + 0.2);
  }

  public playPowerup() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startT = t + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startT);

      gain.gain.setValueAtTime(0.16, startT);
      gain.gain.exponentialRampToValueAtTime(0.001, startT + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(startT);
      osc.stop(startT + 0.19);
    });
  }

  public playHoverboardStart() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.22);

    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.27);
  }

  public playHoverboardBreak() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.28);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.33);
  }

  /**
   * Sky / Jetpack mode: NO harsh engine/thruster roar.
   * Smoothly transitions the Lo-Fi filter into a calm, airy sky atmosphere.
   */
  public startJetpackLoop() {
    this.initContext();
    this.isSkyMode = true;
    if (this.ctx && this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(720, this.ctx.currentTime, 0.35);
    }
  }

  public stopJetpackLoop() {
    this.isSkyMode = false;
    if (this.ctx && this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(1050, this.ctx.currentTime, 0.35);
    }
  }

  public playCrash() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.32);

    gain.gain.setValueAtTime(0.36, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.38);
  }

  public playGameOver() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const chords = [392, 349.23, 329.63, 261.63];
    chords.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startT = t + idx * 0.2;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startT);

      gain.gain.setValueAtTime(0.18, startT);
      gain.gain.exponentialRampToValueAtTime(0.001, startT + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(startT);
      osc.stop(startT + 0.42);
    });
  }

  private playLofiChord(freqs: number[], duration: number, volume: number) {
    if (!this.ctx || !this.musicFilter) return;
    const t = this.ctx.currentTime;

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.musicFilter) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      // Slight tape wobble detune for authentic warm lo-fi texture
      osc.frequency.setValueAtTime(f * (1 + (idx % 2 === 0 ? 0.0015 : -0.0015)), t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      osc.connect(gain);
      gain.connect(this.musicFilter);

      osc.start(t);
      osc.stop(t + duration + 0.05);
    });
  }

  public startMusic() {
    if (this.isMusicPlaying) return;
    this.initContext();
    this.isMusicPlaying = true;
    this.musicStep = 0;

    // Warm chill Lo-Fi progression: Fmaj7 -> Em7 -> Dm7 -> Cmaj7 (~72 BPM)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ];

    // Gentle Rhodes melody notes (pentatonic chill)
    const lofiMelody = [
      523.25, 0, 659.25, 587.33,
      493.88, 0, 392.0, 440.0,
      523.25, 0, 440.0, 392.0,
      329.63, 392.0, 0, 493.88,
    ];

    // Slow 420ms steps (~71 BPM eighth-beat lo-fi feel)
    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicFilter || this.isMuted || !this.isMusicPlaying) return;

      const t = this.ctx.currentTime;
      const stepInBar = this.musicStep % 8;
      const chordIdx = Math.floor(this.musicStep / 8) % chords.length;
      const chord = chords[chordIdx];

      // 1. Warm Rhodes Pad Chord on beat 0 & soft echo on beat 4
      if (stepInBar === 0) {
        this.playLofiChord(chord, 2.9, this.isSkyMode ? 0.075 : 0.06);
      } else if (stepInBar === 4) {
        this.playLofiChord(chord.slice(1), 1.4, this.isSkyMode ? 0.045 : 0.032);
      }

      // 2. Soft Sub-Bass note (sine wave)
      if (stepInBar === 0 || stepInBar === 5) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(chord[0] * 0.5, t);
        bGain.gain.setValueAtTime(0.001, t);
        bGain.gain.linearRampToValueAtTime(this.isSkyMode ? 0.09 : 0.12, t + 0.04);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        bOsc.connect(bGain);
        bGain.connect(this.musicFilter);
        bOsc.start(t);
        bOsc.stop(t + 0.7);
      }

      // 3. Very soft lo-fi kick on beats 0 & 4 (muted in sky for pure peaceful float)
      if (!this.isSkyMode && (stepInBar === 0 || stepInBar === 4)) {
        const kOsc = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(105, t);
        kOsc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        kGain.gain.setValueAtTime(0.14, t);
        kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        kOsc.connect(kGain);
        kGain.connect(this.musicFilter);
        kOsc.start(t);
        kOsc.stop(t + 0.18);
      }

      // 4. Gentle Rhodes-style bell pluck melody
      const melFreq = lofiMelody[this.musicStep % lofiMelody.length];
      if (melFreq > 0) {
        const mOsc = this.ctx.createOscillator();
        const mGain = this.ctx.createGain();
        mOsc.type = 'sine';
        mOsc.frequency.setValueAtTime(this.isSkyMode ? melFreq : melFreq, t);
        mGain.gain.setValueAtTime(0.001, t);
        mGain.gain.linearRampToValueAtTime(this.isSkyMode ? 0.065 : 0.048, t + 0.025);
        mGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
        mOsc.connect(mGain);
        mGain.connect(this.musicFilter);
        mOsc.start(t);
        mOsc.stop(t + 0.8);
      }

      this.musicStep++;
    }, 420);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    this.isSkyMode = false;
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const sound = new SoundEngine();
