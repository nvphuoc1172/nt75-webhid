/**
 * NT75 — Custom Slide Animation Engine (CMD 0x12 RAM Streaming, Zero Flash Wear)
 * Each Slide = [Fill Colors (82 keys)] + [Transition In] + [In-Slide Hold Effect]
 * 100% Offline • Zero External Libraries • Frame Dedupe for Minimal USB Load
 */
import { NT75_LAYOUT } from "./layout.js";

export const SLIDE_TRANSITIONS = [
  { id: "cut", vi: "Hiện ngay (Cut)", en: "Instant Cut" },
  { id: "fade", vi: "Mờ dần (Crossfade)", en: "Crossfade" },
  { id: "spiral", vi: "Xoắn ốc vào tâm (Spiral Fill)", en: "Spiral Inward Fill" },
  { id: "wipe_lr", vi: "Quét ngang Trái → Phải (Wipe L→R)", en: "Wipe Left → Right" },
  { id: "wipe_rl", vi: "Quét ngang Phải → Trái (Wipe R→L)", en: "Wipe Right → Left" },
  { id: "fill_bt", vi: "Điền dần Dưới → Trên (Fill B→T)", en: "Fill Bottom → Top" },
  { id: "fill_tb", vi: "Điền dần Trên → Dưới (Fill T→B)", en: "Fill Top → Bottom" },
  { id: "diag_rl", vi: "Quét chéo Phải → Trái (Diagonal)", en: "Diagonal Wipe R→L" },
];

export const SLIDE_EFFECTS = [
  { id: "none", vi: "Đứng yên (Static)", en: "Static Hold" },
  { id: "diag_band", vi: "Dải băng chéo lướt qua (Diagonal Band)", en: "Diagonal Color Band" },
  { id: "scan", vi: "Tia quét sáng (Scan Pulse)", en: "Scanning Highlight" },
  { id: "heartbeat", vi: "Nhịp tim đập (Heartbeat Pulse)", en: "Heartbeat Pulse" },
  { id: "shimmer", vi: "Lấp lánh nhẹ (Shimmer)", en: "Soft Shimmer" },
];

export const SLIDE_MASKS = {
  ecg_full: new Set([63, 64, 65, 86, 45, 25, 46, 67, 88, 68, 69, 70, 71, 72, 73, 74, 75, 58]),
  ecg_left: new Set([63, 64, 65, 86, 45, 25, 46, 67, 88, 68]),
  heart_center: new Set([25, 26, 28, 29, 45, 46, 47, 48, 49, 50, 67, 68, 69, 70, 88, 89, 90, 108]),
  heart_right: new Set([29, 30, 32, 33, 49, 50, 51, 52, 53, 54, 70, 71, 72, 73, 74, 91, 92, 93, 94, 110]),
  love: new Set([
    0, 21, 42, 63, 84, 85,                    // L
    2, 3, 23, 25, 44, 46, 65, 67, 87, 88,     // O
    5, 8, 26, 29, 47, 50, 68, 70, 90,         // V
    10, 11, 12, 31, 52, 53, 54, 73, 94, 95,   // E
  ]),
  star_center: new Set([
    27, 28,                          // Row 1: 6, 7 (top point)
    46, 47, 48, 49, 50,              // Row 2: R, T, Y, U, I (wide arms)
    68, 69, 70,                      // Row 3: G, H, J (core)
    87, 88, 90, 91,                  // Row 4: C, V  (gap B)  N, M (two lower legs)
  ]),
  gamer_tactical: new Set([
    0,                               // Esc
    22, 23, 24, 25, 26,              // 1..5
    43, 44, 45, 46,                  // Q W E R
    64, 65, 66, 67,                  // A S D F
    84, 87, 88,                      // Shift C V
    105, 108,                        // Ctrl Space
    96, 113, 114, 115,               // Arrows
  ]),
  border_frame: new Set([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
    21, 56, 42, 37, 63, 58, 84, 57,
    105, 106, 107, 108, 109, 110, 112, 113, 114, 115,
  ]),
};

export const SLIDE_TEMPLATES = [
  { id: "lovestory", vi: "Love Story (7 Slide — TikTok)", en: "Love Story (7 Slides — TikTok)" },
  { id: "cyberpunk", vi: "Cyber Neon City (5 Slide)", en: "Cyber Neon City (5 Slides)" },
  { id: "ocean_sunset", vi: "Hoàng hôn & Đại dương (4 Slide)", en: "Ocean & Sunset (4 Slides)" },
  { id: "gamer_hud", vi: "Gaming Tactical HUD (5 Slide)", en: "Gaming Tactical HUD (5 Slides)" },
  { id: "vietnam_pride", vi: "Cờ Đỏ Sao Vàng (4 Slide)", en: "Red Flag Gold Star (4 Slides)" },
];

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hexToRgb(hex) {
  const clean = String(hex || "#000000").replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  if (Number.isNaN(n)) return { r: 0, g: 0, b: 0 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function lerpRgb(a, b, t) {
  const k = clamp01(t);
  return {
    r: clamp255(a.r + (b.r - a.r) * k),
    g: clamp255(a.g + (b.g - a.g) * k),
    b: clamp255(a.b + (b.b - a.b) * k),
  };
}

function buildSpiralOrderMap(keys) {
  const remaining = new Map(keys.map((k) => [k.uiIndex, k]));
  const order = new Map();
  let idx = 0;
  let top = 0;
  let bottom = 5;
  while (remaining.size > 0 && top <= bottom) {
    const topKeys = [...remaining.values()].filter((k) => k.row === top).sort((a, b) => a.cx - b.cx);
    for (const k of topKeys) { order.set(k.uiIndex, idx++); remaining.delete(k.uiIndex); }
    top++;
    if (remaining.size === 0) break;

    for (let r = top; r <= bottom; r++) {
      const rowKeys = [...remaining.values()].filter((k) => k.row === r).sort((a, b) => b.cx - a.cx);
      if (rowKeys.length) { order.set(rowKeys[0].uiIndex, idx++); remaining.delete(rowKeys[0].uiIndex); }
    }
    if (remaining.size === 0) break;

    const botKeys = [...remaining.values()].filter((k) => k.row === bottom).sort((a, b) => b.cx - a.cx);
    for (const k of botKeys) { order.set(k.uiIndex, idx++); remaining.delete(k.uiIndex); }
    bottom--;
    if (remaining.size === 0) break;

    for (let r = bottom; r >= top; r--) {
      const rowKeys = [...remaining.values()].filter((k) => k.row === r).sort((a, b) => a.cx - b.cx);
      if (rowKeys.length) { order.set(rowKeys[0].uiIndex, idx++); remaining.delete(rowKeys[0].uiIndex); }
    }
  }
  return order;
}

export function makeSolidSlideColors(rgb = { r: 0, g: 0, b: 0 }) {
  const colors = {};
  for (const k of NT75_LAYOUT) {
    colors[k.uiIndex] = { r: rgb.r & 255, g: rgb.g & 255, b: rgb.b & 255 };
  }
  return colors;
}

export function makeMaskSlideColors(maskSet, fgRgb, bgRgb = { r: 0, g: 0, b: 0 }) {
  const colors = {};
  for (const k of NT75_LAYOUT) {
    const c = maskSet.has(k.uiIndex) ? fgRgb : bgRgb;
    colors[k.uiIndex] = { r: c.r & 255, g: c.g & 255, b: c.b & 255 };
  }
  return colors;
}

export function cloneSlideColors(colors) {
  const out = {};
  for (const k of NT75_LAYOUT) {
    const c = (colors && colors[k.uiIndex]) || { r: 0, g: 0, b: 0 };
    out[k.uiIndex] = { r: clamp255(c.r || 0), g: clamp255(c.g || 0), b: clamp255(c.b || 0) };
  }
  return out;
}

export function createBlankSlide(name = "Slide", fillRgb = { r: 0, g: 0, b: 0 }) {
  return {
    name: String(name || "Slide").slice(0, 30),
    colors: makeSolidSlideColors(fillRgb),
    bgOff: true,
    bgColor: "#000000",
    transition: "fade",
    transitionMs: 1000,
    holdMs: 1500,
    useEdgeColor: false,
    edgeColor: "#ffd400",
    effect: "none",
    effectColor: "#ff2a6d",
  };
}

export function sanitizeSlide(raw, fallbackName = "Slide") {
  const base = createBlankSlide(fallbackName);
  if (!raw || typeof raw !== "object") return base;
  const validTr = SLIDE_TRANSITIONS.some((t) => t.id === raw.transition);
  const validFx = SLIDE_EFFECTS.some((f) => f.id === raw.effect);
  return {
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 30) : String(fallbackName).slice(0, 30),
    colors: cloneSlideColors(raw.colors),
    bgOff: raw.bgOff === undefined ? true : Boolean(raw.bgOff),
    bgColor: typeof raw.bgColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.bgColor) ? raw.bgColor : "#000000",
    transition: validTr ? raw.transition : "fade",
    transitionMs: Math.max(0, Math.min(10000, Number(raw.transitionMs) || 0)),
    holdMs: Math.max(100, Math.min(20000, Number(raw.holdMs) || 1200)),
    useEdgeColor: Boolean(raw.useEdgeColor),
    edgeColor: typeof raw.edgeColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.edgeColor) ? raw.edgeColor : "#ffd400",
    effect: validFx ? raw.effect : "none",
    effectColor: typeof raw.effectColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.effectColor) ? raw.effectColor : "#ff2a6d",
  };
}

export function resolveSlideKeyColor(slide, uiIndex) {
  const c = slide && slide.colors && slide.colors[uiIndex];
  if (c && (c.r > 0 || c.g > 0 || c.b > 0)) return c;
  if (slide && !slide.bgOff && slide.bgColor) return hexToRgb(slide.bgColor);
  return { r: 0, g: 0, b: 0 };
}

/**
 * 7-slide storyboard matching the TikTok video:
 * 1) Spiral Mint-White -> 2) Pink Diagonal Band -> 3) Violet Diagonal Band
 * -> 4) Yellow-Edge Cyan Wipe -> 5) Cyan ECG Scan -> 6) Bottom-Up Heart + ECG -> 7) 5-Row Golden LOVE
 */
export function createLoveStoryPreset() {
  const mint = { r: 210, g: 255, b: 235 };
  const cyan = { r: 0, g: 225, b: 255 };
  const heartRed = { r: 255, g: 28, b: 78 };
  const gold = { r: 255, g: 208, b: 0 };

  const ecgAndHeart = {};
  for (const k of NT75_LAYOUT) {
    if (SLIDE_MASKS.heart_right.has(k.uiIndex)) {
      ecgAndHeart[k.uiIndex] = { ...heartRed };
    } else if (SLIDE_MASKS.ecg_left.has(k.uiIndex)) {
      ecgAndHeart[k.uiIndex] = { ...cyan };
    } else {
      ecgAndHeart[k.uiIndex] = { r: 0, g: 0, b: 0 };
    }
  }

  return [
    {
      name: "1. Spiral Fill",
      colors: makeSolidSlideColors(mint),
      transition: "spiral",
      transitionMs: 3200,
      holdMs: 600,
      useEdgeColor: false,
      edgeColor: "#ffffff",
      effect: "none",
      effectColor: "#ff2a6d",
    },
    {
      name: "2. Pink Sweep",
      colors: makeSolidSlideColors(mint),
      transition: "cut",
      transitionMs: 0,
      holdMs: 2200,
      useEdgeColor: false,
      edgeColor: "#ffd400",
      effect: "diag_band",
      effectColor: "#ff2a6d",
    },
    {
      name: "3. Violet Sweep",
      colors: makeSolidSlideColors(mint),
      transition: "cut",
      transitionMs: 0,
      holdMs: 2200,
      useEdgeColor: false,
      edgeColor: "#ffd400",
      effect: "diag_band",
      effectColor: "#6e6bff",
    },
    {
      name: "4. Cyan Fill",
      colors: makeSolidSlideColors(cyan),
      transition: "wipe_lr",
      transitionMs: 1800,
      holdMs: 500,
      useEdgeColor: true,
      edgeColor: "#ffd400",
      effect: "none",
      effectColor: "#ffd400",
    },
    {
      name: "5. ECG Scan",
      colors: makeMaskSlideColors(SLIDE_MASKS.ecg_full, cyan),
      transition: "cut",
      transitionMs: 0,
      holdMs: 3600,
      useEdgeColor: false,
      edgeColor: "#00e5ff",
      effect: "scan",
      effectColor: "#e6ffff",
    },
    {
      name: "6. ECG + Heart",
      colors: ecgAndHeart,
      transition: "fill_bt",
      transitionMs: 1100,
      holdMs: 4200,
      useEdgeColor: false,
      edgeColor: "#ff2a6d",
      effect: "heartbeat",
      effectColor: "#ff2a6d",
    },
    {
      name: "7. LOVE",
      colors: makeMaskSlideColors(SLIDE_MASKS.love, gold),
      transition: "wipe_lr",
      transitionMs: 2000,
      holdMs: 3200,
      useEdgeColor: false,
      edgeColor: "#ffffff",
      effect: "shimmer",
      effectColor: "#fff2a6",
    },
  ];
}

export function createSlideTemplate(templateId) {
  if (templateId === "cyberpunk") {
    const pink = { r: 255, g: 24, b: 120 };
    const cyan = { r: 0, g: 230, b: 255 };
    const purple = { r: 90, g: 18, b: 185 };
    const darkBg = { r: 10, g: 4, b: 24 };
    return [
      {
        name: "1. Neon Pink Wipe",
        colors: makeSolidSlideColors(pink),
        transition: "wipe_lr",
        transitionMs: 1400,
        holdMs: 1200,
        useEdgeColor: true,
        edgeColor: "#ffffff",
        effect: "none",
        effectColor: "#00e6ff",
      },
      {
        name: "2. Cyber Cyan Band",
        colors: makeSolidSlideColors(purple),
        transition: "diag_rl",
        transitionMs: 1200,
        holdMs: 2200,
        useEdgeColor: true,
        edgeColor: "#00e6ff",
        effect: "diag_band",
        effectColor: "#00e6ff",
      },
      {
        name: "3. Electric Cyan",
        colors: makeSolidSlideColors(cyan),
        transition: "wipe_rl",
        transitionMs: 1400,
        holdMs: 1200,
        useEdgeColor: true,
        edgeColor: "#ff1878",
        effect: "shimmer",
        effectColor: "#ffffff",
      },
      {
        name: "4. Neon Frame",
        colors: makeMaskSlideColors(SLIDE_MASKS.border_frame, pink, darkBg),
        transition: "fill_bt",
        transitionMs: 1100,
        holdMs: 2600,
        useEdgeColor: true,
        edgeColor: "#00e6ff",
        effect: "scan",
        effectColor: "#00e6ff",
      },
      {
        name: "5. Cyber Heartbeat",
        colors: makeMaskSlideColors(SLIDE_MASKS.heart_center, pink, { r: 0, g: 45, b: 95 }),
        transition: "fade",
        transitionMs: 1000,
        holdMs: 2800,
        useEdgeColor: false,
        edgeColor: "#00e6ff",
        effect: "heartbeat",
        effectColor: "#00e6ff",
      },
    ];
  }

  if (templateId === "ocean_sunset") {
    const ocean = { r: 0, g: 115, b: 220 };
    const aqua = { r: 0, g: 225, b: 195 };
    const sunset = { r: 255, g: 110, b: 20 };
    const dusk = { r: 165, g: 35, b: 120 };
    return [
      {
        name: "1. Deep Ocean",
        colors: makeSolidSlideColors(ocean),
        transition: "fade",
        transitionMs: 1500,
        holdMs: 2000,
        useEdgeColor: false,
        edgeColor: "#00e1c3",
        effect: "shimmer",
        effectColor: "#00e1c3",
      },
      {
        name: "2. Aqua Wave",
        colors: makeSolidSlideColors(aqua),
        transition: "wipe_lr",
        transitionMs: 1600,
        holdMs: 1800,
        useEdgeColor: true,
        edgeColor: "#e0ffff",
        effect: "diag_band",
        effectColor: "#0073dc",
      },
      {
        name: "3. Golden Sunset",
        colors: makeSolidSlideColors(sunset),
        transition: "fill_bt",
        transitionMs: 1500,
        holdMs: 2200,
        useEdgeColor: true,
        edgeColor: "#ffe040",
        effect: "shimmer",
        effectColor: "#ffe040",
      },
      {
        name: "4. Twilight Dusk",
        colors: makeSolidSlideColors(dusk),
        transition: "diag_rl",
        transitionMs: 1500,
        holdMs: 2000,
        useEdgeColor: false,
        edgeColor: "#ff6e14",
        effect: "diag_band",
        effectColor: "#ff9933",
      },
    ];
  }

  if (templateId === "gamer_hud") {
    const red = { r: 255, g: 18, b: 36 };
    const green = { r: 0, g: 235, b: 95 };
    const dim = { r: 10, g: 16, b: 28 };
    const tacMap = {};
    for (const k of NT75_LAYOUT) {
      if (k.uiIndex === 44 || k.uiIndex === 64 || k.uiIndex === 65 || k.uiIndex === 66 || k.uiIndex === 96 || k.uiIndex === 113 || k.uiIndex === 114 || k.uiIndex === 115) {
        tacMap[k.uiIndex] = { r: 255, g: 24, b: 48 }; // WASD + Arrows bright red
      } else if (SLIDE_MASKS.gamer_tactical.has(k.uiIndex)) {
        tacMap[k.uiIndex] = { r: 0, g: 215, b: 255 }; // 1-5, QERF, Esc, Space cyan
      } else {
        tacMap[k.uiIndex] = { ...dim };
      }
    }
    return [
      {
        name: "1. Boot Spiral",
        colors: makeSolidSlideColors(red),
        transition: "spiral",
        transitionMs: 2200,
        holdMs: 600,
        useEdgeColor: true,
        edgeColor: "#ffffff",
        effect: "none",
        effectColor: "#ff1224",
      },
      {
        name: "2. Tactical Keys",
        colors: tacMap,
        transition: "wipe_lr",
        transitionMs: 1100,
        holdMs: 3200,
        useEdgeColor: true,
        edgeColor: "#00e5ff",
        effect: "scan",
        effectColor: "#ffffff",
      },
      {
        name: "3. Radar Sweep",
        colors: makeMaskSlideColors(SLIDE_MASKS.border_frame, green, { r: 0, g: 22, b: 10 }),
        transition: "fill_tb",
        transitionMs: 1000,
        holdMs: 2200,
        useEdgeColor: true,
        edgeColor: "#b8ffcf",
        effect: "diag_band",
        effectColor: "#00ff75",
      },
      {
        name: "4. Combat Pulse",
        colors: tacMap,
        transition: "fade",
        transitionMs: 800,
        holdMs: 2800,
        useEdgeColor: false,
        edgeColor: "#ff1224",
        effect: "heartbeat",
        effectColor: "#ff1224",
      },
      {
        name: "5. Reset Sweep",
        colors: makeSolidSlideColors({ r: 0, g: 0, b: 0 }),
        transition: "wipe_rl",
        transitionMs: 900,
        holdMs: 400,
        useEdgeColor: true,
        edgeColor: "#ff1224",
        effect: "none",
        effectColor: "#ff1224",
      },
    ];
  }

  if (templateId === "vietnam_pride") {
    const flagRed = { r: 235, g: 12, b: 22 };
    const starGold = { r: 255, g: 220, b: 0 };
    return [
      {
        name: "1. Red Banner",
        colors: makeSolidSlideColors(flagRed),
        transition: "wipe_lr",
        transitionMs: 1500,
        holdMs: 1000,
        useEdgeColor: true,
        edgeColor: "#ffdc00",
        effect: "none",
        effectColor: "#ffdc00",
      },
      {
        name: "2. Gold Star Rise",
        colors: makeMaskSlideColors(SLIDE_MASKS.star_center, starGold, flagRed),
        transition: "fill_bt",
        transitionMs: 1300,
        holdMs: 3200,
        useEdgeColor: false,
        edgeColor: "#ffffff",
        effect: "shimmer",
        effectColor: "#fff4a3",
      },
      {
        name: "3. Gold Wave",
        colors: makeMaskSlideColors(SLIDE_MASKS.star_center, starGold, flagRed),
        transition: "cut",
        transitionMs: 0,
        holdMs: 2400,
        useEdgeColor: false,
        edgeColor: "#ffdc00",
        effect: "diag_band",
        effectColor: "#ffdc00",
      },
      {
        name: "4. Heartbeat Pride",
        colors: makeMaskSlideColors(SLIDE_MASKS.star_center, starGold, flagRed),
        transition: "fade",
        transitionMs: 600,
        holdMs: 2600,
        useEdgeColor: false,
        edgeColor: "#ffdc00",
        effect: "heartbeat",
        effectColor: "#ffdc00",
      },
    ];
  }

  return createLoveStoryPreset();
}

export class SlideStudioEngine {
  constructor() {
    this.running = false;
    this.singleSlideMode = false;
    this.slides = createLoveStoryPreset();
    this.brightness = 1.0; // 0.1 .. 1.0
    this.targetFps = 25; // 15 .. 30
    this.playIndex = 0;
    this.slideElapsedMs = 0;
    this.lastStepMs = 0;
    this.lastHwSendMs = 0;

    this.worker = null;
    this.fallbackTimer = null;
    this.rafId = null;
    this.onFrame = null;
    this.onSlideChange = null;

    this.setLayout(NT75_LAYOUT);
  }

  setLayout(layoutArray) {
    const src = Array.isArray(layoutArray) && layoutArray.length > 0 ? layoutArray : NT75_LAYOUT;
    this.keys = src.map((k) => {
      const cx = k.x + k.w * 0.5;
      const nx = clamp01(cx / 16.25);
      const ny = clamp01(k.row / 5);
      return { uiIndex: k.uiIndex, row: k.row, cx, nx, ny };
    });

    this._spiralOrder = buildSpiralOrderMap(this.keys);
    this._lastSentRgb = new Uint8Array(this.keys.length * 3);
    this._hasLastSent = false;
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

  start({ startIndex = 0, singleSlide = false, onFrame, onSlideChange }) {
    this.stop();
    if (!this.slides.length) return;
    this.onFrame = onFrame || null;
    this.onSlideChange = onSlideChange || null;
    this.singleSlideMode = Boolean(singleSlide);
    this.playIndex = Math.max(0, Math.min(this.slides.length - 1, startIndex | 0));
    this.slideElapsedMs = 0;
    this.lastStepMs = performance.now();
    this.lastHwSendMs = 0;
    this._hasLastSent = false;
    this.running = true;

    if (this.onSlideChange) this.onSlideChange(this.playIndex);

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
        this._advance(now);
        const colors = this.computeFrame();
        if (this.onFrame) this.onFrame(colors, false, false);
      }
      this.rafId = requestAnimationFrame(rafTick);
    };
    this.rafId = requestAnimationFrame(rafTick);
  }

  stop() {
    this.running = false;
    this.singleSlideMode = false;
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
    this.onSlideChange = null;
  }

  _onBackgroundTick() {
    if (!this.running) return;
    const now = performance.now();
    const minInterval = 1000 / this.targetFps;
    if (now - this.lastHwSendMs < minInterval * 0.85) return;
    this.lastHwSendMs = now;
    this._advance(now);
    const colors = this.computeFrame();
    const shouldSendHw = this._hasFrameChanged(colors);
    if (this.onFrame) this.onFrame(colors, shouldSendHw, document.hidden);
  }

  _advance(now) {
    if (!this.slides.length) return;
    const dt = Math.max(0, Math.min(200, now - this.lastStepMs));
    this.lastStepMs = now;
    this.slideElapsedMs += dt;

    const cur = this.slides[this.playIndex] || this.slides[0];
    const totalMs = Math.max(100, (cur.transition === "cut" ? 0 : cur.transitionMs) + cur.holdMs);
    if (this.slideElapsedMs >= totalMs) {
      this.slideElapsedMs -= totalMs;
      if (!this.singleSlideMode) {
        this.playIndex = (this.playIndex + 1) % this.slides.length;
        if (this.onSlideChange) this.onSlideChange(this.playIndex);
      }
    }
  }

  _applyInSlideEffect(slide, baseCol, k, holdFrac, holdSec) {
    const fx = slide.effect || "none";
    if (fx === "none") return baseCol;

    const fxCol = hexToRgb(slide.effectColor || "#ff2a6d");
    const isLit = baseCol.r + baseCol.g + baseCol.b > 12;

    if (fx === "diag_band") {
      // Diagonal band sweeping R -> L across the slide then restoring the slide fill behind it
      const diag = (1 - k.nx) * 0.72 + k.ny * 0.28; // 0 (TR) .. 1 (BL)
      const bandCenter = holdFrac * 1.45 - 0.22;
      const dist = Math.abs(diag - bandCenter);
      const halfWidth = 0.22;
      if (dist < halfWidth) {
        const blend = Math.cos((dist / halfWidth) * Math.PI * 0.5);
        return lerpRgb(baseCol, fxCol, clamp01(blend * 1.15));
      }
      return baseCol;
    }

    if (fx === "scan") {
      if (!isLit) return baseCol;
      const scanX = (holdSec * 0.65) % 1.25;
      const dist = Math.abs(k.nx - scanX);
      if (dist < 0.16) {
        return lerpRgb(baseCol, fxCol, (1 - dist / 0.16) * 0.9);
      }
      return baseCol;
    }

    if (fx === "heartbeat") {
      if (!isLit) return baseCol;
      const cyc = (holdSec * 1.1) % 1.0;
      const b1 = Math.exp(-Math.pow((cyc - 0.15) / 0.07, 2));
      const b2 = 0.72 * Math.exp(-Math.pow((cyc - 0.34) / 0.08, 2));
      const mul = 0.42 + Math.max(b1, b2) * 0.58;
      return {
        r: clamp255(baseCol.r * mul),
        g: clamp255(baseCol.g * mul),
        b: clamp255(baseCol.b * mul),
      };
    }

    if (fx === "shimmer") {
      if (!isLit) return baseCol;
      const wave = 0.8 + 0.2 * Math.sin(holdSec * 5.2 - k.nx * 7.0);
      return {
        r: clamp255(baseCol.r * wave),
        g: clamp255(baseCol.g * wave),
        b: clamp255(baseCol.b * wave),
      };
    }

    return baseCol;
  }

  computeFrame() {
    const out = {};
    const br = this.brightness;
    if (!this.slides.length) {
      for (const k of this.keys) out[k.uiIndex] = { r: 0, g: 0, b: 0 };
      return out;
    }

    const cur = this.slides[this.playIndex] || this.slides[0];
    const prevIdx = (this.playIndex - 1 + this.slides.length) % this.slides.length;
    const prev = this.slides.length > 1 ? this.slides[prevIdx] : null;
    const trType = cur.transition || "cut";
    const trMs = trType === "cut" ? 0 : Math.max(0, cur.transitionMs || 0);
    const inTransition = trMs > 0 && this.slideElapsedMs < trMs;
    const p = inTransition ? clamp01(this.slideElapsedMs / trMs) : 1;
    const holdElapsed = Math.max(0, this.slideElapsedMs - trMs);
    const holdFrac = clamp01(holdElapsed / Math.max(1, cur.holdMs || 1000));
    const holdSec = holdElapsed / 1000;
    const edgeRgb = cur.useEdgeColor ? hexToRgb(cur.edgeColor) : null;
    const black = { r: 0, g: 0, b: 0 };

    for (const k of this.keys) {
      const targetCol = resolveSlideKeyColor(cur, k.uiIndex);
      // Slide 0 (first slide) ALWAYS starts from LED-off (#000000) background;
      // subsequent slides transition their background/pattern from the previous slide.
      const fromCol =
        this.playIndex === 0
          ? black
          : prev
            ? resolveSlideKeyColor(prev, k.uiIndex)
            : black;

      let col;
      if (!inTransition) {
        col = this._applyInSlideEffect(cur, targetCol, k, holdFrac, holdSec);
      } else if (trType === "fade") {
        col = lerpRgb(fromCol, targetCol, p);
      } else if (trType === "spiral") {
        const idx = this._spiralOrder.get(k.uiIndex) ?? 0;
        const pos = p * this.keys.length;
        if (idx <= pos) {
          const head = clamp01(1 - (pos - idx) / 3.5);
          col = edgeRgb ? lerpRgb(targetCol, edgeRgb, head * 0.85) : lerpRgb(targetCol, { r: 255, g: 255, b: 255 }, head * 0.35);
        } else {
          col = fromCol;
        }
      } else {
        // Directional wipes: wipe_lr, wipe_rl, fill_bt, fill_tb, diag_rl
        let coord = k.nx;
        if (trType === "wipe_rl") coord = 1 - k.nx;
        else if (trType === "fill_bt") coord = 1 - k.ny;
        else if (trType === "fill_tb") coord = k.ny;
        else if (trType === "diag_rl") coord = (1 - k.nx) * 0.72 + k.ny * 0.28;

        const front = p * 1.24 - 0.12;
        const dist = front - coord;
        if (dist >= 0) {
          if (edgeRgb && dist < 0.16) {
            col = lerpRgb(edgeRgb, targetCol, clamp01(dist / 0.16));
          } else {
            col = lerpRgb(fromCol, targetCol, clamp01(dist * 6.5));
          }
        } else if (edgeRgb && dist > -0.1) {
          col = lerpRgb(fromCol, edgeRgb, clamp01(1 + dist / 0.1));
        } else {
          col = fromCol;
        }
      }

      out[k.uiIndex] = {
        r: clamp255(col.r * br),
        g: clamp255(col.g * br),
        b: clamp255(col.b * br),
      };
    }

    return out;
  }
}
