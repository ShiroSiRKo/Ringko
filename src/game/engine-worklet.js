// The installer is serialized for both file URLs and WebView2, so neither
// has to fetch a worklet module from a local path.
function installRingkoEngine() {
class RingkoEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 1350, minValue: 400, maxValue: 12000, automationRate: 'a-rate' },
      { name: 'throttle', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'load', defaultValue: 0.1, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'speed', defaultValue: 0, minValue: 0, maxValue: 120, automationRate: 'k-rate' },
      { name: 'gear', defaultValue: 1, minValue: -1, maxValue: 6, automationRate: 'k-rate' },
      { name: 'gearRatio', defaultValue: 2.5, minValue: 0, maxValue: 5, automationRate: 'k-rate' },
      { name: 'shift', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'boost', defaultValue: 0, minValue: 0, maxValue: 1.5, automationRate: 'k-rate' },
      { name: 'lift', defaultValue: 0, minValue: 0, maxValue: 2, automationRate: 'k-rate' },
      { name: 'blip', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'brake', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'cam', defaultValue: 1, minValue: 0, maxValue: 3, automationRate: 'k-rate' },
      { name: 'envReverb', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'wallL', defaultValue: 30, minValue: 0.4, maxValue: 60, automationRate: 'k-rate' },
      { name: 'wallR', defaultValue: 30, minValue: 0.4, maxValue: 60, automationRate: 'k-rate' },
    ];
  }

  constructor(options) {
    super();
    const cfg = (options && options.processorOptions) || {};
    this.carNo = cfg.carNo || '3';
    this.redline = cfg.redline || 7450;
    this.bank = cfg.bank;
    this.running = true;
    this.port.onmessage = () => { this.running = false; };
    this.rng = 0x51f29a3b;

    this.crankPhase = 0;
    this.lastVarP = -1;
    this.lastVarC = -1;
    this.driftEnv = 1.0;

    this.voices = Array.from({ length: 16 }, () => ({
      pcm: null, pos: 0, amp: 0
    }));
    this.window = Float32Array.from({ length: 1025 }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / 1024));
    this.view = new Float32Array(4);

    this.b0 = 0; this.b1 = 0; this.b2 = 0;

    const isAMG = this.carNo === '3';
    const isPorsche = this.carNo === '911';
    const isVantage = this.carNo === '88';

    // Car-specific acoustic voicing (exhaust formants + intake plenum)
    if (isAMG) {
      this.carPeak1 = this.makeBiquad('peak', 153, .88, 3.9);
      this.collector = this.makeBiquad('bandpass', 465, 1.23);
      this.sidePipe = this.makeBiquad('bandpass', 1175, 1.06);
      this.carPeak2 = this.makeBiquad('peak', 766, .95, -.55);
      this.carPeak3 = this.makeBiquad('peak', 2150, 1.15, 2.2);
      this.amgSubCut = this.makeBiquad('peak', 58, .78, 0);
      this.intF1 = this.makeBiquad('bandpass', 440, 1.75);
      this.intF2 = this.makeBiquad('bandpass', 1580, 1.65);
    } else if (isPorsche) {
      this.carPeak1 = this.makeBiquad('peak', 205, 1.0, 2.6);
      this.carPeak2 = this.makeBiquad('peak', 1760, 0.92, 4.8);
      this.carPeak3 = this.makeBiquad('peak', 3650, 1.25, 3.1);
      this.intF1 = this.makeBiquad('bandpass', 820, 1.85);
      this.intF2 = this.makeBiquad('bandpass', 2280, 2.1);
    } else if (isVantage) {
      // Twin-turbo V8: retain the rising midrange, but move the mix away
      // from the sharp intake/gear overlay toward the low-mid engine body.
      this.carPeak1 = this.makeBiquad('peak', 175, .87, 2.5);
      this.carPeak2 = this.makeBiquad('peak', 643, 1.1, 1.2);
      this.carPeak3 = this.makeBiquad('peak', 1640, 1.0, -2.2);
      this.intF1 = this.makeBiquad('bandpass', 675, 2.15);
      this.intF2 = this.makeBiquad('bandpass', 1570, 1.5);
      this.rightCompressor = this.makeBiquad('bandpass', 3200, 3.8);
      this.shaftAir = 0;
    } else {
      this.carPeak1 = this.makeBiquad('peak', 258, .90, 1.35);
      this.carPeak2 = this.makeBiquad('peak', 915, 1.06, 1.35);
      this.carPeak3 = this.makeBiquad('peak', 1620, 1.1, 1.6);
      this.shaftAir = 0;
      this.chargeDuct = this.makeBiquad('bandpass', 835, 1.32);
      this.liftPressure = 0;
      this.intF1 = this.makeBiquad('bandpass', 520, 1.75);
      this.intF2 = this.makeBiquad('bandpass', 1460, 1.95);
    }

    // Short exhaust-collector / tailpipe waveguide resonator
    this.pipeSize = 512;
    this.pipeMask = 511;
    this.pipeBuf = new Float32Array(this.pipeSize);
    this.pipePos = 0;
    this.pipeLp = 0;
    this.pipeBaseMs = isVantage ? 2.29 : isAMG ? 2.67 : isPorsche ? 1.92 : 3.11;
    this.pipeFb = isVantage ? .165 : isAMG ? 0.25 : isPorsche ? 0.28 : 0.21;
    this.pipePolarity = isAMG ? -1 : 1;

    // Split-band saturation crossover state
    this.satLow = 0;
    this.satLowAlpha = 1 - Math.exp(-2 * Math.PI * 230 / sampleRate);

    // Combustion turbulence breath bandpass (modulated by firing pulses)
    this.turbBase = isVantage ? 1230 : isPorsche ? 1480 : isAMG ? 740 : 940;
    this.edgeBase = isVantage ? 2940 : isPorsche ? 3280 : isAMG ? 2320 : 1720;
    this.cabLpBase = isVantage ? 5400 : isPorsche ? 7100 : isAMG ? 6100 : 5400;
    this.turbF = this.makeBiquad('bandpass', this.turbBase, 0.9);
    this.edgeF = this.makeBiquad('bandpass', this.edgeBase, 0.72);

    this.cabLp = this.makeBiquad('lowpass', this.cabLpBase, 0.7);
    this.extLp = this.makeBiquad('lowpass', 11600, 0.7);
    this.cabBoom = this.makeBiquad('peak', 124, 1.25, 2.8);
    this.cabBox = this.makeBiquad('peak', 340, 1.6, -1.8);
    this.extTail = this.makeBiquad('peak', 96, 1.0, 3.8);
    this.subLp = 0;

    this.accVoice = isAMG || isVantage ? 0 : 1;
    if (this.accVoice) {
      const amount = this.accVoice;
      this.accEq = [
        this.makeBiquad('peak', 300, .95, (isPorsche ? -1.9 : -1.85) * amount),
        this.makeBiquad('peak', 730, .77, (isPorsche ? 6.6 : 5.55) * amount),
        this.makeBiquad('peak', 1680, .89, (isPorsche ? 4.35 : 2.95) * amount),
        this.makeBiquad('peak', 4250, .72, (isPorsche ? 3.45 : -2.25) * amount)
      ];
    }
    const intakeModes = isVantage ? [[1230, 1.5, 3, .84], [2100, 2, 5, .67], [3320, 1.9, 8, .33]] :
      isAMG ? [[1560, 1.35, 3, .85], [2450, 2.0, 5, 1], [3860, 2.65, 8, .68]] :
      isPorsche ? [[1870, 1.5, 4, .83], [2980, 2.1, 7, 1], [4430, 2.75, 10, .72]] :
      [[1380, 1.25, 4, .84], [2310, 1.85, 7, 1], [3470, 2.3, 10, .62]];
    this.intakeModes = intakeModes.map(([hz, q, order, weight]) => ({
      hz, order, weight, filter: this.makeBiquad('bandpass', hz, q)
    }));
    this.ductDelay = this.makeBiquad('bandpass', isPorsche ? 880 : 720, 1.05);
    this.gearEdge = this.makeBiquad('bandpass', 3000, 5.2);

    // Body-relative emitter coordinates for stereo ITD/ILD and early reflections
    const eye = isVantage ? [-.363, .958, .465] : isAMG ? [-.398, .97, .56] : isPorsche ? [-.351, .98, .164] : [-.312, .97, .43];
    const listeners = [[0, 2.58, 7.25], eye, [0, 1.01, -.92], [0, .52, -2.43]];
    this.exhaustSpace = this.makeEmitter(listeners, isVantage ? [-.87, .185, -.68] : isAMG ? [-.70, .43, .85] : [0, .36, 2.02], .78, .16);
    this.intakeSpace = this.makeEmitter(listeners, isPorsche ? [.47, .83, 1.47] : [.28, .79, -1.48], 1.18, .20);
    this.gearSpace = this.makeEmitter(listeners, isPorsche ? [-.15, .35, .96] : [.09, .37, 1.50], .96, .15);
    this.boostSpace = this.makeEmitter(listeners, [.64, .57, -1.05], 1.02, .11);
    this.mechanicalSpace = this.makeEmitter(listeners, [-.57, .37, -1.32], .78, .11);
    this.emitters = [this.exhaustSpace, this.intakeSpace, this.gearSpace, this.boostSpace, this.mechanicalSpace];
    if (isVantage) {
      this.rightExhaust = this.makeEmitter(listeners, [.87, .185, -.68], .78, .16);
      this.emitters.push(this.rightExhaust);
    }
    this.spaceLowRate = 1 - Math.exp(-2 * Math.PI * 520 / sampleRate);
    this.ringSize = 2 ** Math.ceil(Math.log2(sampleRate * .022));
    for (const emitter of this.emitters) emitter.memory = new Float32Array(this.ringSize);
    this.ringMask = this.ringSize - 1;
    this.ringPosition = 0;

    // 4-channel Householder FDN for cockpit enclosure & exterior ambient space
    this.fdnLen = 8192;
    this.fdnMask = 8191;
    this.fdnBuf = [
      new Float32Array(this.fdnLen), new Float32Array(this.fdnLen),
      new Float32Array(this.fdnLen), new Float32Array(this.fdnLen)
    ];
    this.fdnLp = new Float32Array(4);
    this.fdnPos = 0;
    this.fdnInLp = 0;
    this.fdnInAlpha = 1 - Math.exp(-2 * Math.PI * 145 / sampleRate);
    this.zoneSm = 0;
    // Mutually prime tap lengths (in ms) for richer cockpit vs exterior decay
    this.fdnCabDelays = [7.3, 12.1, 18.7, 26.3].map(ms => Math.max(8, Math.round(ms * sampleRate / 1000)));
    this.fdnExtDelays = [23.7, 37.3, 53.9, 71.1].map(ms => Math.min(this.fdnLen - 4, Math.round(ms * sampleRate / 1000)));
    this.fdnCurDelays = new Float32Array(this.fdnCabDelays);

    // Trackside barrier slapback + asphalt ground-bounce delay buffer (~70 ms)
    this.wallSize = 2 ** Math.ceil(Math.log2(sampleRate * .075));
    this.wallMask = this.wallSize - 1;
    this.wallBuf = new Float32Array(this.wallSize);
    this.wallPos = 0;
    this.wallLpL = 0; this.wallLpR = 0;
    this.wallSmL = 30; this.wallSmR = 30;

    this.gearF1 = this.makeBiquad('bandpass', 1400, 11.0);
    this.gearF2 = this.makeBiquad('bandpass', 2200, 10.0);
    this.meshPhase = 0;
    this.finalPhase = 0;
    this.shaftModPhase = 0;

    this.turboF = this.makeBiquad('bandpass', 2800, 5.0);
    this.bovF = this.makeBiquad('bandpass', 2100, 1.8);
    this.turboPhase = 0;
    this.bovPhase = 0;

    // Multi-stage acoustic exhaust backfire / overrun crackle
    this.popEnv = 0; this.popDecay = 0.996; this.popTimer = 0; this.popPitch = 140; this.popPhase = 0; this.popClick = 0;
    this.popF = this.makeBiquad('bandpass', isAMG ? 310 : isPorsche ? 560 : 250, 1.15);
    this.popCrackF = this.makeBiquad('bandpass', isAMG ? 1450 : isPorsche ? 2100 : 1250, 1.5);

    this.prevShift = 0; this.clunkEnv = 0; this.clunkClickEnv = 0; this.clunkPhase = 0; this.started = false;
    this.clunkClickF = this.makeBiquad('bandpass', 1480, 3.0);
    this.revCutPhase = 0;
    this.revCutEnv = 1.0;
    this.revLimitHold = 0;
    this.loadAir = 0;
    this.brakeEnv = 0;
    this.lastPopMsg = 0;
    this.blockCount = 0;
    this.lastBqRpm = -1; this.lastBqLoad = -1; this.lastBqBoost = -1; this.lastBqSpeed = -1; this.lastBqGear = -9;
    this.brakeF = this.makeBiquad('bandpass', 220, 2.2);
    this.brakeSqF = this.makeBiquad('bandpass', 2350, 8.0);

    this.dcInL = 0; this.dcOutL = 0;
    this.dcInR = 0; this.dcOutR = 0;
  }

  rand() {
    this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0;
    return this.rng / 4294967296;
  }

  makeBiquad(type, fc, q, gainDb = 0) {
    const f = { type, q, gainDb, b0: 1, b1: 0, b2: 0, a1: 0, a2: 0, x1: 0, x2: 0, y1: 0, y2: 0 };
    this.updateBiquad(f, fc, q, gainDb);
    return f;
  }

  updateBiquad(f, fc, q = f.q, gainDb = f.gainDb) {
    const cfc = Math.max(30, Math.min(sampleRate * 0.45, fc));
    const w0 = 2 * Math.PI * cfc / sampleRate;
    const cosw = Math.cos(w0), sinw = Math.sin(w0);
    const alpha = sinw / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0, b1, b2, a0, a1, a2;
    if (f.type === 'bandpass') {
      b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
    } else if (f.type === 'peak') {
      b0 = 1 + alpha * A; b1 = -2 * cosw; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cosw; a2 = 1 - alpha / A;
    } else {
      b0 = (1 - cosw) / 2; b1 = 1 - cosw; b2 = (1 - cosw) / 2; a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
    }
    f.b0 = b0 / a0; f.b1 = b1 / a0; f.b2 = b2 / a0; f.a1 = a1 / a0; f.a2 = a2 / a0;
  }

  stepBiquad(f, x) {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y;
    return y;
  }

  makeEmitter(listeners, source, width, reflected) {
    const profiles = listeners.map(([x, y, z], camera) => {
      const dx = source[0] - x, dy = source[1] - y, dz = source[2] - z;
      const distance = Math.hypot(dx, dy, dz);
      const lateral = dx / Math.max(.65, distance);
      const itd = Math.max(-.00052, Math.min(.00052, lateral * .00068)) * sampleRate;
      const rear = dz > 0 ? .84 : 1;
      const slap = reflected * (camera === 1 ? 1.62 : camera === 2 ? .78 : .64);
      const echo = (camera === 1 ? .0026 : .0060) + .00042 * distance;
      const tail = (camera === 1 ? .0074 : .0132) + .00028 * distance;
      return [Math.max(0, itd), Math.max(0, -itd), -lateral * width * rear, slap,
        sampleRate * (echo + .00077 * lateral), sampleRate * (echo + .0021 - .00055 * lateral), sampleRate * tail];
    });
    return { profiles, position: new Float64Array(7), delta: new Float64Array(7), low: 0 };
  }

  setEmitterView(emitter, len) {
    const { profiles, position, delta } = emitter;
    for (let p = 0; p < position.length; p++) {
      const next = profiles[0][p] * this.view[0] + profiles[1][p] * this.view[1] +
        profiles[2][p] * this.view[2] + profiles[3][p] * this.view[3];
      if (!this.started) position[p] = next;
      delta[p] = (next - position[p]) / len;
    }
  }

  spaceTap(memory, delay) {
    const whole = Math.floor(delay), frac = delay - whole;
    const i = this.ringPosition - whole;
    const a = memory[i & this.ringMask], b = memory[(i - 1) & this.ringMask];
    return a + (b - a) * frac;
  }

  spaceSide(emitter, sample) {
    const { memory, position: p, delta } = emitter;
    emitter.low += this.spaceLowRate * (sample - emitter.low);
    const bright = sample - emitter.low;
    memory[this.ringPosition] = bright;
    const earDifference = this.spaceTap(memory, p[0]) - this.spaceTap(memory, p[1]);
    const reflection = this.spaceTap(memory, p[4]) - this.spaceTap(memory, p[5]) + .44 * this.spaceTap(memory, p[6]);
    const side = p[2] * bright + .34 * earDifference + p[3] * reflection;
    for (let i = 0; i < p.length; i++) p[i] += delta[i];
    return side;
  }

  spawnBand(list, rpm, amp, lastVar) {
    if (amp < .01) return lastVar;
    const last = list.length - 1;
    if (rpm <= list[0].rpm) return this.spawnGrain(list[0], amp, lastVar);
    if (rpm >= list[last].rpm) return this.spawnGrain(list[last], amp, lastVar);
    let hi = 1;
    while (hi < last && list[hi].rpm < rpm) hi++;
    const low = list[hi - 1], high = list[hi];
    const weight = (rpm - low.rpm) / (high.rpm - low.rpm);
    const variant = this.spawnGrain(low, amp * (1 - weight), lastVar);
    return this.spawnGrain(high, amp * weight, variant);
  }

  spawnGrain(band, amp, lastVar) {
    if (amp < .008) return lastVar;
    const n = band.grains.length;
    let vi = Math.floor(this.rand() * n);
    if (n > 1 && vi === lastVar) vi = (vi + 1 + Math.floor(this.rand() * (n - 1))) % n;
    const pcm = band.grains[vi];
    for (let k = 0; k < this.voices.length; k++) {
      const v = this.voices[k];
      if (!v.pcm) {
        v.pcm = pcm;
        v.pos = this.crankPhase * .5;
        v.amp = amp * (.99 + .02 * this.rand());
        return vi;
      }
    }
    return vi;
  }

  triggerCycle(rpm, load) {
    this.driftEnv = Math.max(0.985, Math.min(1.015, this.driftEnv * 0.96 + (0.985 + 0.03 * this.rand()) * 0.04));
    // Equal-power load/coast crossfade prevents midrange dip during partial throttle
    const pNorm = Math.pow(Math.max(0, Math.min(1, load)), .78);
    const pGain = Math.sqrt(pNorm);
    const cGain = Math.sqrt(1 - pNorm) * .86;
    this.lastVarP = this.spawnBand(this.bank.power, rpm, pGain * this.driftEnv, this.lastVarP);
    this.lastVarC = this.spawnBand(this.bank.coast, rpm, cGain * this.driftEnv, this.lastVarC);
  }

  process(inputs, outputs, parameters) {
    if (!this.running) return false;
    const outL = outputs[0][0];
    const outR = outputs[0][1] || outL;
    const len = outL.length;

    const rpmArr = parameters.rpm;
    const thrArr = parameters.throttle;
    const loadArr = parameters.load;
    const speed = parameters.speed[0];
    const gear = Math.round(parameters.gear[0]);
    const gearRatio = parameters.gearRatio[0];
    const shift = parameters.shift[0];
    const boost = parameters.boost[0];
    const lift = parameters.lift[0];
    const blip = parameters.blip[0];
    const brake = parameters.brake[0];
    const cam = Math.round(parameters.cam[0]);
    const targetWallL = parameters.wallL[0];
    const targetWallR = parameters.wallR[0];

    if (!this.started) {
      this.view[cam] = 1;
      this.wallSmL = targetWallL;
      this.wallSmR = targetWallR;
    }
    const cameraFade = 1 - Math.exp(-len / (sampleRate * .036));
    for (let i = 0; i < 4; i++) this.view[i] += ((i === cam ? 1 : 0) - this.view[i]) * cameraFade;
    const [chase, cockpit, hood, bumper] = this.view;
    const exhW = 1.22 * chase + .88 * cockpit + .70 * hood + .62 * bumper;
    const intW = .34 * chase + .78 * cockpit + (this.carNo === '1' ? 1.04 : 1.24) * hood + .92 * bumper;
    const popW = 1.18 * chase + .58 * cockpit + .44 * hood + .36 * bumper;
    const camGear = .28 * chase + 1.04 * cockpit + .46 * hood + .32 * bumper;
    const camTurbo = .34 * chase + .68 * cockpit + .52 * hood + .42 * bumper;
    for (const emitter of this.emitters) this.setEmitterView(emitter, len);

    // Smooth wall distances per block to prevent zipper noise on slapback delay
    const wallFade = 1 - Math.exp(-len / (sampleRate * .045));
    this.wallSmL += (targetWallL - this.wallSmL) * wallFade;
    this.wallSmR += (targetWallR - this.wallSmR) * wallFade;

    // Smooth FDN tap lengths between cockpit enclosure and exterior space
    for (let k = 0; k < 4; k++) {
      const goalD = this.fdnCabDelays[k] * cockpit + this.fdnExtDelays[k] * (1 - cockpit);
      this.fdnCurDelays[k] += (goalD - this.fdnCurDelays[k]) * cameraFade;
    }

    if (shift > 0.02 && this.prevShift <= 0.02) {
      this.clunkEnv = blip > .01 ? .66 : .98;
      this.clunkClickEnv = blip > .01 ? .60 : .92;
      this.clunkPhase = 0;
      // Crisp exhaust ignition-cut flat-shift bark on high-RPM upshifts
      if (blip < .05 && rpmArr[0] > this.redline * .65 && thrArr[0] > .42) {
        this.popEnv = Math.max(this.popEnv, (this.carNo === '3' ? .64 : this.carNo === '911' ? .52 : .44));
        if (this.blockCount - this.lastPopMsg >= 16) { this.lastPopMsg = this.blockCount; this.port.postMessage?.(this.popEnv); }
        this.popClick = Math.max(this.popClick, .88);
        this.popDecay = this.carNo === '911' ? 0.9922 : 0.9942;
        this.popPitch = (this.carNo === '3' ? 155 : this.carNo === '911' ? 275 : 130) * (0.9 + 0.22 * this.rand());
      }
    }
    this.prevShift = shift;

    const isAMG = this.carNo === '3';
    const isPorsche = this.carNo === '911';
    const isBMW = this.carNo === '1';
    const isVantage = this.carNo === '88';

    this.blockCount++;
    const blockRpm = rpmArr[0];
    const blockRev = Math.max(.12, Math.min(1.06, blockRpm / this.redline));
    const blockLoad = loadArr[0];
    const amgHigh = isAMG ? Math.max(0, Math.min(1, (blockRpm / this.redline - .55) / .39)) : 0;
    const absSpeed = Math.abs(speed);
    const wheelHz = absSpeed / (2 * Math.PI * 0.338);
    const finalTeeth = isVantage ? 33 : isPorsche ? 29 : isBMW ? 27 : 25;
    const finalHz = Math.max(55, Math.min(4800, wheelHz * finalTeeth));
    const gearTeeth = (isVantage ? [0, 14, 16, 18, 19, 21, 22] : [0, 16, 20, 23, 26, 29, 31])[Math.min(6, Math.max(1, gear))];
    const meshHz = Math.max(220, Math.min(5200, (blockRpm / 60) * gearTeeth * 0.72));
    const high = Math.max(0, Math.min(1, (blockRpm / this.redline - .49) / .46));
    const accVoice = this.accVoice;
    const resonanceGain = high * high * (isAMG ? .18 : isPorsche ? .21 - .07 * accVoice : .16 - .08 * accVoice);
    const intakePresence = .64 * chase + .94 * cockpit + .94 * hood + .78 * bumper;
    const widthGain = .74 * chase + .52 * cockpit + .58 * hood + .62 * bumper;
    // Recompute biquad coefficients only when RPM/load/speed/gear/boost moved meaningfully
    const bqDirty = Math.abs(blockRpm - this.lastBqRpm) > 10 || Math.abs(blockLoad - this.lastBqLoad) > .01
      || Math.abs(absSpeed - this.lastBqSpeed) > .18 || gear !== this.lastBqGear || Math.abs(boost - this.lastBqBoost) > .012;
    if (bqDirty) {
      this.lastBqRpm = blockRpm; this.lastBqLoad = blockLoad; this.lastBqSpeed = absSpeed;
      this.lastBqGear = gear; this.lastBqBoost = boost;
      if (isAMG) this.updateBiquad(this.amgSubCut, 58, .78, -5.2 * amgHigh);
      this.updateBiquad(this.turbF, this.turbBase * (.82 + .36 * blockRev), .9);
      this.updateBiquad(this.edgeF, this.edgeBase * (.86 + .28 * blockRev), .74);
      this.updateBiquad(this.cabLp, this.cabLpBase * (.74 + .24 * blockLoad + .16 * blockRev), .7);
      this.updateBiquad(this.extLp, isBMW ? 6100 + 1550 * blockLoad + 900 * blockRev : 8800 + 2800 * blockLoad + 1400 * blockRev, .7);
      this.updateBiquad(this.carPeak3,
        (isVantage ? 1140 : isAMG ? 1950 : isPorsche ? 3400 : 1500) + 520 * blockRev,
        1.15,
        (isVantage ? 2.55 + 2.15 * blockLoad : isAMG ? .45 + 1.15 * blockLoad : isPorsche ? 2.2 + 2.4 * blockRev : 1.0 + 1.4 * blockLoad)
      );
      this.updateBiquad(this.gearF1, meshHz, 11.0);
      this.updateBiquad(this.gearF2, finalHz, 10.0);
      this.updateBiquad(this.gearEdge, Math.min(5100, 640 + 1.53 * meshHz));
      if (resonanceGain > .0015) {
        for (const mode of this.intakeModes) this.updateBiquad(mode.filter, mode.hz * (.88 + .14 * high));
      }
      if (isVantage) {
        this.updateBiquad(this.turboF, 1180 + 1510 * boost + 445 * blockRev, 3.5);
        this.updateBiquad(this.rightCompressor, 1380 + 1610 * boost + 395 * blockRev, 3.0);
        this.updateBiquad(this.bovF, 1650 + 310 * blockRev, 1.38);
      }
      if (isBMW) {
        const turboHz = 1700 + 1850 * boost + 590 * (blockRpm / this.redline);
        this.updateBiquad(this.turboF, turboHz - accVoice * (310 + 420 * boost), 3.9 - 2.2 * accVoice);
        this.updateBiquad(this.bovF, 2150 - 400 * accVoice, 1.85 - .65 * accVoice);
      }
    }

    // Exhaust pipe waveguide delay (tightens slightly with exhaust gas temperature/RPM)
    const pipeDelay = Math.max(12, Math.min(this.pipeSize - 4, this.pipeBaseMs * (1 - .08 * blockRev) * sampleRate / 1000));
    const pipeWhole = pipeDelay | 0;
    const pipeFrac = pipeDelay - pipeWhole;
    const pipeFbNow = this.pipeFb * (.55 + .45 * blockLoad);

    // Trackside barrier slapback parameters (2 * dist / 343 m/s)
    const dWallL = Math.max(0.6, this.wallSmL);
    const dWallR = Math.max(0.6, this.wallSmR);
    const wallDelayL = Math.min(this.wallSize - 4, Math.max(16, (2 * dWallL / 343) * sampleRate));
    const wallDelayR = Math.min(this.wallSize - 4, Math.max(16, (2 * dWallR / 343) * sampleRate));
    const wallGainL = dWallL < 22 ? Math.min(.44, 1.35 / (dWallL + 2.0)) * (1 - dWallL / 22) : 0;
    const wallGainR = dWallR < 22 ? Math.min(.44, 1.35 / (dWallR + 2.0)) * (1 - dWallR / 22) : 0;
    const wallVis = .82 * chase + .36 * cockpit + .68 * hood + .74 * bumper;
    const wallAlphaL = Math.max(.08, Math.min(.55, .48 - dWallL * .018));
    const wallAlphaR = Math.max(.08, Math.min(.55, .48 - dWallR * .018));
    // Asphalt ground-plane bounce delay (~4.4 ms exterior) for exterior cameras
    const groundDelay = Math.round(.0044 * sampleRate);
    const groundBounceGain = (1 - cockpit) * (.13 * chase + .08 * hood + .16 * bumper);

    // FDN parameters: fuller, natural cockpit resonance & airy trackside/bridge reverb
    this.zoneSm += (parameters.envReverb[0] - this.zoneSm) * wallFade;
    const zone = this.zoneSm * (1 - .38 * cockpit);
    const fdnFb = Math.min(0.82, cockpit * .48 + (1 - cockpit) * .44 + .30 * zone);
    const fdnDamp = cockpit * .36 + (1 - cockpit) * .26 + .20 * zone;
    const fdnWet = .28 * zone + cockpit * .23 + (1 - cockpit) * (.22 * chase + .16 * hood + .17 * bumper);
    const d0 = this.fdnCurDelays[0] | 0, d1 = this.fdnCurDelays[1] | 0;
    const d2 = this.fdnCurDelays[2] | 0, d3 = this.fdnCurDelays[3] | 0;

    const nCyl = isAMG || isVantage ? 8 : 6;
    const breathEdge = isAMG ? .62 + .72 * amgHigh : isPorsche ? .33 - .08 * accVoice : .52 - .20 * accVoice;
    const gearCarrier = .28 - (isPorsche ? .16 : .20) * accVoice;
    const toothCarrier = .21 - (isPorsche ? .14 : .17) * accVoice;
    const intakeCarrier = .041 - .035 * accVoice;
    const airAttack = 1 - Math.exp(-1 / (sampleRate * .036));
    const airRelease = 1 - Math.exp(-1 / (sampleRate * (isBMW ? .19 : .13)));

    for (let i = 0; i < len; i++) {
      const rpm = rpmArr.length > 1 ? rpmArr[i] : rpmArr[0];
      const throttle = Math.max(thrArr.length > 1 ? thrArr[i] : thrArr[0], blip * .72);
      const load = Math.max(loadArr.length > 1 ? loadArr[i] : loadArr[0], blip * .56);
      const rev = Math.max(0.12, Math.min(1.06, rpm / this.redline));
      const cycleHz = rpm / 120.0;
      const dPhase = cycleHz / sampleRate;

      this.crankPhase += dPhase;
      if (this.crankPhase >= 1.0) {
        this.crankPhase -= 1.0;
        this.triggerCycle(rpm, load);
      } else if (!this.started) {
        this.triggerCycle(rpm, load);
      }
      this.started = true;

      // 4-point Catmull-Rom cubic interpolation for crisp upper harmonics at all RPMs
      let grainSum = 0;
      for (let k = 0; k < this.voices.length; k++) {
        const v = this.voices[k];
        if (!v.pcm) continue;
        if (v.pos >= 1) { v.pcm = null; continue; }
        const pcm = v.pcm;
        const pLen = pcm.length;
        const p = v.pos * pLen;
        const idx = p | 0;
        const f = p - idx;
        const i0 = idx > 0 ? idx - 1 : 0;
        const i1 = idx < pLen ? idx : pLen - 1;
        const i2 = idx + 1 < pLen ? idx + 1 : pLen - 1;
        const i3 = idx + 2 < pLen ? idx + 2 : pLen - 1;
        const y0 = pcm[i0], y1 = pcm[i1], y2 = pcm[i2], y3 = pcm[i3];
        const c0 = y1;
        const c1 = 0.5 * (y2 - y0);
        const c2 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
        const c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
        const s = ((c3 * f + c2) * f + c1) * f + c0;
        const at = v.pos * 1024, index = at | 0;
        const w = this.window[index] + (this.window[index + 1] - this.window[index]) * (at - index);
        grainSum += s * w * v.amp;
        v.pos += dPhase * .5;
      }

      const white = this.rand() * 2 - 1;
      this.b0 = 0.997 * this.b0 + white * 0.029;
      this.b1 = 0.985 * this.b1 + white * 0.032;
      this.b2 = 0.950 * this.b2 + white * 0.048;
      const pink = (this.b0 + this.b1 + this.b2 + white * 0.18) * 1.4;

      // Firing-modulated exhaust/combustion turbulence breath
      const firingPhase = nCyl * 2 * Math.PI * this.crankPhase;
      // Cross-plane V8 uneven firing burble vs symmetric flat-6/I6 pulse
      const pulse = isVantage
        ? .5 + .32 * Math.sin(firingPhase) + .18 * Math.sin(firingPhase * .375 + 1.1)
        : isAMG
        ? .5 + .34 * Math.sin(firingPhase) + .16 * Math.sin(firingPhase * .5 + .65)
        : .5 + .5 * Math.sin(firingPhase);
      const firePulse = .32 + .68 * pulse * pulse;
      const breathGain = (isBMW ? .055 : isAMG ? .112 : .054) * (.28 + .72 * load) * (.48 + .52 * rev);
      const edge = this.stepBiquad(this.edgeF, pink * .65 + white * .35) * breathEdge * (.52 + .48 * rev);
      const breath = (this.stepBiquad(this.turbF, pink) + edge) * firePulse * breathGain;

      // Firing-synchronous upper-order harmonic exciter (gives real GT3 metallic howl/bark)
      let orderExcite = 0;
      if (isAMG) {
        // A cross-plane bank has uneven pulse gaps over the 720° cycle.
        // Excite the collectors with the recorded grain rather than a pure tone.
        const turn = this.crankPhase * 8;
        const slot = turn | 0, x = turn-slot;
        const port = (0x4d >> slot) & 1;
        const valve = (port ? 1 : -.72) * 6.75*x*(1-x)*(1-x);
        const pressure = grainSum * (.71 + .52 * valve) + valve * (.31 + .087 * white);
        orderExcite = (this.stepBiquad(this.collector, pressure)*.46 +
          this.stepBiquad(this.sidePipe, pressure)*(.18+.24*rev) + .113*valve)
          * (.25+.85*load) * (.68+.32*rev);
      } else if (isPorsche) {
        orderExcite = (.036 * Math.sin(firingPhase * 2) + .026 * Math.sin(firingPhase * 3 + .3))
          * (.25 + .75 * load) * rev * rev;
      } else if (isVantage) {
        const turn = firingPhase / 8;
        orderExcite = (.022 * Math.sin(turn * 9 + .31) + .015 * Math.sin(turn * 13 + 1.2))
          * (.28 + .72 * load) * (.48 + .52 * rev);
      } else {
        // Evenly spaced inline-six pulses, resonant plenum and a softer
        // exhaust at closed throttle. Keep firing orders tied to crank speed.
        // Two alternating groups of three cylinders feed the twin scrolls.
        // Couple a short blowdown pulse to the grain envelope. Avoid a steady
        // top-end hiss masking the exhaust as boost rises.
        const turn = this.crankPhase * 6, index = turn | 0, x = turn - index;
        const blow = x * (1-x) * (1-x) * 6.75 - .5625;
        const collector = blow * (index & 1 ? .88 : 1.12);
        const charge = this.stepBiquad(this.chargeDuct, grainSum*(.76+.24*pulse)+.32*collector);
        const pressure = (.20+.80*load)*(.48+.52*rev);
        orderExcite = pressure*(charge*(.37+.32*rev) + collector*(.116+.105*rev)
          + .039*Math.sin(firingPhase+.12) + .064*Math.sin(2*firingPhase+.7)
          + rev*.049*Math.sin(3*firingPhase-.22));
      }

      // Smooth motorsport soft-limiter: gentle high-speed spark flutter at top-gear
      // redline (eliminates harsh 23-28 Hz chopping) and enveloped pulses in lower gears.
      let revCutTarget = 1.0;
      if (rev > 0.993 && throttle > 0.35) {
        this.revLimitHold = Math.min(2.0, this.revLimitHold + 1 / sampleRate);
        const cutHz = isPorsche ? 26 : isAMG ? 21 : 23;
        this.revCutPhase += 2 * Math.PI * cutHz / sampleRate;
        if (this.revCutPhase > 2 * Math.PI) this.revCutPhase -= 2 * Math.PI;
        const wave = 0.5 + 0.5 * Math.sin(this.revCutPhase);
        const topGearCruise = gear >= 6 || this.revLimitHold > 0.45;
        const depth = topGearCruise ? 0.09 : 0.22;
        const amt = Math.min(1, (rev - 0.993) / 0.009);
        revCutTarget = 1.0 - depth * amt * (1.0 - wave * wave);
      } else {
        this.revLimitHold = Math.max(0, this.revLimitHold - 3 / sampleRate);
      }
      const cutRate = revCutTarget < this.revCutEnv ? 0.0085 : 0.0042;
      this.revCutEnv += (revCutTarget - this.revCutEnv) * cutRate;
      const revCut = this.revCutEnv;

      this.subLp += 0.035 * (grainSum - this.subLp);
      const subBoost = isVantage ? .155 : isAMG ? .34 - .14 * amgHigh : isPorsche ? .13 : .24;
      const torque = (.78 + .35 * load) * (shift > .003 && blip < .05 ? .58 : 1) * revCut;
      // Exhaust turbulence that grows under load and decays through the
      // collector. The grain source and crank timing remain phase locked.
      const gasFlow = isAMG || isBMW ? (.35+.65*load)*(.18+.82*rev)*firePulse : 0;
      const flux = gasFlow*(isAMG?.14:.044)*pink;
      const satIn = grainSum * torque + breath + orderExcite + this.subLp * subBoost + flux;

      // Split-band asymmetric waveshaping: tight sub-bass + gritty upper-mid exhaust bite
      this.satLow += this.satLowAlpha * (satIn - this.satLow);
      const satHi = satIn - this.satLow;
      const asym = isAMG ? .15 : isPorsche ? .12 : .09;
      const shapedHi = Math.tanh(satHi * (1.03 + .24 * load) + asym * load * satHi * Math.abs(satHi));
      const shapedLow = Math.tanh(this.satLow * 1.04);
      let motorCore = shapedLow + shapedHi;

      // Short exhaust-collector / tailpipe waveguide resonator
      const pRead = this.pipePos - pipeWhole;
      const pA = this.pipeBuf[pRead & this.pipeMask];
      const pB = this.pipeBuf[(pRead - 1) & this.pipeMask];
      const pipeOut = pA + (pB - pA) * pipeFrac;
      this.pipeLp += .38 * (pipeOut - this.pipeLp);
      this.pipeBuf[this.pipePos] = motorCore + this.pipePolarity * this.pipeLp * pipeFbNow;
      this.pipePos = (this.pipePos + 1) & this.pipeMask;
      motorCore = motorCore * .88 + this.pipeLp * (.16 + .09 * load);

      motorCore = this.stepBiquad(this.carPeak1, motorCore);
      motorCore = this.stepBiquad(this.carPeak2, motorCore);
      motorCore = this.stepBiquad(this.carPeak3, motorCore);
      if (isAMG) motorCore = this.stepBiquad(this.amgSubCut, motorCore);
      if (this.accEq) {
        for (const filter of this.accEq) motorCore = this.stepBiquad(filter, motorCore);
      }

      // Dynamic throttle intake plenum roar
      const thrOpen = (shift > .003 && blip < .05 ? .25 : 1) * Math.pow(Math.max(.008, throttle), .78);
      const intRaw = isBMW ? grainSum*(.58+.13*load)+pink*(.045+.052*rev) : grainSum * .56 + pink * (.09 + .12 * rev);
      const intBody = this.stepBiquad(this.intF1, intRaw) * (isAMG ? 0.34 : isPorsche ? 0.58 : 0.40)
                    + this.stepBiquad(this.intF2, intRaw) * (isAMG ? .28 + .20 * amgHigh : isPorsche ? .82 : .26);
      const duct = this.stepBiquad(this.ductDelay, intRaw);
      let resonance = 0;
      if (resonanceGain > .0015) {
        const excited = .48 * grainSum + .20 * white * firePulse + .06 * pink;
        for (const mode of this.intakeModes) {
          const voiced = intakeCarrier * Math.sin(firingPhase * mode.order + .6 * mode.order);
          resonance += this.stepBiquad(mode.filter, excited + voiced) * mode.weight;
        }
      }
      const intLayer = (intBody + duct * (.08 + .085 * rev)) * thrOpen * (.30 + .88 * rev);
      this.loadAir += (thrOpen - this.loadAir) * (thrOpen > this.loadAir ? airAttack : airRelease);
      const topPressure = .14 + .68 * thrOpen + accVoice * (.39 * this.loadAir - .53 * thrOpen - .102);
      const intakeTop = resonance * resonanceGain * topPressure * intakePresence;

      // Multi-stage acoustic exhaust overrun crackles & backfires (no raw sine beep)
      if (throttle < .12 && rev > .42 && this.popTimer <= 0) {
        const popRate = (isAMG ? 3.2 : isPorsche ? 2.1 : 1.35) / sampleRate;
        if (this.rand() < popRate * (.14 + rev * .26 + lift * 4.8)) {
          this.popEnv = (.48 + .52 * this.rand()) * (isAMG ? .62 : isPorsche ? .48 : .36);
          if (this.blockCount - this.lastPopMsg >= 16) { this.lastPopMsg = this.blockCount; this.port.postMessage?.(this.popEnv); }
          this.popClick = .65 + .35 * this.rand();
          this.popDecay = isAMG ? 0.9956 : isPorsche ? 0.9932 : 0.9962;
          this.popPitch = (isAMG ? 135 : isPorsche ? 230 : 112) * (0.78 + 0.55 * this.rand());
          const isBurst = this.rand() < 0.52;
          this.popTimer = Math.floor((isBurst ? (0.016 + 0.026 * this.rand()) : (0.055 + 0.135 * this.rand())) * sampleRate);
        }
      }
      if (this.popTimer > 0) this.popTimer--;
      let popOut = 0;
      if (this.popEnv > 0.002) {
        const pFreq = this.popPitch * (.42 + .58 * this.popEnv);
        this.popPhase += 2 * Math.PI * pFreq / sampleRate;
        const thump = this.stepBiquad(this.popF, white * 1.45 + Math.tanh(Math.sin(this.popPhase) * 1.8) * 0.35);
        const crack = this.stepBiquad(this.popCrackF, white * 1.9) * this.popClick;
        popOut = this.popEnv * (thump * 0.85 + crack * 0.72);
        this.popEnv *= 1 - (1 - this.popDecay) * 44100 / sampleRate;
        this.popClick *= 1 - 0.032 * 44100 / sampleRate;
      }

      // Straight-cut Gearbox & Final Drive
      let gearOut = 0;
      if (gear > 0 && absSpeed > 2.5) {
        const shaftModHz = wheelHz * (gearRatio || 1.5);
        this.shaftModPhase += 2 * Math.PI * Math.min(260, shaftModHz) / sampleRate;
        if (this.shaftModPhase > 2 * Math.PI) this.shaftModPhase -= 2 * Math.PI;

        const mod = 1.0 + 0.015 * Math.sin(this.shaftModPhase) + 0.010 * pink;
        this.meshPhase += 2 * Math.PI * meshHz * mod / sampleRate;
        if (this.meshPhase > 2 * Math.PI) this.meshPhase -= 2 * Math.PI;
        this.finalPhase += 2 * Math.PI * finalHz / sampleRate;
        if (this.finalPhase > 2 * Math.PI) this.finalPhase -= 2 * Math.PI;

        const engaged = shift <= 0.005;
        const torqueDrive = engaged ? (0.28 + 0.72 * load) : 0.08;
        const coastFlank = (throttle < 0.12 && engaged) ? 0.62 : 0.0;
        const speedFade = Math.min(1.0, absSpeed / 16.0);

        const mesh = Math.sin(this.meshPhase);
        const toothExcite = (mesh * gearCarrier + white * 0.36 * (0.5 + 0.5 * Math.abs(mesh)));
        const finalExcite = (Math.sin(this.finalPhase) * 0.30 + white * 0.25);
        const meshRes = this.stepBiquad(this.gearF1, toothExcite) * 0.18;
        const finalRes = this.stepBiquad(this.gearF2, finalExcite) * 0.15;
        const topExcite = Math.sin(this.meshPhase * 2) * toothCarrier + white * .27 * (.62 + .38 * pulse);
        const gearTop = this.stepBiquad(this.gearEdge, topExcite) * (.08 + (.11 - .054 * accVoice) * high);

        const gLvl = isVantage ? .84 : isPorsche ? .78 : isBMW ? .55 : .38;
        gearOut = ((meshRes + gearTop) * (.78 * torqueDrive + .44 * coastFlank) + finalRes * .56)
          * gLvl * speedFade * camGear;
      } else {
        this.stepBiquad(this.gearEdge, 0);
      }

      let clunkOut = 0;
      if (this.clunkEnv > 0.002 || this.clunkClickEnv > 0.002) {
        const clunkHz = 56 + 68 * this.clunkEnv;
        this.clunkPhase += 2 * Math.PI * clunkHz / sampleRate;
        const thump = this.clunkEnv * (Math.sin(this.clunkPhase) * .58 + pink * .26);
        const click = this.clunkClickEnv * this.stepBiquad(this.clunkClickF, white * 1.45) * .46;
        clunkOut = (thump + click) * (.20 + cockpit * .09);
        this.clunkEnv *= 1 - .0058 * 44100 / sampleRate;
        this.clunkClickEnv *= 1 - .016 * 44100 / sampleRate;
      }

      // Separate free-running compressor and lift response for the Vantage.
      let turboOut = 0;
      if (isVantage) {
        this.shaftAir += (boost - this.shaftAir) * (boost > this.shaftAir ? airAttack : airRelease);
        this.bovPhase += 2 * Math.PI * (15 + 12 * this.shaftAir) / sampleRate;
        if (this.bovPhase > 2 * Math.PI) this.bovPhase -= 2 * Math.PI;
        const spool = this.stepBiquad(this.turboF, white * .71 + pink * .36)
                    + this.stepBiquad(this.rightCompressor, pink * .63 - white * .44);
        const vent = this.stepBiquad(this.bovF, pink + white * .23);
        const gate = .66 + .34 * Math.sin(this.bovPhase);
        turboOut = camTurbo * (spool * this.shaftAir * (.038 + .072 * throttle)
          + vent * gate * Math.min(1, lift * this.shaftAir) * .37);
      }
      // BMW Twin-Turbo compressor spool & wastegate/BOV flutter
      if (isBMW) {
        // Retain shaft speed over the shift, vent the pressure difference once.
        this.shaftAir += (boost-this.shaftAir)*(boost>this.shaftAir?airAttack:airRelease);
        const turboHz = 1730 + 1730 * this.shaftAir + 480 * rev;
        this.turboPhase += 2 * Math.PI * turboHz / sampleRate;
        if (this.turboPhase > 2 * Math.PI) this.turboPhase -= 2 * Math.PI;
        const spoolRaw = white * .38 + pink * .64 + Math.sin(this.turboPhase) * .041;
        const spoolRes = this.stepBiquad(this.turboF, spoolRaw);
        const spoolGain = Math.pow(Math.min(1, this.shaftAir), 1.18) *
          (.037 + .047 * throttle + .031 * this.loadAir);

        this.bovPhase += 2 * Math.PI * (14 + 15*this.shaftAir) / sampleRate;
        if (this.bovPhase > 2 * Math.PI) this.bovPhase -= 2 * Math.PI;
        const gate = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.bovPhase), 1.6);
        const bovRaw = this.stepBiquad(this.bovF, pink * 1.12 + white * .18);
        const release = Math.min(1, lift + (shift>.004 && blip<.05 ? .65 : 0)) * this.shaftAir;
        this.liftPressure += (release-this.liftPressure)*(release>this.liftPressure?.012:airRelease*2.7);
        const bovGain = .43 * this.liftPressure * (.47+.53*gate);
        turboOut = (spoolRes * spoolGain + bovRaw * bovGain) * camTurbo;
      }

      const brakeTarget = (brake > 0.05 && absSpeed > 3.0) ? brake : 0;
      this.brakeEnv += (brakeTarget - this.brakeEnv) * 0.004;
      let brakeOut = 0;
      if (this.brakeEnv > 0.004) {
        const bFactor = this.brakeEnv * Math.min(1.0, absSpeed / 30.0);
        const lowSq = Math.min(1.0, Math.max(0.0, (25.0 - absSpeed) / 20.0));
        brakeOut = (this.stepBiquad(this.brakeF, pink) * 0.15 * bFactor
                  + this.stepBiquad(this.brakeSqF, pink) * 0.055 * this.brakeEnv * lowSq)
                  * (.67 + hood * .25 + bumper * .45);
      }

      const exhaust = motorCore * exhW + popOut * popW;
      const intake = intLayer * intW + intakeTop;
      const mechanical = clunkOut + brakeOut;
      const total = exhaust + intake + gearOut + turboOut + mechanical;
      let voice;
      if (cockpit > .999) {
        voice = this.stepBiquad(this.cabLp, this.stepBiquad(this.cabBox, this.stepBiquad(this.cabBoom, total)));
      } else if (cockpit < .001) {
        voice = this.stepBiquad(this.extLp, total + chase * (this.stepBiquad(this.extTail, total) - total));
      } else {
        const cabin = this.stepBiquad(this.cabLp, this.stepBiquad(this.cabBox, this.stepBiquad(this.cabBoom, total)));
        const exterior = this.stepBiquad(this.extLp, total + chase * (this.stepBiquad(this.extTail, total) - total));
        voice = cabin * cockpit + exterior * (1 - cockpit);
      }

      // Per-emitter ITD/ILD + early reflections
      const exhaustSide = this.rightExhaust
        ? .5 * (this.spaceSide(this.exhaustSpace, exhaust) + this.spaceSide(this.rightExhaust, exhaust))
        : this.spaceSide(this.exhaustSpace, exhaust);
      const spatial = exhaustSide * .76
        + this.spaceSide(this.intakeSpace, intake) + this.spaceSide(this.gearSpace, gearOut)
        + this.spaceSide(this.boostSpace, turboOut) + this.spaceSide(this.mechanicalSpace, mechanical);
      const spread = spatial * widthGain;
      this.ringPosition = (this.ringPosition + 1) & this.ringMask;

      // 4-channel Householder FDN (cockpit cabin acoustics / exterior air space)
      const fp = this.fdnPos;
      const r0 = this.fdnBuf[0][(fp - d0) & this.fdnMask];
      const r1 = this.fdnBuf[1][(fp - d1) & this.fdnMask];
      const r2 = this.fdnBuf[2][(fp - d2) & this.fdnMask];
      const r3 = this.fdnBuf[3][(fp - d3) & this.fdnMask];
      this.fdnLp[0] += fdnDamp * (r0 - this.fdnLp[0]);
      this.fdnLp[1] += fdnDamp * (r1 - this.fdnLp[1]);
      this.fdnLp[2] += fdnDamp * (r2 - this.fdnLp[2]);
      this.fdnLp[3] += fdnDamp * (r3 - this.fdnLp[3]);
      const y0 = this.fdnLp[0], y1 = this.fdnLp[1], y2 = this.fdnLp[2], y3 = this.fdnLp[3];
      const hSum = 0.5 * (y0 + y1 + y2 + y3);
      this.fdnInLp += this.fdnInAlpha * (voice - this.fdnInLp);
      const fdnIn = (voice - this.fdnInLp) * 0.56;
      this.fdnBuf[0][fp] = fdnIn + (y0 - hSum) * fdnFb;
      this.fdnBuf[1][fp] = fdnIn + (y1 - hSum) * fdnFb;
      this.fdnBuf[2][fp] = fdnIn + (y2 - hSum) * fdnFb;
      this.fdnBuf[3][fp] = fdnIn + (y3 - hSum) * fdnFb;
      this.fdnPos = (fp + 1) & this.fdnMask;
      const revL = (y0 - y1 + y2 - y3) * fdnWet;
      const revR = (y0 + y1 - y2 - y3) * fdnWet;

      // Trackside wall slapback + exterior asphalt ground bounce
      const wp = this.wallPos;
      const wallSrc = exhaust * .88 + intake * .35;
      this.wallBuf[wp] = wallSrc;
      let reflL = 0, reflR = 0;
      if (wallGainL > 0.002) {
        const wl = wallDelayL | 0, fl = wallDelayL - wl;
        const sA = this.wallBuf[(wp - wl) & this.wallMask];
        const sB = this.wallBuf[(wp - wl - 1) & this.wallMask];
        this.wallLpL += wallAlphaL * ((sA + (sB - sA) * fl) - this.wallLpL);
        reflL = this.wallLpL * wallGainL * wallVis;
      }
      if (wallGainR > 0.002) {
        const wr = wallDelayR | 0, fr = wallDelayR - wr;
        const sA = this.wallBuf[(wp - wr) & this.wallMask];
        const sB = this.wallBuf[(wp - wr - 1) & this.wallMask];
        this.wallLpR += wallAlphaR * ((sA + (sB - sA) * fr) - this.wallLpR);
        reflR = this.wallLpR * wallGainR * wallVis;
      }
      const gBounce = groundBounceGain > 0.001
        ? this.wallBuf[(wp - groundDelay) & this.wallMask] * groundBounceGain
        : 0;
      this.wallPos = (wp + 1) & this.wallMask;

      const rawL = voice + spread + revL + reflL + reflR * .24 + gBounce;
      const rawR = voice - spread + revR + reflR + reflL * .24 + gBounce;
      const dcL = rawL - this.dcInL + 0.997 * this.dcOutL;
      this.dcInL = rawL; this.dcOutL = dcL;
      const dcR = rawR - this.dcInR + 0.997 * this.dcOutR;
      this.dcInR = rawR; this.dcOutR = dcR;

      // Match the in-game bus separately from equal-loudness A/B exports.
      const trim = isVantage ? .79 : isBMW ? .928 : isAMG ? .91 : 1;
      outL[i] = Math.tanh(dcL * .92) * trim;
      outR[i] = Math.tanh(dcR * .92) * trim;
    }
    return true;
  }
}

registerProcessor('ringko-engine', RingkoEngine);
}
