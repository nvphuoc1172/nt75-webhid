/**
 * NT75 (Epomaker / Next Time 75 Single Mode) — EVision VS11K09A WebHID Protocol Driver
 *
 * 100% client-side, zero open listening ports, zero external network requests.
 * Reverse-engineered directly from:
 *   Next Time 75 (Single Mode) Keyboard Setup.exe (CEevisionKeyboardDevice / NeoUsb)
 *
 * Packet Format (64 bytes total on wire; 63 bytes payload in WebHID after Report ID 0x04):
 *   wire[0]    = 0x04 (Report ID)
 *   wire[1..2] = uint16 LE checksum = sum(wire[3..63]) & 0xFFFF
 *   wire[3]    = Command ID
 *   wire[4]    = Chunk payload length (0..56)
 *   wire[5..6] = uint16 LE address / offset
 *   wire[7]    = 0x00 (in response: status byte; 0xFF/0xFE = error)
 *   wire[8..63]= Payload (up to 56 bytes for wired USB, 24 bytes for 2.4GHz)
 */

import { REFERENCE_KEY_TABLE, bytesEqual, formatHexBytes } from "./keycodes.js";

export const NT75_FILTERS = [
  // Primary: Next Time 75 Single Mode (Wired USB, MI_01 Col04)
  { vendorId: 0x320f, productId: 0x5055, usagePage: 0xff1c, usage: 0x0092 },
  // Wireless 2.4GHz dongle variant present in same OEM binary
  { vendorId: 0x320f, productId: 0x5001, usagePage: 0xff1c, usage: 0x0092 },
  // Fallback: any EVision/Sonix 0x320f or 0x0c45 device with vendor usage page 0xff1c
  { vendorId: 0x320f, usagePage: 0xff1c },
  { vendorId: 0x0c45, usagePage: 0xff1c },
];

export const REPORT_ID = 0x04;
export const PACKET_SIZE = 64; // Including Report ID byte
export const PAYLOAD_SIZE = 63; // WebHID sendReport payload (excludes Report ID)
export const MAX_CHUNK_WIRED = 0x38; // 56 bytes
export const MAX_CHUNK_WIRELESS = 0x18; // 24 bytes

export const CMD = {
  BEGIN: 0x01,
  END: 0x02,
  READ_INFO: 0x03,
  READ_CONFIG: 0x05,
  WRITE_CONFIG: 0x06,
  READ_DEFAULT_KEYMAP: 0x07,
  READ_CURRENT_KEYMAP: 0x08,
  WRITE_KEYMAP: 0x09,
  WRITE_CUSTOM_RGB: 0x0b,
  STREAM_LIVE_RGB: 0x12,
  EXIT_LIVE_RGB: 0x13,
  READ_MACRO: 0x14,
  WRITE_MACRO: 0x15,
  READ_LED_TABLE: 0x1b,
  ENABLE_LIVE_RGB: 0x1c,
  PING_STATUS: 0xaa,
};

/**
 * Build a 63-byte WebHID payload for Report ID 0x04.
 * wire[0] is Report ID (0x04), so WebHID data[i] === wire[i + 1].
 */
export function buildPacket(cmd, chunkLen = 0, addr = 0, payload = null) {
  const data = new Uint8Array(PAYLOAD_SIZE); // data[0..62] == wire[1..63]
  data[2] = cmd & 0xff; // wire[3]
  data[3] = chunkLen & 0xff; // wire[4]
  data[4] = addr & 0xff; // wire[5]
  data[5] = (addr >>> 8) & 0xff; // wire[6]
  data[6] = 0x00; // wire[7]

  if (payload && chunkLen > 0) {
    for (let i = 0; i < chunkLen; i++) {
      data[7 + i] = payload[i] & 0xff; // wire[8 + i]
    }
  }

  // Checksum = sum(wire[3..63]) === sum(data[2..62])
  let sum = 0;
  for (let i = 2; i < PAYLOAD_SIZE; i++) {
    sum = (sum + data[i]) & 0xffff;
  }
  data[0] = sum & 0xff; // wire[1]
  data[1] = (sum >>> 8) & 0xff; // wire[2]
  return data;
}

/**
 * Serialize 27-byte lighting + system config block (matching 0x4900a0 in binary).
 */
export function serializeConfigBlock(cfg) {
  const buf = new Uint8Array(27);
  buf[0] = cfg.profileIndex & 0xff;
  buf[1] = cfg.ledModeHw & 0xff; // hardware value from default_light.json
  buf[2] = Math.max(0, Math.min(4, cfg.brightness | 0)); // 0..4
  buf[3] = Math.max(0, Math.min(4, 4 - (cfg.speed | 0))); // inverted: 4 - speed!
  buf[4] = cfg.direction ? 1 : 0; // Fx
  buf[5] = cfg.multiColor ? 1 : 0; // MultiColor (1 = rainbow, 0 = single RGB)
  buf[6] = cfg.red & 0xff;
  buf[7] = cfg.green & 0xff;
  buf[8] = cfg.blue & 0xff;
  // bytes 9..17 reserved / 0x00
  buf[18] = (cfg.zzccLedMode || 0) & 0xff;
  buf[19] = cfg.winLock ? 1 : 0; // WinFlag
  buf[20] = cfg.wasdSwap ? 1 : 0; // WFlag
  buf[21] = cfg.key6Mode ? 1 : 0; // Key6Flag (0=NKRO, 1=6KRO)
  buf[22] = (cfg.pollingRate || 0) & 0xff; // 0=1000Hz, 1=500Hz, 2=250Hz, 3=125Hz
  buf[26] = (cfg.customGroup || 0) & 0xff;
  return buf;
}

/**
 * Deserialize 27-byte lighting + system config block (matching 0x48e430 in binary).
 */
export function deserializeConfigBlock(buf) {
  return {
    profileIndex: buf[0] || 0,
    ledModeHw: buf[1] || 1,
    brightness: Math.min(4, buf[2] ?? 4),
    speed: Math.max(0, Math.min(4, 4 - (buf[3] ?? 2))),
    direction: buf[4] ? 1 : 0,
    multiColor: buf[5] ? 1 : 0,
    red: buf[6] ?? 255,
    green: buf[7] ?? 255,
    blue: buf[8] ?? 255,
    zzccLedMode: buf[18] || 0,
    winLock: Boolean(buf[19]),
    wasdSwap: Boolean(buf[20]),
    key6Mode: Boolean(buf[21]),
    pollingRate: buf[22] || 0,
    customGroup: buf[26] || 0,
  };
}

export class NT75Device {
  constructor(onLog = null) {
    this.device = null;
    this.demoMode = false;
    this.onLog = onLog || (() => {});
    this.chunkSize = MAX_CHUNK_WIRED;
    this.keyCount = 126; // Updated from cmd 0x03 info[5]
    this.deviceInfo = new Uint8Array(34);

    // Hardware matrix tables (3 real onboard layers at 0x0000, 0x0200, 0x0400)
    this.defaultHwKeymap = []; // Array of [b0, b1, b2], length = keyCount
    this.currentHwKeymap = []; // Alias for Layer 0 (0x0000)
    this.currentHwLayers = [[], [], []]; // Layer 0 (0x0000), Layer 1 (0x0200), Layer 2 (0x0400)
    this.ledTable = new Uint8Array(0); // Read via CMD 0x1B: maps hwSlot -> hardware LED index
    this.hwToUi = new Map(); // hwSlot -> uiIndex
    this.uiToHw = new Map(); // uiIndex -> hwSlot
    this.uiToLed = new Map(); // uiIndex -> hardware LED index (from CMD 0x1B)

    // Detected rotary knob hardware slots (null if firmware doesn't expose them in keymap)
    this.knobSlots = { ccw: null, press: null, cw: null };

    // Pending input report promise queue & strict non-overlapping HID mutex
    this._pendingResolve = null;
    this._pendingCmd = null;
    this._pendingAddr = null;
    this._streamingBusy = false;
    this._cmdBusy = false;
    this._cmdQueue = Promise.resolve();
    this._liveFramesAcked = 0;
    this._liveLastError = null;
    this._boundInputHandler = this._onInputReport.bind(this);
  }

  get connected() {
    return this.demoMode || (this.device !== null && this.device.opened);
  }

  get productName() {
    if (this.demoMode) return "Next Time 75 (Demo)";
    if (!this.device) return "";
    if (this.device.productId === 0x5001) return "Next Time 75 Wireless";
    return "Next Time 75";
  }

  log(dir, msg, bytes = null) {
    this.onLog({
      time: new Date().toLocaleTimeString(),
      dir,
      msg,
      hex: bytes ? formatHexBytes(Array.from(bytes.slice(0, 16))) + (bytes.length > 16 ? " ..." : "") : "",
    });
  }

  async _openTargetDevice(target) {
    if (this.device && this.device !== target) {
      await this.disconnect();
    }
    this.demoMode = false;
    this.device = target;
    if (!this.device.opened) {
      try {
        await this.device.open();
      } catch (err) {
        this.device = null;
        throw new Error(
          `Không thể mở thiết bị HID (${err.message}). Trên Linux: kiểm tra quyền /dev/hidraw* (rule udev phải đặt số < 73 như 70-nt75.rules với MODE="0666"). Trên Windows/Linux: đóng các tab trình duyệt hoặc phần mềm phím khác đang giữ NT75.`
        );
      }
    }
    this.chunkSize = this.device.productId === 0x5001 ? MAX_CHUNK_WIRELESS : MAX_CHUNK_WIRED;
    this.device.addEventListener("inputreport", this._boundInputHandler);
    this.log("SYS", `Connected: ${this.productName} (chunk=${this.chunkSize}B)`);

    await this.initializeHardwareState();
  }

  async connect() {
    if (!("hid" in navigator)) {
      throw new Error("Trình duyệt này không hỗ trợ WebHID. Hãy dùng Google Chrome hoặc Microsoft Edge.");
    }
    const devices = await navigator.hid.requestDevice({ filters: NT75_FILTERS });
    if (!devices || devices.length === 0) {
      throw new Error("Không có thiết bị nào được chọn.");
    }

    // Prefer exact UsagePage 0xFF1C / Usage 0x0092 collection
    const target =
      devices.find((d) => d.collections.some((c) => c.usagePage === 0xff1c && c.usage === 0x0092)) ||
      devices[0];
    await this._openTargetDevice(target);
  }

  /**
   * Auto-connect to an already-authorized NT75 device (navigator.hid.getDevices()).
   * Returns true if connected, false if no saved permission or device not plugged in.
   */
  async autoConnect() {
    if (!("hid" in navigator) || this.connected) return false;
    try {
      const devices = await navigator.hid.getDevices();
      const nt75Devices = (devices || []).filter((d) =>
        NT75_FILTERS.some((f) => f.vendorId === d.vendorId && (!f.productId || f.productId === d.productId))
      );
      if (nt75Devices.length === 0) return false;
      const target =
        nt75Devices.find((d) => d.collections.some((c) => c.usagePage === 0xff1c && c.usage === 0x0092)) ||
        nt75Devices.find((d) => d.collections.some((c) => c.usagePage === 0xff1c)) ||
        nt75Devices[0];
      await this._openTargetDevice(target);
      return true;
    } catch (_) {
      return false;
    }
  }

  connectDemo() {
    this.disconnect();
    this.demoMode = true;
    this.keyCount = 126;
    this.chunkSize = MAX_CHUNK_WIRED;

    // Populate simulated hardware keymap directly from REFERENCE_KEY_TABLE + simulated knob slots at 123, 124, 125
    this.defaultHwKeymap = [];
    for (let i = 0; i < 126; i++) {
      if (REFERENCE_KEY_TABLE[i]) {
        this.defaultHwKeymap.push([...REFERENCE_KEY_TABLE[i]]);
      } else {
        this.defaultHwKeymap.push([0x20, 0x00, 0x00]);
      }
    }
    // Simulated knob matrix slots for demo/testing:
    this.defaultHwKeymap[18] = [0x30, 0xea, 0x00]; // Knob CCW = Vol-
    this.defaultHwKeymap[19] = [0x30, 0xe2, 0x00]; // Knob Press = Mute
    this.defaultHwKeymap[20] = [0x30, 0xe9, 0x00]; // Knob CW = Vol+

    this.currentHwKeymap = this.defaultHwKeymap.map((k) => [...k]);
    this.currentHwLayers = [
      this.defaultHwKeymap.map((k) => [...k]),
      this.defaultHwKeymap.map((k) => [...k]),
      this.defaultHwKeymap.map((k) => [...k]),
    ];
    this.ledTable = Uint8Array.from({ length: 126 }, (_, i) => i);
    this._rebuildMatrixMaps();
    this.log("SYS", "Demo mode active (simulated VS11K09A 126-slot matrix + knob slots 18/19/20)");
  }

  async disconnect() {
    if (this.device) {
      this.device.removeEventListener("inputreport", this._boundInputHandler);
      if (this.device.opened) {
        try {
          await this.device.close();
        } catch (_) {}
      }
      this.device = null;
    }
    this.demoMode = false;
    this.log("SYS", "Disconnected");
  }

  _onInputReport(event) {
    if (event.reportId !== REPORT_ID) return;
    const arr = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
    const respCmd = arr[2]; // wire[3]
    const respAddr = arr[4] | (arr[5] << 8); // wire[5..6]
    if (
      this._pendingResolve &&
      (this._pendingCmd === null || respCmd === this._pendingCmd) &&
      (this._pendingAddr === null || respAddr === this._pendingAddr)
    ) {
      const resolve = this._pendingResolve;
      this._pendingResolve = null;
      this._pendingCmd = null;
      this._pendingAddr = null;
      resolve(arr);
    }
  }

  async _sendAndRecv(packet, expectedCmd, timeoutMs = 1200, silent = false, expectedAddr = null) {
    if (!silent) {
      const fullWirePreview = new Uint8Array(64);
      fullWirePreview[0] = REPORT_ID;
      fullWirePreview.set(packet, 1);
      this.log("TX", `CMD 0x${expectedCmd.toString(16).padStart(2, "0")}`, fullWirePreview);
    }

    if (this.demoMode) {
      // Simulate ACK response
      const fake = new Uint8Array(PAYLOAD_SIZE);
      fake[2] = expectedCmd;
      fake[6] = 0x00;
      return fake;
    }

    if (!this.device || !this.device.opened) {
      throw new Error("Thiết bị chưa được kết nối.");
    }

    const respPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this._pendingResolve === resolve) {
          this._pendingResolve = null;
          this._pendingCmd = null;
          this._pendingAddr = null;
          reject(new Error(`Timeout phản hồi cho lệnh 0x${expectedCmd.toString(16)}`));
        }
      }, timeoutMs);

      this._pendingCmd = expectedCmd;
      this._pendingAddr = expectedAddr;
      this._pendingResolve = (arr) => {
        clearTimeout(timer);
        resolve(arr);
      };
    });

    await this.device.sendReport(REPORT_ID, packet);
    const resp = await respPromise;
    const status = resp[6]; // wire[7]
    if (status === 0xff || status === 0xfe) {
      throw new Error(`Bàn phím báo lỗi cho lệnh 0x${expectedCmd.toString(16)} (status=0x${status.toString(16)})`);
    }
    return resp;
  }

  async waitIdle(maxMs = 800) {
    const start = Date.now();
    while ((this._streamingBusy || this._cmdBusy) && Date.now() - start < maxMs) {
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  _withCmdLock(fn) {
    // Strict FIFO promise queue so two Flash/HID sessions can NEVER overlap on the 8051 MCU
    const run = async () => {
      await this.waitIdle(1200);
      this._cmdBusy = true;
      try {
        return await fn();
      } finally {
        this._cmdBusy = false;
      }
    };
    const next = this._cmdQueue.then(run, run);
    this._cmdQueue = next.catch(() => {});
    return next;
  }

  async beginSession() {
    await this._sendAndRecv(buildPacket(CMD.BEGIN), CMD.BEGIN);
  }

  async endSession() {
    // Original binary (0x476db8) calls Sleep(10) before sending CMD 0x02;
    // Wait 85ms afterward so the VS11K09A 8051 MCU finishes committing Flash before any next session
    await new Promise((r) => setTimeout(r, 15));
    await this._sendAndRecv(buildPacket(CMD.END), CMD.END);
    if (!this.demoMode) {
      await new Promise((r) => setTimeout(r, 85));
    }
  }

  async readChunked(cmd, totalLen, baseAddr = 0) {
    const out = new Uint8Array(totalLen);
    for (let offset = 0; offset < totalLen; offset += this.chunkSize) {
      const len = Math.min(this.chunkSize, totalLen - offset);
      const pkt = buildPacket(cmd, len, baseAddr + offset);
      const resp = await this._sendAndRecv(pkt, cmd);
      for (let i = 0; i < len; i++) {
        out[offset + i] = resp[7 + i]; // wire[8 + i]
      }
    }
    return out;
  }

  async writeChunked(cmd, data, baseAddr = 0) {
    for (let offset = 0; offset < data.length; offset += this.chunkSize) {
      const len = Math.min(this.chunkSize, data.length - offset);
      const slice = data.subarray(offset, offset + len);
      const pkt = buildPacket(cmd, len, baseAddr + offset, slice);
      await this._sendAndRecv(pkt, cmd);
      await new Promise((r) => setTimeout(r, 8));
    }
  }

  /**
   * Matches 0x48e342 in original binary:
   * Begin -> CMD 0x03 (34B info, keyCount = info[5]) -> CMD 0x07 (default keymap) -> CMD 0x1B -> End
   */
  async initializeHardwareState() {
    await this.beginSession();
    try {
      this.deviceInfo = await this.readChunked(CMD.READ_INFO, 0x22, 0);
      const reportedCount = this.deviceInfo[5];
      this.keyCount = reportedCount > 0 && reportedCount <= 170 ? reportedCount : 126;
      this.log("RX", `Device info: keyCount=${this.keyCount} (byte[5]=0x${reportedCount.toString(16)})`, this.deviceInfo);

      const byteLen = this.keyCount * 3;
      const defaultRaw = await this.readChunked(CMD.READ_DEFAULT_KEYMAP, byteLen, 0);
      this.defaultHwKeymap = [];
      for (let i = 0; i < this.keyCount; i++) {
        this.defaultHwKeymap.push([defaultRaw[i * 3], defaultRaw[i * 3 + 1], defaultRaw[i * 3 + 2]]);
      }

      // Read all 3 onboard hardware layers via CMD 0x08 (0x0000, 0x0200, 0x0400)
      this.currentHwLayers = [[], [], []];
      for (let l = 0; l < 3; l++) {
        try {
          const rawLayer = await this.readChunked(CMD.READ_CURRENT_KEYMAP, byteLen, l * 0x200);
          const parsed = [];
          for (let i = 0; i < this.keyCount; i++) {
            parsed.push([rawLayer[i * 3], rawLayer[i * 3 + 1], rawLayer[i * 3 + 2]]);
          }
          this.currentHwLayers[l] = parsed;
        } catch (_) {
          this.currentHwLayers[l] = this.defaultHwKeymap.map((k) => [...k]);
        }
      }
      this.currentHwKeymap = this.currentHwLayers[0];
      this.log("RX", `Loaded 3 onboard hardware layers via CMD 0x08 (0x0000 / 0x0200 / 0x0400)`);

      // Read hardware LED index lookup table via CMD 0x1B (1 byte per key slot, matches 0x48e3d4 & 0x49041a)
      try {
        this.ledTable = await this.readChunked(CMD.READ_LED_TABLE, this.keyCount, 0);
        this.log("RX", `Loaded LED lookup table (${this.ledTable.length}B via CMD 0x1B)`);
      } catch (_) {
        this.ledTable = new Uint8Array(0);
      }
    } finally {
      await this.endSession();
    }

    this._rebuildMatrixMaps();
  }

  /**
   * Matches 0x4902c0 & 0x4903d0 in original binary + adds rotary knob slot auto-detection!
   */
  _rebuildMatrixMaps() {
    this.hwToUi.clear();
    this.uiToHw.clear();
    this.uiToLed.clear();
    this.knobSlots = { ccw: null, press: null, cw: null };

    const refEntries = Object.entries(REFERENCE_KEY_TABLE).map(([ui, bytes]) => [Number(ui), bytes]);

    for (let hw = 0; hw < this.defaultHwKeymap.length; hw++) {
      const code = this.defaultHwKeymap[hw];

      // Auto-detect rotary knob hardware slots if firmware maps Vol-/Mute(or Play)/Vol+ in matrix!
      if (this.knobSlots.ccw === null && bytesEqual(code, [0x30, 0xea, 0x00])) {
        this.knobSlots.ccw = hw;
      } else if (
        this.knobSlots.press === null &&
        (bytesEqual(code, [0x30, 0xe2, 0x00]) || bytesEqual(code, [0x30, 0xcd, 0x00]))
      ) {
        this.knobSlots.press = hw;
      } else if (this.knobSlots.cw === null && bytesEqual(code, [0x30, 0xe9, 0x00])) {
        this.knobSlots.cw = hw;
      }

      // Match against standard 170-key reference table
      if (bytesEqual(code, [0x20, 0x00, 0x00]) || bytesEqual(code, [0x00, 0x00, 0x00])) {
        continue;
      }
      for (const [uiIdx, refBytes] of refEntries) {
        if (!this.uiToHw.has(uiIdx) && bytesEqual(code, refBytes)) {
          this.hwToUi.set(hw, uiIdx);
          this.uiToHw.set(uiIdx, hw);
          const ledIdx = hw < this.ledTable.length ? this.ledTable[hw] : hw;
          if (ledIdx < 0xff) {
            this.uiToLed.set(uiIdx, ledIdx);
          }
          break;
        }
      }
    }

    this.log(
      "SYS",
      `Mapped ${this.uiToHw.size} standard keys (${this.uiToLed.size} LEDs); auto-detected knob slots: CCW=${this.knobSlots.ccw}, Press=${this.knobSlots.press}, CW=${this.knobSlots.cw}`
    );
  }

  async readConfig(profileIndex = 0) {
    if (this.demoMode) {
      return {
        profileIndex,
        ledModeHw: 4,
        brightness: 4,
        speed: 2,
        direction: 0,
        multiColor: 1,
        red: 0,
        green: 229,
        blue: 255,
        zzccLedMode: 0,
        winLock: false,
        wasdSwap: false,
        key6Mode: false,
        pollingRate: 0,
        customGroup: 0,
      };
    }
    const offset = profileIndex * 0x19;
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        const raw = await this.readChunked(CMD.READ_CONFIG, 0x1b, offset);
        this.log("RX", `Config[0x00..0x0F]`, Array.from(raw.slice(0, 16)));
        this.log("RX", `Config[0x10..0x1A]`, Array.from(raw.slice(16, 27)));
        return deserializeConfigBlock(raw);
      } finally {
        await this.endSession();
      }
    });
  }

  async writeConfig(cfg) {
    return this._withCmdLock(async () => {
      const buf = serializeConfigBlock(cfg);
      const offset = (cfg.profileIndex || 0) * 0x19;
      await this.beginSession();
      try {
        // Write only bytes 0x00..0x19 (26 bytes) so we never overwrite byte 0x1A (Underglow / Side LED mode)
        await this.writeChunked(CMD.WRITE_CONFIG, buf.subarray(0, 26), offset);
      } finally {
        await this.endSession();
      }
      this.log("SYS", `Applied lighting & system config (profile ${cfg.profileIndex + 1}, ledMode=${cfg.ledModeHw})`);
    });
  }

  /**
   * Read Underglow / Side LED config directly from hardware config flash:
   * - Profile 0: 0x001A (mode 0..6), 0x001B (brightness 0..4)
   * - Profile 1: 0x005A..0x005B
   * - Profile 2: 0x009A..0x009B
   */
  async readSideLed(profileIndex = 0) {
    if (this.demoMode) {
      return { mode: 0, brightness: 3 };
    }
    const offset = (profileIndex || 0) * 0x40 + 0x1a;
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        const raw = await this.readChunked(CMD.READ_CONFIG, 2, offset);
        this.log("RX", `SideLed[0x${offset.toString(16).toUpperCase()}]`, Array.from(raw));
        return {
          mode: Math.max(0, Math.min(6, raw[0] ?? 0)),
          brightness: Math.max(0, Math.min(3, raw[1] ?? 3)),
        };
      } finally {
        await this.endSession();
      }
    });
  }

  /**
   * Write Underglow / Side LED mode (0..6) and brightness (0..4) directly to 0x1A..0x1B
   * without touching main key backlight bytes (0x00..0x19).
   */
  async writeSideLed(sideCfg, profileIndex = 0) {
    const mode = Math.max(0, Math.min(6, sideCfg.mode | 0));
    const brightness = Math.max(0, Math.min(3, sideCfg.brightness | 0));
    if (this.demoMode) {
      this.log("SYS", `Demo Side LED applied (mode=${mode}, brightness=${brightness})`);
      return;
    }
    const offset = (profileIndex || 0) * 0x40 + 0x1a;
    const payload = new Uint8Array([mode, brightness]);
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        await this.writeChunked(CMD.WRITE_CONFIG, payload, offset);
      } finally {
        await this.endSession();
      }
      this.log("SYS", `Applied Underglow / Side LED @ 0x${offset.toString(16).toUpperCase()} (mode=${mode}, brightness=${brightness})`);
    });
  }

  /**
   * Write each hardware system flag in its own clean BEGIN -> CMD 0x06 (1B @ addr) -> END
   * session (matching how the official OEM app toggles each checkbox individually).
   */
  async writeSystemFlags(cfg) {
    const pollRate = (cfg.pollingRate || 0) & 0xff;
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        const pkt = buildPacket(CMD.WRITE_CONFIG, 1, 22, new Uint8Array([pollRate]));
        await this._sendAndRecv(pkt, CMD.WRITE_CONFIG);
      } finally {
        await this.endSession();
      }
      this.log("SYS", `Applied USB Polling Rate (Poll=${pollRate})`);
    });
  }

  /**
   * Fast 1-byte active hardware layer switch (~13ms via CMD 0x06 @ addr=0, len=1).
   * Switches between onboard Flash banks 0x0000 (Layer 0), 0x0200 (Layer 1), 0x0400 (Layer 2)
   * without altering RGB lighting or wearing keymap flash.
   */
  async setActiveHardwareLayer(layerIndex = 0, useFastSwap = false) {
    const lIdx = Math.max(0, Math.min(2, layerIndex | 0));
    if (!this.connected) return;
    if (useFastSwap && this.currentHwLayers[lIdx] && this.currentHwLayers[lIdx].length) {
      const raw = this._packKeymapBytes(this.currentHwLayers[lIdx], true);
      return this._withCmdLock(async () => {
        await this.beginSession();
        try {
          for (let offset = 0; offset < raw.length; offset += this.chunkSize) {
            const len = Math.min(this.chunkSize, raw.length - offset);
            const pkt = buildPacket(CMD.WRITE_KEYMAP, len, offset, raw.subarray(offset, offset + len));
            await this._sendAndRecv(pkt, CMD.WRITE_KEYMAP, 400, true);
          }
        } finally {
          await this._sendAndRecv(buildPacket(CMD.END), CMD.END, 400, true);
        }
      });
    }

    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        await this._sendAndRecv(buildPacket(CMD.WRITE_CONFIG, 1, 0, new Uint8Array([lIdx])), CMD.WRITE_CONFIG, 500, true);
      } finally {
        // Must use full endSession() (15ms pre-END + 85ms post-END Flash commit cooldown)
        // so VS11K09A 8051 MCU finishes programming 0xA040 without LED flicker or watchdog reset!
        await this.endSession();
      }
    });
  }

  /**
   * Write a hardware keymap layer (CMD 0x09) directly to NT75 flash:
   * - Layer 0 (Profile 1) -> addr = 0x0000
   * - Layer 1 (Profile 2) -> addr = 0x0200
   * - Layer 2 (Profile 3) -> addr = 0x0400
   * Verified on real VS11K09A hardware: all 3 banks persist independently and switch via TG(0/1/2) = D0 A2 01/02/03!
   */
  async writeKeymap(layerIndex = 0, hwKeymap = null) {
    const lIdx = Math.max(0, Math.min(2, layerIndex | 0));
    const map = hwKeymap || this.currentHwLayers[lIdx] || this.currentHwKeymap;
    const raw = this._packKeymapBytes(map);
    const baseAddr = lIdx * 0x200;

    return this._withCmdLock(async () => {
      if (!this.demoMode) {
        try {
          await this.readChunked(CMD.READ_INFO, 0x22, 0);
        } catch (_) {}
      }

      await this.beginSession();
      try {
        await this.writeChunked(CMD.WRITE_KEYMAP, raw, baseAddr);
      } finally {
        await this.endSession();
      }
      this.currentHwLayers[lIdx] = map.map((k) => [...k]);
      if (lIdx === 0) this.currentHwKeymap = this.currentHwLayers[0];
      this.log("SYS", `Flashed Layer ${lIdx} (${raw.length}B, addr=0x${baseAddr.toString(16).padStart(4, "0")}) successfully!`);
    });
  }

  /**
   * Write all 3 onboard hardware layers (Layer 0 @ 0x0000, Layer 1 @ 0x0200, Layer 2 @ 0x0400) in one session.
   */
  async writeAllLayers(hwLayersArray) {
    const packed = [0, 1, 2].map((l) => this._packKeymapBytes(hwLayersArray[l] || this.currentHwLayers[l]));
    return this._withCmdLock(async () => {
      if (!this.demoMode) {
        try {
          await this.readChunked(CMD.READ_INFO, 0x22, 0);
        } catch (_) {}
      }

      await this.beginSession();
      try {
        for (let l = 0; l < 3; l++) {
          await this.writeChunked(CMD.WRITE_KEYMAP, packed[l], l * 0x200);
        }
      } finally {
        await this.endSession();
      }
      for (let l = 0; l < 3; l++) {
        if (hwLayersArray[l]) this.currentHwLayers[l] = hwLayersArray[l].map((k) => [...k]);
      }
      this.currentHwKeymap = this.currentHwLayers[0];
      this.log("SYS", `Flashed all 3 onboard hardware layers (0x0000 / 0x0200 / 0x0400) successfully!`);
    });
  }

  _packKeymapBytes(map, silent = false) {
    const raw = new Uint8Array(this.keyCount * 3);
    const diffs = [];
    for (let i = 0; i < this.keyCount; i++) {
      const entry = (map && map[i]) || [0x20, 0x00, 0x00];
      raw[i * 3] = entry[0] & 0xff;
      raw[i * 3 + 1] = entry[1] & 0xff;
      raw[i * 3 + 2] = entry[2] & 0xff;
      const def = this.defaultHwKeymap[i];
      if (!silent && def && !bytesEqual(entry, def)) {
        diffs.push(`#${i}:${formatHexBytes(entry)}`);
      }
    }
    if (!silent) {
      this.log("SYS", `Prepared CMD 0x09 (${raw.length}B, ${diffs.length} modified: ${diffs.slice(0, 6).join(", ")}${diffs.length > 6 ? "..." : ""})`);
    }
    return raw;
  }

  /**
   * Sanitize macro event list so no flashed macro can ever leave keys stuck down ("không nhả")
   * or contain orphan Key-Up events with no matching Key-Down.
   */
  _sanitizeMacroEvents(events) {
    const out = [];
    const held = [];
    for (const ev of events || []) {
      const code = ev.code & 0xff;
      const delay = Math.max(1, Math.min(65535, ev.delay || 20));
      const type = ev.type || 0;
      if (!ev.isUp) {
        if (!held.includes(code)) {
          held.push(code);
          out.push({ code, isUp: false, type, delay });
        }
      } else {
        const pos = held.indexOf(code);
        if (pos !== -1) {
          held.splice(pos, 1);
          out.push({ code, isUp: true, type, delay });
        }
      }
    }
    // Auto-release any key still held at the end (reverse order) so MCU never sticks a key
    for (let i = held.length - 1; i >= 0; i--) {
      if (out.length > 0 && out[out.length - 1].delay === 0) {
        out[out.length - 1].delay = 15;
      }
      out.push({ code: held[i], isUp: true, type: 0, delay: 15 });
    }
    return out;
  }

  /**
   * Write onboard hardware macros (CMD 0x15) directly to NT75 flash.
   * Verified directly from VS11K09A 8051 firmware (PC 0x65D5..0x67C6 & PC 0xDDB5):
   *   Header (16B): [0xAA, 0x55, totalLenLo, totalLenHi, macroCountLo, macroCountHi, 0..0]
   *   Offset table: macroCount * uint16 LE
   *   Per macro:    4B header [eventCountLo, eventCountHi, 0x00, 0x00]
   *                 + eventCount * 4B [delayLo, delayHi, (isDown<<7)|evType, evCode]
   *   Event types verified in 8051 jump table (PC 0x674F):
   *     - Normal keys (0x04..0x70):  evType = 0x0A (0x8A Down, 0x0A Up), evCode = HID usage
   *     - Modifiers   (0xE0..0xE7):  evType = 0x09 (0x89 Down, 0x09 Up), evCode = 1 << (hid - 0xE0)
   *     - Last event delay = 0
   */
  async writeMacros(macros) {
    const validMacros = (macros || []).slice(0, 8).map((m) => ({
      ...m,
      events: this._sanitizeMacroEvents(m && m.events),
    }));
    const count = validMacros.length;
    const headerSize = 16 + count * 2;
    let totalLen = headerSize;
    for (const m of validMacros) {
      totalLen += 4 + m.events.length * 4;
    }

    const raw = new Uint8Array(totalLen);
    // Magic 0x55AA (LE -> 0xAA, 0x55)
    raw[0] = 0xaa;
    raw[1] = 0x55;
    raw[2] = totalLen & 0xff;
    raw[3] = (totalLen >>> 8) & 0xff;
    raw[4] = count & 0xff;
    raw[5] = (count >>> 8) & 0xff;

    let cursor = headerSize;
    for (let i = 0; i < count; i++) {
      raw[16 + i * 2] = cursor & 0xff;
      raw[16 + i * 2 + 1] = (cursor >>> 8) & 0xff;

      const evs = validMacros[i].events;
      raw[cursor] = evs.length & 0xff;
      raw[cursor + 1] = (evs.length >>> 8) & 0xff;
      raw[cursor + 2] = 0x00;
      raw[cursor + 3] = 0x00;
      cursor += 4;

      for (let j = 0; j < evs.length; j++) {
        const ev = evs[j];
        const isLast = j === evs.length - 1;
        const delay = isLast ? 0 : Math.max(1, Math.min(65535, ev.delay || 20));
        const isMod = ev.code >= 0xe0 && ev.code <= 0xe7;
        const evType = isMod ? 0x09 : ev.type && ev.type !== 0 ? ev.type & 0x7f : 0x0a;
        const evCode = isMod ? (1 << (ev.code - 0xe0)) & 0xff : ev.code & 0xff;
        const isDown = !ev.isUp;
        raw[cursor] = delay & 0xff;
        raw[cursor + 1] = (delay >>> 8) & 0xff;
        raw[cursor + 2] = ((isDown ? 1 : 0) << 7) | evType;
        raw[cursor + 3] = evCode;
        cursor += 4;
      }
    }

    this.log("SYS", `Flashing ${count} onboard macro(s) (${raw.length}B via CMD 0x15)`);
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        await this.writeChunked(CMD.WRITE_MACRO, raw, 0);
      } finally {
        await this.endSession();
      }
      this.log("SYS", `Flashed onboard macros (${raw.length}B) successfully!`);
      return validMacros;
    });
  }

  /**
   * Read & parse saved onboard hardware macros from NT75 Flash (CMD 0x14).
   * Returns array of up to 8 macro objects: [{ name, events: [{ code, isUp, type, delay }] }, ...]
   */
  async readMacros() {
    if (this.demoMode) return null;
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        const hdr = await this.readChunked(CMD.READ_MACRO, 16, 0);
        if (hdr[0] !== 0xaa || hdr[1] !== 0x55) return null;
        const totalLen = hdr[2] | (hdr[3] << 8);
        const count = Math.min(8, hdr[4] | (hdr[5] << 8));
        if (count === 0 || totalLen < 16 || totalLen > 4096) return null;

        const raw = await this.readChunked(CMD.READ_MACRO, totalLen, 0);
        const parsed = [];
        for (let i = 0; i < count; i++) {
          const off = raw[16 + i * 2] | (raw[16 + i * 2 + 1] << 8);
          const events = [];
          if (off >= 16 + count * 2 && off + 4 <= raw.length) {
            const evCount = raw[off] | (raw[off + 1] << 8);
            let cur = off + 4;
            for (let j = 0; j < evCount && cur + 4 <= raw.length; j++) {
              const delay = raw[cur] | (raw[cur + 1] << 8);
              const flag = raw[cur + 2];
              const rawCode = raw[cur + 3];
              const isDown = (flag & 0x80) !== 0;
              const type = flag & 0x7f;
              let code = rawCode;
              // Decode 8051 modifier bitmask (type 0x09: 0x01..0x80) back to HID 0xE0..0xE7
              if (type === 0x09 && rawCode > 0) {
                for (let b = 0; b < 8; b++) {
                  if (rawCode & (1 << b)) {
                    code = 0xe0 + b;
                    break;
                  }
                }
              }
              events.push({ code, isUp: !isDown, type: type === 0x09 ? 0 : type, delay: delay || 25 });
              cur += 4;
            }
          }
          parsed.push({ name: `Macro ${i + 1}`, events });
        }
        this.log("RX", `Loaded ${parsed.length} onboard macro(s) (${totalLen}B via CMD 0x14)`);
        return parsed;
      } finally {
        await this.endSession();
      }
    });
  }

  /**
   * Diagnostic: Read raw Macro Flash memory (CMD 0x14) to inspect what the MCU actually stored.
   */
  async readMacrosRaw(len = 112) {
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        const raw = await this.readChunked(CMD.READ_MACRO, len, 0);
        for (let off = 0; off < raw.length; off += 16) {
          const slice = Array.from(raw.slice(off, off + 16));
          this.log("RX", `Macro[0x${off.toString(16).padStart(2, "0")}]`, slice);
        }
        return raw;
      } finally {
        await this.endSession();
      }
    });
  }

  /**
   * Write per-key custom RGB colors (CMD 0x0B) at addr = customGroup * 0x200
   * Matches 0x49c240 & 0x478050 in original binary (R, G, B per hardware LED index from CMD 0x1B).
   */
  async writeCustomRgb(uiColorMap, customGroup = 0) {
    const raw = new Uint8Array(this.keyCount * 3);
    for (const [uiIdx, rgb] of Object.entries(uiColorMap)) {
      const idx = Number(uiIdx);
      const ledIdx = this.uiToLed.has(idx) ? this.uiToLed.get(idx) : this.uiToHw.get(idx);
      if (ledIdx !== undefined && ledIdx < this.keyCount) {
        raw[ledIdx * 3] = rgb.r & 0xff;
        raw[ledIdx * 3 + 1] = rgb.g & 0xff;
        raw[ledIdx * 3 + 2] = rgb.b & 0xff;
      }
    }

    const baseAddr = (customGroup & 0x0f) * 0x200;
    return this._withCmdLock(async () => {
      await this.beginSession();
      try {
        await this.writeChunked(CMD.WRITE_CUSTOM_RGB, raw, baseAddr);
      } finally {
        await this.endSession();
      }
      this.log("SYS", `Flashed per-key custom RGB (${raw.length}B) to group ${customGroup + 1}`);
    });
  }

  /**
   * Prepare direct Live RGB streaming mode (CMD 0x12).
   * Verified in VS11K09A 8051 firmware (PC 0x5F75 & 0x8E51):
   * CMD 0x12 sets XRAM[0x0A72]=1 directly, overriding any active lighting mode
   * with ZERO Flash writes (no CMD 0x06 wear!).
   */
  async enterMusicMode() {
    this._liveFramesAcked = 0;
    this._liveLastError = null;
    await this.waitIdle(400);
    this.log("SYS", "Ready for direct Live RGB streaming (CMD 0x12, zero Flash wear)");
  }

  /**
   * Exit Live RGB mode cleanly via CMD 0x13 (verified PC 0x613B in 8051 firmware:
   * clears XRAM[0x0A72]=0 and immediately restores the keyboard's saved RGB effect).
   */
  async exitMusicMode() {
    if (!this.connected) return;
    await this.waitIdle(400);
    if (this.demoMode) return;
    return this._withCmdLock(async () => {
      try {
        await this._sendAndRecv(buildPacket(CMD.EXIT_LIVE_RGB), CMD.EXIT_LIVE_RGB, 400, true);
        this.log("SYS", "Exited Live RGB mode via CMD 0x13 (restored onboard lighting)");
      } catch (_) {}
    });
  }

  /**
   * Stream a single real-time RGB frame directly to the NT75 LED controller via CMD 0x12.
   * Matches 0x4782f0 & 8051 PC 0x5F75:
   * - No BEGIN (0x01) / END (0x02) wrapper per frame
   * - Indexed by hardware LED table from CMD 0x1B (uiToLed)
   * - Never collides with CMD 0x06/0x09 because it skips frames while _cmdBusy or _streamingBusy
   */
  async writeLiveRgbFrame(uiColorMap) {
    if (!this.connected || this._streamingBusy || this._cmdBusy) return false;
    this._streamingBusy = true;
    try {
      const raw = new Uint8Array(this.keyCount * 3);
      for (const [uiIdx, rgb] of Object.entries(uiColorMap)) {
        const idx = Number(uiIdx);
        const ledIdx = this.uiToLed.has(idx) ? this.uiToLed.get(idx) : this.uiToHw.get(idx);
        if (ledIdx !== undefined && ledIdx < this.keyCount) {
          raw[ledIdx * 3] = rgb.r & 0xff;
          raw[ledIdx * 3 + 1] = rgb.g & 0xff;
          raw[ledIdx * 3 + 2] = rgb.b & 0xff;
        }
      }

      if (this.demoMode) {
        this._liveFramesAcked++;
        this._liveLastError = null;
        return true;
      }

      for (let offset = 0; offset < raw.length; offset += this.chunkSize) {
        if (this._cmdBusy) break;
        const len = Math.min(this.chunkSize, raw.length - offset);
        const slice = raw.subarray(offset, offset + len);
        const pkt = buildPacket(CMD.STREAM_LIVE_RGB, len, offset, slice);
        await this._sendAndRecv(pkt, CMD.STREAM_LIVE_RGB, 350, true, offset);
      }
      this._liveFramesAcked++;
      this._liveLastError = null;
      if (this._liveFramesAcked === 1) {
        this.log("RX", `First live RGB frame ACKed OK (${raw.length}B via CMD 0x12)`);
      }
      return true;
    } catch (err) {
      this._liveLastError = err.message;
      if (this._liveFramesAcked === 0) {
        this.log("SYS", `Live RGB CMD 0x12 error: ${err.message}`);
      }
      return false;
    } finally {
      this._streamingBusy = false;
    }
  }
}
