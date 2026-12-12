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
} = require("electron");
const path = require("path");

const NT75_VIDS = new Set([0x320f, 0x0c45]);
const ICON_PATH = path.join(__dirname, "icon.png");

let mainWindow = null;
let tray = null;
let isQuitting = false;
let rawKeyCaptureMode = { active: false, preventDefault: false };

ipcMain.on("nt75-raw-key-mode", (_event, opts) => {
  rawKeyCaptureMode = {
    active: Boolean(opts && opts.active),
    preventDefault: Boolean(opts && opts.preventDefault),
  };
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
    const exact = list.find(
      (d) =>
        d.vendorId === 0x320f &&
        (d.productId === 0x5055 || d.productId === 0x5001)
    );
    const vendorMatch = list.find((d) => NT75_VIDS.has(d.vendorId));
    const chosen = exactVendorCol || exact || vendorMatch || list[0];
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

function registerGlobalTgShortcuts() {
  const pairs = [
    ["F16", 0],
    ["F17", 1],
    ["F18", 2],
  ];
  for (const [accel, layerIdx] of pairs) {
    try {
      globalShortcut.register(accel, () => {
        // Guard against Linux X11/XWayland XGrabKey auto-repeat flooding CMD 0x06 Flash writes
        const now = Date.now();
        if (now - lastGlobalTgMs < 280) return;
        lastGlobalTgMs = now;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("nt75-global-tg", layerIdx);
        }
      });
    } catch (_) {}
  }
}

function createTray() {
  try {
    const icon = nativeImage.createFromPath(ICON_PATH).resize({ width: 16, height: 16 });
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

  // Forward raw Chromium keyDown/keyUp directly for Key Tester & Macro Recorder
  // (bypasses DOM focus quirks and Linux XWayland IME interference)
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (!rawKeyCaptureMode.active) return;
    if (input.type !== "keyDown" && input.type !== "keyUp") return;
    if (rawKeyCaptureMode.preventDefault) {
      event.preventDefault();
    }
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send("nt75-raw-key", {
        type: input.type,
        code: input.code || "",
        key: input.key || "",
        isAutoRepeat: Boolean(input.isAutoRepeat),
      });
    }
  });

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
  registerGlobalTgShortcuts();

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
  try {
    session.defaultSession.clearCache().catch(() => {});
  } catch (_) {}
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
