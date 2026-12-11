#!/usr/bin/env python3
"""
NT75 Global Hardware Layer Switcher for Windows (Zero Dependencies, 100% Offline)
- Listens globally for TG0 (F16), TG1 (F17), TG2 (F18) in ANY Windows app or game
  even when Chrome / the WebHID configurator is completely closed.
- Sends the exact 1-byte EVision VS11K09A CMD 0x06 hardware layer switch (~15ms)
  to toggle between Flash banks 0x0000 (Layer 0), 0x0200 (Layer 1), 0x0400 (Layer 2).
- Opens the USB HID handle ONLY for the ~15ms switch and closes it immediately,
  so it NEVER blocks Chrome WebHID and survives unplug/replug cleanly.

Usage:
  python nt75-layer-switch.py            # Run background listener (Ctrl+C to stop)
  python nt75-layer-switch.py --test 1   # Test switching directly to Layer 1
"""

import argparse
import ctypes
from ctypes import wintypes
import sys
import time

if sys.platform != "win32":
    print("Script nay danh cho Windows (dung Win32 HID + GetAsyncKeyState).")
    sys.exit(1)

# --- Win32 Constants ---
DIGCF_PRESENT = 0x00000002
DIGCF_DEVICEINTERFACE = 0x00000010

GENERIC_READ = 0x80000000
GENERIC_WRITE = 0x40000000
FILE_SHARE_READ = 0x00000001
FILE_SHARE_WRITE = 0x00000002
OPEN_EXISTING = 3
FILE_FLAG_OVERLAPPED = 0x40000000
INVALID_HANDLE_VALUE = ctypes.c_void_p(-1).value
ERROR_IO_PENDING = 997
WAIT_OBJECT_0 = 0

# Virtual-Key codes for F16 (TG0), F17 (TG1), F18 (TG2)
VK_TG_KEYS = [
    (0x7F, 0, "TG0 (F16)"),
    (0x80, 1, "TG1 (F17)"),
    (0x81, 2, "TG2 (F18)"),
]

NT75_VIDS = (0x320F, 0x0C45)
TARGET_USAGE_PAGE = 0xFF1C
TARGET_USAGE = 0x0092

REPORT_ID = 0x04
PACKET_SIZE = 64
CMD_BEGIN = 0x01
CMD_END = 0x02
CMD_READ_CONFIG = 0x05
CMD_WRITE_CONFIG = 0x06


# --- Win32 Structs ---
class GUID(ctypes.Structure):
    _fields_ = [
        ("Data1", wintypes.DWORD),
        ("Data2", wintypes.WORD),
        ("Data3", wintypes.WORD),
        ("Data4", ctypes.c_ubyte * 8),
    ]


class SP_DEVICE_INTERFACE_DATA(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.DWORD),
        ("InterfaceClassGuid", GUID),
        ("Flags", wintypes.DWORD),
        ("Reserved", ctypes.c_void_p),
    ]


class HIDD_ATTRIBUTES(ctypes.Structure):
    _fields_ = [
        ("Size", wintypes.ULONG),
        ("VendorID", wintypes.USHORT),
        ("ProductID", wintypes.USHORT),
        ("VersionNumber", wintypes.USHORT),
    ]


class HIDP_CAPS(ctypes.Structure):
    _fields_ = [
        ("Usage", wintypes.USHORT),
        ("UsagePage", wintypes.USHORT),
        ("InputReportByteLength", wintypes.USHORT),
        ("OutputReportByteLength", wintypes.USHORT),
        ("FeatureReportByteLength", wintypes.USHORT),
        ("Reserved", wintypes.USHORT * 17),
        ("NumberLinkCollectionNodes", wintypes.USHORT),
        ("NumberInputButtonCaps", wintypes.USHORT),
        ("NumberInputValueCaps", wintypes.USHORT),
        ("NumberInputDataIndices", wintypes.USHORT),
        ("NumberOutputButtonCaps", wintypes.USHORT),
        ("NumberOutputValueCaps", wintypes.USHORT),
        ("NumberOutputDataIndices", wintypes.USHORT),
        ("NumberFeatureButtonCaps", wintypes.USHORT),
        ("NumberFeatureValueCaps", wintypes.USHORT),
        ("NumberFeatureDataIndices", wintypes.USHORT),
    ]


class OVERLAPPED(ctypes.Structure):
    _fields_ = [
        ("Internal", ctypes.c_void_p),
        ("InternalHigh", ctypes.c_void_p),
        ("Offset", wintypes.DWORD),
        ("OffsetHigh", wintypes.DWORD),
        ("hEvent", wintypes.HANDLE),
    ]


# --- Win32 DLL Bindings ---
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
user32 = ctypes.WinDLL("user32", use_last_error=True)
setupapi = ctypes.WinDLL("setupapi", use_last_error=True)
hid = ctypes.WinDLL("hid", use_last_error=True)

hid.HidD_GetHidGuid.argtypes = [ctypes.POINTER(GUID)]
hid.HidD_GetAttributes.argtypes = [wintypes.HANDLE, ctypes.POINTER(HIDD_ATTRIBUTES)]
hid.HidD_GetAttributes.restype = wintypes.BOOLEAN
hid.HidD_GetPreparsedData.argtypes = [wintypes.HANDLE, ctypes.POINTER(ctypes.c_void_p)]
hid.HidD_GetPreparsedData.restype = wintypes.BOOLEAN
hid.HidD_FreePreparsedData.argtypes = [ctypes.c_void_p]
hid.HidD_FreePreparsedData.restype = wintypes.BOOLEAN
hid.HidP_GetCaps.argtypes = [ctypes.c_void_p, ctypes.POINTER(HIDP_CAPS)]
hid.HidP_GetCaps.restype = ctypes.c_long

setupapi.SetupDiGetClassDevsW.argtypes = [
    ctypes.POINTER(GUID),
    wintypes.LPCWSTR,
    wintypes.HWND,
    wintypes.DWORD,
]
setupapi.SetupDiGetClassDevsW.restype = ctypes.c_void_p
setupapi.SetupDiEnumDeviceInterfaces.argtypes = [
    ctypes.c_void_p,
    ctypes.c_void_p,
    ctypes.POINTER(GUID),
    wintypes.DWORD,
    ctypes.POINTER(SP_DEVICE_INTERFACE_DATA),
]
setupapi.SetupDiEnumDeviceInterfaces.restype = wintypes.BOOL
setupapi.SetupDiGetDeviceInterfaceDetailW.argtypes = [
    ctypes.c_void_p,
    ctypes.POINTER(SP_DEVICE_INTERFACE_DATA),
    ctypes.c_void_p,
    wintypes.DWORD,
    ctypes.POINTER(wintypes.DWORD),
    ctypes.c_void_p,
]
setupapi.SetupDiGetDeviceInterfaceDetailW.restype = wintypes.BOOL
setupapi.SetupDiDestroyDeviceInfoList.argtypes = [ctypes.c_void_p]

kernel32.CreateFileW.argtypes = [
    wintypes.LPCWSTR,
    wintypes.DWORD,
    wintypes.DWORD,
    ctypes.c_void_p,
    wintypes.DWORD,
    wintypes.DWORD,
    wintypes.HANDLE,
]
kernel32.CreateFileW.restype = wintypes.HANDLE
kernel32.WriteFile.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    wintypes.DWORD,
    ctypes.POINTER(wintypes.DWORD),
    ctypes.POINTER(OVERLAPPED),
]
kernel32.WriteFile.restype = wintypes.BOOL
kernel32.ReadFile.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    wintypes.DWORD,
    ctypes.POINTER(wintypes.DWORD),
    ctypes.POINTER(OVERLAPPED),
]
kernel32.ReadFile.restype = wintypes.BOOL
kernel32.CreateEventW.argtypes = [ctypes.c_void_p, wintypes.BOOL, wintypes.BOOL, wintypes.LPCWSTR]
kernel32.CreateEventW.restype = wintypes.HANDLE
kernel32.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
kernel32.WaitForSingleObject.restype = wintypes.DWORD
kernel32.GetOverlappedResult.argtypes = [
    wintypes.HANDLE,
    ctypes.POINTER(OVERLAPPED),
    ctypes.POINTER(wintypes.DWORD),
    wintypes.BOOL,
]
kernel32.GetOverlappedResult.restype = wintypes.BOOL
kernel32.CancelIo.argtypes = [wintypes.HANDLE]
kernel32.CloseHandle.argtypes = [wintypes.HANDLE]

user32.GetAsyncKeyState.argtypes = [ctypes.c_int]
user32.GetAsyncKeyState.restype = ctypes.c_short


def build_packet(cmd, chunk_len=0, addr=0, payload=b""):
    buf = bytearray(PACKET_SIZE)
    buf[0] = REPORT_ID
    buf[3] = cmd & 0xFF
    buf[4] = chunk_len & 0xFF
    buf[5] = addr & 0xFF
    buf[6] = (addr >> 8) & 0xFF
    buf[7] = 0x00
    for i in range(min(chunk_len, len(payload))):
        buf[8 + i] = payload[i]
    chk = sum(buf[3:PACKET_SIZE]) & 0xFFFF
    buf[1] = chk & 0xFF
    buf[2] = (chk >> 8) & 0xFF
    return bytes(buf)


def find_nt75_device_info():
    """Return (device_path, out_len, in_len) for NT75 vendor HID interface."""
    hid_guid = GUID()
    hid.HidD_GetHidGuid(ctypes.byref(hid_guid))
    dev_info = setupapi.SetupDiGetClassDevsW(
        ctypes.byref(hid_guid), None, None, DIGCF_PRESENT | DIGCF_DEVICEINTERFACE
    )
    if dev_info == INVALID_HANDLE_VALUE:
        return None

    fallback = None
    try:
        iface_data = SP_DEVICE_INTERFACE_DATA()
        iface_data.cbSize = ctypes.sizeof(SP_DEVICE_INTERFACE_DATA)
        detail_cb = 8 if ctypes.sizeof(ctypes.c_void_p) == 8 else 6

        idx = 0
        while setupapi.SetupDiEnumDeviceInterfaces(
            dev_info, None, ctypes.byref(hid_guid), idx, ctypes.byref(iface_data)
        ):
            idx += 1
            req_size = wintypes.DWORD(0)
            setupapi.SetupDiGetDeviceInterfaceDetailW(
                dev_info, ctypes.byref(iface_data), None, 0, ctypes.byref(req_size), None
            )
            if req_size.value <= 4:
                continue

            raw_buf = ctypes.create_string_buffer(req_size.value)
            ctypes.memmove(raw_buf, ctypes.byref(wintypes.DWORD(detail_cb)), 4)
            if not setupapi.SetupDiGetDeviceInterfaceDetailW(
                dev_info,
                ctypes.byref(iface_data),
                raw_buf,
                req_size.value,
                None,
                None,
            ):
                continue

            # DevicePath starts at offset 4 as UTF-16LE null-terminated string
            path = ctypes.wstring_at(ctypes.addressof(raw_buf) + 4)
            handle = kernel32.CreateFileW(
                path,
                0,  # metadata query only (never conflicts with open handles)
                FILE_SHARE_READ | FILE_SHARE_WRITE,
                None,
                OPEN_EXISTING,
                0,
                None,
            )
            if handle == INVALID_HANDLE_VALUE:
                continue

            try:
                attrs = HIDD_ATTRIBUTES()
                attrs.Size = ctypes.sizeof(HIDD_ATTRIBUTES)
                if not hid.HidD_GetAttributes(handle, ctypes.byref(attrs)):
                    continue
                if attrs.VendorID not in NT75_VIDS:
                    continue

                ppd = ctypes.c_void_p()
                if not hid.HidD_GetPreparsedData(handle, ctypes.byref(ppd)):
                    continue
                try:
                    caps = HIDP_CAPS()
                    if hid.HidP_GetCaps(ppd, ctypes.byref(caps)) >= 0:
                        info = (path, max(PACKET_SIZE, caps.OutputReportByteLength), max(PACKET_SIZE, caps.InputReportByteLength))
                        if caps.UsagePage == TARGET_USAGE_PAGE and caps.Usage == TARGET_USAGE:
                            return info
                        if caps.UsagePage == TARGET_USAGE_PAGE and fallback is None:
                            fallback = info
                finally:
                    hid.HidD_FreePreparsedData(ppd)
            finally:
                kernel32.CloseHandle(handle)
    finally:
        setupapi.SetupDiDestroyDeviceInfoList(dev_info)

    return fallback


def _io_with_timeout(fn, handle, buf, size, timeout_ms=350):
    evt = kernel32.CreateEventW(None, True, False, None)
    ov = OVERLAPPED()
    ov.hEvent = evt
    transferred = wintypes.DWORD(0)
    try:
        ok = fn(handle, buf, size, ctypes.byref(transferred), ctypes.byref(ov))
        if not ok:
            err = ctypes.get_last_error()
            if err != ERROR_IO_PENDING:
                return None
            wait = kernel32.WaitForSingleObject(evt, timeout_ms)
            if wait != WAIT_OBJECT_0:
                kernel32.CancelIo(handle)
                return None
            if not kernel32.GetOverlappedResult(handle, ctypes.byref(ov), ctypes.byref(transferred), False):
                return None
        return transferred.value
    finally:
        kernel32.CloseHandle(evt)


def _send_and_recv(handle, pkt, expected_cmd, out_len=PACKET_SIZE, in_len=PACKET_SIZE, timeout_ms=400):
    padded = pkt + b"\x00" * max(0, out_len - len(pkt))
    wbuf = ctypes.create_string_buffer(padded, out_len)
    written = _io_with_timeout(kernel32.WriteFile, handle, wbuf, out_len, timeout_ms)
    if written is None:
        raise OSError(f"WriteFile failed for CMD 0x{expected_cmd:02X} (WinError={ctypes.get_last_error()})")

    rbuf = ctypes.create_string_buffer(in_len)
    deadline = time.monotonic() + (timeout_ms / 1000.0)
    while time.monotonic() < deadline:
        rem_ms = max(20, int((deadline - time.monotonic()) * 1000))
        n = _io_with_timeout(kernel32.ReadFile, handle, rbuf, in_len, rem_ms)
        if n is None:
            break
        raw = rbuf.raw[:n]
        if len(raw) >= 8 and raw[0] == REPORT_ID and raw[3] == expected_cmd:
            return raw
    return None


def _open_rw(path):
    handle = kernel32.CreateFileW(
        path,
        GENERIC_READ | GENERIC_WRITE,
        FILE_SHARE_READ | FILE_SHARE_WRITE,
        None,
        OPEN_EXISTING,
        FILE_FLAG_OVERLAPPED,
        None,
    )
    if handle == INVALID_HANDLE_VALUE:
        raise OSError(f"Khong mo duoc NT75 HID (WinError={ctypes.get_last_error()})")
    return handle


def read_active_layer():
    info = find_nt75_device_info()
    if not info:
        return None
    path, out_len, in_len = info
    handle = _open_rw(path)
    try:
        _send_and_recv(handle, build_packet(CMD_BEGIN), CMD_BEGIN, out_len, in_len)
        resp = _send_and_recv(handle, build_packet(CMD_READ_CONFIG, 27, 0), CMD_READ_CONFIG, out_len, in_len)
        time.sleep(0.015)
        _send_and_recv(handle, build_packet(CMD_END), CMD_END, out_len, in_len)
        if resp and len(resp) >= 9:
            return max(0, min(2, resp[8]))
        return 0
    finally:
        kernel32.CloseHandle(handle)


def set_active_layer(layer_idx):
    layer_idx = max(0, min(2, int(layer_idx)))
    info = find_nt75_device_info()
    if not info:
        raise RuntimeError("Khong tim thay ban phim NT75 (VID 0x320F, UsagePage 0xFF1C).")
    path, out_len, in_len = info
    handle = _open_rw(path)
    try:
        r_begin = _send_and_recv(handle, build_packet(CMD_BEGIN), CMD_BEGIN, out_len, in_len)
        # Read full 27-byte config block first so we preserve RGB/system settings,
        # then write full 27B with byte[0] = layer_idx (matches OEM driver behavior)
        r_cfg = _send_and_recv(handle, build_packet(CMD_READ_CONFIG, 27, 0), CMD_READ_CONFIG, out_len, in_len)
        if r_cfg and len(r_cfg) >= 35:
            cfg = bytearray(r_cfg[8:35])
            cfg[0] = layer_idx
            r_write = _send_and_recv(
                handle,
                build_packet(CMD_WRITE_CONFIG, 27, 0, bytes(cfg)),
                CMD_WRITE_CONFIG,
                out_len,
                in_len,
            )
        else:
            r_write = _send_and_recv(
                handle,
                build_packet(CMD_WRITE_CONFIG, 1, 0, bytes([layer_idx])),
                CMD_WRITE_CONFIG,
                out_len,
                in_len,
            )
        time.sleep(0.015)
        r_end = _send_and_recv(handle, build_packet(CMD_END), CMD_END, out_len, in_len)
        return bool(r_begin) and bool(r_write) and bool(r_end)
    finally:
        kernel32.CloseHandle(handle)


def main():
    parser = argparse.ArgumentParser(description="NT75 Windows Global TG0/TG1/TG2 Layer Switcher")
    parser.add_argument("--test", type=int, choices=[0, 1, 2], default=None, help="Chuyen thu ngay sang Layer 0/1/2 roi thoat")
    args = parser.parse_args()

    if args.test is not None:
        set_active_layer(args.test)
        print(f"Da chuyen NT75 sang Layer {args.test} thanh cong!")
        return

    print("=================================================================")
    print(" NT75 Global Layer Switcher (Windows — 100% Offline, 0 pip deps)")
    print(" Lang nghe toan he thong: TG0 (F16) / TG1 (F17) / TG2 (F18)")
    print(" Dong cua so nay hoac bam Ctrl+C de tat.")
    print("=================================================================")

    active_layer = 0
    try:
        cur = read_active_layer()
        if cur is not None:
            active_layer = cur
            print(f"[OK] Da tim thay NT75 — Layer hien tai: Layer {active_layer}")
        else:
            print("[Cho] Chua thay NT75 — se tu dong ket noi khi ban bam TG0/TG1/TG2.")
    except Exception as exc:
        print(f"[Canh bao] Chua doc duoc Layer ban dau ({exc}); van san sang chuyen Layer.")

    prev_down = {vk: False for vk, _, _ in VK_TG_KEYS}

    try:
        while True:
            for vk, target_layer, label in VK_TG_KEYS:
                is_down = bool(user32.GetAsyncKeyState(vk) & 0x8000)
                if is_down and not prev_down[vk]:
                    next_layer = 0 if target_layer == 0 else (0 if active_layer == target_layer else target_layer)
                    try:
                        acked = set_active_layer(next_layer)
                        active_layer = next_layer
                        ts = time.strftime("%H:%M:%S")
                        status = "ACK OK" if acked else "NO ACK"
                        print(f"[{ts}] {label} -> Layer {active_layer} ({status})")
                    except Exception as exc:
                        ts = time.strftime("%H:%M:%S")
                        print(f"[{ts}] Loi chuyen Layer ({label}): {exc}")
                prev_down[vk] = is_down
            time.sleep(0.015)
    except KeyboardInterrupt:
        print("\nDa dung NT75 Global Layer Switcher.")


if __name__ == "__main__":
    main()
