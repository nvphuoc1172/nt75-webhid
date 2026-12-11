/**
 * NT75 WebHID Configurator — VIA-Style Interactive Controller
 * 100% Direct-to-Hardware (Zero AHK / keyd / background daemons / external calls)
 */
import { I18N } from "./i18n.js";
import { NT75_LAYOUT, TOTAL_UI_SLOTS } from "./layout.js";
import {
  REFERENCE_KEY_TABLE,
  MODIFIERS,
  STANDARD_KEYS,
  MEDIA_KEYS,
  OFFICE_KEYS,
  MOUSE_KEYS,
  SYSTEM_KEYS,
  SPECIAL_KEYS,
  MACRO_KEYS,
  LIGHT_MODES,
  COLOR_PRESETS,
  KNOB_PRESETS,
  HW_FN_KEY,
  BLANK_KEY,
  TRANSPARENT_KEY,
  bytesToUint32,
  uint32ToBytes,
  bytesEqual,
  formatHexBytes,
  describeKeycode,
} from "./keycodes.js";
import { NT75Device } from "./protocol.js";
import { MusicLedEngine, MUSIC_STYLES, MUSIC_PALETTES } from "./music_led.js";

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

// VIA colorway groupings for sculpted keycaps
const ACCENT_UI_KEYS = new Set([0, 75]); // Esc, Enter (coral accent)
const MOD_UI_KEYS = new Set([
  13, 34, 37, 42, 55, 56, 57, 58, 63, 84, 95, 96, 105, 106, 107, 109, 110, 112, 113, 114, 115,
]);

const state = {
  lang: "vi",
  activeTab: "keymap",
  profileIndex: 0,
  activeLayer: 0,
  selectedUiIndex: 0,
  selectedModifiers: 0,
  selectedMacroIdx: 0,
  lightSubTab: "effects",
  sysSubTab: "hw",
  prevLedModeHw: 4,

  layers: { 0: {}, 1: {}, 2: {} },
  savedLayers: { 0: {}, 1: {}, 2: {} },
  trnsKeys: new Set(),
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
const keycapVisuals = new Map();
let musicHwReady = false;

const hidLogEl = $("hidLog");
const dev = new NT75Device((entry) => {
  const row = document.createElement("div");
  row.className = entry.dir === "TX" ? "log-tx" : entry.dir === "RX" ? "log-rx" : "log-sys";
  row.textContent = `[${entry.time}] ${entry.dir.padEnd(3)} | ${entry.msg}${entry.hex ? "  →  " + entry.hex : ""}`;
  hidLogEl.appendChild(row);
  if (hidLogEl.children.length > 200) hidLogEl.removeChild(hidLogEl.firstChild);
  hidLogEl.scrollTop = hidLogEl.scrollHeight;
});

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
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
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (I18N[state.lang][key]) el.textContent = I18N[state.lang][key];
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
  renderKnobControls();
  renderKeyboard();
  renderSelectedKeyPanel();
  updateConnectionUI();
  updateUnsavedIndicator();
}

function updateConnectionUI() {
  const pill = $("statusPill");
  const txt = $("statusText");
  pill.classList.remove("connected", "demo");

  if (dev.demoMode) {
    pill.classList.add("demo");
    txt.textContent = t("statusDemo");
    $("btnConnect").style.display = "inline-flex";
    $("btnDemo").style.display = "none";
    $("btnDisconnect").style.display = "inline-flex";
  } else if (dev.connected) {
    pill.classList.add("connected");
    txt.textContent = `${t("statusConnected")}: ${dev.productName}`;
    $("btnConnect").style.display = "none";
    $("btnDemo").style.display = "none";
    $("btnDisconnect").style.display = "inline-flex";
  } else {
    txt.textContent = t("statusDisconnected");
    $("btnConnect").style.display = "inline-flex";
    $("btnDemo").style.display = "inline-flex";
    $("btnDisconnect").style.display = "none";
  }
}

/* ==================== SCULPTED VIA KEYBOARD VISUAL ==================== */
function renderKeyboard() {
  const chassis = $("keyboardChassis");
  chassis.querySelectorAll(".keycap").forEach((el) => el.remove());
  keycapVisuals.clear();

  const unit = 54;
  const gap = 4;
  const pad = 16;
  const isPerKeyMode = state.activeTab === "backlight" && state.config.ledModeHw === 20;

  for (const k of NT75_LAYOUT) {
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

    if (k.uiIndex === state.selectedUiIndex && state.activeTab === "keymap") {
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

    el.style.left = `${pad + k.x * unit}px`;
    el.style.top = `${pad + k.row * unit}px`;
    el.style.width = `${k.w * unit - gap}px`;
    el.style.height = `${unit - gap}px`;

    const dish = document.createElement("div");
    dish.className = "keycap-dish";

    const desc = describeKeycode(assigned, state.lang);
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

    // Subtle LED bar at bottom of keycap dish
    const led = document.createElement("div");
    led.className = "keycap-led";
    if (state.config.ledModeHw === 21 || state.config.brightness === 0) {
      led.style.background = "transparent";
    } else if (state.config.ledModeHw === 20) {
      const c = state.perKeyColors[k.uiIndex] || { r: 0, g: 0, b: 0 };
      led.style.background = `rgb(${c.r}, ${c.g}, ${c.b})`;
      if (isPerKeyMode && c.r + c.g + c.b > 20) {
        dish.style.boxShadow = `inset 0 0 0 1px rgb(${c.r}, ${c.g}, ${c.b})`;
      }
    } else if (state.config.multiColor || state.config.ledModeHw === 4) {
      const hue = Math.round((k.x / 16.25) * 300);
      led.style.background = `hsl(${hue}, 90%, 60%)`;
    } else {
      led.style.background = `rgb(${state.config.red}, ${state.config.green}, ${state.config.blue})`;
    }
    dish.appendChild(led);
    el.appendChild(dish);
    keycapVisuals.set(k.uiIndex, { dish, led });

    el.addEventListener("click", () => {
      if (state.activeTab === "backlight" && state.config.ledModeHw === 20) {
        state.perKeyColors[k.uiIndex] = {
          r: state.config.red,
          g: state.config.green,
          b: state.config.blue,
        };
        renderKeyboard();
      } else {
        state.selectedUiIndex = k.uiIndex;
        if (state.activeTab !== "keymap") switchTab("keymap");
        renderKeyboard();
        renderSelectedKeyPanel();
      }
    });

    chassis.appendChild(el);
  }

  // Update Knob visual widget
  const knobEl = $("knobWidget");
  knobEl.classList.toggle("selected", state.activeTab === "knob");
  const pressDesc = describeKeycode(state.knob.press, state.lang).short || "Blank";
  const cwDesc = describeKeycode(state.knob.cw, state.lang).short || "Blank";
  $("knobWidgetSub").textContent = `${pressDesc}/${cwDesc}`;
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

function renderQuickCategories() {
  const mapping = [
    ["cat-media", MEDIA_KEYS],
    ["cat-office", OFFICE_KEYS],
    ["cat-macros", MACRO_KEYS],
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
}

function renderSelectedKeyPanel() {
  const uiIdx = state.selectedUiIndex;
  const keyMeta = NT75_LAYOUT.find((k) => k.uiIndex === uiIdx);
  if (!keyMeta) {
    $("selectedKeyEmpty").style.display = "block";
    $("selectedKeyInfo").style.display = "none";
    return;
  }

  $("selectedKeyEmpty").style.display = "none";
  $("selectedKeyInfo").style.display = "flex";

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

function assignSelectedKey(bytes, markTrns = false) {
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

  renderKeyboard();
  renderSelectedKeyPanel();
  renderMatrixInspector();
  updateUnsavedIndicator();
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

function renderMacroEditor() {
  const slotList = $("macroSlotList");
  slotList.innerHTML = "";
  state.macros.forEach((m, idx) => {
    const btn = document.createElement("button");
    btn.className = `sidebar-item${idx === state.selectedMacroIdx ? " active" : ""}`;
    const countLabel = `${m.events.length}`;
    btn.innerHTML = `<span>M${idx + 1} — ${m.name}</span><small class="muted">${countLabel}</small>`;
    btn.addEventListener("click", () => {
      state.selectedMacroIdx = idx;
      renderMacroEditor();
    });
    slotList.appendChild(btn);
  });

  const stepList = $("macroStepList");
  stepList.innerHTML = "";
  const activeMacro = state.macros[state.selectedMacroIdx];
  if (!activeMacro || activeMacro.events.length === 0) {
    const empty = document.createElement("span");
    empty.className = "muted";
    empty.textContent = t("macroEmpty");
    stepList.appendChild(empty);
    return;
  }

  activeMacro.events.forEach((ev, stepIdx) => {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.title = state.lang === "vi" ? "Nhấp để xóa bước này" : "Click to remove step";
    const arrow = ev.isUp ? "↑" : "↓";
    chip.textContent = `${hidUsageName(ev.code)} ${arrow} ${ev.delay}ms ×`;
    chip.addEventListener("click", () => {
      activeMacro.events.splice(stepIdx, 1);
      renderMacroEditor();
    });
    stepList.appendChild(chip);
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

/* ==================== KNOB EDITOR ==================== */
function getKnobActionChoices() {
  const choices = [];
  for (const k of MEDIA_KEYS) choices.push({ label: `[Media] ${k[state.lang] || k.en}`, bytes: k.bytes });
  for (const k of OFFICE_KEYS) choices.push({ label: `[Office] ${k[state.lang] || k.en}`, bytes: k.bytes });
  choices.push({ label: "Ctrl + Tab", bytes: [0x20, 0x01, 0x2b] });
  choices.push({ label: "Ctrl + Shift + Tab", bytes: [0x20, 0x03, 0x2b] });
  choices.push({ label: "Ctrl + W", bytes: [0x20, 0x01, 0x1a] });
  for (const k of STANDARD_KEYS.filter((s) => s.code !== 0)) {
    choices.push({ label: `[Key] ${k.label}`, bytes: [0x20, 0x00, k.code] });
  }
  for (const k of MOUSE_KEYS) choices.push({ label: `[Mouse] ${k[state.lang] || k.en}`, bytes: k.bytes });
  choices.push({ label: `[Off] ${state.lang === "vi" ? "Tắt chức năng" : "Disabled"}`, bytes: [0x20, 0x00, 0x00] });
  return choices;
}

function renderKnobControls() {
  const banner = $("knobStatusBanner");
  const hasAnySlot = dev.knobSlots.ccw !== null || dev.knobSlots.press !== null || dev.knobSlots.cw !== null;
  if (hasAnySlot) {
    banner.className = "alert alert-ok";
    banner.textContent = `${t("knobAutoDetected")} (↺=#${dev.knobSlots.ccw ?? "?"}, ●=#${dev.knobSlots.press ?? "?"}, ↻=#${dev.knobSlots.cw ?? "?"})`;
  } else {
    banner.className = "alert alert-warn";
    banner.textContent = t("knobNotDetectedWarn");
  }

  const presetBox = $("knobPresetList");
  presetBox.innerHTML = "";
  for (const p of KNOB_PRESETS) {
    const btn = document.createElement("button");
    btn.className = "sidebar-item";
    btn.textContent = p[state.lang] || p.en;
    btn.addEventListener("click", () => {
      state.knob.ccw = [...p.ccw];
      state.knob.press = [...p.press];
      state.knob.cw = [...p.cw];
      presetBox.querySelectorAll(".sidebar-item").forEach((b) => b.classList.toggle("active", b === btn));
      syncKnobActionSelects();
      renderKeyboard();
    });
    presetBox.appendChild(btn);
  }

  const choices = getKnobActionChoices();
  for (const [selId, key] of [["knobActionCCW", "ccw"], ["knobActionPress", "press"], ["knobActionCW", "cw"]]) {
    const sel = $(selId);
    sel.innerHTML = "";
    for (const c of choices) {
      const opt = document.createElement("option");
      opt.value = formatHexBytes(c.bytes);
      opt.textContent = c.label;
      sel.appendChild(opt);
    }
    const curHex = formatHexBytes(state.knob[key]);
    if (![...sel.options].some((o) => o.value === curHex)) {
      const opt = document.createElement("option");
      opt.value = curHex;
      opt.textContent = `${describeKeycode(state.knob[key], state.lang).full} (${curHex})`;
      sel.appendChild(opt);
    }
    sel.value = curHex;
  }

  const totalSlots = dev.defaultHwKeymap.length || 126;
  for (const [selId, key] of [["knobSlotCCW", "ccw"], ["knobSlotPress", "press"], ["knobSlotCW", "cw"]]) {
    const sel = $(selId);
    sel.innerHTML = "";
    const noneOpt = document.createElement("option");
    noneOpt.value = "";
    noneOpt.textContent = t("knobSlotSelectNone");
    sel.appendChild(noneOpt);

    for (let hw = 0; hw < totalSlots; hw++) {
      const defBytes = dev.defaultHwKeymap[hw] || [0x20, 0x00, 0x00];
      const tag = dev.hwToUi.has(hw) ? "" : " ★";
      const opt = document.createElement("option");
      opt.value = String(hw);
      opt.textContent = `#${hw} [${formatHexBytes(defBytes)}] ${describeKeycode(defBytes, state.lang).short || "Blank"}${tag}`;
      sel.appendChild(opt);
    }
    sel.value = dev.knobSlots[key] !== null ? String(dev.knobSlots[key]) : "";
  }
}

function syncKnobActionSelects() {
  $("knobActionCCW").value = formatHexBytes(state.knob.ccw);
  $("knobActionPress").value = formatHexBytes(state.knob.press);
  $("knobActionCW").value = formatHexBytes(state.knob.cw);
}

/* ==================== BACKLIGHT EDITOR ==================== */
function renderLightModeSelect() {
  const sel = $("lightModeSelect");
  sel.innerHTML = "";
  for (const m of LIGHT_MODES) {
    const opt = document.createElement("option");
    opt.value = String(m.hwValue);
    opt.textContent = m[state.lang] || m.en;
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
        syncConfigControls();
        renderKeyboard();
      });
      box.appendChild(sw);
    }
  }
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

function syncConfigControls() {
  const c = state.config;
  $("lightModeSelect").value = String(c.ledModeHw);
  $("lightBrightness").value = String(c.brightness);
  $("brightnessVal").textContent = `${c.brightness} / 4`;
  $("lightSpeed").value = String(c.speed);
  $("speedVal").textContent = `${c.speed} / 4`;
  $("dirLR").classList.toggle("active", c.direction === 0);
  $("dirRL").classList.toggle("active", c.direction === 1);
  $("lightMultiColor").checked = Boolean(c.multiColor);
  $("rgbR").value = String(c.red);
  $("rgbG").value = String(c.green);
  $("rgbB").value = String(c.blue);
  $("colorPicker").value = rgbToHex(c.red, c.green, c.blue);
  $("customGroupSelect").value = String(c.customGroup || 0);

  $("sysWinLock").checked = Boolean(c.winLock);
  $("sysWasdSwap").checked = Boolean(c.wasdSwap);
  $("sysKey6").checked = Boolean(c.key6Mode);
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
  for (const s of MUSIC_STYLES) {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s[state.lang] || s.en;
    styleSel.appendChild(opt);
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
}

function updateMusicStatusUI() {
  const badge = $("musicStatusBadge");
  const txt = $("musicStatusText");
  const stopBtn = $("btnMusicStop");
  badge.classList.toggle("connected", musicEngine.running);
  if (!musicEngine.running) {
    txt.textContent = t("musicStatusIdle");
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
    const sum = c.r + c.g + c.b;
    vis.led.style.background = sum > 6 ? `rgb(${c.r}, ${c.g}, ${c.b})` : "transparent";
    vis.dish.style.boxShadow =
      sum > 18
        ? `inset 0 0 0 1px rgba(${c.r}, ${c.g}, ${c.b}, 0.85), inset 0 -10px 14px rgba(${c.r}, ${c.g}, ${c.b}, 0.25)`
        : "";
  }
}

async function startMusicMode(source) {
  musicHwReady = false;
  try {
    if (state.config.ledModeHw !== 29) {
      state.prevLedModeHw = state.config.ledModeHw;
    }
    musicEngine.brightnessScale = Math.max(0.25, (state.config.brightness || 4) / 4);

    if (dev.connected) {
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
        if (shouldSendHw && musicHwReady && dev.connected) {
          dev.writeLiveRgbFrame(colors);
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
  musicHwReady = false;
  musicEngine.stop();
  clearMusicCanvas();
  updateMusicStatusUI();

  if (restoreHw && state.config.ledModeHw === 29) {
    state.config.ledModeHw = state.prevLedModeHw || 4;
    syncConfigControls();
    if (dev.connected) {
      try {
        await dev.exitMusicMode();
      } catch (_) {}
    }
  }
  renderKeyboard();
  if (wasRunning && restoreHw) showToast(t("msgMusicStopped"));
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

  syncConfigControls();
  renderKnobControls();
  snapshotSavedKeymap();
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
  }
  if (d0.CustomLightMode && Array.isArray(d0.CustomLightMode.LightColorInfo?.[0])) {
    const arr = d0.CustomLightMode.LightColorInfo[0];
    for (let i = 0; i < Math.min(arr.length, TOTAL_UI_SLOTS); i++) {
      state.perKeyColors[i] = { r: arr[i].Red || 0, g: arr[i].Green || 0, b: arr[i].Blue || 0 };
    }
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
  renderKnobControls();
  updateUnsavedIndicator();
  renderKeyboard();
  renderSelectedKeyPanel();
  showToast(t("msgImported"));
}

/* ==================== NAVIGATION & EVENTS ==================== */
function switchTab(tabName) {
  state.activeTab = tabName;
  $("mainTabs").querySelectorAll(".via-nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".via-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `panel-${tabName}`);
  });
  renderKeyboard();
}

function switchLightSubTab(sub) {
  state.lightSubTab = sub;
  $("lightSubTabs").querySelectorAll(".sidebar-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.sub === sub);
  });
  $("light-pane-effects").style.display = sub === "effects" ? "flex" : "none";
  $("light-pane-perkey").style.display = sub === "perkey" ? "flex" : "none";
  $("light-pane-music").style.display = sub === "music" ? "flex" : "none";
  if (sub === "perkey") {
    state.config.ledModeHw = 20;
    syncConfigControls();
  }
  if (!musicEngine.running) renderKeyboard();
}

function switchSysSubTab(sub) {
  state.sysSubTab = sub;
  $("sysSubTabs").querySelectorAll(".sidebar-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.sub === sub);
  });
  $("sys-pane-hw").style.display = sub === "hw" ? "flex" : "none";
  $("sys-pane-io").style.display = sub === "io" ? "flex" : "none";
  $("sys-pane-diag").style.display = sub === "diag" ? "flex" : "none";
}

function wireEvents() {
  if (!("hid" in navigator)) $("webhidWarning").style.display = "block";

  $("langVi").addEventListener("click", () => { state.lang = "vi"; applyLanguage(); });
  $("langEn").addEventListener("click", () => { state.lang = "en"; applyLanguage(); });

  // Connection
  $("btnConnect").addEventListener("click", async () => {
    try {
      await dev.connect();
      await pullFromDevice();
      updateConnectionUI();
      showToast(t("msgConnected"));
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
    if (musicEngine.running) await stopMusicMode(false);
    await dev.disconnect();
    updateConnectionUI();
  });

  // Main VIA tabs
  $("mainTabs").querySelectorAll(".via-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  $("knobWidget").addEventListener("click", () => switchTab("knob"));

  // Layer selector (VIA style 0 / 1 / 2)
  $("layerPills").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.activeTab !== "keymap") switchTab("keymap");
      setActiveLayer(Number(btn.dataset.layer));
    });
  });

  $("btnFlashActiveLayer").addEventListener("click", async () => {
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
          syncConfigControls();
          renderKeyboard();
        } catch (err) {
          showToast(err.message, true);
        }
      }
    });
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
  $("keyCaptureInput").addEventListener("keydown", (e) => {
    e.preventDefault();
    const hid = DOM_CODE_TO_HID[e.code];
    let mods = 0;
    if (e.ctrlKey) mods |= 0x01;
    if (e.shiftKey) mods |= 0x02;
    if (e.altKey) mods |= 0x04;
    if (e.metaKey) mods |= 0x08;
    if (hid !== undefined) {
      state.selectedModifiers = mods;
      renderModifierChips();
      $("keyCaptureInput").value = describeKeycode([0x20, mods, hid], state.lang).full;
      assignSelectedKey([0x20, mods, hid]);
    }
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

  // Onboard Hardware Macro Editor (CMD 0x15)
  $("btnMacroGenText").addEventListener("click", () => {
    const txt = $("macroTextInput").value;
    if (!txt) return;
    const activeMacro = state.macros[state.selectedMacroIdx];
    const generated = textToMacroEvents(txt, getMacroDelay());
    activeMacro.events.push(...generated);
    $("macroTextInput").value = "";
    renderMacroEditor();
  });

  $("macroKeyCapture").addEventListener("keydown", (e) => {
    e.preventDefault();
    const hid = DOM_CODE_TO_HID[e.code];
    if (hid === undefined) return;

    const delay = getMacroDelay();
    const activeMacro = state.macros[state.selectedMacroIdx];
    const mods = [];
    if (e.ctrlKey) mods.push(0xe0);
    if (e.shiftKey) mods.push(0xe1);
    if (e.altKey) mods.push(0xe2);
    if (e.metaKey) mods.push(0xe3);

    for (const m of mods) activeMacro.events.push({ code: m, isUp: false, type: 0, delay });
    activeMacro.events.push({ code: hid, isUp: false, type: 0, delay });
    activeMacro.events.push({ code: hid, isUp: true, type: 0, delay });
    for (let i = mods.length - 1; i >= 0; i--) {
      activeMacro.events.push({ code: mods[i], isUp: true, type: 0, delay });
    }

    $("macroKeyCapture").value = `${mods.map(hidUsageName).concat(hidUsageName(hid)).join(" + ")}`;
    renderMacroEditor();
  });

  $("btnMacroClear").addEventListener("click", () => {
    state.macros[state.selectedMacroIdx].events = [];
    $("macroKeyCapture").value = "";
    renderMacroEditor();
  });

  $("btnFlashMacros").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeMacros(state.macros);
      showToast(t("msgMacroSaved"));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Knob controls
  for (const [selId, key] of [["knobActionCCW", "ccw"], ["knobActionPress", "press"], ["knobActionCW", "cw"]]) {
    $(selId).addEventListener("change", (e) => {
      state.knob[key] = e.target.value.split(" ").map((h) => parseInt(h, 16));
      renderKeyboard();
    });
  }
  for (const [selId, key] of [["knobSlotCCW", "ccw"], ["knobSlotPress", "press"], ["knobSlotCW", "cw"]]) {
    $(selId).addEventListener("change", (e) => {
      dev.knobSlots[key] = e.target.value === "" ? null : Number(e.target.value);
      renderKnobControls();
    });
  }
  $("btnJumpMatrix").addEventListener("click", () => {
    switchTab("system");
    switchSysSubTab("diag");
  });
  $("btnFlashKnob").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    const hasSlot = dev.knobSlots.ccw !== null || dev.knobSlots.press !== null || dev.knobSlots.cw !== null;
    if (!hasSlot) return showToast(t("msgKnobNoSlot"), true);
    try {
      await dev.writeAllLayers(buildAllHwLayersForFlash());
      showToast(t("msgSavedKeymap"));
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
    if (val === 29) {
      switchLightSubTab("music");
    } else {
      if (musicEngine.running) stopMusicMode(false);
      renderKeyboard();
    }
  });
  $("lightBrightness").addEventListener("input", (e) => {
    state.config.brightness = Number(e.target.value);
    $("brightnessVal").textContent = `${state.config.brightness} / 4`;
    musicEngine.brightnessScale = Math.max(0.25, (state.config.brightness || 4) / 4);
    if (!musicEngine.running) renderKeyboard();
  });
  $("lightSpeed").addEventListener("input", (e) => {
    state.config.speed = Number(e.target.value);
    $("speedVal").textContent = `${state.config.speed} / 4`;
  });
  $("dirLR").addEventListener("click", () => { state.config.direction = 0; syncConfigControls(); });
  $("dirRL").addEventListener("click", () => { state.config.direction = 1; syncConfigControls(); });
  $("lightMultiColor").addEventListener("change", (e) => {
    state.config.multiColor = e.target.checked ? 1 : 0;
    renderKeyboard();
  });
  $("colorPicker").addEventListener("input", (e) => {
    setRgbFromHex(e.target.value);
    state.config.multiColor = 0;
    syncConfigControls();
    renderKeyboard();
  });
  for (const [id, ch] of [["rgbR", "red"], ["rgbG", "green"], ["rgbB", "blue"]]) {
    $(id).addEventListener("input", (e) => {
      state.config[ch] = Math.max(0, Math.min(255, Number(e.target.value) || 0));
      state.config.multiColor = 0;
      $("colorPicker").value = rgbToHex(state.config.red, state.config.green, state.config.blue);
      $("lightMultiColor").checked = false;
      renderKeyboard();
    });
  }
  $("customGroupSelect").addEventListener("change", (e) => { state.config.customGroup = Number(e.target.value); });
  $("btnFillAllRgb").addEventListener("click", () => {
    state.config.ledModeHw = 20;
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) {
      state.perKeyColors[i] = { r: state.config.red, g: state.config.green, b: state.config.blue };
    }
    syncConfigControls();
    renderKeyboard();
  });
  $("btnClearAllRgb").addEventListener("click", () => {
    state.config.ledModeHw = 20;
    for (let i = 0; i < TOTAL_UI_SLOTS; i++) state.perKeyColors[i] = { r: 0, g: 0, b: 0 };
    syncConfigControls();
    renderKeyboard();
  });
  $("btnApplyLight").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    if (musicEngine.running && state.config.ledModeHw !== 29) await stopMusicMode(false);
    try {
      await dev.writeConfig(state.config);
      showToast(t("msgSavedLight"));
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnFlashCustomRgb").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    if (musicEngine.running) await stopMusicMode(false);
    try {
      state.config.ledModeHw = 20;
      syncConfigControls();
      await dev.writeCustomRgb(state.perKeyColors, state.config.customGroup || 0);
      await dev.writeConfig(state.config);
      showToast(t("msgSavedCustomRgb"));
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

  // System sidebar & controls
  $("sysSubTabs").querySelectorAll(".sidebar-item").forEach((btn) => {
    btn.addEventListener("click", () => switchSysSubTab(btn.dataset.sub));
  });
  $("sysWinLock").addEventListener("change", (e) => { state.config.winLock = e.target.checked; });
  $("sysWasdSwap").addEventListener("change", (e) => { state.config.wasdSwap = e.target.checked; });
  $("sysKey6").addEventListener("change", (e) => { state.config.key6Mode = e.target.checked; });
  $("sysPollingRate").addEventListener("change", (e) => { state.config.pollingRate = Number(e.target.value); });
  $("btnApplySystem").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeConfig(state.config);
      showToast(t("msgSavedSystem"));
    } catch (err) {
      showToast(err.message, true);
    }
  });
  $("btnClearLog").addEventListener("click", () => { hidLogEl.innerHTML = ""; });

  // Global Save / Import / Export / Reset
  $("btnSaveAll").addEventListener("click", async () => {
    if (!dev.connected) return showToast(t("msgNeedConnect"), true);
    try {
      await dev.writeAllLayers(buildAllHwLayersForFlash());
      if (state.macros.some((m) => m.events.length > 0)) {
        await dev.writeMacros(state.macros);
      }
      if (state.config.ledModeHw === 20) {
        await dev.writeCustomRgb(state.perKeyColors, state.config.customGroup || 0);
      }
      await dev.writeConfig(state.config);
      snapshotSavedKeymap();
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
    renderKnobControls();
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

// Live TG0 / TG1 / TG2 (F16 / F17 / F18) hardware Layer switcher (~13ms via 1-byte CMD 0x06)
const TG_CODE_TO_LAYER = { F16: 0, F17: 1, F18: 2 };
let activeHwLayer = 0;

window.addEventListener("keydown", async (e) => {
  const targetLayer = TG_CODE_TO_LAYER[e.code];
  if (targetLayer === undefined) return;
  const tag = e.target && e.target.id;
  if (tag === "keyCaptureInput" || tag === "macroKeyCapture") return;
  e.preventDefault();
  if (e.repeat) return;

  const nextLayer = targetLayer === 0 ? 0 : activeHwLayer === targetLayer ? 0 : targetLayer;
  activeHwLayer = nextLayer;
  setActiveLayer(nextLayer);
  if (dev.connected) {
    dev.log("SYS", `TG${targetLayer} → Layer ${nextLayer}`);
    try {
      await dev.setActiveHardwareLayer(nextLayer, false);
    } catch (err) {
      dev.log("SYS", `TG switch error: ${err.message}`);
    }
  }
}, true);

// Bootstrap
initDefaults();
renderModifierChips();
renderColorSwatches();
syncConfigControls();
wireEvents();
applyLanguage();
renderMatrixInspector();

window.addEventListener("beforeunload", () => {
  if (musicEngine.running) musicEngine.stop();
  if (dev.connected && !dev.demoMode) dev.disconnect();
});
