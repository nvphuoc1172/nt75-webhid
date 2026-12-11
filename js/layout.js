/**
 * NT75 (Next Time 75 Single Mode) — 75% ANSI Physical Layout + Rotary Knob
 * Key IDs match Skin/XML/DeviceXml/keyboarddevice.xml and DefaultData/Keyboard.json (0..125).
 */

// Grid units: 1u = standard key width. Total width = 16.25u (with gap before right nav column)
export const NT75_LAYOUT = [
  // Row 0: Function row + Rotary Knob at top-right
  { uiIndex: 0, label: "Esc", row: 0, x: 0, w: 1 },
  { uiIndex: 1, label: "F1", row: 0, x: 1.25, w: 1 },
  { uiIndex: 2, label: "F2", row: 0, x: 2.25, w: 1 },
  { uiIndex: 3, label: "F3", row: 0, x: 3.25, w: 1 },
  { uiIndex: 4, label: "F4", row: 0, x: 4.25, w: 1 },
  { uiIndex: 5, label: "F5", row: 0, x: 5.5, w: 1 },
  { uiIndex: 6, label: "F6", row: 0, x: 6.5, w: 1 },
  { uiIndex: 7, label: "F7", row: 0, x: 7.5, w: 1 },
  { uiIndex: 8, label: "F8", row: 0, x: 8.5, w: 1 },
  { uiIndex: 9, label: "F9", row: 0, x: 9.75, w: 1 },
  { uiIndex: 10, label: "F10", row: 0, x: 10.75, w: 1 },
  { uiIndex: 11, label: "F11", row: 0, x: 11.75, w: 1 },
  { uiIndex: 12, label: "F12", row: 0, x: 12.75, w: 1 },
  { uiIndex: 13, label: "PrtSc", row: 0, x: 14.0, w: 1 },

  // Row 1: Number row + Delete
  { uiIndex: 21, label: "` ~", row: 1, x: 0, w: 1 },
  { uiIndex: 22, label: "1", row: 1, x: 1, w: 1 },
  { uiIndex: 23, label: "2", row: 1, x: 2, w: 1 },
  { uiIndex: 24, label: "3", row: 1, x: 3, w: 1 },
  { uiIndex: 25, label: "4", row: 1, x: 4, w: 1 },
  { uiIndex: 26, label: "5", row: 1, x: 5, w: 1 },
  { uiIndex: 27, label: "6", row: 1, x: 6, w: 1 },
  { uiIndex: 28, label: "7", row: 1, x: 7, w: 1 },
  { uiIndex: 29, label: "8", row: 1, x: 8, w: 1 },
  { uiIndex: 30, label: "9", row: 1, x: 9, w: 1 },
  { uiIndex: 31, label: "0", row: 1, x: 10, w: 1 },
  { uiIndex: 32, label: "-", row: 1, x: 11, w: 1 },
  { uiIndex: 33, label: "=", row: 1, x: 12, w: 1 },
  { uiIndex: 34, label: "Backspace", row: 1, x: 13, w: 2 },
  { uiIndex: 56, label: "Del", row: 1, x: 15.25, w: 1 },

  // Row 2: QWERTY + PageUp
  { uiIndex: 42, label: "Tab", row: 2, x: 0, w: 1.5 },
  { uiIndex: 43, label: "Q", row: 2, x: 1.5, w: 1 },
  { uiIndex: 44, label: "W", row: 2, x: 2.5, w: 1 },
  { uiIndex: 45, label: "E", row: 2, x: 3.5, w: 1 },
  { uiIndex: 46, label: "R", row: 2, x: 4.5, w: 1 },
  { uiIndex: 47, label: "T", row: 2, x: 5.5, w: 1 },
  { uiIndex: 48, label: "Y", row: 2, x: 6.5, w: 1 },
  { uiIndex: 49, label: "U", row: 2, x: 7.5, w: 1 },
  { uiIndex: 50, label: "I", row: 2, x: 8.5, w: 1 },
  { uiIndex: 51, label: "O", row: 2, x: 9.5, w: 1 },
  { uiIndex: 52, label: "P", row: 2, x: 10.5, w: 1 },
  { uiIndex: 53, label: "[", row: 2, x: 11.5, w: 1 },
  { uiIndex: 54, label: "]", row: 2, x: 12.5, w: 1 },
  { uiIndex: 55, label: "\\", row: 2, x: 13.5, w: 1.5 },
  { uiIndex: 37, label: "PgUp", row: 2, x: 15.25, w: 1 },

  // Row 3: ASDF + PageDown
  { uiIndex: 63, label: "Caps", row: 3, x: 0, w: 1.75 },
  { uiIndex: 64, label: "A", row: 3, x: 1.75, w: 1 },
  { uiIndex: 65, label: "S", row: 3, x: 2.75, w: 1 },
  { uiIndex: 66, label: "D", row: 3, x: 3.75, w: 1 },
  { uiIndex: 67, label: "F", row: 3, x: 4.75, w: 1 },
  { uiIndex: 68, label: "G", row: 3, x: 5.75, w: 1 },
  { uiIndex: 69, label: "H", row: 3, x: 6.75, w: 1 },
  { uiIndex: 70, label: "J", row: 3, x: 7.75, w: 1 },
  { uiIndex: 71, label: "K", row: 3, x: 8.75, w: 1 },
  { uiIndex: 72, label: "L", row: 3, x: 9.75, w: 1 },
  { uiIndex: 73, label: ";", row: 3, x: 10.75, w: 1 },
  { uiIndex: 74, label: "'", row: 3, x: 11.75, w: 1 },
  { uiIndex: 75, label: "Enter", row: 3, x: 12.75, w: 2.25 },
  { uiIndex: 58, label: "PgDn", row: 3, x: 15.25, w: 1 },

  // Row 4: ZXCV + Up + End
  { uiIndex: 84, label: "Shift", row: 4, x: 0, w: 2.25 },
  { uiIndex: 85, label: "Z", row: 4, x: 2.25, w: 1 },
  { uiIndex: 86, label: "X", row: 4, x: 3.25, w: 1 },
  { uiIndex: 87, label: "C", row: 4, x: 4.25, w: 1 },
  { uiIndex: 88, label: "V", row: 4, x: 5.25, w: 1 },
  { uiIndex: 89, label: "B", row: 4, x: 6.25, w: 1 },
  { uiIndex: 90, label: "N", row: 4, x: 7.25, w: 1 },
  { uiIndex: 91, label: "M", row: 4, x: 8.25, w: 1 },
  { uiIndex: 92, label: ",", row: 4, x: 9.25, w: 1 },
  { uiIndex: 93, label: ".", row: 4, x: 10.25, w: 1 },
  { uiIndex: 94, label: "/", row: 4, x: 11.25, w: 1 },
  { uiIndex: 95, label: "R-Shift", row: 4, x: 12.25, w: 1.75 },
  { uiIndex: 96, label: "↑", row: 4, x: 14.15, w: 1 },
  { uiIndex: 57, label: "End", row: 4, x: 15.25, w: 1 },

  // Row 5: Bottom modifiers + Arrows
  { uiIndex: 105, label: "Ctrl", row: 5, x: 0, w: 1.25 },
  { uiIndex: 106, label: "Win", row: 5, x: 1.25, w: 1.25 },
  { uiIndex: 107, label: "Alt", row: 5, x: 2.5, w: 1.25 },
  { uiIndex: 108, label: "Space", row: 5, x: 3.75, w: 6.25 },
  { uiIndex: 109, label: "R-Alt", row: 5, x: 10.0, w: 1 },
  { uiIndex: 110, label: "Fn", row: 5, x: 11.0, w: 1 },
  { uiIndex: 112, label: "R-Ctrl", row: 5, x: 12.0, w: 1 },
  { uiIndex: 113, label: "←", row: 5, x: 13.15, w: 1 },
  { uiIndex: 114, label: "↓", row: 5, x: 14.15, w: 1 },
  { uiIndex: 115, label: "→", row: 5, x: 15.15, w: 1 },
];

export const TOTAL_UI_SLOTS = 126;
