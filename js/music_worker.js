/**
 * Dedicated background ticker Web Worker for NT75 Music Reactive LED (CMD 0x12).
 * Unlike requestAnimationFrame, a Web Worker keeps firing steadily when the user
 * switches to YouTube/Spotify/games or minimizes the browser window.
 */
let timerId = null;
let intervalMs = 40;

function restartTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  timerId = setInterval(() => {
    self.postMessage("tick");
  }, intervalMs);
}

self.onmessage = (e) => {
  const msg = e.data || {};
  if (msg.cmd === "start") {
    intervalMs = Math.max(20, Math.min(250, Number(msg.intervalMs) || 40));
    restartTimer();
  } else if (msg.cmd === "rate") {
    intervalMs = Math.max(20, Math.min(250, Number(msg.intervalMs) || 40));
    if (timerId !== null) restartTimer();
  } else if (msg.cmd === "stop") {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }
};
