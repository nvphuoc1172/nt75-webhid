/**
 * NT75 Pro — Real-Time Music Reactive LED Engine (Web Audio API FFT + CMD 0x12)
 * 100% Offline • Zero External Libraries • Supports System/Tab Audio, Microphone, and Built-in Test Beat
 */
import { NT75_LAYOUT } from "./layout.js";

export const MUSIC_STYLES = [
  { id: "spectrum", vi: "Sóng cột Equalizer (Chuẩn NT75 Pro)", en: "Spectrum Equalizer Bars (NT75 Pro)" },
  { id: "finger_cols", vi: "Cột xiên 10 ngón (Touch Typing)", en: "10-Finger Slanted Columns" },
  { id: "mirror", vi: "Sóng đối xứng từ giữa", en: "Center Mirror Wave" },
  { id: "pulse", vi: "Nhịp Bass toàn bàn phím", en: "Full Keyboard Beat Pulse" },
  { id: "ripple", vi: "Sóng lan tỏa theo nhịp", en: "Beat Radial Ripple" },
  { id: "vu", vi: "Thanh VU ngang (Trái → Phải)", en: "Horizontal VU Meter" },
  { id: "sparkle", vi: "Lấp lánh theo giai điệu", en: "Rhythm Sparkle" },
];

export const F75_MUSIC_STYLES = [
  { id: "f75_audio_dance", vi: "Vũ điệu âm thanh êm dịu (Audio dance - soft)", en: "Audio dance - soft" },
  { id: "f75_dazzling_rock", vi: "Chớp rực Rock (Dazzling - rock)", en: "Dazzling - rock" },
  { id: "f75_clouds_snow", vi: "Mây bay tuyết rơi (Clouds rise & snow fly)", en: "Clouds rise and snow fly" },
  { id: "f75_light_field", vi: "Trường sáng giọng hát (Light Field - voice)", en: "Light Field Change - voice" },
  { id: "f75_gurgling_stream", vi: "Suối chảy róc rách (The gurgling stream)", en: "The gurgling stream - regular" },
  { id: "f75_blooming", vi: "Hoa nở đam mê (Blooming - passion)", en: "Blooming - passion" },
  { id: "f75_pearl_jade", vi: "Ngọc rơi mâm ngọc (Pearl falling jade plate)", en: "Pearl falling jade plate" },
  { id: "f75_clouds_moon", vi: "Mây theo trăng (Clouds follow the moon)", en: "Clouds follow the moon" },
  { id: "f75_mountains_water", vi: "Núi non & dòng chảy (Mountains & Flowing Water)", en: "Mountains and Flowing Water" },
  { id: "f75_raining_silk", vi: "Mưa giăng như lụa (Raining like silk)", en: "Raining like silk - regular" },
];

export const MUSIC_PALETTES = [
  { id: "rainbow", vi: "Cầu vồng (Rainbow)", en: "Rainbow Spectrum" },
  { id: "fingers", vi: "Màu 10 ngón tay (Chuẩn mẫu)", en: "10-Finger Chart Colors" },
  { id: "custom", vi: "2 màu (Tiền cảnh / Nền)", en: "Custom Foreground / Background" },
  { id: "cyber", vi: "Cyber Neon (Hồng → Xanh)", en: "Cyber Neon (Pink → Cyan)" },
  { id: "fire", vi: "Lửa Sunset (Đỏ → Vàng)", en: "Sunset Fire (Red → Yellow)" },
  { id: "ocean", vi: "Đại dương (Xanh → Ngọc)", en: "Deep Ocean (Blue → Aqua)" },
  { id: "emerald", vi: "Ma trận (Xanh lá → Lam)", en: "Matrix (Green → Teal)" },
];

// 10-Finger Touch Typing slanted column colors (Zones 0..7 + Zone 8 Thumbs/Spacebar)
export const FINGER_COLUMN_COLORS = [
  { r: 255, g: 24, b: 36 },   // 0: Left Pinky  (Red)
  { r: 255, g: 168, b: 0 },   // 1: Left Ring   (Orange-Yellow)
  { r: 36, g: 215, b: 82 },   // 2: Left Middle (Green)
  { r: 0, g: 185, b: 255 },   // 3: Left Index  (Cyan)
  { r: 42, g: 92, b: 255 },   // 4: Right Index (Royal Blue)
  { r: 105, g: 220, b: 255 }, // 5: Right Middle(Sky Blue)
  { r: 255, g: 230, b: 55 },  // 6: Right Ring  (Yellow)
  { r: 120, g: 245, b: 145 }, // 7: Right Pinky (Mint Green)
  { r: 180, g: 198, b: 255 }, // 8: Thumbs / Spacebar (Periwinkle)
];

// Exact uiIndex -> 10-finger slanted column zone (0..7 = 8 slanted columns, 8 = Spacebar)
export const FINGER_COLUMN_MAP = {
  // Col 0: Left Pinky (Red) — Esc, F1, `, 1, Tab, Q, Caps, A, LShift, Z, LCtrl, Win, Alt
  0: 0, 1: 0, 21: 0, 22: 0, 42: 0, 43: 0, 63: 0, 64: 0, 84: 0, 85: 0, 105: 0, 106: 0, 107: 0,
  // Col 1: Left Ring (Orange) — F2, 2, W, S, X
  2: 1, 23: 1, 44: 1, 65: 1, 86: 1,
  // Col 2: Left Middle (Green) — F3, 3, E, D, C
  3: 2, 24: 2, 45: 2, 66: 2, 87: 2,
  // Col 3: Left Index (Cyan) — F4, F5, 4, 5, R, T, F, G, V, B
  4: 3, 5: 3, 25: 3, 26: 3, 46: 3, 47: 3, 67: 3, 68: 3, 88: 3, 89: 3,
  // Col 4: Right Index (Royal Blue) — F6, F7, 6, 7, Y, U, H, J, N, M
  6: 4, 7: 4, 27: 4, 28: 4, 48: 4, 49: 4, 69: 4, 70: 4, 90: 4, 91: 4,
  // Col 5: Right Middle (Sky Blue) — F8, 8, I, K, ,
  8: 5, 29: 5, 50: 5, 71: 5, 92: 5,
  // Col 6: Right Ring (Yellow) — F9, 9, O, L, .
  9: 6, 30: 6, 51: 6, 72: 6, 93: 6,
  // Col 7: Right Pinky (Mint Green) — F10..PrtSc, 0..Bksp, Del, P..\, PgUp, ;..Enter, PgDn, /..End, RAlt..Right
  10: 7, 11: 7, 12: 7, 13: 7,
  31: 7, 32: 7, 33: 7, 34: 7, 56: 7,
  52: 7, 53: 7, 54: 7, 55: 7, 37: 7,
  73: 7, 74: 7, 75: 7, 58: 7,
  94: 7, 95: 7, 96: 7, 57: 7,
  109: 7, 110: 7, 112: 7, 113: 7, 114: 7, 115: 7,
  // Zone 8: Thumbs (Periwinkle) — Space
  108: 8,
};

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: clamp255((r + m) * 255), g: clamp255((g + m) * 255), b: clamp255((b + m) * 255) };
}

function lerpRgb(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: clamp255(a.r + (b.r - a.r) * k),
    g: clamp255(a.g + (b.g - a.g) * k),
    b: clamp255(a.b + (b.b - a.b) * k),
  };
}

export class MusicLedEngine {
  constructor() {
    this.running = false;
    this.sourceType = null;
    this.audioCtx = null;
    this.analyser = null;
    this.mediaStream = null;
    this.synthTimer = null;
    this.synthGain = null;
    this.rafId = null;
    this.worker = null;
    this.fallbackTimer = null;

    // User-tunable settings
    this.style = "spectrum";
    this.palette = "rainbow";
    this.gain = 1.0;
    this.sensitivity = 1.4;
    this.smoothing = 0.65;
    this.targetFps = 25;
    this.fgColor = { r: 224, g: 90, b: 109 };
    this.bgColor = { r: 16, g: 36, b: 96 };
    this.bgOff = true;
    this.brightnessScale = 1.0;
    this.demoAudioAudible = true;

    // Internal FFT & animation state
    this.freqData = null;
    this.bands = new Float32Array(16);
    this.peaks = new Float32Array(16);
    this.ripples = [];
    this.sparkles = new Map();
    this.prevColors = new Map();
    this.prevBass = 0;
    this.hueShift = 0;
    this.lastHwSendMs = 0;

    // Precompute normalized coordinates for the 82 keys
    this.keyCoords = NT75_LAYOUT.map((k) => {
      const cx = k.x + k.w * 0.5;
      const nx = Math.max(0, Math.min(1, cx / 16.25));
      const ny = Math.max(0, Math.min(1, k.row / 5)); // 0=top row, 1=bottom row
      const col = Math.min(15, Math.max(0, Math.floor(nx * 16)));
      const colStart = Math.min(15, Math.max(0, Math.floor((k.x / 16.25) * 16)));
      const colEnd = Math.min(15, Math.max(colStart, Math.floor(((k.x + k.w - 0.01) / 16.25) * 16)));
      const dx = (cx - 8.125) / 8.125;
      const dy = (k.row - 2.5) / 2.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const fingerCol = FINGER_COLUMN_MAP[k.uiIndex] ?? 7;
      // Columns 1..6 sit above Spacebar (rows 4..0), while columns 0 & 7 span rows 5..0
      const maxRowForCol = fingerCol === 0 || fingerCol === 7 ? 5 : 4;
      const fingerRowFromBottom = fingerCol === 8 ? 0 : Math.max(0, Math.min(1, (maxRowForCol - k.row) / maxRowForCol));
      return { uiIndex: k.uiIndex, row: k.row, w: k.w, nx, ny, col, colStart, colEnd, dist, fingerCol, fingerRowFromBottom };
    });
  }

  setDemoAudible(audible) {
    this.demoAudioAudible = Boolean(audible);
    if (this.synthGain && this.audioCtx) {
      this.synthGain.gain.setTargetAtTime(this.demoAudioAudible ? 0.16 : 0.0, this.audioCtx.currentTime, 0.03);
    }
  }

  setTargetFps(fps) {
    this.targetFps = Math.max(5, Math.min(45, Number(fps) || 25));
    const intervalMs = Math.round(1000 / this.targetFps);
    if (this.worker) {
      this.worker.postMessage({ cmd: "rate", intervalMs });
    }
  }

  async start({ source = "demo", onFrame, onSpectrum, onStop }) {
    this.stop();
    this.sourceType = source;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("Trình duyệt không hỗ trợ Web Audio API.");
    }

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") await ctx.resume();

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = this.smoothing;
    analyser.minDecibels = -72;
    analyser.maxDecibels = -15;

    try {
      if (source === "system") {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          throw new Error("Trình duyệt không hỗ trợ thu âm thanh hệ thống/tab (getDisplayMedia).");
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: 16, height: 16, frameRate: 1 },
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          systemAudio: "include",
        });
        // Mute video track instead of stopping it (stopping video track on Windows Chromium
        // can immediately terminate the paired system audio capture track!)
        stream.getVideoTracks().forEach((vt) => {
          vt.enabled = false;
        });
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length === 0) {
          stream.getTracks().forEach((tr) => tr.stop());
          throw new Error("Chưa bật ô 'Chia sẻ âm thanh' (Share audio) khi chọn tab hoặc màn hình.");
        }
        this.mediaStream = stream;
        const srcNode = ctx.createMediaStreamSource(stream);
        srcNode.connect(analyser);
        audioTracks[0].addEventListener("ended", () => {
          this.stop();
          if (onStop) onStop();
        });
      } else if (source === "mic") {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("Trình duyệt không hỗ trợ thu âm từ Micro.");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        this.mediaStream = stream;
        const srcNode = ctx.createMediaStreamSource(stream);
        srcNode.connect(analyser);
      } else {
        // Offline built-in Web Audio synthesizer beat (124 BPM) for instant testing
        this._startDemoSynth(ctx, analyser);
      }
    } catch (err) {
      ctx.close().catch(() => {});
      throw err;
    }

    this.audioCtx = ctx;
    this.analyser = analyser;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);
    this.bands.fill(0);
    this.peaks.fill(0);
    this.ripples = [];
    this.sparkles.clear();
    this.prevColors.clear();
    this.running = true;
    this.lastHwSendMs = 0;
    let lastProcessMs = 0;
    let lastColors = null;

    const processAudioAndColors = (now) => {
      if (!this.running || !this.analyser) return null;
      this.analyser.smoothingTimeConstant = Math.max(0.1, Math.min(0.92, this.smoothing));
      this.analyser.getByteFrequencyData(this.freqData);
      this._computeBands();
      lastColors = this._renderColors();
      lastProcessMs = now;
      return lastColors;
    };

    // Dedicated background Web Worker keeps CMD 0x12 streaming to NT75 even when tab is hidden/minimized!
    const intervalMs = Math.round(1000 / Math.max(5, Math.min(45, this.targetFps)));
    const onBackgroundTick = () => {
      if (!this.running) return;
      const now = performance.now();
      const minInterval = 1000 / Math.max(5, Math.min(45, this.targetFps));
      if (now - this.lastHwSendMs < minInterval * 0.85) return;
      this.lastHwSendMs = now;
      const hidden = typeof document !== "undefined" && document.hidden;
      // Only recompute FFT here if rAF is paused (tab hidden) or hasn't run recently
      const colors = hidden || !lastColors || now - lastProcessMs > 30 ? processAudioAndColors(now) : lastColors;
      if (!colors) return;
      if (!hidden && onSpectrum) onSpectrum(this.bands, this.peaks);
      if (onFrame) onFrame(colors, true, hidden);
    };

    try {
      this.worker = new Worker(new URL("./music_worker.js", import.meta.url));
      this.worker.onmessage = onBackgroundTick;
      this.worker.postMessage({ cmd: "start", intervalMs });
    } catch (_) {
      this.worker = null;
      this.fallbackTimer = setInterval(onBackgroundTick, intervalMs);
    }

    // Smooth 60 FPS on-screen visual animation when tab is visible
    const rafTick = (now) => {
      if (!this.running) return;
      if (typeof document === "undefined" || !document.hidden) {
        const colors = processAudioAndColors(now);
        if (colors) {
          if (onSpectrum) onSpectrum(this.bands, this.peaks);
          if (onFrame) onFrame(colors, false, false);
        }
      }
      this.rafId = requestAnimationFrame(rafTick);
    };

    this.rafId = requestAnimationFrame(rafTick);
  }

  _startDemoSynth(ctx, analyser) {
    const master = ctx.createGain();
    master.gain.value = 1.0;
    master.connect(analyser);

    // Optional audible monitor so user can hear the beat while testing
    const monitor = ctx.createGain();
    monitor.gain.value = this.demoAudioAudible ? 0.16 : 0.0;
    master.connect(monitor);
    monitor.connect(ctx.destination);
    this.synthGain = monitor;

    const notes = [130.81, 164.81, 196.0, 261.63, 220.0, 196.0, 174.61, 146.83];
    let step = 0;

    const triggerStep = () => {
      if (!this.audioCtx || this.audioCtx.state === "closed") return;
      const now = ctx.currentTime;

      // Kick drum on steps 0, 4, 8, 12
      if (step % 4 === 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        g.gain.setValueAtTime(0.95, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Snare / hi-hat noise burst on off-beats
      if (step % 2 === 1) {
        const len = Math.floor(ctx.sampleRate * (step % 4 === 2 ? 0.1 : 0.05));
        const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = step % 4 === 3 ? 4200 : 1800;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(hp);
        hp.connect(g);
        g.connect(master);
        src.start(now);
      }

      // Melodic synth arp for mid/high FFT bands
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      const freq = notes[step % notes.length] * (step % 8 >= 4 ? 2 : 1);
      osc.frequency.setValueAtTime(freq, now);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2800, now);
      lp.frequency.exponentialRampToValueAtTime(500, now + 0.16);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.19);

      step = (step + 1) % 16;
    };

    triggerStep();
    this.synthTimer = setInterval(triggerStep, 121); // ~124 BPM 16th notes
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.worker) {
      try {
        this.worker.postMessage({ cmd: "stop" });
        this.worker.terminate();
      } catch (_) {}
      this.worker = null;
    }
    if (this.fallbackTimer !== null) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((tr) => tr.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.synthGain = null;
    this.sourceType = null;
  }

  _computeBands() {
    const bins = this.freqData.length; // 512 bins (~0..22kHz)
    // Logarithmic band edges from ~40Hz (bin 1) up to ~14kHz (bin ~320)
    const edges = [1, 2, 3, 5, 7, 10, 14, 19, 26, 36, 50, 68, 92, 125, 170, 230, Math.min(bins - 1, 320)];
    const noiseGate = 0.08;
    for (let b = 0; b < 16; b++) {
      const start = edges[b];
      const end = Math.max(start + 1, edges[b + 1]);
      let sum = 0;
      for (let i = start; i < end; i++) sum += this.freqData[i];
      const rawNorm = sum / (end - start) / 255;
      // Strict noise gate so silence / idle loopback drops cleanly to 0
      const gated = rawNorm <= noiseGate ? 0 : (rawNorm - noiseGate) / (1 - noiseGate);
      // Slight treble lift + contrast curve + user Gain (0.0..2.0) for tunable column/row height
      const lift = 0.92 + (b / 15) * 0.45;
      const gainMul = Math.max(0, Math.min(2.0, Number(this.gain) || 0));
      const val = gated <= 0 || gainMul <= 0
        ? 0
        : Math.min(1, Math.pow(gated, 1.15) * this.sensitivity * gainMul * lift);
      this.bands[b] = val < 0.015 ? 0 : val;
      if (this.bands[b] > this.peaks[b]) this.peaks[b] = this.bands[b];
      else this.peaks[b] = Math.max(0, this.peaks[b] - 0.021);
    }

    const bass = (this.bands[0] + this.bands[1] + this.bands[2]) / 3;
    if (bass - this.prevBass > 0.14 && bass > 0.45) {
      this.ripples.push({ r: 0, hue: (this.hueShift + Math.random() * 60) % 360, power: Math.min(1, bass * 1.2) });
      if (this.ripples.length > 6) this.ripples.shift();
    }
    this.prevBass = bass;
    this.hueShift = (this.hueShift + 0.9 + bass * 2.2) % 360;

    // Advance active ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].r += 0.065;
      this.ripples[i].power *= 0.93;
      if (this.ripples[i].r > 1.7 || this.ripples[i].power < 0.04) {
        this.ripples.splice(i, 1);
      }
    }
  }

  _paletteColor(pos01, intensity01, fingerCol = -1) {
    let base;
    if (this.palette === "fingers" && fingerCol >= 0 && fingerCol < FINGER_COLUMN_COLORS.length) {
      base = FINGER_COLUMN_COLORS[fingerCol];
    } else if (this.palette === "custom") {
      base = this.fgColor;
    } else if (this.palette === "cyber") {
      base = lerpRgb({ r: 255, g: 20, b: 147 }, { r: 0, g: 229, b: 255 }, pos01);
    } else if (this.palette === "fire") {
      base = pos01 < 0.5
        ? lerpRgb({ r: 255, g: 20, b: 0 }, { r: 255, g: 130, b: 0 }, pos01 * 2)
        : lerpRgb({ r: 255, g: 130, b: 0 }, { r: 255, g: 245, b: 60 }, (pos01 - 0.5) * 2);
    } else if (this.palette === "ocean") {
      base = lerpRgb({ r: 15, g: 60, b: 255 }, { r: 0, g: 255, b: 200 }, pos01);
    } else if (this.palette === "emerald") {
      base = lerpRgb({ r: 0, g: 255, b: 65 }, { r: 0, g: 220, b: 255 }, pos01);
    } else {
      // rainbow
      base = hslToRgb((pos01 * 280 + this.hueShift) % 360, 1.0, 0.5);
    }

    const bg = this.bgOff ? { r: 0, g: 0, b: 0 } : { r: this.bgColor.r * 0.35, g: this.bgColor.g * 0.35, b: this.bgColor.b * 0.35 };
    const k = Math.max(0, Math.min(1, intensity01));
    const mixed = {
      r: clamp255((bg.r + (base.r - bg.r) * k) * this.brightnessScale),
      g: clamp255((bg.g + (base.g - bg.g) * k) * this.brightnessScale),
      b: clamp255((bg.b + (base.b - bg.b) * k) * this.brightnessScale),
    };
    return mixed;
  }

  _renderColors() {
    const out = {};
    let totalEnergy = 0;
    for (let i = 0; i < 16; i++) totalEnergy += this.bands[i];
    const avgEnergy = totalEnergy / 16;
    const bass = (this.bands[0] + this.bands[1] + this.bands[2]) / 3;
    const treble = (this.bands[10] + this.bands[11] + this.bands[12] + this.bands[13]) / 4;

    if (this.style === "sparkle") {
      // Decay existing sparkles and spawn new ones on treble/beat energy
      for (const [uiIdx, sp] of this.sparkles.entries()) {
        sp.life *= 0.84;
        if (sp.life < 0.05) this.sparkles.delete(uiIdx);
      }
      const spawns = Math.floor((avgEnergy + treble) * 7);
      for (let s = 0; s < spawns; s++) {
        const pick = this.keyCoords[Math.floor(Math.random() * this.keyCoords.length)];
        this.sparkles.set(pick.uiIndex, { life: 1.0, pos: Math.random() });
      }
    }

    // Temporal RGB smoothing factors: snappy attack on beat, ~1.5x smoother fade-out decay
    const smoothFactor = Math.max(0.15, Math.min(0.90, this.smoothing * 0.84));
    const attackAlpha = 1 - smoothFactor * 0.38;
    const decayAlpha = Math.max(0.10, Math.min(0.42, (1 - smoothFactor) * 0.68));

    // Precompute crisp horizontal (row-based) jagged EQ lengths (0..16 keys) for "spectrum"
    // Each of the 6 rows has its own frequency band, with clear ~2-key horizontal zig-zag separation
    let spectrumRowReach = null;
    let spectrumRowPeaks = null;
    if (this.style === "spectrum") {
      // Map 6 rows (row 0 = F-row Treble .. row 5 = Space Sub-bass) to the 16 FFT bands
      const rowBandRanges = [
        [13, 15, 0.84], // Row 0 (F1-F12): Treble — lower
        [10, 12, 1.14], // Row 1 (1-0): High-Mid — strong
        [7, 9, 1.16],   // Row 2 (QWERTY): Mid — clearly higher than F-row
        [4, 6, 0.96],   // Row 3 (ASDF): Low-Mid
        [2, 3, 1.05],   // Row 4 (ZXCV): Bass
        [0, 1, 0.90],   // Row 5 (Space): Sub-bass — reaches Space cleanly on beats
      ];
      const rowZigZag = [-1.1, 1.1, -0.35, -1.15, 1.05, -0.4];
      const rawRowVals = new Float32Array(6);
      spectrumRowPeaks = new Float32Array(6);
      for (let r = 0; r < 6; r++) {
        const [b0, b1, mul] = rowBandRanges[r];
        let sum = 0;
        let pSum = 0;
        const cnt = b1 - b0 + 1;
        for (let b = b0; b <= b1; b++) {
          sum += this.bands[b];
          pSum += this.peaks[b];
        }
        const v = (sum / cnt) * mul;
        rawRowVals[r] = v <= 0.025 ? 0 : Math.min(1, v);
        spectrumRowPeaks[r] = Math.min(1, (pSum / cnt) * mul);
      }

      spectrumRowReach = new Float32Array(6);
      for (let r = 0; r < 6; r++) {
        const v = rawRowVals[r];
        if (v <= 0) {
          spectrumRowReach[r] = 0;
          continue;
        }
        const up = r > 0 ? rawRowVals[r - 1] : v;
        const dn = r < 5 ? rawRowVals[r + 1] : v;
        const localAvg = (up + v + dn) / 3;
        // Amplify row-to-row contrast + tuned zig-zag offset between adjacent rows
        const localContrast = (v - localAvg) * 2.2;
        const zigzagU = rowZigZag[r] * Math.min(1, v * 1.6);
        const baseKeys = Math.pow(v, 0.78) * 14.5 + localContrast * 4.5 + zigzagU;
        spectrumRowReach[r] = Math.max(1, Math.min(16.25, Math.round(baseKeys)));
      }
    }

    for (const k of this.keyCoords) {
      let intensity = 0;
      let colorPos = k.nx;

      if (this.style === "spectrum") {
        // Horizontal 6-row jagged Equalizer (Left -> Right) with crisp ~2-key row separation
        const reach = spectrumRowReach[k.row];
        const keyPosU = k.nx * 16.25; // physical center x in key units (Space = 6.875u)
        const peakU = spectrumRowPeaks[k.row] > 0.12
          ? Math.min(16.25, Math.round(Math.pow(spectrumRowPeaks[k.row], 0.78) * 15))
          : 0;

        if (reach > 0 && keyPosU <= reach) {
          const isTip = reach - keyPosU < 1.15;
          intensity = isTip ? 1.0 : 0.86;
          if (k.row === 5) intensity *= 0.75; // Keep Spacebar row slightly softer
        } else if (peakU > reach + 0.5 && Math.abs(keyPosU - peakU) < 0.75) {
          // Crisp 1-key peak-hold dot ahead of the bar
          intensity = k.row === 5 ? 0.45 : 0.6;
        }
        colorPos = this.palette === "fire" ? k.nx : (k.ny * 0.65 + k.nx * 0.35);
      } else if (this.style === "finger_cols") {
        // 10-Finger slanted columns with fractional row anti-aliasing, strictly 0 when silent
        if (k.fingerCol === 8) {
          const e = bass * 0.85 + avgEnergy * 0.45;
          intensity = e > 0.025 ? Math.min(1, e) : 0;
          colorPos = 0.5;
        } else {
          const b0 = k.fingerCol * 2;
          const b1 = Math.min(15, b0 + 1);
          const level = (this.bands[b0] + this.bands[b1]) * 0.5;
          const maxRow = k.fingerCol === 0 || k.fingerCol === 7 ? 5 : 4;
          const numRows = maxRow + 1;
          const rowBottom = (maxRow - k.row) / numRows;
          const rowStep = 1 / numRows;
          const height = level * 1.12;
          if (level > 0.015 && height > rowBottom) {
            const frac = Math.min(1, (height - rowBottom) / rowStep);
            intensity = Math.pow(frac, 0.78);
          } else {
            const peakPos = Math.max(this.peaks[b0], this.peaks[b1]);
            const rowCenter = rowBottom + rowStep * 0.5;
            const peakDist = Math.abs(rowCenter - peakPos);
            if (peakPos > 0.1 && peakDist < rowStep * 0.85) {
              intensity = Math.max(intensity, (1 - peakDist / (rowStep * 0.85)) * 0.8);
            }
          }
          colorPos = this.palette === "fire" ? rowBottom + rowStep * 0.5 : (k.fingerCol / 7) * 0.85 + (1 - k.ny) * 0.15;
        }
      } else if (this.style === "mirror") {
        // Symmetrical center-out waveform with smooth edge feathering
        const symDist = Math.abs(k.nx - 0.5) * 2;
        const bandPos = symDist * 15;
        const bLo = Math.min(15, Math.floor(bandPos));
        const bHi = Math.min(15, bLo + 1);
        const level = this.bands[bLo] + (this.bands[bHi] - this.bands[bLo]) * (bandPos - bLo);
        const vDist = Math.abs(k.ny - 0.5) * 2;
        const reach = level * 1.18;
        if (level > 0.015 && reach > vDist - 0.18) {
          intensity = Math.max(0, Math.min(1, (reach - vDist + 0.18) / 0.36));
        }
        colorPos = symDist * 0.82 + (1 - vDist) * 0.18;
      } else if (this.style === "pulse") {
        // Whole keyboard pulses with bass + smooth horizontal hue wave
        const wave = 0.85 + 0.15 * Math.sin(k.nx * Math.PI * 2 + this.hueShift * 0.05);
        const e = (bass * 0.85 + avgEnergy * 0.45) * wave;
        intensity = e > 0.025 ? Math.min(1, e) : 0;
        colorPos = (k.nx * 0.55 + (1 - k.ny) * 0.15 + bass * 0.3) % 1;
      } else if (this.style === "ripple") {
        // Expanding glowing rings from center on beats
        let ringSum = 0;
        for (const rp of this.ripples) {
          const delta = Math.abs(k.dist - rp.r);
          if (delta < 0.34) {
            ringSum = Math.max(ringSum, (1 - delta / 0.34) * rp.power);
          }
        }
        const ambient = bass > 0.03 ? bass * 0.22 * (1 - Math.min(1, k.dist * 0.7)) : 0;
        intensity = Math.min(1, Math.max(ringSum, ambient));
        colorPos = Math.min(1, k.dist * 0.85);
      } else if (this.style === "vu") {
        // Smooth horizontal left-to-right VU bar with soft leading edge
        const vu = avgEnergy > 0.015 ? Math.min(1, avgEnergy * 1.45) : 0;
        const feather = 0.12;
        if (vu > 0.02 && vu + feather > k.nx) {
          intensity = Math.max(0, Math.min(1, (vu - k.nx + feather) / (feather * 1.5)));
        }
        colorPos = k.nx;
      } else if (this.style === "sparkle") {
        const sp = this.sparkles.get(k.uiIndex);
        intensity = sp ? sp.life : (bass > 0.03 ? bass * 0.18 : 0);
        colorPos = sp ? sp.pos : k.nx;
      } else if (this.style === "f75_audio_dance") {
        // Soft dancing bars rising smoothly from bottom with gentle sine sway
        const bIdx = Math.min(15, Math.floor(k.nx * 16));
        const lvl = this.bands[bIdx];
        const rowFromBottom = (5 - k.row) / 5;
        const sway = 0.06 * Math.sin(k.nx * 8 + this.hueShift * 0.06);
        const h = lvl * 1.15 + sway;
        if (lvl > 0.02 && h > rowFromBottom) {
          intensity = Math.min(1, 0.35 + (h - rowFromBottom) * 2.2);
        }
        colorPos = (k.nx * 0.7 + (1 - k.ny) * 0.3) % 1;
      } else if (this.style === "f75_dazzling_rock") {
        // High-energy rock strobe: explosive bass core + treble corner flashes
        const treble = (this.bands[11] + this.bands[12] + this.bands[13] + this.bands[14]) * 0.25;
        const flash = Math.pow(Math.min(1, bass * 1.25), 1.4);
        const edgeBoost = k.dist > 0.55 ? treble * 1.3 : 0;
        const jitter = 0.75 + 0.25 * Math.sin(k.uiIndex * 11.7 + this.hueShift * 0.35);
        intensity = Math.min(1, (flash * 0.85 + edgeBoost) * jitter);
        colorPos = (k.dist * 0.6 + bass * 0.5 + this.hueShift * 0.01) % 1;
      } else if (this.style === "f75_clouds_snow") {
        // Falling snow dots on top + soft rolling bass clouds at bottom
        const snowPhase = (k.uiIndex * 0.37 + this.hueShift * 0.035) % 1;
        const snow = snowPhase > 0.84 ? ((snowPhase - 0.84) / 0.16) * Math.min(1, avgEnergy * 1.6 + 0.15) : 0;
        const cloudRow = k.row >= 3 ? bass * (0.45 + 0.55 * (k.row - 2) / 3) * (0.7 + 0.3 * Math.sin(k.nx * 6 + this.hueShift * 0.04)) : 0;
        intensity = Math.min(1, Math.max(snow, cloudRow));
        colorPos = snow > cloudRow ? 0.58 : (k.nx * 0.5 + 0.5);
      } else if (this.style === "f75_light_field") {
        // Vocal/mid-range moving light field sweeping smoothly across the board
        const mid = (this.bands[4] + this.bands[5] + this.bands[6] + this.bands[7] + this.bands[8]) * 0.2;
        const focusX = 0.5 + 0.38 * Math.sin(this.hueShift * 0.035);
        const focusY = 0.5 + 0.25 * Math.cos(this.hueShift * 0.025);
        const d = Math.hypot((k.nx - focusX) * 1.4, k.ny - focusY);
        const field = Math.max(0, 1 - d / (0.35 + mid * 0.95));
        intensity = mid > 0.02 ? Math.min(1, field * (0.4 + mid * 1.1)) : 0;
        colorPos = (d * 0.8 + k.nx * 0.2) % 1;
      } else if (this.style === "f75_gurgling_stream") {
        // Flowing left-to-right meandering stream whose thickness follows energy
        const waveY = 0.5 + 0.34 * Math.sin(k.nx * Math.PI * 2.2 - this.hueShift * 0.075);
        const bandWidth = 0.16 + avgEnergy * 0.42;
        const distY = Math.abs(k.ny - waveY);
        if (avgEnergy > 0.02 && distY < bandWidth) {
          intensity = Math.min(1, (1 - distY / bandWidth) * (0.45 + avgEnergy * 1.1));
        }
        colorPos = (k.nx * 0.75 + this.hueShift * 0.008) % 1;
      } else if (this.style === "f75_blooming") {
        // Passionate radial petal bloom expanding from center on beats
        const ang = Math.atan2(k.ny - 0.5, k.nx - 0.5);
        const petals = 0.7 + 0.3 * Math.cos(ang * 5 - this.hueShift * 0.06);
        const radius = (bass * 0.95 + avgEnergy * 0.45) * 1.15 * petals;
        if (radius > 0.05 && k.dist < radius) {
          intensity = Math.min(1, (1 - k.dist / Math.max(0.1, radius)) * 0.65 + 0.35);
        }
        colorPos = ((ang / (Math.PI * 2) + 1) * 0.5 + k.dist * 0.5) % 1;
      } else if (this.style === "f75_pearl_jade") {
        // Bouncing bright pearls scattered by frequency bands + sparkle bursts
        const sp = this.sparkles.get(k.uiIndex);
        const bIdx = Math.min(15, Math.floor(k.nx * 16));
        const lvl = this.bands[bIdx];
        const targetRow = 5 - Math.min(5, Math.floor(lvl * 6));
        const pearl = lvl > 0.06 && Math.abs(k.row - targetRow) < 0.6 ? Math.min(1, lvl * 1.35) : 0;
        intensity = Math.min(1, Math.max(pearl, sp ? sp.life * 0.95 : 0));
        colorPos = sp ? sp.pos : (bIdx / 15);
      } else if (this.style === "f75_clouds_moon") {
        // Glowing moon halo in center surrounded by drifting reactive clouds
        const moon = Math.max(0, 1 - k.dist / (0.28 + bass * 0.48));
        const drift = 0.5 + 0.5 * Math.sin(k.nx * 5.5 - this.hueShift * 0.04 + k.ny * 2.5);
        const clouds = avgEnergy > 0.02 ? drift * avgEnergy * 0.85 : 0;
        intensity = Math.min(1, Math.max(moon * (0.3 + bass * 0.9), clouds));
        colorPos = moon > clouds ? 0.14 : (0.55 + k.nx * 0.35);
      } else if (this.style === "f75_mountains_water") {
        // Peaked mountain silhouette EQ on rows 0..3 + shimmering water reflection on rows 4..5
        const bIdx = Math.min(15, Math.floor(k.nx * 16));
        const lvl = this.bands[bIdx];
        if (k.row <= 3) {
          const peakH = (3 - k.row) / 3;
          if (lvl > 0.02 && lvl * 1.15 > peakH) {
            intensity = Math.min(1, 0.4 + (lvl * 1.15 - peakH) * 2.0);
          }
          colorPos = 0.32 + k.nx * 0.35;
        } else {
          const ripple = 0.55 + 0.45 * Math.sin(k.nx * 12 + this.hueShift * 0.09 + k.row * 2);
          intensity = lvl > 0.02 ? Math.min(0.85, lvl * ripple * 0.95) : 0;
          colorPos = 0.58 + k.nx * 0.2;
        }
      } else if (this.style === "f75_raining_silk") {
        // Silky vertical rain curtains whose speed & density follow volume
        const colSeed = Math.sin(Math.floor(k.nx * 16) * 17.3 + 2.1) * 43758.5453;
        const offset = colSeed - Math.floor(colSeed);
        const dropY = ((this.hueShift * 0.045 * (0.8 + avgEnergy * 1.4) + offset * 6) % 7) - 0.5;
        const dist = dropY - k.row;
        if (avgEnergy > 0.015 && dist >= 0 && dist < 2.6) {
          const fade = 1 - dist / 2.6;
          intensity = Math.min(1, fade * fade * (0.35 + avgEnergy * 1.25));
        }
        colorPos = (k.nx * 0.6 + k.ny * 0.4) % 1;
      }

      // Hardware LED low-end cutoff (~5% of max 255 = 13) to prevent dim/muddy LED glow
      const LED_MIN_CUTOFF = 13; // ~0.05 * 255
      if (this.bgOff && intensity < 0.05) {
        intensity = 0;
      }

      const target = this._paletteColor(colorPos, intensity, k.fingerCol);
      const prev = this.prevColors.get(k.uiIndex);
      if (prev) {
        const targetLum = target.r + target.g + target.b;
        const prevLum = prev.r + prev.g + prev.b;
        const a = targetLum >= prevLum ? attackAlpha : decayAlpha;
        let nr = prev.r + (target.r - prev.r) * a;
        let ng = prev.g + (target.g - prev.g) * a;
        let nb = prev.b + (target.b - prev.b) * a;
        const maxCh = Math.max(nr, ng, nb);
        // Snap cleanly to pure 0 when decaying below 5% threshold so LEDs turn completely off
        if (this.bgOff && targetLum === 0 && maxCh < LED_MIN_CUTOFF) {
          nr = 0; ng = 0; nb = 0;
        }
        prev.r = nr; prev.g = ng; prev.b = nb;
        if (this.bgOff && Math.max(nr, ng, nb) < LED_MIN_CUTOFF) {
          out[k.uiIndex] = { r: 0, g: 0, b: 0 };
        } else {
          out[k.uiIndex] = { r: clamp255(nr), g: clamp255(ng), b: clamp255(nb) };
        }
      } else {
        const initColor = this.bgOff && Math.max(target.r, target.g, target.b) < LED_MIN_CUTOFF
          ? { r: 0, g: 0, b: 0 }
          : target;
        this.prevColors.set(k.uiIndex, { r: initColor.r, g: initColor.g, b: initColor.b });
        out[k.uiIndex] = initColor;
      }
    }

    return out;
  }
}
