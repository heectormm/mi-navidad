/**
 * Procedural Web Audio API Christmas sound engine.
 * Synthesizes a lively Jingle Bells arrangement with celesta/music-box melody,
 * warm harmonic pads, bouncing bass, and rhythmic sleigh bells (cascabeles),
 * plus ignition chimes and realistic firework launch/burst/crackle effects.
 */

type NoteEvent = [midi: number, durationBeats: number];

const TEMPO_BPM = 152;
const BEAT_SEC = 60 / TEMPO_BPM;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// G Major Jingle Bells: Chorus (16 bars of 4 beats = 64 beats)
const CHORUS_MELODY: NoteEvent[] = [
  // Jin-gle bells, jin-gle bells
  [71, 1], [71, 1], [71, 2],
  [71, 1], [71, 1], [71, 2],
  // jin-gle all the way!
  [71, 1], [74, 1], [67, 1.5], [69, 0.5],
  [71, 4],
  // Oh what fun it is to ride
  [72, 1], [72, 1], [72, 1.5], [72, 0.5],
  [72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5],
  // in a one-horse o-pen sleigh!
  [71, 1], [69, 1], [69, 1], [71, 1],
  [69, 2], [74, 2],
  // Jin-gle bells, jin-gle bells
  [71, 1], [71, 1], [71, 2],
  [71, 1], [71, 1], [71, 2],
  // jin-gle all the way!
  [71, 1], [74, 1], [67, 1.5], [69, 0.5],
  [71, 4],
  // Oh what fun it is to ride
  [72, 1], [72, 1], [72, 1.5], [72, 0.5],
  [72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5],
  // in a one-horse o-pen sleigh!
  [74, 1], [74, 1], [72, 1], [69, 1],
  [67, 4],
];

// Verse (16 bars of 4 beats = 64 beats)
const VERSE_MELODY: NoteEvent[] = [
  // Dash-ing through the snow
  [62, 1], [71, 1], [69, 1], [67, 1],
  [62, 3], [62, 0.5], [62, 0.5],
  // in a one-horse o-pen sleigh
  [62, 1], [71, 1], [69, 1], [67, 1],
  [64, 4],
  // o'er the fields we go
  [64, 1], [72, 1], [71, 1], [69, 1],
  [66, 4],
  // laugh-ing all the way
  [74, 1], [74, 1], [72, 1], [69, 1],
  [71, 4],
  // Bells on bob-tails ring
  [62, 1], [71, 1], [69, 1], [67, 1],
  [62, 4],
  // mak-ing spir-its bright
  [62, 1], [71, 1], [69, 1], [67, 1],
  [64, 3], [64, 1],
  // what fun it is to ride and sing
  [64, 1], [72, 1], [71, 1], [69, 1],
  [74, 1], [74, 1], [74, 1], [74, 1],
  // a sleigh-ing song to-night!
  [76, 1], [74, 1], [72, 1], [69, 1],
  [67, 4],
];

// Chord progression per bar (4 beats each) matching Chorus + Verse
const CHORUS_CHORDS: number[][] = [
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [48, 52, 55], // C
  [55, 59, 62], // G
  [57, 61, 64], // A7 color -> D next
  [50, 54, 57], // D
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [48, 52, 55], // C
  [55, 59, 62], // G
  [50, 54, 57], // D7
  [55, 59, 62], // G
];

const VERSE_CHORDS: number[][] = [
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [48, 52, 55], // C
  [48, 52, 55], // C
  [50, 54, 57], // D
  [50, 54, 57], // D
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [55, 59, 62], // G
  [48, 52, 55], // C
  [48, 52, 55], // C
  [50, 54, 57], // D
  [50, 54, 57], // D7
  [55, 59, 62], // G
];

interface ScheduledMelodyNote {
  beatOffset: number;
  midi: number;
  durationBeats: number;
}

const FULL_MELODY: ScheduledMelodyNote[] = [];
const FULL_CHORDS: number[][] = [...CHORUS_CHORDS, ...VERSE_CHORDS];
let cursorBeat = 0;
for (const [midi, dur] of [...CHORUS_MELODY, ...VERSE_MELODY]) {
  FULL_MELODY.push({ beatOffset: cursorBeat, midi, durationBeats: dur });
  cursorBeat += dur;
}
const TOTAL_LOOP_BEATS = cursorBeat; // 128 beats

export class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicPlaying = false;
  private schedulerId: number | null = null;
  private nextBeatTime = 0;
  private currentBeat = 0;
  private melodyIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        /* ignore autoplay restriction until user gesture */
      });
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.85, now, 0.04);
      if (!mute && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.currentBeat = 0;
    this.melodyIdx = 0;
    this.nextBeatTime = ctx.currentTime + 0.12;
    this.schedulerId = window.setInterval(() => this.scheduleAhead(), 45);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.musicPlaying) return;
    const lookahead = 0.22;
    while (this.nextBeatTime < this.ctx.currentTime + lookahead) {
      const beatInLoop = this.currentBeat % TOTAL_LOOP_BEATS;
      const t = this.nextBeatTime;

      // Schedule sleigh bells (cascabeles) on every half-beat
      this.playSleighBell(t, beatInLoop % 2 === 0 ? 1.0 : 0.52);
      this.playSleighBell(t + BEAT_SEC * 0.5, beatInLoop % 2 === 1 ? 0.42 : 0.28);

      // Schedule warm oom-pah festive bass + chord chop per bar
      const barIndex = Math.floor(beatInLoop / 4) % FULL_CHORDS.length;
      const beatInBar = beatInLoop % 4;
      const chord = FULL_CHORDS[barIndex];
      if (beatInBar === 0) {
        this.playBass(t, chord[0] - 12, BEAT_SEC * 1.4, 0.22);
        this.playWarmChord(t, chord, BEAT_SEC * 3.6, 0.065);
      } else if (beatInBar === 2) {
        this.playBass(t, chord[2] - 12, BEAT_SEC * 1.2, 0.17);
      } else {
        this.playChordChime(t, chord, BEAT_SEC * 0.35, 0.032);
      }

      // Schedule melody notes occurring on this beat window [beatInLoop, beatInLoop + 1)
      if (beatInLoop === 0) {
        this.melodyIdx = 0;
      }
      while (
        this.melodyIdx < FULL_MELODY.length &&
        FULL_MELODY[this.melodyIdx].beatOffset < beatInLoop + 1
      ) {
        const note = FULL_MELODY[this.melodyIdx];
        const offsetSec = Math.max(0, note.beatOffset - beatInLoop) * BEAT_SEC;
        this.playCelestaNote(
          t + offsetSec,
          note.midi,
          note.durationBeats * BEAT_SEC,
        );
        this.melodyIdx++;
      }

      this.currentBeat += 1;
      this.nextBeatTime += BEAT_SEC;
    }
  }

  private playCelestaNote(time: number, midi: number, durSec: number): void {
    if (!this.ctx || !this.musicGain) return;
    const freq = midiToFreq(midi);

    // Primary sparkling bell body (sine + gentle triangle)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, time);

    const gain = this.ctx.createGain();
    const peak = 0.22;
    const release = Math.min(durSec * 1.15, 0.95);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + release + 0.18);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.09, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.22);

    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.035, time);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0004, time + 0.14);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    osc3.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    const stopAt = time + release + 0.25;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  private playBass(
    time: number,
    midi: number,
    durSec: number,
    level: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const oscWarm = this.ctx.createOscillator();
    oscWarm.type = 'triangle';
    oscWarm.frequency.setValueAtTime(midiToFreq(midi), time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + durSec);

    osc.connect(filter);
    oscWarm.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    oscWarm.start(time);
    osc.stop(time + durSec + 0.08);
    oscWarm.stop(time + durSec + 0.08);
  }

  private playWarmChord(
    time: number,
    notes: number[],
    durSec: number,
    level: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + durSec);

    filter.connect(gain);
    gain.connect(this.musicGain);

    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + durSec + 0.1);
    }
  }

  private playChordChime(
    time: number,
    notes: number[],
    durSec: number,
    level: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);
    gain.connect(this.musicGain);

    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi + 12), time);
      osc.connect(gain);
      osc.start(time);
      osc.stop(time + durSec + 0.05);
    }
  }

  private playSleighBell(time: number, intensity: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;

    // Shaking metallic cascabel burst using high-pass noise + tiny bell pings
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(7600 + Math.random() * 1400, time);
    bp.Q.value = 1.8;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;

    const gain = this.ctx.createGain();
    const peak = 0.075 * intensity;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0004, time + 0.11);

    noise.connect(bp);
    bp.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);

    noise.start(time, Math.random() * 0.8, 0.14);

    // Subtle tiny metallic bell partials
    if (intensity > 0.7) {
      const bellFreqs = [3520, 4698, 5274];
      for (const f of bellFreqs) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 90, time);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.009 * intensity, time);
        bg.gain.exponentialRampToValueAtTime(0.0002, time + 0.09);
        osc.connect(bg);
        bg.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + 0.11);
      }
    }
  }

  /** Soft sparkling chime arpeggio when lighting up the Gothic arches */
  public playLightsOnChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const chord = [67, 71, 74, 79, 83, 86]; // G major sparkle sweep
    chord.forEach((midi, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 1.2);

      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  /** Firework launch whistle */
  public playFireworkLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.48);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.52);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now, Math.random() * 0.5, 0.55);
  }

  /** Firework burst boom + glittering crackle */
  public playFireworkBurst(power = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Low punchy thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(125 + Math.random() * 35, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.28);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.32 * power, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.38);

    // Filtered explosion air burst
    const boomNoise = ctx.createBufferSource();
    boomNoise.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.85);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(0.28 * power, now + 0.014);
    boomGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.92);

    boomNoise.connect(lp);
    lp.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boomNoise.start(now, Math.random() * 0.3, 0.95);

    // Delicate trailing sparkle crackles
    const crackleCount = 6;
    for (let i = 0; i < crackleCount; i++) {
      const ct = now + 0.14 + Math.random() * 0.45;
      const cn = ctx.createBufferSource();
      cn.buffer = this.noiseBuffer;
      const cbp = ctx.createBiquadFilter();
      cbp.type = 'bandpass';
      cbp.frequency.value = 3400 + Math.random() * 3200;
      cbp.Q.value = 2.6;

      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, ct);
      cg.gain.linearRampToValueAtTime(0.045 * power, ct + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0004, ct + 0.045);

      cn.connect(cbp);
      cbp.connect(cg);
      cg.connect(this.sfxGain);
      cn.start(ct, Math.random() * 0.9, 0.06);
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}
