const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nt75Desktop", {
  isElectron: true,
  platform: process.platform,
  onGlobalTg(callback) {
    if (typeof callback !== "function") return;
    ipcRenderer.on("nt75-global-tg", (_event, layerIdx) => callback(layerIdx));
  },
  setRawKeyMode(active, preventDefault = true) {
    ipcRenderer.send("nt75-raw-key-mode", {
      active: Boolean(active),
      preventDefault: Boolean(preventDefault),
    });
  },
  onRawKey(callback) {
    if (typeof callback !== "function") return;
    ipcRenderer.on("nt75-raw-key", (_event, payload) => callback(payload));
  },
  showLayerOsd(layerIdx, subtitle = "") {
    ipcRenderer.send("nt75-show-osd", { layerIdx: Number(layerIdx) || 0, subtitle: String(subtitle || "") });
  },
});
