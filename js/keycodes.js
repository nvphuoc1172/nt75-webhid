/**
 * NT75 (Next Time 75 Single Mode) — Keycode & Lighting Definitions
 * Reverse-engineered directly from the official EVision VS11K09A Windows software.
 */

// 170-entry hardware default keycode reference table (from binary .rdata 0x68a7a0)
// Maps UI key index (0..125) -> 3-byte default hardware keycode [type, b1, b2]
export const REFERENCE_KEY_TABLE = {
  0: [0x20, 0x00, 0x29], // Esc
  1: [0x20, 0x00, 0x3a], // F1
  2: [0x20, 0x00, 0x3b], // F2
  3: [0x20, 0x00, 0x3c], // F3
  4: [0x20, 0x00, 0x3d], // F4
  5: [0x20, 0x00, 0x3e], // F5
  6: [0x20, 0x00, 0x3f], // F6
  7: [0x20, 0x00, 0x40], // F7
  8: [0x20, 0x00, 0x41], // F8
  9: [0x20, 0x00, 0x42], // F9
  10: [0x20, 0x00, 0x43], // F10
  11: [0x20, 0x00, 0x44], // F11
  12: [0x20, 0x00, 0x45], // F12
  13: [0x20, 0x00, 0x46], // PrintScreen
  14: [0x20, 0x00, 0x47], // ScrollLock
  15: [0x20, 0x00, 0x48], // Pause
  16: [0xa0, 0x1b, 0x00], // Special 1
  17: [0xa0, 0x24, 0x00], // Special 2
  21: [0x20, 0x00, 0x35], // ` ~
  22: [0x20, 0x00, 0x1e], // 1
  23: [0x20, 0x00, 0x1f], // 2
  24: [0x20, 0x00, 0x20], // 3
  25: [0x20, 0x00, 0x21], // 4
  26: [0x20, 0x00, 0x22], // 5
  27: [0x20, 0x00, 0x23], // 6
  28: [0x20, 0x00, 0x24], // 7
  29: [0x20, 0x00, 0x25], // 8
  30: [0x20, 0x00, 0x26], // 9
  31: [0x20, 0x00, 0x27], // 0
  32: [0x20, 0x00, 0x2d], // -
  33: [0x20, 0x00, 0x2e], // =
  34: [0x20, 0x00, 0x2a], // Backspace
  35: [0x20, 0x00, 0x49], // Insert
  36: [0x20, 0x00, 0x4a], // Home
  37: [0x20, 0x00, 0x4b], // PageUp
  42: [0x20, 0x00, 0x2b], // Tab
  43: [0x20, 0x00, 0x14], // Q
  44: [0x20, 0x00, 0x1a], // W
  45: [0x20, 0x00, 0x08], // E
  46: [0x20, 0x00, 0x15], // R
  47: [0x20, 0x00, 0x17], // T
  48: [0x20, 0x00, 0x1c], // Y
  49: [0x20, 0x00, 0x18], // U
  50: [0x20, 0x00, 0x0c], // I
  51: [0x20, 0x00, 0x12], // O
  52: [0x20, 0x00, 0x13], // P
  53: [0x20, 0x00, 0x2f], // [
  54: [0x20, 0x00, 0x30], // ]
  55: [0x20, 0x00, 0x31], // \
  56: [0x20, 0x00, 0x4c], // Delete
  57: [0x20, 0x00, 0x4d], // End
  58: [0x20, 0x00, 0x4e], // PageDown
  63: [0x20, 0x00, 0x39], // CapsLock
  64: [0x20, 0x00, 0x04], // A
  65: [0x20, 0x00, 0x16], // S
  66: [0x20, 0x00, 0x07], // D
  67: [0x20, 0x00, 0x09], // F
  68: [0x20, 0x00, 0x0a], // G
  69: [0x20, 0x00, 0x0b], // H
  70: [0x20, 0x00, 0x0d], // J
  71: [0x20, 0x00, 0x0e], // K
  72: [0x20, 0x00, 0x0f], // L
  73: [0x20, 0x00, 0x33], // ;
  74: [0x20, 0x00, 0x34], // '
  75: [0x20, 0x00, 0x28], // Enter
  84: [0x20, 0x02, 0x00], // Left Shift
  85: [0x20, 0x00, 0x1d], // Z
  86: [0x20, 0x00, 0x1b], // X
  87: [0x20, 0x00, 0x06], // C
  88: [0x20, 0x00, 0x19], // V
  89: [0x20, 0x00, 0x05], // B
  90: [0x20, 0x00, 0x11], // N
  91: [0x20, 0x00, 0x10], // M
  92: [0x20, 0x00, 0x36], // ,
  93: [0x20, 0x00, 0x37], // .
  94: [0x20, 0x00, 0x38], // /
  95: [0x20, 0x20, 0x00], // Right Shift
  96: [0x20, 0x00, 0x52], // Up
  105: [0x20, 0x01, 0x00], // Left Ctrl
  106: [0x20, 0x08, 0x00], // Left Win
  107: [0x20, 0x04, 0x00], // Left Alt
  108: [0x20, 0x00, 0x2c], // Space
  109: [0x20, 0x40, 0x00], // Right Alt
  110: [0xa0, 0x01, 0x00], // Fn
  111: [0x20, 0x00, 0x65], // Menu / App
  112: [0x20, 0x10, 0x00], // Right Ctrl
  113: [0x20, 0x00, 0x50], // Left
  114: [0x20, 0x00, 0x51], // Down
  115: [0x20, 0x00, 0x4f], // Right
};

// Modifier bitmask in byte 1 of 0x20 standard keycodes
export const MODIFIERS = [
  { bit: 0x01, id: "lctrl", label: "Ctrl", short: "Ctrl" },
  { bit: 0x02, id: "lshift", label: "Shift", short: "Shift" },
  { bit: 0x04, id: "lalt", label: "Alt", short: "Alt" },
  { bit: 0x08, id: "lwin", label: "Win / Meta", short: "Win" },
  { bit: 0x10, id: "rctrl", label: "R-Ctrl", short: "RCtrl" },
  { bit: 0x20, id: "rshift", label: "R-Shift", short: "RShift" },
  { bit: 0x40, id: "ralt", label: "R-Alt", short: "RAlt" },
  { bit: 0x80, id: "rwin", label: "R-Win", short: "RWin" },
];

// Standard USB HID keyboard usages (Usage Page 0x07)
export const STANDARD_KEYS = [
  { code: 0x00, label: "(None / Disabled)", short: "OFF" },
  { code: 0x04, label: "A", short: "A" },
  { code: 0x05, label: "B", short: "B" },
  { code: 0x06, label: "C", short: "C" },
  { code: 0x07, label: "D", short: "D" },
  { code: 0x08, label: "E", short: "E" },
  { code: 0x09, label: "F", short: "F" },
  { code: 0x0a, label: "G", short: "G" },
  { code: 0x0b, label: "H", short: "H" },
  { code: 0x0c, label: "I", short: "I" },
  { code: 0x0d, label: "J", short: "J" },
  { code: 0x0e, label: "K", short: "K" },
  { code: 0x0f, label: "L", short: "L" },
  { code: 0x10, label: "M", short: "M" },
  { code: 0x11, label: "N", short: "N" },
  { code: 0x12, label: "O", short: "O" },
  { code: 0x13, label: "P", short: "P" },
  { code: 0x14, label: "Q", short: "Q" },
  { code: 0x15, label: "R", short: "R" },
  { code: 0x16, label: "S", short: "S" },
  { code: 0x17, label: "T", short: "T" },
  { code: 0x18, label: "U", short: "U" },
  { code: 0x19, label: "V", short: "V" },
  { code: 0x1a, label: "W", short: "W" },
  { code: 0x1b, label: "X", short: "X" },
  { code: 0x1c, label: "Y", short: "Y" },
  { code: 0x1d, label: "Z", short: "Z" },
  { code: 0x1e, label: "1 !", short: "1" },
  { code: 0x1f, label: "2 @", short: "2" },
  { code: 0x20, label: "3 #", short: "3" },
  { code: 0x21, label: "4 $", short: "4" },
  { code: 0x22, label: "5 %", short: "5" },
  { code: 0x23, label: "6 ^", short: "6" },
  { code: 0x24, label: "7 &", short: "7" },
  { code: 0x25, label: "8 *", short: "8" },
  { code: 0x26, label: "9 (", short: "9" },
  { code: 0x27, label: "0 )", short: "0" },
  { code: 0x28, label: "Enter", short: "Enter" },
  { code: 0x29, label: "Esc", short: "Esc" },
  { code: 0x2a, label: "Backspace", short: "Bksp" },
  { code: 0x2b, label: "Tab", short: "Tab" },
  { code: 0x2c, label: "Space", short: "Space" },
  { code: 0x2d, label: "- _", short: "-" },
  { code: 0x2e, label: "= +", short: "=" },
  { code: 0x2f, label: "[ {", short: "[" },
  { code: 0x30, label: "] }", short: "]" },
  { code: 0x31, label: "\\ |", short: "\\" },
  { code: 0x32, label: "ISO # ~", short: "ISO#" },
  { code: 0x33, label: "; :", short: ";" },
  { code: 0x34, label: "' \"", short: "'" },
  { code: 0x35, label: "` ~", short: "`" },
  { code: 0x36, label: ", <", short: "," },
  { code: 0x37, label: ". >", short: "." },
  { code: 0x38, label: "/ ?", short: "/" },
  { code: 0x39, label: "CapsLock", short: "Caps" },
  { code: 0x3a, label: "F1", short: "F1" },
  { code: 0x3b, label: "F2", short: "F2" },
  { code: 0x3c, label: "F3", short: "F3" },
  { code: 0x3d, label: "F4", short: "F4" },
  { code: 0x3e, label: "F5", short: "F5" },
  { code: 0x3f, label: "F6", short: "F6" },
  { code: 0x40, label: "F7", short: "F7" },
  { code: 0x41, label: "F8", short: "F8" },
  { code: 0x42, label: "F9", short: "F9" },
  { code: 0x43, label: "F10", short: "F10" },
  { code: 0x44, label: "F11", short: "F11" },
  { code: 0x45, label: "F12", short: "F12" },
  { code: 0x46, label: "PrintScreen", short: "PrtSc" },
  { code: 0x47, label: "ScrollLock", short: "ScrLk" },
  { code: 0x48, label: "Pause / Break", short: "Pause" },
  { code: 0x49, label: "Insert", short: "Ins" },
  { code: 0x4a, label: "Home", short: "Home" },
  { code: 0x4b, label: "PageUp", short: "PgUp" },
  { code: 0x4c, label: "Delete", short: "Del" },
  { code: 0x4d, label: "End", short: "End" },
  { code: 0x4e, label: "PageDown", short: "PgDn" },
  { code: 0x4f, label: "Right Arrow", short: "→" },
  { code: 0x50, label: "Left Arrow", short: "←" },
  { code: 0x51, label: "Down Arrow", short: "↓" },
  { code: 0x52, label: "Up Arrow", short: "↑" },
  { code: 0x53, label: "NumLock", short: "NumLk" },
  { code: 0x54, label: "Numpad /", short: "Num/" },
  { code: 0x55, label: "Numpad *", short: "Num*" },
  { code: 0x56, label: "Numpad -", short: "Num-" },
  { code: 0x57, label: "Numpad +", short: "Num+" },
  { code: 0x58, label: "Numpad Enter", short: "Num↵" },
  { code: 0x59, label: "Numpad 1", short: "Num1" },
  { code: 0x5a, label: "Numpad 2", short: "Num2" },
  { code: 0x5b, label: "Numpad 3", short: "Num3" },
  { code: 0x5c, label: "Numpad 4", short: "Num4" },
  { code: 0x5d, label: "Numpad 5", short: "Num5" },
  { code: 0x5e, label: "Numpad 6", short: "Num6" },
  { code: 0x5f, label: "Numpad 7", short: "Num7" },
  { code: 0x60, label: "Numpad 8", short: "Num8" },
  { code: 0x61, label: "Numpad 9", short: "Num9" },
  { code: 0x62, label: "Numpad 0", short: "Num0" },
  { code: 0x63, label: "Numpad .", short: "Num." },
  { code: 0x64, label: "ISO \\ |", short: "ISO\\" },
  { code: 0x65, label: "Application / Menu", short: "Menu" },
  { code: 0x68, label: "F13", short: "F13" },
  { code: 0x69, label: "F14", short: "F14" },
  { code: 0x6a, label: "F15", short: "F15" },
  { code: 0x6b, label: "F16", short: "F16" },
  { code: 0x6c, label: "F17", short: "F17" },
  { code: 0x6d, label: "F18", short: "F18" },
  { code: 0x6e, label: "F19", short: "F19" },
  { code: 0x6f, label: "F20", short: "F20" },
  { code: 0x70, label: "F21", short: "F21" },
  { code: 0x71, label: "F22 (6KRO)", short: "F22" },
  { code: 0x72, label: "F23 (6KRO)", short: "F23" },
  { code: 0x73, label: "F24 (6KRO)", short: "F24" },
  { code: 0x85, label: "Keypad , (JIS/BR)", short: "Num," },
  { code: 0x87, label: "Int1 / Ro (JIS)", short: "Ro" },
  { code: 0x88, label: "Kana / Hiragana", short: "Kana" },
  { code: 0x89, label: "Int3 / Yen (JIS)", short: "Yen" },
  { code: 0x8a, label: "Henkan (JIS)", short: "Henk" },
  { code: 0x8b, label: "Muhenkan (JIS)", short: "Muhe" },
  { code: 0x90, label: "Hangul / Lang1", short: "Lang1" },
  { code: 0x91, label: "Hanja / Lang2", short: "Lang2" },
];

// Multimedia / Consumer Control keys (0x30, usageLo, usageHi) from binary .data 0x6c1cf0 + USB HID Consumer Page 0x0C
export const MEDIA_KEYS = [
  { bytes: [0x30, 0xe9, 0x00], id: "vol_up", short: "Vol+", vi: "Tăng âm lượng", en: "Volume Up" },
  { bytes: [0x30, 0xea, 0x00], id: "vol_down", short: "Vol-", vi: "Giảm âm lượng", en: "Volume Down" },
  { bytes: [0x30, 0xe2, 0x00], id: "vol_mute", short: "Mute", vi: "Tắt tiếng", en: "Mute" },
  { bytes: [0x30, 0x6f, 0x00], id: "bright_up", short: "Bri+", vi: "Tăng độ sáng màn hình (Consumer 0x6F)", en: "Screen Brightness Up (0x6F)" },
  { bytes: [0x30, 0x70, 0x00], id: "bright_down", short: "Bri-", vi: "Giảm độ sáng màn hình (Consumer 0x70)", en: "Screen Brightness Down (0x70)" },
  { bytes: [0x30, 0x73, 0x00], id: "bright_cycle", short: "Bri↻", vi: "Đổi mức sáng màn hình (Linux 0x73)", en: "Brightness Cycle (Linux 0x73)" },
  { bytes: [0x30, 0x72, 0x00], id: "bright_toggle", short: "Bri⚡", vi: "Bật/Tắt đèn màn hình (Win 0x72)", en: "Screen Backlight Toggle (Win 0x72)" },
  { bytes: [0x30, 0xcd, 0x00], id: "play_pause", short: "Play", vi: "Phát / Tạm dừng", en: "Play / Pause" },
  { bytes: [0x30, 0xb7, 0x00], id: "stop", short: "Stop", vi: "Dừng phát", en: "Stop" },
  { bytes: [0x30, 0xb6, 0x00], id: "prev", short: "Prev", vi: "Bài trước", en: "Previous Track" },
  { bytes: [0x30, 0xb5, 0x00], id: "next", short: "Next", vi: "Bài tiếp theo", en: "Next Track" },
  { bytes: [0x30, 0xb3, 0x00], id: "ffwd", short: "FF>>", vi: "Tua tới (Fast Forward)", en: "Fast Forward" },
  { bytes: [0x30, 0xb4, 0x00], id: "rewind", short: "<<RW", vi: "Tua lùi (Rewind)", en: "Rewind" },
  { bytes: [0x30, 0xb8, 0x00], id: "eject", short: "Eject", vi: "Đẩy đĩa (Eject)", en: "Eject" },
  { bytes: [0x30, 0x83, 0x01], id: "player", short: "Media", vi: "Trình phát nhạc", en: "Media Player" },
  { bytes: [0x30, 0x9e, 0x01], id: "cons_lock", short: "Lock", vi: "Khóa màn hình (Consumer)", en: "Screen Lock (Consumer)" },
  { bytes: [0x30, 0x23, 0x02], id: "web_home", short: "Web", vi: "Trang chủ Web", en: "Browser Home" },
  { bytes: [0x30, 0x27, 0x02], id: "web_refresh", short: "Refr", vi: "Tải lại trang", en: "Browser Refresh" },
  { bytes: [0x30, 0x26, 0x02], id: "web_stop", short: "WStop", vi: "Dừng tải trang", en: "Browser Stop" },
  { bytes: [0x30, 0x24, 0x02], id: "web_back", short: "Back", vi: "Quay lại (Web)", en: "Browser Back" },
  { bytes: [0x30, 0x25, 0x02], id: "web_fwd", short: "Fwd", vi: "Đi tiếp (Web)", en: "Browser Forward" },
  { bytes: [0x30, 0x2a, 0x02], id: "web_fav", short: "Fav", vi: "Dấu trang", en: "Browser Bookmarks" },
  { bytes: [0x30, 0x21, 0x02], id: "web_search", short: "Find", vi: "Tìm kiếm", en: "Search" },
  { bytes: [0x30, 0x94, 0x01], id: "my_pc", short: "MyPC", vi: "Máy tính (Explorer)", en: "My Computer" },
  { bytes: [0x30, 0x92, 0x01], id: "calc", short: "Calc", vi: "Máy tính bỏ túi", en: "Calculator" },
  { bytes: [0x30, 0x8a, 0x01], id: "mail", short: "Mail", vi: "Hộp thư (Email)", en: "Email" },
];

// Office shortcuts (0x20, 0x01, hid) from binary .data 0x6c1938
export const OFFICE_KEYS = [
  { bytes: [0x20, 0x01, 0x06], id: "copy", short: "Copy", vi: "Sao chép (Ctrl+C)", en: "Copy (Ctrl+C)" },
  { bytes: [0x20, 0x01, 0x19], id: "paste", short: "Paste", vi: "Dán (Ctrl+V)", en: "Paste (Ctrl+V)" },
  { bytes: [0x20, 0x01, 0x1b], id: "cut", short: "Cut", vi: "Cắt (Ctrl+X)", en: "Cut (Ctrl+X)" },
  { bytes: [0x20, 0x01, 0x1d], id: "undo", short: "Undo", vi: "Hoàn tác (Ctrl+Z)", en: "Undo (Ctrl+Z)" },
  { bytes: [0x20, 0x01, 0x1c], id: "redo", short: "Redo", vi: "Làm lại (Ctrl+Y)", en: "Redo (Ctrl+Y)" },
  { bytes: [0x20, 0x01, 0x16], id: "save", short: "Save", vi: "Lưu (Ctrl+S)", en: "Save (Ctrl+S)" },
  { bytes: [0x20, 0x01, 0x04], id: "select_all", short: "All", vi: "Chọn tất cả (Ctrl+A)", en: "Select All (Ctrl+A)" },
  { bytes: [0x20, 0x01, 0x09], id: "find", short: "Find", vi: "Tìm kiếm (Ctrl+F)", en: "Find (Ctrl+F)" },
  { bytes: [0x20, 0x01, 0x12], id: "open", short: "Open", vi: "Mở tệp (Ctrl+O)", en: "Open (Ctrl+O)" },
  { bytes: [0x20, 0x01, 0x11], id: "new", short: "New", vi: "Tạo mới (Ctrl+N)", en: "New (Ctrl+N)" },
  { bytes: [0x20, 0x01, 0x2e], id: "zoom_in", short: "Zoom+", vi: "Phóng to (Ctrl++)", en: "Zoom In (Ctrl++)" },
  { bytes: [0x20, 0x01, 0x2d], id: "zoom_out", short: "Zoom-", vi: "Thu nhỏ (Ctrl+-)", en: "Zoom Out (Ctrl+-)" },
  { bytes: [0x20, 0x01, 0x27], id: "zoom_reset", short: "Zoom0", vi: "Cỡ gốc (Ctrl+0)", en: "Reset Zoom (Ctrl+0)" },
  { bytes: [0x20, 0x01, 0x17], id: "new_tab", short: "NewTb", vi: "Mở Tab mới (Ctrl+T)", en: "New Tab (Ctrl+T)" },
  { bytes: [0x20, 0x01, 0x1a], id: "close_tab", short: "ClsTb", vi: "Đóng Tab (Ctrl+W)", en: "Close Tab (Ctrl+W)" },
  { bytes: [0x20, 0x03, 0x17], id: "reopen_tab", short: "Reopn", vi: "Mở lại Tab (Ctrl+Shift+T)", en: "Reopen Tab (Ctrl+Shift+T)" },
  { bytes: [0x20, 0x01, 0x2b], id: "next_tab", short: "NxtTb", vi: "Tab kế tiếp (Ctrl+Tab)", en: "Next Tab (Ctrl+Tab)" },
  { bytes: [0x20, 0x03, 0x2b], id: "prev_tab", short: "PrvTb", vi: "Tab trước (Ctrl+Shift+Tab)", en: "Prev Tab (Ctrl+Shift+Tab)" },
  { bytes: [0x20, 0x04, 0x2b], id: "alt_tab", short: "AltTb", vi: "Chuyển cửa sổ (Alt+Tab)", en: "Switch Window (Alt+Tab)" },
  { bytes: [0x20, 0x04, 0x3d], id: "alt_f4", short: "AltF4", vi: "Đóng ứng dụng (Alt+F4)", en: "Close App (Alt+F4)" },
  { bytes: [0x20, 0x08, 0x0f], id: "win_lock_scr", short: "Win+L", vi: "Khóa máy (Win+L)", en: "Lock Screen (Win+L)" },
  { bytes: [0x20, 0x08, 0x07], id: "show_desk", short: "Desk", vi: "Về màn hình chính (Win+D)", en: "Show Desktop (Win+D)" },
  { bytes: [0x20, 0x08, 0x08], id: "win_files", short: "Files", vi: "Trình quản lý tệp (Win+E)", en: "File Explorer (Win+E)" },
  { bytes: [0x20, 0x03, 0x29], id: "task_mgr", short: "TaskM", vi: "Quản lý tác vụ (Ctrl+Shift+Esc)", en: "Task Manager (Ctrl+Shift+Esc)" },
];

// Mouse buttons (0x10) & Fire Keys (0x13) from binary .data 0x6c1d60..0x6c1d96
export const MOUSE_KEYS = [
  { bytes: [0x10, 0x01, 0x00], id: "m_left", short: "M-L", vi: "Chuột trái", en: "Left Click" },
  { bytes: [0x10, 0x02, 0x00], id: "m_right", short: "M-R", vi: "Chuột phải", en: "Right Click" },
  { bytes: [0x10, 0x04, 0x00], id: "m_mid", short: "M-Mid", vi: "Chuột giữa", en: "Middle Click" },
  { bytes: [0x10, 0x10, 0x00], id: "m_fwd", short: "M-Fwd", vi: "Chuột Tiến (Forward)", en: "Mouse Forward" },
  { bytes: [0x10, 0x08, 0x00], id: "m_back", short: "M-Bck", vi: "Chuột Lùi (Back)", en: "Mouse Back" },
  { bytes: [0x13, 0x01, 0x00], id: "m_fire1", short: "Fire1", vi: "Bắn liên thanh 1 (13 01)", en: "Mouse Fire Key 1 (13 01)" },
  { bytes: [0x13, 0x02, 0x00], id: "m_fire2", short: "Fire2", vi: "Bắn liên thanh 2 (13 02)", en: "Mouse Fire Key 2 (13 02)" },
  { bytes: [0x13, 0x03, 0x00], id: "m_fire3", short: "Fire3", vi: "Bắn liên thanh 3 (13 03)", en: "Mouse Fire Key 3 (13 03)" },
];

// System power keys (0x40) from binary .data 0x6c1cd8
export const SYSTEM_KEYS = [
  { bytes: [0x40, 0x01, 0x00], id: "sys_power", short: "Power", vi: "Tắt máy (Power)", en: "System Power" },
  { bytes: [0x40, 0x02, 0x00], id: "sys_sleep", short: "Sleep", vi: "Ngủ (Sleep)", en: "System Sleep" },
  { bytes: [0x40, 0x04, 0x00], id: "sys_wake", short: "Wake", vi: "Đánh thức (Wake)", en: "System Wake" },
];

// Special / Firmware built-in keys (100% direct hardware codes)
export const HW_FN_KEY = [0xa0, 0x01, 0x00]; // Stock MCU hardware Fn
export const BLANK_KEY = [0x20, 0x00, 0x00]; // Blank / KC_NO (Disable key)
export const TRANSPARENT_KEY = [0xff, 0xff, 0xff]; // ▽ / KC_TRNS (Transparent pass-through)

export const SPECIAL_KEYS = [
  { bytes: BLANK_KEY, id: "blank", short: "Blank", isBlank: true, vi: "Đặt trống / Tắt phím (KC_NO)", en: "Set Blank / Disable (KC_NO)" },
  { bytes: null, id: "trns", short: "▽", isTrns: true, vi: "Trong suốt / Kế thừa Layer dưới (KC_TRNS)", en: "Transparent / Pass-through (KC_TRNS)" },
  { bytes: [0x20, 0x00, 0x6f], id: "toggle_mic", short: "Mic", vi: "Toggle Mic (Bật/Tắt Micro)", en: "Toggle Mic" },
  { bytes: [0x20, 0x00, 0x70], id: "toggle_touchpad", short: "Pad", vi: "Toggle Touchpad (Bật/Tắt Touchpad)", en: "Toggle Touchpad" },
  { bytes: HW_FN_KEY, id: "fn", short: "Fn", vi: "Phím Fn (Phần cứng gốc)", en: "Hardware Fn Key" },
  { bytes: [0x20, 0x00, 0x6b], id: "tg0", short: "TG0", vi: "TG0 (Chuyển về Layer 0 — F16)", en: "TG0 (Switch to Layer 0 — F16)" },
  { bytes: [0x20, 0x00, 0x6c], id: "tg1", short: "TG1", vi: "TG1 (Bật / Tắt Layer 1 — F17)", en: "TG1 (Toggle Layer 1 — F17)" },
  { bytes: [0x20, 0x00, 0x6d], id: "tg2", short: "TG2", vi: "TG2 (Bật / Tắt Layer 2 — F18)", en: "TG2 (Toggle Layer 2 — F18)" },
  { bytes: [0xa0, 0x1b, 0x00], id: "ev_1b", short: "EV1B", vi: "Nội bộ EVision 1 (A0 1B)", en: "EVision Internal 1 (A0 1B)" },
  { bytes: [0xa0, 0x1c, 0x00], id: "ev_1c", short: "EV1C", vi: "Nội bộ EVision 2 / LED (A0 1C)", en: "EVision Internal 2 (A0 1C)" },
  { bytes: [0xa0, 0x24, 0x00], id: "ev_24", short: "EV24", vi: "Nội bộ EVision 3 (A0 24)", en: "EVision Internal 3 (A0 24)" },
  ...Array.from({ length: 8 }, (_, idx) => ({
    bytes: [0xd0, 0xa2, idx + 1],
    id: `gkey_${idx + 1}`,
    short: `G${idx + 1}`,
    vi: `G${idx + 1} / Profile nội bộ (D0 A2 0${idx + 1})`,
    en: `EVision G${idx + 1} (D0 A2 0${idx + 1})`,
  })),
];

// 5 official NT75 Macro execution modes verified on real VS11K09A hardware:
//   0x71 <idx> <N>  = Play N times (N=1 -> Regular, N=2..255 -> Stop after N times)
//   0x70 <idx> 0x01 = Release Stop (loop while held, finish cycle on release)
//   0x70 <idx> 0x02 = Press Down (toggle loop on/off)
//   0x70 <idx> 0x03 = Release Immediately (loop while held, stop immediately on release)
export const MACRO_MODES = [
  { id: "regular", opcode: 0x71, param: 0x01, vi: "Chạy 1 lần (Regular)", en: "Regular (Play Once)" },
  { id: "release_stop", opcode: 0x70, param: 0x01, vi: "Giữ để lặp, nhả hết vòng (Release Stop)", en: "Release Stop (Finish Cycle)" },
  { id: "press_down", opcode: 0x70, param: 0x02, vi: "Nhấn để bật/tắt lặp (Press Down / Toggle)", en: "Press Down (Toggle Loop)" },
  { id: "release_imm", opcode: 0x70, param: 0x03, vi: "Giữ để lặp, nhả dừng ngay (Release Immediately)", en: "Release Immediately" },
  { id: "repeat_n", opcode: 0x71, needsCount: true, vi: "Lặp theo số lần chỉ định (Stop after N times)", en: "Stop after specified number of times" },
];

// 8 onboard hardware macro slots (M1..M8)
export const MACRO_KEYS = Array.from({ length: 8 }, (_, idx) => ({
  index: idx,
  bytes: [0x71, idx, 0x01],
  id: `macro_${idx}`,
  short: `M${idx + 1}`,
  vi: `Macro #${idx + 1}`,
  en: `Macro #${idx + 1}`,
}));

// 21 Backlight modes matching DefaultData/default_light.json (array[0])
export const LIGHT_MODES = [
  { hwValue: 1, uiIndex: 1, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Sóng lượn (Corrugated)", en: "Corrugated Wave" },
  { hwValue: 2, uiIndex: 2, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Mây trôi (Cloud)", en: "Clouds Fly" },
  { hwValue: 3, uiIndex: 3, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Xoắn ốc (Spiral)", en: "Spiral" },
  { hwValue: 4, uiIndex: 4, supportsColor: false, supportsSpeed: true, supportsDir: false, vi: "Quang phổ (Spectrum)", en: "Spectrum Cycle" },
  { hwValue: 5, uiIndex: 5, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Hơi thở (Breath)", en: "Breathing" },
  { hwValue: 6, uiIndex: 6, supportsColor: true, supportsSpeed: false, supportsDir: false, vi: "Sáng tĩnh (Static)", en: "Static Solid" },
  { hwValue: 7, uiIndex: 7, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Phản hồi phím (Reaction)", en: "Reactive" },
  { hwValue: 8, uiIndex: 8, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Gợn nước (Ripples)", en: "Ripple Graff" },
  { hwValue: 9, uiIndex: 9, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Xuyên phá (Traverse)", en: "Traverse" },
  { hwValue: 10, uiIndex: 10, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Sao băng (Stars)", en: "Stars Twinkle" },
  { hwValue: 11, uiIndex: 11, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Nháy màu ngẫu nhiên (Random Twinkle)", en: "Random Color Twinkle" },
  { hwValue: 12, uiIndex: 12, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Sóng dọc theo hàng (Row Wave)", en: "Vertical Row Wave" },
  { hwValue: 13, uiIndex: 13, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Sóng tỏa từ tâm (Center Wave)", en: "Center Wave" },
  { hwValue: 14, uiIndex: 14, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Hoạt hình / Xoáy hội tụ (Cartoon)", en: "Cartoon Vortex" },
  { hwValue: 15, uiIndex: 15, supportsColor: true, supportsSpeed: true, supportsDir: false, vi: "Mưa rơi (Rain)", en: "Raindrops" },
  { hwValue: 16, uiIndex: 16, supportsColor: true, supportsSpeed: true, supportsDir: true, vi: "Quét sáng (Scan)", en: "Scanline" },
  { hwValue: 17, uiIndex: 17, supportsColor: true, supportsSpeed: false, supportsDir: false, vi: "Sáng tĩnh (Surmount)", en: "Surmount (Static)" },
  { hwValue: 18, uiIndex: 18, supportsColor: false, supportsSpeed: true, supportsDir: false, vi: "Hoa nở (Flowers)", en: "Flowers Blooming" },
  { hwValue: 20, uiIndex: 20, supportsColor: false, supportsSpeed: false, supportsDir: false, isCustomPerKey: true, vi: "Tùy chỉnh từng phím (Custom RGB)", en: "Per-Key Custom RGB" },
  { hwValue: 21, uiIndex: 21, supportsColor: false, supportsSpeed: false, supportsDir: false, vi: "Tắt đèn nền (Off)", en: "Backlight Off" },
  { hwValue: 29, uiIndex: 29, supportsColor: false, supportsSpeed: false, supportsDir: false, isAudioWave: true, vi: "Nháy theo nhạc (Audio Wave)", en: "Music Reactive (Audio Wave)" },
];

export const COLOR_PRESETS = [
  "#ff0000", "#ff7200", "#fff005", "#00d70f", "#0099ff", "#3153ff", "#5e01d2",
  "#ee00f1", "#ff008a", "#ffa800", "#8dff8d", "#3defff", "#ffffff",
];

// Rotary knob quick presets
export const KNOB_PRESETS = [
  {
    id: "volume",
    vi: "Âm lượng (Mặc định)",
    en: "Volume Control (Default)",
    ccw: [0x30, 0xea, 0x00],
    press: [0x30, 0xe2, 0x00],
    cw: [0x30, 0xe9, 0x00],
  },
  {
    id: "brightness",
    vi: "Độ sáng màn hình",
    en: "Screen Brightness",
    ccw: [0x30, 0x70, 0x00],
    press: [0x30, 0x72, 0x00],
    cw: [0x30, 0x6f, 0x00],
  },
  {
    id: "media",
    vi: "Chuyển bài nhạc",
    en: "Media Navigation",
    ccw: [0x30, 0xb6, 0x00],
    press: [0x30, 0xcd, 0x00],
    cw: [0x30, 0xb5, 0x00],
  },
  {
    id: "zoom",
    vi: "Phóng to / Thu nhỏ",
    en: "Zoom In / Out / Reset",
    ccw: [0x20, 0x01, 0x2d],
    press: [0x20, 0x01, 0x27],
    cw: [0x20, 0x01, 0x2e],
  },
  {
    id: "undo_redo",
    vi: "Hoàn tác / Lưu / Làm lại",
    en: "Undo / Save / Redo",
    ccw: [0x20, 0x01, 0x1d],
    press: [0x20, 0x01, 0x16],
    cw: [0x20, 0x01, 0x1c],
  },
  {
    id: "tabs",
    vi: "Chuyển Tab trình duyệt",
    en: "Browser Tab Switch",
    ccw: [0x20, 0x03, 0x2b], // Ctrl+Shift+Tab
    press: [0x20, 0x01, 0x1a], // Ctrl+W
    cw: [0x20, 0x01, 0x2b], // Ctrl+Tab
  },
  {
    id: "scroll",
    vi: "Cuộn trang (PgUp / Home / PgDn)",
    en: "Page Scroll (PgUp / Home / PgDn)",
    ccw: [0x20, 0x00, 0x4b],
    press: [0x20, 0x00, 0x4a],
    cw: [0x20, 0x00, 0x4e],
  },
];

// Helpers for 3-byte keycodes and nt75.json uint32 Assignment conversion
export function bytesToUint32(bytes) {
  return ((bytes[0] & 0xff) << 16) | ((bytes[1] & 0xff) << 8) | (bytes[2] & 0xff);
}

export function uint32ToBytes(val) {
  return [(val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff];
}

export function bytesEqual(a, b) {
  return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export function formatHexBytes(bytes) {
  return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
}

export function describeKeycode(bytes, lang = "vi") {
  if (!bytes || bytes.length < 3) return { short: "?", full: "Unknown" };
  const [t, b1, b2] = bytes;

  if (t === 0xff && b1 === 0xff && b2 === 0xff) {
    return { short: "▽", full: lang === "vi" ? "Trong suốt (▽ kế thừa Layer 0)" : "Transparent (▽ falls through to Layer 0)" };
  }
  if (t === 0x20 && b1 === 0x00 && b2 === 0x00) {
    return { short: "", full: lang === "vi" ? "Trống / Blank (Tắt phím)" : "Blank / KC_NO (Disabled)" };
  }
  if (t === 0xa0 && b1 === 0x01 && b2 === 0x00) {
    return { short: "Fn", full: lang === "vi" ? "Phím Fn (Phần cứng gốc)" : "Hardware Fn" };
  }
  if (t === 0x20 && b1 === 0x00 && b2 >= 0x6b && b2 <= 0x6d) {
    const layerIdx = b2 - 0x6b;
    return {
      short: `TG${layerIdx}`,
      full:
        layerIdx === 0
          ? lang === "vi"
            ? "TG0 (Chuyển về Layer 0)"
            : "TG0 (Switch to Layer 0)"
          : lang === "vi"
            ? `TG${layerIdx} (Bật / Tắt Layer ${layerIdx})`
            : `TG${layerIdx} (Toggle Layer ${layerIdx})`,
    };
  }
  if (t === 0x20 && b1 === 0x00 && b2 === 0x6f) {
    return { short: "Mic", full: "Toggle Mic (F20)" };
  }
  if (t === 0x20 && b1 === 0x00 && b2 === 0x70) {
    return { short: "Pad", full: "Toggle Touchpad (F21)" };
  }
  if (t === 0xd0 && b1 === 0xa2 && b2 >= 1 && b2 <= 8) {
    return {
      short: `G${b2}`,
      full: lang === "vi" ? `G${b2} / Profile nội bộ (D0 A2 0${b2})` : `EVision G${b2} (D0 A2 0${b2})`,
    };
  }
  if (t === 0xa0 && (b1 === 0x1b || b1 === 0x1c || b1 === 0x24) && b2 === 0x00) {
    const tag = `EV${b1.toString(16).toUpperCase()}`;
    return {
      short: tag,
      full: lang === "vi" ? `Nội bộ EVision (${formatHexBytes(bytes)})` : `EVision Internal (${formatHexBytes(bytes)})`,
    };
  }

  for (const list of [MEDIA_KEYS, MOUSE_KEYS, SYSTEM_KEYS, OFFICE_KEYS]) {
    const found = list.find((k) => bytesEqual(k.bytes, bytes));
    if (found) return { short: found.short, full: found[lang] || found.en };
  }

  if (t === 0x20) {
    const mods = MODIFIERS.filter((m) => (b1 & m.bit) !== 0).map((m) => m.short);
    const keyObj = STANDARD_KEYS.find((k) => k.code === b2);
    if (b2 === 0 && mods.length > 0) {
      const s = mods.join("+");
      return { short: s, full: s };
    }
    const keyShort = keyObj ? keyObj.short : `0x${b2.toString(16).toUpperCase()}`;
    const keyFull = keyObj ? keyObj.label : keyShort;
    if (mods.length > 0) {
      return {
        short: `${mods.map((m) => m[0]).join("")}+${keyShort}`,
        full: `${mods.join(" + ")} + ${keyFull}`,
      };
    }
    return { short: keyShort, full: keyFull };
  }

  if (t === 0x71) {
    const cnt = b2 || 1;
    if (cnt > 1) {
      return {
        short: `M${b1 + 1}×${cnt}`,
        full: lang === "vi" ? `Macro #${b1 + 1} (Lặp ${cnt} lần)` : `Macro #${b1 + 1} (Repeat ${cnt}x)`,
      };
    }
    return { short: `M${b1 + 1}`, full: lang === "vi" ? `Macro #${b1 + 1} (Regular — 1 lần)` : `Macro #${b1 + 1} (Regular — Once)` };
  }
  if (t === 0x70) {
    if (b2 === 0x01) {
      return { short: `M${b1 + 1}↻`, full: lang === "vi" ? `Macro #${b1 + 1} (Release Stop)` : `Macro #${b1 + 1} (Release Stop)` };
    }
    if (b2 === 0x02) {
      return { short: `M${b1 + 1}⏯`, full: lang === "vi" ? `Macro #${b1 + 1} (Press Down / Toggle)` : `Macro #${b1 + 1} (Press Down / Toggle)` };
    }
    if (b2 === 0x03) {
      return { short: `M${b1 + 1}⚡`, full: lang === "vi" ? `Macro #${b1 + 1} (Release Immediately)` : `Macro #${b1 + 1} (Release Immediately)` };
    }
    return { short: `M${b1 + 1}`, full: lang === "vi" ? `Macro #${b1 + 1} (Mode 0x${b2.toString(16).toUpperCase()})` : `Macro #${b1 + 1} (Mode 0x${b2.toString(16).toUpperCase()})` };
  }

  return {
    short: `${t.toString(16).toUpperCase()}:${b2.toString(16).toUpperCase()}`,
    full: `Raw [${formatHexBytes(bytes)}]`,
  };
}
