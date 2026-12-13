# NT75 Keymap Configurator — Project Memory & Architecture Rules

## Platform Input Architecture (CRITICAL — DO NOT MIX)
The Electron desktop app intentionally uses **two separate input mechanisms** for Linux vs. Windows/macOS:

- **Linux (`process.platform === "linux"`):**
  - Uses direct `/dev/hidraw*` (`O_RDONLY | O_NONBLOCK`) monitoring + `before-input-event` forwarding (`nt75-raw-key`) + GTK3 `gtk-im-context-simple` launcher (`electron/after-pack.cjs`) to bypass Ubuntu 24.04 Wayland/Fcitx5 swallowing DOM `keydown` and X11 `XGrabKey` auto-repeat on `TG0/TG1/TG2`.
  - `isDesktopRawKeySupported()` MUST return `true` **only** when `window.nt75Desktop.platform === "linux"`.
- **Windows & macOS (`process.platform !== "linux"`):**
  - Uses **native DOM `keydown` / `keyup`** directly in `js/app.js` for Key Tester, Macro Recorder, and single-key capture.
  - **NEVER** attach `before-input-event` with `event.preventDefault()` on Windows — it breaks Key Tester and Macro Recorder keyDown/keyUp pairing on Windows Electron.
  - Uses debounced `globalShortcut` (`F16` / `F17` / `F18`) for global `TG0/TG1/TG2` hardware layer switching.

## Regression & Feature Conflict Rule (MANDATORY)
- **Before and after adding any new feature or refactoring existing logic**, always audit for **strict conflict / regression risks** with previously working features:
  - **Shared state & data pipelines:** Verify lossless round-trips (e.g. Macro `actions` <-> `events` preserving exact per-step `delay` / `holdMs` across Text, Record, Single-Key Capture, Vial Detailed, and Compact Chip modes).
  - **Hardware command & mode mappings:** Never reuse or overwrite verified `CMD 0x06` / `CMD 0x0B` / `CMD 0x15` bytes (`ledModeHw = 20` = Per-Key Custom RGB; `ledModeHw = 17` = Side/Edge LED control).
  - **Cross-platform boundaries:** Verify Linux-only input hooks never affect Windows/macOS and vice versa.
  - **UI / CSS layering:** Ensure visual overlays (e.g. Side LED rim/underglow) never obscure or tint existing interactive layers (keycaps, legends, active states).
  - Always run a targeted check (e.g. `node --check`, diff review of touched shared helpers) covering adjacent features before declaring a feature ready or tagging a release.

## Verified EVision VS11K09A Hardware Protocol Facts
- **VID/PID:** `0x320F:0x5055` (wired), `0x320F:0x5001` (2.4GHz), `UsagePage 0xFF1C / Usage 0x0092`, `Report ID 0x04`, 64-byte packet.
- **HID Session Safety:** Always serialize HID sessions via `NT75Device._cmdQueue`, wait `15 ms` before `CMD 0x02 END` and `85 ms` after `END` for 8051 Flash commit, and always send `CMD 0x13` when exiting Music Live RGB (`CMD 0x12`).
- **Lighting Modes (`CMD 0x06`):** `ledModeHw = 20` (`0x14`) is Per-Key Custom RGB (`CMD 0x0B`); `ledModeHw = 17` (`0x11`) is Side/Edge LED control (do not mix them).
- **Onboard Macros (`CMD 0x14` read / `CMD 0x15` write):**
  - 16B header (`AA 55`, `totalLen`, `count`) + `count * 2B` offset table.
  - Each macro has a **4B header** `[eventCountLo, eventCountHi, 0x00, 0x00]` + `4B` events `[delayLo, delayHi, (isDown<<7)|evType, evCode]` (last event delay = `0`).
  - Normal keys (`0x04..0x70`): `evType = 0x0A` (`0x8A` Down / `0x0A` Up), `evCode = HID usage`.
  - Modifiers (`0xE0..0xE7`): `evType = 0x09` (`0x89` Down / `0x09` Up), `evCode = 1 << (hid - 0xE0)` bitmask.
  - **5 Macro Trigger Modes (3-byte keycodes):**
    - `71 <idx> 01`: Regular (play once)
    - `71 <idx> <N>`: Stop after `N` times (`1..255`)
    - `70 <idx> 01`: Release Stop (loop while held, finish cycle)
    - `70 <idx> 02`: Press Down (toggle loop)
    - `70 <idx> 03`: Release Immediately (loop while held, stop immediately)
- **Packaging:** Electron (`electron-builder --publish never` in CI; GitHub Actions publishes releases via `softprops/action-gh-release` with `SHA256SUMS`). Keep web app 100% offline, zero external CDN dependencies.
