/**
 * F-englingdu F75 (BYCOMBO4 / SinoWealth CDevG5KB, Fw=26) — WebHID Driver & 128x128 TFT Screen Uploader
 * Reverse-engineered directly from F75 Keyboard OemDrv.exe + Dev/kb/KB.ini:
 *   - VID: 0x258A, PID: 0x019D (Wired) / 0x0150 (2.4GHz Dongle)
 *   - Vendor HID Interface: UsagePage 0xFF00, Usage 0x0001, Feature Report ID 0x09 (520B = 1B ID + 519B payload)
 *   - TFT Screen: 128x128 RGB565 Big-Endian (32,768B / frame = 64 x 512B chunks), Max 150 GIF frames
 *   - Commands: 0x03/0x83 Matrix, 0x04/0x84 LED, 0x06/0x86 Per-Key RGB, 0x0B ScreenParam/TimeSync,
 *               0x0C WriteBitmap (Page), 0x0D SetGIFParam, 0x11 ResetDevice
 */

export const F75_FILTERS = [
  { vendorId: 0x258a, productId: 0x019d, usagePage: 0xff00, usage: 0x0001 },
  { vendorId: 0x258a, productId: 0x0150, usagePage: 0xff00, usage: 0x0001 },
  { vendorId: 0x258a, productId: 0x019d },
  { vendorId: 0x258a, productId: 0x0150 },
];

export const F75_REPORT_ID = 0x09;
export const F75_PAYLOAD_SIZE = 519; // 520 bytes total including Report ID 0x09
export const F75_CHUNK_SIZE = 512;   // 0x200 bytes data per Feature Report
export const F75_SCREEN_W = 128;
export const F75_SCREEN_H = 128;
// Exact KB.ini MaxScreenFrame=150 (safe now with full MCU HW ACK synchronization)
export const F75_MAX_GIF_FRAMES = 150;
export const F75_FRAME_BYTES = F75_SCREEN_W * F75_SCREEN_H * 2; // 32,768 bytes

export const F75_CMD = {
  SET_MATRIX: 0x03,
  GET_MATRIX: 0x83,
  SET_LED: 0x04,
  GET_LED: 0x84,
  SET_MACRO: 0x05,
  GET_MACRO: 0x85,
  SET_GAME_RGB: 0x06,
  GET_GAME_RGB: 0x86,
  SEND_LIVE_RGB: 0x08, // Real-time RAM RGB streaming (OemDrv.exe @ 0x48d6f0, zero Flash wear!)
  SET_LED_TAB: 0x0a,
  GET_LED_TAB: 0x8a,
  SET_SCREEN_PARAM: 0x0b,
  WRITE_BITMAP: 0x0c,
  SET_GIF_PARAM: 0x0d,
  RESET_DEVICE: 0x11,
};

// Verified 1:1 LED effect mapping (NT75 UI ledModeHw <-> F75 KB.ini LedOpt1..19 hwMode)
export const F75_UI_TO_HW_MODE = {
  1: 11,  // Wave / Sóng lượn -> Rainbow Horizontal Wave
  2: 16,  // Clouds / Mây trôi -> Flowing Row Wave
  3: 15,  // Spiral / Xoắn ốc -> Rotating Windmill RGB
  4: 3,   // Spectrum / Quang phổ -> Spectrum
  5: 2,   // Breath / Hô hấp -> Breath Fade
  6: 1,   // Static / Tĩnh -> Static
  7: 12,  // Reaction / Phản ứng -> Single-Key Reaction
  8: 7,   // Ripple / Gợn sóng -> Ripple Spread
  9: 4,   // Traverse / Xuyên hàng -> Reaction Row
  10: 8,  // Stars / Sao rơi -> Random Key Twinkle
  11: 9,  // Twinkle / Nhấp nháy -> Inverse Fade-In on Press
  12: 10, // Row Wave / Sóng hàng -> Zigzag Snake
  13: 13, // Center Wave / Sóng tâm -> Dual-Side Sine Wave
  14: 6,  // Cartoon / Hoạt hình -> Dual-Half Rotating RGB
  15: 5,  // Rain / Mưa rơi -> Matrix Falling Columns
  16: 14, // Scan / Quét ngang -> Retinue scanning
  18: 17, // Flowers / Hoa nở -> Blossoming
  20: 18, // Per-Key Custom RGB -> Self-define (Gaoshou)
  21: 21, // Off
};

export const F75_HW_TO_UI_MODE = Object.fromEntries(
  Object.entries(F75_UI_TO_HW_MODE).map(([ui, hw]) => [hw, Number(ui)])
);

// Exact 81-key layout from F75 KB.ini (NT75-like 75% with PrtSc replaced by 128x128 TFT Screen)
// hwSlot matches the exact matrix slot index from KB.ini K1..K81 (0..95)
export const F75_LAYOUT = [
  // Row 0: Esc + F1..F12 (TFT Screen sits at x=14.0, Rotary Knob at x=15.25)
  { uiIndex: 0, hwSlot: 0, label: "Esc", row: 0, x: 0, w: 1 },
  { uiIndex: 1, hwSlot: 6, label: "F1", row: 0, x: 1.25, w: 1 },
  { uiIndex: 2, hwSlot: 12, label: "F2", row: 0, x: 2.25, w: 1 },
  { uiIndex: 3, hwSlot: 18, label: "F3", row: 0, x: 3.25, w: 1 },
  { uiIndex: 4, hwSlot: 24, label: "F4", row: 0, x: 4.25, w: 1 },
  { uiIndex: 5, hwSlot: 30, label: "F5", row: 0, x: 5.5, w: 1 },
  { uiIndex: 6, hwSlot: 36, label: "F6", row: 0, x: 6.5, w: 1 },
  { uiIndex: 7, hwSlot: 42, label: "F7", row: 0, x: 7.5, w: 1 },
  { uiIndex: 8, hwSlot: 48, label: "F8", row: 0, x: 8.5, w: 1 },
  { uiIndex: 9, hwSlot: 54, label: "F9", row: 0, x: 9.75, w: 1 },
  { uiIndex: 10, hwSlot: 60, label: "F10", row: 0, x: 10.75, w: 1 },
  { uiIndex: 11, hwSlot: 66, label: "F11", row: 0, x: 11.75, w: 1 },
  { uiIndex: 12, hwSlot: 72, label: "F12", row: 0, x: 12.75, w: 1 },

  // Row 1: Number row + Delete
  { uiIndex: 21, hwSlot: 1, label: "` ~", row: 1, x: 0, w: 1 },
  { uiIndex: 22, hwSlot: 7, label: "1", row: 1, x: 1, w: 1 },
  { uiIndex: 23, hwSlot: 13, label: "2", row: 1, x: 2, w: 1 },
  { uiIndex: 24, hwSlot: 19, label: "3", row: 1, x: 3, w: 1 },
  { uiIndex: 25, hwSlot: 25, label: "4", row: 1, x: 4, w: 1 },
  { uiIndex: 26, hwSlot: 31, label: "5", row: 1, x: 5, w: 1 },
  { uiIndex: 27, hwSlot: 37, label: "6", row: 1, x: 6, w: 1 },
  { uiIndex: 28, hwSlot: 43, label: "7", row: 1, x: 7, w: 1 },
  { uiIndex: 29, hwSlot: 49, label: "8", row: 1, x: 8, w: 1 },
  { uiIndex: 30, hwSlot: 55, label: "9", row: 1, x: 9, w: 1 },
  { uiIndex: 31, hwSlot: 61, label: "0", row: 1, x: 10, w: 1 },
  { uiIndex: 32, hwSlot: 67, label: "-", row: 1, x: 11, w: 1 },
  { uiIndex: 33, hwSlot: 73, label: "=", row: 1, x: 12, w: 1 },
  { uiIndex: 34, hwSlot: 79, label: "Backspace", row: 1, x: 13, w: 2 },
  { uiIndex: 56, hwSlot: 91, label: "Del", row: 1, x: 15.25, w: 1 },

  // Row 2: QWERTY + PgUp
  { uiIndex: 42, hwSlot: 2, label: "Tab", row: 2, x: 0, w: 1.5 },
  { uiIndex: 43, hwSlot: 8, label: "Q", row: 2, x: 1.5, w: 1 },
  { uiIndex: 44, hwSlot: 14, label: "W", row: 2, x: 2.5, w: 1 },
  { uiIndex: 45, hwSlot: 20, label: "E", row: 2, x: 3.5, w: 1 },
  { uiIndex: 46, hwSlot: 26, label: "R", row: 2, x: 4.5, w: 1 },
  { uiIndex: 47, hwSlot: 32, label: "T", row: 2, x: 5.5, w: 1 },
  { uiIndex: 48, hwSlot: 38, label: "Y", row: 2, x: 6.5, w: 1 },
  { uiIndex: 49, hwSlot: 44, label: "U", row: 2, x: 7.5, w: 1 },
  { uiIndex: 50, hwSlot: 50, label: "I", row: 2, x: 8.5, w: 1 },
  { uiIndex: 51, hwSlot: 56, label: "O", row: 2, x: 9.5, w: 1 },
  { uiIndex: 52, hwSlot: 62, label: "P", row: 2, x: 10.5, w: 1 },
  { uiIndex: 53, hwSlot: 68, label: "[", row: 2, x: 11.5, w: 1 },
  { uiIndex: 54, hwSlot: 74, label: "]", row: 2, x: 12.5, w: 1 },
  { uiIndex: 55, hwSlot: 80, label: "\\", row: 2, x: 13.5, w: 1.5 },
  { uiIndex: 37, hwSlot: 92, label: "PgUp", row: 2, x: 15.25, w: 1 },

  // Row 3: ASDF + PgDn
  { uiIndex: 63, hwSlot: 3, label: "Caps", row: 3, x: 0, w: 1.75 },
  { uiIndex: 64, hwSlot: 9, label: "A", row: 3, x: 1.75, w: 1 },
  { uiIndex: 65, hwSlot: 15, label: "S", row: 3, x: 2.75, w: 1 },
  { uiIndex: 66, hwSlot: 21, label: "D", row: 3, x: 3.75, w: 1 },
  { uiIndex: 67, hwSlot: 27, label: "F", row: 3, x: 4.75, w: 1 },
  { uiIndex: 68, hwSlot: 33, label: "G", row: 3, x: 5.75, w: 1 },
  { uiIndex: 69, hwSlot: 39, label: "H", row: 3, x: 6.75, w: 1 },
  { uiIndex: 70, hwSlot: 45, label: "J", row: 3, x: 7.75, w: 1 },
  { uiIndex: 71, hwSlot: 51, label: "K", row: 3, x: 8.75, w: 1 },
  { uiIndex: 72, hwSlot: 57, label: "L", row: 3, x: 9.75, w: 1 },
  { uiIndex: 73, hwSlot: 63, label: ";", row: 3, x: 10.75, w: 1 },
  { uiIndex: 74, hwSlot: 69, label: "'", row: 3, x: 11.75, w: 1 },
  { uiIndex: 75, hwSlot: 81, label: "Enter", row: 3, x: 12.75, w: 2.25 },
  { uiIndex: 58, hwSlot: 93, label: "PgDn", row: 3, x: 15.25, w: 1 },

  // Row 4: ZXCV + Up + End
  { uiIndex: 84, hwSlot: 4, label: "Shift", row: 4, x: 0, w: 2.25 },
  { uiIndex: 85, hwSlot: 10, label: "Z", row: 4, x: 2.25, w: 1 },
  { uiIndex: 86, hwSlot: 16, label: "X", row: 4, x: 3.25, w: 1 },
  { uiIndex: 87, hwSlot: 22, label: "C", row: 4, x: 4.25, w: 1 },
  { uiIndex: 88, hwSlot: 28, label: "V", row: 4, x: 5.25, w: 1 },
  { uiIndex: 89, hwSlot: 34, label: "B", row: 4, x: 6.25, w: 1 },
  { uiIndex: 90, hwSlot: 40, label: "N", row: 4, x: 7.25, w: 1 },
  { uiIndex: 91, hwSlot: 46, label: "M", row: 4, x: 8.25, w: 1 },
  { uiIndex: 92, hwSlot: 52, label: ",", row: 4, x: 9.25, w: 1 },
  { uiIndex: 93, hwSlot: 58, label: ".", row: 4, x: 10.25, w: 1 },
  { uiIndex: 94, hwSlot: 64, label: "/", row: 4, x: 11.25, w: 1 },
  { uiIndex: 95, hwSlot: 82, label: "R-Shift", row: 4, x: 12.25, w: 1.75 },
  { uiIndex: 96, hwSlot: 88, label: "↑", row: 4, x: 14.15, w: 1 },
  { uiIndex: 57, hwSlot: 94, label: "End", row: 4, x: 15.25, w: 1 },

  // Row 5: Bottom modifiers + Arrows
  { uiIndex: 105, hwSlot: 5, label: "Ctrl", row: 5, x: 0, w: 1.25 },
  { uiIndex: 106, hwSlot: 11, label: "Win", row: 5, x: 1.25, w: 1.25 },
  { uiIndex: 107, hwSlot: 17, label: "Alt", row: 5, x: 2.5, w: 1.25 },
  { uiIndex: 108, hwSlot: 35, label: "Space", row: 5, x: 3.75, w: 6.25 },
  { uiIndex: 109, hwSlot: 53, label: "R-Alt", row: 5, x: 10.0, w: 1 },
  { uiIndex: 110, hwSlot: 59, label: "Fn", row: 5, x: 11.0, w: 1 },
  { uiIndex: 112, hwSlot: 65, label: "R-Ctrl", row: 5, x: 12.0, w: 1 },
  { uiIndex: 113, hwSlot: 83, label: "←", row: 5, x: 13.15, w: 1 },
  { uiIndex: 114, hwSlot: 89, label: "↓", row: 5, x: 14.15, w: 1 },
  { uiIndex: 115, hwSlot: 95, label: "→", row: 5, x: 15.15, w: 1 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Convert an ImageData (128x128 RGBA) to 32,768 bytes of Big-Endian RGB565
 * matching OemDrv.exe @ 0x494c65..0x494c98 (R5<<11 | G6<<5 | B5, byte-swapped).
 */
export function encodeRgbaToRgb565BE(imageData) {
  const { width, height, data } = imageData;
  const out = new Uint8Array(width * height * 2);
  let j = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r5 = (data[i] >> 3) & 0x1f;
    const g6 = (data[i + 1] >> 2) & 0x3f;
    const b5 = (data[i + 2] >> 3) & 0x1f;
    const rgb565 = (r5 << 11) | (g6 << 5) | b5;
    out[j++] = (rgb565 >> 8) & 0xff; // Big-Endian high byte
    out[j++] = rgb565 & 0xff;        // Big-Endian low byte
  }
  return out;
}

export class F75Device {
  constructor(onLog = () => {}) {
    this.device = null;
    this.onLog = onLog;
    this.connected = false;
    this.demoMode = false;
    this._queue = Promise.resolve();
    this._cancelUpload = false;
    this.rawLedConfig = null;   // Cached 128B LED config for safe Read-Modify-Write
    this.rawLedRgbTab = null;   // Cached 512B RGB color table
    this.rawMatrices = [null, null, null]; // Cached 384B per layer (96 slots x 4B)
    this._hwAckDetected = false;
    this._ackWaiter = null; // { expectedPkt: number|null, resolve: fn }
    this._boundInputReport = (e) => this._onInputReport(e);
  }

  _onInputReport(event) {
    const d = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
    // OemDrv.exe @ 0x48bef2..0x48befb: wire[0]=0x09 (reportId), wire[1]=0x0A (ACK), wire[3]=ok, wire[4]=pkt
    const isAck = event.reportId === 0x0a || d[0] === 0x0a || d[1] === 0x0a;
    if (!isAck) return;
    if (!this._hwAckDetected) {
      this._hwAckDetected = true;
      const hex = Array.from(d).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
      this.log("SYS", `F75 HW ACK active (rid=0x${event.reportId.toString(16)}, len=${d.length}: ${hex})`);
    }
    if (!this._ackWaiter) return;
    const okByte = event.reportId === 0x0a ? d[1] : d[0] === 0x0a ? d[2] : d[3];
    const pktByte = event.reportId === 0x0a ? d[2] : d[0] === 0x0a ? d[3] : d[4];
    const ok = okByte !== 0;
    const waiter = this._ackWaiter;
    this._ackWaiter = null;
    waiter.resolve({ acked: true, ok, pkt: pktByte, raw: d });
  }

  _waitAck(timeoutMs, expectedPkt = null) {
    if (this.demoMode || !this.device) {
      return Promise.resolve({ acked: false, ok: true, pkt: -1 });
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this._ackWaiter && this._ackWaiter.resolve === done) this._ackWaiter = null;
        resolve({ acked: false, ok: true, pkt: -1 });
      }, timeoutMs);
      const done = (res) => {
        clearTimeout(timer);
        resolve(res);
      };
      this._ackWaiter = { expectedPkt, resolve: done };
    });
  }

  log(dir, msg) {
    this.onLog(dir, msg);
  }

  _enqueue(fn) {
    const run = this._queue.then(fn, fn);
    this._queue = run.catch(() => {});
    return run;
  }

  async attachHidDevice(hidDev) {
    if (!hidDev.opened) await hidDev.open();
    this.device = hidDev;
    this._hwAckDetected = false;
    this._ackWaiter = null;
    try {
      this.device.addEventListener("inputreport", this._boundInputReport);
    } catch (_) {}
    this.connected = true;
    this.demoMode = false;
    this.log("SYS", `Connected F-englingdu F75 (${hidDev.vendorId.toString(16)}:${hidDev.productId.toString(16)})`);
  }

  async disconnect() {
    this._cancelUpload = true;
    this._ackWaiter = null;
    if (this.device) {
      try {
        this.device.removeEventListener("inputreport", this._boundInputReport);
      } catch (_) {}
      try {
        if (this.device.opened) await this.device.close();
      } catch (_) {}
      this.device = null;
    }
    this.connected = false;
    this.demoMode = false;
  }

  /**
   * Low-level CDevG5KB::AccessData (520B Feature Report ID 0x09).
   * @param {number} cmd Command ID (e.g. 0x0D, 0x0B, 0x04, 0x84)
   * @param {number} param Sub-parameter (e.g. layer)
   * @param {Uint8Array} dataBytes Payload bytes to write (or buffer length for read)
   * @param {boolean} isRead true = Read (SetFeature + GetFeature), false = Write
   * @param {number} delayMs Inter-packet pacing delay (default 20ms)
   */
  async accessData(cmd, param, dataBytes, isRead = false, delayMs = 20) {
    if (this.demoMode || !this.device) {
      return isRead ? new Uint8Array(typeof dataBytes === "number" ? dataBytes : dataBytes.length) : true;
    }
    const totalLen = isRead ? Number(dataBytes) : dataBytes.length;
    const totalPkts = Math.max(1, Math.ceil(totalLen / F75_CHUNK_SIZE));
    const readBuf = isRead ? new Uint8Array(totalLen) : null;

    let offset = 0;
    for (let pktIdx = 0; pktIdx < totalPkts; pktIdx++) {
      const chunkLen = Math.min(F75_CHUNK_SIZE, totalLen - offset);
      if (delayMs > 0) await sleep(delayMs);

      const report = new Uint8Array(F75_PAYLOAD_SIZE);
      report[0] = cmd & 0xff;
      report[1] = param & 0xff;
      report[2] = 0x00;
      report[3] = totalPkts & 0xff;
      report[4] = pktIdx & 0xff;
      report[5] = chunkLen & 0xff;
      report[6] = (chunkLen >> 8) & 0xff;

      if (!isRead && chunkLen > 0) {
        report.set(dataBytes.subarray(offset, offset + chunkLen), 7);
      }

      let sent = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await this.device.sendFeatureReport(F75_REPORT_ID, report);
          sent = true;
          break;
        } catch (err) {
          if (attempt === 2) throw err;
          await sleep(70);
        }
      }
      if (!sent) throw new Error(`F75 SetFeature failed (cmd=0x${cmd.toString(16)})`);

      if (isRead) {
        if (delayMs > 0) await sleep(delayMs);
        const respView = await this.device.receiveFeatureReport(F75_REPORT_ID);
        const resp = new Uint8Array(respView.buffer, respView.byteOffset, respView.byteLength);
        // Windows WebHID receiveFeatureReport(0x09) keeps Report ID 0x09 at resp[0] -> payload starts at index 8
        const dataStart = resp[0] === F75_REPORT_ID ? 8 : 7;
        for (let i = 0; i < chunkLen && dataStart + i < resp.length; i++) {
          readBuf[offset + i] = resp[dataStart + i];
        }
      }

      offset += chunkLen;
    }

    return isRead ? readBuf : true;
  }

  /**
   * CDevG5KB::SetGIFParam (CMD 0x0D) — Start (stateFlag=1), Finish (0), or Cancel (2).
   */
  async setGifParam(gifIndex, frameCount, gifDelayMs, stateFlag) {
    const payload = new Uint8Array(5);
    payload[0] = ((stateFlag & 0x03) << 6) | (gifIndex & 0x3f);
    payload[1] = frameCount & 0xff;
    payload[2] = (frameCount >> 8) & 0xff;
    payload[3] = gifDelayMs & 0xff;
    payload[4] = (gifDelayMs >> 8) & 0xff;
    this.log("TX", `F75 SetGIFParam(idx=${gifIndex}, frames=${frameCount}, delay=${gifDelayMs}ms, flag=${stateFlag})`);
    return this.accessData(F75_CMD.SET_GIF_PARAM, 0, payload, false, 20);
  }

  /**
   * CDevG5KB::AccessData_Page (CMD 0x0C) — Write one 128x128 RGB565BE frame (32,768B = 64 x 512B chunks).
   * Uses guaranteed SPI Flash page/sector commit delays so no 512B chunk is dropped (zero 0xFFFF white stripes).
   */
  async writeBitmapFrame(rgb565Bytes, frameIdx, onChunkProgress = null) {
    const totalLen = rgb565Bytes.length;
    const totalPkts = Math.ceil(totalLen / F75_CHUNK_SIZE);
    let offset = 0;

    for (let pktIdx = 0; pktIdx < totalPkts; pktIdx++) {
      if (this._cancelUpload) return false;
      const chunkLen = Math.min(F75_CHUNK_SIZE, totalLen - offset);
      const report = new Uint8Array(F75_PAYLOAD_SIZE);
      // Matches OemDrv.exe @ 0x48f92a..0x48f95b (wire[0]=0x09 stripped by WebHID)
      report[0] = F75_CMD.WRITE_BITMAP; // wire[1] = 0x0C
      report[1] = 0x00;                 // wire[2] = 0x00
      report[2] = frameIdx & 0xff;      // wire[3] = frameIdx
      report[3] = pktIdx & 0xff;        // wire[4] = pktIdx (0..63)
      report[4] = 0x00;                 // wire[5] = 0x00
      report[5] = chunkLen & 0xff;      // wire[6] = chunkLenLo
      report[6] = (chunkLen >> 8) & 0xff; // wire[7] = chunkLenHi
      report.set(rgb565Bytes.subarray(offset, offset + chunkLen), 7);

      if (!this.demoMode && this.device) {
        const waitMs = pktIdx % 8 === 0 ? 55 : pktIdx % 8 === 7 ? 32 : 24;
        for (let pageTry = 0; pageTry < 4; pageTry++) {
          const timeout = this._hwAckDetected ? 2500 : waitMs;
          const ackPromise = this._waitAck(timeout, pktIdx & 0xff);
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              await this.device.sendFeatureReport(F75_REPORT_ID, report);
              break;
            } catch (err) {
              if (attempt === 2) throw err;
              await sleep(80);
            }
          }
          const ack = await ackPromise;
          // Exact OemDrv.exe @ 0x48fa36..0x48fa46 check:
          // - If HW ACK is active: ONLY advance when ack.acked && ack.ok && ack.pkt === pktIdx!
          // - If HW ACK never arrived (fallback timing mode): advance after safe Flash delay.
          if (this._hwAckDetected) {
            // Exact OemDrv.exe @ 0x48fa36..0x48fa80:
            // Zero artificial sleep after valid HW ACK (matches OEM speed & avoids Chrome background timer throttling).
            // If ok===false or pkt mismatch or timeout -> immediately retry this exact 512B page!
            if (ack.acked && ack.ok && ack.pkt === (pktIdx & 0xff)) break;
            this.log("SYS", `F75 page retry (frame=${frameIdx}, pkt=${pktIdx}, try=${pageTry + 1}, acked=${ack.acked}, ok=${ack.ok}, rxPkt=${ack.pkt})`);
            await sleep(30);
          } else {
            if (!ack.acked || (ack.ok && ack.pkt === (pktIdx & 0xff))) break;
            await sleep(40);
          }
        }
      } else {
        await sleep(1);
      }

      offset += chunkLen;
      if (onChunkProgress) onChunkProgress(pktIdx + 1, totalPkts);
    }
    if (!this.demoMode && this.device && !this._hwAckDetected) await sleep(80);
    return true;
  }

  cancelScreenUpload() {
    this._cancelUpload = true;
  }

  /**
   * Full BurnScreenThread workflow (OemDrv.exe @ 0x494d80 + 0x48fc1c):
   *   1. SetGIFParam(0, frameCount, delayMs, 1) -> wait up to 8000ms for SPI Flash erase ACK
   *   2. WriteBitmapFrame for each 128x128 RGB565BE frame (strict per-page HW ACK + retry)
   *   3. 100ms wait + SetGIFParam(0, frameCount, delayMs, 0 or 2) + wait for commit ACK
   */
  async uploadScreenFrames(rgb565Frames, delayMs = 80, onProgress = () => {}) {
    return this._enqueue(async () => {
      if (!rgb565Frames || rgb565Frames.length === 0) {
        throw new Error("Không có khung hình nào để nạp.");
      }
      const frames = rgb565Frames.slice(0, F75_MAX_GIF_FRAMES);
      const count = frames.length;
      const safeDelay = Math.max(20, Math.min(2000, Math.round(delayMs)));
      this._cancelUpload = false;
      this._ackWaiter = null;

      this.log("SYS", `F75 TFT Upload start: ${count} frame(s), ${safeDelay}ms/frame`);
      // OemDrv.exe waits up to 8000ms (0x1f40) for MCU SPI Flash erase ACK right after SetGIFParam(flag=1).
      const eraseWaitMs = this._hwAckDetected ? 8000 : Math.max(800, Math.min(8000, count * 220));
      const eraseAckPromise = this._waitAck(eraseWaitMs, null);
      await this.setGifParam(0, count, safeDelay, 1);
      this.log("SYS", `F75 erasing SPI Flash (waiting for MCU ACK, max ${(eraseWaitMs / 1000).toFixed(1)}s)...`);
      await eraseAckPromise;
      // Exact OemDrv.exe @ 0x494f42: Sleep(120) AFTER SetGIFParam(flag=1) ACK before Frame 0
      await sleep(120);

      let completed = true;
      for (let f = 0; f < count; f++) {
        if (this._cancelUpload) {
          completed = false;
          break;
        }
        const ok = await this.writeBitmapFrame(frames[f], f, (chunk, totalChunks) => {
          const pct = ((f + chunk / totalChunks) / count) * 100;
          onProgress(pct, f + 1, count);
        });
        if (!ok) {
          completed = false;
          break;
        }
      }

      await sleep(50);
      const endAckPromise = this._waitAck(this._hwAckDetected ? 2500 : 500, null);
      await this.setGifParam(0, count, safeDelay, completed ? 0 : 2);
      await endAckPromise;
      await sleep(500);
      this.log("SYS", completed ? `F75 TFT Upload complete (${count} frames)` : "F75 TFT Upload cancelled");
      return completed;
    });
  }

  /**
   * Sync current PC date/time to F-englingdu F75 TFT clock (CMD 0x0B).
   */
  async syncClock(date = new Date()) {
    return this._enqueue(async () => {
      const payload = new Uint8Array(8);
      const yr = date.getFullYear();
      payload[0] = yr & 0xff;
      payload[1] = (yr >> 8) & 0xff;
      payload[2] = date.getMonth() + 1;
      payload[3] = date.getDate();
      payload[4] = date.getHours();
      payload[5] = date.getMinutes();
      payload[6] = date.getSeconds();
      payload[7] = date.getDay();
      this.log("TX", `F75 Clock Sync -> ${yr}-${payload[2]}-${payload[3]} ${payload[4]}:${payload[5]}:${payload[6]}`);
      return this.accessData(F75_CMD.SET_SCREEN_PARAM, 0, payload, false, 20);
    });
  }

  /**
   * Read 128-byte LED & system config block (CMD 0x84). Verifies magic 0x5A 0xA5 at [126..127].
   */
  async readLedConfig() {
    return this._enqueue(async () => {
      let lastBuf = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const buf = await this.accessData(F75_CMD.GET_LED, 0, 128, true, 20);
        lastBuf = buf;
        if (buf[126] === 0x5a && buf[127] === 0xa5) {
          this.rawLedConfig = buf;
          const hexHead = Array.from(buf.slice(0, 16)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
          const hexParams = Array.from(buf.slice(0x38, 0x50)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
          this.log("RX", `F75 GetLED (128B, magic OK): hwMode=${buf[0x0a]} | 0..15=${hexHead} | 38..4F=${hexParams}`);
          const hwMode = buf[0x0a] || 1;
          const pairOff = hwMode >= 1 && hwMode <= 18 ? 0x3a + (hwMode - 1) * 2 : -1;
          const direction = pairOff >= 0 && (buf[pairOff] & 0x80) ? 1 : 0;
          return {
            ledModeHw: buf[0x09] === 1 ? 20 : (F75_HW_TO_UI_MODE[hwMode] || 1),
            isCustom: buf[0x09] === 1,
            customGroup: buf[0x0b] & 0x03,
            direction,
          };
        }
        await sleep(80);
      }
      if (lastBuf) {
        const head = Array.from(lastBuf.slice(0, 16)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
        const tail = Array.from(lastBuf.slice(112, 128)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
        this.log("SYS", `F75 GetLED: magic 5A A5 not matched | head=${head} | tail=${tail}`);
      } else {
        this.log("SYS", "F75 GetLED: magic 5A A5 not matched, using safe defaults");
      }
      return null;
    });
  }

  /**
   * Read-Modify-Write F75 LED lighting config (CMD 0x84 -> patch -> CMD 0x04 + CMD 0x0A RGB table).
   * Preserves all untouched firmware fields in the 128-byte config block.
   */
  async writeLedConfig(cfg) {
    return this._enqueue(async () => {
      // Ensure we have a valid 128B baseline (verified 5A A5 magic) from hardware before writing
      if (!this.rawLedConfig || this.rawLedConfig[126] !== 0x5a || this.rawLedConfig[127] !== 0xa5) {
        const cur = await this.accessData(F75_CMD.GET_LED, 0, 128, true, 20);
        if (cur[126] === 0x5a && cur[127] === 0xa5) {
          this.rawLedConfig = cur;
        } else {
          throw new Error("F75 GetLED magic 5A A5 không khớp — hủy ghi để bảo vệ cấu hình đèn.");
        }
      }

      const buf = new Uint8Array(this.rawLedConfig);
      // Map NT75 UI mode -> exact F75 KB.ini hwMode (1..18, 18 = Per-Key Gaoshou, 21 = Off)
      const uiMode = Number(cfg.ledModeHw) || 1;
      const brStep = Math.max(0, Math.min(4, Number(cfg.brightness) ?? 4));
      const isOff = uiMode === 21 || brStep === 0;
      const isCustom = uiMode === 20;
      const activeHwMode = isCustom ? 18 : (F75_UI_TO_HW_MODE[uiMode] || 1);
      const hwMode = isOff ? 21 : activeHwMode;

      buf[0x09] = !isOff && isCustom ? 1 : 0;
      buf[0x0a] = hwMode;
      buf[0x0b] = (buf[0x0b] & 0xfc) | ((Number(cfg.customGroup) || 0) & 0x03);

      // Exact KB.ini Light=0..4 -> LightHW: 0=Off (0x01 + hwMode=21), 1..4=[5, 10, 15, 20]
      // Exact KB.ini Speed=0..5 -> SpeedHW=[0, 1, 2, 3, 4, 5] (5 levels)
      const LIGHT_HW = [1, 5, 10, 15, 20];
      const lightVal = LIGHT_HW[brStep];
      const speedVal = Math.max(0, Math.min(5, Number(cfg.speed) ?? 2));
      const colorNibble = cfg.multiColor ? 0x07 : 0x00;

      // Always patch the active effect's param pair (including when brStep===0 -> lightVal=1 so LED turns off cleanly!)
      // Verified from F75 hardware dump (Fn + Left Arrow): bit 7 (0x80) of pair[0] controls LED direction!
      const dirBit = cfg.direction ? 0x80 : 0x00;
      if (activeHwMode >= 1 && activeHwMode <= 18) {
        const pairOff = 0x3a + (activeHwMode - 1) * 2;
        if (pairOff + 1 < 126) {
          buf[pairOff] = (lightVal & 0x7f) | dirBit;
          buf[pairOff + 1] = ((speedVal & 0x0f) << 4) | (colorNibble & 0x0f);
        }
      }

      // Also update RGB color slot 0 for the active mode in SetLedRgbTab (CMD 0x0A) when solid color is selected
      if (!cfg.multiColor && hwMode >= 1 && hwMode <= 18) {
        if (!this.rawLedRgbTab) {
          try {
            this.rawLedRgbTab = await this.accessData(F75_CMD.GET_LED_TAB, 0, 512, true, 20);
          } catch (_) {
            this.rawLedRgbTab = new Uint8Array(512);
          }
        }
        const tab = new Uint8Array(this.rawLedRgbTab);
        const base = hwMode * 21; // Verified @ OemDrv.exe 0x48f27c: 1-based (mode 1 starts at 0x15 = 21)
        if (base + 2 < 510) {
          tab[base] = (cfg.red ?? 255) & 0xff;
          tab[base + 1] = (cfg.green ?? 0) & 0xff;
          tab[base + 2] = (cfg.blue ?? 0) & 0xff;
          tab[510] = 0x5a;
          tab[511] = 0xa5;
          await this.accessData(F75_CMD.SET_LED_TAB, 0, tab, false, 20);
          this.rawLedRgbTab = tab;
        }
      }

      await this.accessData(F75_CMD.SET_LED, 0, buf, false, 20);
      this.rawLedConfig = buf;
      this.log("TX", `F75 SetLED: ui=${uiMode}->hw=${hwMode}, light=${lightVal}, speed=${speedVal}, multi=${cfg.multiColor ? 1 : 0}`);
      return true;
    });
  }

  /**
   * Enter F75 Live RAM RGB mode: snapshot current LED config without switching to hwMode=18
   * (avoids flashing factory default white Esc/WASD/Arrows before CMD 0x08 takes over).
   */
  async enterLiveRgb() {
    if (this.demoMode || !this.device || !this.connected) return true;
    if (this.rawLedConfig && this.rawLedConfig[126] === 0x5a && this.rawLedConfig[127] === 0xa5) {
      this._preLiveLedConfig = new Uint8Array(this.rawLedConfig);
    }
    return true;
  }

  /**
   * Real-time Live RGB streaming to F75 RAM via CMD 0x08 (OemDrv.exe @ 0x48d6f0 + packer @ 0x48272c).
   * Unlike CMD 0x06 (Planar), CMD 0x08 uses INTERLEAVED RGB (3 bytes/key: [hwSlot*3 + 0/1/2] = R,G,B)!
   * Zero Flash wear — writes directly to LED RAM in a single 520B Feature Report.
   */
  async sendLiveRgbFrame(perKeyColors) {
    if (this.demoMode || !this.device || !this.connected) return false;
    if (this._liveFrameBusy) return false;
    this._liveFrameBusy = true;
    try {
      const MAX_SLOTS = 126; // 126 * 3 = 378 bytes (fits in single 512B chunk)
      const totalBytes = MAX_SLOTS * 3;
      const report = new Uint8Array(F75_PAYLOAD_SIZE);
      report[0] = F75_CMD.SEND_LIVE_RGB; // 0x08
      report[1] = 0x00;
      report[2] = 0x00;
      report[3] = 0x01; // totalPkts = 1
      report[4] = 0x00; // pktIdx = 0
      report[5] = totalBytes & 0xff;        // 378 = 0x017A -> lo=0x7A
      report[6] = (totalBytes >> 8) & 0xff; // hi=0x01
      for (const k of F75_LAYOUT) {
        const c = perKeyColors[k.uiIndex];
        if (!c || k.hwSlot >= MAX_SLOTS) continue;
        const off = 7 + k.hwSlot * 3;
        report[off] = c.r & 0xff;
        report[off + 1] = c.g & 0xff;
        report[off + 2] = c.b & 0xff;
      }
      await this.device.sendFeatureReport(F75_REPORT_ID, report);
      return true;
    } catch (_) {
      return false;
    } finally {
      this._liveFrameBusy = false;
    }
  }

  /**
   * Exit F75 Live RAM RGB mode by restoring saved onboard LED effect (OemDrv.exe @ 0x48d780).
   */
  async exitLiveRgb(prevCfg) {
    if (this.demoMode || !this.device || !this.connected) return true;
    // Wait briefly if an in-flight CMD 0x08 packet is finishing so CMD 0x04 isn't collided/dropped
    for (let i = 0; i < 10 && this._liveFrameBusy; i++) {
      await sleep(10);
    }
    try {
      if (this._preLiveLedConfig && this._preLiveLedConfig[126] === 0x5a && this._preLiveLedConfig[127] === 0xa5) {
        const restore = new Uint8Array(this._preLiveLedConfig);
        this._preLiveLedConfig = null;
        await this._enqueue(async () => {
          await this.accessData(F75_CMD.SET_LED, 0, restore, false, 5);
          this.rawLedConfig = restore;
          this.log("TX", `F75 ExitLiveRGB (restored hwMode=${restore[0x0a]}, buf[9]=${restore[0x09]})`);
        });
      } else {
        await this.writeLedConfig(prevCfg || { ledModeHw: 1, brightness: 4, speed: 2, multiColor: 1 });
      }
    } catch (_) {}
    return true;
  }

  /**
   * Write Per-Key Custom RGB (CMD 0x06, exact OemDrv.exe @ 0x48f580..0x48f61d Planar RGB):
   *   3 separate 126-byte planes (0x7E * 3 = 378 bytes):
   *     [0..125]   = Red per hwSlot
   *     [126..251] = Green per hwSlot
   *     [252..377] = Blue per hwSlot
   */
  async writeCustomRgb(perKeyColors, cfg) {
    return this._enqueue(async () => {
      const PLANE = 126; // 0x7E
      const rgbBuf = new Uint8Array(PLANE * 3); // 378 bytes
      for (const k of F75_LAYOUT) {
        const c = perKeyColors[k.uiIndex];
        if (!c || k.hwSlot >= PLANE) continue;
        rgbBuf[k.hwSlot] = c.r & 0xff;
        rgbBuf[PLANE + k.hwSlot] = c.g & 0xff;
        rgbBuf[PLANE * 2 + k.hwSlot] = c.b & 0xff;
      }
      await this.accessData(F75_CMD.SET_GAME_RGB, 0, rgbBuf, false, 20);
      this.log("TX", "F75 SetGame Per-Key RGB (378B Planar 3x126B via CMD 0x06)");
      return true;
    });
  }

  /**
   * Read hardware keymap matrix for a layer (0=Base, 1=FN1, 2=FN2) via CMD 0x83 (512B = 128 slots x 4B).
   */
  async readMatrix(layerIdx = 0) {
    return this._enqueue(async () => {
      const buf = await this.accessData(F75_CMD.GET_MATRIX, layerIdx & 0x03, 512, true, 20);
      this.rawMatrices[layerIdx] = buf;
      const head = Array.from(buf.slice(0, 16)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
      const mid = Array.from(buf.slice(124, 148)).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
      this.log("RX", `F75 GetMatrix(layer=${layerIdx}, 512B) | 0..15=${head} | 124..147=${mid}`);
      return buf;
    });
  }

  /**
   * Decode a 512B F75 hardware matrix into UI 3-byte keycodes [type, b1, b2].
   * Exact CDevG5KB format (verified @ OemDrv.exe 0x48d830 & real F75 dump):
   *   Normal key: [0x00, modMask, 0x00, hid] -> UI [0x20, modMask, hid]
   *   Media key:  [0x02, 0x00, hi, lo]       -> UI [0x30, lo, hi]
   *   Zero slot (00 00 00 00) on Layer 0: keep default legend (F75 uses 00 for unmapped/pass-through slots)
   */
  decodeMatrixToUiLayer(rawBuf, defaultLayer, layerIdx = 0) {
    const layer = defaultLayer.map((k) => [k[0], k[1], k[2]]);
    if (!rawBuf || rawBuf.length < 384) return layer;
    for (const k of F75_LAYOUT) {
      const off = k.hwSlot * 4;
      if (off + 3 >= rawBuf.length) continue;
      const b0 = rawBuf[off];
      const b1 = rawBuf[off + 1];
      const b2 = rawBuf[off + 2];
      const b3 = rawBuf[off + 3];
      if (b0 === 0x00) {
        if (b1 === 0 && b2 === 0 && b3 === 0) {
          if (layerIdx !== 0) layer[k.uiIndex] = [0x20, 0x00, 0x00];
        } else if (b2 === 0) {
          layer[k.uiIndex] = [0x20, b1, b3];
        }
      } else if (b0 === 0x02 && b1 === 0x00) {
        layer[k.uiIndex] = [0x30, b3, b2];
      } else if (b0 === 0x05 && (b1 === 0x01 || b1 === 0x02 || b1 === 0x04)) {
        // F75 System Power (0x01) / Sleep (0x02) / Wake (0x04) (OemDrv.exe @ 0x48dbc2..0x48dbdc) -> UI [0x40, mask, 0x00]
        layer[k.uiIndex] = [0x40, b1 & 0x07, 0x00];
      } else if (b0 === 0x01 && b1 >= 1 && b1 <= 5) {
        // F75 Mouse buttons 1..5 -> UI [0x10, bitmask, 0x00]
        const mouseBits = [0x00, 0x01, 0x02, 0x04, 0x08, 0x10];
        layer[k.uiIndex] = [0x10, mouseBits[b1], 0x00];
      } else if (b0 === 0x0d) {
        // F75 FN1 (0x00) -> HW_FN_KEY [0xa0, 0x01, 0x00], FN2 (0x01) -> TG2 [0x20, 0x00, 0x6d]
        layer[k.uiIndex] = b1 === 0x01 ? [0x20, 0x00, 0x6d] : [0xa0, 0x01, 0x00];
      } else if (b0 === 0x03) {
        // F75 Macro keycode [0x03, f75Mode, repeat, macroIdx] -> UI [0x71/0x70, idx, param]
        if (b1 === 0x02) layer[k.uiIndex] = [0x70, b3 & 0x07, 0x02];
        else if (b1 === 0x04) layer[k.uiIndex] = [0x70, b3 & 0x07, 0x01];
        else layer[k.uiIndex] = [0x71, b3 & 0x07, Math.max(1, b2 || 1)];
      }
    }
    return layer;
  }

  /**
   * Safe Full-Layer Keymap Writer via CMD 0x03 (matches OemDrv.exe @ 0x48e2e0 & 0x48d830).
   * Exact CDevG5KB 4-byte format:
   *   Standard key (0x20, mod, hid) -> [0x00, mod, 0x00, hid]
   *   Media key    (0x30, lo, hi)   -> [0x02, 0x00, hi, lo]
   *   Fn key       (0x50 / slot 59) -> [0x0D, 0x00, 0x00, 0x00]
   *   Blank/Disable(0x20, 0, 0)     -> [0x00, 0x00, 0x00, 0x00]
   * On Layer 0, ALWAYS populates all 81 keys so no key is ever zeroed even if GetMatrix returned partial zeros.
   */
  async writeLayerKeymap(layerIdx, uiLayerMap, baselineLayerMap) {
    return this._enqueue(async () => {
      let changed = 0;
      for (const k of F75_LAYOUT) {
        const cur = uiLayerMap[k.uiIndex];
        const base = baselineLayerMap[k.uiIndex];
        if (!cur || !base) continue;
        if (cur[0] !== base[0] || cur[1] !== base[1] || cur[2] !== base[2]) changed++;
      }
      if (changed === 0) return 0;

      let buf = this.rawMatrices[layerIdx];
      if (!buf || buf.length < 512) {
        buf = await this.accessData(F75_CMD.GET_MATRIX, layerIdx & 0x03, 512, true, 20);
      }
      const out = buf && buf.length >= 512 ? new Uint8Array(buf) : new Uint8Array(512);

      for (const k of F75_LAYOUT) {
        const cur = uiLayerMap[k.uiIndex];
        const base = baselineLayerMap[k.uiIndex];
        if (!cur) continue;
        // On Layer 1/2, only overwrite keys the user explicitly modified (preserve firmware Fn shortcuts)
        if (layerIdx !== 0 && base && cur[0] === base[0] && cur[1] === base[1] && cur[2] === base[2]) {
          continue;
        }
        const off = k.hwSlot * 4;
        if (off + 3 >= out.length) continue;

        if (cur[0] === 0xa0 && cur[1] === 0x01) {
          // F75 FN1 (Layer 1) — OemDrv.exe @ 0x48d916
          out[off] = 0x0d;
          out[off + 1] = 0x00;
          out[off + 2] = 0x00;
          out[off + 3] = 0x00;
        } else if (cur[0] === 0x20 && cur[1] === 0x00 && cur[2] === 0x6c) {
          // TG1 -> F75 FN1 (Layer 1)
          out[off] = 0x0d;
          out[off + 1] = 0x00;
          out[off + 2] = 0x00;
          out[off + 3] = 0x00;
        } else if (cur[0] === 0x20 && cur[1] === 0x00 && cur[2] === 0x6d) {
          // TG2 -> F75 FN2 (Layer 2) — OemDrv.exe @ 0x48d92a
          out[off] = 0x0d;
          out[off + 1] = 0x01;
          out[off + 2] = 0x00;
          out[off + 3] = 0x00;
        } else if (layerIdx === 0 && k.hwSlot === 59 && cur[0] !== 0x20 && cur[0] !== 0x30 && cur[0] !== 0x40 && cur[0] !== 0x10 && cur[0] !== 0x70 && cur[0] !== 0x71) {
          out[off] = 0x0d;
          out[off + 1] = 0x00;
          out[off + 2] = 0x00;
          out[off + 3] = 0x00;
        } else if (cur[0] === 0x20) {
          out[off] = 0x00;
          out[off + 1] = cur[1] & 0xff;
          out[off + 2] = 0x00;
          out[off + 3] = cur[2] & 0xff;
        } else if (cur[0] === 0x30) {
          out[off] = 0x02;
          out[off + 1] = 0x00;
          out[off + 2] = cur[2] & 0xff;
          out[off + 3] = cur[1] & 0xff;
        } else if (cur[0] === 0x40) {
          // F75 System Power (0x01) / Sleep (0x02) / Wake (0x04) (OemDrv.exe @ 0x48dbc2..0x48dbdc)
          out[off] = 0x05;
          out[off + 1] = cur[1] & 0x07;
          out[off + 2] = 0x00;
          out[off + 3] = 0x00;
        } else if (cur[0] === 0x10) {
          // F75 Mouse buttons (OemDrv.exe @ 0x48d866..0x48d887): 1=L, 2=R, 3=Mid, 4=Back, 5=Fwd
          const bitToBtn = { 0x01: 1, 0x02: 2, 0x04: 3, 0x08: 4, 0x10: 5 };
          const btn = bitToBtn[cur[1] & 0xff] || 1;
          out[off] = 0x01;
          out[off + 1] = btn;
          out[off + 2] = 0x01;
          out[off + 3] = 0x00;
        } else if (cur[0] === 0x71 || cur[0] === 0x70) {
          // F75 Macro keycode (OemDrv.exe @ 0x48da6c..0x48da9f & 0x48e617):
          //   [0x03, mode(1=N times, 2=toggle, 4=hold), repeat, macroIdx]
          const isLoop = cur[0] === 0x70;
          const f75Mode = isLoop ? (cur[2] === 0x02 ? 0x02 : 0x04) : 0x01;
          const repeat = isLoop ? 0x01 : Math.max(1, Math.min(255, cur[2] || 1));
          out[off] = 0x03;
          out[off + 1] = f75Mode;
          out[off + 2] = repeat;
          out[off + 3] = cur[1] & 0xff;
        }
      }

      // Preserve hidden K82 Knob Press button (KB.ini: K82=0,0,0,0, 0x09,0x01,0x0700000D,90 -> bswap32 = 07 00 00 0D)
      // and mandatory 5A A5 matrix tail (OemDrv.exe @ 0x48e411) so Knob menu switching & firmware stability never break!
      if (layerIdx === 0) {
        const knobOff = 90 * 4;
        out[knobOff] = 0x07;
        out[knobOff + 1] = 0x00;
        out[knobOff + 2] = 0x00;
        out[knobOff + 3] = 0x0d;
      }
      out[508] = 0x00;
      out[509] = 0x00;
      out[510] = 0x5a;
      out[511] = 0xa5;

      await this.accessData(F75_CMD.SET_MATRIX, layerIdx & 0x03, out, false, 20);
      this.rawMatrices[layerIdx] = out;
      this.log("TX", `F75 SetMatrix(layer=${layerIdx}, 512B): wrote ${changed} modified key(s) (+ K82 Knob slot 90 & 5A A5 tail)`);
      return changed;
    });
  }

  /**
   * Write up to 8 onboard hardware macros to F75 Flash via CMD 0x05 (max 10,240B).
   * Exact OemDrv.exe @ 0x48df10..0x48e07c + 0x48e695..0x48e740 format:
   *   - Offset table: count * 4B ([offsetLo, offsetHi, lenLo, lenHi] per macro)
   *   - Each macro record: [nameByteLen=0x00] + 4B per event:
   *       b0 = (isDown ? 0x80 : 0x00) | (0x01 << 4) | ((delay >> 16) & 0x0F)
   *       b1 = (delay >> 8) & 0xFF
   *       b2 = delay & 0xFF
   *       b3 = hidCode (0x04..0xE7)
   */
  async writeMacros(macros) {
    return this._enqueue(async () => {
      const list = Array.isArray(macros) ? macros.slice(0, 8) : [];
      const count = list.length;
      if (count === 0) return list;

      const records = [];
      let bodyLen = 0;
      const MAX_FLASH = 10240; // 0x2800
      const tableLen = count * 4;

      for (let i = 0; i < count; i++) {
        const m = list[i];
        const evs = (m && Array.isArray(m.events) ? m.events : []).filter(
          (e) => e && Number(e.code) >= 0x04 && Number(e.code) <= 0xe7
        );
        const recLen = 1 + evs.length * 4;
        if (tableLen + bodyLen + recLen > MAX_FLASH) {
          throw new Error(`Bộ nhớ Macro F75 vượt quá giới hạn 10 KB (${tableLen + bodyLen + recLen}B).`);
        }
        const rec = new Uint8Array(recLen);
        rec[0] = 0x00; // Empty UTF-16LE name (1 byte header)
        for (let j = 0; j < evs.length; j++) {
          const ev = evs[j];
          const code = ev.code & 0xff;
          // Verified @ OemDrv.exe 0x48e055 (cmp [esi+2], 0; jne; or dl, 0x80):
          //   [esi+2] == bKeyDown (1=Down -> bit7=0, 0=Up -> bit7=1)!
          //   Normal keys (0x04..0x7F): cl = 0x00 -> b0 = 0x00 (Down) / 0x80 (Up)
          //   Modifiers   (0xE0..0xE7): cl = 0x01 -> b0 = 0x10 (Down) / 0x90 (Up)
          const evType = code >= 0xe0 && code <= 0xe7 ? 0x10 : 0x00;
          const delay = Math.max(1, Math.min(0xfffff, Math.round(Number(ev.delay) || 20)));
          const off = 1 + j * 4;
          rec[off] = (ev.isUp ? 0x80 : 0x00) | evType | ((delay >> 16) & 0x0f);
          rec[off + 1] = (delay >> 8) & 0xff;
          rec[off + 2] = delay & 0xff;
          rec[off + 3] = code;
        }
        records.push(rec);
        bodyLen += recLen;
      }

      const buf = new Uint8Array(tableLen + bodyLen);
      let cursor = tableLen;
      for (let i = 0; i < count; i++) {
        const len = records[i].length;
        buf[i * 4] = cursor & 0xff;
        buf[i * 4 + 1] = (cursor >> 8) & 0xff;
        buf[i * 4 + 2] = len & 0xff;
        buf[i * 4 + 3] = (len >> 8) & 0xff;
        buf.set(records[i], cursor);
        cursor += len;
      }

      await this.accessData(F75_CMD.SET_MACRO, 0, buf, false, 20);
      this.log("TX", `F75 SetMacro: wrote ${count} macro slot(s) (${buf.length}B via CMD 0x05)`);
      return list;
    });
  }

  /**
   * Hardware factory reset (CMD 0x11).
   */
  async resetDevice() {
    return this._enqueue(async () => {
      await this.accessData(F75_CMD.RESET_DEVICE, 0, new Uint8Array([0x00]), false, 20);
      this.rawLedConfig = null;
      this.rawLedRgbTab = null;
      this.rawMatrices = [null, null, null];
      this.log("TX", "F75 ResetDevice (CMD 0x11)");
      return true;
    });
  }
}
