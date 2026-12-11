const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nt75Desktop", {
  isElectron: true,
  platform: process.platform,
  onGlobalTg(callback) {
    if (typeof callback !== "function") return;
    ipcRenderer.on("nt75-global-tg", (_event, layerIdx) => callback(layerIdx));
  },
});
