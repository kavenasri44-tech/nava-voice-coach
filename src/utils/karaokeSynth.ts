import { KaraokeTrack } from '../data/karaokeCatalog';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class KaraokeBandSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbInput: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private stepCount = 0;
  private isPlayingFlag = false;

  private track: KaraokeTrack;
  private bpm: number;
  private transpose: number;
  private guideMelodyEnabled: boolean;
  private musicVolume: number;

  private onStepUpdate?: (info: {
    barIndex: number;
    beatInBar: number;
    beatsPerBar: number;
    totalBars: number;
  }) => void;

  constructor(
    track: KaraokeTrack,
    options: {
      bpm: number;
      transpose: number;
      guideMelodyEnabled: boolean;
      musicVolume: number;
      onStepUpdate?: (info: {
        barIndex: number;
        beatInBar: number;
        beatsPerBar: number;
        totalBars: number;
      }) => void;
    }
  ) {
    this.track = track;
    this.bpm = options.bpm;
    this.transpose = options.transpose;
    this.guideMelodyEnabled = options.guideMelodyEnabled;
    this.musicVolume = options.musicVolume;
    this.onStepUpdate = options.onStepUpdate;
  }

  public updateSettings(opts: {
    bpm?: number;
    transpose?: number;
    guideMelodyEnabled?: boolean;
    musicVolume?: number;
  }) {
    const bpmChanged = typeof opts.bpm === 'number' && opts.bpm !== this.bpm;
    if (typeof opts.bpm === 'number') this.bpm = opts.bpm;
    if (typeof opts.transpose === 'number') this.transpose = opts.transpose;
    if (typeof opts.guideMelodyEnabled === 'number' || typeof opts.guideMelodyEnabled === 'boolean') {
      this.guideMelodyEnabled = Boolean(opts.guideMelodyEnabled);
    }
    if (typeof opts.musicVolume === 'number') {
      this.musicVolume = opts.musicVolume;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(Math.max(0.02, this.musicVolume * 0.55), this.ctx.currentTime, 0.06);
      }
    }
    if (bpmChanged && this.isPlayingFlag) {
      this.restartTimerOnly();
    }
  }

  private ensureAudioGraph(): AudioContext | null {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.masterGain) {
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(3.5, this.ctx.currentTime);

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(Math.max(0.02, this.musicVolume * 0.55), this.ctx.currentTime);

      // Warm studio stereo-style delay feedback loop
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.setValueAtTime(0.24, this.ctx.currentTime);
      const fbFilter = this.ctx.createBiquadFilter();
      fbFilter.type = 'lowpass';
      fbFilter.frequency.setValueAtTime(1600, this.ctx.currentTime);
      const fbGain = this.ctx.createGain();
      fbGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      const reverbReturn = this.ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.28, this.ctx.currentTime);

      const revSend = this.ctx.createGain();
      revSend.gain.setValueAtTime(1, this.ctx.currentTime);
      revSend.connect(delay);
      delay.connect(fbFilter);
      fbFilter.connect(fbGain);
      fbGain.connect(delay);
      fbFilter.connect(reverbReturn);
      reverbReturn.connect(compressor);

      compressor.connect(master);
      master.connect(this.ctx.destination);

      this.masterGain = master;
      this.reverbInput = revSend;
    }

    return this.ctx;
  }

  private getSubdivisionsPerBar(): { subPerBeat: number; beatsPerBar: number } {
    if (this.track.meter === '6/8') return { subPerBeat: 2, beatsPerBar: 3 }; // 6 eighth-notes per bar
    if (this.track.meter === '3/4') return { subPerBeat: 2, beatsPerBar: 3 }; // 6 eighth-notes waltz
    return { subPerBeat: 2, beatsPerBar: 4 }; // 8 eighth-notes per bar in 4/4
  }

  private playKick(ctx: AudioContext, now: number, gainAmt: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(gainAmt, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  private playSnareOrTombak(ctx: AudioContext, now: number, isSnap: boolean) {
    if (!this.masterGain) return;
    // Percussive body
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isSnap ? 240 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);

    // Filtered white-noise brush/snap
    const bufLen = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(isSnap ? 2600 : 1900, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
  }

  private playHiHat(ctx: AudioContext, now: number, level = 0.045) {
    if (!this.masterGain) return;
    const bufLen = Math.floor(ctx.sampleRate * 0.035);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  private playBassNote(ctx: AudioContext, now: number, midi: number, dur: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi - 12), now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playChordTriad(ctx: AudioContext, now: number, midiNotes: number[], dur: number) {
    if (!this.masterGain || !this.reverbInput) return;
    const tone = this.track.instrumentTone;
    midiNotes.forEach((m) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = tone === 'strings' || tone === 'brass' ? 'sawtooth' : tone === 'tar' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(m), now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(tone === 'brass' ? 1400 : tone === 'strings' ? 1100 : 1500, now);

      const peak = tone === 'strings' ? 0.055 : 0.085;
      const attack = tone === 'strings' ? 0.14 : 0.02;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + attack);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      g.connect(this.reverbInput!);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }

  private playLeadGuideNote(ctx: AudioContext, now: number, midi: number, dur: number) {
    if (!this.guideMelodyEnabled || !this.masterGain || !this.reverbInput) return;
    const osc = ctx.createOscillator();
    const oscOct = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    // Expressive flute / santur-like guide lead
    osc.type = this.track.instrumentTone === 'tar' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), now);

    oscOct.type = 'triangle';
    oscOct.frequency.setValueAtTime(midiToFreq(midi + 12), now);

    const gOct = ctx.createGain();
    gOct.gain.setValueAtTime(0.22, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    oscOct.connect(gOct);
    gOct.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    g.connect(this.reverbInput);

    osc.start(now);
    oscOct.start(now);
    osc.stop(now + dur + 0.03);
    oscOct.stop(now + dur + 0.03);
  }

  private tickStep() {
    if (!this.isPlayingFlag) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    const now = ctx.currentTime;
    const { subPerBeat, beatsPerBar } = this.getSubdivisionsPerBar();
    const stepsPerBar = subPerBeat * beatsPerBar;
    const stepDurSec = 60 / this.bpm / subPerBeat;

    const barIndex = Math.floor(this.stepCount / stepsPerBar);
    const stepInBar = this.stepCount % stepsPerBar;
    const beatInBar = Math.floor(stepInBar / subPerBeat);
    const isOnBeat = stepInBar % subPerBeat === 0;

    const chordOffsets = this.track.chords[barIndex % this.track.chords.length];
    const chordRootMidi = this.track.rootMidi + this.transpose + chordOffsets[0];
    const chordMidis = chordOffsets.map((off) => this.track.rootMidi + this.transpose + off);

    // 1. Drums & Bass patterned by meter
    if (this.track.meter === '6/8') {
      // Steps per bar = 6 (0,1,2 | 3,4,5)
      if (stepInBar === 0) {
        this.playKick(ctx, now, 0.36);
        this.playBassNote(ctx, now, chordRootMidi, stepDurSec * 2.5);
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 5.2);
      } else if (stepInBar === 3) {
        this.playSnareOrTombak(ctx, now, true);
        this.playBassNote(ctx, now, chordRootMidi + 7, stepDurSec * 2.2);
      } else {
        this.playHiHat(ctx, now, stepInBar === 2 || stepInBar === 5 ? 0.06 : 0.03);
      }
      if (stepInBar === 2 || stepInBar === 5) {
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 0.9);
      }
    } else if (this.track.meter === '3/4') {
      // Waltz 6 steps per bar: Bass on 0, light chord on 2 & 4
      if (stepInBar === 0) {
        this.playKick(ctx, now, 0.28);
        this.playBassNote(ctx, now, chordRootMidi, stepDurSec * 2);
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 2.5);
      } else if (stepInBar === 2 || stepInBar === 4) {
        this.playHiHat(ctx, now, 0.045);
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 1.4);
      }
    } else {
      // 4/4 meter (8 eighth-notes per bar)
      if (stepInBar === 0) {
        this.playKick(ctx, now, 0.38);
        this.playBassNote(ctx, now, chordRootMidi, stepDurSec * 1.8);
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 3.8);
      } else if (stepInBar === 4) {
        this.playSnareOrTombak(ctx, now, false);
        this.playBassNote(ctx, now, chordRootMidi + 7, stepDurSec * 1.8);
        this.playChordTriad(ctx, now, chordMidis, stepDurSec * 3.5);
      } else if (stepInBar === 2 || stepInBar === 6) {
        this.playKick(ctx, now, 0.2);
        this.playBassNote(ctx, now, chordRootMidi, stepDurSec * 1.1);
      }
      if (isOnBeat || stepInBar % 2 === 1) {
        this.playHiHat(ctx, now, isOnBeat ? 0.05 : 0.025);
      }
    }

    // 2. Guide Melody Note
    const melStep = this.track.melodySteps[this.stepCount % this.track.melodySteps.length];
    if (typeof melStep === 'number') {
      const leadMidi = this.track.rootMidi + this.transpose + melStep + 12;
      this.playLeadGuideNote(ctx, now, leadMidi, stepDurSec * 1.7);
    }

    // 3. Notify UI
    if (this.onStepUpdate) {
      const totalBars = this.track.lyrics.reduce((acc, l) => acc + l.bars, 0) || 8;
      this.onStepUpdate({
        barIndex,
        beatInBar,
        beatsPerBar,
        totalBars,
      });
    }

    this.stepCount += 1;
  }

  private restartTimerOnly() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const { subPerBeat } = this.getSubdivisionsPerBar();
    const stepMs = Math.max(120, Math.round((60 / this.bpm / subPerBeat) * 1000));
    this.timer = setInterval(() => this.tickStep(), stepMs);
  }

  public start() {
    this.stop();
    this.ensureAudioGraph();
    this.stepCount = 0;
    this.isPlayingFlag = true;
    this.tickStep();
    this.restartTimerOnly();
  }

  public stop() {
    this.isPlayingFlag = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public destroy() {
    this.stop();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.reverbInput = null;
  }
}
