/**
 * NT75 WebHID Configurator — VIA-Style Interactive Controller
 * 100% Direct-to-Hardware (Zero AHK / keyd / background daemons / external calls)
 */
import { I18N } from "./i18n.js";
import { NT75_LAYOUT, FULL_108_LAYOUT, TOTAL_UI_SLOTS } from "./layout.js";
import {
  REFERENCE_KEY_TABLE,
  MODIFIERS,
  STANDARD_KEYS,
  MEDIA_KEYS,
  OFFICE_KEYS,
  MOUSE_KEYS,
  SYSTEM_KEYS,
  SPECIAL_KEYS,
  MACRO_MODES,
  MACRO_KEYS,
  LIGHT_MODES,
  COLOR_PRESETS,
  HW_FN_KEY,
  BLANK_KEY,
  TRANSPARENT_KEY,
  bytesToUint32,
  uint32ToBytes,
  bytesEqual,
  formatHexBytes,
  describeKeycode,
} from "./keycodes.js";
import { NT75Device, NT75_FILTERS } from "./protocol.js";
import {
  F75Device,
  F75_FILTERS,
  F75_LAYOUT,
  F75_SCREEN_W,
  F75_SCREEN_H,
  F75_MAX_GIF_FRAMES,
  encodeRgbaToRgb565BE,
} from "./protocol_f75.js";
import { MusicLedEngine, MUSIC_STYLES, F75_MUSIC_STYLES, MUSIC_PALETTES } from "./music_led.js";
import {
  LiveFxEngine,
  LIVE_FX_EFFECTS,
  LIVE_FX_MAX_LAYERS,
  LIVE_FX_LAYER_CATEGORIES,
  LIVE_FX_LAYER_EFFECTS,
  LIVE_FX_BLEND_MODES,
  LIVE_FX_ZONES,
  LIVE_FX_PRESETS,
  createLiveFxLayer,
} from "./live_fx.js";
import {
  SlideStudioEngine,
  SLIDE_TRANSITIONS,
  SLIDE_EFFECTS,
  SLIDE_MASKS,
  SLIDE_TEMPLATES,
  createBlankSlide,
  createSlideTemplate,
  makeSolidSlideColors,
  makeMaskSlideColors,
  cloneSlideColors,
  sanitizeSlide,
  resolveSlideKeyColor,
} from "./slide_studio.js";

const DOM_CODE_TO_HID = {
  KeyA: 0x04, KeyB: 0x05, KeyC: 0x06, KeyD: 0x07, KeyE: 0x08, KeyF: 0x09,
  KeyG: 0x0a, KeyH: 0x0b, KeyI: 0x0c, KeyJ: 0x0d, KeyK: 0x0e, KeyL: 0x0f,
  KeyM: 0x10, KeyN: 0x11, KeyO: 0x12, KeyP: 0x13, KeyQ: 0x14, KeyR: 0x15,
  KeyS: 0x16, KeyT: 0x17, KeyU: 0x18, KeyV: 0x19, KeyW: 0x1a, KeyX: 0x1b,
  KeyY: 0x1c, KeyZ: 0x1d,
  Digit1: 0x1e, Digit2: 0x1f, Digit3: 0x20, Digit4: 0x21, Digit5: 0x22,
  Digit6: 0x23, Digit7: 0x24, Digit8: 0x25, Digit9: 0x26, Digit0: 0x27,
  Enter: 0x28, Escape: 0x29, Backspace: 0x2a, Tab: 0x2b, Space: 0x2c,
  Minus: 0x2d, Equal: 0x2e, BracketLeft: 0x2f, BracketRight: 0x30,
  Backslash: 0x31, Semicolon: 0x33, Quote: 0x34, Backquote: 0x35,
  Comma: 0x36, Period: 0x37, Slash: 0x38, CapsLock: 0x39,
  F1: 0x3a, F2: 0x3b, F3: 0x3c, F4: 0x3d, F5: 0x3e, F6: 0x3f,
  F7: 0x40, F8: 0x41, F9: 0x42, F10: 0x43, F11: 0x44, F12: 0x45,
  PrintScreen: 0x46, ScrollLock: 0x47, Pause: 0x48, Insert: 0x49,
  Home: 0x4a, PageUp: 0x4b, Delete: 0x4c, End: 0x4d, PageDown: 0x4e,
  ArrowRight: 0x4f, ArrowLeft: 0x50, ArrowDown: 0x51, ArrowUp: 0x52,
  NumLock: 0x53, NumpadDivide: 0x54, NumpadMultiply: 0x55,
  NumpadSubtract: 0x56, NumpadAdd: 0x57, NumpadEnter: 0x58,
  Numpad1: 0x59, Numpad2: 0x5a, Numpad3: 0x5b, Numpad4: 0x5c,
  Numpad5: 0x5d, Numpad6: 0x5e, Numpad7: 0x5f, Numpad8: 0x60,
  Numpad9: 0x61, Numpad0: 0x62, NumpadDecimal: 0x63, ContextMenu: 0x65,
};

const MOD_USAGE_NAMES = {
  0xe0: "LCtrl",
  0xe1: "LShift",
  0xe2: "LAlt",
  0xe3: "LWin",
  0xe4: "RCtrl",
  0xe5: "RShift",
  0xe6: "RAlt",
  0xe7: "RWin",
};

const ASCII_TO_HID = {
  " ": [0x2c, false], "\n": [0x28, false], "\t": [0x2b, false],
  "1": [0x1e, false], "!": [0x1e, true],
  "2": [0x1f, false], "@": [0x1f, true],
  "3": [0x20, false], "#": [0x20, true],
  "4": [0x21, false], "$": [0x21, true],
  "5": [0x22, false], "%": [0x22, true],
  "6": [0x23, false], "^": [0x23, true],
  "7": [0x24, false], "&": [0x24, true],
  "8": [0x25, false], "*": [0x25, true],
  "9": [0x26, false], "(": [0x26, true],
  "0": [0x27, false], ")": [0x27, true],
  "-": [0x2d, false], "_": [0x2d, true],
  "=": [0x2e, false], "+": [0x2e, true],
  "[": [0x2f, false], "{": [0x2f, true],
  "]": [0x30, false], "}": [0x30, true],
  "\\": [0x31, false], "|": [0x31, true],
  ";": [0x33, false], ":": [0x33, true],
  "'": [0x34, false], "\"": [0x34, true],
  "`": [0x35, false], "~": [0x35, true],
  ",": [0x36, false], "<": [0x36, true],
  ".": [0x37, false], ">": [0x37, true],
  "/": [0x38, false], "?": [0x38, true],
};

const HID_SHIFT_LEGENDS = {
  0x35: "~",
  0x1e: "!", 0x1f: "@", 0x20: "#", 0x21: "$", 0x22: "%",
  0x23: "^", 0x24: "&", 0x25: "*", 0x26: "(", 0x27: ")",
  0x2d: "_", 0x2e: "+",
  0x2f: "{", 0x30: "}", 0x31: "|",
  0x33: ":", 0x34: "\"",
  0x36: "<", 0x37: ">", 0x38: "?",
};

// VIA colorway groupings for sculpted keycaps
const ACCENT_UI_KEYS = new Set([0, 75]); // Esc, Enter (coral accent)
const MOD_UI_KEYS = new Set([
  13, 34, 37, 42, 55, 56, 57, 58, 63, 84, 95, 96, 105, 106, 107, 109, 110, 112, 113, 114, 115,
]);

const state = {
  lang: localStorage.getItem("nt75_lang") === "en" ? "en" : "vi",
  themePref: localStorage.getItem("nt75_theme") || "system", // "system" | "dark" | "light"
  themeAccent: localStorage.getItem("nt75_theme_accent") || "#e05a6d",
  themeFont: localStorage.getItem("nt75_theme_font") || "system",
  activeTab: "keymap",
  profileIndex: 0,
  activeLayer: 0,
  selectedUiIndex: 0,
  selectedTarget: "key", // "key" | "knob"
  selectedKnobAction: "ccw", // "ccw" | "press" | "cw"
  caseColor: localStorage.getItem("nt75_case_color") || "milky",
  macroViewMode: localStorage.getItem("nt75_macro_view") || "vial", // "vial" | "chips"
  selectedModifiers: 0,
  selectedMacroIdx: 0,
  lightSubTab: "effects",
  sysSubTab: "hw",
  prevLedModeHw: 4,

  layers: { 0: {}, 1: {}, 2: {} },
  savedLayers: { 0: {}, 1: {}, 2: {} },
  trnsKeys: new Set(),
  sideLed: {
    mode: 0, // 0..5 = 6 hardware underglow modes, 6 = Off (addr 0x1A)
    brightness: 3, // 0..3, 0 = Off, 3 = Max (addr 0x1B)
  },
  perKeyColors: {},

  macros: Array.from({ length: 8 }, (_, idx) => ({
    name: `Macro ${idx + 1}`,
    events: [],
  })),

  config: {
    profileIndex: 0,
    ledModeHw: 4,
    brightness: 4,
    speed: 2,
    direction: 0,
    multiColor: 1,
    red: 224,
    green: 90,
    blue: 109,
    zzccLedMode: 0,
    winLock: false,
    wasdSwap: false,
    key6Mode: false,
    pollingRate: 0,
    customGroup: 0,
  },

  knob: {
    ccw: [0x30, 0xea, 0x00],
    press: [0x30, 0xe2, 0x00],
    cw: [0x30, 0xe9, 0x00],
  },
};

const $ = (id) => document.getElementById(id);
const musicEngine = new MusicLedEngine();
const liveFxEngine = new LiveFxEngine();
const slideEngine = new SlideStudioEngine();
let selectedLiveFxLayerIdx = 0;
let selectedLiveFxLayerCat = "basic";
let liveFxPickingKeys = false;
const keycapVisuals = new Map();
let musicHwReady = false;
let liveFxHwReady = false;
let slideHwReady = false;
let selectedSlideIdx = 0;
let slideBrushRgb = { r: 255, g: 42, b: 109 };
const slideRecentColors = ["#ff2a6d", "#00e5ff", "#ffd400", "#6e6bff", "#00ff64", "#ffffff"];

function recordSlideRecentColor(hex) {
  const norm = String(hex || "").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(norm) || norm === "#000000") return;
  const idx = slideRecentColors.indexOf(norm);
  if (idx !== -1) slideRecentColors.splice(idx, 1);
  slideRecentColors.unshift(norm);
  if (slideRecentColors.length > 8) slideRecentColors.length = 8;
  renderSlideRecentColors();
}

function renderSlideRecentColors() {
  const box = $("slideRecentColors");
  if (!box) return;
  box.innerHTML = "";
  const curHex = rgbToHex(slideBrushRgb.r, slideBrushRgb.g, slideBrushRgb.b).toLowerCase();
  for (const hex of slideRecentColors) {
    const sw = document.createElement("button");
    sw.className = "swatch" + (hex === curHex ? " active" : "");
    sw.style.background = hex;
    sw.title = hex.toUpperCase();
    sw.addEventListener("click", () => {
      slideBrushRgb = hexToRgbObj(hex);
      if ($("slideBrushColor")) $("slideBrushColor").value = hex;
      renderSlideRecentColors();
    });
    box.appendChild(sw);
  }
}
const isLiveRgbActive = () => musicEngine.running || liveFxEngine.running || slideEngine.running;
const isSlidePainterActive = () => state.activeTab === "backlight" && state.lightSubTab === "slides" && !slideEngine.running;

const hidLogEl = $("hidLog");
const dev = new NT75Device((entry) => {
  const row = document.createElement("div");
  row.className = entry.dir === "TX" ? "log-tx" : entry.dir === "RX" ? "log-rx" : "log-sys";
  row.textContent = `[${entry.time}] ${entry.dir.padEnd(3)} | ${entry.msg}${entry.hex ? "  →  " + entry.hex : ""}`;
  hidLogEl.appendChild(row);
  if (hidLogEl.children.length > 200) hidLogEl.removeChild(hidLogEl.firstChild);
  hidLogEl.scrollTop = hidLogEl.scrollHeight;
});
const f75Dev = new F75Device((dir, msg) => dev.log(dir, msg));

function t(key, vars = null) {
  let str = (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  if (vars && typeof str === "string") {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

let toastTimer = null;
function showToast(msg, isError = false) {
  const el = $("toast");
  el.textContent = msg;
  el.className = `toast show${isError ? " error" : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function hidUsageName(code) {
  if (MOD_USAGE_NAMES[code]) return MOD_USAGE_NAMES[code];
  const found = STANDARD_KEYS.find((k) => k.code === code);
  return found ? found.short : `0x${code.toString(16).toUpperCase().padStart(2, "0")}`;
}

function getActiveLayerMap() {
  return state.layers[state.activeLayer];
}

function getDefaultForLayer(layerIdx, uiIdx) {
  if (layerIdx === 0) return REFERENCE_KEY_TABLE[uiIdx] || BLANK_KEY;
  return TRANSPARENT_KEY;
}

let savedMacrosSnapshot = "";
function serializeMacrosForDirtyCheck() {
  return JSON.stringify(
    state.macros.map((m) => ({
      e: (m && Array.isArray(m.events) ? m.events : []).map((ev) => [ev.code, ev.isUp ? 1 : 0, ev.type || 0, ev.delay || 0]),
      a: (m && Array.isArray(m.actions) ? m.actions : []).map((ac) => [ac.kind, ac.code || 0, ac.delay || 0, ac.holdMs || 0]),
    }))
  );
}
function snapshotSavedMacros() {
  savedMacrosSnapshot = serializeMacrosForDirtyCheck();
}
function hasUnsavedMacros() {
  return serializeMacrosForDirtyCheck() !== savedMacrosSnapshot;
}

function snapshotSavedKeymap() {
  state.savedLayers = { 0: {}, 1: {}, 2: {} };
  for (const l of [0, 1, 2]) {
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
      state.savedLayers[l][i] = state.layers[l][i] ? [...state.layers[l][i]] : [...getDefaultForLayer(l, i)];
    }
  }
  updateUnsavedIndicator();
}

function countUnsavedKeys() {
  let count = 0;
  for (const l of [0, 1, 2]) {
    for (const k of NT75_LAYOUT) {
      const cur = state.layers[l][k.uiIndex];
      const saved = state.savedLayers[l][k.uiIndex];
      if (cur && saved && !bytesEqual(cur, saved)) count++;
    }
  }
  return count;
}

function updateUnsavedIndicator() {
  const n = countUnsavedKeys();
  const bar = $("keymapSaveBar");
  const badge = $("unsavedBadge");
  const txt = $("unsavedText");
  const discardBtn = $("btnDiscardKeymap");
  const layerTag = $("activeLayerTag");

  if (layerTag) {
    layerTag.textContent = `${t("editingLayerPrefix")} ${state.activeLayer}`;
    layerTag.style.color =
      state.activeLayer === 0 ? "var(--via-accent)" : state.activeLayer === 1 ? "var(--via-purple)" : "var(--via-blue)";
  }
  bar.classList.toggle("has-unsaved", n > 0);
  badge.classList.toggle("dirty", n > 0);
  discardBtn.style.display = n > 0 ? "inline-flex" : "none";
  txt.textContent = n > 0 ? `${n} ${t("keymapUnsavedCount")}` : t("keymapAllSaved");
}

function initDefaults() {
  state.layers = { 0: {}, 1: {}, 2: {} };
  state.trnsKeys = new Set();
  state.perKeyColors = {};
  for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
    state.layers[0][i] = REFERENCE_KEY_TABLE[i] ? [...REFERENCE_KEY_TABLE[i]] : [...BLANK_KEY];
    state.layers[1][i] = [...TRANSPARENT_KEY];
    state.layers[2][i] = [...TRANSPARENT_KEY];
    state.perKeyColors[i] = { r: 224, g: 90, b: 109 };
  }
  state.macros = Array.from({ length: 8 }, (_, idx) => ({
    name: `Macro ${idx + 1}`,
    events: [],
  }));
  state.knob = {
    ccw: [0x30, 0xea, 0x00],
    press: [0x30, 0xe2, 0x00],
    cw: [0x30, 0xe9, 0x00],
  };
  snapshotSavedKeymap();
  snapshotSavedMacros();
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (I18N[state.lang][key]) el.textContent = I18N[state.lang][key];
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (I18N[state.lang][key]) el.title = I18N[state.lang][key];
  });
  $("keyCaptureInput").placeholder = t("pressToCapture");
  $("macroTextInput").placeholder = t("macroTextPlaceholder");
  $("macroKeyCapture").placeholder = t("pressToCapture");
  $("langVi").classList.toggle("active", state.lang === "vi");
  $("langEn").classList.toggle("active", state.lang === "en");

  renderStandardKeyTiles();
  renderQuickCategories();
  renderMacroEditor();
  renderLightModeSelect();
  renderMusicControls();
  renderKeyboard();
  renderSelectedKeyPanel();
  updateConnectionUI();
  updateUnsavedIndicator();
}

function updateConnectionUI() {
  const pill = $("statusPill");
  const txt = $("statusText");
  pill.classList.remove("connected", "demo");

  const modelSel = $("deviceModelSelect");
  const screenNav = $("navScreenBtn");
  const wirelessWarn = $("screenWirelessWarn");
  const isF75Wireless = Boolean(f75Dev.connected && f75Dev.device && f75Dev.device.productId === 0x0150);

  if (dev.demoMode) {
    pill.classList.add("demo");
    txt.textContent = t("statusDemo");
    $("btnConnect").style.display = "inline-flex";
    $("btnDemo").style.display = "none";
    $("btnDisconnect").style.display = "inline-flex";
    if (modelSel) modelSel.style.display = "";
  } else if (f75Dev.connected) {
    pill.classList.add("connected");
    txt.textContent = `${t("statusConnected")}: F-englingdu F75${isF75Wireless ? " (2.4G)" : " (USB)"}`;
    $("btnConnect").style.display = "none";
    $("btnDemo").style.display = "none";
    $("btnDisconnect").style.display = "inline-flex";
    if (modelSel) modelSel.style.display = "none";
    if (screenNav) screenNav.style.display = "";
  } else if (dev.connected) {
    pill.classList.add("connected");
    txt.textContent = `${t("statusConnected")}: ${dev.productName}`;
    $("btnConnect").style.display = "none";
    $("btnDemo").style.display = "none";
    $("btnDisconnect").style.display = "inline-flex";
    // Strictly hide F75 TFT Screen tab & model switcher whenever NT75 or any non-F75 board is connected
    if (modelSel) modelSel.style.display = "none";
    if (screenNav) screenNav.style.display = "none";
    if (state.deviceModel !== "nt75") {
      state.deviceModel = "nt75";
      if (state.activeTab === "screen") switchTab("keymap");
      renderKeyboard();
    }
  } else {
    txt.textContent = t("statusDisconnected");
    $("btnConnect").style.display = "inline-flex";
    $("btnDemo").style.display = "inline-flex";
    $("btnDisconnect").style.display = "none";
    if (modelSel) modelSel.style.display = "";
    if (screenNav) screenNav.style.display = state.deviceModel === "f75" ? "" : "none";
  }

  if (wirelessWarn) wirelessWarn.style.display = isF75Wireless ? "block" : "none";
  if ($("btnScreenUpload") && !tftState.uploading) {
    $("btnScreenUpload").disabled = isF75Wireless || tftState.encodedFrames.length === 0;
  }
}

/* ==================== SCULPTED VIA KEYBOARD VISUAL ==================== */
const themeMediaQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

const THEME_FONT_STACKS = {
  system: '"Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif',
  bahnschrift: '"Bahnschrift", "Montserrat", "DIN Alternate", sans-serif',
  verdana: '"Verdana", "Inter", "Geneva", sans-serif',
  trebuchet: '"Trebuchet MS", "Roboto", "Tahoma", sans-serif',
  serif: '"Times New Roman", "Palatino Linotype", serif',
  mono: '"Consolas", "JetBrains Mono", "Cascadia Code", "Courier New", monospace',
  hand: '"Segoe Print", "Comic Sans MS", cursive, sans-serif',
};

function applyThemeAccent(hex = state.themeAccent) {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : "#e05a6d";
  state.themeAccent = clean;
  try { localStorage.setItem("nt75_theme_accent", clean); } catch (_) {}
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const root = document.documentElement;
  const isLight = root.dataset.theme === "light";
  const hr = isLight ? Math.max(0, r - 18) : Math.min(255, r + 18);
  const hg = isLight ? Math.max(0, g - 18) : Math.min(255, g + 18);
  const hb = isLight ? Math.max(0, b - 18) : Math.min(255, b + 18);
  root.style.setProperty("--via-accent", clean);
  root.style.setProperty("--via-accent-hover", `rgb(${hr}, ${hg}, ${hb})`);
  root.style.setProperty("--via-accent-soft", `rgba(${r}, ${g}, ${b}, ${isLight ? 0.13 : 0.17})`);
  root.style.setProperty("--via-accent-border", `rgba(${r}, ${g}, ${b}, 0.58)`);
  root.style.setProperty("--via-accent-glow", `rgba(${r}, ${g}, ${b}, 0.45)`);

  if ($("themeAccentPicker")) $("themeAccentPicker").value = clean;
  if ($("themeAccentSwatches")) {
    $("themeAccentSwatches").querySelectorAll(".accent-dot").forEach((dot) => {
      dot.classList.toggle("active", (dot.dataset.accent || "").toLowerCase() === clean);
    });
  }
}

function applyThemeFont(fontId = state.themeFont) {
  const key = THEME_FONT_STACKS[fontId] ? fontId : "system";
  state.themeFont = key;
  try { localStorage.setItem("nt75_theme_font", key); } catch (_) {}
  document.body.style.fontFamily = THEME_FONT_STACKS[key];
  if ($("themeFontSelect")) $("themeFontSelect").value = key;
}

function applyTheme(pref = state.themePref) {
  const valid = ["system", "dark", "light"];
  const chosen = valid.includes(pref) ? pref : "system";
  state.themePref = chosen;
  try {
    localStorage.setItem("nt75_theme", chosen);
  } catch (_) {}
  const resolved =
    chosen === "system"
      ? (themeMediaQuery && themeMediaQuery.matches ? "light" : "dark")
      : chosen;
  document.documentElement.dataset.theme = resolved;
  for (const containerId of ["themeToggle", "sysThemeModeGroup"]) {
    const el = $(containerId);
    if (el) {
      el.querySelectorAll("button[data-theme-pref]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.themePref === chosen);
      });
    }
  }
  applyThemeAccent(state.themeAccent);
  applyThemeFont(state.themeFont);
}

if (themeMediaQuery) {
  const onSysThemeChange = () => {
    if (state.themePref === "system") applyTheme("system");
  };
  if (themeMediaQuery.addEventListener) themeMediaQuery.addEventListener("change", onSysThemeChange);
  else if (themeMediaQuery.addListener) themeMediaQuery.addListener(onSysThemeChange);
}

function applyCaseColor(colorId) {
  const valid = state.deviceModel === "f75" ? ["white", "black"] : ["milky", "black", "white", "transparent", "pink", "yellow"];
  const fallback = state.deviceModel === "f75" ? "white" : "milky";
  const chosen = valid.includes(colorId) ? colorId : fallback;
  state.caseColor = chosen;
  try {
    localStorage.setItem("nt75_case_color", chosen);
  } catch (_) {}
  const chassis = $("keyboardChassis");
  if (chassis) {
    chassis.dataset.case = chosen;
    if (chosen !== "milky" && chosen !== "transparent") {
      chassis.style.boxShadow = "";
      chassis.style.backgroundImage = "";
      chassis.style.borderColor = "";
    }
  }
  const pills = $("caseColorPills");
  if (pills) {
    pills.querySelectorAll(".case-dot").forEach((b) => {
      const allowed = valid.includes(b.dataset.case);
      b.style.display = allowed ? "" : "none";
      b.classList.toggle("active", allowed && b.dataset.case === chosen);
    });
  }
  if (!isLiveRgbActive() && keycapVisuals.size > 0) {
    renderRgbPreviewFrame(performance.now());
  }
}

let lastCaseGlowKey = "";
function updateTranslucentCaseGlow(sumR, sumG, sumB, litCount, totalCount) {
  const chassis = $("keyboardChassis");
  if (!chassis) return;
  const isMilky = state.caseColor === "milky";
  const isTrans = state.caseColor === "transparent";
  if (!isMilky && !isTrans) {
    if (lastCaseGlowKey !== "solid") {
      lastCaseGlowKey = "solid";
      chassis.style.boxShadow = "";
      chassis.style.backgroundImage = "";
      chassis.style.borderColor = "";
    }
    return;
  }
  if (litCount === 0) {
    const emptyKey = `${state.caseColor}:0`;
    if (lastCaseGlowKey !== emptyKey) {
      lastCaseGlowKey = emptyKey;
      chassis.style.boxShadow = "";
      chassis.style.backgroundImage = "";
      chassis.style.borderColor = "";
    }
    return;
  }
  // Quantize RGB (step 4) and coverage (step 5%) to avoid redundant full-chassis repaints
  const avgR = Math.round(sumR / litCount) & 0xfc;
  const avgG = Math.round(sumG / litCount) & 0xfc;
  const avgB = Math.round(sumB / litCount) & 0xfc;
  const covStep = Math.round(Math.min(1, litCount / Math.max(1, totalCount * 0.42)) * 20);
  const glowKey = `${state.caseColor}:${avgR},${avgG},${avgB},${covStep}`;
  if (glowKey === lastCaseGlowKey) return;
  lastCaseGlowKey = glowKey;

  const coverage = covStep / 20;
  const diffAlpha = (isMilky ? 0.52 : 0.26) * coverage;
  const rimAlpha = (isMilky ? 0.72 : 0.44) * coverage;
  const haloAlpha = (isMilky ? 0.50 : 0.30) * coverage;

  if (isMilky) {
    // Higher milky opacity (less see-through) + strong frosted polycarbonate LED diffusion through the case
    chassis.style.backgroundImage =
      `radial-gradient(ellipse at 50% 50%, rgba(${avgR}, ${avgG}, ${avgB}, ${diffAlpha.toFixed(2)}) 0%, rgba(${avgR}, ${avgG}, ${avgB}, ${(diffAlpha * 0.48).toFixed(2)}) 58%, rgba(212, 218, 234, 0.64) 100%), ` +
      `linear-gradient(180deg, rgba(232, 236, 246, 0.76) 0%, rgba(206, 212, 228, 0.70) 100%)`;
    chassis.style.borderColor = `rgba(${Math.round(avgR * 0.45 + 140)}, ${Math.round(avgG * 0.45 + 140)}, ${Math.round(avgB * 0.45 + 140)}, 0.85)`;
  } else {
    chassis.style.backgroundImage = `radial-gradient(ellipse at 50% 50%, rgba(${avgR}, ${avgG}, ${avgB}, ${diffAlpha.toFixed(2)}) 0%, rgba(185, 198, 220, 0.18) 75%, rgba(145, 160, 185, 0.14) 100%)`;
    chassis.style.borderColor = "";
  }
  chassis.style.boxShadow =
    `0 22px 48px rgba(0, 0, 0, 0.52), ` +
    `0 0 ${isMilky ? 40 : 32}px rgba(${avgR}, ${avgG}, ${avgB}, ${haloAlpha.toFixed(2)}), ` +
    `inset 0 0 ${isMilky ? 44 : 34}px rgba(${avgR}, ${avgG}, ${avgB}, ${rimAlpha.toFixed(2)}), ` +
    `inset 0 1px 0 rgba(255, 255, 255, ${isMilky ? 0.72 : 0.58})`;
}

const testerKeyEls = new Map();
let applyUiScaleFn = null;
let perKeyBrushDragging = false;
let perKeyBrushErase = false;
let layerOsdTimer = null;
let layerOsdEnabled = true;
let saveMode = "manual";
let autoSaveInFlight = false;
let autoSaveTimer = null;
let autoSaveQueued = false;
const dirtyFlags = { light: false, customRgb: false, sideLed: false };
try {
  const savedOsd = localStorage.getItem("nt75_layer_osd");
  if (savedOsd !== null) layerOsdEnabled = savedOsd === "1";
  const savedMode = localStorage.getItem("nt75_save_mode");
  if (savedMode === "manual" || savedMode === "auto_blur") saveMode = savedMode;
} catch (_) {}

function scheduleAutoApply(delayMs = 450) {
  if (saveMode !== "auto_blur") return;
  // Never auto-flash Keymap/LED to F75 or while Live RGB (Music/Live FX) is streaming
  if (!dev.connected || dev.demoMode || f75Dev.connected || isLiveRgbActive()) return;
  if (autoSaveInFlight) {
    autoSaveQueued = true;
    return;
  }
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    autoSaveTimer = null;
    runAutoSaveOnBlur();
  }, delayMs);
}

function markDirty(kind) {
  if (kind && kind in dirtyFlags) dirtyFlags[kind] = true;
  scheduleAutoApply(450);
}

function showLayerOsd(layerIdx, forcePreview = false) {
  if (!forcePreview && !layerOsdEnabled) return;
  const idx = Math.max(0, Math.min(2, Number(layerIdx) || 0));
  const colors = ["#e05a6d", "#a855f7", "#60a5fa"];
  const subsVi = ["Mặc định (Base)", "Layer phụ 1", "Layer phụ 2"];
  const subsEn = ["Base Layer", "Layer 1", "Layer 2"];
  const sub = state.lang === "vi" ? subsVi[idx] : subsEn[idx];

  // Show sleek in-app OSD HUD
  const el = $("layerOsd");
  if (el) {
    el.style.setProperty("--osd-color", colors[idx]);
    $("layerOsdTitle").textContent = `LAYER ${idx}`;
    $("layerOsdSub").textContent = sub;
    el.classList.add("show");
    if (layerOsdTimer) clearTimeout(layerOsdTimer);
    layerOsdTimer = setTimeout(() => {
      layerOsdTimer = null;
      el.classList.remove("show");
    }, 1250);
  }

  // On Electron Desktop, also show the system-wide corner overlay (visible even over games/other apps!)
  if (window.nt75Desktop && typeof window.nt75Desktop.showLayerOsd === "function") {
    if (forcePreview || document.hidden || !document.hasFocus()) {
      window.nt75Desktop.showLayerOsd(idx, sub);
    }
  }
}

window.addEventListener("pointerup", () => { perKeyBrushDragging = false; });
window.addEventListener("pointercancel", () => { perKeyBrushDragging = false; });

function paintSlideSlot(uiIndex, erase = false) {
  const cur = slideEngine.slides[selectedSlideIdx];
  if (!cur) return;
  cur.colors[uiIndex] = erase ? { r: 0, g: 0, b: 0 } : { ...slideBrushRgb };
  if (!erase) recordSlideRecentColor(rgbToHex(slideBrushRgb.r, slideBrushRgb.g, slideBrushRgb.b));
  syncFxPreviewConfig(false);
  if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
}

function paintPerKeySlot(uiIndex, erase = false) {
  state.perKeyColors[uiIndex] = erase
    ? { r: 0, g: 0, b: 0 }
    : { r: state.config.red, g: state.config.green, b: state.config.blue };
  markDirty("customRgb");
  if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
}

function renderKeyboard() {
  const chassis = $("keyboardChassis");
  chassis.dataset.case = state.caseColor || "milky";
  chassis.querySelectorAll(".keycap, .knob-widget, .tft-screen-widget").forEach((el) => el.remove());
  keycapVisuals.clear();
  testerKeyEls.clear();

  if (state.activeTab === "tester") {
    chassis.classList.add("is-full108");
    chassis.classList.remove("is-f75");
    for (const k of FULL_108_LAYOUT) {
      const el = document.createElement("div");
      el.className = "keycap";
      el.dataset.code = k.code;
      if (k.isAccent) el.classList.add("is-accent");
      else if (k.isMod) el.classList.add("is-mod");

      el.style.left = `calc(16px + ${k.x} * var(--key-unit))`;
      el.style.top = `calc(16px + ${k.row} * var(--key-unit))`;
      el.style.width = `calc(${k.w} * var(--key-unit) - 4px)`;
      el.style.height = `calc(${k.h || 1} * var(--key-unit) - 4px)`;

      const dish = document.createElement("div");
      dish.className = "keycap-dish";
      if (k.shift) {
        const shiftSpan = document.createElement("div");
        shiftSpan.className = "keycap-shift";
        shiftSpan.textContent = k.shift;
        dish.appendChild(shiftSpan);
      }
      const mainSpan = document.createElement("div");
      mainSpan.className = "keycap-main";
      mainSpan.textContent = k.label;
      dish.appendChild(mainSpan);
      el.appendChild(dish);

      if (testerState.tested.has(k.code)) el.classList.add("test-tested");
      if (testerState.chatterUi.has(k.code)) el.classList.add("test-chatter");
      if (testerState.pressedUi.has(k.code)) el.classList.add("test-pressed");

      testerKeyEls.set(k.code, el);
      chassis.appendChild(el);
    }
    updateTranslucentCaseGlow(0, 0, 0, 0, FULL_108_LAYOUT.length);
    applySideLedPreview();
    return;
  }

  chassis.classList.remove("is-full108");
  const isF75 = state.deviceModel === "f75";
  chassis.classList.toggle("is-f75", isF75);
  const activeLayout = isF75 ? F75_LAYOUT : NT75_LAYOUT;
  const padCss = isF75 ? "12px" : "16px";
  const isPerKeyMode = state.activeTab === "backlight" && state.config.ledModeHw === 20;

  for (const k of activeLayout) {
    const el = document.createElement("div");
    el.className = "keycap";
    el.dataset.uiIndex = k.uiIndex;

    if (ACCENT_UI_KEYS.has(k.uiIndex)) el.classList.add("is-accent");
    else if (MOD_UI_KEYS.has(k.uiIndex)) el.classList.add("is-mod");

    const layerMap = getActiveLayerMap();
    const def = getDefaultForLayer(state.activeLayer, k.uiIndex);
    const assigned = layerMap[k.uiIndex] || def;
    const saved = (state.savedLayers[state.activeLayer] && state.savedLayers[state.activeLayer][k.uiIndex]) || def;
    const isModified = !bytesEqual(assigned, def);
    const isUnsaved = !bytesEqual(assigned, saved);
    const isFnTrigger = bytesEqual(state.layers[0][k.uiIndex], HW_FN_KEY);
    const isTrns =
      bytesEqual(assigned, TRANSPARENT_KEY) ||
      (state.activeLayer === 0 && state.trnsKeys.has(k.uiIndex) && !isModified);
    const isBlank = !isTrns && bytesEqual(assigned, BLANK_KEY);

    if (k.uiIndex === state.selectedUiIndex && state.selectedTarget === "key" && state.activeTab === "keymap") {
      el.classList.add("selected");
    }
    if (isUnsaved) el.classList.add("unsaved");
    else if (isModified) el.classList.add("modified");
    if (state.activeLayer > 0) {
      if (isFnTrigger) el.classList.add("fn-trigger");
      else if (isTrns) el.classList.add("is-trns");
      else if (isBlank) el.classList.add("is-blank");
      else el.classList.add("fn-active");
    } else {
      if (isFnTrigger) el.classList.add("fn-trigger");
      if (isTrns) el.classList.add("is-trns");
      if (isBlank) el.classList.add("is-blank");
    }

    el.style.left = `calc(${padCss} + ${k.x} * var(--key-unit))`;
    el.style.top = `calc(${padCss} + ${k.row} * var(--key-unit))`;
    el.style.width = `calc(${k.w} * var(--key-unit) - 4px)`;
    el.style.height = `calc(var(--key-unit) - 4px)`;

    const dish = document.createElement("div");
    dish.className = "keycap-dish";

    const desc = describeKeycode(assigned, state.lang);
    const shiftLegend =
      state.activeLayer === 0 && !isTrns && !isBlank && assigned[0] === 0x20 && assigned[1] === 0x00
        ? HID_SHIFT_LEGENDS[assigned[2]]
        : null;
    if (shiftLegend) {
      const shiftSpan = document.createElement("div");
      shiftSpan.className = "keycap-shift";
      shiftSpan.textContent = shiftLegend;
      dish.appendChild(shiftSpan);
    }

    const mainSpan = document.createElement("div");
    mainSpan.className = "keycap-main";
    mainSpan.textContent = isTrns ? "▽" : isBlank ? "" : desc.short;
    dish.appendChild(mainSpan);

    if (isModified || isTrns || isBlank) {
      const subSpan = document.createElement("div");
      subSpan.className = "keycap-sub";
      subSpan.textContent = k.label;
      dish.appendChild(subSpan);
    }

    // Enlarged LED bar + soft glow at bottom of keycap dish
    const led = document.createElement("div");
    led.className = "keycap-led";
    let ledCssColor = "transparent";
    if (state.config.ledModeHw === 21 || state.config.brightness === 0) {
      ledCssColor = "transparent";
    } else if (state.config.ledModeHw === 20) {
      const c = state.perKeyColors[k.uiIndex] || { r: 0, g: 0, b: 0 };
      ledCssColor = c.r + c.g + c.b > 6 ? `rgb(${c.r}, ${c.g}, ${c.b})` : "transparent";
      if (isPerKeyMode && c.r + c.g + c.b > 20) {
        dish.style.boxShadow = `inset 0 0 0 1.5px rgb(${c.r}, ${c.g}, ${c.b}), inset 0 -12px 16px rgba(${c.r}, ${c.g}, ${c.b}, 0.28)`;
      }
    } else if (state.config.multiColor || state.config.ledModeHw === 4) {
      const hue = Math.round((k.x / 16.25) * 300);
      ledCssColor = `hsl(${hue}, 92%, 62%)`;
    } else {
      ledCssColor = `rgb(${state.config.red}, ${state.config.green}, ${state.config.blue})`;
    }
    led.style.background = ledCssColor;
    if (ledCssColor !== "transparent") {
      led.style.boxShadow = `0 0 8px ${ledCssColor}`;
    }
    dish.appendChild(led);
    el.appendChild(dish);
    keycapVisuals.set(k.uiIndex, { el, dish, led, x: k.x + k.w * 0.5, row: k.row });

    if (state.activeTab === "tester") {
      if (testerState.tested.has(k.uiIndex)) el.classList.add("test-tested");
      if (testerState.chatterUi.has(k.uiIndex)) el.classList.add("test-chatter");
      if (testerState.pressedUi.has(k.uiIndex)) el.classList.add("test-pressed");
    }

    el.addEventListener("pointerdown", (e) => {
      if (isSlidePainterActive()) {
        perKeyBrushDragging = true;
        perKeyBrushErase = e.button === 2;
        paintSlideSlot(k.uiIndex, perKeyBrushErase);
        e.preventDefault();
      } else if (state.activeTab === "backlight" && state.config.ledModeHw === 20) {
        perKeyBrushDragging = true;
        perKeyBrushErase = e.button === 2;
        paintPerKeySlot(k.uiIndex, perKeyBrushErase);
        e.preventDefault();
      }
    });

    el.addEventListener("pointerenter", () => {
      if (!perKeyBrushDragging) return;
      if (isSlidePainterActive()) {
        paintSlideSlot(k.uiIndex, perKeyBrushErase);
      } else if (state.activeTab === "backlight" && state.config.ledModeHw === 20) {
        paintPerKeySlot(k.uiIndex, perKeyBrushErase);
      }
    });

    el.addEventListener("contextmenu", (e) => {
      if (isSlidePainterActive() || (state.activeTab === "backlight" && state.config.ledModeHw === 20)) {
        e.preventDefault();
      }
    });

    el.addEventListener("click", () => {
      if (state.config.ledModeHw === 7 || state.config.ledModeHw === 8 || state.config.ledModeHw === 9) {
        triggerRgbReactivePulse(k.uiIndex);
      }
      if (liveFxEngine.running && !liveFxPickingKeys) {
        liveFxEngine.triggerKeyPulse(k.uiIndex);
      }
      if (state.activeTab === "tester") return;
      if (isSlidePainterActive()) {
        paintSlideSlot(k.uiIndex, false);
        return;
      }
      if (
        state.activeTab === "backlight" &&
        liveFxEngine.mode === "layers" &&
        liveFxPickingKeys
      ) {
        const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
        if (layer && layer.zone === "custom") {
          const cur = Array.isArray(layer.customKeys) ? layer.customKeys : [];
          const pos = cur.indexOf(k.uiIndex);
          if (pos >= 0) cur.splice(pos, 1);
          else cur.push(k.uiIndex);
          layer.customKeys = cur;
          renderLiveFxLayerEditor();
          renderLiveFxMaskHighlights();
          return;
        }
      }
      if (state.activeTab === "backlight" && state.config.ledModeHw === 20) {
        paintPerKeySlot(k.uiIndex, false);
      } else {
        state.selectedTarget = "key";
        state.selectedUiIndex = k.uiIndex;
        if (state.activeTab !== "keymap") switchTab("keymap");
        renderKeyboard();
        renderSelectedKeyPanel();
      }
    });

    chassis.appendChild(el);
  }

  // On F-englingdu F75, render live 128x128 TFT Screen widget in the PrtSc slot (x=14.0)
  if (isF75) {
    const tftWrap = document.createElement("div");
    tftWrap.className = "tft-screen-widget";
    tftWrap.title = state.lang === "vi" ? "Màn hình TFT 128×128 (Nhấp để tùy chỉnh Ảnh/GIF)" : "128×128 TFT Screen (Click to customize Image/GIF)";
    const tftCanvas = document.createElement("canvas");
    tftCanvas.id = "chassisTftCanvas";
    tftCanvas.width = F75_SCREEN_W;
    tftCanvas.height = F75_SCREEN_H;
    tftWrap.appendChild(tftCanvas);
    tftWrap.addEventListener("click", () => switchTab("screen"));
    chassis.appendChild(tftWrap);
    drawChassisTftFrame();
  }

  // Render decorative Rotary Knob at top-right of NT75 chassis (hardware-fixed Vol/Mute on stock firmware)
  const knobEl = document.createElement("div");
  knobEl.className = "knob-widget knob-readonly";
  knobEl.title = isF75
    ? (state.lang === "vi" ? "Núm xoay F75 (Chỉnh menu màn hình TFT — cố định phần cứng)" : "F75 Rotary Knob (TFT screen menu — hardware-fixed)")
    : (state.lang === "vi" ? "Núm xoay âm lượng (Cố định phần cứng: Vol- / Mute / Vol+)" : "Volume Knob (Hardware-fixed: Vol- / Mute / Vol+)");
  knobEl.innerHTML = isF75 ? `<span>KNOB</span><small>TFT</small>` : `<span>KNOB</span><small>VOL</small>`;
  chassis.appendChild(knobEl);

  if (!isLiveRgbActive()) {
    renderRgbPreviewFrame(performance.now());
  }
}

/* ==================== LIVE RGB EFFECT PREVIEW ENGINE ==================== */
const rgbPreviewState = {
  rafId: null,
  lastFrameMs: 0,
  pulses: [], // { x, row, t0, hue }
  lastAutoPulseMs: 0,
  spiralIndex: new Map(), // uiIndex -> normalized [0..1] along true inward spiral
  randomBlink: new Map(), // uiIndex -> { hue, nextMs, activeUntil }
  rainDrops: [], // { x, y, hue }
  lastRainSpawnMs: 0,
  lastRainTickMs: 0,
};

function buildSpiralOrderMap() {
  // Compute true clockwise inward rectangular spiral order across the 6 rows of NT75
  const byRow = Array.from({ length: 6 }, () => []);
  for (const k of NT75_LAYOUT) {
    byRow[k.row].push(k);
  }
  for (const r of byRow) r.sort((a, b) => a.x - b.x);

  const visited = new Set();
  const order = [];
  let top = 0, bottom = 5;
  while (top <= bottom) {
    // Top row left -> right
    for (const k of byRow[top]) {
      if (!visited.has(k.uiIndex)) { visited.add(k.uiIndex); order.push(k.uiIndex); }
    }
    top++;
    // Right edge top -> bottom
    for (let r = top; r <= bottom; r++) {
      for (let i = byRow[r].length - 1; i >= 0; i--) {
        if (!visited.has(byRow[r][i].uiIndex)) {
          visited.add(byRow[r][i].uiIndex);
          order.push(byRow[r][i].uiIndex);
          break;
        }
      }
    }
    // Bottom row right -> left
    if (top <= bottom) {
      for (let i = byRow[bottom].length - 1; i >= 0; i--) {
        const k = byRow[bottom][i];
        if (!visited.has(k.uiIndex)) { visited.add(k.uiIndex); order.push(k.uiIndex); }
      }
      bottom--;
    }
    // Left edge bottom -> top
    for (let r = bottom; r >= top; r--) {
      for (let i = 0; i < byRow[r].length; i++) {
        if (!visited.has(byRow[r][i].uiIndex)) {
          visited.add(byRow[r][i].uiIndex);
          order.push(byRow[r][i].uiIndex);
          break;
        }
      }
    }
  }
  rgbPreviewState.spiralIndex.clear();
  const denom = Math.max(1, order.length - 1);
  order.forEach((uiIdx, idx) => rgbPreviewState.spiralIndex.set(uiIdx, idx / denom));
}
buildSpiralOrderMap();

function seededHue(stepIndex) {
  const s = Math.sin(stepIndex * 127.1 + 311.7) * 43758.5453;
  return ((s - Math.floor(s)) * 360) % 360;
}

function hslToRgbTuple(h, s, l) {
  const hue = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [Math.round(f(hue + 1 / 3) * 255), Math.round(f(hue) * 255), Math.round(f(hue - 1 / 3) * 255)];
}

function triggerRgbReactivePulse(uiIdx) {
  const vis = keycapVisuals.get(uiIdx);
  if (!vis) return;
  rgbPreviewState.pulses.push({
    x: vis.x,
    row: vis.row,
    t0: performance.now(),
    hue: (performance.now() * 0.15 + vis.x * 22) % 360,
  });
  if (rgbPreviewState.pulses.length > 10) rgbPreviewState.pulses.shift();
}

let lastSideLedKey = "";
function applySideLedPreview(nowMs = performance.now()) {
  const chassis = $("keyboardChassis");
  if (!chassis) return;
  const s = state.sideLed;
  const muted = state.activeTab === "tester" || state.deviceModel === "f75";
  const mode = Number(s?.mode ?? 0);
  const bright = Number(s?.brightness ?? 3);
  const isOff = muted || !s || bright === 0 || mode === 6;
  if (isOff) {
    if (lastSideLedKey !== "off") {
      lastSideLedKey = "off";
      chassis.style.setProperty("--side-a", "0");
    }
    return;
  }

  let r = 0, g = 190, b = 255;
  let pulse = 1;
  const tSec = nowMs / 1000;
  if (mode === 0) {
    // Rainbow Wave left -> right
    const hue = (tSec * 75) % 360;
    [r, g, b] = hslToRgbTuple(hue, 0.96, 0.56);
  } else if (mode === 1) {
    // Static
    [r, g, b] = [0, 195, 255];
  } else if (mode === 2) {
    // Static Blink
    [r, g, b] = [0, 195, 255];
    pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(tSec * 4.2));
  } else if (mode === 3) {
    // Full-strip Spectrum Cycle
    const hue = (tSec * 50) % 360;
    [r, g, b] = hslToRgbTuple(hue, 0.95, 0.55);
  } else if (mode === 4) {
    // Split Bounce (color changes each bounce)
    const step = Math.floor(tSec * 2.2);
    const hue = (step * 57) % 360;
    [r, g, b] = hslToRgbTuple(hue, 0.96, 0.56);
    pulse = 0.35 + 0.65 * Math.abs(Math.sin(tSec * Math.PI * 2.2));
  } else if (mode === 5) {
    // Dual Chase left -> right (color changes each blink)
    const step = Math.floor(tSec * 2.8);
    const hue = (step * 73) % 360;
    [r, g, b] = hslToRgbTuple(hue, 0.96, 0.56);
    pulse = 0.3 + 0.7 * Math.abs(Math.sin(tSec * Math.PI * 2.8));
  }

  const qr = (r | 0) & 0xfc;
  const qg = (g | 0) & 0xfc;
  const qb = (b | 0) & 0xfc;
  const baseAlpha = Math.max(0.28, Math.min(1, bright / 3));
  const alpha = Math.max(0.08, Math.min(1, baseAlpha * pulse));
  const aStr = alpha.toFixed(2);
  const sideKey = `${qr},${qg},${qb},${aStr}`;
  if (sideKey === lastSideLedKey) return;
  lastSideLedKey = sideKey;
  chassis.style.setProperty("--side-r", String(qr));
  chassis.style.setProperty("--side-g", String(qg));
  chassis.style.setProperty("--side-b", String(qb));
  chassis.style.setProperty("--side-a", aStr);
}

function renderRgbPreviewFrame(nowMs) {
  applySideLedPreview(nowMs);
  if (isLiveRgbActive() || keycapVisuals.size === 0) return;

  // Mute virtual RGB LEDs & case glow in Key Tester so Tested/Pressed/Chatter colors are 100% clear
  if (state.activeTab === "tester") {
    for (const vis of keycapVisuals.values()) {
      if (vis.lastKey !== "off") {
        vis.lastKey = "off";
        vis.led.style.background = "transparent";
        vis.led.style.opacity = "0";
        vis.led.style.boxShadow = "none";
        vis.dish.style.boxShadow = "";
        vis.el.style.boxShadow = "";
      }
    }
    updateTranslucentCaseGlow(0, 0, 0, 0, keycapVisuals.size);
    return;
  }

  const c = state.config;
  const mode = Number(c.ledModeHw) || 0;
  const brightScale = mode === 21 || c.brightness === 0 ? 0 : Math.max(0.22, (c.brightness || 4) / 4);
  const speedMul = 0.45 + (c.speed ?? 2) * 0.45;
  const dir = c.direction === 1 ? -1 : 1;
  const t = (nowMs / 1000) * speedMul;
  const useMulti = Boolean(c.multiColor) || mode === 4 || mode === 18;
  const isSlideEditing = isSlidePainterActive();
  const activeSlide = isSlideEditing ? slideEngine.slides[selectedSlideIdx] : null;
  const isPerKeyPainter = isSlideEditing || (state.activeTab === "backlight" && mode === 20);

  // Periodic gentle demo pulse for modes 8 (Ripples) & 9 (Traverse);
  // Mode 7 (Reaction) reacts directly to real typing on the keyboard!
  if ((mode === 8 || mode === 9) && nowMs - rgbPreviewState.lastAutoPulseMs > 1800 / speedMul) {
    rgbPreviewState.lastAutoPulseMs = nowMs;
    const keys = Array.from(keycapVisuals.values());
    const pick = keys[Math.floor(Math.random() * keys.length)];
    if (pick) {
      rgbPreviewState.pulses.push({ x: pick.x, row: pick.row, t0: nowMs, hue: (nowMs * 0.12) % 360 });
      if (rgbPreviewState.pulses.length > 8) rgbPreviewState.pulses.shift();
    }
  }
  rgbPreviewState.pulses = rgbPreviewState.pulses.filter((p) => nowMs - p.t0 < 1600);

  // Mode 15 (Rain): spawn real random raindrops from random positions on Row 0 (top row)
  if (mode === 15) {
    const dt = rgbPreviewState.lastRainTickMs ? Math.min(0.12, (nowMs - rgbPreviewState.lastRainTickMs) / 1000) : 0.033;
    rgbPreviewState.lastRainTickMs = nowMs;
    for (const drop of rgbPreviewState.rainDrops) {
      drop.y += dt * (2.9 * speedMul);
    }
    rgbPreviewState.rainDrops = rgbPreviewState.rainDrops.filter((d) => d.y < 7.2);
    const spawnInterval = Math.max(110, 340 / speedMul);
    if (nowMs - rgbPreviewState.lastRainSpawnMs >= spawnInterval && rgbPreviewState.rainDrops.length < 9) {
      rgbPreviewState.lastRainSpawnMs = nowMs;
      const topKeys = NT75_LAYOUT.filter((k) => k.row === 0);
      const pick = topKeys[Math.floor(Math.random() * topKeys.length)];
      const spawnX = pick ? pick.x + pick.w * 0.5 : Math.random() * 15.5;
      rgbPreviewState.rainDrops.push({
        x: spawnX,
        y: -0.2,
        hue: Math.random() * 360,
      });
    }
  } else {
    rgbPreviewState.lastRainTickMs = 0;
  }

  let glowSumR = 0, glowSumG = 0, glowSumB = 0, glowLit = 0;
  const isTranslucentCase = state.caseColor === "milky" || state.caseColor === "transparent";

  for (const [uiIdx, vis] of keycapVisuals.entries()) {
    let r = 0, g = 0, b = 0;
    let intensity = 1;

    if (isSlideEditing && activeSlide) {
      const sc = resolveSlideKeyColor(activeSlide, uiIdx);
      r = sc.r; g = sc.g; b = sc.b;
      intensity = (r + g + b) > 6 ? 1 : 0;
    } else if (brightScale === 0) {
      intensity = 0;
    } else if (mode === 20) {
      const pc = state.perKeyColors[uiIdx] || { r: 0, g: 0, b: 0 };
      r = pc.r; g = pc.g; b = pc.b;
      intensity = (r + g + b) > 6 ? brightScale : 0;
    } else if (mode === 29) {
      // Idle Audio Wave standby glow
      const hue = (vis.x * 20 + t * 50) % 360;
      [r, g, b] = hslToRgbTuple(hue, 0.9, 0.52);
      intensity = 0.35 * brightScale;
    } else {
      let hue = 0;
      const nx = vis.x / 16.25;
      const ny = vis.row / 5;
      const dx = vis.x - 8.1;
      const dy = (vis.row - 2.5) * 1.4;
      const dist = Math.hypot(dx, dy);

      if (state.deviceModel === "f75") {
        // F-englingdu F75 hardware-accurate RGB preview simulation (NT75 remains untouched below)
        const keyRandHue = seededHue(uiIdx * 17 + 3);
        switch (mode) {
          case 1: // Neon_stream (Sóng lượn ngang thuần, không chéo)
            hue = ((nx * 360 - t * 135) % 360 + 360) % 360;
            intensity = 0.8 + 0.2 * Math.sin(nx * 6 - t * 3.5);
            break;
          case 2: // Colorful waterfall (Chảy từ trên xuống dưới theo hàng)
            hue = ((ny * 300 - t * 110) % 360 + 360) % 360;
            intensity = 0.65 + 0.35 * Math.sin(ny * 5 - t * 3.0);
            break;
          case 3: { // Rotating windmill (Cối xay gió RGB xoay quanh tâm)
            const angDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
            hue = ((angDeg - t * 160) % 360 + 360) % 360;
            intensity = 0.85 + 0.15 * Math.sin((angDeg * Math.PI) / 90 - t * 3);
            break;
          }
          case 4: // Rainbow (Quang phổ)
            hue = (t * 36) % 360;
            intensity = 1;
            break;
          case 5: // Respire (Màu ngẫu nhiên tĩnh từng phím, thở lên xuống)
            hue = keyRandHue;
            intensity = 0.08 + 0.92 * (0.5 + 0.5 * Math.sin(t * 1.4));
            break;
          case 6: // Fixed_on (Tĩnh, Colorful là ô màu ngẫu nhiên từng phím)
            hue = keyRandHue;
            intensity = 1;
            break;
          case 7: // Reaction (Phản ứng đúng phím bấm, màu ngẫu nhiên)
            intensity = 0.06;
            for (const p of rgbPreviewState.pulses) {
              const age = (nowMs - p.t0) / 1000;
              if (Math.hypot(vis.x - p.x, vis.row - p.row) < 0.85) {
                const v = Math.max(0, 1 - age * 1.15);
                if (v > intensity) { intensity = v; hue = p.hue; }
              }
            }
            break;
          case 8: // Ripples_shining (Gợn sóng lan tỏa, màu ngẫu nhiên)
            intensity = 0.06;
            for (const p of rgbPreviewState.pulses) {
              const age = (nowMs - p.t0) / 1000;
              const radius = age * 13 * speedMul;
              const d = Math.hypot(vis.x - p.x, (vis.row - p.row) * 1.25);
              const ring = Math.max(0, 1 - Math.abs(d - radius) / 1.9) * Math.max(0, 1 - age * 0.85);
              if (ring > intensity) { intensity = ring; hue = seededHue(uiIdx * 11 + Math.floor(p.hue)); }
            }
            break;
          case 9: // Flash_away (Xuyên hàng, màu ngẫu nhiên)
            intensity = 0.06;
            for (const p of rgbPreviewState.pulses) {
              const age = (nowMs - p.t0) / 1000;
              if (Math.abs(vis.row - p.row) < 0.5) {
                const spread = age * 18 * speedMul;
                const d = Math.abs(vis.x - p.x);
                const beam = Math.max(0, 1 - Math.abs(d - spread) / 2.0) * Math.max(0, 1 - age * 0.9);
                if (beam > intensity) { intensity = beam; hue = seededHue(uiIdx * 7 + Math.floor(p.hue)); }
              }
            }
            break;
          case 10: { // Stars_twinkle (Nháy phím ngẫu nhiên, màu ngẫu nhiên)
            const seed = Math.sin(uiIdx * 12.9898 + 78.233) * 43758.5453;
            const phase = (seed - Math.floor(seed)) * 6.283;
            const twinkle = Math.pow(Math.max(0, Math.sin(t * 2.8 + phase)), 4);
            hue = seededHue(uiIdx * 19 + Math.floor(t * 0.8));
            intensity = 0.08 + 0.92 * twinkle;
            break;
          }
          case 11: { // Shadow_disappear (Sáng full màu ngẫu nhiên, nhấn tắt rồi fade-in ra màu mới)
            hue = keyRandHue;
            intensity = 0.9;
            for (const p of rgbPreviewState.pulses) {
              const age = (nowMs - p.t0) / 1000;
              if (Math.hypot(vis.x - p.x, vis.row - p.row) < 0.85 && age < 1.2) {
                hue = p.hue;
                intensity = Math.min(0.95, age / 1.0);
              }
            }
            break;
          }
          case 12: { // Retro_snake (Con rắn ziczac nhiều màu sắc ngẫu nhiên trên từng phím)
            const rowEven = vis.row % 2 === 0;
            const snakePos = (vis.row * 16.5 + (rowEven ? vis.x : 16.25 - vis.x)) / 99;
            const head = (t * 0.28) % 1;
            const distSnake = (head - snakePos + 1) % 1;
            const tail = distSnake < 0.24 ? 1 - distSnake / 0.24 : 0;
            const lap = Math.floor(t * 0.28);
            hue = seededHue(uiIdx * 73 + lap * 29 + 11);
            intensity = 0.05 + 0.95 * tail;
            break;
          }
          case 13: { // Sine_wave (Nền tĩnh màu ngẫu nhiên + sóng sin sáng quét sang 2 bên)
            const wave = 0.5 + 0.5 * Math.sin(Math.abs(vis.x - 8.1) * 0.9 - t * 3.4);
            hue = keyRandHue;
            intensity = 0.35 + 0.65 * wave;
            break;
          }
          case 14: { // Rainbow_wheel (Bánh xe màu RGB xoay tròn quanh tâm toàn bàn phím)
            const angDeg = (Math.atan2((vis.row - 2.5) * 1.35, vis.x - 7.6) * 180) / Math.PI;
            hue = ((angDeg + 180 - t * 140) % 360 + 360) % 360;
            intensity = 0.94;
            break;
          }
          case 15: { // Raindrops (Cột rơi màu ngẫu nhiên)
            intensity = 0.04;
            for (const drop of rgbPreviewState.rainDrops) {
              if (Math.abs(vis.x - drop.x) < 0.85 && vis.row <= drop.y) {
                const tail = Math.max(0, 1 - (drop.y - vis.row) / 1.85);
                if (tail > intensity) { intensity = tail; hue = drop.hue; }
              }
            }
            break;
          }
          case 16: { // Retinue scanning (Quét qua lại 2 bên, đổi màu khi đổi chiều)
            const scanPhase = t * 1.4;
            const sweepIdx = Math.floor(scanPhase / Math.PI);
            const scanX = ((Math.sin(scanPhase) + 1) / 2) * 16.25;
            const bar = Math.max(0, 1 - Math.abs(vis.x - scanX) / 2.2);
            hue = seededHue(sweepIdx);
            intensity = 0.08 + 0.92 * bar;
            break;
          }
          case 18: // Blossoming (Hoa nở tỏa tròn)
            hue = (dist * 34 - t * 70) % 360;
            intensity = 0.45 + 0.55 * Math.sin(dist * 1.1 - t * 2.1);
            break;
          default:
            hue = keyRandHue;
            intensity = 1;
            break;
        }
      } else switch (mode) {
        case 1: // Corrugated Wave (Sóng lượn)
          hue = (nx * 320 + ny * 90 - dir * t * 140) % 360;
          intensity = 0.72 + 0.28 * Math.sin(nx * 6 - dir * t * 4);
          break;
        case 2: // Cloud (Mây trôi)
          hue = (nx * 240 - dir * t * 90 + Math.sin(ny * 3 + t) * 40) % 360;
          intensity = 0.55 + 0.45 * Math.sin(nx * 4.5 + ny * 2 - dir * t * 2.6);
          break;
        case 3: { // True Spiral (Xoắn ốc: bật/tắt chạy theo đường xoắn ốc)
          const sp = rgbPreviewState.spiralIndex.get(uiIdx) ?? 0;
          const cycle = (t * 0.45) % 2; // 0..1 filling on, 1..2 turning off
          const pos = dir === 1 ? sp : 1 - sp;
          const head = cycle < 1 ? cycle : cycle - 1;
          const lit = cycle < 1 ? pos <= head : pos >= head;
          const edgeGlow = Math.max(0, 1 - Math.abs(pos - head) * 10);
          hue = (sp * 360 + t * 60) % 360;
          intensity = lit ? 0.85 + 0.15 * edgeGlow : edgeGlow * 0.4;
          break;
        }
        case 4: // Spectrum (Quang phổ — tốc độ 1/2 cho khớp phím thật)
          hue = (t * 36) % 360;
          intensity = 1;
          break;
        case 5: // Breath (Hơi thở — tốc độ 1/2 cho khớp phím thật)
          hue = (t * 15) % 360;
          intensity = 0.08 + 0.92 * (0.5 + 0.5 * Math.sin(t * 1.2));
          break;
        case 6: // Static (Sáng tĩnh)
          hue = nx * 300;
          intensity = 1;
          break;
        case 7: // Reaction (Phản hồi phím — sáng đúng phím đang gõ)
          intensity = 0.06;
          for (const p of rgbPreviewState.pulses) {
            const age = (nowMs - p.t0) / 1000;
            const d = Math.hypot(vis.x - p.x, vis.row - p.row);
            if (d < 0.85) {
              const v = Math.max(0, 1 - age * 1.15);
              if (v > intensity) { intensity = v; hue = p.hue; }
            }
          }
          break;
        case 8: // Ripples (Gợn nước)
          intensity = 0.06;
          for (const p of rgbPreviewState.pulses) {
            const age = (nowMs - p.t0) / 1000;
            const radius = age * 13 * speedMul;
            const d = Math.hypot(vis.x - p.x, (vis.row - p.row) * 1.25);
            const ring = Math.max(0, 1 - Math.abs(d - radius) / 1.8) * Math.max(0, 1 - age * 0.85);
            if (ring > intensity) { intensity = ring; hue = (p.hue + d * 24) % 360; }
          }
          break;
        case 9: // Traverse (Xuyên phá)
          intensity = 0.06;
          for (const p of rgbPreviewState.pulses) {
            const age = (nowMs - p.t0) / 1000;
            if (Math.abs(vis.row - p.row) < 0.5) {
              const spread = age * 18 * speedMul;
              const d = Math.abs(vis.x - p.x);
              const beam = Math.max(0, 1 - Math.abs(d - spread) / 2.0) * Math.max(0, 1 - age * 0.9);
              if (beam > intensity) { intensity = beam; hue = (p.hue + d * 18) % 360; }
            }
          }
          break;
        case 10: { // Stars (Sao băng)
          const seed = Math.sin(uiIdx * 12.9898 + 78.233) * 43758.5453;
          const phase = (seed - Math.floor(seed)) * 6.283;
          const twinkle = Math.pow(Math.max(0, Math.sin(t * 2.8 + phase)), 4);
          hue = (uiIdx * 37 + t * 40) % 360;
          intensity = 0.12 + 0.88 * twinkle;
          break;
        }
        case 11: { // Random Color Twinkle (Các phím nháy màu ngẫu nhiên)
          let slot = rgbPreviewState.randomBlink.get(uiIdx);
          if (!slot || nowMs >= slot.nextMs) {
            const dur = 350 + Math.random() * 900;
            slot = {
              hue: Math.random() * 360,
              startMs: nowMs,
              activeUntil: nowMs + dur * 0.72,
              nextMs: nowMs + dur / Math.max(0.5, speedMul * 0.7),
            };
            rgbPreviewState.randomBlink.set(uiIdx, slot);
          }
          hue = slot.hue;
          if (nowMs < slot.activeUntil) {
            const prog = (nowMs - slot.startMs) / Math.max(1, slot.activeUntil - slot.startMs);
            intensity = Math.sin(prog * Math.PI);
          } else {
            intensity = 0.05;
          }
          break;
        }
        case 12: { // Vertical Row Wave (RGB lượn theo hàng, mặc định từ dưới lên)
          // dir=1 (default L->R button): bottom-to-top (+row decreases phase); dir=-1: top-to-bottom
          const rowPhase = dir === 1 ? (5 - vis.row) : vis.row;
          hue = (rowPhase * 56 - t * 110) % 360;
          intensity = 0.6 + 0.4 * Math.sin(rowPhase * 1.15 - t * 3.2);
          break;
        }
        case 13: { // Center Wave (Tỏa từ giữa bàn phím ra ngoài, màu ngẫu nhiên mỗi đợt)
          const waveCycle = t * 1.4;
          const waveIdx = Math.floor(waveCycle);
          const radius = (waveCycle - waveIdx) * 11.5;
          const ring = Math.max(0, 1 - Math.abs(dist - radius) / 2.2);
          hue = seededHue(waveIdx);
          intensity = 0.1 + 0.9 * ring;
          break;
        }
        case 14: { // Cartoon Vortex (4 pha quanh phím I: x≈9.0, row=2 — tốc độ 1.5x, đĩa đặc bán kính 2)
          // Total cycle = 9.0s at 1.5x speed (scaled by speedMul):
          //   0.0..1.6: 2 sóng từ góc trái trên (0,0) & phải dưới (16,5) hội tụ về phím I (9,2)
          //   1.6..5.6: xoay 5 vòng quanh phím I với đĩa đặc màu bán kính 2 (không khoét rỗng)
          //   5.6..6.6: nháy tắt nhẹ
          //   6.6..9.0: tỏa ra 2 bên trái & phải
          const ix = 9.0, iy = 2.0;
          const cycleLen = 9.0;
          const t14 = t * 1.5;
          const cIdx = Math.floor(t14 / cycleLen);
          const ct = t14 % cycleLen;
          hue = seededHue(cIdx * 7 + Math.floor(ct));
          const di = Math.hypot(vis.x - ix, (vis.row - iy) * 1.15);

          if (ct < 1.6) {
            const p = ct / 1.6;
            const ax = p * ix, ay = p * iy;
            const bx = 16.0 - p * (16.0 - ix), by = 5.0 - p * (5.0 - iy);
            const da = Math.hypot(vis.x - ax, (vis.row - ay) * 1.15);
            const db = Math.hypot(vis.x - bx, (vis.row - by) * 1.15);
            intensity = Math.max(0.05, 1 - Math.min(da, db) / 2.2);
          } else if (ct < 5.6) {
            const spinP = (ct - 1.6) / 4.0; // 0..1 -> 5 full rotations (10*PI)
            const ang = spinP * 5 * Math.PI * 2;
            const rSpin = 2.0;
            const sx = ix + Math.cos(ang) * rSpin;
            const sy = iy + (Math.sin(ang) * rSpin) / 1.15;
            const ds = Math.hypot(vis.x - sx, (vis.row - sy) * 1.15);
            // Solid filled interior disc (radius 2) + bright rotating highlight along the rim
            const solidDisc = di <= rSpin ? 0.78 : Math.max(0, 1 - (di - rSpin) / 0.85) * 0.45;
            const headGlow = Math.max(0, 1 - ds / 1.6);
            intensity = Math.max(solidDisc, headGlow);
          } else if (ct < 6.6) {
            const blink = Math.sin(((ct - 5.6) / 1.0) * Math.PI * 3) > 0 ? 0.7 : 0.04;
            intensity = di <= 2.2 ? blink : 0.03;
          } else {
            const spread = ((ct - 6.6) / 2.4) * 10.5;
            const dSide = Math.abs(Math.abs(vis.x - ix) - spread);
            intensity = Math.max(0.04, 1 - dSide / 2.2);
          }
          break;
        }
        case 15: { // Rain (Giọt rơi từ vị trí ngẫu nhiên trên hàng đầu tiên xuống dưới, màu ngẫu nhiên ở RGB)
          intensity = 0.04;
          for (const drop of rgbPreviewState.rainDrops) {
            if (Math.abs(vis.x - drop.x) < 0.85 && vis.row <= drop.y) {
              const tail = Math.max(0, 1 - (drop.y - vis.row) / 1.85);
              if (tail > intensity) {
                intensity = tail;
                hue = drop.hue;
              }
            }
          }
          break;
        }
        case 16: { // Scan (Quét sáng — tốc độ 1/2, màu ngẫu nhiên mỗi lượt ở RGB)
          const scanPhase = t * 1.2;
          const sweepIdx = Math.floor(scanPhase / Math.PI);
          const scanX = ((Math.sin(dir * scanPhase) + 1) / 2) * 16.25;
          const bar = Math.max(0, 1 - Math.abs(vis.x - scanX) / 2.1);
          hue = seededHue(sweepIdx);
          intensity = 0.08 + 0.92 * bar;
          break;
        }
        case 18: // Flowers Blooming (Hiệu ứng tỏa tròn từ tâm, tốc độ 1/2)
          hue = (dist * 34 - t * 70) % 360;
          intensity = 0.45 + 0.55 * Math.sin(dist * 1.1 - t * 2.1);
          break;
        default:
          hue = nx * 300;
          intensity = 1;
          break;
      }

      if (useMulti) {
        [r, g, b] = hslToRgbTuple(hue, 0.94, 0.56);
      } else {
        r = c.red;
        g = c.green;
        b = c.blue;
      }
      intensity = Math.max(0, Math.min(1, intensity)) * brightScale;
    }

    // Keep pure saturated RGB color (never muddy/brown from multiplying RGB down!)
    // Quantize RGB + alpha and dirty-check per keycap so unchanged keys never trigger GPU repaints.
    const alpha = Math.max(0, Math.min(1, intensity));
    const maxCh = Math.max(r, g, b);
    if (alpha > 0.04 && maxCh > 8) {
      const boost = maxCh < 220 ? 220 / maxCh : 1;
      const lr = Math.min(255, Math.round(r * boost)) & 0xfc;
      const lg = Math.min(255, Math.round(g * boost)) & 0xfc;
      const lb = Math.min(255, Math.round(b * boost)) & 0xfc;
      const aStep = Math.round(alpha * 20);
      const keySig = `${lr},${lg},${lb},${aStep},${isPerKeyPainter ? 1 : 0}`;

      if (vis.lastKey !== keySig) {
        vis.lastKey = keySig;
        const aNorm = aStep / 20;
        const rgbStr = `rgb(${lr}, ${lg}, ${lb})`;

        vis.led.style.background = rgbStr;
        vis.led.style.opacity = String(Math.min(1, 0.28 + aNorm * 0.72));
        vis.led.style.boxShadow = `0 0 ${Math.round(5 + aNorm * 8)}px rgba(${lr}, ${lg}, ${lb}, ${(0.55 + aNorm * 0.45).toFixed(2)})`;

        const dishGlowAlpha = (0.16 + aNorm * 0.38).toFixed(2);
        if (isPerKeyPainter) {
          vis.dish.style.boxShadow = `inset 0 0 0 1.5px rgba(${lr}, ${lg}, ${lb}, ${Math.min(1, 0.4 + aNorm * 0.6).toFixed(2)}), inset 0 12px 16px rgba(${lr}, ${lg}, ${lb}, ${dishGlowAlpha})`;
        } else {
          vis.dish.style.boxShadow = `inset 0 12px 16px rgba(${lr}, ${lg}, ${lb}, ${dishGlowAlpha}), inset 0 0 0 1px rgba(${lr}, ${lg}, ${lb}, ${(aNorm * 0.32).toFixed(2)})`;
        }
        if (vis.el.style.boxShadow) vis.el.style.boxShadow = "";
      }

      glowSumR += lr * alpha;
      glowSumG += lg * alpha;
      glowSumB += lb * alpha;
      glowLit += alpha;
    } else if (vis.lastKey !== "off") {
      vis.lastKey = "off";
      vis.led.style.background = "transparent";
      vis.led.style.opacity = "0";
      vis.led.style.boxShadow = "none";
      vis.dish.style.boxShadow = "";
      if (vis.el.style.boxShadow) vis.el.style.boxShadow = "";
    }
  }
  updateTranslucentCaseGlow(glowSumR, glowSumG, glowSumB, glowLit, keycapVisuals.size);
}

function startRgbPreviewLoop() {
  if (rgbPreviewState.rafId) return;
  const reducedMotionMq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  const tick = (nowMs) => {
    rgbPreviewState.rafId = requestAnimationFrame(tick);
    if (document.hidden || isLiveRgbActive() || state.activeTab === "tester") return;
    const mode = Number(state.config.ledModeHw) || 0;
    const sideAnimated = Boolean(state.sideLed && state.sideLed.brightness > 0 && state.sideLed.mode !== 1 && state.sideLed.mode !== 6 && state.activeTab !== "tester");
    // Skip animation loop cost on purely static modes unless Side LED Rainbow is animating
    if ((mode === 6 || mode === 20 || mode === 21 || state.config.brightness === 0) && !sideAnimated) return;
    // Adaptive FPS: ~24 FPS in Lighting tab, ~12 FPS in Keymap/Macro/System tabs to keep weak GPUs snappy
    const frameInterval = reducedMotionMq && reducedMotionMq.matches
      ? 250
      : state.activeTab === "backlight"
        ? 42
        : 85;
    if (nowMs - rgbPreviewState.lastFrameMs < frameInterval) return;
    rgbPreviewState.lastFrameMs = nowMs;
    if (mode === 6 || mode === 20 || mode === 21 || state.config.brightness === 0) {
      applySideLedPreview(nowMs);
    } else {
      renderRgbPreviewFrame(nowMs);
    }
  };
  rgbPreviewState.rafId = requestAnimationFrame(tick);
}

/* ==================== VIA VISUAL KEYCODE PICKER ==================== */
function renderModifierChips() {
  const container = $("modChips");
  container.innerHTML = "";
  for (const m of MODIFIERS) {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.textContent = m.short;
    btn.title = m.label;
    btn.classList.toggle("active", (state.selectedModifiers & m.bit) !== 0);
    btn.addEventListener("click", () => {
      state.selectedModifiers ^= m.bit;
      renderModifierChips();
    });
    container.appendChild(btn);
  }
}

function renderStandardKeyTiles() {
  const container = $("stdKeyTiles");
  container.innerHTML = "";

  // Signature VIA tiles first: Blank (KC_NO) & ▽ (KC_TRNS)
  const blankTile = document.createElement("button");
  blankTile.className = "kc-tile kc-blank";
  blankTile.innerHTML = `<span class="blank-box"></span>`;
  blankTile.title = t("blankKeyTitle");
  blankTile.setAttribute("aria-label", t("blankKeyTitle"));
  blankTile.addEventListener("click", () => assignSelectedKey(BLANK_KEY));
  container.appendChild(blankTile);

  const trnsTile = document.createElement("button");
  trnsTile.className = "kc-tile kc-trns";
  trnsTile.innerHTML = `<span>▽</span>`;
  trnsTile.title = t("trnsKeyTitle");
  trnsTile.setAttribute("aria-label", t("trnsKeyTitle"));
  trnsTile.addEventListener("click", () => assignSelectedKeyTrns());
  container.appendChild(trnsTile);

  for (const m of MODIFIERS) {
    const tile = document.createElement("button");
    tile.className = "kc-tile";
    tile.innerHTML = `<span>${m.short}</span>`;
    tile.title = m.label;
    tile.addEventListener("click", () => assignSelectedKey([0x20, m.bit, 0x00]));
    container.appendChild(tile);
  }

  for (const k of STANDARD_KEYS) {
    if (k.code === 0x00) continue;
    const tile = document.createElement("button");
    tile.className = "kc-tile";
    tile.innerHTML = `<span>${k.short}</span>`;
    tile.title = k.label;
    tile.addEventListener("click", () => {
      assignSelectedKey([0x20, state.selectedModifiers & 0xff, k.code & 0xff]);
    });
    container.appendChild(tile);
  }
}

function renderMacroKeyTiles() {
  const sel = $("macroModeSelect");
  const curMode = sel.value || "regular";
  sel.innerHTML = "";
  for (const m of MACRO_MODES) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m[state.lang] || m.en;
    sel.appendChild(opt);
  }
  sel.value = curMode;
  const activeModeObj = MACRO_MODES.find((m) => m.id === sel.value) || MACRO_MODES[0];
  $("macroRepeatWrap").style.display = activeModeObj.needsCount ? "flex" : "none";

  const box = $("macroKeyTiles");
  box.innerHTML = "";
  for (const item of MACRO_KEYS) {
    const evCount = state.macros[item.index]?.events?.length || 0;
    const tile = document.createElement("button");
    tile.className = "kc-tile wide";
    const sub = evCount > 0 ? `${evCount} ${state.lang === "vi" ? "bước" : "steps"}` : (item[state.lang] || item.en);
    tile.innerHTML = `<span>${item.short}</span><small>${sub}</small>`;
    tile.addEventListener("click", () => {
      const modeObj = MACRO_MODES.find((m) => m.id === $("macroModeSelect").value) || MACRO_MODES[0];
      const param = modeObj.needsCount
        ? Math.max(1, Math.min(255, parseInt($("macroRepeatCount").value, 10) || 2))
        : (modeObj.param ?? 1);
      assignSelectedKey([modeObj.opcode, item.index, param]);
    });
    box.appendChild(tile);
  }
}

function renderQuickCategories() {
  const mapping = [
    ["cat-media", MEDIA_KEYS],
    ["cat-office", OFFICE_KEYS],
    ["cat-mouse", MOUSE_KEYS],
    ["cat-system", SYSTEM_KEYS],
    ["cat-special", SPECIAL_KEYS],
  ];
  for (const [id, list] of mapping) {
    const el = $(id);
    el.innerHTML = "";
    for (const item of list) {
      const tile = document.createElement("button");
      tile.className = `kc-tile wide${item.isBlank ? " kc-blank" : ""}${item.isTrns ? " kc-trns" : ""}`;
      tile.innerHTML = `<span>${item.short}</span><small>${item[state.lang] || item.en}</small>`;
      tile.addEventListener("click", () => {
        if (item.isTrns) assignSelectedKeyTrns();
        else assignSelectedKey(item.bytes);
      });
      el.appendChild(tile);
    }
  }
  renderMacroKeyTiles();
}

function renderSelectedKeyPanel() {
  const emptyEl = $("selectedKeyEmpty");
  const keyEl = $("selectedKeyInfo");
  const uiIdx = state.selectedUiIndex;
  const keyMeta = NT75_LAYOUT.find((k) => k.uiIndex === uiIdx);
  if (!keyMeta) {
    emptyEl.style.display = "block";
    keyEl.style.display = "none";
    return;
  }

  emptyEl.style.display = "none";
  keyEl.style.display = "flex";

  const def = getDefaultForLayer(state.activeLayer, uiIdx);
  const cur = getActiveLayerMap()[uiIdx] || def;
  const hwSlot = dev.uiToHw.has(uiIdx) ? `#${dev.uiToHw.get(uiIdx)}` : `UI #${uiIdx}`;
  const isTrnsL0 = state.activeLayer === 0 && state.trnsKeys.has(uiIdx) && bytesEqual(cur, def);

  $("selKeyName").textContent = state.activeLayer === 0 ? keyMeta.label : `L${state.activeLayer} • ${keyMeta.label}`;
  $("selKeyHex").textContent = formatHexBytes(cur);
  $("selKeyCurrent").textContent = isTrnsL0
    ? `▽ ${t("trnsKeyDesc")} (${describeKeycode(def, state.lang).full})`
    : describeKeycode(cur, state.lang).full;
  $("selKeyDefault").textContent = describeKeycode(def, state.lang).full;
  $("selKeyHwSlot").textContent = hwSlot;
  $("rawHexInput").value = formatHexBytes(cur);

  state.selectedModifiers = cur[0] === 0x20 ? cur[1] : 0;
  renderModifierChips();
}

// Visual reading order (left-to-right, top-to-bottom) for auto-advancing key selection like VIA
const ORDERED_UI_SLOTS = [...NT75_LAYOUT]
  .sort((a, b) => a.row - b.row || a.x - b.x)
  .map((k) => k.uiIndex);

function assignSelectedKey(bytes, markTrns = false, autoAdvance = true) {
  const uiIdx = state.selectedUiIndex;
  if (uiIdx === null || uiIdx === undefined) return;
  if (state.activeLayer === 0) {
    if (markTrns) state.trnsKeys.add(uiIdx);
    else state.trnsKeys.delete(uiIdx);
  }

  getActiveLayerMap()[uiIdx] = [...bytes];

  if (state.activeLayer === 0) {
    const hw = dev.uiToHw.get(uiIdx);
    if (hw !== undefined && hw < dev.currentHwKeymap.length) {
      dev.currentHwKeymap[hw] = [...bytes];
    }
  }

  if (autoAdvance) {
    const pos = ORDERED_UI_SLOTS.indexOf(uiIdx);
    if (pos >= 0 && pos < ORDERED_UI_SLOTS.length - 1) {
      state.selectedUiIndex = ORDERED_UI_SLOTS[pos + 1];
    }
  }

  renderKeyboard();
  renderSelectedKeyPanel();
  renderMatrixInspector();
  updateUnsavedIndicator();
  scheduleAutoApply(450);
}

function assignSelectedKeyTrns() {
  const uiIdx = state.selectedUiIndex;
  if (uiIdx === null || uiIdx === undefined) return;
  if (state.activeLayer > 0) {
    assignSelectedKey(TRANSPARENT_KEY);
  } else {
    const def = REFERENCE_KEY_TABLE[uiIdx] || BLANK_KEY;
    assignSelectedKey(def, true);
  }
}

function setActiveLayer(layerIdx) {
  state.activeLayer = layerIdx;
  $("layerPills").querySelectorAll("button").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.layer) === layerIdx);
  });
  $("layerInfoBanner").style.display = layerIdx > 0 ? "flex" : "none";
  updateUnsavedIndicator();
  renderKeyboard();
  renderSelectedKeyPanel();
}

/* ==================== ONBOARD HARDWARE MACROS (CMD 0x15) ==================== */
function getMacroDelay() {
  const v = parseInt($("macroDelayInput").value, 10);
  return Number.isFinite(v) ? Math.max(1, Math.min(5000, v)) : 25;
}

const MACRO_FLASH_MAX_BYTES = 4096;

function updateMacroMemoryUI() {
  const count = Math.min(8, state.macros.length);
  const headerBytes = 16 + count * 2;
  let totalBytes = headerBytes;
  const breakdown = $("macroMemBreakdown");
  if (breakdown) breakdown.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const evs = state.macros[i].events?.length || 0;
    const slotBytes = 4 + evs * 4;
    totalBytes += slotBytes;
    if (breakdown) {
      const chip = document.createElement("span");
      chip.className = `chip${i === state.selectedMacroIdx ? " active" : ""}`;
      chip.textContent = `M${i + 1}: ${evs} ${state.lang === "vi" ? "bước" : "steps"} (${slotBytes} B)`;
      breakdown.appendChild(chip);
    }
  }
  const activeEvs = state.macros[state.selectedMacroIdx]?.events?.length || 0;
  const activeBytes = 4 + activeEvs * 4;
  const pct = Math.min(100, (totalBytes / MACRO_FLASH_MAX_BYTES) * 100);

  const txtEl = $("macroMemText");
  const barEl = $("macroMemBar");
  if (!txtEl || !barEl) return;
  txtEl.textContent = `${totalBytes} / ${MACRO_FLASH_MAX_BYTES} B (${pct.toFixed(1)}%) • M${state.selectedMacroIdx + 1}: ${activeBytes} B`;
  barEl.style.width = `${Math.max(1.5, pct)}%`;
  const color = pct >= 95 ? "#ef4444" : pct >= 75 ? "#f59e0b" : "var(--via-ok)";
  txtEl.style.color = color;
  barEl.style.background = color;
}

function switchMacroSubTab(sub) {
  if (sub !== "record" && macroRecording) stopMacroRecording();
  $("macroSubTabs").querySelectorAll(".chip").forEach((b) => {
    b.classList.toggle("active", b.dataset.msub === sub);
  });
  for (const id of ["text", "record", "capture", "memory"]) {
    const pane = $(`macro-sub-${id}`);
    if (pane) pane.style.display = id === sub ? "flex" : "none";
  }
  if (sub === "memory") updateMacroMemoryUI();
}

const DOM_MOD_CODE_TO_HID = {
  ControlLeft: 0xe0, ShiftLeft: 0xe1, AltLeft: 0xe2, MetaLeft: 0xe3,
  ControlRight: 0xe4, ShiftRight: 0xe5, AltRight: 0xe6, MetaRight: 0xe7,
};

let macroRecording = false;
let macroRecLastTime = null;
let macroRecHasEvent = false;
const macroRecHeld = new Set();

function isDesktopRawKeySupported() {
  return Boolean(
    window.nt75Desktop &&
      window.nt75Desktop.platform === "linux" &&
      typeof window.nt75Desktop.setRawKeyMode === "function" &&
      typeof window.nt75Desktop.onRawKey === "function"
  );
}

function syncDesktopRawKeyMode() {
  if (!isDesktopRawKeySupported()) return;
  const activeId = document.activeElement && document.activeElement.id;
  const inCaptureInput = activeId === "keyCaptureInput" || activeId === "macroKeyCapture";
  const inTester = state.activeTab === "tester";
  const inRecord = macroRecording && state.activeTab === "macros";
  const inRowCapture = Boolean(listeningMacroAction && state.activeTab === "macros");
  const active = inTester || inRecord || inCaptureInput || inRowCapture;
  const preventDefault = inRecord || inCaptureInput || inRowCapture || (inTester && testerState.lockKeys);
  window.nt75Desktop.setRawKeyMode(active, preventDefault);
}

let listeningMacroAction = null; // { macroIdx, actionIdx }

const MACRO_KEY_OPTIONS = [
  ...Object.entries(MOD_USAGE_NAMES).map(([code, label]) => ({ code: Number(code), label })),
  ...STANDARD_KEYS.filter((k) => k.code > 0).map((k) => ({ code: k.code, label: k.label })),
];

function compileMacroActionsToEvents(actions) {
  const out = [];
  const defaultDelay = getMacroDelay();
  for (const act of actions || []) {
    if (!act) continue;
    const stepDelay = Math.max(1, Math.min(65535, Number(act.delay) || defaultDelay));
    if (act.kind === "text") {
      const evs = textToMacroEvents(act.text || "", stepDelay);
      out.push(...evs);
    } else if (act.kind === "tap") {
      const code = (act.code ?? 0x04) & 0xff;
      const holdMs = Math.max(1, Math.min(65535, Number(act.holdMs) || stepDelay));
      out.push({ code, isUp: false, type: 0, delay: holdMs });
      out.push({ code, isUp: true, type: 0, delay: stepDelay });
    } else if (act.kind === "down") {
      const code = (act.code ?? 0x04) & 0xff;
      out.push({ code, isUp: false, type: 0, delay: stepDelay });
    } else if (act.kind === "up") {
      const code = (act.code ?? 0x04) & 0xff;
      out.push({ code, isUp: true, type: 0, delay: stepDelay });
    } else if (act.kind === "delay") {
      const ms = Math.max(1, Math.min(65535, Number(act.ms) || 50));
      if (out.length > 0) {
        out[out.length - 1].delay = ms;
      }
    }
  }
  return out;
}

function decompileEventsToMacroActions(events) {
  const actions = [];
  const evs = events || [];
  let i = 0;
  while (i < evs.length) {
    const cur = evs[i];
    const next = evs[i + 1];
    // Collapse short Down+Up pair of the same key into a clean Vial "Tap" row
    // while preserving exact holdMs and trailing delay (lossless round-trip!)
    if (
      cur &&
      next &&
      !cur.isUp &&
      next.isUp &&
      cur.code === next.code &&
      (cur.delay || 20) <= 45
    ) {
      const holdMs = Math.max(1, Math.min(65535, Number(cur.delay) || 20));
      const afterDelay = Math.max(1, Math.min(65535, Number(next.delay) || 20));
      const hasExplicitDelay = i + 2 < evs.length && afterDelay > 35;
      actions.push({
        kind: "tap",
        code: cur.code & 0xff,
        holdMs,
        ...(hasExplicitDelay ? {} : { delay: afterDelay }),
      });
      if (hasExplicitDelay) {
        actions.push({ kind: "delay", ms: afterDelay });
      }
      i += 2;
      continue;
    }
    const d = Math.max(1, Math.min(65535, Number(cur.delay) || 20));
    const hasExplicitDelay = i + 1 < evs.length && d > 35;
    actions.push({
      kind: cur.isUp ? "up" : "down",
      code: cur.code & 0xff,
      ...(hasExplicitDelay ? {} : { delay: d }),
    });
    if (hasExplicitDelay) {
      actions.push({ kind: "delay", ms: d });
    }
    i += 1;
  }
  return actions;
}

function ensureMacroActions(macro) {
  if (!macro) return [];
  if (!Array.isArray(macro.actions)) {
    macro.actions = decompileEventsToMacroActions(macro.events || []);
  }
  return macro.actions;
}

function syncMacroEventsFromActions(macro) {
  if (!macro) return;
  macro.events = compileMacroActionsToEvents(ensureMacroActions(macro));
  updateMacroMemoryUI();
}

function stopMacroRecording() {
  if (!macroRecording) return;
  macroRecording = false;
  syncDesktopRawKeyMode();

  // Auto-release any key still held when user stops recording so it never sticks
  const activeMacro = state.macros[state.selectedMacroIdx];
  if (activeMacro && macroRecHeld.size > 0) {
    for (const hid of Array.from(macroRecHeld).reverse()) {
      activeMacro.events.push({ code: hid, isUp: true, type: 0, delay: 15 });
    }
  }
  macroRecHeld.clear();
  macroRecLastTime = null;
  macroRecHasEvent = false;
  const btn = $("btnMacroRecord");
  if (btn) {
    btn.classList.remove("btn-recording");
    btn.textContent = t("macroRecordStart");
  }
  const st = $("macroRecordStatus");
  if (st) st.textContent = t("macroRecordHint");
  if (activeMacro) {
    activeMacro.actions = decompileEventsToMacroActions(activeMacro.events);
  }
  renderMacroEditor();
  renderMacroKeyTiles();
}

function toggleMacroRecording() {
  if (macroRecording) {
    stopMacroRecording();
    return;
  }
  macroRecording = true;
  macroRecLastTime = null;
  macroRecHasEvent = false;
  macroRecHeld.clear();
  if (document.activeElement && typeof document.activeElement.blur === "function") {
    document.activeElement.blur();
  }
  const btn = $("btnMacroRecord");
  if (btn) {
    btn.blur(); // Prevent Space/Enter from re-clicking the button while recording
    btn.classList.add("btn-recording");
    btn.textContent = t("macroRecordStop");
  }
  const st = $("macroRecordStatus");
  if (st) {
    st.textContent =
      state.lang === "vi"
        ? "Đang ghi phím thời gian thực... Bấm 'Dừng ghi' khi xong."
        : "Recording live keystrokes... Click 'Stop Recording' when done.";
  }
  syncDesktopRawKeyMode();
}

function createMacroStepChip(activeMacro, ev, stepIdx) {
  const chip = document.createElement("button");
  chip.className = "chip";
  chip.title = state.lang === "vi" ? "Nhấp để xóa bước này" : "Click to remove step";
  const arrow = ev.isUp ? "↑" : "↓";
  chip.textContent = `${hidUsageName(ev.code)} ${arrow} ${ev.delay}ms ×`;
  chip.addEventListener("click", () => {
    const idx = activeMacro.events.indexOf(ev);
    if (idx !== -1) activeMacro.events.splice(idx, 1);
    else activeMacro.events.splice(stepIdx, 1);
    activeMacro.actions = decompileEventsToMacroActions(activeMacro.events);
    renderMacroEditor();
    renderMacroKeyTiles();
  });
  return chip;
}

function processMacroRecordKey(code, isUp, isRepeat = false) {
  if (!macroRecording || state.activeTab !== "macros") return;
  if (!isUp && isRepeat) return;

  const hid = DOM_CODE_TO_HID[code] ?? DOM_MOD_CODE_TO_HID[code];
  if (hid === undefined) return;

  const activeMacro = state.macros[state.selectedMacroIdx];
  if (!activeMacro) return;

  // Enforce clean Down/Up pairing: ignore duplicate Downs and orphan Ups
  if (!isUp) {
    if (macroRecHeld.has(hid)) return;
    macroRecHeld.add(hid);
  } else {
    if (!macroRecHeld.has(hid)) return;
    macroRecHeld.delete(hid);
  }

  const now = performance.now();
  const stepList = $("macroStepList");
  if (macroRecHasEvent && macroRecLastTime !== null && activeMacro.events.length > 0) {
    const dt = Math.max(1, Math.min(65535, Math.round(now - macroRecLastTime)));
    const prevEv = activeMacro.events[activeMacro.events.length - 1];
    prevEv.delay = dt;
    if (stepList && stepList.lastElementChild && stepList.lastElementChild.classList.contains("chip")) {
      const arrow = prevEv.isUp ? "↑" : "↓";
      stepList.lastElementChild.textContent = `${hidUsageName(prevEv.code)} ${arrow} ${prevEv.delay}ms ×`;
    }
  }

  const ev = { code: hid, isUp, type: 0, delay: 20 };
  const wasEmpty = activeMacro.events.length === 0;
  activeMacro.events.push(ev);
  macroRecLastTime = now;
  macroRecHasEvent = true;

  // O(1) incremental DOM append during live recording (prevents UI lag)
  if (stepList) {
    if (wasEmpty) stepList.innerHTML = "";
    stepList.appendChild(createMacroStepChip(activeMacro, ev, activeMacro.events.length - 1));
    stepList.scrollTop = stepList.scrollHeight;
  }
  updateMacroMemoryUI();

  const st = $("macroRecordStatus");
  if (st) {
    st.textContent =
      state.lang === "vi"
        ? `Đang ghi... (${activeMacro.events.length} bước)`
        : `Recording... (${activeMacro.events.length} steps)`;
  }
}

function handleMacroRecordEvent(e, isUp) {
  if (!macroRecording || state.activeTab !== "macros") return;
  e.preventDefault();
  e.stopPropagation();
  processMacroRecordKey(e.code, isUp, e.repeat);
}

function createMacroActionRow(activeMacro, act, idx, total) {
  const row = document.createElement("div");
  row.className = "macro-row";

  // 1. Up / Down reorder buttons (just like Vial)
  const moveWrap = document.createElement("div");
  moveWrap.className = "macro-row-move";

  const btnUp = document.createElement("button");
  btnUp.type = "button";
  btnUp.className = "macro-icon-btn";
  btnUp.textContent = "▲";
  btnUp.disabled = idx === 0;
  btnUp.title = state.lang === "vi" ? "Di chuyển lên" : "Move up";
  btnUp.addEventListener("click", () => {
    const acts = ensureMacroActions(activeMacro);
    if (idx <= 0) return;
    [acts[idx - 1], acts[idx]] = [acts[idx], acts[idx - 1]];
    syncMacroEventsFromActions(activeMacro);
    renderMacroEditor();
  });

  const btnDown = document.createElement("button");
  btnDown.type = "button";
  btnDown.className = "macro-icon-btn";
  btnDown.textContent = "▼";
  btnDown.disabled = idx >= total - 1;
  btnDown.title = state.lang === "vi" ? "Di chuyển xuống" : "Move down";
  btnDown.addEventListener("click", () => {
    const acts = ensureMacroActions(activeMacro);
    if (idx >= acts.length - 1) return;
    [acts[idx + 1], acts[idx]] = [acts[idx], acts[idx + 1]];
    syncMacroEventsFromActions(activeMacro);
    renderMacroEditor();
  });
  moveWrap.appendChild(btnUp);
  moveWrap.appendChild(btnDown);
  row.appendChild(moveWrap);

  // 2. Action Behavior Dropdown (Text / Down / Up / Tap / Delay (ms))
  const sel = document.createElement("select");
  sel.className = "macro-action-select";
  const opts = [
    ["text", "Text"],
    ["down", "Down"],
    ["up", "Up"],
    ["tap", "Tap"],
    ["delay", "Delay (ms)"],
  ];
  for (const [val, lbl] of opts) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = lbl;
    sel.appendChild(o);
  }
  sel.value = act.kind || "tap";
  sel.addEventListener("change", () => {
    const newKind = sel.value;
    act.kind = newKind;
    if (newKind === "text" && typeof act.text !== "string") act.text = "";
    if ((newKind === "tap" || newKind === "down" || newKind === "up") && act.code === undefined) act.code = 0x04;
    if (newKind === "delay" && !act.ms) act.ms = 100;
    listeningMacroAction = null;
    syncDesktopRawKeyMode();
    syncMacroEventsFromActions(activeMacro);
    renderMacroEditor();
  });
  row.appendChild(sel);

  // 3. Value Editor (adapts to Text / Key / Delay)
  const valWrap = document.createElement("div");
  valWrap.className = "macro-row-val";

  if (act.kind === "text") {
    const inp = document.createElement("input");
    inp.type = "text";
    inp.value = act.text || "";
    inp.placeholder = state.lang === "vi" ? "Nhập chuỗi văn bản..." : "Enter text...";
    inp.addEventListener("input", () => {
      act.text = inp.value;
      syncMacroEventsFromActions(activeMacro);
    });
    valWrap.appendChild(inp);
  } else if (act.kind === "delay") {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.min = "1";
    inp.max = "65535";
    inp.value = String(act.ms || 100);
    inp.addEventListener("input", () => {
      act.ms = Math.max(1, Math.min(65535, Number(inp.value) || 1));
      syncMacroEventsFromActions(activeMacro);
    });
    const unit = document.createElement("span");
    unit.className = "muted";
    unit.style.fontSize = "12px";
    unit.textContent = "ms";
    valWrap.appendChild(inp);
    valWrap.appendChild(unit);
  } else {
    // Tap / Down / Up -> Key select + live key capture button
    const keySel = document.createElement("select");
    for (const k of MACRO_KEY_OPTIONS) {
      const o = document.createElement("option");
      o.value = String(k.code);
      o.textContent = k.label;
      keySel.appendChild(o);
    }
    const curCode = act.code ?? 0x04;
    if (!MACRO_KEY_OPTIONS.some((k) => k.code === curCode)) {
      const customOpt = document.createElement("option");
      customOpt.value = String(curCode);
      customOpt.textContent = hidUsageName(curCode);
      keySel.appendChild(customOpt);
    }
    keySel.value = String(curCode);
    keySel.addEventListener("change", () => {
      act.code = Number(keySel.value) & 0xff;
      syncMacroEventsFromActions(activeMacro);
    });

    const isListening =
      listeningMacroAction &&
      listeningMacroAction.macroIdx === state.selectedMacroIdx &&
      listeningMacroAction.actionIdx === idx;
    const capBtn = document.createElement("button");
    capBtn.type = "button";
    capBtn.className = `macro-key-cap-btn${isListening ? " listening" : ""}`;
    capBtn.textContent = isListening
      ? (state.lang === "vi" ? "Nhấn phím..." : "Press key...")
      : (state.lang === "vi" ? "Bắt phím" : "Capture");
    capBtn.addEventListener("click", () => {
      if (isListening) {
        listeningMacroAction = null;
      } else {
        listeningMacroAction = { macroIdx: state.selectedMacroIdx, actionIdx: idx };
      }
      syncDesktopRawKeyMode();
      renderMacroEditor();
    });

    valWrap.appendChild(keySel);
    valWrap.appendChild(capBtn);
  }
  row.appendChild(valWrap);

  // 4. Delete row button
  const btnDel = document.createElement("button");
  btnDel.type = "button";
  btnDel.className = "macro-icon-btn danger";
  btnDel.textContent = "×";
  btnDel.title = state.lang === "vi" ? "Xóa bước này" : "Delete step";
  btnDel.addEventListener("click", () => {
    const acts = ensureMacroActions(activeMacro);
    acts.splice(idx, 1);
    listeningMacroAction = null;
    syncDesktopRawKeyMode();
    syncMacroEventsFromActions(activeMacro);
    renderMacroEditor();
    renderMacroKeyTiles();
  });
  row.appendChild(btnDel);

  return row;
}

function renderMacroEditor() {
  updateMacroMemoryUI();
  const slotList = $("macroSlotList");
  slotList.innerHTML = "";
  state.macros.forEach((m, idx) => {
    const btn = document.createElement("button");
    btn.className = `sidebar-item${idx === state.selectedMacroIdx ? " active" : ""}`;
    const countLabel = `${m.events.length}`;
    btn.innerHTML = `<span>M${idx + 1} — ${m.name}</span><small class="muted">${countLabel}</small>`;
    btn.addEventListener("click", () => {
      listeningMacroAction = null;
      syncDesktopRawKeyMode();
      state.selectedMacroIdx = idx;
      renderMacroEditor();
    });
    slotList.appendChild(btn);
  });

  const stepList = $("macroStepList");
  const isChipsView = state.macroViewMode === "chips";
  stepList.classList.toggle("chips-view", isChipsView);
  const addBtn = $("btnMacroAddAction");
  if (addBtn) addBtn.style.display = isChipsView ? "none" : "inline-flex";
  const viewToggle = $("macroViewToggle");
  if (viewToggle) {
    viewToggle.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("active", b.dataset.mview === state.macroViewMode);
    });
  }

  stepList.innerHTML = "";
  const activeMacro = state.macros[state.selectedMacroIdx];
  if (isChipsView) {
    if (!activeMacro || activeMacro.events.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted";
      empty.style.fontSize = "12px";
      empty.textContent = t("macroEmpty");
      stepList.appendChild(empty);
      return;
    }
    activeMacro.events.forEach((ev, stepIdx) => {
      stepList.appendChild(createMacroStepChip(activeMacro, ev, stepIdx));
    });
    return;
  }

  const actions = ensureMacroActions(activeMacro);
  if (!activeMacro || actions.length === 0) {
    const empty = document.createElement("span");
    empty.className = "muted";
    empty.style.fontSize = "12px";
    empty.textContent = t("macroEmpty");
    stepList.appendChild(empty);
    return;
  }

  actions.forEach((act, idx) => {
    stepList.appendChild(createMacroActionRow(activeMacro, act, idx, actions.length));
  });
}

function textToMacroEvents(text, delay) {
  const events = [];
  for (const ch of text) {
    let hid = null;
    let needShift = false;
    const cc = ch.charCodeAt(0);
    if (cc >= 97 && cc <= 122) {
      hid = 0x04 + (cc - 97);
    } else if (cc >= 65 && cc <= 90) {
      hid = 0x04 + (cc - 65);
      needShift = true;
    } else if (ASCII_TO_HID[ch]) {
      [hid, needShift] = ASCII_TO_HID[ch];
    }
    if (hid === null) continue;

    if (needShift) events.push({ code: 0xe1, isUp: false, type: 0, delay });
    events.push({ code: hid, isUp: false, type: 0, delay });
    events.push({ code: hid, isUp: true, type: 0, delay });
    if (needShift) events.push({ code: 0xe1, isUp: true, type: 0, delay });
  }
  return events;
}

const F75_LIGHT_MODE_LABELS = {
  1: { vi: "Dòng chảy Neon (Neon Stream)", en: "Neon Stream" },
  2: { vi: "Thác nước sắc màu (Waterfall)", en: "Waterfall" },
  3: { vi: "Cối xay gió RGB (Rotating Windmill)", en: "Rotating Windmill" },
  4: { vi: "Cầu vồng (Rainbow)", en: "Rainbow" },
  5: { vi: "Hơi thở (Breath)", en: "Breath (Respire)" },
  6: { vi: "Sáng tĩnh (Static)", en: "Static (Fixed on)" },
  7: { vi: "Phản hồi phím (Reaction)", en: "Reaction" },
  8: { vi: "Gợn nước (Ripples Shining)", en: "Ripples Shining" },
  9: { vi: "Tia sáng theo hàng (Row Flash)", en: "Row Flash" },
  10: { vi: "Sao lấp lánh (Stars Twinkle)", en: "Stars Twinkle" },
  11: { vi: "Chạm đổi màu (Fade Shift)", en: "Fade Shift" },
  12: { vi: "Rắn săn mồi (Retro Snake)", en: "Retro Snake" },
  13: { vi: "Sóng hình Sin (Sine Wave)", en: "Sine Wave" },
  14: { vi: "Bánh xe cầu vồng (Rainbow Wheel)", en: "Rainbow Wheel" },
  15: { vi: "Mưa rơi (Rain Drops)", en: "Rain Drops" },
  16: { vi: "Quét sáng (Retinue Scanning)", en: "Retinue Scanning" },
  18: { vi: "Hoa nở (Blossoming)", en: "Blossoming" },
};

/* ==================== BACKLIGHT EDITOR ==================== */
function renderLightModeSelect() {
  const sel = $("lightModeSelect");
  sel.innerHTML = "";
  const isF75 = state.deviceModel === "f75";
  for (const m of LIGHT_MODES) {
    const opt = document.createElement("option");
    opt.value = String(m.hwValue);
    const f75Label = isF75 ? F75_LIGHT_MODE_LABELS[m.hwValue] : null;
    opt.textContent = f75Label ? (f75Label[state.lang] || f75Label.en) : (m[state.lang] || m.en);
    sel.appendChild(opt);
  }
  sel.value = String(state.config.ledModeHw);
}

function renderColorSwatches() {
  for (const boxId of ["colorSwatches", "perKeySwatches"]) {
    const box = $(boxId);
    box.innerHTML = "";
    for (const hex of COLOR_PRESETS) {
      const sw = document.createElement("button");
      sw.className = "swatch";
      sw.style.background = hex;
      sw.title = hex;
      sw.addEventListener("click", () => {
        setRgbFromHex(hex);
        state.config.multiColor = 0;
        if (boxId === "colorSwatches") markDirty("light");
        syncConfigControls();
        renderKeyboard();
      });
      box.appendChild(sw);
    }
  }
}

function syncSideLedControls() {
  const s = state.sideLed;
  if (!$("sideLedBrightness")) return;
  if ($("sideLedMode")) $("sideLedMode").value = String(s.mode ?? 0);
  $("sideLedBrightness").value = String(s.brightness ?? 3);
  $("sideLedBrightnessVal").textContent = `${s.brightness ?? 3} / 3`;
  applySideLedPreview();
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, "0")).join("");
}

function setRgbFromHex(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return;
  state.config.red = parseInt(clean.slice(0, 2), 16);
  state.config.green = parseInt(clean.slice(2, 4), 16);
  state.config.blue = parseInt(clean.slice(4, 6), 16);
}

// F-englingdu F75 per-mode control overrides (keeps NT75 LIGHT_MODES 100% untouched)
const F75_MODE_CAPS = {
  2: { supportsColor: false, supportsSpeed: true, supportsDir: true },   // Waterfall
  3: { supportsColor: false, supportsSpeed: true, supportsDir: true },   // Rotating Windmill
  4: { supportsColor: false, supportsSpeed: true, supportsDir: false },  // Rainbow
  14: { supportsColor: true, supportsSpeed: true, supportsDir: true },   // Rainbow Wheel
  18: { supportsColor: false, supportsSpeed: true, supportsDir: false }, // Blossoming
};

function syncConfigControls() {
  const c = state.config;
  const baseMeta = LIGHT_MODES.find((m) => m.hwValue === Number(c.ledModeHw));
  const f75Cap = state.deviceModel === "f75" ? F75_MODE_CAPS[Number(c.ledModeHw)] : null;
  const modeMeta = baseMeta && f75Cap ? { ...baseMeta, ...f75Cap } : baseMeta;
  const isRgbOnlyMode = Boolean(modeMeta && modeMeta.supportsColor === false && c.ledModeHw !== 20 && c.ledModeHw !== 21 && c.ledModeHw !== 29);
  const lockColorControls = Boolean(modeMeta && modeMeta.supportsColor === false && c.ledModeHw !== 20);
  const lockSpeed = Boolean(modeMeta && modeMeta.supportsSpeed === false);
  const lockDir = Boolean(modeMeta && modeMeta.supportsDir === false);

  $("lightModeSelect").value = String(c.ledModeHw);
  const maxSpd = state.deviceModel === "f75" ? 5 : 4;
  if (c.brightness > 4) c.brightness = 4;
  if (c.speed > maxSpd) c.speed = maxSpd;
  $("lightBrightness").max = "4";
  $("lightBrightness").value = String(c.brightness);
  $("brightnessVal").textContent = `${c.brightness} / 4`;
  $("lightSpeed").max = String(maxSpd);
  $("lightSpeed").value = String(c.speed);
  $("lightSpeed").disabled = lockSpeed;
  $("speedVal").textContent = `${c.speed} / ${maxSpd}`;
  if ($("lightDirRow")) $("lightDirRow").style.display = "";
  $("dirLR").classList.toggle("active", c.direction === 0);
  $("dirRL").classList.toggle("active", c.direction === 1);
  $("dirLR").disabled = lockDir;
  $("dirRL").disabled = lockDir;

  $("lightMultiColor").checked = isRgbOnlyMode ? true : Boolean(c.multiColor);
  $("lightMultiColor").disabled = lockColorControls;
  $("rgbR").value = String(c.red);
  $("rgbG").value = String(c.green);
  $("rgbB").value = String(c.blue);
  $("rgbR").disabled = lockColorControls;
  $("rgbG").disabled = lockColorControls;
  $("rgbB").disabled = lockColorControls;
  $("colorPicker").value = rgbToHex(c.red, c.green, c.blue);
  $("colorPicker").disabled = lockColorControls;
  const swatchesBox = $("colorSwatches");
  if (swatchesBox) {
    swatchesBox.querySelectorAll("button").forEach((b) => { b.disabled = lockColorControls; });
    swatchesBox.style.opacity = lockColorControls ? "0.4" : "";
    swatchesBox.style.pointerEvents = lockColorControls ? "none" : "";
  }
  $("customGroupSelect").value = String(c.customGroup || 0);

  $("sysPollingRate").value = String(c.pollingRate || 0);
}

/* ==================== MUSIC REACTIVE LED (CMD 0x12) ==================== */
function hexToRgbObj(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return { r: 224, g: 90, b: 109 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function renderMusicControls() {
  const styleSel = $("musicStyleSelect");
  styleSel.innerHTML = "";
  const isF75 = state.deviceModel === "f75";
  const groups = isF75
    ? [
        { label: "── F-englingdu F75 Audio Rhythm (10) ──", list: F75_MUSIC_STYLES },
        { label: "── NT75 Pro Classic (7) ──", list: MUSIC_STYLES },
      ]
    : [
        { label: "── NT75 Pro Classic (7) ──", list: MUSIC_STYLES },
        { label: "── F75 Audio Rhythm (10) ──", list: F75_MUSIC_STYLES },
      ];
  for (const g of groups) {
    const og = document.createElement("optgroup");
    og.label = g.label;
    for (const s of g.list) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s[state.lang] || s.en;
      og.appendChild(opt);
    }
    styleSel.appendChild(og);
  }
  const allIds = [...MUSIC_STYLES, ...F75_MUSIC_STYLES].map((s) => s.id);
  if (!allIds.includes(musicEngine.style)) {
    musicEngine.style = isF75 ? F75_MUSIC_STYLES[0].id : MUSIC_STYLES[0].id;
  }
  styleSel.value = musicEngine.style;

  const palSel = $("musicPaletteSelect");
  palSel.innerHTML = "";
  for (const p of MUSIC_PALETTES) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p[state.lang] || p.en;
    palSel.appendChild(opt);
  }
  palSel.value = musicEngine.palette;

  updateMusicStatusUI();
  renderLiveFxControls();
  renderSlideStudioControls();
}

function loadLiveFxSettings() {
  try {
    const raw = localStorage.getItem("nt75_livefx_settings");
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved === "object") {
      if (saved.mode === "single" || saved.mode === "layers") {
        liveFxEngine.mode = saved.mode;
      }
      if (typeof saved.effect === "string" && LIVE_FX_EFFECTS.some((f) => f.id === saved.effect)) {
        liveFxEngine.effect = saved.effect;
      }
      if (Number.isFinite(saved.speed)) {
        liveFxEngine.speed = Math.max(0.3, Math.min(3.0, Number(saved.speed)));
      }
      if (Number.isFinite(saved.brightness)) {
        liveFxEngine.brightness = Math.max(0.1, Math.min(1.0, Number(saved.brightness)));
      }
      if (typeof saved.useCustomColors === "boolean") {
        liveFxEngine.useCustomColors = saved.useCustomColors;
      }
      if (typeof saved.colorA === "string") {
        liveFxEngine.colorA = hexToRgbObj(saved.colorA);
      }
      if (typeof saved.colorB === "string") {
        liveFxEngine.colorB = hexToRgbObj(saved.colorB);
      }
      if (Number.isFinite(saved.targetFps)) {
        liveFxEngine.setTargetFps(Number(saved.targetFps));
      }
      if (Array.isArray(saved.layers) && saved.layers.length > 0) {
        liveFxEngine.layers = saved.layers.slice(0, LIVE_FX_MAX_LAYERS).map((l, i) =>
          createLiveFxLayer({
            ...l,
            colorA: typeof l.colorA === "string" ? hexToRgbObj(l.colorA) : l.colorA,
            colorB: typeof l.colorB === "string" ? hexToRgbObj(l.colorB) : l.colorB,
            name: l.name || `Layer ${i + 1}`,
          })
        );
        selectedLiveFxLayerIdx = Math.min(selectedLiveFxLayerIdx, liveFxEngine.layers.length - 1);
      }
    }
  } catch (_) {}
}

function saveLiveFxSettings() {
  const payload = {
    mode: liveFxEngine.mode,
    effect: liveFxEngine.effect,
    speed: Number(liveFxEngine.speed.toFixed(1)),
    brightness: Number(liveFxEngine.brightness.toFixed(2)),
    useCustomColors: Boolean(liveFxEngine.useCustomColors),
    colorA: rgbToHex(liveFxEngine.colorA.r, liveFxEngine.colorA.g, liveFxEngine.colorA.b),
    colorB: rgbToHex(liveFxEngine.colorB.r, liveFxEngine.colorB.g, liveFxEngine.colorB.b),
    targetFps: liveFxEngine.targetFps,
    layers: liveFxEngine.layers.slice(0, LIVE_FX_MAX_LAYERS).map((l) => ({
      name: l.name,
      enabled: Boolean(l.enabled),
      effect: l.effect,
      blend: l.blend,
      opacity: Number((l.opacity ?? 1).toFixed(2)),
      speed: Number((l.speed ?? 1).toFixed(1)),
      zone: l.zone || "all",
      customKeys: Array.isArray(l.customKeys) ? [...l.customKeys] : [],
      useCustomColors: Boolean(l.useCustomColors),
      colorA: rgbToHex(l.colorA.r, l.colorA.g, l.colorA.b),
      colorB: rgbToHex(l.colorB.r, l.colorB.g, l.colorB.b),
    })),
  };
  try {
    localStorage.setItem("nt75_livefx_settings", JSON.stringify(payload));
    showToast(t("msgLiveFxSaved"));
  } catch (_) {
    showToast(t("msgLiveFxSaveFailed"), true);
  }
}

function renderLiveFxMaskHighlights() {
  const active =
    state.activeTab === "backlight" &&
    liveFxEngine.mode === "layers" &&
    liveFxPickingKeys;
  const layer = active ? liveFxEngine.layers[selectedLiveFxLayerIdx] : null;
  const keySet = layer && layer.zone === "custom" ? new Set(layer.customKeys || []) : null;
  for (const [uiIdx, vis] of keycapVisuals.entries()) {
    vis.el.classList.toggle("fx-mask-key", Boolean(keySet && keySet.has(uiIdx)));
  }
}

function populateLiveFxLayerEffectOptions() {
  const layerFxSel = $("liveFxLayerEffect");
  if (!layerFxSel) return;
  layerFxSel.innerHTML = "";
  for (const cat of LIVE_FX_LAYER_CATEGORIES) {
    const grp = document.createElement("optgroup");
    grp.label = `── ${cat[state.lang] || cat.en} ──`;
    const items = LIVE_FX_LAYER_EFFECTS.filter((fx) => fx.category === cat.id);
    for (const fx of items) {
      const opt = document.createElement("option");
      opt.value = fx.id;
      opt.textContent = fx[state.lang] || fx.en;
      grp.appendChild(opt);
    }
    layerFxSel.appendChild(grp);
  }
}

function renderLiveFxLayerEditor() {
  const editor = $("liveFxLayerEditor");
  if (!editor) return;
  const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
  if (!layer) {
    editor.style.display = "none";
    return;
  }
  editor.style.display = "block";
  const fxDef = LIVE_FX_LAYER_EFFECTS.find((f) => f.id === layer.effect);
  if ($("liveFxLayerEditorTitle")) {
    $("liveFxLayerEditorTitle").textContent = `Layer ${selectedLiveFxLayerIdx + 1}: ${
      fxDef ? fxDef[state.lang] || fxDef.en : layer.effect
    }`;
  }
  if ($("liveFxLayerEffect")) $("liveFxLayerEffect").value = layer.effect;
  if ($("liveFxLayerBlend")) $("liveFxLayerBlend").value = layer.blend;
  if ($("liveFxLayerZone")) $("liveFxLayerZone").value = layer.zone || "all";
  if ($("liveFxLayerOpacity")) {
    const pct = Math.round((layer.opacity ?? 1) * 100);
    $("liveFxLayerOpacity").value = String(pct);
    if ($("liveFxLayerOpacityVal")) $("liveFxLayerOpacityVal").textContent = `${pct}%`;
  }
  if ($("liveFxLayerSpeed")) {
    const sp = Number(layer.speed ?? 1);
    $("liveFxLayerSpeed").value = sp.toFixed(1);
    if ($("liveFxLayerSpeedVal")) $("liveFxLayerSpeedVal").textContent = `${sp.toFixed(1)}x`;
  }
  if ($("liveFxLayerCustomColor")) $("liveFxLayerCustomColor").checked = Boolean(layer.useCustomColors);
  if ($("liveFxLayerColorA")) {
    $("liveFxLayerColorA").value = rgbToHex(layer.colorA.r, layer.colorA.g, layer.colorA.b);
  }
  if ($("liveFxLayerColorB")) {
    $("liveFxLayerColorB").value = rgbToHex(layer.colorB.r, layer.colorB.g, layer.colorB.b);
  }
  const customBar = $("liveFxCustomZoneBar");
  if (customBar) {
    const isCustom = layer.zone === "custom";
    customBar.style.display = isCustom ? "flex" : "none";
    if (!isCustom) liveFxPickingKeys = false;
    if ($("liveFxCustomKeyCount")) {
      const cnt = Array.isArray(layer.customKeys) ? layer.customKeys.length : 0;
      $("liveFxCustomKeyCount").textContent = `${cnt} phím`;
    }
    const pickBtn = $("btnLiveFxPickKeys");
    if (pickBtn) {
      pickBtn.classList.toggle("btn-accent", liveFxPickingKeys);
      pickBtn.classList.toggle("btn-ghost", !liveFxPickingKeys);
      pickBtn.textContent = liveFxPickingKeys ? "✓ Đang chọn phím (click phím ảo)" : "🎯 Chọn phím trên bàn phím ảo";
    }
  }
}

function renderLiveFxLayerList() {
  const list = $("liveFxLayerList");
  if (!list) return;
  list.innerHTML = "";
  const layers = liveFxEngine.layers;
  if (selectedLiveFxLayerIdx >= layers.length) {
    selectedLiveFxLayerIdx = Math.max(0, layers.length - 1);
  }
  const countBadge = $("liveFxLayerCount");
  if (countBadge) countBadge.textContent = String(layers.length);
  const addBtn = $("btnLiveFxAddLayer");
  if (addBtn) addBtn.disabled = layers.length >= LIVE_FX_MAX_LAYERS;
  const delSelectedBtn = $("btnLiveFxDeleteLayer");
  if (delSelectedBtn) delSelectedBtn.disabled = layers.length <= 1;

  // Render top-most layer first (visual Photoshop-style stack)
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i];
    const row = document.createElement("div");
    row.className = "livefx-layer-row" + (i === selectedLiveFxLayerIdx ? " active" : "") + (!l.enabled ? " disabled" : "");

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = Boolean(l.enabled);
    cb.title = "Bật / tắt lớp";
    cb.addEventListener("click", (e) => e.stopPropagation());
    cb.addEventListener("change", (e) => {
      l.enabled = e.target.checked;
      renderLiveFxLayerList();
    });

    const fxDef = LIVE_FX_LAYER_EFFECTS.find((f) => f.id === l.effect);
    const zoneDef = LIVE_FX_ZONES.find((z) => z.id === l.zone);
    const title = document.createElement("span");
    title.className = "livefx-layer-title";
    title.textContent = `L${i + 1} · ${fxDef ? fxDef[state.lang] || fxDef.en : l.effect}`;

    const badge = document.createElement("span");
    badge.className = "livefx-badge";
    const zoneShort = l.zone === "custom" ? `${(l.customKeys || []).length}k` : (zoneDef ? zoneDef.id : "all");
    badge.textContent = `${l.blend} · ${Math.round((l.opacity ?? 1) * 100)}% · ${zoneShort}`;

    const actions = document.createElement("div");
    actions.className = "livefx-layer-actions";

    const upBtn = document.createElement("button");
    upBtn.textContent = "▲";
    upBtn.title = "Đưa lên trên";
    upBtn.disabled = i >= layers.length - 1;
    upBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (i < layers.length - 1) {
        [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]];
        if (selectedLiveFxLayerIdx === i) selectedLiveFxLayerIdx = i + 1;
        else if (selectedLiveFxLayerIdx === i + 1) selectedLiveFxLayerIdx = i;
        renderLiveFxLayerList();
        renderLiveFxLayerEditor();
      }
    });

    const downBtn = document.createElement("button");
    downBtn.textContent = "▼";
    downBtn.title = "Đưa xuống dưới";
    downBtn.disabled = i <= 0;
    downBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (i > 0) {
        [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]];
        if (selectedLiveFxLayerIdx === i) selectedLiveFxLayerIdx = i - 1;
        else if (selectedLiveFxLayerIdx === i - 1) selectedLiveFxLayerIdx = i;
        renderLiveFxLayerList();
        renderLiveFxLayerEditor();
      }
    });

    const delBtn = document.createElement("button");
    delBtn.textContent = "✕";
    delBtn.title = "Xóa lớp";
    delBtn.disabled = layers.length <= 1;
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (layers.length <= 1) return;
      layers.splice(i, 1);
      selectedLiveFxLayerIdx = Math.min(selectedLiveFxLayerIdx, layers.length - 1);
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });

    actions.append(upBtn, downBtn, delBtn);
    row.append(cb, title, badge, actions);
    row.addEventListener("click", () => {
      selectedLiveFxLayerIdx = i;
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
    list.appendChild(row);
  }
}

function setLiveFxMode(mode) {
  liveFxEngine.mode = mode === "layers" ? "layers" : "single";
  if (liveFxEngine.mode !== "layers") {
    liveFxPickingKeys = false;
  }
  syncLiveFxControls();
  renderLiveFxMaskHighlights();
}

function applyLiveFxPreset(presetId) {
  const preset = LIVE_FX_PRESETS[presetId];
  if (!preset) return;
  const rawLayers = typeof preset === "function" ? preset() : (preset.layers || []);
  liveFxEngine.mode = "layers";
  liveFxEngine.layers = rawLayers.slice(0, LIVE_FX_MAX_LAYERS).map((l, idx) =>
    createLiveFxLayer({
      ...l,
      colorA: { ...l.colorA },
      colorB: { ...l.colorB },
      customKeys: [...(l.customKeys || [])],
      name: `Layer ${idx + 1}`,
    })
  );
  selectedLiveFxLayerIdx = 0;
  liveFxPickingKeys = false;
  syncLiveFxControls();
  renderLiveFxMaskHighlights();
  showToast(`Đã nạp preset: ${presetId}`);
}

function syncLiveFxControls() {
  const isLayers = liveFxEngine.mode === "layers";
  if ($("btnLiveFxModeSingle")) $("btnLiveFxModeSingle").classList.toggle("active", !isLayers);
  if ($("btnLiveFxModeLayers")) $("btnLiveFxModeLayers").classList.toggle("active", isLayers);
  if ($("liveFxSingleControls")) $("liveFxSingleControls").style.display = isLayers ? "none" : "block";
  if ($("liveFxLayerStudio")) $("liveFxLayerStudio").style.display = isLayers ? "block" : "none";

  if ($("liveFxEffectSelect")) $("liveFxEffectSelect").value = liveFxEngine.effect;
  if ($("liveFxSpeed")) {
    $("liveFxSpeed").value = liveFxEngine.speed.toFixed(1);
    if ($("liveFxSpeedVal")) $("liveFxSpeedVal").textContent = `${liveFxEngine.speed.toFixed(1)}x`;
  }
  if ($("liveFxBrightness")) {
    const pct = Math.round(liveFxEngine.brightness * 100);
    $("liveFxBrightness").value = String(pct);
    if ($("liveFxBrightnessVal")) $("liveFxBrightnessVal").textContent = `${pct}%`;
  }
  if ($("liveFxCustomColors")) $("liveFxCustomColors").checked = Boolean(liveFxEngine.useCustomColors);
  if ($("liveFxColorA")) $("liveFxColorA").value = rgbToHex(liveFxEngine.colorA.r, liveFxEngine.colorA.g, liveFxEngine.colorA.b);
  if ($("liveFxColorB")) $("liveFxColorB").value = rgbToHex(liveFxEngine.colorB.r, liveFxEngine.colorB.g, liveFxEngine.colorB.b);
  if ($("liveFxFpsSelect")) $("liveFxFpsSelect").value = String(liveFxEngine.targetFps);

  if (isLayers) {
    renderLiveFxLayerList();
    renderLiveFxLayerEditor();
  }
}

function renderLiveFxControls() {
  const fxSel = $("liveFxEffectSelect");
  if (fxSel) {
    fxSel.innerHTML = "";
    for (const fx of LIVE_FX_EFFECTS) {
      const opt = document.createElement("option");
      opt.value = fx.id;
      opt.textContent = fx[state.lang] || fx.en;
      fxSel.appendChild(opt);
    }
  }
  populateLiveFxLayerEffectOptions(selectedLiveFxLayerCat);
  const blendSel = $("liveFxLayerBlend");
  if (blendSel) {
    blendSel.innerHTML = "";
    for (const bm of LIVE_FX_BLEND_MODES) {
      const opt = document.createElement("option");
      opt.value = bm.id;
      opt.textContent = bm[state.lang] || bm.en;
      blendSel.appendChild(opt);
    }
  }
  const zoneSel = $("liveFxLayerZone");
  if (zoneSel) {
    zoneSel.innerHTML = "";
    for (const z of LIVE_FX_ZONES) {
      const opt = document.createElement("option");
      opt.value = z.id;
      opt.textContent = z[state.lang] || z.en;
      zoneSel.appendChild(opt);
    }
  }
  syncLiveFxControls();
  updateLiveFxStatusUI();
}

function updateLiveFxStatusUI() {
  const badge = $("liveFxStatusBadge");
  const txt = $("liveFxStatusText");
  const startBtn = $("btnLiveFxStart");
  const stopBtn = $("btnLiveFxStop");
  if (!badge || !txt) return;
  badge.classList.toggle("connected", liveFxEngine.running);
  if (!liveFxEngine.running) {
    txt.textContent = t("musicStatusIdle");
  } else if (f75Dev.connected) {
    const modeTag = liveFxEngine.mode === "layers" ? ` (${liveFxEngine.layers.filter((l) => l.enabled).length} lớp)` : "";
    txt.textContent = `Đang stream Live RAM -> F-englingdu F75${modeTag}`;
  } else if (!dev.connected || dev.demoMode) {
    txt.textContent = t("musicStatusScreenOnly");
  } else if (dev._liveLastError) {
    txt.textContent = `CMD 0x12: ${dev._liveLastError}`;
  } else {
    txt.textContent = t("liveFxStatusRunning");
  }
  if (startBtn) startBtn.style.display = liveFxEngine.running ? "none" : "inline-flex";
  if (stopBtn) stopBtn.style.display = liveFxEngine.running ? "inline-flex" : "none";
}

function loadSlideStudioSettings() {
  try {
    const raw = localStorage.getItem("nt75_slide_studio");
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && Array.isArray(saved.slides) && saved.slides.length > 0) {
      slideEngine.slides = saved.slides.slice(0, 32).map((s, idx) => sanitizeSlide(s, `Slide ${idx + 1}`));
      selectedSlideIdx = 0;
    }
    if (saved && Number.isFinite(saved.brightness)) {
      slideEngine.brightness = Math.max(0.1, Math.min(1.0, Number(saved.brightness)));
    }
    if (saved && Number.isFinite(saved.targetFps)) {
      slideEngine.setTargetFps(Number(saved.targetFps));
    }
  } catch (_) {}
}

function saveSlideStudioSettings() {
  const payload = {
    version: 1,
    brightness: Number(slideEngine.brightness.toFixed(2)),
    targetFps: slideEngine.targetFps,
    slides: slideEngine.slides,
  };
  try {
    localStorage.setItem("nt75_slide_studio", JSON.stringify(payload));
    showToast(t("msgSlidesSaved"));
  } catch (_) {
    showToast(t("msgLiveFxSaveFailed"), true);
  }
}

function updateSlideStatusUI() {
  const badge = $("slideStatusBadge");
  const txt = $("slideStatusText");
  const playBtn = $("btnSlidePlay");
  const stopFullBtn = $("btnSlideStopFull");
  const prevOneBtn = $("btnSlidePreviewOne");
  const stopOneBtn = $("btnSlideStopOne");
  if (!badge || !txt) return;
  badge.classList.toggle("connected", slideEngine.running);
  if (!slideEngine.running) {
    txt.textContent = t("musicStatusIdle");
  } else if (f75Dev.connected) {
    txt.textContent = slideEngine.singleSlideMode
      ? `${t("slidesStatusPreviewOne")} #${slideEngine.playIndex + 1} -> F-englingdu F75 (RAM)`
      : `Đang stream Slide Animation -> F-englingdu F75 (RAM)`;
  } else if (!dev.connected || dev.demoMode) {
    txt.textContent = slideEngine.singleSlideMode
      ? `${t("slidesStatusPreviewOne")} #${slideEngine.playIndex + 1}`
      : t("musicStatusScreenOnly");
  } else if (dev._liveLastError) {
    txt.textContent = `CMD 0x12: ${dev._liveLastError}`;
  } else {
    txt.textContent = slideEngine.singleSlideMode
      ? `${t("slidesStatusPreviewOne")} #${slideEngine.playIndex + 1}`
      : t("slidesStatusRunning");
  }
  const isFullRunning = slideEngine.running && !slideEngine.singleSlideMode;
  const isOneRunning = slideEngine.running && slideEngine.singleSlideMode;
  if (playBtn) playBtn.style.display = isFullRunning ? "none" : "inline-flex";
  if (stopFullBtn) stopFullBtn.style.display = isFullRunning ? "inline-flex" : "none";
  if (prevOneBtn) prevOneBtn.style.display = isOneRunning ? "none" : "inline-flex";
  if (stopOneBtn) stopOneBtn.style.display = isOneRunning ? "inline-flex" : "none";
}

function startInlineSlideRename(idx) {
  const strip = $("slideListStrip");
  const sl = slideEngine.slides[idx];
  if (!strip || !sl) return;
  const btn = strip.querySelector(`[data-slide-idx="${idx}"]`);
  if (!btn) return;
  const inp = document.createElement("input");
  inp.type = "text";
  inp.value = sl.name;
  inp.maxLength = 30;
  inp.style.cssText = "width:136px; padding:2px 6px; font-size:12px; border-radius:6px; border:1px solid var(--via-accent); background:var(--panel-2); color:var(--text);";
  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    if (save) {
      const nextName = inp.value.trim().slice(0, 30);
      if (nextName) sl.name = nextName;
    }
    renderSlideListStrip();
  };
  inp.addEventListener("keydown", (ke) => {
    if (ke.key === "Enter") { ke.preventDefault(); commit(true); }
    else if (ke.key === "Escape") { ke.preventDefault(); commit(false); }
  });
  inp.addEventListener("blur", () => commit(true));
  btn.replaceWith(inp);
  inp.focus();
  inp.select();
}

function syncSlideStripHighlight() {
  const strip = $("slideListStrip");
  if (!strip) return;
  strip.querySelectorAll("[data-slide-idx]").forEach((btn) => {
    const idx = Number(btn.dataset.slideIdx);
    const sl = slideEngine.slides[idx];
    const isPlayingThis = slideEngine.running && slideEngine.playIndex === idx;
    const isSelected = idx === selectedSlideIdx;
    btn.classList.toggle("active", isSelected || isPlayingThis);
    if (sl) btn.textContent = isPlayingThis ? `▶ ${sl.name}` : sl.name;
  });
}

function renderSlideListStrip() {
  const strip = $("slideListStrip");
  if (!strip) return;
  strip.innerHTML = "";
  slideEngine.slides.forEach((sl, idx) => {
    const btn = document.createElement("button");
    const isPlayingThis = slideEngine.running && slideEngine.playIndex === idx;
    const isSelected = idx === selectedSlideIdx;
    btn.className = "chip" + (isSelected || isPlayingThis ? " active" : "");
    btn.dataset.slideIdx = String(idx);
    btn.textContent = isPlayingThis ? `▶ ${sl.name}` : sl.name;
    btn.addEventListener("click", () => {
      selectedSlideIdx = idx;
      if (slideEngine.running && slideEngine.singleSlideMode) {
        slideEngine.playIndex = idx;
        slideEngine.slideElapsedMs = 0;
        updateSlideStatusUI();
      }
      syncSelectedSlideEditor();
      syncSlideStripHighlight();
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
    strip.appendChild(btn);
  });
}

// Shared mini keyboard preview engines (Card 1: In-Slide Effect Preview; Card 2: Transition Preview)
const fxPreviewEngine = new SlideStudioEngine();
const transPreviewEngine = new SlideStudioEngine();
let transPreviewRafId = null;
let transPreviewLastDrawMs = 0;

function syncFxPreviewConfig(resetTime = false) {
  const sl = slideEngine.slides[selectedSlideIdx];
  if (!sl) return;
  // Use the selected slide's painted colors; if completely empty, preview on a soft sample fill so effects remain visible
  let hasLit = false;
  for (const k of NT75_LAYOUT) {
    const c = resolveSlideKeyColor(sl, k.uiIndex);
    if (c.r + c.g + c.b > 12) { hasLit = true; break; }
  }
  const previewColors = hasLit ? cloneSlideColors(sl.colors) : makeSolidSlideColors({ r: 190, g: 225, b: 245 });
  fxPreviewEngine.slides = [
    {
      name: "FxPreview",
      colors: previewColors,
      bgOff: hasLit ? sl.bgOff : true,
      bgColor: sl.bgColor || "#000000",
      transition: "cut",
      transitionMs: 0,
      holdMs: Math.max(800, Math.min(5000, Number(sl.holdMs) || 2000)),
      useEdgeColor: false,
      edgeColor: "#000000",
      effect: sl.effect || "none",
      effectColor: sl.effectColor || "#ff2a6d",
    },
  ];
  if (resetTime) {
    fxPreviewEngine.playIndex = 0;
    fxPreviewEngine.slideElapsedMs = 0;
    fxPreviewEngine.lastStepMs = performance.now();
  }
}

function syncTransPreviewConfig(resetTime = false) {
  const sl = slideEngine.slides[selectedSlideIdx];
  const tr = (sl && sl.transition) || "fade";
  const trMs = sl ? Math.max(0, Math.min(4000, Number(sl.transitionMs) || 0)) : 1000;
  const useEdge = Boolean(sl && sl.useEdgeColor);
  const edgeColor = (sl && sl.edgeColor) || "#ffd400";
  transPreviewEngine.slides = [
    {
      name: "Off",
      colors: makeSolidSlideColors({ r: 0, g: 0, b: 0 }),
      bgOff: true,
      bgColor: "#000000",
      transition: "cut",
      transitionMs: 0,
      holdMs: 550,
      useEdgeColor: false,
      edgeColor: "#000000",
      effect: "none",
      effectColor: "#000000",
    },
    {
      name: "RedSolid",
      colors: makeSolidSlideColors({ r: 255, g: 24, b: 56 }),
      bgOff: true,
      bgColor: "#000000",
      transition: tr,
      transitionMs: tr === "cut" ? 0 : Math.max(250, trMs),
      holdMs: 1200,
      useEdgeColor: useEdge,
      edgeColor,
      effect: "none",
      effectColor: "#ff1838",
    },
  ];
  if (resetTime) {
    transPreviewEngine.playIndex = 1;
    transPreviewEngine.slideElapsedMs = 0;
    transPreviewEngine.lastStepMs = performance.now();
  }
}

function drawMiniKeyboardPreview(canvasId, engine, nowMs) {
  const canvas = $(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#0d0e14";
  ctx.fillRect(0, 0, w, h);

  engine._advance(nowMs);
  const colors = engine.computeFrame();
  const padX = 8;
  const padY = 8;
  const unitX = (w - padX * 2) / 16.25;
  const unitY = (h - padY * 2) / 6;

  for (const k of NT75_LAYOUT) {
    const c = colors[k.uiIndex] || { r: 0, g: 0, b: 0 };
    const x = padX + k.x * unitX;
    const y = padY + k.row * unitY;
    const kw = Math.max(4, k.w * unitX - 2.2);
    const kh = Math.max(4, unitY - 2.4);
    const lit = c.r + c.g + c.b > 10;
    ctx.fillStyle = lit ? `rgb(${c.r},${c.g},${c.b})` : "#1c1f2b";
    ctx.fillRect(x, y, kw, kh);
  }
}

function ensureTransPreviewLoop() {
  if (transPreviewRafId !== null) return;
  syncFxPreviewConfig(true);
  syncTransPreviewConfig(true);
  const tick = (nowMs) => {
    transPreviewRafId = requestAnimationFrame(tick);
    if (document.hidden || state.activeTab !== "backlight" || state.lightSubTab !== "slides") {
      fxPreviewEngine.lastStepMs = nowMs;
      transPreviewEngine.lastStepMs = nowMs;
      return;
    }
    if (nowMs - transPreviewLastDrawMs < 48) return; // ~20 FPS lightweight preview
    transPreviewLastDrawMs = nowMs;
    drawMiniKeyboardPreview("slideFxPreviewCanvas", fxPreviewEngine, nowMs);
    drawMiniKeyboardPreview("slideTransPreviewCanvas", transPreviewEngine, nowMs);
  };
  transPreviewRafId = requestAnimationFrame(tick);
}

function syncSelectedSlideEditor() {
  if (!slideEngine.slides.length) {
    slideEngine.slides = [createBlankSlide("Slide 1")];
    selectedSlideIdx = 0;
  }
  selectedSlideIdx = Math.max(0, Math.min(slideEngine.slides.length - 1, selectedSlideIdx));
  const sl = slideEngine.slides[selectedSlideIdx];
  const curTr = sl.transition || "fade";
  const curFx = sl.effect || "none";
  if ($("slideTransChips")) {
    $("slideTransChips").querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.transId === curTr);
    });
  }
  if ($("slideFxChips")) {
    $("slideFxChips").querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.fxId === curFx);
    });
  }
  if ($("slideTransMs")) $("slideTransMs").value = String(sl.transitionMs ?? 1000);
  if ($("slideBgOff")) $("slideBgOff").checked = sl.bgOff === undefined ? true : Boolean(sl.bgOff);
  if ($("slideBgColor")) $("slideBgColor").value = sl.bgColor || "#000000";
  if ($("slideUseEdge")) $("slideUseEdge").checked = Boolean(sl.useEdgeColor);
  if ($("slideEdgeColor")) $("slideEdgeColor").value = sl.edgeColor || "#ffd400";
  if ($("slideHoldMs")) $("slideHoldMs").value = String(sl.holdMs ?? 1500);
  if ($("slideFxColor")) $("slideFxColor").value = sl.effectColor || "#ff2a6d";
  if ($("slideBrightness")) {
    const pct = Math.round(slideEngine.brightness * 100);
    $("slideBrightness").value = String(pct);
    if ($("slideBrightnessVal")) $("slideBrightnessVal").textContent = `${pct}%`;
  }
  if ($("slideFpsSelect")) $("slideFpsSelect").value = String(slideEngine.targetFps);
  syncFxPreviewConfig(false);
  syncTransPreviewConfig(false);
}

let activeSlideTemplateId = "lovestory";
function renderSlideStudioControls() {
  const tplGrid = $("slideTemplateGrid");
  if (tplGrid) {
    tplGrid.innerHTML = "";
    for (const tpl of SLIDE_TEMPLATES) {
      const btn = document.createElement("button");
      btn.className = "chip" + (activeSlideTemplateId === tpl.id ? " active" : "");
      btn.textContent = tpl[state.lang] || tpl.en;
      btn.addEventListener("click", () => {
        activeSlideTemplateId = tpl.id;
        slideEngine.slides = createSlideTemplate(tpl.id);
        selectedSlideIdx = 0;
        slideEngine.playIndex = 0;
        slideEngine.slideElapsedMs = 0;
        renderSlideStudioControls();
        if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
        showToast(t("msgSlidesPresetLoaded"));
      });
      tplGrid.appendChild(btn);
    }
  }

  const trBox = $("slideTransChips");
  if (trBox) {
    trBox.innerHTML = "";
    for (const tr of SLIDE_TRANSITIONS) {
      const btn = document.createElement("button");
      btn.className = "chip";
      btn.dataset.transId = tr.id;
      btn.textContent = tr[state.lang] || tr.en;
      btn.addEventListener("click", () => {
        if (slideEngine.slides[selectedSlideIdx]) {
          slideEngine.slides[selectedSlideIdx].transition = tr.id;
          syncSelectedSlideEditor();
          syncTransPreviewConfig(true);
        }
      });
      trBox.appendChild(btn);
    }
  }

  const fxBox = $("slideFxChips");
  if (fxBox) {
    fxBox.innerHTML = "";
    for (const fx of SLIDE_EFFECTS) {
      const btn = document.createElement("button");
      btn.className = "chip";
      btn.dataset.fxId = fx.id;
      btn.textContent = fx[state.lang] || fx.en;
      btn.addEventListener("click", () => {
        if (slideEngine.slides[selectedSlideIdx]) {
          slideEngine.slides[selectedSlideIdx].effect = fx.id;
          syncSelectedSlideEditor();
          syncFxPreviewConfig(true);
        }
      });
      fxBox.appendChild(btn);
    }
  }

  renderSlideRecentColors();
  renderSlideListStrip();
  syncSelectedSlideEditor();
  updateSlideStatusUI();
}

function updateMusicStatusUI() {
  const badge = $("musicStatusBadge");
  const txt = $("musicStatusText");
  const stopBtn = $("btnMusicStop");
  badge.classList.toggle("connected", musicEngine.running);
  if (!musicEngine.running) {
    txt.textContent = t("musicStatusIdle");
  } else if (f75Dev.connected) {
    txt.textContent = "Đang stream Nháy theo nhạc -> F-englingdu F75 (RAM)";
  } else if (!dev.connected || dev.demoMode) {
    txt.textContent = t("musicStatusScreenOnly");
  } else if (dev._liveLastError) {
    txt.textContent = `CMD 0x12: ${dev._liveLastError}`;
  } else {
    txt.textContent = t("musicStatusLive");
  }
  stopBtn.style.display = musicEngine.running ? "inline-flex" : "none";
}

function clearMusicCanvas() {
  const canvas = $("musicSpectrumCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawMusicSpectrum(bands, peaks) {
  const canvas = $("musicSpectrumCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#0d0d12";
  ctx.fillRect(0, 0, w, h);

  const count = bands.length;
  const gap = 6;
  const barW = (w - gap * (count + 1)) / count;
  for (let i = 0; i < count; i++) {
    const x = gap + i * (barW + gap);
    const barH = Math.max(2, bands[i] * (h - 10));
    const hue = (i / count) * 290 + musicEngine.hueShift * 0.4;
    ctx.fillStyle = `hsl(${hue % 360}, 92%, 58%)`;
    ctx.fillRect(x, h - barH - 2, barW, barH);

    const peakY = h - Math.max(3, peaks[i] * (h - 10)) - 4;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, peakY, barW, 2);
  }
}

function applyLiveMusicColorsToDom(colors) {
  for (const [uiIdx, vis] of keycapVisuals.entries()) {
    const c = colors[uiIdx];
    if (!c) continue;
    const maxCh = Math.max(c.r, c.g, c.b);
    if (maxCh > 6) {
      const alpha = Math.min(1, maxCh / 255);
      const boost = maxCh < 220 ? 220 / maxCh : 1;
      const lr = Math.min(255, Math.round(c.r * boost)) & 0xfc;
      const lg = Math.min(255, Math.round(c.g * boost)) & 0xfc;
      const lb = Math.min(255, Math.round(c.b * boost)) & 0xfc;
      const aStep = Math.round(alpha * 20);
      const keySig = `m:${lr},${lg},${lb},${aStep}`;
      if (vis.lastKey !== keySig) {
        vis.lastKey = keySig;
        const aNorm = aStep / 20;
        const rgbStr = `rgb(${lr}, ${lg}, ${lb})`;
        vis.led.style.background = rgbStr;
        vis.led.style.opacity = String(Math.min(1, 0.3 + aNorm * 0.7));
        vis.led.style.boxShadow = `0 0 ${Math.round(5 + aNorm * 8)}px rgba(${lr}, ${lg}, ${lb}, 0.9)`;
        vis.dish.style.boxShadow = `inset 0 0 0 1px rgba(${lr}, ${lg}, ${lb}, ${(0.35 + aNorm * 0.5).toFixed(2)}), inset 0 12px 16px rgba(${lr}, ${lg}, ${lb}, ${(0.2 + aNorm * 0.35).toFixed(2)})`;
        if (vis.el.style.boxShadow) vis.el.style.boxShadow = "";
      }
    } else if (vis.lastKey !== "off") {
      vis.lastKey = "off";
      vis.led.style.background = "transparent";
      vis.led.style.opacity = "0";
      vis.led.style.boxShadow = "none";
      vis.dish.style.boxShadow = "";
      if (vis.el.style.boxShadow) vis.el.style.boxShadow = "";
    }
  }
}

async function startMusicMode(source) {
  if (liveFxEngine.running) await stopLiveFxMode(false);
  if (slideEngine.running) await stopSlideStudioMode(false);
  musicHwReady = false;
  try {
    if (state.config.ledModeHw !== 29) {
      state.prevLedModeHw = state.config.ledModeHw;
    }
    musicEngine.brightnessScale = Math.max(0.25, (state.config.brightness || 4) / 4);

    if (f75Dev.connected) {
      await f75Dev.enterLiveRgb();
      musicHwReady = true;
    } else if (dev.connected) {
      await dev.enterMusicMode();
      musicHwReady = true;
    }

    await musicEngine.start({
      source,
      onSpectrum: drawMusicSpectrum,
      onFrame: (colors, shouldSendHw, isHidden) => {
        if (!isHidden) {
          applyLiveMusicColorsToDom(colors);
        }
        if (shouldSendHw && musicHwReady) {
          if (f75Dev.connected) {
            f75Dev.sendLiveRgbFrame(colors);
          } else if (dev.connected) {
            dev.writeLiveRgbFrame(colors);
          }
        }
      },
      onStop: () => {
        stopMusicMode(true);
      },
    });

    state.config.ledModeHw = 29;
    syncConfigControls();
    updateMusicStatusUI();
    showToast(t("msgMusicStarted"));
  } catch (err) {
    musicHwReady = false;
    musicEngine.stop();
    updateMusicStatusUI();
    showToast(err.message, true);
  }
}

async function stopMusicMode(restoreHw = true) {
  const wasRunning = musicEngine.running;
  const wasLive = wasRunning || musicHwReady;
  musicHwReady = false;
  musicEngine.stop();
  clearMusicCanvas();
  updateMusicStatusUI();

  if (wasLive) {
    if (f75Dev.connected) {
      try {
        await f75Dev.exitLiveRgb(state.config);
      } catch (_) {}
    } else if (dev.connected) {
      try {
        await dev.exitMusicMode();
      } catch (_) {}
    }
  }

  if (restoreHw && state.config.ledModeHw === 29) {
    state.config.ledModeHw = state.prevLedModeHw || 4;
    syncConfigControls();
  }
  renderKeyboard();
  if (wasRunning && restoreHw) showToast(t("msgMusicStopped"));
}

async function startLiveFxMode() {
  if (!dev.connected && !f75Dev.connected) {
    showToast(t("msgNeedConnect"), true);
    return;
  }
  if (musicEngine.running) await stopMusicMode(false);
  if (slideEngine.running) await stopSlideStudioMode(false);
  liveFxHwReady = false;
  liveFxEngine.setLayout(f75Dev.connected || state.deviceModel === "f75" ? F75_LAYOUT : NT75_LAYOUT);

  try {
    if (f75Dev.connected) {
      await f75Dev.enterLiveRgb();
      liveFxHwReady = true;
    } else if (dev.connected) {
      await dev.enterMusicMode();
      liveFxHwReady = true;
    }

    liveFxEngine.start({
      onFrame: (colors, shouldSendHw, isHidden) => {
        if (!isHidden) {
          applyLiveMusicColorsToDom(colors);
        }
        if (shouldSendHw && liveFxHwReady) {
          if (f75Dev.connected) {
            f75Dev.sendLiveRgbFrame(colors);
          } else if (dev.connected) {
            dev.writeLiveRgbFrame(colors);
          }
        }
      },
    });

    updateLiveFxStatusUI();
    showToast(t("msgLiveFxStarted"));
  } catch (err) {
    liveFxHwReady = false;
    liveFxEngine.stop();
    updateLiveFxStatusUI();
    showToast(err.message, true);
  }
}

async function stopLiveFxMode(showNotice = true) {
  const wasRunning = liveFxEngine.running;
  const wasLive = wasRunning || liveFxHwReady;
  liveFxHwReady = false;
  liveFxPickingKeys = false;
  liveFxEngine.stop();
  renderLiveFxMaskHighlights();
  updateLiveFxStatusUI();

  if (wasLive) {
    if (f75Dev.connected) {
      try {
        await f75Dev.exitLiveRgb(state.config);
      } catch (_) {}
    } else if (dev.connected) {
      try {
        await dev.exitMusicMode();
      } catch (_) {}
    }
  }

  renderKeyboard();
  if (wasRunning && showNotice) showToast(t("msgLiveFxStopped"));
}

async function startSlideStudioMode(singleSlide = false) {
  if (musicEngine.running) await stopMusicMode(false);
  if (liveFxEngine.running) await stopLiveFxMode(false);
  slideHwReady = false;
  slideEngine.setLayout(f75Dev.connected || state.deviceModel === "f75" ? F75_LAYOUT : NT75_LAYOUT);
  try {
    if (f75Dev.connected) {
      await f75Dev.enterLiveRgb();
      slideHwReady = true;
    } else if (dev.connected) {
      await dev.enterMusicMode();
      slideHwReady = true;
    }

    slideEngine.start({
      startIndex: singleSlide ? selectedSlideIdx : 0,
      singleSlide,
      onSlideChange: () => {
        renderSlideListStrip();
      },
      onFrame: (colors, shouldSendHw, isHidden) => {
        if (!isHidden) {
          applyLiveMusicColorsToDom(colors);
        }
        if (shouldSendHw && slideHwReady) {
          if (f75Dev.connected) {
            f75Dev.sendLiveRgbFrame(colors);
          } else if (dev.connected) {
            dev.writeLiveRgbFrame(colors);
          }
        }
      },
    });

    updateSlideStatusUI();
    renderSlideListStrip();
    showToast(t(singleSlide ? "msgSlidesPreviewOneStarted" : "msgSlidesStarted"));
  } catch (err) {
    slideHwReady = false;
    slideEngine.stop();
    updateSlideStatusUI();
    showToast(err.message, true);
  }
}

async function stopSlideStudioMode(showNotice = true) {
  const wasRunning = slideEngine.running;
  const wasLive = wasRunning || slideHwReady;
  slideHwReady = false;
  slideEngine.stop();
  updateSlideStatusUI();
  renderSlideListStrip();

  if (wasLive) {
    if (f75Dev.connected) {
      try {
        await f75Dev.exitLiveRgb(state.config);
      } catch (_) {}
    } else if (dev.connected) {
      try {
        await dev.exitMusicMode();
      } catch (_) {}
    }
  }

  renderKeyboard();
  if (wasRunning && showNotice) showToast(t("msgSlidesStopped"));
}

/* ==================== MATRIX INSPECTOR ==================== */
function renderMatrixInspector() {
  const grid = $("matrixGrid");
  grid.innerHTML = "";
  const list = dev.currentHwKeymap.length ? dev.currentHwKeymap : Object.values(state.layers[0]);
  const stdUiSet = new Set(NT75_LAYOUT.map((k) => k.uiIndex));

  for (let hw = 0; hw < list.length; hw++) {
    const cur = list[hw] || [0x20, 0x00, 0x00];
    const def = dev.defaultHwKeymap[hw] || cur;
    const uiIdx = dev.hwToUi.get(hw);
    const isExtra = uiIdx === undefined || !stdUiSet.has(uiIdx);
    const isNonEmpty = !(def[0] === 0x20 && def[1] === 0x00 && def[2] === 0x00) && !(def[0] === 0 && def[1] === 0 && def[2] === 0);

    const cell = document.createElement("div");
    cell.className = `matrix-cell${isExtra && isNonEmpty ? " extra" : ""}`;
    cell.innerHTML = `
      <div style="display:flex; justify-content:space-between; color:var(--text-dim);">
        <span>#${hw}</span>
        <span>${uiIdx !== undefined ? "UI:" + uiIdx : isNonEmpty ? "★EXTRA" : "—"}</span>
      </div>
      <div style="font-weight:700; color:var(--text);">${describeKeycode(cur, state.lang).short || "Blank"}</div>
      <div style="color:var(--text-dim); font-size:10px;">${formatHexBytes(cur)}</div>
    `;
    grid.appendChild(cell);
  }
}

/* ==================== HARDWARE SYNC & JSON I/O ==================== */
async function pullFromDevice() {
  state.trnsKeys.clear();
  const hwL0 = dev.currentHwLayers[0] && dev.currentHwLayers[0].length ? dev.currentHwLayers[0] : dev.currentHwKeymap;
  for (const [uiIdx, hw] of dev.uiToHw.entries()) {
    const defHw = dev.defaultHwKeymap[hw] || REFERENCE_KEY_TABLE[uiIdx] || BLANK_KEY;
    if (hwL0[hw]) {
      state.layers[0][uiIdx] = [...hwL0[hw]];
    }
    for (const l of [1, 2]) {
      const hwL = dev.currentHwLayers[l];
      if (hwL && hwL[hw] && hwL0[hw]) {
        // Only treat Layer 1/2 key as ▽ when it matches Layer 0 AND is unchanged from factory default
        const isUnchanged = bytesEqual(hwL[hw], hwL0[hw]) && bytesEqual(hwL[hw], defHw);
        state.layers[l][uiIdx] = isUnchanged ? [...TRANSPARENT_KEY] : [...hwL[hw]];
      }
    }
  }
  for (const k of ["ccw", "press", "cw"]) {
    const slot = dev.knobSlots[k];
    if (slot !== null && dev.currentHwKeymap[slot]) {
      state.knob[k] = [...dev.currentHwKeymap[slot]];
    }
  }
  try {
    const cfg = await dev.readConfig(state.profileIndex);
    state.config = { ...state.config, ...cfg, profileIndex: state.profileIndex };
    activeHwLayer = Math.max(0, Math.min(2, cfg.profileIndex || 0));
  } catch (err) {
    dev.log("SYS", `Config read fallback: ${err.message}`);
  }
  try {
    const side = await dev.readSideLed(state.profileIndex);
    state.sideLed = { ...state.sideLed, ...side };
    syncSideLedControls();
  } catch (err) {
    dev.log("SYS", `Side LED read fallback: ${err.message}`);
  }

  try {
    const hwMacros = await dev.readMacros();
    if (hwMacros && hwMacros.length) {
      for (let i = 0; i < 8; i++) {
        const m = hwMacros[i] || { name: `Macro ${i + 1}`, events: [] };
        state.macros[i] = { ...m, actions: decompileEventsToMacroActions(m.events) };
      }
      renderMacroEditor();
      renderMacroKeyTiles();
    }
  } catch (err) {
    dev.log("SYS", `Macro read fallback: ${err.message}`);
  }

  syncConfigControls();
  dirtyFlags.light = false;
  dirtyFlags.customRgb = false;
  dirtyFlags.sideLed = false;
  snapshotSavedKeymap();
  snapshotSavedMacros();
  renderKeyboard();
  renderSelectedKeyPanel();
  renderMatrixInspector();
}

function buildHwKeymapForFlash(layerIdx = 0) {
  const baseHw =
    (dev.currentHwLayers[layerIdx] && dev.currentHwLayers[layerIdx].length && dev.currentHwLayers[layerIdx]) ||
    dev.currentHwKeymap;
  const hwMap = baseHw.length
    ? baseHw.map((k) => [...k])
    : Array.from({ length: dev.keyCount }, (_, i) =>
        state.layers[0][i] ? [...state.layers[0][i]] : [...BLANK_KEY]
      );

  for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
    const hw = dev.uiToHw.get(i);
    if (hw !== undefined && hw < hwMap.length) {
      let bytes = state.layers[0][i] || BLANK_KEY;
      if (layerIdx >= 1) {
        const l1 = state.layers[1][i];
        if (l1 && !bytesEqual(l1, TRANSPARENT_KEY)) {
          bytes = l1;
        }
      }
      if (layerIdx === 2) {
        const l2 = state.layers[2][i];
        if (l2 && !bytesEqual(l2, TRANSPARENT_KEY)) {
          bytes = l2;
        }
      }
      hwMap[hw] = [...bytes];
    }
  }

  for (const k of ["ccw", "press", "cw"]) {
    const slot = dev.knobSlots[k];
    if (slot !== null && slot >= 0 && slot < hwMap.length) {
      hwMap[slot] = [...state.knob[k]];
    }
  }
  if (layerIdx === 0) dev.currentHwKeymap = hwMap;
  dev.currentHwLayers[layerIdx] = hwMap;
  return hwMap;
}

function buildAllHwLayersForFlash() {
  return [0, 1, 2].map((l) => buildHwKeymapForFlash(l));
}

function downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportProfileJson() {
  const keyList = [];
  for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
    const cur = state.layers[0][i] || BLANK_KEY;
    const def = REFERENCE_KEY_TABLE[i] || BLANK_KEY;
    keyList.push({ Assignment: bytesToUint32(cur), DefaultAssignment: bytesToUint32(def) });
  }
  const lightColors = [];
  for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
    const c = state.perKeyColors[i] || { r: 0, g: 0, b: 0 };
    lightColors.push({ Alpha: 255, Red: c.r, Green: c.g, Blue: c.b });
  }

  const payload = {
    AppLink: false,
    AppName: "",
    AppPath: "",
    KnobConfig: state.knob,
    Layers: { 1: state.layers[1], 2: state.layers[2] },
    TrnsKeys: Array.from(state.trnsKeys),
    Macros: state.macros,
    Device: [
      {
        AudioLightInfo: null,
        CustomLightMode: { CustomLightModeGroupIndex: state.config.customGroup || 0, LightColorInfo: [lightColors] },
        DPIStages: null,
        DeviceBasicInfo: {
          DevciesChipmodel: "VS11K09A",
          DeviceNUMInfo: "nt75_webhid_offline",
          DeviceName: "Next Time 75",
          DeviceType: "keyboard",
          VID: 0x320f,
          PID: 0x5055,
          SensorModel: 0,
        },
        KeyList: keyList,
        LightInfo: {
          Blue: state.config.blue,
          CustomGroup: state.config.customGroup || 0,
          Fx: state.config.direction,
          Green: state.config.green,
          Light: state.config.brightness,
          MultiColor: state.config.multiColor,
          OldLedmode: 1,
          Red: state.config.red,
          SelectItem: state.config.ledModeHw,
          Speed: state.config.speed,
          ZZCCLedMode: state.config.zzccLedMode || 0,
        },
        LightList: null,
        MacroInfo: null,
        SystemStages: {
          Key6Flag: state.config.key6Mode ? 1 : 0,
          PollingRate: state.config.pollingRate,
          Repeat: 16,
          RepeatDelay: 0,
          WFlag: state.config.wasdSwap ? 1 : 0,
          WinFlag: state.config.winLock ? 1 : 0,
        },
      },
    ],
  };

  downloadTextFile("nt75_custom.json", JSON.stringify(payload, null, 2), "application/json");
  showToast(t("msgExported"));
}

function importProfileJson(text) {
  const data = JSON.parse(text);
  const d0 = data.Device && data.Device[0];
  if (!d0) throw new Error("Định dạng tệp JSON không hợp lệ (thiếu Device[0]).");

  if (Array.isArray(d0.KeyList)) {
    for (let i = 0; i < Math.min(d0.KeyList.length, TOTAL_UI_SLOTS); i++) {
      if (typeof d0.KeyList[i].Assignment === "number") {
        state.layers[0][i] = uint32ToBytes(d0.KeyList[i].Assignment);
      }
    }
  }
  const importedLayers = data.Layers || data.FnLayers;
  if (importedLayers) {
    if (importedLayers[1]) state.layers[1] = { ...state.layers[1], ...importedLayers[1] };
    if (importedLayers[2]) state.layers[2] = { ...state.layers[2], ...importedLayers[2] };
  }
  if (Array.isArray(data.TrnsKeys)) {
    state.trnsKeys = new Set(data.TrnsKeys.map(Number));
  } else {
    state.trnsKeys.clear();
  }
  if (Array.isArray(data.Macros)) {
    for (let i = 0; i < Math.min(data.Macros.length, 8); i++) {
      const m = data.Macros[i];
      if (m && Array.isArray(m.events)) {
        state.macros[i] = {
          name: typeof m.name === "string" ? m.name : `Macro ${i + 1}`,
          events: m.events.map((e) => ({
            code: e.code & 0xff,
            isUp: Boolean(e.isUp),
            type: e.type || 0,
            delay: Math.max(1, Math.min(65535, e.delay || 20)),
          })),
        };
      }
    }
  }
  if (d0.LightInfo) {
    const li = d0.LightInfo;
    state.config.red = li.Red ?? state.config.red;
    state.config.green = li.Green ?? state.config.green;
    state.config.blue = li.Blue ?? state.config.blue;
    state.config.brightness = li.Light ?? state.config.brightness;
    state.config.speed = li.Speed ?? state.config.speed;
    state.config.direction = li.Fx ?? state.config.direction;
    state.config.multiColor = li.MultiColor ?? state.config.multiColor;
    state.config.ledModeHw = li.SelectItem ?? state.config.ledModeHw;
    state.config.customGroup = li.CustomGroup ?? state.config.customGroup;
    dirtyFlags.light = true;
  }
  if (d0.CustomLightMode && Array.isArray(d0.CustomLightMode.LightColorInfo?.[0])) {
    const arr = d0.CustomLightMode.LightColorInfo[0];
    for (let i = 0; i < Math.min(arr.length, TOTAL_UI_SLOTS); i++) {
      state.perKeyColors[i] = { r: arr[i].Red || 0, g: arr[i].Green || 0, b: arr[i].Blue || 0 };
    }
    dirtyFlags.customRgb = true;
  }
  if (d0.SystemStages) {
    state.config.winLock = Boolean(d0.SystemStages.WinFlag);
    state.config.wasdSwap = Boolean(d0.SystemStages.WFlag);
    state.config.key6Mode = Boolean(d0.SystemStages.Key6Flag);
    state.config.pollingRate = d0.SystemStages.PollingRate || 0;
  }
  if (data.KnobConfig) {
    if (data.KnobConfig.ccw) state.knob.ccw = [...data.KnobConfig.ccw];
    if (data.KnobConfig.press) state.knob.press = [...data.KnobConfig.press];
    if (data.KnobConfig.cw) state.knob.cw = [...data.KnobConfig.cw];
  }

  syncConfigControls();
  renderMacroEditor();
  updateUnsavedIndicator();
  renderKeyboard();
  renderSelectedKeyPanel();
  showToast(t("msgImported"));
}

/* ==================== NAVIGATION & EVENTS ==================== */
function switchTab(tabName) {
  if (tabName !== "macros" && macroRecording) stopMacroRecording();
  state.activeTab = tabName;
  $("mainTabs").querySelectorAll(".via-nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".via-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${tabName}`);
  });
  if (tabName === "tester" && document.activeElement && typeof document.activeElement.blur === "function") {
    document.activeElement.blur();
  }
  syncDesktopRawKeyMode();
  syncConfigControls();
  renderKeyboard();
  if (applyUiScaleFn) applyUiScaleFn();
  if (tabName === "tester") renderKeyTesterUI();
}

function switchLightSubTab(sub) {
  state.lightSubTab = sub;
  $("lightSubTabs").querySelectorAll(".sidebar-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.sub === sub);
  });
  $("light-pane-effects").style.display = sub === "effects" ? "flex" : "none";
  $("light-pane-perkey").style.display = sub === "perkey" ? "flex" : "none";
  $("light-pane-sideled").style.display = sub === "sideled" ? "flex" : "none";
  $("light-pane-music").style.display = sub === "music" ? "flex" : "none";
  if ($("light-pane-livefx")) $("light-pane-livefx").style.display = sub === "livefx" ? "flex" : "none";
  if ($("light-pane-slides")) $("light-pane-slides").style.display = sub === "slides" ? "flex" : "none";
  if (sub === "perkey") {
    state.config.ledModeHw = 20;
    syncConfigControls();
  } else if (sub === "sideled") {
    syncSideLedControls();
  } else if (sub === "slides") {
    renderSlideListStrip();
    syncSelectedSlideEditor();
    ensureTransPreviewLoop();
  }
  if (!isLiveRgbActive()) renderKeyboard();
}

function switchSysSubTab(sub) {
  state.sysSubTab = sub;
  $("sysSubTabs").querySelectorAll(".sidebar-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.sub === sub);
  });
  $("sys-pane-hw").style.display = sub === "hw" ? "flex" : "none";
  if ($("sys-pane-appearance")) $("sys-pane-appearance").style.display = sub === "appearance" ? "flex" : "none";
  $("sys-pane-io").style.display = sub === "io" ? "flex" : "none";
  $("sys-pane-diag").style.display = sub === "diag" ? "flex" : "none";
}

function wireEvents() {
  if (!("hid" in navigator)) $("webhidWarning").style.display = "block";

  for (const containerId of ["themeToggle", "sysThemeModeGroup"]) {
    if ($(containerId)) {
      $(containerId).querySelectorAll("button[data-theme-pref]").forEach((btn) => {
        btn.addEventListener("click", () => applyTheme(btn.dataset.themePref));
      });
    }
  }
  if ($("themeAccentSwatches")) {
    $("themeAccentSwatches").querySelectorAll(".accent-dot").forEach((dot) => {
      dot.addEventListener("click", () => applyThemeAccent(dot.dataset.accent));
    });
  }
  if ($("themeAccentPicker")) {
    $("themeAccentPicker").addEventListener("input", (e) => applyThemeAccent(e.target.value));
  }
  if ($("themeFontSelect")) {
    $("themeFontSelect").addEventListener("change", (e) => applyThemeFont(e.target.value));
  }
  if ($("btnResetAppearance")) {
    $("btnResetAppearance").addEventListener("click", () => {
      applyTheme("system");
      applyThemeAccent("#e05a6d");
      applyThemeFont("system");
      showToast("Đã khôi phục giao diện mặc định.");
    });
  }
  $("langVi").addEventListener("click", () => {
    state.lang = "vi";
    try { localStorage.setItem("nt75_lang", "vi"); } catch (_) {}
    applyLanguage();
  });
  $("langEn").addEventListener("click", () => {
    state.lang = "en";
    try { localStorage.setItem("nt75_lang", "en"); } catch (_) {}
    applyLanguage();
  });

  function saveF75LocalProfile() {
    try {
      const payload = {
        layers: state.layers,
        perKeyColors: state.perKeyColors,
        macros: state.macros.map((m) => ({
          name: m.name,
          events: Array.isArray(m.events) ? m.events : [],
          actions: Array.isArray(m.actions) ? m.actions : undefined,
        })),
        config: {
          ledModeHw: state.config.ledModeHw,
          brightness: state.config.brightness,
          speed: state.config.speed,
          multiColor: state.config.multiColor,
          red: state.config.red,
          green: state.config.green,
          blue: state.config.blue,
          customGroup: state.config.customGroup,
        },
      };
      localStorage.setItem("f75_profile_v1", JSON.stringify(payload));
    } catch (_) {}
  }

  function loadF75LocalProfile() {
    try {
      const raw = localStorage.getItem("f75_profile_v1");
      if (!raw) return false;
      const p = JSON.parse(raw);
      if (p && p.layers && typeof p.layers === "object") {
        for (let l = 0; l < 3; l++) {
          const src = p.layers[l] || p.layers[String(l)];
          if (!src || typeof src !== "object") continue;
          const restored = {};
          for (const [k, v] of Object.entries(src)) {
            if (Array.isArray(v) && v.length >= 3) {
              restored[Number(k)] = [v[0] & 0xff, v[1] & 0xff, v[2] & 0xff];
            }
          }
          if (Object.keys(restored).length > 0) {
            state.layers[l] = restored;
          }
        }
      }
      if (p && p.perKeyColors && typeof p.perKeyColors === "object") {
        state.perKeyColors = { ...p.perKeyColors };
      }
      if (p && Array.isArray(p.macros)) {
        for (let i = 0; i < Math.min(p.macros.length, state.macros.length); i++) {
          const m = p.macros[i];
          if (!m) continue;
          state.macros[i] = {
            name: typeof m.name === "string" ? m.name : `Macro ${i + 1}`,
            events: Array.isArray(m.events) ? m.events : [],
            ...(Array.isArray(m.actions) ? { actions: m.actions } : {}),
          };
        }
        renderMacroEditor();
        renderMacroKeyTiles();
      }
      if (p && p.config) {
        state.config = { ...state.config, ...p.config };
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  // Connection (supports both NT75 0x320F and F-englingdu F75 0x258A:0x019D/0x0150)
  $("btnConnect").addEventListener("click", async () => {
    try {
      if (!("hid" in navigator)) throw new Error("Trình duyệt không hỗ trợ WebHID.");
      const devices = await navigator.hid.requestDevice({
        filters: [...NT75_FILTERS, ...F75_FILTERS],
      });
      if (!devices || devices.length === 0) return;

      const f75Match =
        devices.find((d) => d.vendorId === 0x258a && d.collections.some((c) => c.usagePage === 0xff00 && c.usage === 0x0001)) ||
        devices.find((d) => d.vendorId === 0x258a);

      if (f75Match) {
        if (dev.connected) await dev.disconnect();
        await f75Dev.attachHidDevice(f75Match);
        setDeviceModel("f75");
        switchTab("screen");
        updateConnectionUI();
        try {
          await f75Dev.syncClock();
          const hasLocal = loadF75LocalProfile();
          const led = await f75Dev.readLedConfig();
          if (led) {
            state.config.ledModeHw = led.isCustom ? 20 : led.ledModeHw;
            state.config.customGroup = led.customGroup || 0;
            syncConfigControls();
          }
          if (!hasLocal) {
            for (let l = 0; l < 3; l++) {
              const raw = await f75Dev.readMatrix(l);
              if (raw && raw.length >= 384) {
                const defLayer = Array.from({ length: TOTAL_UI_SLOTS }, (_, idx) => getDefaultForLayer(l, idx));
                state.layers[l] = f75Dev.decodeMatrixToUiLayer(raw, defLayer, l);
              }
            }
          }
          snapshotSavedKeymap();
          renderKeyboard();
        } catch (readErr) {
          f75Dev.log("SYS", `F75 initial read warning: ${readErr.message}`);
        }
        const f75Name = f75Match.productId === 0x0150 ? "F-englingdu F75 (2.4G)" : "F-englingdu F75";
        if (tftState.encodedFrames.length === 0) {
          loadF75TftCache(true).catch(() => {});
        }
        showToast(t("msgConnected", { name: f75Name }));
        return;
      }

      if (f75Dev.connected) await f75Dev.disconnect();
      const nt75Match =
        devices.find((d) => d.collections.some((c) => c.usagePage === 0xff1c && c.usage === 0x0092)) ||
        devices.find((d) => d.collections.some((c) => c.usagePage === 0xff1c)) ||
        devices[0];
      await dev._openTargetDevice(nt75Match);
      setDeviceModel("nt75");
      await pullFromDevice();
      updateConnectionUI();
      const nt75Name = (nt75Match && nt75Match.productName) || "NT75";
      showToast(t("msgConnected", { name: nt75Name }));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("btnDemo").addEventListener("click", async () => {
    dev.connectDemo();
    await pullFromDevice();
    updateConnectionUI();
    showToast(t("msgDemoStarted"));
  });

  $("btnDisconnect").addEventListener("click", async () => {
    const wasF75 = f75Dev.connected;
    if (musicEngine.running) await stopMusicMode(false);
    if (liveFxEngine.running) await stopLiveFxMode(false);
    if (slideEngine.running) await stopSlideStudioMode(false);
    if (f75Dev.connected) await f75Dev.disconnect();
    if (dev.connected) await dev.disconnect();
    if (wasF75) {
      initDefaults();
      syncConfigControls();
      renderKeyboard();
    }
    updateConnectionUI();
  });

  const modelSel = $("deviceModelSelect");
  if (modelSel) {
    modelSel.addEventListener("change", () => {
      setDeviceModel(modelSel.value);
    });
  }

  // Main VIA tabs
  $("mainTabs").querySelectorAll(".via-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Layer selector (VIA style 0 / 1 / 2)
  $("layerPills").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.activeTab !== "keymap") switchTab("keymap");
      setActiveLayer(Number(btn.dataset.layer));
    });
  });

  async function flashF75ChangedLayers() {
    let totalChanged = 0;
    for (let l = 0; l < 3; l++) {
      const base = (state.savedLayers && state.savedLayers[l]) || Array.from({ length: TOTAL_UI_SLOTS }, (_, idx) => getDefaultForLayer(l, idx));
      totalChanged += await f75Dev.writeLayerKeymap(l, state.layers[l], base);
    }
    saveF75LocalProfile();
    return totalChanged;
  }

  $("btnFlashActiveLayer").addEventListener("click", async () => {
    if (f75Dev.connected) {
      try {
        await flashF75ChangedLayers();
        snapshotSavedKeymap();
        renderKeyboard();
        showToast(t("msgSavedLayer"));
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeAllLayers(buildAllHwLayersForFlash());
      snapshotSavedKeymap();
      renderKeyboard();
      showToast(t("msgSavedLayer"));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Profiles
  $("profilePills").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", async () => {
      state.profileIndex = Number(btn.dataset.profile);
      state.config.profileIndex = state.profileIndex;
      $("profilePills").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
      if (dev.connected) {
        try {
          const cfg = await dev.readConfig(state.profileIndex);
          state.config = { ...state.config, ...cfg, profileIndex: state.profileIndex };
          const side = await dev.readSideLed(state.profileIndex);
          state.sideLed = { ...state.sideLed, ...side };
          syncConfigControls();
          syncSideLedControls();
          renderKeyboard();
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
  });

  // 6 NT75 Case Color variants
  $("caseColorPills").querySelectorAll(".case-dot").forEach((btn) => {
    btn.addEventListener("click", () => applyCaseColor(btn.dataset.case));
  });

  // Assign Hardware Fn (A0 01 00) directly to the selected key
  $("btnSetSelectedAsFn").addEventListener("click", () => {
    assignSelectedKey(HW_FN_KEY);
    showToast(t("msgFnMoved"));
  });

  // Keymap sidebar categories
  $("keyCatTabs").querySelectorAll(".sidebar-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.cat;
      $("keyCatTabs").querySelectorAll(".sidebar-item").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".cat-pane").forEach((p) => {
        p.style.display = p.id === `cat-${cat}` ? "flex" : "none";
      });
    });
  });

  // Live key capture assigns directly
  $("keyCaptureInput").addEventListener("focus", () => syncDesktopRawKeyMode());
  $("keyCaptureInput").addEventListener("blur", () => setTimeout(syncDesktopRawKeyMode, 0));
  $("keyCaptureInput").addEventListener("keydown", (e) => {
    e.preventDefault();
    const mods =
      (e.ctrlKey ? 0x01 : 0) |
      (e.shiftKey ? 0x02 : 0) |
      (e.altKey ? 0x04 : 0) |
      (e.metaKey ? 0x08 : 0);
    handleSingleKeyCapture(e.code, mods, "dom");
  });

  $("btnApplyRawHex").addEventListener("click", () => {
    const parts = $("rawHexInput").value.trim().split(/[\s,]+/).filter(Boolean);
    if (parts.length !== 3 || parts.some((p) => !/^[0-9a-fA-F]{1,2}$/.test(p))) {
      return showToast(t("msgInvalidHex"), true);
    }
    assignSelectedKey(parts.map((p) => parseInt(p, 16)));
  });

  $("btnRestoreKey").addEventListener("click", () => {
    assignSelectedKey(getDefaultForLayer(state.activeLayer, state.selectedUiIndex));
  });

  async function handleSaveKeymap() {
    if (f75Dev.connected) {
      try {
        await flashF75ChangedLayers();
        snapshotSavedKeymap();
        renderKeyboard();
        showToast(t("msgSavedLayer"));
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeAllLayers(buildAllHwLayersForFlash());
      snapshotSavedKeymap();
      renderKeyboard();
      showToast(t("msgSavedLayer"));
    } catch (err) {
      showToast(err.message, true);
    }
  }

  $("btnFlashKeymap").addEventListener("click", handleSaveKeymap);
  $("btnSaveKeymapMain").addEventListener("click", handleSaveKeymap);

  $("btnResetLayer").addEventListener("click", () => {
    const l = state.activeLayer;
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
      state.layers[l][i] = [...getDefaultForLayer(l, i)];
      if (l === 0) state.trnsKeys.delete(i);
    }
    buildHwKeymapForFlash(l);
    updateUnsavedIndicator();
    renderKeyboard();
    renderSelectedKeyPanel();
    renderMatrixInspector();
    showToast(t("msgLayerReset"));
  });

  $("btnDiscardKeymap").addEventListener("click", () => {
    for (const l of [0, 1, 2]) {
      for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
        state.layers[l][i] = [...state.savedLayers[l][i]];
      }
    }
    buildHwKeymapForFlash(state.activeLayer);
    updateUnsavedIndicator();
    renderKeyboard();
    renderSelectedKeyPanel();
    renderMatrixInspector();
  });

  $("macroModeSelect").addEventListener("change", () => {
    const modeObj = MACRO_MODES.find((m) => m.id === $("macroModeSelect").value) || MACRO_MODES[0];
    $("macroRepeatWrap").style.display = modeObj.needsCount ? "flex" : "none";
  });

  // Onboard Hardware Macro Editor (CMD 0x15)
  $("macroSubTabs").querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => switchMacroSubTab(btn.dataset.msub));
  });
  $("macroViewToggle").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mview === "chips" ? "chips" : "vial";
      if (state.macroViewMode === mode) return;
      const activeMacro = state.macros[state.selectedMacroIdx];
      if (activeMacro) {
        if (mode === "chips") {
          syncMacroEventsFromActions(activeMacro);
        } else {
          activeMacro.actions = decompileEventsToMacroActions(activeMacro.events);
        }
      }
      listeningMacroAction = null;
      syncDesktopRawKeyMode();
      state.macroViewMode = mode;
      try {
        localStorage.setItem("nt75_macro_view", mode);
      } catch (_) {}
      renderMacroEditor();
    });
  });
  $("macroDelayInput").addEventListener("input", (e) => {
    $("macroDelayCapture").value = e.target.value;
  });
  $("macroDelayCapture").addEventListener("input", (e) => {
    $("macroDelayInput").value = e.target.value;
  });
  $("btnMacroRecord").addEventListener("click", () => toggleMacroRecording());

  $("btnMacroAddAction").addEventListener("click", () => {
    const activeMacro = state.macros[state.selectedMacroIdx];
    const acts = ensureMacroActions(activeMacro);
    const delay = getMacroDelay();
    acts.push({ kind: "tap", code: 0x04, holdMs: delay, delay });
    syncMacroEventsFromActions(activeMacro);
    renderMacroEditor();
    renderMacroKeyTiles();
    const list = $("macroStepList");
    if (list) list.scrollTop = list.scrollHeight;
  });

  $("btnMacroGenText").addEventListener("click", () => {
    const txt = $("macroTextInput").value;
    if (!txt) return;
    const activeMacro = state.macros[state.selectedMacroIdx];
    const acts = ensureMacroActions(activeMacro);
    acts.push({ kind: "text", text: txt, delay: getMacroDelay() });
    syncMacroEventsFromActions(activeMacro);
    $("macroTextInput").value = "";
    renderMacroEditor();
    renderMacroKeyTiles();
  });

  $("macroKeyCapture").addEventListener("focus", () => syncDesktopRawKeyMode());
  $("macroKeyCapture").addEventListener("blur", () => setTimeout(syncDesktopRawKeyMode, 0));
  $("macroKeyCapture").addEventListener("keydown", (e) => {
    e.preventDefault();
    const mods = [];
    if (e.ctrlKey) mods.push(0xe0);
    if (e.shiftKey) mods.push(0xe1);
    if (e.altKey) mods.push(0xe2);
    if (e.metaKey) mods.push(0xe3);
    handleMacroSingleKeyCapture(e.code, mods, "dom");
  });

  $("btnMacroClear").addEventListener("click", () => {
    const activeMacro = state.macros[state.selectedMacroIdx];
    activeMacro.actions = [];
    activeMacro.events = [];
    listeningMacroAction = null;
    syncDesktopRawKeyMode();
    $("macroKeyCapture").value = "";
    renderMacroEditor();
    renderMacroKeyTiles();
  });

  $("btnFlashMacros").addEventListener("click", async () => {
    if (!dev.connected && !f75Dev.connected) return showToast(t("msgNeedConnect"), true);
    if (macroRecording) stopMacroRecording();
    for (const m of state.macros) {
      if (Array.isArray(m.actions)) {
        m.events = compileMacroActionsToEvents(m.actions);
      }
    }
    try {
      if (f75Dev.connected) {
        await f75Dev.writeMacros(state.macros);
        saveF75LocalProfile();
        renderMacroEditor();
        renderMacroKeyTiles();
        showToast(t("msgMacroSaved"));
        return;
      }
      const sanitized = await dev.writeMacros(state.macros);
      if (Array.isArray(sanitized)) {
        for (let i = 0; i < Math.min(sanitized.length, state.macros.length); i++) {
          state.macros[i].events = sanitized[i].events;
        }
        renderMacroEditor();
        renderMacroKeyTiles();
      }
      snapshotSavedMacros();
      showToast(t("msgMacroSaved"));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Lighting sidebar & controls
  $("lightSubTabs").querySelectorAll(".sidebar-item").forEach((btn) => {
    btn.addEventListener("click", () => switchLightSubTab(btn.dataset.sub));
  });
  $("lightModeSelect").addEventListener("change", (e) => {
    const val = Number(e.target.value);
    state.config.ledModeHw = val;
    if (val !== 29) markDirty("light");
    syncConfigControls();
    if (val === 29) {
      if (liveFxEngine.running) stopLiveFxMode(false);
      if (slideEngine.running) stopSlideStudioMode(false);
      switchLightSubTab("music");
    } else if (val === 20) {
      if (musicEngine.running) stopMusicMode(false);
      if (liveFxEngine.running) stopLiveFxMode(false);
      if (slideEngine.running) stopSlideStudioMode(false);
      switchLightSubTab("perkey");
    } else {
      if (musicEngine.running) stopMusicMode(false);
      if (liveFxEngine.running) stopLiveFxMode(false);
      if (slideEngine.running) stopSlideStudioMode(false);
      renderKeyboard();
    }
  });
  $("lightBrightness").addEventListener("input", (e) => {
    state.config.brightness = Number(e.target.value);
    markDirty("light");
    $("brightnessVal").textContent = `${state.config.brightness} / 4`;
    musicEngine.brightnessScale = Math.max(0.25, (state.config.brightness || 4) / 4);
    if (!isLiveRgbActive()) renderKeyboard();
  });
  $("lightSpeed").addEventListener("input", (e) => {
    const maxSpd = state.deviceModel === "f75" ? 5 : 4;
    state.config.speed = Number(e.target.value);
    markDirty("light");
    $("speedVal").textContent = `${state.config.speed} / ${maxSpd}`;
  });
  $("dirLR").addEventListener("click", () => { state.config.direction = 0; markDirty("light"); syncConfigControls(); renderRgbPreviewFrame(performance.now()); });
  $("dirRL").addEventListener("click", () => { state.config.direction = 1; markDirty("light"); syncConfigControls(); renderRgbPreviewFrame(performance.now()); });
  $("lightMultiColor").addEventListener("change", (e) => {
    state.config.multiColor = e.target.checked ? 1 : 0;
    markDirty("light");
    renderKeyboard();
  });
  $("colorPicker").addEventListener("input", (e) => {
    setRgbFromHex(e.target.value);
    state.config.multiColor = 0;
    markDirty("light");
    syncConfigControls();
    renderKeyboard();
  });
  for (const [id, ch] of [["rgbR", "red"], ["rgbG", "green"], ["rgbB", "blue"]]) {
    $(id).addEventListener("input", (e) => {
      state.config[ch] = Math.max(0, Math.min(255, Number(e.target.value) || 0));
      state.config.multiColor = 0;
      markDirty("light");
      $("colorPicker").value = rgbToHex(state.config.red, state.config.green, state.config.blue);
      $("lightMultiColor").checked = false;
      renderKeyboard();
    });
  }
  $("customGroupSelect").addEventListener("change", (e) => { state.config.customGroup = Number(e.target.value); markDirty("customRgb"); });
  $("btnFillAllRgb").addEventListener("click", () => {
    state.config.ledModeHw = 20;
    markDirty("customRgb");
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
      state.perKeyColors[i] = { r: state.config.red, g: state.config.green, b: state.config.blue };
    }
    syncConfigControls();
    renderKeyboard();
  });
  $("btnClearAllRgb").addEventListener("click", () => {
    state.config.ledModeHw = 20;
    markDirty("customRgb");
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) state.perKeyColors[i] = { r: 0, g: 0, b: 0 };
    syncConfigControls();
    renderKeyboard();
  });

  // Per-Key RGB Quick Zones (WASD / Arrows / F-Row / Modifiers / Alphas)
  const PERKEY_ZONES = {
    wasd: [44, 64, 65, 66],
    arrows: [96, 113, 114, 115],
    frow: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    mods: [...MOD_UI_KEYS, ...ACCENT_UI_KEYS],
    alphas: NT75_LAYOUT.filter((k) => k.row >= 1 && k.row <= 4 && !MOD_UI_KEYS.has(k.uiIndex) && !ACCENT_UI_KEYS.has(k.uiIndex) && k.x < 14).map((k) => k.uiIndex),
  };
  document.querySelectorAll("[data-rgb-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const zone = PERKEY_ZONES[btn.dataset.rgbZone];
      if (!zone) return;
      state.config.ledModeHw = 20;
      markDirty("customRgb");
      for (const uiIdx of zone) {
        state.perKeyColors[uiIdx] = { r: state.config.red, g: state.config.green, b: state.config.blue };
      }
      syncConfigControls();
      renderRgbPreviewFrame(performance.now());
    });
  });

  // Per-Key RGB 2-Color Gradient Generator
  const btnApplyGrad = $("btnApplyPerKeyGrad");
  if (btnApplyGrad) {
    btnApplyGrad.addEventListener("click", () => {
      const cA = hexToRgbObj($("perKeyGradA").value || "#ff2e63");
      const cB = hexToRgbObj($("perKeyGradB").value || "#08d9d6");
      const dir = $("perKeyGradDir").value || "horizontal";
      state.config.ledModeHw = 20;
      markDirty("customRgb");
      for (const k of NT75_LAYOUT) {
        const nx = Math.max(0, Math.min(1, (k.x + k.w * 0.5) / 16.25));
        const ny = Math.max(0, Math.min(1, k.row / 5));
        let tVal = nx;
        if (dir === "vertical") tVal = ny;
        else if (dir === "diagonal") tVal = Math.max(0, Math.min(1, (nx + ny) * 0.5));
        else if (dir === "radial") {
          const dx = (nx - 0.5) * 2;
          const dy = (ny - 0.5) * 2;
          tVal = Math.max(0, Math.min(1, Math.hypot(dx, dy) / 1.15));
        }
        state.perKeyColors[k.uiIndex] = {
          r: Math.round(cA.r + (cB.r - cA.r) * tVal),
          g: Math.round(cA.g + (cB.g - cA.g) * tVal),
          b: Math.round(cA.b + (cB.b - cA.b) * tVal),
        };
      }
      syncConfigControls();
      renderRgbPreviewFrame(performance.now());
    });
  }

  // Layer OSD Settings & Interactive Preview Buttons
  const osdChk = $("osdEnabledChk");
  if (osdChk) {
    osdChk.checked = layerOsdEnabled;
    osdChk.addEventListener("change", () => {
      layerOsdEnabled = osdChk.checked;
      try { localStorage.setItem("nt75_layer_osd", layerOsdEnabled ? "1" : "0"); } catch (_) {}
    });
  }
  document.querySelectorAll("[data-osd-preview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showLayerOsd(Number(btn.dataset.osdPreview), true);
    });
  });

  // Save Mode selector (Manual vs Auto-Save on Window Unfocus / Blur)
  const applySaveModeUI = () => {
    document.body.classList.toggle("auto-save-mode", saveMode === "auto_blur");
  };
  applySaveModeUI();
  const saveModeSel = $("saveModeSelect");
  if (saveModeSel) {
    saveModeSel.value = saveMode;
    saveModeSel.addEventListener("change", () => {
      saveMode = saveModeSel.value === "auto_blur" ? "auto_blur" : "manual";
      try { localStorage.setItem("nt75_save_mode", saveMode); } catch (_) {}
      applySaveModeUI();
    });
  }

  $("btnApplyLight").addEventListener("click", async () => {
    if (f75Dev.connected) {
      try {
        await f75Dev.writeLedConfig(state.config);
        saveF75LocalProfile();
        dirtyFlags.light = false;
        showToast(t("msgSavedLight"));
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    if (musicEngine.running && state.config.ledModeHw !== 29) await stopMusicMode(false);
    if (liveFxEngine.running) await stopLiveFxMode(false);
    if (slideEngine.running) await stopSlideStudioMode(false);
    try {
      await dev.writeConfig(state.config);
      dirtyFlags.light = false;
      showToast(t("msgSavedLight"));
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnFlashCustomRgb").addEventListener("click", async () => {
    if (f75Dev.connected) {
      try {
        state.config.ledModeHw = 20;
        syncConfigControls();
        await f75Dev.writeCustomRgb(state.perKeyColors, state.config);
        await f75Dev.writeLedConfig(state.config);
        saveF75LocalProfile();
        dirtyFlags.customRgb = false;
        dirtyFlags.light = false;
        showToast(t("msgSavedCustomRgb"));
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    if (musicEngine.running) await stopMusicMode(false);
    if (liveFxEngine.running) await stopLiveFxMode(false);
    if (slideEngine.running) await stopSlideStudioMode(false);
    try {
      state.config.ledModeHw = 20;
      syncConfigControls();
      await dev.writeCustomRgb(state.perKeyColors, state.config.customGroup || 0);
      await dev.writeConfig(state.config);
      dirtyFlags.customRgb = false;
      dirtyFlags.light = false;
      showToast(t("msgSavedCustomRgb"));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Underglow / Side LED (0x1A mode 0..6, 0x1B brightness 0..4) controls
  $("sideLedMode").addEventListener("change", (e) => {
    state.sideLed.mode = Math.max(0, Math.min(6, Number(e.target.value) || 0));
    markDirty("sideLed");
    applySideLedPreview();
  });
  $("sideLedBrightness").addEventListener("input", (e) => {
    state.sideLed.brightness = Math.max(0, Math.min(3, Number(e.target.value) || 0));
    markDirty("sideLed");
    $("sideLedBrightnessVal").textContent = `${state.sideLed.brightness} / 3`;
    applySideLedPreview();
  });
  $("btnApplySideLed").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    if (musicEngine.running) await stopMusicMode(false);
    if (liveFxEngine.running) await stopLiveFxMode(false);
    if (slideEngine.running) await stopSlideStudioMode(false);
    try {
      await dev.writeSideLed(state.sideLed, state.profileIndex);
      dirtyFlags.sideLed = false;
      showToast(t("msgSavedSideLed"));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Music Reactive LED controls
  $("btnMusicSystem").addEventListener("click", () => startMusicMode("system"));
  $("btnMusicMic").addEventListener("click", () => startMusicMode("mic"));
  $("btnMusicDemo").addEventListener("click", () => startMusicMode("demo"));
  $("btnMusicStop").addEventListener("click", () => stopMusicMode(true));

  $("musicStyleSelect").addEventListener("change", (e) => {
    musicEngine.style = e.target.value;
    if (e.target.value === "finger_cols") {
      musicEngine.palette = "fingers";
      $("musicPaletteSelect").value = "fingers";
    }
  });
  $("musicPaletteSelect").addEventListener("change", (e) => {
    musicEngine.palette = e.target.value;
  });
  $("musicFgColor").addEventListener("input", (e) => {
    musicEngine.fgColor = hexToRgbObj(e.target.value);
    musicEngine.palette = "custom";
    $("musicPaletteSelect").value = "custom";
  });
  $("musicBgColor").addEventListener("input", (e) => {
    musicEngine.bgColor = hexToRgbObj(e.target.value);
    musicEngine.bgOff = false;
    $("musicBgOff").checked = false;
  });
  $("musicBgOff").addEventListener("change", (e) => {
    musicEngine.bgOff = e.target.checked;
  });
  const gainInp = $("musicGain");
  if (gainInp) {
    try {
      const savedGain = parseFloat(localStorage.getItem("nt75_music_gain"));
      if (Number.isFinite(savedGain)) {
        const clamped = Math.max(0, Math.min(2.0, Math.round(savedGain * 10) / 10));
        musicEngine.gain = clamped;
        gainInp.value = clamped.toFixed(1);
        $("musicGainVal").textContent = `${clamped.toFixed(1)}x`;
      }
    } catch (_) {}
    gainInp.addEventListener("input", (e) => {
      const v = Math.max(0, Math.min(2.0, Math.round(Number(e.target.value) * 10) / 10));
      musicEngine.gain = v;
      $("musicGainVal").textContent = `${v.toFixed(1)}x`;
      try { localStorage.setItem("nt75_music_gain", v.toFixed(1)); } catch (_) {}
    });
  }
  $("musicSensitivity").addEventListener("input", (e) => {
    const v = Number(e.target.value);
    musicEngine.sensitivity = v;
    $("musicSensitivityVal").textContent = `${v.toFixed(1)}x`;
  });
  $("musicSmoothing").addEventListener("input", (e) => {
    const v = Number(e.target.value);
    musicEngine.smoothing = v / 100;
    $("musicSmoothingVal").textContent = `${v}%`;
  });
  $("musicFpsSelect").addEventListener("change", (e) => {
    musicEngine.setTargetFps(Number(e.target.value));
  });
  $("musicDemoSound").addEventListener("change", (e) => {
    musicEngine.setDemoAudible(e.target.checked);
  });

  // Custom Live FX controls (CMD 0x12 RAM streaming)
  if ($("btnLiveFxStart")) {
    $("btnLiveFxStart").addEventListener("click", () => startLiveFxMode());
  }
  if ($("btnLiveFxStop")) {
    $("btnLiveFxStop").addEventListener("click", () => stopLiveFxMode(true));
  }
  if ($("btnLiveFxSave")) {
    $("btnLiveFxSave").addEventListener("click", () => saveLiveFxSettings());
  }
  if ($("liveFxEffectSelect")) {
    $("liveFxEffectSelect").addEventListener("change", (e) => {
      liveFxEngine.effect = e.target.value;
    });
  }
  if ($("liveFxSpeed")) {
    $("liveFxSpeed").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      liveFxEngine.speed = v;
      $("liveFxSpeedVal").textContent = `${v.toFixed(1)}x`;
    });
  }
  if ($("liveFxBrightness")) {
    $("liveFxBrightness").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      liveFxEngine.brightness = Math.max(0.1, Math.min(1.0, v / 100));
      $("liveFxBrightnessVal").textContent = `${v}%`;
    });
  }
  if ($("liveFxCustomColors")) {
    $("liveFxCustomColors").addEventListener("change", (e) => {
      liveFxEngine.useCustomColors = e.target.checked;
    });
  }
  if ($("liveFxColorA")) {
    $("liveFxColorA").addEventListener("input", (e) => {
      liveFxEngine.colorA = hexToRgbObj(e.target.value);
      liveFxEngine.useCustomColors = true;
      if ($("liveFxCustomColors")) $("liveFxCustomColors").checked = true;
    });
  }
  if ($("liveFxColorB")) {
    $("liveFxColorB").addEventListener("input", (e) => {
      liveFxEngine.colorB = hexToRgbObj(e.target.value);
      liveFxEngine.useCustomColors = true;
      if ($("liveFxCustomColors")) $("liveFxCustomColors").checked = true;
    });
  }
  if ($("liveFxFpsSelect")) {
    $("liveFxFpsSelect").addEventListener("change", (e) => {
      liveFxEngine.setTargetFps(Number(e.target.value));
    });
  }

  // Multi-Layer Live FX Studio controls (up to 8 stacked layers)
  if ($("btnLiveFxModeSingle")) {
    $("btnLiveFxModeSingle").addEventListener("click", () => setLiveFxMode("single"));
  }
  if ($("btnLiveFxModeLayers")) {
    $("btnLiveFxModeLayers").addEventListener("click", () => setLiveFxMode("layers"));
  }
  document.querySelectorAll("[data-fx-preset]").forEach((btn) => {
    btn.addEventListener("click", () => applyLiveFxPreset(btn.dataset.fxPreset));
  });
  if ($("btnLiveFxAddLayer")) {
    $("btnLiveFxAddLayer").addEventListener("click", () => {
      if (liveFxEngine.layers.length >= LIVE_FX_MAX_LAYERS) return;
      const newLayer = createLiveFxLayer({
        name: `Layer ${liveFxEngine.layers.length + 1}`,
        effect: "sparkle",
        blend: "add",
        opacity: 0.85,
        speed: 1.0,
        zone: "all",
      });
      liveFxEngine.layers.push(newLayer);
      selectedLiveFxLayerIdx = liveFxEngine.layers.length - 1;
      liveFxPickingKeys = false;
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
  }
  if ($("btnLiveFxDeleteLayer")) {
    $("btnLiveFxDeleteLayer").addEventListener("click", () => {
      if (liveFxEngine.layers.length <= 1) return;
      liveFxEngine.layers.splice(selectedLiveFxLayerIdx, 1);
      selectedLiveFxLayerIdx = Math.min(selectedLiveFxLayerIdx, liveFxEngine.layers.length - 1);
      liveFxPickingKeys = false;
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
  }
  if ($("liveFxLayerCatTabs")) {
    $("liveFxLayerCatTabs").querySelectorAll("button[data-fx-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.fxCat || "basic";
        populateLiveFxLayerEffectOptions(cat);
        const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
        const firstInCat = LIVE_FX_LAYER_EFFECTS.find((f) => f.category === cat);
        if (layer && firstInCat && !LIVE_FX_LAYER_EFFECTS.some((f) => f.category === cat && f.id === layer.effect)) {
          layer.effect = firstInCat.id;
          if ($("liveFxLayerEffect")) $("liveFxLayerEffect").value = layer.effect;
          renderLiveFxLayerList();
          renderLiveFxLayerEditor();
        }
      });
    });
  }
  if ($("liveFxLayerEffect")) {
    $("liveFxLayerEffect").addEventListener("change", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.effect = e.target.value;
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
    });
  }
  if ($("liveFxLayerBlend")) {
    $("liveFxLayerBlend").addEventListener("change", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.blend = e.target.value;
      renderLiveFxLayerList();
    });
  }
  if ($("liveFxLayerZone")) {
    $("liveFxLayerZone").addEventListener("change", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.zone = e.target.value;
      if (layer.zone !== "custom") liveFxPickingKeys = false;
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
  }
  if ($("btnLiveFxPickKeys")) {
    $("btnLiveFxPickKeys").addEventListener("click", () => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer || layer.zone !== "custom") return;
      liveFxPickingKeys = !liveFxPickingKeys;
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
  }
  if ($("btnLiveFxClearKeys")) {
    $("btnLiveFxClearKeys").addEventListener("click", () => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.customKeys = [];
      renderLiveFxLayerList();
      renderLiveFxLayerEditor();
      renderLiveFxMaskHighlights();
    });
  }
  if ($("liveFxLayerOpacity")) {
    $("liveFxLayerOpacity").addEventListener("input", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      const pct = Math.max(0, Math.min(100, Number(e.target.value)));
      layer.opacity = pct / 100;
      if ($("liveFxLayerOpacityVal")) $("liveFxLayerOpacityVal").textContent = `${pct}%`;
      renderLiveFxLayerList();
    });
  }
  if ($("liveFxLayerSpeed")) {
    $("liveFxLayerSpeed").addEventListener("input", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      const sp = Math.max(0.2, Math.min(3.0, Number(e.target.value)));
      layer.speed = sp;
      if ($("liveFxLayerSpeedVal")) $("liveFxLayerSpeedVal").textContent = `${sp.toFixed(1)}x`;
    });
  }
  if ($("liveFxLayerCustomColor")) {
    $("liveFxLayerCustomColor").addEventListener("change", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.useCustomColors = e.target.checked;
    });
  }
  if ($("liveFxLayerColorA")) {
    $("liveFxLayerColorA").addEventListener("input", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.colorA = hexToRgbObj(e.target.value);
      layer.useCustomColors = true;
      if ($("liveFxLayerCustomColor")) $("liveFxLayerCustomColor").checked = true;
    });
  }
  if ($("liveFxLayerColorB")) {
    $("liveFxLayerColorB").addEventListener("input", (e) => {
      const layer = liveFxEngine.layers[selectedLiveFxLayerIdx];
      if (!layer) return;
      layer.colorB = hexToRgbObj(e.target.value);
      layer.useCustomColors = true;
      if ($("liveFxLayerCustomColor")) $("liveFxLayerCustomColor").checked = true;
    });
  }

  // Custom Slide Animation controls (CMD 0x12 RAM streaming)
  if ($("btnSlidePlay")) $("btnSlidePlay").addEventListener("click", () => startSlideStudioMode(false));
  if ($("btnSlideStopFull")) $("btnSlideStopFull").addEventListener("click", () => stopSlideStudioMode(true));
  if ($("btnSlidePreviewOne")) $("btnSlidePreviewOne").addEventListener("click", () => startSlideStudioMode(true));
  if ($("btnSlideStopOne")) $("btnSlideStopOne").addEventListener("click", () => stopSlideStudioMode(true));
  if ($("btnSlideRename")) $("btnSlideRename").addEventListener("click", () => startInlineSlideRename(selectedSlideIdx));
  if ($("btnSlideSaveApp")) $("btnSlideSaveApp").addEventListener("click", () => saveSlideStudioSettings());
  if ($("btnSlideNewBlank")) {
    $("btnSlideNewBlank").addEventListener("click", () => {
      activeSlideTemplateId = "";
      slideEngine.slides = [createBlankSlide("Slide 1")];
      selectedSlideIdx = 0;
      slideEngine.playIndex = 0;
      slideEngine.slideElapsedMs = 0;
      renderSlideStudioControls();
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
      showToast(t("msgSlidesBlankCreated"));
    });
  }
  if ($("btnSlideExport")) {
    $("btnSlideExport").addEventListener("click", () => {
      const payload = { version: 1, brightness: slideEngine.brightness, targetFps: slideEngine.targetFps, slides: slideEngine.slides };
      downloadTextFile("nt75_custom_slides.json", JSON.stringify(payload, null, 2), "application/json");
      showToast(t("msgExported"));
    });
  }
  if ($("btnSlideImport") && $("fileSlideImport")) {
    $("btnSlideImport").addEventListener("click", () => $("fileSlideImport").click());
    $("fileSlideImport").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || !Array.isArray(parsed.slides) || !parsed.slides.length) {
          throw new Error("Tệp JSON không có danh sách slides hợp lệ.");
        }
        slideEngine.slides = parsed.slides.slice(0, 32).map((s, idx) => sanitizeSlide(s, `Slide ${idx + 1}`));
        selectedSlideIdx = 0;
        renderSlideListStrip();
        syncSelectedSlideEditor();
        if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
        showToast(t("msgSlidesImported"));
      } catch (err) {
        showToast(err.message, true);
      }
      e.target.value = "";
    });
  }
  if ($("btnSlideAdd")) {
    $("btnSlideAdd").addEventListener("click", () => {
      if (slideEngine.slides.length >= 32) return;
      slideEngine.slides.push(createBlankSlide(`Slide ${slideEngine.slides.length + 1}`));
      selectedSlideIdx = slideEngine.slides.length - 1;
      renderSlideListStrip();
      syncSelectedSlideEditor();
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  }
  if ($("btnSlideDup")) {
    $("btnSlideDup").addEventListener("click", () => {
      if (slideEngine.slides.length >= 32 || !slideEngine.slides[selectedSlideIdx]) return;
      const src = slideEngine.slides[selectedSlideIdx];
      const copy = { ...src, name: `${src.name} (Copy)`, colors: cloneSlideColors(src.colors) };
      slideEngine.slides.splice(selectedSlideIdx + 1, 0, copy);
      selectedSlideIdx++;
      renderSlideListStrip();
      syncSelectedSlideEditor();
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  }
  if ($("btnSlideMoveLeft")) {
    $("btnSlideMoveLeft").addEventListener("click", () => {
      if (selectedSlideIdx <= 0) return;
      const arr = slideEngine.slides;
      [arr[selectedSlideIdx - 1], arr[selectedSlideIdx]] = [arr[selectedSlideIdx], arr[selectedSlideIdx - 1]];
      selectedSlideIdx--;
      renderSlideListStrip();
    });
  }
  if ($("btnSlideMoveRight")) {
    $("btnSlideMoveRight").addEventListener("click", () => {
      if (selectedSlideIdx >= slideEngine.slides.length - 1) return;
      const arr = slideEngine.slides;
      [arr[selectedSlideIdx + 1], arr[selectedSlideIdx]] = [arr[selectedSlideIdx], arr[selectedSlideIdx + 1]];
      selectedSlideIdx++;
      renderSlideListStrip();
    });
  }
  if ($("btnSlideDelete")) {
    $("btnSlideDelete").addEventListener("click", () => {
      if (slideEngine.slides.length <= 1) return;
      slideEngine.slides.splice(selectedSlideIdx, 1);
      selectedSlideIdx = Math.max(0, selectedSlideIdx - 1);
      renderSlideListStrip();
      syncSelectedSlideEditor();
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  }
  if ($("slideBrushColor")) {
    $("slideBrushColor").addEventListener("input", (e) => {
      slideBrushRgb = hexToRgbObj(e.target.value);
      recordSlideRecentColor(e.target.value);
    });
  }
  if ($("btnSlideFillAll")) {
    $("btnSlideFillAll").addEventListener("click", () => {
      const sl = slideEngine.slides[selectedSlideIdx];
      if (!sl) return;
      sl.colors = makeSolidSlideColors(slideBrushRgb);
      recordSlideRecentColor(rgbToHex(slideBrushRgb.r, slideBrushRgb.g, slideBrushRgb.b));
      syncFxPreviewConfig(false);
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  }
  if ($("btnSlideClearAll")) {
    $("btnSlideClearAll").addEventListener("click", () => {
      const sl = slideEngine.slides[selectedSlideIdx];
      if (!sl) return;
      sl.colors = makeSolidSlideColors({ r: 0, g: 0, b: 0 });
      syncFxPreviewConfig(false);
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  }
  document.querySelectorAll("[data-slide-mask]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sl = slideEngine.slides[selectedSlideIdx];
      const mask = SLIDE_MASKS[btn.dataset.slideMask];
      if (!sl || !mask) return;
      sl.colors = makeMaskSlideColors(mask, slideBrushRgb);
      recordSlideRecentColor(rgbToHex(slideBrushRgb.r, slideBrushRgb.g, slideBrushRgb.b));
      syncFxPreviewConfig(false);
      if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
    });
  });
  if ($("slideTransSelect")) {
    $("slideTransSelect").addEventListener("change", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) slideEngine.slides[selectedSlideIdx].transition = e.target.value;
    });
  }
  if ($("slideTransMs")) {
    $("slideTransMs").addEventListener("input", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].transitionMs = Math.max(0, Math.min(10000, Number(e.target.value) || 0));
        syncTransPreviewConfig(true);
      }
    });
  }
  if ($("slideBgOff")) {
    $("slideBgOff").addEventListener("change", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].bgOff = e.target.checked;
        if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
      }
    });
  }
  if ($("slideBgColor")) {
    $("slideBgColor").addEventListener("input", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].bgColor = e.target.value;
        slideEngine.slides[selectedSlideIdx].bgOff = false;
        if ($("slideBgOff")) $("slideBgOff").checked = false;
        if (!isLiveRgbActive()) renderRgbPreviewFrame(performance.now());
      }
    });
  }
  if ($("slideUseEdge")) {
    $("slideUseEdge").addEventListener("change", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].useEdgeColor = e.target.checked;
        syncTransPreviewConfig(true);
      }
    });
  }
  if ($("slideEdgeColor")) {
    $("slideEdgeColor").addEventListener("input", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].edgeColor = e.target.value;
        slideEngine.slides[selectedSlideIdx].useEdgeColor = true;
        if ($("slideUseEdge")) $("slideUseEdge").checked = true;
        syncTransPreviewConfig(true);
      }
    });
  }
  if ($("slideFxSelect")) {
    $("slideFxSelect").addEventListener("change", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) slideEngine.slides[selectedSlideIdx].effect = e.target.value;
    });
  }
  if ($("slideHoldMs")) {
    $("slideHoldMs").addEventListener("input", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].holdMs = Math.max(100, Math.min(20000, Number(e.target.value) || 1000));
        syncFxPreviewConfig(false);
      }
    });
  }
  if ($("slideFxColor")) {
    $("slideFxColor").addEventListener("input", (e) => {
      if (slideEngine.slides[selectedSlideIdx]) {
        slideEngine.slides[selectedSlideIdx].effectColor = e.target.value;
        recordSlideRecentColor(e.target.value);
        syncFxPreviewConfig(true);
      }
    });
  }
  if ($("slideBrightness")) {
    $("slideBrightness").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      slideEngine.brightness = Math.max(0.1, Math.min(1.0, v / 100));
      if ($("slideBrightnessVal")) $("slideBrightnessVal").textContent = `${v}%`;
    });
  }
  if ($("slideFpsSelect")) {
    $("slideFpsSelect").addEventListener("change", (e) => {
      slideEngine.setTargetFps(Number(e.target.value));
    });
  }

  // Tester controls
  $("testerThreshold").addEventListener("input", (e) => {
    testerState.thresholdMs = Number(e.target.value);
    $("testerThresholdVal").textContent = `${testerState.thresholdMs} ms`;
  });
  $("testerLockKeys").addEventListener("change", (e) => {
    testerState.lockKeys = e.target.checked;
    syncDesktopRawKeyMode();
  });
  $("testerSoundEnabled").addEventListener("change", (e) => {
    testerState.soundEnabled = e.target.checked;
  });
  $("btnTesterReset").addEventListener("click", () => resetKeyTester());

  // System sidebar & controls
  // Hidden Debug Mode Easter Egg: click NT75 Logo 10 times to unlock Matrix & HID Log
  const brandLogo = $("brandLogo");
  const diagTabBtn = $("btnSysDiagTab");
  let debugModeEnabled = false;
  try {
    debugModeEnabled = sessionStorage.getItem("nt75_debug_mode") === "1";
  } catch (_) {}
  if (diagTabBtn) diagTabBtn.style.display = debugModeEnabled ? "" : "none";

  if (brandLogo) {
    let logoClicks = 0;
    let logoClickTimer = null;
    brandLogo.addEventListener("click", () => {
      logoClicks += 1;
      if (logoClickTimer) clearTimeout(logoClickTimer);
      logoClickTimer = setTimeout(() => { logoClicks = 0; }, 2500);

      if (logoClicks >= 10) {
        logoClicks = 0;
        clearTimeout(logoClickTimer);
        debugModeEnabled = !debugModeEnabled;
        try { sessionStorage.setItem("nt75_debug_mode", debugModeEnabled ? "1" : "0"); } catch (_) {}
        if (diagTabBtn) diagTabBtn.style.display = debugModeEnabled ? "" : "none";
        if (!debugModeEnabled && state.activeSysSub === "diag") {
          setSysSub("hw");
        }
        showToast(debugModeEnabled ? t("msgDebugEnabled") : t("msgDebugDisabled"));
      } else if (!debugModeEnabled && logoClicks >= 7) {
        const left = 10 - logoClicks;
        showToast(t("msgDebugStepsLeft").replace("{n}", String(left)));
      }
    });
  }

  $("sysSubTabs").querySelectorAll(".sidebar-item").forEach((btn) => {
    btn.addEventListener("click", () => switchSysSubTab(btn.dataset.sub));
  });
  $("sysPollingRate").addEventListener("change", (e) => { state.config.pollingRate = Number(e.target.value); });
  $("btnApplySystem").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeSystemFlags(state.config);
      showToast(t("msgSavedSystem"));
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnReadMacroFlash").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.readMacrosRaw(112);
      showToast("Đã đọc vùng Macro Flash (xem Log HID)");
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnClearLog").addEventListener("click", () => { hidLogEl.innerHTML = ""; });

  // Global Save / Import / Export / Reset
  $("btnSaveAll").addEventListener("click", async () => {
    if (f75Dev.connected) {
      try {
        await flashF75ChangedLayers();
        if (state.macros.some((m) => m.events && m.events.length > 0)) {
          await f75Dev.writeMacros(state.macros);
        }
        if (state.config.ledModeHw === 20) {
          await f75Dev.writeCustomRgb(state.perKeyColors, state.config);
        }
        await f75Dev.writeLedConfig(state.config);
        saveF75LocalProfile();
        dirtyFlags.light = false;
        dirtyFlags.customRgb = false;
        snapshotSavedKeymap();
        renderKeyboard();
        showToast(t("msgSavedAll"));
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    const hasKeymap = countUnsavedKeys() > 0;
    const hasMacros = hasUnsavedMacros();
    const hasCustom = dirtyFlags.customRgb;
    const hasLight = dirtyFlags.light;
    const hasSide = dirtyFlags.sideLed;

    if (!hasKeymap && !hasMacros && !hasCustom && !hasLight && !hasSide) {
      showToast(t("msgNothingToSave"));
      return;
    }

    if (musicEngine.running) await stopMusicMode(false);
    if (liveFxEngine.running) await stopLiveFxMode(false);
    if (slideEngine.running) await stopSlideStudioMode(false);

    try {
      if (hasKeymap) {
        await dev.writeAllLayers(buildAllHwLayersForFlash());
        snapshotSavedKeymap();
      }
      if (hasMacros) {
        for (const m of state.macros) {
          if (Array.isArray(m.actions)) {
            m.events = compileMacroActionsToEvents(m.actions);
          }
        }
        await dev.writeMacros(state.macros);
        snapshotSavedMacros();
      }
      if (hasCustom) {
        state.config.ledModeHw = 20;
        syncConfigControls();
        await dev.writeCustomRgb(state.perKeyColors, state.config.customGroup || 0);
        await dev.writeConfig(state.config);
        dirtyFlags.customRgb = false;
        dirtyFlags.light = false;
      } else if (hasLight) {
        await dev.writeConfig(state.config);
        dirtyFlags.light = false;
      }
      if (hasSide) {
        await dev.writeSideLed(state.sideLed, state.profileIndex);
        dirtyFlags.sideLed = false;
      }
      renderKeyboard();
      showToast(t("msgSavedAll"));
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnExportJson").addEventListener("click", exportProfileJson);
  $("btnImportJson").addEventListener("click", () => $("fileImportJson").click());
  $("fileImportJson").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      importProfileJson(await file.text());
    } catch (err) {
      showToast(err.message, true);
    }
    e.target.value = "";
  });
  $("btnResetAll").addEventListener("click", async () => {
    if (!confirm(t("msgResetConfirm"))) return;
    initDefaults();
    state.config = {
      ...state.config,
      ledModeHw: 4,
      brightness: 4,
      speed: 2,
      direction: 0,
      multiColor: 1,
      winLock: false,
      wasdSwap: false,
      key6Mode: false,
      pollingRate: 0,
    };
    syncConfigControls();
    renderMacroEditor();
    renderKeyboard();
    renderSelectedKeyPanel();
    if (dev.connected) {
      try {
        await dev.writeAllLayers(buildAllHwLayersForFlash());
        await dev.writeConfig(state.config);
      } catch (err) {
        showToast(err.message, true);
        return;
      }
    }
    showToast(t("msgResetDone"));
  });
}

// Live TG0 / TG1 / TG2 (F16 / F17 / F18) hardware Layer switcher via 1-byte CMD 0x06
const TG_CODE_TO_LAYER = { F16: 0, F17: 1, F18: 2 };
let activeHwLayer = 0;
let tgSwitchBusy = false;
let lastTgSwitchMs = 0;
let pendingDomTgLayer = null;

async function handleTgLayerSwitch(targetLayer) {
  // Strict cooldown + in-flight lock prevents duplicate triggers from hammering 8051 Flash 0xA040
  const now = performance.now();
  if (tgSwitchBusy || now - lastTgSwitchMs < 420) return;
  lastTgSwitchMs = now;
  tgSwitchBusy = true;

  const nextLayer = targetLayer === 0 ? 0 : activeHwLayer === targetLayer ? 0 : targetLayer;
  activeHwLayer = nextLayer;
  setActiveLayer(nextLayer);
  showLayerOsd(nextLayer, false);
  try {
    if (dev.connected) {
      dev.log("SYS", `TG${targetLayer} → Layer ${nextLayer}`);
      await dev.setActiveHardwareLayer(nextLayer, false);
    }
  } catch (err) {
    dev.log("SYS", `TG switch error: ${err.message}`);
  } finally {
    lastTgSwitchMs = performance.now();
    tgSwitchBusy = false;
  }
}

// In Browser WebHID (non-Electron), trigger TG switch on physical KeyUp so user's finger
// has already released the TG key before CMD 0x06 reloads the 8051 keymap matrix.
window.addEventListener("keydown", (e) => {
  if (window.nt75Desktop && window.nt75Desktop.isElectron) return;
  const targetLayer = TG_CODE_TO_LAYER[e.code];
  if (targetLayer === undefined) return;
  const tag = e.target && e.target.id;
  if (tag === "keyCaptureInput" || tag === "macroKeyCapture") return;
  e.preventDefault();
  if (!e.repeat) pendingDomTgLayer = targetLayer;
}, true);

window.addEventListener("keyup", async (e) => {
  if (window.nt75Desktop && window.nt75Desktop.isElectron) return;
  const targetLayer = TG_CODE_TO_LAYER[e.code];
  if (targetLayer === undefined) return;
  const tag = e.target && e.target.id;
  if (tag === "keyCaptureInput" || tag === "macroKeyCapture") return;
  e.preventDefault();
  if (pendingDomTgLayer === targetLayer) {
    pendingDomTgLayer = null;
    await handleTgLayerSwitch(targetLayer);
  }
}, true);

// In Electron Desktop App, main process delivers authoritative TG0/TG1/TG2 switches
// (Linux: direct /dev/hidraw physical KeyUp edge; Windows/macOS: debounced globalShortcut)
if (window.nt75Desktop && typeof window.nt75Desktop.onGlobalTg === "function") {
  window.nt75Desktop.onGlobalTg((targetLayer) => {
    handleTgLayerSwitch(targetLayer);
  });
}

/* ==================== KEY TESTER & SWITCH CHATTER DETECTOR ==================== */
const DOM_CODE_TO_UI = {
  Escape: 0, F1: 1, F2: 2, F3: 3, F4: 4, F5: 5, F6: 6, F7: 7, F8: 8, F9: 9, F10: 10, F11: 11, F12: 12, PrintScreen: 13,
  Backquote: 21, Digit1: 22, Digit2: 23, Digit3: 24, Digit4: 25, Digit5: 26, Digit6: 27, Digit7: 28, Digit8: 29, Digit9: 30, Digit0: 31, Minus: 32, Equal: 33, Backspace: 34, Delete: 56,
  Tab: 42, KeyQ: 43, KeyW: 44, KeyE: 45, KeyR: 46, KeyT: 47, KeyY: 48, KeyU: 49, KeyI: 50, KeyO: 51, KeyP: 52, BracketLeft: 53, BracketRight: 54, Backslash: 55, PageUp: 37,
  CapsLock: 63, KeyA: 64, KeyS: 65, KeyD: 66, KeyF: 67, KeyG: 68, KeyH: 69, KeyJ: 70, KeyK: 71, KeyL: 72, Semicolon: 73, Quote: 74, Enter: 75, PageDown: 58,
  ShiftLeft: 84, KeyZ: 85, KeyX: 86, KeyC: 87, KeyV: 88, KeyB: 89, KeyN: 90, KeyM: 91, Comma: 92, Period: 93, Slash: 94, ShiftRight: 95, ArrowUp: 96, End: 57,
  ControlLeft: 105, MetaLeft: 106, AltLeft: 107, Space: 108, AltRight: 109, ControlRight: 112, ArrowLeft: 113, ArrowDown: 114, ArrowRight: 115,
};

const testerState = {
  thresholdMs: 80,
  lockKeys: true,
  soundEnabled: true,
  audioCtx: null,
  tested: new Set(),
  pressedUi: new Set(),
  chatterUi: new Set(),
  keyStats: new Map(), // e.code -> { label, uiIndex, presses, lastDown, lastUp, chatterCount, minGapMs }
  history: [],
  totalPresses: 0,
  minGapMs: null,
};

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

function playTesterKeySound(isChatter = false, code = "") {
  if (!testerState.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!testerState.audioCtx || testerState.audioCtx.state === "closed") {
      testerState.audioCtx = new AudioCtx();
    }
    const ctx = testerState.audioCtx;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;

    if (isChatter) {
      // Unmistakable fun cartoon double-bonk warning for switch chatter / double-click
      const freqs = [
        [940, 420, 0],
        [780, 290, 0.065],
      ];
      for (const [f0, f1, off] of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f0, now + off);
        osc.frequency.exponentialRampToValueAtTime(f1, now + off + 0.06);
        gain.gain.setValueAtTime(0.14, now + off);
        gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.075);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.08);
      }
      return;
    }

    // Playful marimba/bubble pop pitched along a C-major pentatonic scale across the keyboard
    const fullKey = FULL_108_BY_CODE.get(code);
    let noteHz = 659.25;
    if (code === "Space") {
      noteHz = 261.63; // Warm low thock-pop for Spacebar
    } else if (code === "Backspace" || code === "Delete") {
      noteHz = 392.0; // Quick descending bloop
    } else if (fullKey) {
      const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Math.floor((fullKey.x / 22.5) * PENTATONIC_HZ.length)));
      noteHz = PENTATONIC_HZ[idx];
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    if (code === "Backspace" || code === "Delete") {
      osc.frequency.setValueAtTime(noteHz * 1.18, now);
      osc.frequency.exponentialRampToValueAtTime(noteHz * 0.72, now + 0.065);
    } else {
      osc.frequency.setValueAtTime(noteHz * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(noteHz, now + 0.015);
      osc.frequency.exponentialRampToValueAtTime(noteHz * 1.04, now + 0.075);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    // Extra cheerful harmonic ding on Enter / NumpadEnter
    if (code === "Enter" || code === "NumpadEnter") {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(noteHz * 1.5, now + 0.02);
      gain2.gain.setValueAtTime(0.11, now + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.02);
      osc2.stop(now + 0.15);
    }
  } catch (_) {}
}

function resetKeyTester() {
  testerState.tested.clear();
  testerState.pressedUi.clear();
  testerState.chatterUi.clear();
  testerState.keyStats.clear();
  testerState.history = [];
  testerState.totalPresses = 0;
  testerState.minGapMs = null;
  renderKeyTesterUI();
  renderKeyboard();
}

function renderKeyTesterUI(newHistoryItem = null) {
  $("testerTestedCount").textContent = `${testerState.tested.size} / ${FULL_108_LAYOUT.length}`;
  $("testerTotalPresses").textContent = String(testerState.totalPresses);

  const chatterEntries = [...testerState.keyStats.values()].filter((s) => s.chatterCount > 0);
  const chatterEl = $("testerChatterCount");
  chatterEl.textContent = String(chatterEntries.length);
  chatterEl.style.color = chatterEntries.length > 0 ? "#ef4444" : "var(--via-ok)";
  $("testerMinGap").textContent = testerState.minGapMs !== null ? `${Math.round(testerState.minGapMs)} ms` : "—";

  const badge = $("testerStatusBadge");
  const statusTxt = $("testerStatusText");
  const listEl = $("testerChatterList");

  if (chatterEntries.length === 0) {
    badge.className = "status-pill connected";
    badge.style.borderColor = "";
    badge.style.color = "";
    statusTxt.textContent = t("testerStatusClean");
    if (!newHistoryItem || listEl.children.length === 0) {
      listEl.innerHTML = "";
      const empty = document.createElement("span");
      empty.className = "muted";
      empty.style.fontSize = "12px";
      empty.textContent = t("testerChatterEmpty");
      listEl.appendChild(empty);
    }
  } else {
    badge.className = "status-pill";
    badge.style.borderColor = "#ef4444";
    badge.style.color = "#fecaca";
    statusTxt.textContent =
      state.lang === "vi"
        ? `Phát hiện ${chatterEntries.length} phím bị Double-Click!`
        : `${chatterEntries.length} chattering key(s) detected!`;
    if (!newHistoryItem || newHistoryItem.isChatter) {
      listEl.innerHTML = "";
      for (const s of chatterEntries) {
        const chip = document.createElement("span");
        chip.className = "chip tester-chip-chatter";
        chip.textContent = `⚠️ ${s.label} — ${s.chatterCount}x (min ${Math.round(s.minGapMs)} ms)`;
        listEl.appendChild(chip);
      }
    }
  }

  const histEl = $("testerHistory");
  if (newHistoryItem) {
    const chip = document.createElement("span");
    chip.className = `chip ${newHistoryItem.isChatter ? "tester-chip-chatter" : "tester-chip-ok"}`;
    const gapStr = newHistoryItem.gapMs !== null ? ` • ${Math.round(newHistoryItem.gapMs)}ms` : "";
    chip.textContent = `${newHistoryItem.isChatter ? "⚠️ " : ""}${newHistoryItem.label}${gapStr}`;
    histEl.prepend(chip);
    while (histEl.children.length > 48) histEl.lastElementChild.remove();
  } else {
    histEl.innerHTML = "";
    for (const item of testerState.history) {
      const chip = document.createElement("span");
      chip.className = `chip ${item.isChatter ? "tester-chip-chatter" : "tester-chip-ok"}`;
      const gapStr = item.gapMs !== null ? ` • ${Math.round(item.gapMs)}ms` : "";
      chip.textContent = `${item.isChatter ? "⚠️ " : ""}${item.label}${gapStr}`;
      histEl.appendChild(chip);
    }
  }
}

const FULL_108_BY_CODE = new Map(FULL_108_LAYOUT.map((k) => [k.code, k]));

function processKeyTesterDown(rawCode, rawKey, isRepeat = false) {
  if (state.activeTab !== "tester") return;
  if (isRepeat) return;

  const now = performance.now();
  const code = rawCode || rawKey;
  if (!code) return;
  const fullKey = FULL_108_BY_CODE.get(code);
  const label = fullKey ? fullKey.label : code;

  let st = testerState.keyStats.get(code);
  if (!st) {
    st = { label, code, presses: 0, lastDown: null, lastUp: null, chatterCount: 0, minGapMs: null };
    testerState.keyStats.set(code, st);
  }

  // Measure both up->down (classic switch bounce/chatter) and down->down interval
  const upToDown = st.lastUp !== null ? now - st.lastUp : null;
  const downToDown = st.lastDown !== null ? now - st.lastDown : null;
  const gapMs = upToDown !== null && downToDown !== null ? Math.min(upToDown, downToDown) : (upToDown ?? downToDown);

  let isChatter = false;
  if (gapMs !== null) {
    if (st.minGapMs === null || gapMs < st.minGapMs) st.minGapMs = gapMs;
    if (testerState.minGapMs === null || gapMs < testerState.minGapMs) testerState.minGapMs = gapMs;
    if (gapMs < testerState.thresholdMs) {
      isChatter = true;
      st.chatterCount++;
      testerState.chatterUi.add(code);
    }
  }

  st.presses++;
  st.lastDown = now;
  testerState.totalPresses++;

  if (fullKey) {
    testerState.tested.add(code);
  }
  testerState.pressedUi.add(code);
  const el = testerKeyEls.get(code);
  if (el) {
    el.classList.add("test-tested", "test-pressed");
    if (isChatter) el.classList.add("test-chatter");
  }

  const historyItem = { label, code, gapMs, isChatter };
  testerState.history.unshift(historyItem);
  if (testerState.history.length > 48) testerState.history.pop();
  playTesterKeySound(isChatter, code);
  renderKeyTesterUI(historyItem);
}

function processKeyTesterUp(rawCode, rawKey) {
  if (state.activeTab !== "tester") return;
  const now = performance.now();
  const code = rawCode || rawKey;
  if (!code) return;
  const st = testerState.keyStats.get(code);
  if (st) st.lastUp = now;

  testerState.pressedUi.delete(code);
  const el = testerKeyEls.get(code);
  if (el) el.classList.remove("test-pressed");
}

// Cross-source deduplicator ("hidraw" vs "electron" before-input-event vs "dom"):
// Drops duplicate deliveries of the SAME physical press/release from a different source within 55ms,
// while NEVER suppressing fast same-source switch chatter (< 55ms) in Key Tester!
const lastKeyBySig = new Map(); // `${code}:${isUp ? 1 : 0}` -> { ts, source }
const rawHeldModCodes = new Set();

function isCrossSourceDuplicate(code, isUp, source) {
  const sig = `${code}:${isUp ? 1 : 0}`;
  const now = performance.now();
  const prev = lastKeyBySig.get(sig);
  if (prev && prev.source !== source && now - prev.ts < 55) {
    return true;
  }
  lastKeyBySig.set(sig, { ts: now, source });
  return false;
}

function getRawHeldModMask() {
  let mask = 0;
  if (rawHeldModCodes.has("ControlLeft") || rawHeldModCodes.has("ControlRight")) mask |= 0x01;
  if (rawHeldModCodes.has("ShiftLeft") || rawHeldModCodes.has("ShiftRight")) mask |= 0x02;
  if (rawHeldModCodes.has("AltLeft") || rawHeldModCodes.has("AltRight")) mask |= 0x04;
  if (rawHeldModCodes.has("MetaLeft") || rawHeldModCodes.has("MetaRight")) mask |= 0x08;
  return mask;
}

function getRawHeldModHidList() {
  const list = [];
  if (rawHeldModCodes.has("ControlLeft") || rawHeldModCodes.has("ControlRight")) list.push(0xe0);
  if (rawHeldModCodes.has("ShiftLeft") || rawHeldModCodes.has("ShiftRight")) list.push(0xe1);
  if (rawHeldModCodes.has("AltLeft") || rawHeldModCodes.has("AltRight")) list.push(0xe2);
  if (rawHeldModCodes.has("MetaLeft") || rawHeldModCodes.has("MetaRight")) list.push(0xe3);
  return list;
}

function handleSingleKeyCapture(code, mods, source) {
  if (!code || isCrossSourceDuplicate(`cap:${code}`, false, source)) return;
  const hid = DOM_CODE_TO_HID[code];
  if (hid === undefined) return;
  state.selectedModifiers = mods;
  renderModifierChips();
  $("keyCaptureInput").value = describeKeycode([0x20, mods, hid], state.lang).full;
  assignSelectedKey([0x20, mods, hid]);
}

function handleMacroSingleKeyCapture(code, mods, source) {
  if (!code || isCrossSourceDuplicate(`mcap:${code}`, false, source)) return;
  const hid = DOM_CODE_TO_HID[code];
  if (hid === undefined) return;
  const activeMacro = state.macros[state.selectedMacroIdx];
  const acts = ensureMacroActions(activeMacro);
  const delay = getMacroDelay();
  for (const m of mods) acts.push({ kind: "down", code: m, delay });
  acts.push({ kind: "tap", code: hid, holdMs: delay, delay });
  for (let i = mods.length - 1; i >= 0; i--) {
    acts.push({ kind: "up", code: mods[i], delay });
  }
  syncMacroEventsFromActions(activeMacro);
  $("macroKeyCapture").value = `${mods.map(hidUsageName).concat(hidUsageName(hid)).join(" + ")}`;
  renderMacroEditor();
  renderMacroKeyTiles();
}

function dispatchCapturedKey(code, key, isUp, isRepeat, source) {
  const effectiveCode = code || key;
  if (!effectiveCode) return;

  if (DOM_MOD_CODE_TO_HID[effectiveCode] !== undefined) {
    if (isUp) rawHeldModCodes.delete(effectiveCode);
    else rawHeldModCodes.add(effectiveCode);
  }

  // Row-level Vial "Bắt phím" capture button
  if (!isUp && !isRepeat && listeningMacroAction && state.activeTab === "macros") {
    if (isCrossSourceDuplicate(`rowcap:${effectiveCode}`, false, source)) return;
    const hid = DOM_CODE_TO_HID[effectiveCode] ?? DOM_MOD_CODE_TO_HID[effectiveCode];
    if (hid !== undefined) {
      const m = state.macros[listeningMacroAction.macroIdx];
      const acts = ensureMacroActions(m);
      const act = acts[listeningMacroAction.actionIdx];
      if (act) {
        act.code = hid;
        syncMacroEventsFromActions(m);
      }
      listeningMacroAction = null;
      syncDesktopRawKeyMode();
      renderMacroEditor();
      return;
    }
  }

  const activeId = document.activeElement && document.activeElement.id;
  if (!isUp && !isRepeat && activeId === "keyCaptureInput") {
    handleSingleKeyCapture(effectiveCode, getRawHeldModMask(), source);
    return;
  }
  if (!isUp && !isRepeat && activeId === "macroKeyCapture") {
    handleMacroSingleKeyCapture(effectiveCode, getRawHeldModHidList(), source);
    return;
  }

  if (macroRecording && state.activeTab === "macros") {
    if (isCrossSourceDuplicate(effectiveCode, isUp, source)) return;
    processMacroRecordKey(effectiveCode, isUp, isRepeat);
    return;
  }
  if (state.activeTab === "tester") {
    if (isCrossSourceDuplicate(effectiveCode, isUp, source)) return;
    if (isUp) processKeyTesterUp(effectiveCode, key);
    else processKeyTesterDown(effectiveCode, key, isRepeat);
  }
}

// In Electron Desktop App, receive direct Linux /dev/hidraw and Chromium before-input-event streams
if (isDesktopRawKeySupported()) {
  window.nt75Desktop.onRawKey((input) => {
    const isUp = input.type === "keyUp";
    const source = input.source || "electron";
    dispatchCapturedKey(input.code || "", input.key || "", isUp, Boolean(input.isAutoRepeat), source);
  });
}

window.addEventListener("keydown", (e) => {
  if (liveFxEngine.running && !e.repeat) {
    const uiIdx = DOM_CODE_TO_UI[e.code];
    if (uiIdx !== undefined) liveFxEngine.triggerKeyPulse(uiIdx);
  }
  // Mode 7 (Reaction): light up the exact key being typed on the virtual keyboard (skip during Live FX / Music)
  if (Number(state.config.ledModeHw) === 7 && !e.repeat && !liveFxEngine.running && !musicEngine.running) {
    const uiIdx = DOM_CODE_TO_UI[e.code];
    if (uiIdx !== undefined) triggerRgbReactivePulse(uiIdx);
  }
  if (listeningMacroAction && state.activeTab === "macros") {
    e.preventDefault();
    e.stopPropagation();
    dispatchCapturedKey(e.code, e.key, false, e.repeat, "dom");
    return;
  }
  if (macroRecording && state.activeTab === "macros") {
    e.preventDefault();
    e.stopPropagation();
    dispatchCapturedKey(e.code, e.key, false, e.repeat, "dom");
    return;
  }
  if (state.activeTab !== "tester") return;
  if (testerState.lockKeys) e.preventDefault();
  dispatchCapturedKey(e.code, e.key, false, e.repeat, "dom");
}, true);

window.addEventListener("keyup", (e) => {
  if (macroRecording && state.activeTab === "macros") {
    e.preventDefault();
    e.stopPropagation();
    dispatchCapturedKey(e.code, e.key, true, false, "dom");
    return;
  }
  if (state.activeTab !== "tester") return;
  if (testerState.lockKeys) e.preventDefault();
  dispatchCapturedKey(e.code, e.key, true, false, "dom");
}, true);

async function runAutoSaveOnBlur() {
  if (saveMode !== "auto_blur") return;
  if (!dev.connected || dev.demoMode || f75Dev.connected || autoSaveInFlight || isLiveRgbActive()) return;
  const hasKeymap = countUnsavedKeys() > 0;
  const hasCustom = dirtyFlags.customRgb;
  const hasLight = dirtyFlags.light;
  const hasSide = dirtyFlags.sideLed;
  if (!hasKeymap && !hasCustom && !hasLight && !hasSide) return;

  autoSaveInFlight = true;
  try {
    if (hasKeymap) {
      await dev.writeAllLayers(buildAllHwLayersForFlash());
      snapshotSavedKeymap();
      renderKeyboard();
    }
    if (hasCustom) {
      state.config.ledModeHw = 20;
      syncConfigControls();
      await dev.writeCustomRgb(state.perKeyColors, state.config.customGroup || 0);
      await dev.writeConfig(state.config);
      dirtyFlags.customRgb = false;
      dirtyFlags.light = false;
    } else if (hasLight) {
      await dev.writeConfig(state.config);
      dirtyFlags.light = false;
    }
    if (hasSide) {
      await dev.writeSideLed(state.sideLed, state.profileIndex);
      dirtyFlags.sideLed = false;
    }
    dev.log("SYS", "Auto-Apply completed");
    showToast(t("msgAutoSavedBlur"));
  } catch (err) {
    dev.log("SYS", `Auto-Apply error: ${err.message}`);
  } finally {
    autoSaveInFlight = false;
    if (autoSaveQueued) {
      autoSaveQueued = false;
      scheduleAutoApply(250);
    }
  }
}

window.addEventListener("blur", () => {
  rawHeldModCodes.clear();
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }
  runAutoSaveOnBlur();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
    runAutoSaveOnBlur();
  }
});

// Global Auto-Connect to previously authorized NT75 HID device
async function tryAutoConnectSavedHid(silent = true) {
  if (dev.connected || f75Dev.connected) return;
  try {
    const ok = await dev.autoConnect();
    if (ok) {
      await pullFromDevice();
      updateConnectionUI();
      if (!silent) showToast(t("msgConnected", { name: (dev.device && dev.device.productName) || "NT75" }));
    }
  } catch (err) {
    dev.log("SYS", `Auto-connect skipped: ${err.message}`);
  }
}

if ("hid" in navigator) {
  navigator.hid.addEventListener("connect", () => {
    setTimeout(() => tryAutoConnectSavedHid(false), 250);
  });
  navigator.hid.addEventListener("disconnect", async (e) => {
    if (dev.device && e.device === dev.device) {
      if (musicEngine.running) await stopMusicMode(false);
      if (liveFxEngine.running) await stopLiveFxMode(false);
      if (slideEngine.running) await stopSlideStudioMode(false);
      await dev.disconnect();
      updateConnectionUI();
    } else if (f75Dev.device && e.device === f75Dev.device) {
      await f75Dev.disconnect();
      initDefaults();
      syncConfigControls();
      renderKeyboard();
      updateConnectionUI();
    }
  });
}

// Resizable Stage Splitter + Auto-fit / Manual UI Scale
function initLayoutScaleAndSplitter() {
  const stage = document.querySelector(".via-stage");
  const splitter = $("stageSplitter");
  const autoChk = $("uiScaleAuto");
  const scaleSlider = $("uiScaleSlider");
  const scaleVal = $("uiScaleVal");
  const resetBtn = $("btnResetLayout");

  let isAuto = true;
  let manualPct = 100;
  let customStageH = null;

  try {
    const savedAuto = localStorage.getItem("nt75_ui_scale_auto");
    if (savedAuto !== null) isAuto = savedAuto === "1";
    const savedPct = parseInt(localStorage.getItem("nt75_ui_scale"), 10);
    if (Number.isFinite(savedPct) && savedPct >= 60 && savedPct <= 130) manualPct = savedPct;
    const savedH = parseInt(localStorage.getItem("nt75_stage_height"), 10);
    if (Number.isFinite(savedH) && savedH >= 150) customStageH = savedH;
  } catch (_) {}

  const applyScale = () => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const maxStageH = Math.max(200, Math.round(vh * 0.72));

    if (stage) {
      if (customStageH !== null) {
        const clampedH = Math.max(150, Math.min(maxStageH, customStageH));
        stage.style.height = `${clampedH}px`;
      } else {
        stage.style.height = "";
      }
    }

    let keyUnit;
    const cols = state.activeTab === "tester" ? 22.5 : 16.25;
    if (isAuto) {
      // Fit cleanly inside viewport width AND available stage height (prevents clipping on 1366x768 / 150% DPI & 108-key tester)
      const availW = Math.max(480, vw - 96);
      const targetStageH = customStageH !== null ? Math.min(maxStageH, customStageH) : Math.round(vh * 0.48);
      const availH = Math.max(120, targetStageH - 92);
      const unitByW = (availW - 32) / cols;
      const unitByH = (availH - 32) / 6.0;
      keyUnit = Math.max(24, Math.min(56, Math.floor(Math.min(unitByW, unitByH))));
    } else {
      const baseUnit = state.activeTab === "tester" ? 44 : 54;
      keyUnit = Math.max(24, Math.min(72, Math.round(baseUnit * (manualPct / 100))));
    }

    document.documentElement.style.setProperty("--key-unit", `${keyUnit}px`);
    if (autoChk) autoChk.checked = isAuto;
    if (scaleSlider) {
      scaleSlider.value = String(manualPct);
      scaleSlider.disabled = isAuto;
    }
    if (scaleVal) {
      scaleVal.textContent = isAuto ? `Auto (${Math.round((keyUnit / 54) * 100)}%)` : `${manualPct}%`;
    }
  };
  applyUiScaleFn = applyScale;

  if (autoChk) {
    autoChk.addEventListener("change", () => {
      isAuto = autoChk.checked;
      try { localStorage.setItem("nt75_ui_scale_auto", isAuto ? "1" : "0"); } catch (_) {}
      applyScale();
    });
  }

  if (scaleSlider) {
    scaleSlider.addEventListener("input", () => {
      isAuto = false;
      manualPct = Number(scaleSlider.value) || 100;
      try {
        localStorage.setItem("nt75_ui_scale_auto", "0");
        localStorage.setItem("nt75_ui_scale", String(manualPct));
      } catch (_) {}
      applyScale();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      isAuto = true;
      manualPct = 100;
      customStageH = null;
      try {
        localStorage.removeItem("nt75_ui_scale_auto");
        localStorage.removeItem("nt75_ui_scale");
        localStorage.removeItem("nt75_stage_height");
      } catch (_) {}
      applyScale();
    });
  }

  if (splitter && stage) {
    let dragging = false;
    let startY = 0;
    let startH = 0;

    splitter.addEventListener("pointerdown", (e) => {
      dragging = true;
      startY = e.clientY;
      startH = stage.getBoundingClientRect().height;
      splitter.classList.add("dragging");
      try { splitter.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    splitter.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const vh = window.innerHeight || 800;
      const nextH = Math.max(150, Math.min(Math.round(vh * 0.72), Math.round(startH + (e.clientY - startY))));
      customStageH = nextH;
      applyScale();
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      splitter.classList.remove("dragging");
      try { splitter.releasePointerCapture(e.pointerId); } catch (_) {}
      if (customStageH !== null) {
        try { localStorage.setItem("nt75_stage_height", String(customStageH)); } catch (_) {}
      }
    };
    splitter.addEventListener("pointerup", endDrag);
    splitter.addEventListener("pointercancel", endDrag);

    splitter.addEventListener("dblclick", () => {
      customStageH = null;
      try { localStorage.removeItem("nt75_stage_height"); } catch (_) {}
      applyScale();
    });
  }

  let resizeRaf = 0;
  window.addEventListener("resize", () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      applyScale();
    });
  });

  applyScale();
}

/* ==================== MULTI-KEYBOARD MODEL & F75 128x128 TFT SCREEN STUDIO ==================== */
const tftState = {
  file: null,
  fileName: "",
  sourceFrames: [], // Array of { bitmap/canvas, durationMs }
  encodedFrames: [], // Array of Uint8Array(32768) RGB565BE
  previewCanvases: [], // Array of 128x128 canvases for smooth preview
  delayMs: 80,
  fitMode: "cover",
  cropZoom: 1.0,
  cropX: 0, // -100..+100 (% offset)
  cropY: 0, // -100..+100 (% offset)
  bgColor: "#000000",
  animIdx: 0,
  animTimer: null,
  uploading: false,
};

let tftCropRebuildTimer = null;

function openF75TftCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open("nt75_f75_tft_cache_v1", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("screens")) db.createObjectStore("screens");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}

async function saveF75TftCache() {
  try {
    if (!tftState.encodedFrames || tftState.encodedFrames.length === 0) return;
    const db = await openF75TftCacheDb();
    const tx = db.transaction("screens", "readwrite");
    tx.objectStore("screens").put(
      {
        fileName: tftState.fileName || "Ảnh đã nạp gần nhất",
        delayMs: tftState.delayMs,
        frames: tftState.encodedFrames.map((f) => f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)),
        savedAt: Date.now(),
      },
      "last_uploaded"
    );
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch (_) {}
}

function decodeRgb565BeToCanvas(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const c = document.createElement("canvas");
  c.width = F75_SCREEN_W;
  c.height = F75_SCREEN_H;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(F75_SCREEN_W, F75_SCREEN_H);
  const dst = img.data;
  const pxCount = F75_SCREEN_W * F75_SCREEN_H;
  for (let i = 0; i < pxCount; i++) {
    const hi = bytes[i * 2] || 0;
    const lo = bytes[i * 2 + 1] || 0;
    const v = (hi << 8) | lo;
    const r = ((v >> 11) & 0x1f) * 255 / 31;
    const g = ((v >> 5) & 0x3f) * 255 / 63;
    const b = (v & 0x1f) * 255 / 31;
    dst[i * 4] = Math.round(r);
    dst[i * 4 + 1] = Math.round(g);
    dst[i * 4 + 2] = Math.round(b);
    dst[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

async function loadF75TftCache(silent = false) {
  try {
    const db = await openF75TftCacheDb();
    const rec = await new Promise((resolve, reject) => {
      const tx = db.transaction("screens", "readonly");
      const req = tx.objectStore("screens").get("last_uploaded");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!rec || !Array.isArray(rec.frames) || rec.frames.length === 0) {
      if (!silent) {
        showToast("Firmware F75 không hỗ trợ đọc ngược ảnh từ Flash — chưa có bản lưu gần nhất trên trình duyệt này.", true);
      }
      return false;
    }
    const canvases = rec.frames.map((ab) => decodeRgb565BeToCanvas(ab));
    tftState.file = null;
    tftState.fileName = rec.fileName || "Ảnh đã nạp gần nhất";
    tftState.sourceFrames = canvases;
    tftState.previewCanvases = canvases;
    tftState.encodedFrames = rec.frames.map((ab) => new Uint8Array(ab));
    tftState.delayMs = Math.max(30, Math.min(500, Number(rec.delayMs) || 80));
    tftState.cropZoom = 1.0;
    tftState.cropX = 0;
    tftState.cropY = 0;
    if ($("screenFileName")) $("screenFileName").textContent = `${tftState.fileName} (đã lưu)`;
    if ($("screenDelaySlider")) $("screenDelaySlider").value = String(tftState.delayMs);
    if ($("screenDelayVal")) {
      $("screenDelayVal").textContent = `${tftState.delayMs} ms (~${Math.round(1000 / tftState.delayMs)} FPS)`;
    }
    const count = tftState.encodedFrames.length;
    const totalKb = Math.round((count * F75_SCREEN_W * F75_SCREEN_H * 2) / 1024);
    if ($("screenFrameCount")) $("screenFrameCount").textContent = `${count} / ${F75_MAX_GIF_FRAMES}`;
    if ($("screenPayloadSize")) $("screenPayloadSize").textContent = `${totalKb} KB`;
    const isF75Wireless = Boolean(f75Dev.connected && f75Dev.device && f75Dev.device.productId === 0x0150);
    if ($("btnScreenUpload")) $("btnScreenUpload").disabled = isF75Wireless || count === 0 || tftState.uploading;
    syncTftCropControls();
    restartTftPreviewAnim();
    if (!silent) showToast(`Đã tải lại ảnh/GIF gần nhất (${count} khung hình)!`);
    return true;
  } catch (_) {
    if (!silent) showToast("Không thể đọc bộ nhớ đệm ảnh màn hình.", true);
    return false;
  }
}

function syncTftCropControls() {
  const isCustom = tftState.fitMode === "custom";
  if ($("screenCropControls")) $("screenCropControls").style.display = isCustom ? "flex" : "none";
  if ($("screenPreviewCanvas")) {
    $("screenPreviewCanvas").style.cursor = isCustom && tftState.sourceFrames.length > 0 ? "grab" : "default";
  }
  const zoomPct = Math.round((tftState.cropZoom || 1) * 100);
  if ($("screenCropZoom")) $("screenCropZoom").value = String(zoomPct);
  if ($("screenCropZoomVal")) $("screenCropZoomVal").textContent = `${zoomPct}%`;
  if ($("screenCropX")) $("screenCropX").value = String(Math.round(tftState.cropX || 0));
  if ($("screenCropXVal")) $("screenCropXVal").textContent = `${Math.round(tftState.cropX || 0)}%`;
  if ($("screenCropY")) $("screenCropY").value = String(Math.round(tftState.cropY || 0));
  if ($("screenCropYVal")) $("screenCropYVal").textContent = `${Math.round(tftState.cropY || 0)}%`;
}

function renderTftSourceFrameToCanvas(src, ctx) {
  ctx.fillStyle = tftState.bgColor || "#000000";
  ctx.fillRect(0, 0, F75_SCREEN_W, F75_SCREEN_H);
  const sw = src.width || F75_SCREEN_W;
  const sh = src.height || F75_SCREEN_H;
  if (tftState.fitMode === "custom") {
    const baseScale = Math.max(F75_SCREEN_W / sw, F75_SCREEN_H / sh);
    const scale = baseScale * Math.max(1.0, Math.min(3.5, tftState.cropZoom || 1.0));
    const dw = sw * scale;
    const dh = sh * scale;
    const maxPanX = Math.max(0, (dw - F75_SCREEN_W) / 2);
    const maxPanY = Math.max(0, (dh - F75_SCREEN_H) / 2);
    const dx = (F75_SCREEN_W - dw) / 2 + ((tftState.cropX || 0) / 100) * maxPanX;
    const dy = (F75_SCREEN_H - dh) / 2 + ((tftState.cropY || 0) / 100) * maxPanY;
    ctx.drawImage(src, dx, dy, dw, dh);
  } else {
    const scale =
      tftState.fitMode === "contain"
        ? Math.min(F75_SCREEN_W / sw, F75_SCREEN_H / sh)
        : Math.max(F75_SCREEN_W / sw, F75_SCREEN_H / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (F75_SCREEN_W - dw) / 2;
    const dy = (F75_SCREEN_H - dh) / 2;
    ctx.drawImage(src, dx, dy, dw, dh);
  }
}

function previewLiveTftCropFrame() {
  const src = tftState.sourceFrames[tftState.animIdx] || tftState.sourceFrames[0];
  if (!src) return;
  for (const target of [$("screenPreviewCanvas"), $("chassisTftCanvas")]) {
    if (!target) continue;
    const ctx = target.getContext("2d");
    if (ctx) renderTftSourceFrameToCanvas(src, ctx);
  }
}

function scheduleTftCropRebuild() {
  previewLiveTftCropFrame();
  if (tftCropRebuildTimer) clearTimeout(tftCropRebuildTimer);
  tftCropRebuildTimer = setTimeout(() => {
    tftCropRebuildTimer = null;
    if (tftState.sourceFrames.length > 0) rebuildEncodedTftFrames();
  }, 120);
}

function setDeviceModel(model) {
  const chosen = model === "f75" ? "f75" : "nt75";
  state.deviceModel = chosen;
  try { localStorage.setItem("nt75_device_model", chosen); } catch (_) {}
  const sel = $("deviceModelSelect");
  if (sel) sel.value = chosen;
  const screenNav = $("navScreenBtn");
  if (screenNav) screenNav.style.display = chosen === "f75" ? "" : "none";
  const sideLedBtn = document.querySelector('#lightSubTabs [data-sub="sideled"]');
  if (sideLedBtn) sideLedBtn.style.display = chosen === "f75" ? "none" : "";
  if (chosen === "f75" && state.lightSubTab === "sideled") {
    const fxBtn = document.querySelector('#lightSubTabs [data-sub="effects"]');
    if (fxBtn) fxBtn.click();
  }
  if (chosen !== "f75" && state.activeTab === "screen") {
    switchTab("keymap");
  }
  const fnGuideNt75 = $("fnGuideGridNt75");
  const fnGuideF75 = $("fnGuideGridF75");
  const fnGuideTitle = $("sysFnGuideTitleEl");
  if (fnGuideNt75) fnGuideNt75.style.display = chosen === "f75" ? "none" : "";
  if (fnGuideF75) fnGuideF75.style.display = chosen === "f75" ? "" : "none";
  if (fnGuideTitle) {
    fnGuideTitle.textContent =
      chosen === "f75"
        ? "Hướng dẫn tổ hợp phím Fn cứng (Mặc định firmware F-englingdu F75)"
        : t("sysFnGuideTitle");
  }
  applyTheme(state.themePref);
applyCaseColor(state.caseColor);
  renderLightModeSelect();
  renderMusicControls();
  applySideLedPreview();
  syncConfigControls();
  renderKeyboard();
  if (applyUiScaleFn) applyUiScaleFn();
}

function drawDefaultTftClock(ctx) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const dd = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  ctx.fillStyle = "#080b14";
  ctx.fillRect(0, 0, F75_SCREEN_W, F75_SCREEN_H);
  ctx.strokeStyle = "#2dd4bf";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, F75_SCREEN_W - 8, F75_SCREEN_H - 8);
  ctx.fillStyle = "#2dd4bf";
  ctx.font = "bold 14px monospace";
  ctx.textAlign = "center";
  ctx.fillText("F75 TFT", 64, 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px monospace";
  ctx.fillText(`${hh}:${mm}`, 64, 76);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 15px monospace";
  ctx.fillText(dd, 64, 106);
}

function drawChassisTftFrame() {
  const mini = $("chassisTftCanvas");
  const big = $("screenPreviewCanvas");
  const frameCanvas = tftState.previewCanvases[tftState.animIdx];
  for (const target of [mini, big]) {
    if (!target) continue;
    const ctx = target.getContext("2d");
    if (!ctx) continue;
    if (frameCanvas) {
      ctx.clearRect(0, 0, F75_SCREEN_W, F75_SCREEN_H);
      ctx.drawImage(frameCanvas, 0, 0, F75_SCREEN_W, F75_SCREEN_H);
    } else {
      drawDefaultTftClock(ctx);
    }
  }
}

function restartTftPreviewAnim() {
  if (tftState.animTimer) {
    clearInterval(tftState.animTimer);
    tftState.animTimer = null;
  }
  tftState.animIdx = 0;
  drawChassisTftFrame();
  if (tftState.previewCanvases.length > 1) {
    tftState.animTimer = setInterval(() => {
      if (document.hidden) return;
      tftState.animIdx = (tftState.animIdx + 1) % tftState.previewCanvases.length;
      drawChassisTftFrame();
    }, Math.max(30, tftState.delayMs));
  } else {
    // Keep default live clock refreshed every 10s when no custom image is loaded
    tftState.animTimer = setInterval(() => {
      if (!document.hidden && tftState.previewCanvases.length === 0) drawChassisTftFrame();
    }, 10000);
  }
}

function rebuildEncodedTftFrames() {
  tftState.previewCanvases = [];
  tftState.encodedFrames = [];
  for (const src of tftState.sourceFrames) {
    const c = document.createElement("canvas");
    c.width = F75_SCREEN_W;
    c.height = F75_SCREEN_H;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    renderTftSourceFrameToCanvas(src, ctx);

    const imgData = ctx.getImageData(0, 0, F75_SCREEN_W, F75_SCREEN_H);
    tftState.previewCanvases.push(c);
    tftState.encodedFrames.push(encodeRgbaToRgb565BE(imgData));
  }

  const count = tftState.encodedFrames.length;
  const totalKb = Math.round((count * F75_SCREEN_W * F75_SCREEN_H * 2) / 1024);
  if ($("screenFrameCount")) $("screenFrameCount").textContent = `${count} / ${F75_MAX_GIF_FRAMES}`;
  if ($("screenPayloadSize")) $("screenPayloadSize").textContent = `${totalKb} KB`;
  const isF75Wireless = Boolean(f75Dev.connected && f75Dev.device && f75Dev.device.productId === 0x0150);
  if ($("btnScreenUpload")) $("btnScreenUpload").disabled = isF75Wireless || count === 0 || tftState.uploading;
  restartTftPreviewAnim();
}

async function decodeImageOrGifFile(file) {
  const rawFrames = [];
  let detectedDelayMs = 80;

  if (file.type === "image/gif" && typeof ImageDecoder !== "undefined") {
    const ab = await file.arrayBuffer();
    const decoder = new ImageDecoder({ data: ab, type: "image/gif" });
    await decoder.tracks.ready;
    const track = decoder.tracks.selectedTrack;
    const total = track ? track.frameCount : 1;
    // Evenly downsample if GIF exceeds F75 hardware limit (150 frames)
    const step = total > F75_MAX_GIF_FRAMES ? total / F75_MAX_GIF_FRAMES : 1;
    const targetCount = Math.min(total, F75_MAX_GIF_FRAMES);

    for (let i = 0; i < targetCount; i++) {
      const idx = Math.min(total - 1, Math.floor(i * step));
      const res = await decoder.decode({ frameIndex: idx });
      const vf = res.image;
      if (i === 0 && vf.duration) {
        detectedDelayMs = Math.max(30, Math.min(500, Math.round((vf.duration / 1000) * step)));
      }
      const c = document.createElement("canvas");
      c.width = vf.displayWidth || vf.codedWidth || F75_SCREEN_W;
      c.height = vf.displayHeight || vf.codedHeight || F75_SCREEN_H;
      c.getContext("2d").drawImage(vf, 0, 0, c.width, c.height);
      vf.close();
      rawFrames.push(c);
    }
    decoder.close();
  } else {
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext("2d").drawImage(bmp, 0, 0);
    bmp.close();
    rawFrames.push(c);
  }

  return { rawFrames, detectedDelayMs };
}

function initF75ScreenStudio() {
  try {
    const savedModel = localStorage.getItem("nt75_device_model");
    if (savedModel === "f75" || savedModel === "nt75") state.deviceModel = savedModel;
  } catch (_) {}

  const pickBtn = $("btnScreenPickFile");
  const fileInp = $("screenFileInput");
  if (pickBtn && fileInp) {
    pickBtn.addEventListener("click", () => fileInp.click());
    fileInp.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        $("screenFileName").textContent = file.name;
        const { rawFrames, detectedDelayMs } = await decodeImageOrGifFile(file);
        tftState.file = file;
        tftState.fileName = file.name;
        tftState.sourceFrames = rawFrames;
        tftState.cropZoom = 1.0;
        tftState.cropX = 0;
        tftState.cropY = 0;
        tftState.delayMs = Math.round(detectedDelayMs / 10) * 10;
        if ($("screenDelaySlider")) $("screenDelaySlider").value = String(tftState.delayMs);
        if ($("screenDelayVal")) {
          $("screenDelayVal").textContent = `${tftState.delayMs} ms (~${Math.round(1000 / tftState.delayMs)} FPS)`;
        }
        syncTftCropControls();
        rebuildEncodedTftFrames();
      } catch (err) {
        showToast(err.message || "Không thể giải mã ảnh/GIF.", true);
      }
      fileInp.value = "";
    });
  }

  if ($("screenFitMode")) {
    $("screenFitMode").addEventListener("change", (e) => {
      tftState.fitMode = e.target.value;
      syncTftCropControls();
      if (tftState.sourceFrames.length > 0) rebuildEncodedTftFrames();
    });
  }
  if ($("btnScreenLoadCached")) {
    $("btnScreenLoadCached").addEventListener("click", () => loadF75TftCache(false));
  }
  if ($("screenCropZoom")) {
    $("screenCropZoom").addEventListener("input", (e) => {
      tftState.cropZoom = Math.max(1.0, Math.min(3.5, (Number(e.target.value) || 100) / 100));
      syncTftCropControls();
      scheduleTftCropRebuild();
    });
  }
  if ($("screenCropX")) {
    $("screenCropX").addEventListener("input", (e) => {
      tftState.cropX = Math.max(-100, Math.min(100, Number(e.target.value) || 0));
      syncTftCropControls();
      scheduleTftCropRebuild();
    });
  }
  if ($("screenCropY")) {
    $("screenCropY").addEventListener("input", (e) => {
      tftState.cropY = Math.max(-100, Math.min(100, Number(e.target.value) || 0));
      syncTftCropControls();
      scheduleTftCropRebuild();
    });
  }
  if ($("btnScreenResetCrop")) {
    $("btnScreenResetCrop").addEventListener("click", () => {
      tftState.cropZoom = 1.0;
      tftState.cropX = 0;
      tftState.cropY = 0;
      syncTftCropControls();
      if (tftState.sourceFrames.length > 0) rebuildEncodedTftFrames();
    });
  }
  const previewCanvas = $("screenPreviewCanvas");
  if (previewCanvas) {
    let cropDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startPanX = 0;
    let startPanY = 0;
    previewCanvas.addEventListener("pointerdown", (e) => {
      if (tftState.fitMode !== "custom" || tftState.sourceFrames.length === 0) return;
      cropDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      startPanX = tftState.cropX;
      startPanY = tftState.cropY;
      previewCanvas.style.cursor = "grabbing";
      try { previewCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    previewCanvas.addEventListener("pointermove", (e) => {
      if (!cropDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      tftState.cropX = Math.max(-100, Math.min(100, Math.round(startPanX + dx * 1.4)));
      tftState.cropY = Math.max(-100, Math.min(100, Math.round(startPanY + dy * 1.4)));
      syncTftCropControls();
      scheduleTftCropRebuild();
    });
    const endDrag = () => {
      if (!cropDragging) return;
      cropDragging = false;
      previewCanvas.style.cursor = tftState.fitMode === "custom" ? "grab" : "default";
    };
    previewCanvas.addEventListener("pointerup", endDrag);
    previewCanvas.addEventListener("pointercancel", endDrag);
    previewCanvas.addEventListener("wheel", (e) => {
      if (tftState.fitMode !== "custom" || tftState.sourceFrames.length === 0) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      tftState.cropZoom = Math.max(1.0, Math.min(3.5, Math.round((tftState.cropZoom + delta) * 20) / 20));
      syncTftCropControls();
      scheduleTftCropRebuild();
    }, { passive: false });
  }
  if ($("screenBgColor")) {
    $("screenBgColor").addEventListener("input", (e) => {
      tftState.bgColor = e.target.value;
      if (tftState.sourceFrames.length > 0) rebuildEncodedTftFrames();
    });
  }
  if ($("screenDelaySlider")) {
    $("screenDelaySlider").addEventListener("input", (e) => {
      tftState.delayMs = Math.max(30, Math.min(500, Number(e.target.value) || 80));
      $("screenDelayVal").textContent = `${tftState.delayMs} ms (~${Math.round(1000 / tftState.delayMs)} FPS)`;
      restartTftPreviewAnim();
    });
  }
  if ($("btnScreenGenDemoGif")) {
    $("btnScreenGenDemoGif").addEventListener("click", () => {
      // Generate a smooth 24-frame neon orbital animation offline for instant GIF upload testing
      const demoFrames = [];
      const total = 24;
      for (let f = 0; f < total; f++) {
        const c = document.createElement("canvas");
        c.width = F75_SCREEN_W;
        c.height = F75_SCREEN_H;
        const ctx = c.getContext("2d");
        const ang = (f / total) * Math.PI * 2;
        const hue = Math.round((f / total) * 360);

        ctx.fillStyle = "#060812";
        ctx.fillRect(0, 0, 128, 128);

        // Glowing outer ring
        ctx.strokeStyle = `hsl(${hue}, 95%, 58%)`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(64, 64, 52, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting bright comet + trail
        for (let t = 0; t < 6; t++) {
          const ta = ang - t * 0.22;
          const tx = 64 + Math.cos(ta) * 36;
          const ty = 64 + Math.sin(ta) * 36;
          ctx.fillStyle = `hsla(${(hue + t * 20) % 360}, 100%, 62%, ${(1 - t * 0.16).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 10 - t * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Center text
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText("F75", 64, 70);
        demoFrames.push(c);
      }
      tftState.file = null;
      tftState.sourceFrames = demoFrames;
      tftState.delayMs = 60;
      if ($("screenFileName")) $("screenFileName").textContent = "Demo Orbit Animation (24 frames)";
      if ($("screenDelaySlider")) $("screenDelaySlider").value = "60";
      if ($("screenDelayVal")) $("screenDelayVal").textContent = "60 ms (~17 FPS)";
      rebuildEncodedTftFrames();
    });
  }

  if ($("btnScreenSyncClock")) {
    $("btnScreenSyncClock").addEventListener("click", async () => {
      if (!f75Dev.connected) return showToast(t("msgNeedF75Connect"), true);
      try {
        await f75Dev.syncClock(new Date());
        showToast(t("msgScreenClockSynced"));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }
  if ($("btnScreenCancel")) {
    $("btnScreenCancel").addEventListener("click", () => {
      f75Dev.cancelScreenUpload();
    });
  }
  if ($("btnScreenUpload")) {
    $("btnScreenUpload").addEventListener("click", async () => {
      if (tftState.encodedFrames.length === 0) return;
      if (!f75Dev.connected) return showToast(t("msgNeedF75Connect"), true);
      tftState.uploading = true;
      $("btnScreenUpload").disabled = true;
      $("btnScreenCancel").style.display = "inline-flex";
      $("screenProgressWrap").style.display = "flex";
      $("screenProgressBar").style.width = "0%";
      $("screenProgressPct").textContent = "0%";
      try {
        const ok = await f75Dev.uploadScreenFrames(tftState.encodedFrames, tftState.delayMs, (pct, cur, tot) => {
          const p = Math.min(100, Math.round(pct));
          $("screenProgressBar").style.width = `${p}%`;
          $("screenProgressPct").textContent = `${p}%`;
          $("screenProgressLabel").textContent =
            state.lang === "vi" ? `Đang nạp khung ${cur} / ${tot}...` : `Flashing frame ${cur} / ${tot}...`;
        });
        if (ok) saveF75TftCache();
        showToast(ok ? t("msgScreenUploaded") : t("msgScreenCancelled"), !ok);
      } catch (err) {
        showToast(err.message, true);
      } finally {
        tftState.uploading = false;
        $("btnScreenUpload").disabled = tftState.encodedFrames.length === 0;
        $("btnScreenCancel").style.display = "none";
      }
    });
  }

  setDeviceModel(state.deviceModel || "nt75");
  restartTftPreviewAnim();
}

function initIdealSliderTicks() {
  document.querySelectorAll('input[type="range"][data-ideal]').forEach((slider) => {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const ideal = Number(slider.dataset.ideal);
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(ideal) || max <= min) return;
    if (slider.parentElement && slider.parentElement.classList.contains("range-ideal-wrap")) return;

    const wrap = document.createElement("div");
    wrap.className = "range-ideal-wrap";
    slider.parentNode.insertBefore(wrap, slider);
    wrap.appendChild(slider);

    const ratio = Math.max(0, Math.min(1, (ideal - min) / (max - min)));
    const tick = document.createElement("button");
    tick.type = "button";
    tick.className = "range-ideal-tick";
    tick.style.left = `calc(8px + (100% - 16px) * ${ratio.toFixed(6)})`;
    const idealText = slider.dataset.idealLabel || String(ideal);
    tick.title = `Mức lý tưởng: ${idealText} (nhấp để đặt)`;
    tick.setAttribute("aria-label", tick.title);

    const syncTickState = () => {
      tick.classList.toggle("at-ideal", Math.abs(Number(slider.value) - ideal) < 1e-6);
    };

    tick.addEventListener("click", () => {
      if (slider.disabled) return;
      slider.value = String(ideal);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      syncTickState();
    });
    slider.addEventListener("input", syncTickState);
    slider.addEventListener("change", syncTickState);
    syncTickState();
    wrap.appendChild(tick);
  });
}

// Bootstrap
initDefaults();
loadLiveFxSettings();
loadSlideStudioSettings();
applyTheme(state.themePref);
applyCaseColor(state.caseColor);
renderModifierChips();
renderColorSwatches();
syncConfigControls();
wireEvents();
initIdealSliderTicks();
applyLanguage();
initLayoutScaleAndSplitter();
initF75ScreenStudio();
renderMatrixInspector();
startRgbPreviewLoop();
tryAutoConnectSavedHid(true);

window.addEventListener("beforeunload", () => {
  if (musicEngine.running) musicEngine.stop();
  if (liveFxEngine.running) liveFxEngine.stop();
  if (slideEngine.running) slideEngine.stop();
  if (dev.connected && !dev.demoMode) dev.disconnect();
});
