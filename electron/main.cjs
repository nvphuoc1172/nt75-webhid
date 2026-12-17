const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  session,
  globalShortcut,
  desktopCapturer,
  ipcMain,
  screen,
} = require("electron");
const fs = require("fs");
const path = require("path");

const NT75_VIDS = new Set([0x320f, 0x0c45, 0x258a]);
const ICON_PATH = path.join(__dirname, "icon.png");
const TRAY_ICON_PATH = path.join(__dirname, "tray-icon.png");

// USB HID Usage (Page 0x07) -> W3C KeyboardEvent.code
const HID_USAGE_TO_DOM_CODE = {
  0x04: "KeyA", 0x05: "KeyB", 0x06: "KeyC", 0x07: "KeyD", 0x08: "KeyE", 0x09: "KeyF",
  0x0a: "KeyG", 0x0b: "KeyH", 0x0c: "KeyI", 0x0d: "KeyJ", 0x0e: "KeyK", 0x0f: "KeyL",
  0x10: "KeyM", 0x11: "KeyN", 0x12: "KeyO", 0x13: "KeyP", 0x14: "KeyQ", 0x15: "KeyR",
  0x16: "KeyS", 0x17: "KeyT", 0x18: "KeyU", 0x19: "KeyV", 0x1a: "KeyW", 0x1b: "KeyX",
  0x1c: "KeyY", 0x1d: "KeyZ",
  0x1e: "Digit1", 0x1f: "Digit2", 0x20: "Digit3", 0x21: "Digit4", 0x22: "Digit5",
  0x23: "Digit6", 0x24: "Digit7", 0x25: "Digit8", 0x26: "Digit9", 0x27: "Digit0",
  0x28: "Enter", 0x29: "Escape", 0x2a: "Backspace", 0x2b: "Tab", 0x2c: "Space",
  0x2d: "Minus", 0x2e: "Equal", 0x2f: "BracketLeft", 0x30: "BracketRight",
  0x31: "Backslash", 0x32: "IntlHash", 0x33: "Semicolon", 0x34: "Quote", 0x35: "Backquote",
  0x36: "Comma", 0x37: "Period", 0x38: "Slash", 0x39: "CapsLock",
  0x3a: "F1", 0x3b: "F2", 0x3c: "F3", 0x3d: "F4", 0x3e: "F5", 0x3f: "F6",
  0x40: "F7", 0x41: "F8", 0x42: "F9", 0x43: "F10", 0x44: "F11", 0x45: "F12",
  0x46: "PrintScreen", 0x47: "ScrollLock", 0x48: "Pause", 0x49: "Insert",
  0x4a: "Home", 0x4b: "PageUp", 0x4c: "Delete", 0x4d: "End", 0x4e: "PageDown",
  0x4f: "ArrowRight", 0x50: "ArrowLeft", 0x51: "ArrowDown", 0x52: "ArrowUp",
  0x53: "NumLock", 0x54: "NumpadDivide", 0x55: "NumpadMultiply",
  0x56: "NumpadSubtract", 0x57: "NumpadAdd", 0x58: "NumpadEnter",
  0x59: "Numpad1", 0x5a: "Numpad2", 0x5b: "Numpad3", 0x5c: "Numpad4",
  0x5d: "Numpad5", 0x5e: "Numpad6", 0x5f: "Numpad7", 0x60: "Numpad8",
  0x61: "Numpad9", 0x62: "Numpad0", 0x63: "NumpadDecimal", 0x64: "IntlBackslash",
  0x65: "ContextMenu",
  0x68: "F13", 0x69: "F14", 0x6a: "F15", 0x6b: "F16", 0x6c: "F17", 0x6d: "F18",
  0x6e: "F19", 0x6f: "F20", 0x70: "F21",
  0xe0: "ControlLeft", 0xe1: "ShiftLeft", 0xe2: "AltLeft", 0xe3: "MetaLeft",
  0xe4: "ControlRight", 0xe5: "ShiftRight", 0xe6: "AltRight", 0xe7: "MetaRight",
};

const HID_TG_USAGE_TO_LAYER = { 0x6b: 0, 0x6c: 1, 0x6d: 2 };

let mainWindow = null;
let osdWindow = null;
let osdHideTimer = null;
let tray = null;
let isQuitting = false;
let rawKeyCaptureMode = { active: false, preventDefault: false };

function showDesktopLayerOsd(layerIdx = 0, subtitle = "") {
  try {
    const colors = ["#e05a6d", "#a855f7", "#60a5fa"];
    const color = colors[layerIdx] || colors[0];
    const safeSub = String(subtitle || "").replace(/[<>&"]/g, "");
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box;margin:0;padding:0}
      html,body{width:100%;height:100%;background:transparent;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center}
      .pill{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 14px;border-radius:12px;background:rgba(20,20,28,0.92);border:1.5px solid ${color};box-shadow:0 8px 24px rgba(0,0,0,0.55);color:#fff}
      .dot{width:11px;height:11px;border-radius:50%;background:${color};box-shadow:0 0 10px ${color};flex-shrink:0}
      .txt{display:flex;flex-direction:column;line-height:1.2}
      .txt strong{font-size:13.5px;letter-spacing:.7px}
      .txt span{font-size:11.5px;color:#a0a0b2}
    </style></head><body><div class="pill"><span class="dot"></span><div class="txt"><strong>LAYER ${layerIdx}</strong><span>${safeSub}</span></div></div></body></html>`;

    const wa = screen.getPrimaryDisplay().workArea;
    const w = 230;
    const h = 68;
    const x = Math.round(wa.x + wa.width - w - 24);
    const y = Math.round(wa.y + wa.height - h - 24);

    if (!osdWindow || osdWindow.isDestroyed()) {
      osdWindow = new BrowserWindow({
        width: w,
        height: h,
        x,
        y,
        frame: false,
        transparent: true,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        closable: false,
        focusable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: false,
        show: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false },
      });
      osdWindow.setIgnoreMouseEvents(true);
      osdWindow.setAlwaysOnTop(true, "screen-saver");
    } else {
      osdWindow.setBounds({ x, y, width: w, height: h });
    }

    osdWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    osdWindow.showInactive();
    if (osdHideTimer) clearTimeout(osdHideTimer);
    osdHideTimer = setTimeout(() => {
      osdHideTimer = null;
      if (osdWindow && !osdWindow.isDestroyed()) osdWindow.hide();
    }, 1250);
  } catch (_) {}
}

ipcMain.on("nt75-show-osd", (_event, payload) => {
  showDesktopLayerOsd(payload && payload.layerIdx, payload && payload.subtitle);
});

ipcMain.on("nt75-raw-key-mode", (_event, opts) => {
  rawKeyCaptureMode = {
    active: Boolean(opts && opts.active),
    preventDefault: Boolean(opts && opts.preventDefault),
  };
  updateLinuxHidrawPollRate();
});

// Ensure single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function setupWebHidPermissions() {
  const ses = session.defaultSession;

  // Auto-select the NT75 vendor HID interface (UsagePage 0xFF1C) without browser chooser popup
  ses.on("select-hid-device", (event, details, callback) => {
    event.preventDefault();
    const list = details.deviceList || [];
    const exactVendorCol = list.find(
      (d) =>
        d.vendorId === 0x320f &&
        (d.productId === 0x5055 || d.productId === 0x5001) &&
        Array.isArray(d.collections) &&
        d.collections.some((c) => c.usagePage === 0xff1c)
    );
    const exactF75Col = list.find(
      (d) =>
        d.vendorId === 0x258a &&
        (d.productId === 0x019d || d.productId === 0x0150) &&
        Array.isArray(d.collections) &&
        d.collections.some((c) => c.usagePage === 0xff00 && c.usage === 0x0001)
    );
    const exact = list.find(
      (d) =>
        (d.vendorId === 0x320f && (d.productId === 0x5055 || d.productId === 0x5001)) ||
        (d.vendorId === 0x258a && (d.productId === 0x019d || d.productId === 0x0150))
    );
    const vendorMatch = list.find((d) => NT75_VIDS.has(d.vendorId));
    const chosen = exactVendorCol || exactF75Col || exact || vendorMatch || list[0];
    callback(chosen ? chosen.deviceId : "");
  });

  ses.setDevicePermissionHandler((details) => {
    if (details.deviceType === "hid") {
      return NT75_VIDS.has(details.device?.vendorId);
    }
    return false;
  });

  ses.setPermissionCheckHandler((_wc, permission) => {
    if (permission === "hid" || permission === "media") return true;
    return false;
  });

  // Enable System Audio loopback capture for Music Reactive LED inside Electron
  ses.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ["screen"] });
      if (sources.length > 0) {
        callback({ video: sources[0], audio: "loopback" });
      } else {
        callback({});
      }
    } catch (_) {
      callback({});
    }
  });
}

let lastGlobalTgMs = 0;
let globalTgRegistered = false;
let globalTgPendingTimer = null;

function registerGlobalTgShortcuts() {
  if (globalTgRegistered) return;
  const pairs = [
    ["F16", 0],
    ["F17", 1],
    ["F18", 2],
  ];
  for (const [accel, layerIdx] of pairs) {
    try {
      globalShortcut.register(accel, () => {
        // Guard against auto-repeat & allow physical finger release before CMD 0x06 swaps 8051 matrix
        const now = Date.now();
        if (now - lastGlobalTgMs < 450) return;
        lastGlobalTgMs = now;
        if (globalTgPendingTimer) clearTimeout(globalTgPendingTimer);
        globalTgPendingTimer = setTimeout(() => {
          globalTgPendingTimer = null;
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send("nt75-global-tg", layerIdx);
          }
        }, 95);
      });
    } catch (_) {}
  }
  globalTgRegistered = true;
}

function unregisterGlobalTgShortcuts() {
  if (!globalTgRegistered) return;
  try {
    globalShortcut.unregister("F16");
    globalShortcut.unregister("F17");
    globalShortcut.unregister("F18");
  } catch (_) {}
  globalTgRegistered = false;
}

/* ==================== LINUX DIRECT NT75 HIDRAW MONITOR ==================== */
// On Linux, opens NT75 /dev/hidraw* in O_RDONLY | O_NONBLOCK (coexists seamlessly with WebHID O_RDWR):
//   1. Detects TG0/TG1/TG2 (F16/F17/F18) directly from USB hardware edges and triggers CMD 0x06 ONLY
//      after physical KeyUp (+25ms settle), eliminating X11 XGrabKey auto-repeat & layer-bounce loops.
//   2. Streams exact hardware keyDown/keyUp (NKRO + Boot modifiers) to Key Tester & Macro Recorder
//      ONLY when mainWindow is focused & capture mode is active (zero IME/Wayland keyDown drops).
const linuxHid = {
  nkro: null, // { fd, path, prev: Set<number> }
  boot: null, // { fd, path, prevMods: number, prevKeys: Set<number> }
  buf: Buffer.alloc(64),
  pollTimer: null,
  pollMs: 0,
  rescanTimer: null,
  pendingTgLayer: null,
  tgCooldownUntil: 0,
  tgFireTimer: null,
};

const DESC_NKRO_SIG = Buffer.from([0x85, 0x01, 0x05, 0x07, 0x19, 0x04]);
const DESC_BOOT_MOD_SIG = Buffer.from([0x05, 0x07, 0x19, 0xe0, 0x29, 0xe7]);
const DESC_RID1_SIG = Buffer.from([0x85, 0x01]);

function closeHidInterface(slot) {
  const info = linuxHid[slot];
  if (!info) return;
  try {
    fs.closeSync(info.fd);
  } catch (_) {}
  linuxHid[slot] = null;
}

function openLinuxHidInterface(devPath, slot) {
  try {
    const fd = fs.openSync(devPath, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
    // Drain any stale reports already buffered in kernel hidraw queue
    for (let i = 0; i < 64; i++) {
      try {
        const n = fs.readSync(fd, linuxHid.buf, 0, 64, null);
        if (n <= 0) break;
      } catch (err) {
        if (err && (err.code === "EAGAIN" || err.code === "EWOULDBLOCK")) break;
        break;
      }
    }
    linuxHid[slot] =
      slot === "nkro"
        ? { fd, path: devPath, prev: new Set() }
        : { fd, path: devPath, prevMods: 0, prevKeys: new Set() };
    return true;
  } catch (_) {
    return false;
  }
}

function scanLinuxNt75Hidraw() {
  if (process.platform !== "linux") return;
  if (linuxHid.nkro && linuxHid.boot) return;

  let entries = [];
  try {
    entries = fs.readdirSync("/sys/class/hidraw");
  } catch (_) {
    return;
  }

  for (const name of entries) {
    if (!name.startsWith("hidraw")) continue;
    try {
      const uevent = fs.readFileSync(`/sys/class/hidraw/${name}/device/uevent`, "utf8").toUpperCase();
      const isNt75 =
        uevent.includes("0000320F:00005055") ||
        uevent.includes("0000320F:00005001") ||
        uevent.includes("00000C45:");
      if (!isNt75) continue;

      const desc = fs.readFileSync(`/sys/class/hidraw/${name}/device/report_descriptor`);
      const devPath = `/dev/${name}`;
      if (!linuxHid.nkro && desc.includes(DESC_NKRO_SIG)) {
        openLinuxHidInterface(devPath, "nkro");
      } else if (!linuxHid.boot && desc.includes(DESC_BOOT_MOD_SIG) && !desc.includes(DESC_RID1_SIG)) {
        openLinuxHidInterface(devPath, "boot");
      }
    } catch (_) {}
  }

  // Prefer direct hidraw KeyUp detection over X11 XGrabKey globalShortcut on Linux
  if (linuxHid.nkro || linuxHid.boot) {
    unregisterGlobalTgShortcuts();
  } else {
    registerGlobalTgShortcuts();
  }
  updateLinuxHidrawPollRate();
}

function emitLinuxHidKeyEdge(usage, isUp) {
  // 1. Hardware TG0 (F16=0x6B) / TG1 (F17=0x6C) / TG2 (F18=0x6D): switch strictly on physical KeyUp!
  const tgLayer = HID_TG_USAGE_TO_LAYER[usage];
  if (tgLayer !== undefined) {
    const now = Date.now();
    if (!isUp) {
      if (now >= linuxHid.tgCooldownUntil) {
        linuxHid.pendingTgLayer = tgLayer;
      }
    } else if (linuxHid.pendingTgLayer === tgLayer) {
      linuxHid.pendingTgLayer = null;
      if (now >= linuxHid.tgCooldownUntil) {
        linuxHid.tgCooldownUntil = now + 450;
        if (linuxHid.tgFireTimer) clearTimeout(linuxHid.tgFireTimer);
        linuxHid.tgFireTimer = setTimeout(() => {
          linuxHid.tgFireTimer = null;
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send("nt75-global-tg", tgLayer);
          }
        }, 25);
      }
    }
    return;
  }

  // 2. Normal & modifier keys: ONLY forward when user actively opened Key Tester / Macro Recorder
  //    AND the configurator window is focused (never monitors typing in other apps!).
  if (!rawKeyCaptureMode.active) return;
  if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isFocused()) return;

  const code = HID_USAGE_TO_DOM_CODE[usage];
  if (!code) return;
  mainWindow.webContents.send("nt75-raw-key", {
    type: isUp ? "keyUp" : "keyDown",
    code,
    key: code,
    isAutoRepeat: false,
    source: "hidraw",
  });
}

function drainLinuxHidrawOnce() {
  const buf = linuxHid.buf;

  // Drain NKRO interface (Report ID 0x01 = 16-byte bitmap for HID usages 0x04..0x70)
  if (linuxHid.nkro) {
    const nk = linuxHid.nkro;
    for (let reads = 0; reads < 32; reads++) {
      let n = 0;
      try {
        n = fs.readSync(nk.fd, buf, 0, 64, null);
      } catch (err) {
        if (err && (err.code === "EAGAIN" || err.code === "EWOULDBLOCK")) break;
        closeHidInterface("nkro");
        break;
      }
      if (n <= 0) break;
      if (n >= 16 && buf[0] === 0x01) {
        const cur = new Set();
        for (let i = 0; i <= 108; i++) {
          if (buf[1 + (i >> 3)] & (1 << (i & 7))) {
            cur.add(0x04 + i);
          }
        }
        for (const u of cur) {
          if (!nk.prev.has(u)) emitLinuxHidKeyEdge(u, false);
        }
        for (const u of nk.prev) {
          if (!cur.has(u)) emitLinuxHidKeyEdge(u, true);
        }
        nk.prev = cur;
      }
    }
  }

  // Drain Boot Keyboard interface (8-byte report: byte[0]=modifiers 0xE0..0xE7, byte[2..7]=6KRO keys)
  if (linuxHid.boot) {
    const bt = linuxHid.boot;
    for (let reads = 0; reads < 32; reads++) {
      let n = 0;
      try {
        n = fs.readSync(bt.fd, buf, 0, 64, null);
      } catch (err) {
        if (err && (err.code === "EAGAIN" || err.code === "EWOULDBLOCK")) break;
        closeHidInterface("boot");
        break;
      }
      if (n <= 0) break;
      if (n === 8) {
        const mods = buf[0];
        const diffMods = mods ^ bt.prevMods;
        if (diffMods) {
          for (let b = 0; b < 8; b++) {
            const bit = 1 << b;
            if (diffMods & bit) {
              emitLinuxHidKeyEdge(0xe0 + b, (mods & bit) === 0);
            }
          }
          bt.prevMods = mods;
        }
        const curKeys = new Set();
        for (let i = 2; i < 8; i++) {
          const u = buf[i];
          if (u > 0x03) curKeys.add(u);
        }
        for (const u of curKeys) {
          if (!bt.prevKeys.has(u)) emitLinuxHidKeyEdge(u, false);
        }
        for (const u of bt.prevKeys) {
          if (!curKeys.has(u)) emitLinuxHidKeyEdge(u, true);
        }
        bt.prevKeys = curKeys;
      }
    }
  }
}

function updateLinuxHidrawPollRate() {
  if (process.platform !== "linux") return;
  const hasAny = Boolean(linuxHid.nkro || linuxHid.boot);
  const desiredMs = !hasAny ? 0 : rawKeyCaptureMode.active ? 4 : 18;
  if (desiredMs === linuxHid.pollMs) return;
  if (linuxHid.pollTimer) {
    clearInterval(linuxHid.pollTimer);
    linuxHid.pollTimer = null;
  }
  linuxHid.pollMs = desiredMs;
  if (desiredMs > 0) {
    linuxHid.pollTimer = setInterval(drainLinuxHidrawOnce, desiredMs);
  }
}

function startLinuxHidrawMonitor() {
  if (process.platform !== "linux") return;
  scanLinuxNt75Hidraw();
  if (!linuxHid.rescanTimer) {
    linuxHid.rescanTimer = setInterval(scanLinuxNt75Hidraw, 2000);
  }
}

function stopLinuxHidrawMonitor() {
  if (linuxHid.pollTimer) {
    clearInterval(linuxHid.pollTimer);
    linuxHid.pollTimer = null;
    linuxHid.pollMs = 0;
  }
  if (linuxHid.rescanTimer) {
    clearInterval(linuxHid.rescanTimer);
    linuxHid.rescanTimer = null;
  }
  if (linuxHid.tgFireTimer) {
    clearTimeout(linuxHid.tgFireTimer);
    linuxHid.tgFireTimer = null;
  }
  closeHidInterface("nkro");
  closeHidInterface("boot");
}

function createTray() {
  try {
    const iconFile = fs.existsSync(TRAY_ICON_PATH) ? TRAY_ICON_PATH : ICON_PATH;
    const icon = nativeImage.createFromPath(iconFile).resize({ width: 22, height: 22 });
    tray = new Tray(icon);
    tray.setToolTip("NT75 Keymap Configurator");
    const contextMenu = Menu.buildFromTemplate([
      {
        label: "Mở NT75 Keymap Configurator",
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      { type: "separator" },
      {
        label: "Thoát hoàn toàn",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(contextMenu);
    tray.on("double-click", () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (_) {
    tray = null;
  }
}

function createWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: "NT75 Keymap Configurator",
    backgroundColor: "#0e0e13",
    icon: ICON_PATH,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false, // Keep Music LED & WebHID responsive when minimized
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "index.html"));

  // Forward raw Chromium keyDown/keyUp ONLY on Linux (workaround for Wayland/Fcitx5
  // swallowing DOM keydown). On Windows/macOS, native DOM keydown/keyup works directly
  // without before-input-event preventDefault quirks or IPC latency.
  if (process.platform === "linux") {
    mainWindow.webContents.on("before-input-event", (event, input) => {
      if (!rawKeyCaptureMode.active) return;
      if (input.type !== "keyDown" && input.type !== "keyUp") return;
      if (rawKeyCaptureMode.preventDefault && input.code) {
        event.preventDefault();
      }
      if (!mainWindow.isDestroyed() && (input.code || input.key)) {
        mainWindow.webContents.send("nt75-raw-key", {
          type: input.type,
          code: input.code || "",
          key: input.key || "",
          isAutoRepeat: Boolean(input.isAutoRepeat),
          source: "electron",
        });
      }
    });
  }

  // Minimize to tray on close so global TG0/TG1/TG2 & Music LED keep working
  mainWindow.on("close", (event) => {
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

app.whenReady().then(() => {
  setupWebHidPermissions();
  createWindow();
  createTray();
  if (process.platform === "linux") {
    startLinuxHidrawMonitor();
  } else {
    registerGlobalTgShortcuts();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  if (osdHideTimer) clearTimeout(osdHideTimer);
  if (osdWindow && !osdWindow.isDestroyed()) {
    try { osdWindow.destroy(); } catch (_) {}
    osdWindow = null;
  }
  stopLinuxHidrawMonitor();
  try {
    session.defaultSession.clearCache().catch(() => {});
  } catch (_) {}
});

app.on("will-quit", () => {
  stopLinuxHidrawMonitor();
  unregisterGlobalTgShortcuts();
  globalShortcut.unregisterAll();
});
