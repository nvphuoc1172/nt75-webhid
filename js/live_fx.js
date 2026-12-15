/**
 * NT75 — Custom Live FX Engine (CMD 0x12 RAM Streaming, Zero Flash Wear)
 * 100% Offline • Zero External Libraries • Runs smoothly in background via Web Worker
 */
import { NT75_LAYOUT } from "./layout.js";

export const LIVE_FX_EFFECTS = [
  { id: "matrix", vi: "Mưa Ma Trận (Matrix Rain)", en: "Matrix Rain" },
  { id: "fire", vi: "Lửa cháy bập bùng (Fire)", en: "Ember Fire" },
  { id: "aurora", vi: "Cực quang (Aurora Borealis)", en: "Aurora Borealis" },
  { id: "plasma", vi: "Sóng Plasma đa sắc (Plasma)", en: "Cyber Plasma" },
  { id: "meteor", vi: "Mưa sao băng (Meteor Shower)", en: "Meteor Shower" },
  { id: "heartbeat", vi: "Trái tim đập (Heartbeat 2D)", en: "2D Heartbeat Pulse" },
];

// Centered 5-row flat 2D heart (Rows 1..5 starting from Space)
const HEART_UI_SET = new Set([
  25, 26, 28, 29,              // Row 1: 4, 5  (gap 6)  7, 8
  45, 46, 47, 48, 49, 50,      // Row 2: E, R, T, Y, U, I
  67, 68, 69, 70,              // Row 3: F, G, H, J
  88, 89, 90,                  // Row 4: V, B, N
  108,                         // Row 5: Space
]);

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

export class LiveFxEngine {
  constructor() {
    this.running = false;
    this.effect = "matrix";
    this.speed = 1.0; // 0.3 .. 3.0
    this.brightness = 1.0; // 0.1 .. 1.0
    this.targetFps = 25; // 10 .. 40
    this.useCustomColors = false;
    this.colorA = { r: 0, g: 255, b: 100 };
    this.colorB = { r: 0, g: 30, b: 85 };

    this.worker = null;
    this.fallbackTimer = null;
    this.rafId = null;
    this.onFrame = null;
    this.lastHwSendMs = 0;
    this.lastStepMs = 0;
    this.simTime = 0;

    // Precompute normalized coordinates for all 82 NT75 keys
    this.keys = NT75_LAYOUT.map((k) => {
      const cx = k.x + k.w * 0.5;
      const nx = clamp01(cx / 16.25);
      const ny = clamp01(k.row / 5);
      return {
        uiIndex: k.uiIndex,
        row: k.row,
        cx,
        nx,
        ny,
        col: Math.min(15, Math.max(0, Math.floor(cx))),
      };
    });

    // Stateful effect buffers
    this._matrixDrops = [];
    this._meteors = [];
    this._fireNoise = new Float32Array(16 * 6);
    this._lastSentRgb = new Uint8Array(this.keys.length * 3);
    this._hasLastSent = false;
    this._resetEffectState();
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
    // 16 columns of Matrix raindrops
    this._matrixDrops = Array.from({ length: 16 }, (_, i) => ({
      y: -Math.random() * 8 - (i % 3) * 0.7,
      speed: 2.2 + Math.random() * 2.6,
      len: 2.4 + Math.random() * 2.4,
    }));

    // 4 Meteor streaks across rows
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

    if (this.effect === "matrix") {
      for (const d of this._matrixDrops) {
        d.y += d.speed * dt;
        if (d.y - d.len > 6.2) {
          d.y = -Math.random() * 3.5;
          d.speed = 2.2 + Math.random() * 2.6;
          d.len = 2.4 + Math.random() * 2.4;
        }
      }
    } else if (this.effect === "meteor") {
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

  computeFrame() {
    const out = {};
    const t = this.simTime;
    const br = this.brightness;
    const custom = this.useCustomColors;
    const cA = this.colorA;
    const cB = this.colorB;

    if (this.effect === "matrix") {
      const headColor = custom
        ? lerpRgb(cA, { r: 255, g: 255, b: 255 }, 0.65)
        : { r: 205, g: 255, b: 215 };
      const bodyColor = custom ? cA : { r: 0, g: 235, b: 65 };
      const bgColor = custom ? cB : { r: 0, g: 14, b: 6 };

      for (const k of this.keys) {
        const drop = this._matrixDrops[k.col];
        const dist = drop.y - k.row;
        let col = bgColor;
        if (dist >= 0 && dist <= drop.len) {
          if (dist < 0.75) {
            col = lerpRgb(headColor, bodyColor, dist / 0.75);
          } else {
            const fade = clamp01(1 - (dist - 0.75) / Math.max(0.5, drop.len - 0.75));
            col = lerpRgb(bgColor, bodyColor, fade * fade);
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

    if (this.effect === "fire") {
      const cDark = custom ? cB : { r: 28, g: 2, b: 0 };
      const cMid = custom ? cA : { r: 255, g: 58, b: 0 };
      const cHot = custom
        ? lerpRgb(cA, { r: 255, g: 245, b: 190 }, 0.7)
        : { r: 255, g: 220, b: 55 };

      for (const k of this.keys) {
        // Bottom row (ny = 1) is hottest, top row (ny = 0) cools down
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
        out[k.uiIndex] = {
          r: clamp255(col.r * br),
          g: clamp255(col.g * br),
          b: clamp255(col.b * br),
        };
      }
      return out;
    }

    if (this.effect === "aurora") {
      for (const k of this.keys) {
        const wave1 = Math.sin(k.nx * 5.0 + t * 1.35 + Math.sin(k.ny * 2.6 - t * 0.7));
        const wave2 = Math.cos(k.nx * 3.2 - t * 0.95 + k.ny * 3.1);
        const mix = clamp01((wave1 + wave2) * 0.25 + 0.5);
        let col;
        if (custom) {
          col = lerpRgb(cB, cA, mix);
        } else {
          // Teal -> Emerald -> Violet aurora band
          const hue = 135 + mix * 145 + Math.sin(t * 0.45 + k.nx * 2) * 18;
          const lum = 0.18 + Math.pow(mix, 1.3) * 0.4;
          col = hslToRgb(hue, 0.95, lum);
        }
        out[k.uiIndex] = {
          r: clamp255(col.r * br),
          g: clamp255(col.g * br),
          b: clamp255(col.b * br),
        };
      }
      return out;
    }

    if (this.effect === "plasma") {
      for (const k of this.keys) {
        const v1 = Math.sin(k.nx * 6.5 + t * 2.1);
        const v2 = Math.sin(k.ny * 5.0 - t * 1.7);
        const v3 = Math.sin((k.nx + k.ny) * 4.5 + t * 1.4);
        const cx = k.nx - 0.5;
        const cy = k.ny - 0.5;
        const v4 = Math.sin(Math.hypot(cx, cy) * 9.0 - t * 2.6);
        const v = (v1 + v2 + v3 + v4) * 0.25; // -1..1
        let col;
        if (custom) {
          col = lerpRgb(cB, cA, clamp01(v * 0.5 + 0.5));
        } else {
          const hue = (v * 180 + t * 55 + 360) % 360;
          col = hslToRgb(hue, 1.0, 0.5);
        }
        out[k.uiIndex] = {
          r: clamp255(col.r * br),
          g: clamp255(col.g * br),
          b: clamp255(col.b * br),
        };
      }
      return out;
    }

    if (this.effect === "meteor") {
      const bg = custom ? cB : { r: 6, g: 10, b: 28 };
      for (const k of this.keys) {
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
              bestColor = intensity > 0.78 ? lerpRgb(base, head, (intensity - 0.78) / 0.22) : lerpRgb(bg, base, intensity * intensity);
            }
          }
        }
        out[k.uiIndex] = {
          r: clamp255(bestColor.r * br),
          g: clamp255(bestColor.g * br),
          b: clamp255(bestColor.b * br),
        };
      }
      return out;
    }

    // Default / "heartbeat": 2D centered heart with realistic lub-dub double pulse
    const cycle = (t * 0.95) % 1.0;
    const beat1 = Math.exp(-Math.pow((cycle - 0.14) / 0.065, 2));
    const beat2 = 0.72 * Math.exp(-Math.pow((cycle - 0.31) / 0.075, 2));
    const pulse = clamp01(0.28 + Math.max(beat1, beat2) * 0.72);

    const heartCol = custom ? cA : { r: 255, g: 0, b: 24 };
    const bgCol = custom ? cB : { r: 0, g: 40, b: 110 };

    for (const k of this.keys) {
      const col = HEART_UI_SET.has(k.uiIndex)
        ? {
            r: clamp255(heartCol.r * pulse * br),
            g: clamp255(heartCol.g * pulse * br),
            b: clamp255(heartCol.b * pulse * br),
          }
        : {
            r: clamp255(bgCol.r * (0.65 + 0.15 * pulse) * br),
            g: clamp255(bgCol.g * (0.65 + 0.15 * pulse) * br),
            b: clamp255(bgCol.b * (0.65 + 0.15 * pulse) * br),
          };
      out[k.uiIndex] = col;
    }
    return out;
  }
}
