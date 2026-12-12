# NT75 Keymap Configurator (WebHID Offline & Ghi Trực Tiếp)

Ứng dụng cấu hình bàn phím **Epomaker / Next Time 75 (Single Mode)** mã nguồn mở theo phong cách **usevia.app (VIA)**, chạy trực tiếp trên trình duyệt Chrome/Edge bằng **WebHID API**. Mọi cấu hình đều được **ghi trực tiếp vào bộ nhớ chip `EVision VS11K09A`** — không cần phần mềm chạy nền, không dùng AutoHotkey/`keyd`.

## Bảo mật & Quyền riêng tư
- **Không chạy nền, không mở cổng lắng nghe ra mạng ngoài:** Không có background daemon, không có local HTTP/WebSocket API nhận lệnh từ trang web khác, không có CORS mở.
- **100% Ngoại tuyến (Offline):** Không tải font/script từ CDN bên ngoài, không gọi `http://acrox.eevision.com/api/`, không dùng `HookDLL.dll` (`SetWindowsHookExW`).
- **CSP khóa chặt mạng:** Server cục bộ đi kèm đặt sẵn header `Content-Security-Policy: connect-src 'none'` và chỉ bind duy nhất trên `127.0.0.1`.
- **Mức an toàn tuyệt đối (0 cổng cục bộ):** Bạn có thể đẩy thư mục `nt75-webhid/` lên GitHub Pages / Cloudflare Pages (HTTPS tĩnh) để dùng WebHID mà **không cần mở bất kỳ cổng local nào trên máy**.

## Tính năng chính
1. **Giao diện VIA & Song ngữ (Tiếng Việt / English):**
   - Giao diện phím 3D trực quan theo phong cách VIA, mặc định Tiếng Việt (`VI / EN`).
   - Thanh trạng thái lưu ngay trong tab **Keymap**: hiển thị số phím chưa lưu (**chấm cam** = chưa lưu, **chấm xanh ngọc** = đã lưu khác mặc định), nút **Hoàn tác chưa lưu**, và nút **Lưu Keymap xuống phím**.
2. **Ánh xạ phím & 3 Layer lưu trực tiếp trên Flash (`CMD 0x08` / `CMD 0x09`):**
   - Đầy đủ phím chuẩn, phím **Blank (`KC_NO`)** & **`▽` (`KC_TRNS`)** giống `usevia.app`, tổ hợp `Ctrl/Shift/Alt/Win + Phím`, đa phương tiện, văn phòng, Macro (`M1–M8`), chuột, nguồn hệ thống, mục **Đặc biệt** (gồm **Toggle Mic**, **Toggle Touchpad**, **Fn**, **TG0 / TG1 / TG2**), và nhập mã Hex 3-byte.
   - Đọc/ghi độc lập cả 3 vùng Flash trên chip (`0x0000` Layer 0 / `0x0200` Layer 1 / `0x0400` Layer 2), hỗ trợ nút **Đặt lại Layer này** để khôi phục riêng từng Layer mà không mất cấu hình Layer khác.
3. **Macro phần cứng lưu trực tiếp trong chip (`CMD 0x14` / `CMD 0x15`):**
   - Hỗ trợ **5 chế độ chạy** (chạy 1 lần, lặp N lần, lặp khi giữ phím, bật/tắt lặp, phát nhanh), đọc lại macro đang lưu trên chip (`CMD 0x14`), ghi thời gian thực (**Real-time Recorder**), nhập chuỗi văn bản, hiển thị thanh dung lượng bộ nhớ Flash.
4. **Key Tester (Kiểm tra phím & phát hiện double-click/chatter):**
   - Kiểm tra trực tiếp 82 phím theo thời gian thực, đo độ trễ giữa hai lần nhấn để phát hiện lỗi **chatter / double-click** kèm âm thanh phản hồi.
5. **Đèn nền RGB (`CMD 0x06`), Tô màu từng phím (`CMD 0x0B` + `CMD 0x1B`) & Nháy LED theo nhạc (`CMD 0x12` / `CMD 0x13`):**
   - 20 chế độ hiệu ứng chuẩn `default_light.json`, độ sáng (0–4), tốc độ (0–4), hướng chạy, đa sắc/đơn sắc, bảng chọn màu RGB.
   - **Tô màu từng phím (Per-Key Custom RGB):** Tự động đọc bảng ánh xạ LED `CMD 0x1B` để sơn đúng từng phím và lưu xuống Group 1–4 (`CMD 0x0B`).
   - **Nháy LED theo nhạc (Audio Wave — chuẩn NT75 Pro):** Phân tích phổ âm thanh FFT 16 dải ngay trong ứng dụng (100% offline), gồm cả chế độ **10 ngón** & **ngưỡng im lặng (Silence Gate)**, chạy nền bằng Web Worker (`js/music_worker.js`) qua `CMD 0x12` và thoát sạch bằng `CMD 0x13` (không ghi mòn Flash).
   - **Chạy độc lập trên Linux (`nt75-music.py`) & Chuyển Layer (`nt75-layer-switch.py`):** Thu trực tiếp **audio tổng toàn hệ thống** (PipeWire/PulseAudio) mà không cần trình duyệt; hỗ trợ chuyển Layer nóng trên cả Windows và Linux.
6. **Hệ thống, Ứng dụng Desktop (Electron) & Tương thích JSON:**
   - Khóa phím Windows (`WinLock`), đảo `WASD ↔ Mũi tên`, chuyển `NKRO / 6KRO`, chỉnh `Polling Rate` (`1000/500/250/125Hz`), auto-advance khi gán phím.
   - Đóng gói ứng dụng Desktop độc lập cho **Windows (`.exe` Setup & Portable)** và **Linux (`.deb` & `.AppImage`)** hỗ trợ chạy khay hệ thống, tự nhận WebHID và phím tắt chuyển Layer toàn cục (`F16/F17/F18`).
   - Nhập / Xuất tệp JSON tương thích `nt75.json`, **Chế độ Mô phỏng (Demo Mode)** & **Nhật ký gói tin USB HID**.

## Cách chạy

### Cách 1 — Tải ứng dụng Desktop cài sẵn (Khuyên dùng)
Tải bản mới nhất tại mục **[Releases](https://github.com/nvphuoc1172/nt75-webhid/releases)**:
- **Windows:** Chạy `NT75-Keymap-Portable-...-win-x64.exe` (chạy ngay không cần cài) hoặc `NT75.Keymap.Configurator.Setup....exe`.
- **Linux (Ubuntu/Debian):**
  - **Gói `.deb`:** Cài bằng `sudo apt install ./nt75-webhid_1.0.4_amd64.deb` — tự động cấu hình `chrome-sandbox` / profile AppArmor (Ubuntu 24.04+) và cài sẵn udev rule `70-nt75.rules`.
  - **Gói `.AppImage`:** Chạy `chmod +x NT75.Keymap.Configurator-*.AppImage && ./NT75.Keymap.Configurator-*.AppImage` (tự động xử lý sandbox trên Ubuntu 24.04+, không cần thêm `--no-sandbox`; chỉ cần cài 1 lần `70-nt75.rules` ở bước dưới để cấp quyền WebHID).

### Cách 2 — Chạy bản WebHID cục bộ (không cài Electron)

#### Trên Windows
1. Cắm bàn phím NT75 qua cáp USB.
2. Nhấp đúp vào `run-windows.bat` (hoặc chạy `python serve-local.py` trong terminal).
3. Trình duyệt Chrome/Edge sẽ mở `http://127.0.0.1:8765/`.
4. Bấm **Kết nối NT75 (WebHID)** → chọn thiết bị **Next Time 75** (`VID 0x320F`, `PID 0x5055`).
5. Cấu hình xong, bấm **Lưu xuống phím**, sau đó **đóng cửa sổ terminal** để tắt hoàn toàn server cục bộ.

#### Trên Linux
1. Cấp quyền truy cập `hidraw` cho người dùng hiện tại (chỉ cần làm 1 lần — lưu ý tên tệp phải đánh số `< 73` như `70-nt75.rules` để chạy trước `73-seat-late.rules` của `systemd-udev`):
   ```bash
   sudo rm -f /etc/udev/rules.d/99-nt75.rules
   echo 'KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="320f", ATTRS{idProduct}=="5055", MODE="0666", TAG+="uaccess"' | sudo tee /etc/udev/rules.d/70-nt75.rules
   sudo udevadm control --reload-rules && sudo udevadm trigger --subsystem-match=hidraw
   ```
   *(Nếu vẫn báo lỗi mở thiết bị, hãy rút và cắm lại cáp USB của bàn phím).*
2. Chạy `python3 serve-local.py` và mở `http://127.0.0.1:8765/` bằng Chrome/Chromium/Edge.
3. *(Tùy chọn)* Chạy chế độ **Nháy LED theo audio tổng** độc lập không cần mở trình duyệt:
   ```bash
   python3 nt75-music.py
   ```

## Tóm tắt giao thức USB HID (EVision VS11K09A)
- **VID / PID:** `0x320F` / `0x5055` (có dây) hoặc `0x5001` (2.4GHz)
- **UsagePage / Usage:** `0xFF1C` / `0x0092` (Interface `MI_01`, Collection 4)
- **Report ID:** `0x04`, độ dài 64 byte (`[0x04, sumLo, sumHi, cmd, len, addrLo, addrHi, status, payload[56]]`)
- **Các lệnh chính:**
  - `0x01` Begin / `0x02` End (chờ 15ms trước khi gửi End)
  - `0x03` Read Info (34B, `info[5]` = số phím)
  - `0x05` / `0x06` Read/Write Config 27B (`offset = profile * 0x19`)
  - `0x07` / `0x08` Read Default / Current Keymap (`addr = 0x0000` Layer 0, `0x0200` Layer 1, `0x0400` Layer 2)
  - `0x09` Write Keymap (`addr = layer * 0x200`: `0x0000` / `0x0200` / `0x0400`)
  - `0x0B` Write Per-Key Custom RGB (`addr = group * 0x200`)
  - `0x12` Stream Live RGB Frame (Audio Wave / Music Reactive — ghi thẳng XRAM LED, không cần Begin/End mỗi khung hình, không ghi mòn Flash)
  - `0x13` Exit Live RGB Mode (xóa cờ live RGB trên chip và khôi phục ngay hiệu ứng RGB đã lưu)
  - `0x14` / `0x15` Read/Write Onboard Hardware Macros (`0xAA 0x55` header + offset table + 4B events)
  - `0x1B` Read Hardware LED Index Lookup Table
