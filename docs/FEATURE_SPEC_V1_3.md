# NT75 Keymap Configurator — Đặc tả tính năng v1.3.0 (Draft)

> Tài liệu này mô tả chi tiết chức năng, yêu cầu kỹ thuật, giới hạn phần cứng và các câu hỏi cần chốt cho **2 tính năng lớn tiếp theo**:
> 1. **Lớp tương thích Đa Bàn Phím (Multi-Keyboard Compatibility Layer)**
> 2. **Chế độ Tùy chỉnh Hiệu ứng Nâng cao (Custom Live FX Studio)**

---

## Tính năng 1: Lớp tương thích Đa Bàn Phím (Multi-Keyboard Compatibility Layer)

### 1.1. Mô tả chức năng
Mở rộng kiến trúc hiện tại (vốn chỉ gắn cứng với layout & driver của **NT75 Single Mode**) thành kiến trúc **Adapter / Profile theo từng model phím**, cho phép app tự nhận diện thiết bị qua **VID / PID / UsagePage** khi kết nối WebHID, tự nạp đúng:
- **Layout vật lý** (số phím, kích thước `w/h`, tọa độ `x/row`, có/không có Knob, LED viền, màu vỏ).
- **Driver giao thức HID** (dùng chung `EVisionProtocol` nếu cùng họ chip `VS11K09A/Sonix`, hoặc cắm thêm `ProtocolAdapter` riêng nếu khác hãng chip).
- **Ma trận tính năng hỗ trợ (`capabilities`)**: tự động bật/tắt các tab hoặc mục cài đặt mà bàn phím đó hỗ trợ (VD: có/không có LED viền, số Layer Flash, có hỗ trợ Live RGB `CMD 0x12` hay không, số slot Macro).

### 1.2. Yêu cầu kỹ thuật
- **Tách lớp `KeyboardProfile` (`js/devices/<model>.js`):**
  - Chứa metadata: `id`, `name`, `filters` (VID/PID/UsagePage/Usage), `layout`, `totalCols`, `hasKnob`, `caseColors`, `capabilities` (`layers`, `macros`, `perKeyRgb`, `sideLed`, `liveRgb`, `pollingRate`).
- **Tách giao diện Driver (`DeviceAdapter`):**
  - Chuẩn hóa bộ hàm chung mà `js/app.js` gọi: `connect()`, `disconnect()`, `readDeviceInfo()`, `readAllLayers()`, `writeAllLayers()`, `readConfig()`, `writeConfig()`, `writeCustomRgb()`, `enterLiveRgb()`, `sendLiveRgbFrame()`, `exitLiveRgb()`, `readMacros()`, `writeMacros()`.
  - `NT75Adapter` kế thừa/bọc lại `js/protocol.js` hiện tại → **bảo đảm 100% không đổi byte giao thức nào của NT75**.
- **Electron (`electron/main.cjs`):**
  - Mở rộng danh sách `SUPPORTED_VIDS` / `select-hid-device` và bộ lọc `/dev/hidraw*` trên Linux theo danh sách thiết bị đã đăng ký.
- **Lưu trữ `localStorage` & Export JSON tách theo `deviceId`:**
  - Tránh tình trạng nạp nhầm file JSON keymap/màu của NT75 sang bàn phím khác hoặc ngược lại.

### 1.3. Giới hạn & Ràng buộc
- **Phụ thuộc giao thức USB HID:**
  - Nếu phím mới cùng họ chip **EVision (`0x320F` / `UsagePage 0xFF1C`)**: tái sử dụng được phần lớn `js/protocol.js`, chỉ cần map lại `layout`, `uiToHw`, `ledTable`, và kiểm tra `keyCount` / địa chỉ Layer.
  - Nếu phím mới là **họ chip khác** (VD: Royal Kludge, Akko/MonsGeek, Aula, Ajazz, BYK, QMK/VIA...): cần reverse-engineer gói tin USB HID (qua app gốc hoặc USBPcap/Wireshark) để viết `Adapter` riêng.
  - **Không hỗ trợ Bluetooth trực tiếp** nếu firmware bàn phím khóa kênh cấu hình HID qua Bluetooth (đa số chỉ cho cấu hình qua **USB có dây** hoặc **Dongle 2.4GHz**).
- **An toàn phần cứng:** Không bao giờ gửi gói ghi Flash (`CMD 0x09 / 0x0B / 0x15`) khi chưa khớp đúng `VID:PID` và `keyCount` của model đó (tránh ghi lệch vùng nhớ Flash).

### 1.4. Thông tin mục tiêu: **F-englingdu F75** (ĐÃ GIẢI MÃ TỪ `KB.ini` APP GỐC)
- **Tên hãng / Model:** `F75 Keyboard` (`BYCOMBO4` / `OemDrv.exe`, `Fw = 26`, `CRC = 1`)
- **Họ chip MCU:** **SinoWealth / BY Tech** (tách riêng bằng `BYCombo4Adapter`, không chạm vào `NT75Adapter`)
- **VID / PID:**
  - USB có dây: `0x258A:0x019D` (`REV_1005`)
  - Dongle 2.4GHz: `0x258A:0x0150`
- **Vendor HID Collections:**
  - `UsagePage 0xFF00 / Usage 0x0001` (cấu hình Keymap / LED / Macro)
  - `UsagePage 0xFF02 / Usage 0x0001` & `0x0002` (điều khiển & nạp màn hình TFT)
- **Layout:** 81 phím + Núm xoay (`K82`, slot `90`) — giống NT75 nhưng bỏ phím `PrtSc` thay bằng **màn hình TFT**, viền mỏng và góc vuông sắc hơn. Toàn bộ 81 slot ma trận phần cứng (`0..95`) đã đọc chính xác từ `Dev/kb/KB.ini`.
- **Thông số Màn hình TFT (đã xác nhận từ `KB.ini`):**
  - **Độ phân giải:** **`128 × 128 px`** (`RGBScreen = 1`, màu đầy đủ)
  - **Số frame GIF tối đa:** **`150 frames`** (`MaxScreenFrame = 150`, `ScreenCRC = 1`)
  - **Đồng bộ hệ thống:** `SendTimeOnOpenKB = 1`, `SendSysParam = 2000`, `SyncMask = 1` (hỗ trợ đồng bộ giờ & thông số máy)
- **LED & Tính năng khác:** 19 chế độ LED (`1..18` + `21=Off`, `GaoshouIndex = 18` Per-Key Custom RGB), 5 mức sáng (`LightHW = 1, 5, 10, 15, 20`), 6 mức tốc độ (`0..5`), hỗ trợ chỉnh **Debounce** (`ShowDebounce = 0x04000101`), **MacLayout**, và **FN1/FN2 Layer**.
- **Linux udev rule cần thêm:** `SUBSYSTEM=="hidraw", ATTRS{idVendor}=="258a", ATTRS{idProduct}=="019d", MODE=="0660", GROUP="input", TAG+="uaccess"` (và `0150` cho 2.4GHz).

### 1.5. Module mở rộng cho F-englingdu F75: Custom Màn hình (Ảnh tĩnh & GIF)
- **Mô tả chức năng:**
  - Upload ảnh tĩnh (`PNG / JPG / WebP`) và ảnh động (`GIF`) trực tiếp từ máy tính.
  - Công cụ cắt khung (Crop / Fit / Fill), chỉnh FPS, xem trước trực tiếp (Preview) đúng độ phân giải màn hình phím, và hiển thị thanh dung lượng / số frame tối đa theo phần cứng thực tế.
  - Hỗ trợ đồng bộ giờ hệ thống (Time Sync) lên màn hình bàn phím (nếu firmware hỗ trợ).
- **Yêu cầu kỹ thuật:**
  - Giải mã ảnh & từng frame GIF **100% offline** bằng `ImageDecoder` / `<canvas>` có sẵn trong Chromium/Electron (zero CDN).
  - Chuyển đổi khung hình sang định dạng pixel phần cứng yêu cầu (thường là **RGB565 LE/BE** hoặc RLE/JPEG tùy firmware), chia gói HID có thanh tiến trình (progress bar) và khóa hàng đợi `_cmdQueue` trong suốt quá trình nạp SPI Flash.
- **Giới hạn & Ràng buộc:**
  - Số frame GIF tối đa, độ phân giải (`W×H`) và tốc độ nạp phụ thuộc 100% vào dung lượng SPI Flash & tốc độ USB Full-Speed (12 Mbps) của F-englingdu F75 (thường mất ~3–15 giây cho 1 ảnh GIF).
  - **Không thể đoán mò giao thức nạp màn hình:** Bắt buộc phải phân tích từ **app gốc của hãng** hoặc **USB capture (USBPcap)** để xác định đúng header, độ phân giải, định dạng màu và lệnh xóa/ghi SPI Flash trước khi cho phép flash thật.
  - Chỉ hiển thị tab **Màn hình (Screen)** khi `device.capabilities.tftScreen === true` (tự động ẩn trên NT75).

---

## Tính năng 2: Chế độ Tùy chỉnh Hiệu ứng Nâng cao (Custom Live FX Studio)

### 2.1. Mô tả chức năng
Nâng cấp kênh **Live RGB (`CMD 0x12`)** từ chỗ chỉ dùng cho "Nháy theo nhạc" thành một **Studio tạo hiệu ứng động tùy chỉnh hoàn toàn (Custom Live FX Engine)** — mạnh hơn hẳn 18 hiệu ứng cứng có sẵn trên chip bàn phím:
- **Trình tạo hiệu ứng đa lớp (Layer / Composition) hoặc Timeline Keyframe:**
  - **Chế độ Generator (Tham số nâng cao):** Kết hợp nhiều lớp hiệu ứng chồng lên nhau (Blend modes: `Add` / `Screen` / `Overlay`), VD: *Nền Gradient xoay chậm + Lớp Sao băng lấp lánh + Lớp Sóng lan tỏa khi gõ phím (Reactive Ripple)*.
  - **Chế độ Keyframe / Frame-by-Frame (Hoạt ảnh tự vẽ):** Tự vẽ nhiều khung hình (Frame 1, Frame 2, ..., Frame N) bằng cọ Brush/Gradient/Zone có sẵn, chọn thời lượng mỗi frame (`ms`) và bật **tự động nội suy chuyển màu mượt (Smooth Crossfade / Tweening)** giữa các frame.
  - **Hiệu ứng tương tác hệ thống (tùy chọn mở rộng):**
    - *Reactive Typing Custom:* gõ phím nào phát sóng/tia màu theo bảng màu tự chọn.
    - *Audio Hybrid:* gắn biên độ nhạc (nhịp Bass) vào độ sáng hoặc tốc độ của chính hiệu ứng bạn tự tạo!
    - *Screen Ambilight:* lấy màu màn hình theo vùng hắt trực tiếp xuống bàn phím.
- **Quản lý Preset:** Lưu nhiều hiệu ứng tự tạo vào thư viện cục bộ (`localStorage`), **Xuất / Nhập file `.json`** để chia sẻ preset hiệu ứng với bạn bè / cộng đồng.

### 2.2. Yêu cầu kỹ thuật
- **Tái sử dụng hạ tầng Live RGB đã kiểm chứng:**
  - Dùng chung `dev.enterMusicMode()` (`CMD 0x1C`), `dev.sendLiveRgbFrame()` (`CMD 0x12`), `dev.exitMusicMode()` (`CMD 0x13`) và **Web Worker timer** (`music_worker.js`) để hiệu ứng vẫn chạy mượt khi thu nhỏ app xuống **System Tray** (không bị trình duyệt throttle `requestAnimationFrame`).
- **Tối ưu GPU & CPU (tuân thủ bài học v1.2.0):**
  - Tách biệt nhịp gửi phần cứng (`15–30 FPS`) và nhịp vẽ DOM trên app (có dirty-check lượng tử hóa màu).
  - Không làm lag chuột trên máy yếu / iGPU.
- **Quản lý vòng đời an toàn:**
  - Tự động khóa chéo (mutual exclusion) giữa **Music Reactive** và **Custom Live FX** (bật cái này tự tắt cái kia, luôn gửi `CMD 0x13` khi dừng/đóng app/ngắt kết nối để không kẹt chế độ Live RGB trên chip).
  - Hoạt động độc lập theo tọa độ chuẩn hóa `(nx, ny)` từ `KeyboardProfile.layout` → **tự tương thích luôn với mọi bàn phím mới** có hỗ trợ Live RGB!

### 2.3. Giới hạn & Ràng buộc
- **Không lưu cứng vào chip Flash (chạy qua RAM khi app mở):**
  - MCU `VS11K09A` không cho phép nạp thuật toán hiệu ứng mới vào firmware; mọi hiệu ứng Custom Live FX chạy theo thời gian thực qua `CMD 0x12` → **ưu điểm là 0 chu kỳ mòn Flash**, **nhược điểm là khi tắt hẳn app (hoặc rút phím sang máy không mở app) thì phím quay lại hiệu ứng gốc trong Flash**.
  - *(Trên bản Desktop Electron, app thu gọn xuống System Tray nên hiệu ứng vẫn chạy nền liên tục suốt quá trình dùng máy.)*
- **Giới hạn băng thông USB HID (`~25–30 FPS` trên USB có dây, `~12–15 FPS` trên 2.4GHz):**
  - Mỗi khung hình 86–108 LED cần chia nhiều gói 64B (khoảng 5–7 gói/frame); không thể đẩy lên 60–120 FPS như bàn phím Gaming có USB High-Speed riêng.
- **Tương tác phím thật (Reactive Typing) ngoài app:**
  - Trên **Web**: trình duyệt chỉ bắt được phím gõ khi tab đang focus (không bắt được phím toàn cục khi đang chơi game/gõ Word vì bảo mật trình duyệt).
  - Trên **Electron Desktop**: có thể hỗ trợ Reactive toàn cục ở mức an toàn (hoặc chỉ chạy trong app nếu không muốn gắn global keylogger hook dễ bị Windows Defender báo nhầm).

### 2.4. Phạm vi đã chốt cho Custom Live FX Studio
- **Giai đoạn 1 (v1.3.0):** **Multi-Layer Procedural FX — tối đa 8 lớp hiệu ứng** xếp chồng (chỉnh bật/tắt, thứ tự, chế độ hòa trộn `Normal / Add / Screen`, Opacity, màu, tốc độ, hướng, vùng phím), hỗ trợ lưu/xuất/nhập Preset `.json`, giữ tab **Nháy theo nhạc** riêng và thêm tab **✨ Tự tạo hiệu ứng (Live FX)**.
- **Giai đoạn 2 (sau khi test ổn 8 lớp):** Mở rộng thêm **Vẽ hoạt ảnh từng khung hình (Keyframe Studio)** kèm crossfade mượt giữa các frame.
