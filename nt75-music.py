#!/usr/bin/env python3
"""
NT75 Standalone System-Audio Music Reactive LED Engine (Linux — PipeWire / PulseAudio)
- 100% Offline • Zero open network ports • Zero browser needed • Zero Flash wear
- Captures master system audio (@DEFAULT_MONITOR@ via parec / pw-record) so YouTube,
  Spotify, VLC, games, and every app make your NT75 dance simultaneously.
- Streams real-time 82-key RGB frames directly to NT75 via USB HID CMD 0x12.
- Cleanly exits Live RGB mode via CMD 0x13 on Ctrl+C / 'q', restoring your onboard lighting.

Usage:
  python3 nt75-music.py
  python3 nt75-music.py --style mirror --palette cyber --sens 1.6
  python3 nt75-music.py --demo      # Built-in 124 BPM beat test (no audio server needed)

Live hotkeys while running:
  1..6   Switch style (1=Spectrum, 2=Mirror, 3=Pulse, 4=Ripple, 5=VU, 6=Sparkle)
  p      Cycle palette (rainbow / cyber / fire / ocean / emerald / custom)
  b      Toggle dark background on/off
  + / -  Adjust audio sensitivity
  [ / ]  Adjust brightness
  q      Quit and restore onboard RGB (CMD 0x13)
"""

import argparse
import glob
import math
import os
import random
import select
import shutil
import signal
import subprocess
import sys
import termios
import threading
import time
import tty

try:
    import numpy as np
except ImportError:
    np = None

# 82-key NT75 ANSI layout: (uiIndex, row, x, w, default_3byte_keycode)
NT75_KEYS = [
    (  0, 0,  0.00, 1.00, b"\x20\x00\x29"),
    (  1, 0,  1.25, 1.00, b"\x20\x00\x3a"),
    (  2, 0,  2.25, 1.00, b"\x20\x00\x3b"),
    (  3, 0,  3.25, 1.00, b"\x20\x00\x3c"),
    (  4, 0,  4.25, 1.00, b"\x20\x00\x3d"),
    (  5, 0,  5.50, 1.00, b"\x20\x00\x3e"),
    (  6, 0,  6.50, 1.00, b"\x20\x00\x3f"),
    (  7, 0,  7.50, 1.00, b"\x20\x00\x40"),
    (  8, 0,  8.50, 1.00, b"\x20\x00\x41"),
    (  9, 0,  9.75, 1.00, b"\x20\x00\x42"),
    ( 10, 0, 10.75, 1.00, b"\x20\x00\x43"),
    ( 11, 0, 11.75, 1.00, b"\x20\x00\x44"),
    ( 12, 0, 12.75, 1.00, b"\x20\x00\x45"),
    ( 13, 0, 14.00, 1.00, b"\x20\x00\x46"),
    ( 21, 1,  0.00, 1.00, b"\x20\x00\x35"),
    ( 22, 1,  1.00, 1.00, b"\x20\x00\x1e"),
    ( 23, 1,  2.00, 1.00, b"\x20\x00\x1f"),
    ( 24, 1,  3.00, 1.00, b"\x20\x00\x20"),
    ( 25, 1,  4.00, 1.00, b"\x20\x00\x21"),
    ( 26, 1,  5.00, 1.00, b"\x20\x00\x22"),
    ( 27, 1,  6.00, 1.00, b"\x20\x00\x23"),
    ( 28, 1,  7.00, 1.00, b"\x20\x00\x24"),
    ( 29, 1,  8.00, 1.00, b"\x20\x00\x25"),
    ( 30, 1,  9.00, 1.00, b"\x20\x00\x26"),
    ( 31, 1, 10.00, 1.00, b"\x20\x00\x27"),
    ( 32, 1, 11.00, 1.00, b"\x20\x00\x2d"),
    ( 33, 1, 12.00, 1.00, b"\x20\x00\x2e"),
    ( 34, 1, 13.00, 2.00, b"\x20\x00\x2a"),
    ( 56, 1, 15.25, 1.00, b"\x20\x00\x4c"),
    ( 42, 2,  0.00, 1.50, b"\x20\x00\x2b"),
    ( 43, 2,  1.50, 1.00, b"\x20\x00\x14"),
    ( 44, 2,  2.50, 1.00, b"\x20\x00\x1a"),
    ( 45, 2,  3.50, 1.00, b"\x20\x00\x08"),
    ( 46, 2,  4.50, 1.00, b"\x20\x00\x15"),
    ( 47, 2,  5.50, 1.00, b"\x20\x00\x17"),
    ( 48, 2,  6.50, 1.00, b"\x20\x00\x1c"),
    ( 49, 2,  7.50, 1.00, b"\x20\x00\x18"),
    ( 50, 2,  8.50, 1.00, b"\x20\x00\x0c"),
    ( 51, 2,  9.50, 1.00, b"\x20\x00\x12"),
    ( 52, 2, 10.50, 1.00, b"\x20\x00\x13"),
    ( 53, 2, 11.50, 1.00, b"\x20\x00\x2f"),
    ( 54, 2, 12.50, 1.00, b"\x20\x00\x30"),
    ( 55, 2, 13.50, 1.50, b"\x20\x00\x31"),
    ( 37, 2, 15.25, 1.00, b"\x20\x00\x4b"),
    ( 63, 3,  0.00, 1.75, b"\x20\x00\x39"),
    ( 64, 3,  1.75, 1.00, b"\x20\x00\x04"),
    ( 65, 3,  2.75, 1.00, b"\x20\x00\x16"),
    ( 66, 3,  3.75, 1.00, b"\x20\x00\x07"),
    ( 67, 3,  4.75, 1.00, b"\x20\x00\x09"),
    ( 68, 3,  5.75, 1.00, b"\x20\x00\x0a"),
    ( 69, 3,  6.75, 1.00, b"\x20\x00\x0b"),
    ( 70, 3,  7.75, 1.00, b"\x20\x00\x0d"),
    ( 71, 3,  8.75, 1.00, b"\x20\x00\x0e"),
    ( 72, 3,  9.75, 1.00, b"\x20\x00\x0f"),
    ( 73, 3, 10.75, 1.00, b"\x20\x00\x33"),
    ( 74, 3, 11.75, 1.00, b"\x20\x00\x34"),
    ( 75, 3, 12.75, 2.25, b"\x20\x00\x28"),
    ( 58, 3, 15.25, 1.00, b"\x20\x00\x4e"),
    ( 84, 4,  0.00, 2.25, b"\x20\x02\x00"),
    ( 85, 4,  2.25, 1.00, b"\x20\x00\x1d"),
    ( 86, 4,  3.25, 1.00, b"\x20\x00\x1b"),
    ( 87, 4,  4.25, 1.00, b"\x20\x00\x06"),
    ( 88, 4,  5.25, 1.00, b"\x20\x00\x19"),
    ( 89, 4,  6.25, 1.00, b"\x20\x00\x05"),
    ( 90, 4,  7.25, 1.00, b"\x20\x00\x11"),
    ( 91, 4,  8.25, 1.00, b"\x20\x00\x10"),
    ( 92, 4,  9.25, 1.00, b"\x20\x00\x36"),
    ( 93, 4, 10.25, 1.00, b"\x20\x00\x37"),
    ( 94, 4, 11.25, 1.00, b"\x20\x00\x38"),
    ( 95, 4, 12.25, 1.75, b"\x20\x20\x00"),
    ( 96, 4, 14.15, 1.00, b"\x20\x00\x52"),
    ( 57, 4, 15.25, 1.00, b"\x20\x00\x4d"),
    (105, 5,  0.00, 1.25, b"\x20\x01\x00"),
    (106, 5,  1.25, 1.25, b"\x20\x08\x00"),
    (107, 5,  2.50, 1.25, b"\x20\x04\x00"),
    (108, 5,  3.75, 6.25, b"\x20\x00\x2c"),
    (109, 5, 10.00, 1.00, b"\x20\x40\x00"),
    (110, 5, 11.00, 1.00, b"\xa0\x01\x00"),
    (112, 5, 12.00, 1.00, b"\x20\x10\x00"),
    (113, 5, 13.15, 1.00, b"\x20\x00\x50"),
    (114, 5, 14.15, 1.00, b"\x20\x00\x51"),
    (115, 5, 15.15, 1.00, b"\x20\x00\x4f"),
]

STYLES = ["spectrum", "finger_cols", "mirror", "pulse", "ripple", "vu", "sparkle"]
STYLE_LABELS = {
    "spectrum":    "1: Sóng cột EQ",
    "finger_cols": "2: Cột 10 ngón",
    "mirror":      "3: Đối xứng giữa",
    "pulse":       "4: Nhịp Bass",
    "ripple":      "5: Sóng lan tỏa",
    "vu":          "6: Thanh VU ngang",
    "sparkle":     "7: Lấp lánh",
}
PALETTES = ["rainbow", "fingers", "cyber", "fire", "ocean", "emerald", "custom"]

FINGER_COLUMN_COLORS = [
    (255, 24, 36),    # 0: Left Pinky  (Red)
    (255, 168, 0),    # 1: Left Ring   (Orange-Yellow)
    (36, 215, 82),    # 2: Left Middle (Green)
    (0, 185, 255),    # 3: Left Index  (Cyan)
    (42, 92, 255),    # 4: Right Index (Royal Blue)
    (105, 220, 255),  # 5: Right Middle(Sky Blue)
    (255, 230, 55),   # 6: Right Ring  (Yellow)
    (120, 245, 145),  # 7: Right Pinky (Mint Green)
    (180, 198, 255),  # 8: Thumbs / Spacebar (Periwinkle)
]

FINGER_COLUMN_MAP = {
    0: 0, 1: 0, 21: 0, 22: 0, 42: 0, 43: 0, 63: 0, 64: 0, 84: 0, 85: 0, 105: 0, 106: 0, 107: 0,
    2: 1, 23: 1, 44: 1, 65: 1, 86: 1,
    3: 2, 24: 2, 45: 2, 66: 2, 87: 2,
    4: 3, 5: 3, 25: 3, 26: 3, 46: 3, 47: 3, 67: 3, 68: 3, 88: 3, 89: 3,
    6: 4, 7: 4, 27: 4, 28: 4, 48: 4, 49: 4, 69: 4, 70: 4, 90: 4, 91: 4,
    8: 5, 29: 5, 50: 5, 71: 5, 92: 5,
    9: 6, 30: 6, 51: 6, 72: 6, 93: 6,
    10: 7, 11: 7, 12: 7, 13: 7,
    31: 7, 32: 7, 33: 7, 34: 7, 56: 7,
    52: 7, 53: 7, 54: 7, 55: 7, 37: 7,
    73: 7, 74: 7, 75: 7, 58: 7,
    94: 7, 95: 7, 96: 7, 57: 7,
    109: 7, 110: 7, 112: 7, 113: 7, 114: 7, 115: 7,
    108: 8,
}


def clamp255(v):
    iv = int(v)
    return 0 if iv < 0 else (255 if iv > 255 else iv)


def hsl_to_rgb(h, s, l):
    h = h % 360.0
    c = (1.0 - abs(2.0 * l - 1.0)) * s
    x = c * (1.0 - abs((h / 60.0) % 2.0 - 1.0))
    m = l - c * 0.5
    if h < 60:
        r, g, b = c, x, 0.0
    elif h < 120:
        r, g, b = x, c, 0.0
    elif h < 180:
        r, g, b = 0.0, c, x
    elif h < 240:
        r, g, b = 0.0, x, c
    elif h < 300:
        r, g, b = x, 0.0, c
    else:
        r, g, b = c, 0.0, x
    return (clamp255((r + m) * 255), clamp255((g + m) * 255), clamp255((b + m) * 255))


def lerp_rgb(a, b, t):
    k = 0.0 if t < 0.0 else (1.0 if t > 1.0 else t)
    return (
        clamp255(a[0] + (b[0] - a[0]) * k),
        clamp255(a[1] + (b[1] - a[1]) * k),
        clamp255(a[2] + (b[2] - a[2]) * k),
    )


def find_nt75_hidraw():
    """Auto-detect the NT75 vendor HID interface (VID 0x320F, Usage Page 0xFF1C)."""
    candidates = []
    for sys_path in sorted(glob.glob("/sys/class/hidraw/hidraw*")):
        dev_name = os.path.basename(sys_path)
        uevent = os.path.join(sys_path, "device", "uevent")
        rdesc = os.path.join(sys_path, "device", "report_descriptor")
        if not os.path.exists(uevent):
            continue
        hid_id = ""
        with open(uevent, "r", encoding="utf-8", errors="ignore") as f:
            for line in f:
                if line.startswith("HID_ID="):
                    hid_id = line.strip().split("=", 1)[1].upper()
        if ":0000320F:" not in hid_id and ":00000C45:" not in hid_id:
            continue
        has_ff1c = False
        if os.path.exists(rdesc):
            try:
                raw = open(rdesc, "rb").read()
                has_ff1c = b"\x06\x1c\xff" in raw
            except OSError:
                pass
        if has_ff1c:
            return f"/dev/{dev_name}", ":00005001:" in hid_id
        candidates.append((f"/dev/{dev_name}", ":00005001:" in hid_id))
    if candidates:
        return candidates[-1]
    return None, False


class NT75Hid:
    def __init__(self, path, wireless=False):
        self.path = path
        self.chunk_size = 24 if wireless else 56
        self.fd = os.open(path, os.O_RDWR)
        self.key_count = 128
        self.led_keys = []  # list of dicts: {led, row, nx, ny, col, dist}

    def close(self):
        if self.fd is not None:
            try:
                self.exit_live_rgb()
            except Exception:
                pass
            try:
                os.close(self.fd)
            except OSError:
                pass
            self.fd = None

    def xfer(self, cmd, length=0, addr=0, payload=b"", timeout=0.4):
        pkt = bytearray(64)
        pkt[0] = 0x04
        pkt[3] = cmd & 0xFF
        pkt[4] = length & 0xFF
        pkt[5] = addr & 0xFF
        pkt[6] = (addr >> 8) & 0xFF
        if length and payload:
            pkt[8 : 8 + length] = payload[:length]
        chk = sum(pkt[3:64]) & 0xFFFF
        pkt[1] = chk & 0xFF
        pkt[2] = (chk >> 8) & 0xFF
        os.write(self.fd, pkt)

        deadline = time.monotonic() + timeout
        while True:
            rem = deadline - time.monotonic()
            if rem <= 0:
                raise TimeoutError(f"Timeout CMD 0x{cmd:02x}")
            r, _, _ = select.select([self.fd], [], [], rem)
            if not r:
                raise TimeoutError(f"Timeout CMD 0x{cmd:02x}")
            resp = os.read(self.fd, 64)
            if len(resp) >= 8 and resp[0] == 0x04 and resp[3] == (cmd & 0xFF):
                if resp[7] in (0xFF, 0xFE):
                    raise RuntimeError(f"NT75 error status=0x{resp[7]:02x} for CMD 0x{cmd:02x}")
                return resp

    def read_chunked(self, cmd, total_len, base_addr=0):
        out = bytearray()
        for off in range(0, total_len, self.chunk_size):
            n = min(self.chunk_size, total_len - off)
            resp = self.xfer(cmd, n, base_addr + off)
            out.extend(resp[8 : 8 + n])
        return bytes(out)

    def init_led_map(self):
        self.xfer(0x01)
        try:
            info = self.read_chunked(0x03, 0x22, 0)
            kc = info[5]
            self.key_count = kc if 0 < kc <= 170 else 128
            def_km = self.read_chunked(0x07, self.key_count * 3, 0)
            try:
                led_tbl = self.read_chunked(0x1B, self.key_count, 0)
            except Exception:
                led_tbl = bytes(range(self.key_count))
        finally:
            time.sleep(0.012)
            self.xfer(0x02)

        # Match each of the 82 ANSI keys against CMD 0x07 + CMD 0x1B
        code_to_led = {}
        for hw in range(self.key_count):
            code = def_km[hw * 3 : hw * 3 + 3]
            if code in (b"\x00\x00\x00", b"\x20\x00\x00"):
                continue
            if code not in code_to_led:
                led = led_tbl[hw] if hw < len(led_tbl) else hw
                if led < 0xFF:
                    code_to_led[code] = led

        self.led_keys = []
        for ui, row, x, w, code in NT75_KEYS:
            led = code_to_led.get(code)
            if led is None:
                continue
            cx = x + w * 0.5
            nx = max(0.0, min(1.0, cx / 16.25))
            ny = max(0.0, min(1.0, row / 5.0))
            col = min(15, max(0, int(nx * 16)))
            dx = (cx - 8.125) / 8.125
            dy = (row - 2.5) / 2.5
            dist = math.sqrt(dx * dx + dy * dy)
            fcol = FINGER_COLUMN_MAP.get(ui, 7)
            max_row = 5.0 if fcol in (0, 7) else 4.0
            frow = 0.0 if fcol == 8 else max(0.0, min(1.0, (max_row - row) / max_row))
            self.led_keys.append(
                {"led": led, "row": row, "nx": nx, "ny": ny, "col": col, "dist": dist, "fcol": fcol, "frow": frow}
            )
        return len(self.led_keys)

    def send_live_frame(self, frame_bytes):
        total = len(frame_bytes)
        cs = self.chunk_size
        for off in range(0, total, cs):
            n = min(cs, total - off)
            self.xfer(0x12, n, off, frame_bytes[off : off + n], timeout=0.35)

    def exit_live_rgb(self):
        # Official 8051 firmware CMD 0x13 (PC 0x613B): clears live flag, restores saved RGB
        self.xfer(0x13, 0, 0, b"", timeout=0.35)


class SystemAudioCapture:
    """Reads master system audio from PipeWire/PulseAudio monitor into a rolling ring buffer."""

    def __init__(self, source=None, rate=44100, fft_size=1024, demo=False):
        self.rate = rate
        self.fft_size = fft_size
        self.demo = demo
        self.source = source
        self.proc = None
        self.stop_event = threading.Event()
        self.lock = threading.Lock()
        self.ring = np.zeros(fft_size, dtype=np.float32) if np is not None else [0.0] * fft_size
        self.thread = None
        self.source_desc = "Demo Beat 124 BPM" if demo else ""
        self.error = None

    def _resolve_monitor_source(self):
        if self.source:
            return self.source
        if shutil.which("pactl"):
            try:
                sink = subprocess.check_output(
                    ["pactl", "get-default-sink"], text=True, stderr=subprocess.DEVNULL
                ).strip()
                if sink:
                    return f"{sink}.monitor"
            except Exception:
                pass
        return "@DEFAULT_MONITOR@"

    def start(self):
        if self.demo:
            return

        src = self._resolve_monitor_source()
        if shutil.which("parec"):
            cmd = [
                "parec",
                "--format=s16le",
                "--channels=1",
                f"--rate={self.rate}",
                "--latency-msec=20",
                f"--device={src}",
            ]
            self.source_desc = f"Audio tổng ({src})"
        elif shutil.which("pw-record"):
            cmd = [
                "pw-record",
                "--format=s16",
                "--channels=1",
                f"--rate={self.rate}",
                "--target",
                src,
                "-",
            ]
            self.source_desc = f"PipeWire ({src})"
        else:
            raise RuntimeError("Không tìm thấy `parec` hoặc `pw-record` để thu audio hệ thống.")

        self.proc = subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, bufsize=0
        )
        # Brief check that capture didn't exit immediately
        time.sleep(0.08)
        if self.proc.poll() is not None:
            err = self.proc.stderr.read().decode("utf-8", errors="ignore").strip()
            raise RuntimeError(f"Không thể mở nguồn audio '{src}': {err or 'exit ' + str(self.proc.returncode)}")

        self.thread = threading.Thread(target=self._reader_loop, daemon=True)
        self.thread.start()

    def _reader_loop(self):
        chunk_bytes = 512 * 2  # 512 int16 samples (~11.6ms @ 44.1kHz)
        stdout = self.proc.stdout
        while not self.stop_event.is_set():
            data = stdout.read(chunk_bytes)
            if not data:
                if not self.stop_event.is_set():
                    self.error = "Luồng âm thanh hệ thống đã ngắt."
                break
            n = len(data) // 2
            if n == 0:
                continue
            if np is not None:
                samples = np.frombuffer(data[: n * 2], dtype=np.int16).astype(np.float32) * (1.0 / 32768.0)
                with self.lock:
                    if n >= self.fft_size:
                        self.ring[:] = samples[-self.fft_size :]
                    else:
                        self.ring[:-n] = self.ring[n:]
                        self.ring[-n:] = samples
            else:
                import struct
                vals = [v / 32768.0 for v in struct.unpack(f"<{n}h", data[: n * 2])]
                with self.lock:
                    self.ring = (self.ring + vals)[-self.fft_size :]

    def get_samples(self):
        if self.demo:
            t = time.monotonic()
            # 124 BPM synthetic audio signal for testing
            beat_phase = (t * (124.0 / 60.0)) % 1.0
            kick_env = math.exp(-beat_phase * 8.5)
            hat_env = math.exp(-((beat_phase * 2.0) % 1.0) * 14.0) * 0.45
            idx = np.arange(self.fft_size, dtype=np.float32) / self.rate if np is not None else None
            if np is not None:
                sig = (
                    kick_env * np.sin(2 * np.pi * (65.0 + 70.0 * kick_env) * (t + idx))
                    + 0.35 * np.sin(2 * np.pi * (220.0 + 180.0 * ((int(t * 4) % 5) / 4.0)) * (t + idx))
                    + hat_env * (np.random.rand(self.fft_size).astype(np.float32) * 2.0 - 1.0)
                )
                return sig * 0.6
            return [0.0] * self.fft_size

        with self.lock:
            return self.ring.copy() if np is not None else list(self.ring)

    def stop(self):
        self.stop_event.set()
        if self.proc is not None:
            try:
                self.proc.terminate()
                self.proc.wait(timeout=0.5)
            except Exception:
                try:
                    self.proc.kill()
                except Exception:
                    pass
            self.proc = None


class VisualizerEngine:
    BAND_EDGES = [1, 2, 3, 5, 7, 10, 14, 19, 26, 36, 50, 68, 92, 125, 170, 230, 320]

    def __init__(self, led_keys, key_count, style="spectrum", palette="rainbow", sens=1.5, smooth=0.62, brightness=1.0, bg_off=True):
        self.led_keys = led_keys
        self.key_count = key_count
        self.style = style
        self.palette = palette
        self.sensitivity = sens
        self.smoothing = smooth
        self.brightness = brightness
        self.bg_off = bg_off
        self.fg_color = (224, 90, 109)
        self.bg_color = (16, 36, 96)

        self.bands = [0.0] * 16
        self.peaks = [0.0] * 16
        self.ripples = []
        self.sparkles = {}
        self.prev_bass = 0.0
        self.hue_shift = 0.0
        self.window = np.hanning(1024).astype(np.float32) if np is not None else None
        self.frame_buf = bytearray(key_count * 3)

    def _compute_bands(self, samples):
        if np is None:
            return
        # Windowed FFT -> dB scale with strict silence gate (-72dB .. -15dB)
        spec = np.abs(np.fft.rfft(samples * self.window)) / (len(samples) * 0.5)
        db = 20.0 * np.log10(spec + 1e-7)
        norm = np.clip((db + 72.0) / 57.0, 0.0, 1.0)

        sm = max(0.1, min(0.92, self.smoothing))
        noise_gate = 0.08
        for b in range(16):
            s = self.BAND_EDGES[b]
            e = max(s + 1, min(len(norm), self.BAND_EDGES[b + 1]))
            raw_v = float(np.mean(norm[s:e]))
            gated = 0.0 if raw_v <= noise_gate else (raw_v - noise_gate) / (1.0 - noise_gate)
            lift = 0.92 + (b / 15.0) * 0.45
            target = 0.0 if gated <= 0.0 else min(1.0, (gated ** 1.15) * self.sensitivity * lift)
            val = self.bands[b] * sm + target * (1.0 - sm)
            self.bands[b] = 0.0 if val < 0.015 else val
            if self.bands[b] > self.peaks[b]:
                self.peaks[b] = self.bands[b]
            else:
                self.peaks[b] = max(0.0, self.peaks[b] - 0.028)

        bass = (self.bands[0] + self.bands[1] + self.bands[2]) / 3.0
        if bass - self.prev_bass > 0.13 and bass > 0.42:
            self.ripples.append([0.0, (self.hue_shift + random.random() * 60.0) % 360.0, min(1.0, bass * 1.25)])
            if len(self.ripples) > 6:
                self.ripples.pop(0)
        self.prev_bass = bass
        self.hue_shift = (self.hue_shift + 1.1 + bass * 2.4) % 360.0

        new_ripples = []
        for r, hue, pwr in self.ripples:
            r += 0.075
            pwr *= 0.92
            if r <= 1.7 and pwr >= 0.04:
                new_ripples.append([r, hue, pwr])
        self.ripples = new_ripples

    def _palette_rgb(self, pos01, intensity01, fcol=-1):
        pal = self.palette
        if pal == "fingers" and 0 <= fcol < len(FINGER_COLUMN_COLORS):
            base = FINGER_COLUMN_COLORS[fcol]
        elif pal == "custom":
            base = self.fg_color
        elif pal == "cyber":
            base = lerp_rgb((255, 20, 147), (0, 229, 255), pos01)
        elif pal == "fire":
            if pos01 < 0.5:
                base = lerp_rgb((255, 20, 0), (255, 130, 0), pos01 * 2.0)
            else:
                base = lerp_rgb((255, 130, 0), (255, 245, 60), (pos01 - 0.5) * 2.0)
        elif pal == "ocean":
            base = lerp_rgb((15, 60, 255), (0, 255, 200), pos01)
        elif pal == "emerald":
            base = lerp_rgb((0, 255, 65), (0, 220, 255), pos01)
        else:
            base = hsl_to_rgb(pos01 * 280.0 + self.hue_shift, 1.0, 0.5)

        bg = (0.0, 0.0, 0.0) if self.bg_off else (self.bg_color[0] * 0.35, self.bg_color[1] * 0.35, self.bg_color[2] * 0.35)
        k = 0.0 if intensity01 < 0.0 else (1.0 if intensity01 > 1.0 else intensity01)
        br = self.brightness
        return (
            clamp255((bg[0] + (base[0] - bg[0]) * k) * br),
            clamp255((bg[1] + (base[1] - bg[1]) * k) * br),
            clamp255((bg[2] + (base[2] - bg[2]) * k) * br),
        )

    def render_frame(self, samples):
        self._compute_bands(samples)
        avg_e = sum(self.bands) / 16.0
        bass = (self.bands[0] + self.bands[1] + self.bands[2]) / 3.0
        treble = (self.bands[10] + self.bands[11] + self.bands[12] + self.bands[13]) / 4.0

        if self.style == "sparkle":
            dead = []
            for lid, sp in self.sparkles.items():
                sp[0] *= 0.84
                if sp[0] < 0.05:
                    dead.append(lid)
            for lid in dead:
                del self.sparkles[lid]
            spawns = int((avg_e + treble) * 7.0)
            for _ in range(spawns):
                pick = random.choice(self.led_keys)
                self.sparkles[pick["led"]] = [1.0, random.random()]

        buf = self.frame_buf
        buf[:] = b"\x00" * len(buf)

        style = self.style
        for k in self.led_keys:
            intensity = 0.0
            color_pos = k["nx"]

            if style == "spectrum":
                level = self.bands[k["col"]]
                row_thr = (5.0 - k["row"] + 0.35) / 5.35
                height = level * 1.15
                if level > 0.02 and height >= row_thr:
                    intensity = min(1.0, 0.55 + (height - row_thr) * 1.8)
                else:
                    peak = self.peaks[k["col"]]
                    if peak > 0.12 and abs(row_thr - peak) < 0.13:
                        intensity = 0.85
                color_pos = row_thr if self.palette == "fire" else k["nx"]
            elif style == "finger_cols":
                fcol = k["fcol"]
                if fcol == 8:
                    e = bass * 0.85 + avg_e * 0.45
                    intensity = min(1.0, e) if e > 0.03 else 0.0
                    color_pos = 0.5
                else:
                    b0 = fcol * 2
                    b1 = min(15, b0 + 1)
                    level = (self.bands[b0] + self.bands[b1]) * 0.5
                    max_r = 5.0 if fcol in (0, 7) else 4.0
                    row_thr = (max_r - k["row"] + 0.35) / (max_r + 0.35)
                    height = level * 1.18
                    if level > 0.02 and height >= row_thr:
                        intensity = min(1.0, 0.55 + (height - row_thr) * 1.8)
                    else:
                        peak = max(self.peaks[b0], self.peaks[b1])
                        if peak > 0.12 and abs(row_thr - peak) < 0.15:
                            intensity = 0.85
                    color_pos = row_thr if self.palette == "fire" else fcol / 7.0
            elif style == "mirror":
                sym_dist = abs(k["nx"] - 0.5) * 2.0
                b_idx = min(15, int(sym_dist * 15))
                level = self.bands[b_idx]
                v_dist = abs(k["ny"] - 0.5) * 2.0
                if v_dist <= level * 1.2:
                    intensity = min(1.0, 0.35 + (level * 1.2 - v_dist) * 1.5)
                color_pos = sym_dist
            elif style == "pulse":
                wave = 0.85 + 0.15 * math.sin(k["nx"] * math.pi * 2.0 + self.hue_shift * 0.05)
                intensity = min(1.0, (bass * 0.85 + avg_e * 0.45) * wave)
                color_pos = (k["nx"] * 0.5 + bass * 0.5) % 1.0
            elif style == "ripple":
                ring = 0.0
                for rp_r, _, rp_pwr in self.ripples:
                    delta = abs(k["dist"] - rp_r)
                    if delta < 0.28:
                        ring = max(ring, (1.0 - delta / 0.28) * rp_pwr)
                intensity = min(1.0, max(ring, bass * 0.22 * (1.0 - min(1.0, k["dist"] * 0.7))))
                color_pos = min(1.0, k["dist"] * 0.8)
            elif style == "vu":
                vu = min(1.0, avg_e * 1.45)
                if k["nx"] <= vu:
                    intensity = min(1.0, 0.55 + (vu - k["nx"]) * 1.5)
                color_pos = k["nx"]
            elif style == "sparkle":
                sp = self.sparkles.get(k["led"])
                intensity = sp[0] if sp else bass * 0.18
                color_pos = sp[1] if sp else k["nx"]

            r, g, b = self._palette_rgb(color_pos, intensity, k["fcol"])
            off = k["led"] * 3
            buf[off] = r
            buf[off + 1] = g
            buf[off + 2] = b

        return buf


def render_vu_bar(bands):
    blocks = " ▁▂▃▄▅▆▇█"
    return "".join(blocks[min(8, max(0, int(v * 8.99)))] for v in bands)


def main():
    parser = argparse.ArgumentParser(description="NT75 System-Audio Music Reactive LED (Offline, Zero Ports)")
    parser.add_argument("--style", choices=STYLES, default="spectrum", help="Kiểu hiệu ứng nhạc")
    parser.add_argument("--palette", choices=PALETTES, default="rainbow", help="Bảng màu RGB")
    parser.add_argument("--fps", type=int, default=26, help="Tốc độ khung hình gửi phím (5..30, mặc định 26)")
    parser.add_argument("--sens", type=float, default=1.5, help="Độ nhạy âm thanh (0.4..4.0)")
    parser.add_argument("--smooth", type=float, default=0.60, help="Độ mượt (0.1..0.9)")
    parser.add_argument("--brightness", type=float, default=1.0, help="Độ sáng (0.2..1.0)")
    parser.add_argument("--bg-on", action="store_true", help="Bật màu nền dịu thay vì tắt nền")
    parser.add_argument("--source", default=None, help="Tên nguồn PulseAudio/PipeWire cụ thể (mặc định: audio tổng)")
    parser.add_argument("--device", default=None, help="Đường dẫn /dev/hidraw* cụ thể (mặc định: tự nhận NT75)")
    parser.add_argument("--demo", action="store_true", help="Chạy nhịp beat mẫu kiểm thử 124 BPM")
    args = parser.parse_args()

    if np is None:
        print("Lỗi: cần gói `numpy` (cài bằng `sudo apt install python3-numpy` hoặc `pip install numpy`).", file=sys.stderr)
        sys.exit(1)

    if args.device:
        dev_path, wireless = args.device, False
    else:
        dev_path, wireless = find_nt75_hidraw()
    if not dev_path:
        print("Không tìm thấy bàn phím NT75 (VID 0x320F, Usage Page 0xFF1C). Hãy kiểm tra cáp USB.", file=sys.stderr)
        sys.exit(1)

    try:
        hid = NT75Hid(dev_path, wireless=wireless)
    except PermissionError:
        print(
            f"Không đủ quyền mở {dev_path}. Hãy đảm bảo đã cài udev rule 70-nt75.rules (MODE=\"0666\") và cắm lại phím.",
            file=sys.stderr,
        )
        sys.exit(1)

    audio = SystemAudioCapture(source=args.source, demo=args.demo)
    running = True

    def on_sig(_sig, _frame):
        nonlocal running
        running = False

    signal.signal(signal.SIGINT, on_sig)
    signal.signal(signal.SIGTERM, on_sig)

    old_tty = None
    is_tty = sys.stdin.isatty()

    try:
        mapped = hid.init_led_map()
        audio.start()

        viz = VisualizerEngine(
            hid.led_keys,
            hid.key_count,
            style=args.style,
            palette=args.palette,
            sens=args.sens,
            smooth=args.smooth,
            brightness=args.brightness,
            bg_off=not args.bg_on,
        )

        print("=================================================================")
        print(f" NT75 Music Reactive LED — Độc lập, 100% Offline, 0 cổng mạng")
        print(f" Thiết bị : {dev_path} ({mapped} phím LED • CMD 0x12 / CMD 0x13)")
        print(f" Nguồn    : {audio.source_desc}")
        print(" Phím tắt : [1-7] Đổi kiểu | [p] Đổi màu | [b] Nền | [+/-] Nhạy | [[/]] Sáng | [q] Thoát")
        print("=================================================================")

        if is_tty:
            old_tty = termios.tcgetattr(sys.stdin)
            tty.setcbreak(sys.stdin.fileno())

        frame_interval = 1.0 / max(5, min(35, args.fps))
        frames = 0
        last_ui = 0.0

        while running:
            t0 = time.monotonic()

            if audio.error:
                print(f"\n[Cảnh báo] {audio.error}")
                break

            # Non-blocking live hotkeys
            if is_tty and select.select([sys.stdin], [], [], 0)[0]:
                ch = sys.stdin.read(1)
                if ch in ("q", "Q", "\x03"):
                    break
                elif ch in "1234567":
                    viz.style = STYLES[int(ch) - 1]
                    if viz.style == "finger_cols":
                        viz.palette = "fingers"
                elif ch in ("p", "P"):
                    viz.palette = PALETTES[(PALETTES.index(viz.palette) + 1) % len(PALETTES)]
                elif ch in ("b", "B"):
                    viz.bg_off = not viz.bg_off
                elif ch in ("+", "="):
                    viz.sensitivity = min(4.0, round(viz.sensitivity + 0.15, 2))
                elif ch in ("-", "_"):
                    viz.sensitivity = max(0.3, round(viz.sensitivity - 0.15, 2))
                elif ch == "]":
                    viz.brightness = min(1.0, round(viz.brightness + 0.1, 2))
                elif ch == "[":
                    viz.brightness = max(0.2, round(viz.brightness - 0.1, 2))

            samples = audio.get_samples()
            frame = viz.render_frame(samples)
            try:
                hid.send_live_frame(frame)
                frames += 1
            except Exception as exc:
                print(f"\nLỗi gửi CMD 0x12: {exc}")
                break

            now = time.monotonic()
            if now - last_ui >= 0.08:
                bar = render_vu_bar(viz.bands)
                sys.stdout.write(
                    f"\r [{bar}] {STYLE_LABELS[viz.style]:<17} | Màu:{viz.palette:<7} | Nhạy:{viz.sensitivity:.1f}x | Sáng:{int(viz.brightness*100):3d}% | #{frames} "
                )
                sys.stdout.flush()
                last_ui = now

            sleep_s = frame_interval - (time.monotonic() - t0)
            if sleep_s > 0.001:
                time.sleep(sleep_s)

    finally:
        if old_tty is not None:
            termios.tcsetattr(sys.stdin, termios.TCSADRAIN, old_tty)
        audio.stop()
        hid.close()
        print("\nĐã dừng Music LED và gửi CMD 0x13 khôi phục hiệu ứng RGB cũ của NT75.")


if __name__ == "__main__":
    main()
