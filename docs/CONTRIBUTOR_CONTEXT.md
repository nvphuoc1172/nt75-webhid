# NT75 Keymap Configurator — Tài liệu Bối cảnh & Onboarding cho Contributor

> **Repo:** `nvphuoc1172/nt75-webhid` • **License:** MIT • **Phiên bản hiện tại:** `v1.2.0`
> **Mục tiêu:** Công cụ cấu hình **100% offline, không CDN, không phụ thuộc app gốc** dành cho bàn phím **Epomaker / Next Time 75 (Single Mode, MCU EVision VS11K09A)**, chạy được cả trên **Web (WebHID)** lẫn **Desktop App (Electron Windows & Linux)**.

---

## 1. Cấu trúc mã nguồn

| File / Thư mục | Vai trò chính |
| :--- | :--- |
| `index.html` | Giao diện chính (5 tab: Keymap, Macro, Đèn nền, Test phím, Hệ thống + Layer OSD). |
| `styles.css` | Theme tối lấy cảm hứng từ VIA, 6 màu vỏ NT75, LED viền, thanh kéo chia đôi (`#stageSplitter`), quy tắc ẩn nút Lưu khi bật Auto-Apply. |
| `js/protocol.js` | **Driver WebHID cốt lõi** cho chip EVision `VS11K09A` (đóng gói 64B, checksum, hàng đợi tuần tự `_cmdQueue`, đọc/ghi 3 Layer, Config/LED, Per-Key RGB, Live RGB, Macro Flash). |
| `js/app.js` | Bộ điều khiển UI chính: render bàn phím NT75 (82 phím + Knob) và Full-Size 108 phím (tab Test phím), mô phỏng RGB 24/12 FPS, Macro Editor (Vial/Gọn/Record), Key Tester + Chatter Detector, Auto-fit/Scale & Splitter, Auto-Apply, Debug Mode Easter Egg (click Logo 10 lần). |
| `js/layout.js` | Tọa độ vật lý `NT75_LAYOUT` (82 phím, `16.25u`) và `FULL_108_LAYOUT` (108 phím, `22.5u` cho tab Test phím). |
| `js/keycodes.js` | Bảng mã phím 3-byte EVision (phím thường, Media, Office, Mouse, System, 5 chế độ Macro, `TG0/1/2`, `Fn`, `▽`, `Blank`) + 18 hiệu ứng LED. |
| `js/music_led.js` & `js/music_worker.js` | Engine **Nháy LED theo nhạc** (Web Audio FFT, thanh Gain `0.0–2.0`, noise gate tắt hẳn về 0 khi im lặng, anti-aliasing hàng đỉnh + RGB lerp, Web Worker giữ stream `CMD 0x12` chạy nền). |
| `js/i18n.js` | Từ điển song ngữ **Tiếng Việt (`vi`)** và **Tiếng Anh (`en`)**. |
| `electron/main.cjs` & `preload.cjs` | Wrapper Electron Desktop: auto-select WebHID, System Tray, Global `TG0/TG1/TG2`, **Layer OSD overlay**, và cơ chế đọc `/dev/hidraw*` riêng cho Linux. |
| `electron/after-pack.cjs`, `70-nt75.rules`, `after-install.sh` | Đóng gói Linux (`.deb` / AppImage): udev rule cho WebHID/hidraw + wrapper `GTK_IM_MODULE=gtk-im-context-simple` tránh Wayland/Fcitx5 nuốt phím. |
| `serve-local.py` | HTTP server cục bộ gọn nhẹ để dev/test nhanh trên trình duyệt (`python serve-local.py 8765`). |
| `nt75-layer-switch.py` / `nt75-music.py` | Script Python dự phòng cho người dùng chỉ chạy bản Web (chuyển Layer toàn hệ thống / nháy nhạc không cần Electron). |
| `.github/workflows/` | `deploy-pages.yml` (deploy Web lên GitHub Pages khi push `main`) & `build-release.yml` (tự build Windows Setup/Portable + Linux `.deb`/AppImage + `SHA256SUMS` khi push tag `v*`). |
| `GEMINI.md` | Bộ nhớ kiến trúc & luật chống regression cho AI/dev. |

---

## 2. Giao thức phần cứng EVision `VS11K09A` (Đã kiểm chứng trên phím thật)

### Thông số USB HID & Gói tin
- **VID / PID:** `0x320F:0x5055` (có dây, chunk tối đa `56B`), `0x320F:0x5001` (2.4GHz, chunk `24B`).
- **Vendor Interface:** `UsagePage 0xFF1C`, `Usage 0x0092`, `Report ID 0x04`, độ dài gói `64 bytes` (`wire[0]=0x04`, `wire[1..2]=checksum uint16 LE`, `wire[3]=CMD`, `wire[4]=len`, `wire[5..6]=addr uint16 LE`, `wire[7]=0x00`, `wire[8..63]=payload`).

### Bảng lệnh HID chính (`js/protocol.js`)
| Lệnh | Chức năng | Ghi chú quan trọng |
| :--- | :--- | :--- |
| `0x01` / `0x02` | `BEGIN` / `END` phiên HID | **Bắt buộc** chờ `15ms` trước `0x02` và `85ms` sau `0x02` để MCU 8051 commit Flash an toàn (thiếu sẽ gây nháy LED / reset watchdog). |
| `0x03` | Đọc thông tin thiết bị | `keyCount = 128` (`byte[5] = 0x80`). |
| `0x05` / `0x06` | Đọc / Ghi Config 27B (LED + Layer + Polling) | **`ledModeHw = 20` (`0x14`)** = Per-Key Custom RGB; **`ledModeHw = 17` (`0x11`)** = Chỉnh **LED viền** (tính năng ẩn không có trong app gốc — tuyệt đối không trộn lẫn 2 mode này!). |
| `0x07` / `0x08` / `0x09` | Đọc mặc định / Đọc hiện tại / Ghi Keymap | Chip có **3 bank Layer độc lập trong Flash**: Layer 0 `@ 0x0000`, Layer 1 `@ 0x0200`, Layer 2 `@ 0x0400`. |
| `0x0B` & `0x1B` | Ghi màu Per-Key RGB (384B × 4 Group) & Đọc bảng ánh xạ LED | Ánh xạ qua bảng `CMD 0x1B` (128B). |
| `0x1C` / `0x12` / `0x13` | Bật / Stream khung hình Live RGB / Thoát Live RGB | Ghi trực tiếp vào **RAM** (0 chu kỳ mòn Flash). **Luôn phải gửi `0x13`** khi thoát Nháy theo nhạc để tránh kẹt chế độ. |
| `0x14` / `0x15` | Đọc / Ghi Onboard Macro (tối đa `4096B`, 8 slot `M1–M8`) | Header `16B` (`AA 55`, `totalLen`, `count`) + bảng offset `count*2B`. Mỗi Macro có header **4B** `[evCountLo, evCountHi, 0, 0]` + các event **4B** `[delayLo, delayHi, (isDown<<7)\|evType, evCode]`. Phím thường: `evType=0x0A` (`0x8A/0x0A`); Modifier (`0xE0..0xE7`): `evType=0x09` (`0x89/0x09`, `evCode = bitmask`). |

### 5 Chế độ kích hoạt Macro (mã phím 3-byte đã verify)
- `71 <idx> 01`: **Regular** (chạy 1 lần)
- `71 <idx> <N>`: **Stop after N times** (lặp `N` lần, `1..255`)
- `70 <idx> 01`: **Release Stop** (giữ để lặp, nhả ra chạy hết chu kỳ)
- `70 <idx> 02`: **Press Down** (bấm để bật/tắt lặp liên tục)
- `70 <idx> 03`: **Release Immediately** (giữ để lặp, nhả ra dừng ngay)

### Giới hạn phần cứng đã xác nhận (không phải bug app)
1. **Núm xoay (Knob):** Firmware gốc khóa cứng Vol-/Mute/Vol+ ngoài bảng `CMD 0x09` → trên UI chỉ hiển thị mô phỏng đọc (và tổ hợp giữ Knob 3s đổi chế độ độ sáng là firmware cứng).
2. **Đổi Layer bằng `TG0/TG1/TG2`:** Chip không tự đổi Layer bằng mã `D0 A2 01..03` → app dùng mẹo gán phím `F16/F17/F18` (`20 00 6B/6C/6D`) để Electron/script bắt sự kiện rồi gửi `CMD 0x06` đổi bank Layer trên phần cứng.
3. **Kẹt đèn báo CapsLock:** Lỗi desync nội bộ hiếm gặp của firmware gốc EVision (WebHID bị trình duyệt chặn không cho chạm vào Standard Boot Keyboard Output Report) → xử lý nhanh bằng bấm Caps 2 lần / rút cắm USB / đổi sang Static.
4. **WinLock / Đảo WASD / 6KRO:** Ghi qua `CMD 0x06` không ổn định trên firmware này → khuyến nghị dùng tổ hợp `Fn` cứng (`Fn+Win`, `Fn+W`).

---

## 3. Kiến trúc nhập liệu đa nền tảng (CỰC KỲ QUAN TRỌNG)

> [!CAUTION]
> **Tuyệt đối không trộn lẫn cơ chế bắt phím giữa Linux và Windows/macOS!**

- **Linux (`process.platform === "linux"`):**
  - Đọc trực tiếp `/dev/hidraw*` (`O_RDONLY | O_NONBLOCK`) + `before-input-event` (`nt75-raw-key`) + wrapper `GTK_IM_MODULE=gtk-im-context-simple` để né lỗi Ubuntu 24.04 Wayland/Fcitx5 nuốt `keydown` và X11 `XGrabKey` lặp phím `TG0/TG1/TG2`.
  - Hàm `isDesktopRawKeySupported()` trong `js/app.js` **chỉ được trả về `true` trên Linux**.
- **Windows & macOS (`process.platform !== "linux"`):**
  - Dùng **DOM `keydown` / `keyup` nguyên bản** trong `js/app.js` cho Key Tester, Macro Recorder và bắt phím.
  - **Không bao giờ** gắn `before-input-event` kèm `event.preventDefault()` trên Windows (sẽ làm gãy cặp Down/Up trong Key Tester và Macro Recorder).
  - Dùng `globalShortcut` có debounce (`F16/F17/F18`) cho chuyển Layer toàn hệ thống.

---

## 4. Các nguyên tắc bắt buộc khi đóng góp code (Anti-Regression)

1. **Giữ 100% Offline:** Không thêm link Google Fonts, CDN JS/CSS, hay telemetry.
2. **An toàn Flash & Hàng đợi HID:** Mọi lệnh HID đều phải đi qua `dev._cmdQueue` tuần tự; tính năng Auto-Apply phải có debounce (`450ms`) + `dirtyFlags` để tránh ghi mòn Flash.
3. **Hiệu năng GPU trên máy cấu hình yếu:**
   - **Không dùng `backdrop-filter: blur()`** lồng nhau trên `.via-stage` hoặc `.keyboard-chassis`.
   - **Không gắn `transition: box-shadow`** lên 86 phím `.keycap` (gây đơ con trỏ chuột trên laptop iGPU Windows).
   - Giữ dirty-check lượng tử hóa màu & Adaptive FPS trong `renderRgbPreviewFrame()`.
4. **Macro Round-Trip không mất dữ liệu:** Khi sửa `compileMacroActionsToEvents` / `decompileEventsToMacroActions`, phải bảo toàn chính xác `delay` và `holdMs` của từng bước (không hardcode `20ms`).
5. **Tỷ lệ bàn phím & Knob đồng bộ:** Mọi tọa độ/kích thước phím và Knob phải dùng CSS `calc(... * var(--key-unit))` để tương thích với Auto-fit, Scale slider và Splitter.
6. **Kiểm tra trước khi commit/PR:** Chạy kiểm tra cú pháp nhanh cho toàn bộ module JS/Electron:
   ```bash
   node --check js/app.js && node --check js/protocol.js && node --check js/music_led.js && node --check js/layout.js && node --check js/i18n.js && node --check electron/main.cjs && node --check electron/preload.cjs
   ```

---

## 5. Cách chạy môi trường Dev & Phát hành

- **Chạy bản Web cục bộ (nhanh nhất để test UI + WebHID trên Chrome/Edge):**
  ```bash
  python serve-local.py 8765
  # Mở http://127.0.0.1:8765/ (dùng Ctrl+F5 khi sửa JS/CSS)
  ```
- **Chạy bản Desktop Electron cục bộ:**
  ```bash
  npm install
  npm run electron
  ```
- **Quy trình Release:**
  1. Cập nhật `"version"` trong `package.json` (VD: `"1.2.1"`).
  2. Commit và tạo tag `v1.2.1` → push `main` và tag lên GitHub.
  3. GitHub Actions (`build-release.yml`) sẽ tự động build bản cài Windows (Setup + Portable) và Linux (`.deb` + AppImage), tạo `SHA256SUMS` và xuất bản lên mục Releases.
