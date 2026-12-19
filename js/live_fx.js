/**
 * NT75 & F-englingdu F75 — Custom Live FX & Multi-Layer Overlay Engine
 * Streams real-time RGB to RAM (NT75 CMD 0x12 / F75 CMD 0x08) — Zero Flash Wear!
 * 100% Offline • Zero External Libraries • Runs smoothly in background via Web Worker
 */
import { NT75_LAYOUT } from "./layout.js";

export const LIVE_FX_MAX_LAYERS = 8;

export const LIVE_FX_EFFECTS = [
  { id: "lovestory", vi: "Love Story (Xoắn ốc → ECG → Tim → LOVE)", en: "Love Story (Spiral → ECG → Heart → LOVE)" },
  { id: "matrix", vi: "Mưa Ma Trận (Matrix Rain)", en: "Matrix Rain" },
  { id: "fire", vi: "Lửa cháy bập bùng (Fire)", en: "Ember Fire" },
  { id: "aurora", vi: "Cực quang (Aurora Borealis)", en: "Aurora Borealis" },
  { id: "plasma", vi: "Sóng Plasma đa sắc (Plasma)", en: "Cyber Plasma" },
  { id: "meteor", vi: "Mưa sao băng (Meteor Shower)", en: "Meteor Shower" },
  { id: "heartbeat", vi: "Trái tim đập (Heartbeat 2D)", en: "2D Heartbeat Pulse" },
];

export const LIVE_FX_LAYER_CATEGORIES = [
  { id: "basic", vi: "Hiệu ứng cơ bản", en: "Basic Effects" },
  { id: "helper", vi: "Hiệu ứng bổ trợ", en: "Overlay Helpers" },
  { id: "single", vi: "Live FX đơn lớp", en: "Single Live FX" },
];

export const LIVE_FX_LAYER_EFFECTS = [
  // 1. Hiệu ứng cơ bản (mặc định màu Trắng #FFFFFF + nền trong suốt để ghép lớp cực sạch)
  { id: "basic_rain", category: "basic", vi: "Mưa rơi (Rain Drops)", en: "Rain Drops" },
  { id: "basic_stars", category: "basic", vi: "Sao lấp lánh (Stars Twinkle)", en: "Stars Twinkle" },
  { id: "basic_snake", category: "basic", vi: "Rắn săn mồi (Retro Snake)", en: "Retro Snake" },
  { id: "basic_scan", category: "basic", vi: "Quét sáng ngang (Retinue Scanning)", en: "Retinue Scanning" },
  { id: "basic_sine", category: "basic", vi: "Sóng hình Sin (Sine Wave)", en: "Sine Wave" },
  { id: "basic_reaction", category: "basic", vi: "Phản hồi phím (Reaction)", en: "Key Reaction" },
  { id: "basic_ripples", category: "basic", vi: "Gợn sóng khi nhấn (Ripples)", en: "Key Ripples" },
  { id: "basic_rowflash", category: "basic", vi: "Tia sáng theo hàng (Row Flash)", en: "Row Flash" },

  // 2. Hiệu ứng bổ trợ (chuyên ghép lớp / nhấn vùng)
  { id: "wave", category: "helper", vi: "Sóng cầu vồng (Rainbow Wave)", en: "Rainbow Wave" },
  { id: "breath", category: "helper", vi: "Nhịp thở màu (Breath Pulse)", en: "Breath Pulse" },
  { id: "sparkle", category: "helper", vi: "Lấp lánh ngẫu nhiên (Sparkle)", en: "Random Sparkle" },
  { id: "solid", category: "helper", vi: "Màu tĩnh / Nhấn vùng (Solid)", en: "Solid Highlight" },

  // 3. Hiệu ứng Live FX đơn lớp
  ...LIVE_FX_EFFECTS.map((fx) => ({ ...fx, category: "single" })),
];

export const LIVE_FX_BLEND_MODES = [
  { id: "normal", vi: "Normal (Đè lớp)", en: "Normal" },
  { id: "add", vi: "Add (Cộng sáng)", en: "Add (Glow)" },
  { id: "screen", vi: "Screen (Hòa sáng dịu)", en: "Screen" },
  { id: "multiply", vi: "Multiply (Nhân lọc màu)", en: "Multiply" },
];

export const LIVE_FX_ZONES = [
  { id: "all", vi: "Toàn bộ bàn phím", en: "Full Keyboard" },
  { id: "wasd", vi: "Cụm phím WASD", en: "WASD Cluster" },
  { id: "arrows", vi: "Cụm mũi tên (Arrows)", en: "Arrow Keys" },
  { id: "frow", vi: "Hàng F (Esc – F12)", en: "Function Row (Esc–F12)" },
  { id: "alphas", vi: "Khu vực phím chữ (A–Z)", en: "Alpha Keys (A–Z)" },
  { id: "mods", vi: "Phím chức năng (Modifiers)", en: "Modifiers" },
  { id: "center", vi: "Vùng trung tâm (Heart/Center)", en: "Center Zone" },
  { id: "custom", vi: "✨ Chọn phím tùy chỉnh...", en: "✨ Custom Selected Keys..." },
];

// Centered 5-row flat 2D heart (Rows 1..5 starting from Space)
const HEART_UI_SET = new Set([
  25, 26, 28, 29,              // Row 1: 4, 5  (gap 6)  7, 8
  45, 46, 47, 48, 49, 50,      // Row 2: E, R, T, Y, U, I
  67, 68, 69, 70,              // Row 3: F, G, H, J
  88, 89, 90,                  // Row 4: V, B, N
  108,                         // Row 5: Space
]);

const ZONE_SETS = {
  wasd: new Set([44, 64, 65, 66]),
  arrows: new Set([96, 113, 114, 115]),
  frow: new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
  alphas: new Set([
    43, 44, 45, 46, 47, 48, 49, 50, 51, 52,
    64, 65, 66, 67, 68, 69, 70, 71, 72,
    85, 86, 87, 88, 89, 90, 91,
  ]),
  mods: new Set([34, 42, 63, 75, 84, 95, 105, 106, 107, 108, 109, 110, 112]),
  center: HEART_UI_SET,
};

export function createLiveFxLayer(overrides = {}) {
  return {
    id: overrides.id || `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    enabled: overrides.enabled !== undefined ? Boolean(overrides.enabled) : true,
    effect: overrides.effect || "aurora",
    blend: overrides.blend || "add",
    opacity: overrides.opacity !== undefined ? clamp01(Number(overrides.opacity)) : 1.0,
    speed: overrides.speed !== undefined ? Math.max(0.2, Math.min(3.0, Number(overrides.speed))) : 1.0,
    useCustomColors: Boolean(overrides.useCustomColors),
    colorA: overrides.colorA ? { ...overrides.colorA } : { r: 0, g: 229, b: 255 },
    colorB: overrides.colorB ? { ...overrides.colorB } : { r: 120, g: 0, b: 255 },
    zone: overrides.zone || "all",
    customKeys: Array.isArray(overrides.customKeys) ? overrides.customKeys.map(Number) : [],
  };
}

export const LIVE_FX_PRESETS = {
  cyberpunk: () => [
    createLiveFxLayer({ effect: "aurora", blend: "normal", opacity: 0.75, speed: 0.8, zone: "all" }),
    createLiveFxLayer({ effect: "matrix", blend: "add", opacity: 0.9, speed: 1.2, useCustomColors: true, colorA: { r: 0, g: 255, b: 170 }, colorB: { r: 0, g: 0, b: 0 }, zone: "all" }),
  ],
  ember_meteor: () => [
    createLiveFxLayer({ effect: "fire", blend: "normal", opacity: 0.85, speed: 1.0, zone: "all" }),
    createLiveFxLayer({ effect: "meteor", blend: "screen", opacity: 1.0, speed: 1.3, useCustomColors: true, colorA: { r: 90, g: 220, b: 255 }, colorB: { r: 0, g: 0, b: 0 }, zone: "all" }),
  ],
  gaming_wasd: () => [
    createLiveFxLayer({ effect: "plasma", blend: "normal", opacity: 0.45, speed: 0.7, zone: "all" }),
    createLiveFxLayer({ effect: "solid", blend: "normal", opacity: 1.0, useCustomColors: true, colorA: { r: 255, g: 45, b: 85 }, colorB: { r: 0, g: 0, b: 0 }, zone: "wasd" }),
    createLiveFxLayer({ effect: "breath", blend: "add", opacity: 0.95, speed: 1.4, useCustomColors: true, colorA: { r: 0, g: 230, b: 255 }, colorB: { r: 0, g: 0, b: 0 }, zone: "arrows" }),
  ],
};

// Love Story storyboard masks (verified on 82-key NT75 layout)
const LS_ECG_FULL = new Set([63, 64, 65, 86, 45, 25, 46, 67, 88, 68, 69, 70, 71, 72, 73, 74, 75, 58]);
const LS_ECG_LEFT = new Set([63, 64, 65, 86, 45, 25, 46, 67, 88, 68]);
const LS_HEART_RIGHT = new Set([
  29, 30, 32, 33,              // Row 1: 8, 9 (gap 0) -, =
  49, 50, 51, 52, 53, 54,      // Row 2: U, I, O, P, [, ]
  70, 71, 72, 73, 74,          // Row 3: J, K, L, ;, '
  91, 92, 93, 94,              // Row 4: M, ,, ., /
  110,                         // Row 5: Fn (bottom tip)
]);
const LS_LOVE_KEYS = new Set([
  0, 21, 42, 63, 84, 85,                    // L
  2, 3, 23, 25, 44, 46, 65, 67, 87, 88,     // O
  5, 8, 26, 29, 47, 50, 68, 70, 90,         // V
  10, 11, 12, 31, 52, 53, 54, 73, 94, 95,   // E
]);

function buildSpiralOrderMap(keys) {
  // Peel rings clockwise from outside to center using (row, cx)
  const remaining = new Map(keys.map((k) => [k.uiIndex, k]));
  const order = new Map();
  let idx = 0;
  let top = 0, bottom = 5;
  while (remaining.size > 0 && top <= bottom) {
    // 1. Top row left -> right
    const topKeys = [...remaining.values()].filter((k) => k.row === top).sort((a, b) => a.cx - b.cx);
    for (const k of topKeys) { order.set(k.uiIndex, idx++); remaining.delete(k.uiIndex); }
    top++;
    if (remaining.size === 0) break;

    // 2. Rightmost remaining key of each row top -> bottom
    for (let r = top; r <= bottom; r++) {
      const rowKeys = [...remaining.values()].filter((k) => k.row === r).sort((a, b) => b.cx - a.cx);
      if (rowKeys.length) { order.set(rowKeys[0].uiIndex, idx++); remaining.delete(rowKeys[0].uiIndex); }
    }
    if (remaining.size === 0) break;

    // 3. Bottom row right -> left
    const botKeys = [...remaining.values()].filter((k) => k.row === bottom).sort((a, b) => b.cx - a.cx);
    for (const k of botKeys) { order.set(k.uiIndex, idx++); remaining.delete(k.uiIndex); }
    bottom--;
    if (remaining.size === 0) break;

    // 4. Leftmost remaining key of each row bottom -> top
    for (let r = bottom; r >= top; r--) {
      const rowKeys = [...remaining.values()].filter((k) => k.row === r).sort((a, b) => a.cx - b.cx);
      if (rowKeys.length) { order.set(rowKeys[0].uiIndex, idx++); remaining.delete(rowKeys[0].uiIndex); }
    }
  }
  return order;
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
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
  return {
    r: clamp255((r + m) * 255),
    g: clamp255((g + m) * 255),
    b: clamp255((b + m) * 255),
  };
}

function lerpRgb(a, b, t) {
  const k = clamp01(t);
  return {
    r: clamp255(a.r + (b.r - a.r) * k),
    g: clamp255(a.g + (b.g - a.g) * k),
    b: clamp255(a.b + (b.b - a.b) * k),
  };
}

function blendChannel(base, top, mode) {
  if (mode === "add") return Math.min(255, base + top);
  if (mode === "screen") return 255 - ((255 - base) * (255 - top)) / 255;
  if (mode === "multiply") return (base * top) / 255;
  return top; // normal
}

function isKeyInLayerZone(uiIndex, layer) {
  if (!layer || !layer.zone || layer.zone === "all") return true;
  if (layer.zone === "custom") {
    return Array.isArray(layer.customKeys) && layer.customKeys.includes(uiIndex);
  }
  const set = ZONE_SETS[layer.zone];
  return set ? set.has(uiIndex) : true;
}

export class LiveFxEngine {
  constructor() {
    this.running = false;
    this.mode = "single"; // "single" | "layers"
    this.effect = "matrix";
    this.speed = 1.0; // 0.3 .. 3.0
    this.brightness = 1.0; // 0.1 .. 1.0
    this.targetFps = 25; // 10 .. 40
    this.useCustomColors = false;
    this.colorA = { r: 0, g: 255, b: 100 };
    this.colorB = { r: 0, g: 30, b: 85 };

    // Up to 8 stacked overlay layers (bottom-to-top compositing)
    this.layers = LIVE_FX_PRESETS.cyberpunk();

    this.worker = null;
    this.fallbackTimer = null;
    this.rafId = null;
    this.onFrame = null;
    this.lastHwSendMs = 0;
    this.lastStepMs = 0;
    this.simTime = 0;

    this.keys = [];
    this._lastSentRgb = new Uint8Array(0);
    this._hasLastSent = false;
    this.setLayout(NT75_LAYOUT);

    // Stateful effect buffers
    this._matrixDrops = [];
    this._meteors = [];
    this._keyPulses = [];
    this._fireNoise = new Float32Array(16 * 6);
    this._resetEffectState();
  }

  setLayout(layoutArray) {
    const src = Array.isArray(layoutArray) && layoutArray.length > 0 ? layoutArray : NT75_LAYOUT;
    this._keyByUi = new Map();
    this.keys = src.map((k) => {
      const cx = k.x + k.w * 0.5;
      const nx = clamp01(cx / 16.25);
      const ny = clamp01(k.row / 5);
      const item = {
        uiIndex: k.uiIndex,
        row: k.row,
        cx,
        nx,
        ny,
        col: Math.min(15, Math.max(0, Math.floor(cx))),
      };
      this._keyByUi.set(k.uiIndex, item);
      return item;
    });
    this._spiralOrder = buildSpiralOrderMap(this.keys);
    this._lastSentRgb = new Uint8Array(this.keys.length * 3);
    this._hasLastSent = false;
  }

  triggerKeyPulse(uiIndex) {
    const k = this._keyByUi && this._keyByUi.get(uiIndex);
    if (!k) return;
    this._keyPulses.push({ uiIndex: k.uiIndex, cx: k.cx, row: k.row, t0: this.simTime });
    if (this._keyPulses.length > 24) this._keyPulses.shift();
  }

  _hasFrameChanged(colors) {
    let changed = !this._hasLastSent;
    const prev = this._lastSentRgb;
    for (let i = 0; i < this.keys.length; i++) {
      const c = colors[this.keys[i].uiIndex];
      const r = c ? c.r : 0;
      const g = c ? c.g : 0;
      const b = c ? c.b : 0;
      const off = i * 3;
      if (prev[off] !== r || prev[off + 1] !== g || prev[off + 2] !== b) {
        changed = true;
        prev[off] = r;
        prev[off + 1] = g;
        prev[off + 2] = b;
      }
    }
    if (changed) this._hasLastSent = true;
    return changed;
  }

  _resetEffectState() {
    this._matrixDrops = Array.from({ length: 16 }, (_, i) => ({
      y: -Math.random() * 8 - (i % 3) * 0.7,
      speed: 2.2 + Math.random() * 2.6,
      len: 2.4 + Math.random() * 2.4,
    }));

    this._meteors = Array.from({ length: 4 }, (_, i) => ({
      x: -Math.random() * 14 - i * 4,
      row: i % 6,
      speed: 8 + Math.random() * 6,
      len: 3.5 + Math.random() * 2.5,
      hue: (i * 85 + 190) % 360,
    }));

    for (let i = 0; i < this._fireNoise.length; i++) {
      this._fireNoise[i] = Math.random();
    }
  }

  setTargetFps(fps) {
    this.targetFps = Math.max(10, Math.min(40, Number(fps) || 25));
    const intervalMs = Math.round(1000 / this.targetFps);
    if (this.worker) {
      this.worker.postMessage({ cmd: "rate", intervalMs });
    } else if (this.fallbackTimer) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = setInterval(() => this._onBackgroundTick(), intervalMs);
    }
  }

  start({ onFrame }) {
    this.stop();
    this.onFrame = onFrame || null;
    this.running = true;
    this.lastHwSendMs = 0;
    this.lastStepMs = performance.now();
    this._hasLastSent = false;
    this._resetEffectState();

    const intervalMs = Math.round(1000 / this.targetFps);
    try {
      this.worker = new Worker("./js/music_worker.js");
      this.worker.onmessage = () => this._onBackgroundTick();
      this.worker.postMessage({ cmd: "start", intervalMs });
    } catch (_) {
      this.worker = null;
      this.fallbackTimer = setInterval(() => this._onBackgroundTick(), intervalMs);
    }

    const rafTick = (now) => {
      if (!this.running) return;
      if (!document.hidden) {
        this._advanceSimulation(now);
        const colors = this.computeFrame();
        if (this.onFrame) this.onFrame(colors, false, false);
      }
      this.rafId = requestAnimationFrame(rafTick);
    };
    this.rafId = requestAnimationFrame(rafTick);
  }

  stop() {
    this.running = false;
    this._hasLastSent = false;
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
    if (this.fallbackTimer) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    this.onFrame = null;
  }

  _onBackgroundTick() {
    if (!this.running) return;
    const now = performance.now();
    const minInterval = 1000 / this.targetFps;
    if (now - this.lastHwSendMs < minInterval * 0.85) return;
    this.lastHwSendMs = now;
    this._advanceSimulation(now);
    const colors = this.computeFrame();
    const shouldSendHw = this._hasFrameChanged(colors);
    if (this.onFrame) this.onFrame(colors, shouldSendHw, document.hidden);
  }

  _advanceSimulation(now) {
    const rawDt = Math.max(0, Math.min(0.1, (now - this.lastStepMs) / 1000));
    this.lastStepMs = now;
    const dt = rawDt * this.speed;
    this.simTime += dt;

    const needMatrix =
      (this.mode === "single" && this.effect === "matrix") ||
      (this.mode === "layers" && this.layers.some((l) => l.enabled && (l.effect === "matrix" || l.effect === "basic_rain")));
    const needMeteor =
      (this.mode === "single" && this.effect === "meteor") ||
      (this.mode === "layers" && this.layers.some((l) => l.enabled && l.effect === "meteor"));

    if (needMatrix) {
      for (const d of this._matrixDrops) {
        d.y += d.speed * dt;
        if (d.y - d.len > 6.2) {
          d.y = -Math.random() * 3.5;
          d.speed = 2.2 + Math.random() * 2.6;
          d.len = 2.4 + Math.random() * 2.4;
        }
      }
    }
    if (needMeteor) {
      for (const m of this._meteors) {
        m.x += m.speed * dt;
        if (m.x - m.len > 17.5) {
          m.x = -Math.random() * 6 - 1;
          m.row = Math.floor(Math.random() * 6);
          m.speed = 8 + Math.random() * 6.5;
          m.len = 3.2 + Math.random() * 2.8;
          m.hue = (m.hue + 55 + Math.random() * 90) % 360;
        }
      }
    }
  }

  /**
   * Evaluate one procedural effect at key `k` -> { r, g, b, a }.
   * When `isOverlay === true`, sparse effects (matrix, meteor, sparkle, heartbeat)
   * return alpha=0 on unlit background pixels so lower layers shine through!
   */
  _evalEffectAtKey(k, effect, t, custom, cA, cB, isOverlay = false) {
    if (effect === "basic_rain") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      const drop = this._matrixDrops[k.col];
      const dist = drop.y - k.row;
      if (dist >= 0 && dist <= Math.min(2.6, drop.len)) {
        const fade = clamp01(1 - dist / Math.min(2.6, drop.len));
        const a = fade * fade;
        return { r: clamp255(base.r * a), g: clamp255(base.g * a), b: clamp255(base.b * a), a };
      }
      return { r: 0, g: 0, b: 0, a: 0 };
    }

    if (effect === "basic_stars") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      const seed = Math.sin(k.uiIndex * 12.9898 + 78.233) * 43758.5453;
      const phase = (seed - Math.floor(seed)) * 6.28318;
      const s = Math.pow(Math.max(0, Math.sin(t * 2.9 + phase)), 5);
      return { r: clamp255(base.r * s), g: clamp255(base.g * s), b: clamp255(base.b * s), a: s };
    }

    if (effect === "basic_snake") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      const rowEven = k.row % 2 === 0;
      const snakePos = (k.row * 16.5 + (rowEven ? k.cx : 16.25 - k.cx)) / 99;
      const head = (t * 0.28) % 1;
      const distSnake = (head - snakePos + 1) % 1;
      const tail = distSnake < 0.22 ? 1 - distSnake / 0.22 : 0;
      return { r: clamp255(base.r * tail), g: clamp255(base.g * tail), b: clamp255(base.b * tail), a: tail };
    }

    if (effect === "basic_scan") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      const scanX = ((Math.sin(t * 1.6) + 1) / 2) * 16.25;
      const bar = Math.max(0, 1 - Math.abs(k.cx - scanX) / 2.0);
      const a = bar * bar;
      return { r: clamp255(base.r * a), g: clamp255(base.g * a), b: clamp255(base.b * a), a };
    }

    if (effect === "basic_sine") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      const waveY = 2.5 + 2.1 * Math.sin(k.cx * 0.55 - t * 3.2);
      const band = Math.max(0, 1 - Math.abs(k.row - waveY) / 1.35);
      const a = band * band;
      return { r: clamp255(base.r * a), g: clamp255(base.g * a), b: clamp255(base.b * a), a };
    }

    if (effect === "basic_reaction" || effect === "basic_ripples" || effect === "basic_rowflash") {
      const base = custom ? cA : { r: 255, g: 255, b: 255 };
      let best = 0;
      const nowT = this.simTime;
      for (let i = this._keyPulses.length - 1; i >= 0; i--) {
        const p = this._keyPulses[i];
        const age = nowT - p.t0;
        if (age < 0 || age > 1.6) continue;
        if (effect === "basic_reaction") {
          if (k.uiIndex === p.uiIndex && age < 0.85) {
            best = Math.max(best, 1 - age / 0.85);
          }
        } else if (effect === "basic_ripples") {
          const dist = Math.hypot(k.cx - p.cx, (k.row - p.row) * 1.25);
          const radius = age * 14.0;
          const ring = Math.max(0, 1 - Math.abs(dist - radius) / 1.45) * Math.max(0, 1 - age / 1.25);
          if (ring > best) best = ring;
        } else if (effect === "basic_rowflash") {
          if (k.row === p.row) {
            const dx = Math.abs(k.cx - p.cx);
            const front = age * 22.0;
            const beam = Math.max(0, 1 - Math.abs(dx - front) / 2.0) * Math.max(0, 1 - age / 0.95);
            if (beam > best) best = beam;
          }
        }
      }
      return { r: clamp255(base.r * best), g: clamp255(base.g * best), b: clamp255(base.b * best), a: best };
    }

    if (effect === "lovestory") {
      // 26.5s multi-scene storyboard: Spiral Fill -> Diagonal Sweeps -> ECG -> ECG+Heart -> 5-row LOVE
      const cycle = t % 26.5;
      const cOff = { r: 0, g: 0, b: 0 };
      const cMint = { r: 210, g: 255, b: 235 };
      const cPink = { r: 255, g: 32, b: 105 };
      const cViolet = { r: 108, g: 98, b: 255 };
      const cGold = { r: 255, g: 208, b: 0 };
      const cCyan = { r: 0, g: 230, b: 255 };
      const cHeart = { r: 255, g: 28, b: 78 };

        let col = cOff;
        const diagRL = (1 - k.nx) * 0.72 + k.ny * 0.28; // 0 (top-right) -> 1 (bottom-left)

        if (cycle < 4.2) {
          // Scene 1: Clockwise spiral inward fill
          const progress = clamp01(cycle / 3.4) * this.keys.length;
          const idx = this._spiralOrder.get(k.uiIndex) ?? 0;
          if (idx <= progress) {
            const headGlow = clamp01(1 - (progress - idx) / 4);
            col = lerpRgb(cMint, { r: 255, g: 255, b: 255 }, headGlow * 0.5);
          }
        } else if (cycle < 6.2) {
          // Scene 2a: Hot Pink diagonal sweep R -> L
          const p = clamp01((cycle - 4.2) / 1.45);
          const edge = p * 1.25 - diagRL;
          col = edge > 0 ? lerpRgb(cMint, cPink, clamp01(edge * 4.5)) : cMint;
        } else if (cycle < 8.2) {
          // Scene 2b: Violet/Blue diagonal sweep R -> L
          const p = clamp01((cycle - 6.2) / 1.45);
          const edge = p * 1.25 - diagRL;
          col = edge > 0 ? lerpRgb(cPink, cViolet, clamp01(edge * 4.5)) : cPink;
        } else if (cycle < 10.0) {
          // Scene 2c: Golden Yellow diagonal sweep R -> L
          const p = clamp01((cycle - 8.2) / 1.35);
          const edge = p * 1.25 - diagRL;
          col = edge > 0 ? lerpRgb(cViolet, cGold, clamp01(edge * 4.5)) : cViolet;
        } else if (cycle < 11.4) {
          // Scene 2d: Bright Cyan diagonal sweep R -> L
          const p = clamp01((cycle - 10.0) / 1.0);
          const edge = p * 1.25 - diagRL;
          col = edge > 0 ? lerpRgb(cGold, cCyan, clamp01(edge * 4.5)) : cGold;
        } else if (cycle < 15.8) {
          // Scene 3: Cyan ECG Heartbeat Monitor
          const local = cycle - 11.4;
          const scanX = (local * 0.58) % 1.25;
          if (LS_ECG_FULL.has(k.uiIndex)) {
            const dist = Math.abs(k.nx - scanX);
            const boost = dist < 0.16 ? 1 - dist / 0.16 : 0;
            col = lerpRgb({ r: 0, g: 195, b: 235 }, { r: 210, g: 255, b: 255 }, boost * 0.85);
          } else {
            const fadeOut = clamp01(1 - local / 0.45);
            col = { r: 0, g: clamp255(cCyan.g * fadeOut * 0.5), b: clamp255(cCyan.b * fadeOut * 0.5) };
          }
        } else if (cycle < 21.0) {
          // Scene 4: Left Cyan ECG + Right Beating Red/Pink Heart
          const local = cycle - 15.8;
          const beatCycle = (local * 1.15) % 1.0;
          const b1 = Math.exp(-Math.pow((beatCycle - 0.15) / 0.07, 2));
          const b2 = 0.72 * Math.exp(-Math.pow((beatCycle - 0.34) / 0.08, 2));
          const pulse = 0.42 + Math.max(b1, b2) * 0.58;
          const reveal = clamp01(local / 0.8);

          if (LS_HEART_RIGHT.has(k.uiIndex)) {
            const p = pulse * reveal;
            col = { r: clamp255(cHeart.r * p), g: clamp255(cHeart.g * p), b: clamp255(cHeart.b * p) };
          } else if (LS_ECG_LEFT.has(k.uiIndex)) {
            const scanX = (local * 0.65) % 0.6;
            const boost = Math.abs(k.nx - scanX) < 0.12 ? 0.75 : 0;
            col = lerpRgb({ r: 0, g: 195, b: 235 }, { r: 215, g: 255, b: 255 }, boost);
          }
        } else {
          // Scene 5: 5-row aligned Golden "LOVE" reveal L -> R
          const local = cycle - 21.0;
          const sweepX = clamp01(local / 2.2) * 1.15;
          const fadeEnd = local > 4.8 ? clamp01(1 - (local - 4.8) / 0.7) : 1;
          if (LS_LOVE_KEYS.has(k.uiIndex) && k.nx <= sweepX) {
            const shimmer = 0.88 + 0.12 * Math.sin(local * 5.0 - k.nx * 6.0);
            const kMul = shimmer * fadeEnd;
            col = { r: clamp255(cGold.r * kMul), g: clamp255(cGold.g * kMul), b: clamp255(cGold.b * kMul) };
          }
        }

        return { ...col, a: isOverlay && col.r === 0 && col.g === 0 && col.b === 0 ? 0 : 1 };
    }

    if (effect === "matrix") {
      const headColor = custom
        ? lerpRgb(cA, { r: 255, g: 255, b: 255 }, 0.65)
        : { r: 205, g: 255, b: 215 };
      const bodyColor = custom ? cA : { r: 0, g: 235, b: 65 };
      const bgColor = isOverlay ? { r: 0, g: 0, b: 0 } : (custom ? cB : { r: 0, g: 14, b: 6 });

      const drop = this._matrixDrops[k.col];
      const dist = drop.y - k.row;
      if (dist >= 0 && dist <= drop.len) {
        if (dist < 0.75) {
          const c = lerpRgb(headColor, bodyColor, dist / 0.75);
          return { r: c.r, g: c.g, b: c.b, a: 1 };
        }
        const fade = clamp01(1 - (dist - 0.75) / Math.max(0.5, drop.len - 0.75));
        const f2 = fade * fade;
        const c = lerpRgb(bgColor, bodyColor, f2);
        return { r: c.r, g: c.g, b: c.b, a: isOverlay ? f2 : 1 };
      }
      return { r: bgColor.r, g: bgColor.g, b: bgColor.b, a: isOverlay ? 0 : 1 };
    }

    if (effect === "fire") {
      const cDark = custom ? cB : { r: 28, g: 2, b: 0 };
      const cMid = custom ? cA : { r: 255, g: 58, b: 0 };
      const cHot = custom
        ? lerpRgb(cA, { r: 255, g: 245, b: 190 }, 0.7)
        : { r: 255, g: 220, b: 55 };
      const baseHeat = 0.25 + k.ny * 0.75;
      const flicker =
        Math.sin(k.cx * 1.15 + t * 5.2) * 0.16 +
        Math.cos(k.cx * 2.1 - t * 7.4 + k.row * 1.3) * 0.14 +
        Math.sin((k.cx + k.row) * 1.7 - t * 9.1) * 0.1;
      const heat = clamp01(baseHeat + flicker - (1 - k.ny) * 0.22);
      const col =
        heat < 0.55
          ? lerpRgb(cDark, cMid, heat / 0.55)
          : lerpRgb(cMid, cHot, (heat - 0.55) / 0.45);
      return { r: col.r, g: col.g, b: col.b, a: 1 };
    }

    if (effect === "aurora") {
      const wave1 = Math.sin(k.nx * 5.0 + t * 1.35 + Math.sin(k.ny * 2.6 - t * 0.7));
      const wave2 = Math.cos(k.nx * 3.2 - t * 0.95 + k.ny * 3.1);
      const mix = clamp01((wave1 + wave2) * 0.25 + 0.5);
      let col;
      if (custom) {
        col = lerpRgb(cB, cA, mix);
      } else {
        const hue = 135 + mix * 145 + Math.sin(t * 0.45 + k.nx * 2) * 18;
        const lum = 0.18 + Math.pow(mix, 1.3) * 0.4;
        col = hslToRgb(hue, 0.95, lum);
      }
      return { r: col.r, g: col.g, b: col.b, a: 1 };
    }

    if (effect === "plasma") {
      const v1 = Math.sin(k.nx * 6.5 + t * 2.1);
      const v2 = Math.sin(k.ny * 5.0 - t * 1.7);
      const v3 = Math.sin((k.nx + k.ny) * 4.5 + t * 1.4);
      const cx = k.nx - 0.5;
      const cy = k.ny - 0.5;
      const v4 = Math.sin(Math.hypot(cx, cy) * 9.0 - t * 2.6);
      const v = (v1 + v2 + v3 + v4) * 0.25;
      const col = custom
        ? lerpRgb(cB, cA, clamp01(v * 0.5 + 0.5))
        : hslToRgb((v * 180 + t * 55 + 360) % 360, 1.0, 0.5);
      return { r: col.r, g: col.g, b: col.b, a: 1 };
    }

    if (effect === "meteor") {
      const bg = isOverlay ? { r: 0, g: 0, b: 0 } : (custom ? cB : { r: 6, g: 10, b: 28 });
      let best = 0;
      let bestColor = bg;
      for (const m of this._meteors) {
        if (Math.abs(k.row - m.row) > 0.5) continue;
        const dist = m.x - k.cx;
        if (dist >= -0.4 && dist <= m.len) {
          const intensity = dist < 0.4 ? 1.0 : clamp01(1 - (dist - 0.4) / Math.max(0.5, m.len - 0.4));
          if (intensity > best) {
            best = intensity;
            const base = custom ? cA : hslToRgb(m.hue, 0.95, 0.55);
            const head = lerpRgb(base, { r: 255, g: 255, b: 255 }, 0.7);
            bestColor =
              intensity > 0.78
                ? lerpRgb(base, head, (intensity - 0.78) / 0.22)
                : lerpRgb(bg, base, intensity * intensity);
          }
        }
      }
      return { r: bestColor.r, g: bestColor.g, b: bestColor.b, a: isOverlay ? best : 1 };
    }

    if (effect === "wave") {
      const hue = (k.nx * 360 - t * 140 + 360) % 360;
      const col = custom
        ? lerpRgb(cB, cA, 0.5 + 0.5 * Math.sin(k.nx * Math.PI * 2 - t * 2.5))
        : hslToRgb(hue, 0.96, 0.52);
      return { r: col.r, g: col.g, b: col.b, a: 1 };
    }

    if (effect === "breath") {
      const pulse = 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(t * 2.2));
      const base = custom ? cA : hslToRgb((t * 35) % 360, 0.95, 0.54);
      return {
        r: clamp255(base.r * pulse),
        g: clamp255(base.g * pulse),
        b: clamp255(base.b * pulse),
        a: isOverlay ? pulse : 1,
      };
    }

    if (effect === "sparkle") {
      const seed = Math.sin(k.uiIndex * 12.9898 + 78.233) * 43758.5453;
      const phase = (seed - Math.floor(seed)) * 6.28318;
      const s = Math.pow(Math.max(0, Math.sin(t * 3.1 + phase)), 6);
      const base = custom ? cA : hslToRgb((k.uiIndex * 43 + t * 50) % 360, 0.95, 0.62);
      return {
        r: clamp255(base.r * s),
        g: clamp255(base.g * s),
        b: clamp255(base.b * s),
        a: isOverlay ? s : 1,
      };
    }

    if (effect === "solid") {
      const col = custom ? cA : { r: 0, g: 229, b: 255 };
      return { r: col.r, g: col.g, b: col.b, a: 1 };
    }

    // "heartbeat": 2D centered heart with realistic lub-dub double pulse
    const cycle = (t * 0.95) % 1.0;
    const beat1 = Math.exp(-Math.pow((cycle - 0.14) / 0.065, 2));
    const beat2 = 0.72 * Math.exp(-Math.pow((cycle - 0.31) / 0.075, 2));
    const pulse = clamp01(0.28 + Math.max(beat1, beat2) * 0.72);
    const heartCol = custom ? cA : { r: 255, g: 0, b: 24 };
    const bgCol = custom ? cB : { r: 0, g: 40, b: 110 };

    if (HEART_UI_SET.has(k.uiIndex)) {
      return {
        r: clamp255(heartCol.r * pulse),
        g: clamp255(heartCol.g * pulse),
        b: clamp255(heartCol.b * pulse),
        a: 1,
      };
    }
    if (isOverlay) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: clamp255(bgCol.r * (0.65 + 0.15 * pulse)),
      g: clamp255(bgCol.g * (0.65 + 0.15 * pulse)),
      b: clamp255(bgCol.b * (0.65 + 0.15 * pulse)),
      a: 1,
    };
  }

  computeFrame() {
    const out = {};
    const t = this.simTime;
    const br = this.brightness;

    if (this.mode !== "layers") {
      for (const k of this.keys) {
        const px = this._evalEffectAtKey(k, this.effect, t, this.useCustomColors, this.colorA, this.colorB, false);
        out[k.uiIndex] = {
          r: clamp255(px.r * br),
          g: clamp255(px.g * br),
          b: clamp255(px.b * br),
        };
      }
      return out;
    }

    // Multi-Layer Overlay Compositor (up to 8 layers, bottom-to-top)
    const activeLayers = (this.layers || []).slice(0, LIVE_FX_MAX_LAYERS).filter((l) => l && l.enabled);
    for (const k of this.keys) {
      let r = 0, g = 0, b = 0;
      for (let li = 0; li < activeLayers.length; li++) {
        const layer = activeLayers[li];
        if (!isKeyInLayerZone(k.uiIndex, layer)) continue;
        const isOverlay = li > 0 || layer.blend !== "normal";
        const lt = t * (layer.speed ?? 1.0);
        const px = this._evalEffectAtKey(k, layer.effect, lt, layer.useCustomColors, layer.colorA, layer.colorB, isOverlay);
        const effAlpha = clamp01((layer.opacity ?? 1.0) * (px.a ?? 1.0));
        if (effAlpha <= 0.001) continue;

        const brR = blendChannel(r, px.r, layer.blend);
        const brG = blendChannel(g, px.g, layer.blend);
        const brB = blendChannel(b, px.b, layer.blend);
        r = r + (brR - r) * effAlpha;
        g = g + (brG - g) * effAlpha;
        b = b + (brB - b) * effAlpha;
      }
      out[k.uiIndex] = {
        r: clamp255(r * br),
        g: clamp255(g * br),
        b: clamp255(b * br),
      };
    }
    return out;
  }
}
