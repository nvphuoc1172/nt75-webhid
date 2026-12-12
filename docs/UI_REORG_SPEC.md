# Đặc tả Tổ chức lại Giao diện & Chức năng — NT75 Keymap Configurator

> **Trạng thái:** Đang soạn thảo (chỉ cập nhật docs, chưa triển khai code cho tới khi chốt xong toàn bộ).  
> **Mục tiêu:** Sắp xếp lại toàn bộ bố cục theo hướng tối giản, sắc nét kiểu VIA/QMK, loại bỏ trùng lặp nút bấm/gãy dòng và chuẩn hóa luồng thao tác cho màn hình desktop (`1280×820` trở lên).

---

## Phần 1: Kiến trúc tổng thể & Header

### 1.1. Vấn đề hiện tại
- Header cao `54px` nhưng chứa quá nhiều chữ dài khiến:
  - Dòng phụ (`Ghi trực tiếp vào chip • 0 cổng nền • 100% Offline`) bị gãy làm 2 dòng.
  - Các nút tab (`Đèn nền`, `Test phím`, `Hệ thống`) bị rớt 2 dòng.
  - Badge trạng thái (`Đã kết nối: Evision USB DEVICE (320f:5055)`) quá dài, làm chật toàn bộ cụm bên phải.
  - Icon emoji (`⌨️`, `⚡`, `💡`, `🧪`, `⚙️`) thiếu đồng bộ với phong cách kỹ thuật tối giản.

### 1.2. Thiết kế mới (Đã chốt)
- **Header 1 hàng duy nhất (`white-space: nowrap`, không gãy dòng):**
  - **Cụm trái (Thương hiệu):** Logo `NT75` + Tên ngắn `NT75 Configurator` (bỏ dòng mô tả dài trên header; đưa thông tin *Offline / 0 cổng nền* vào tab *Hệ thống* hoặc tooltip).
  - **Cụm giữa (Điều hướng chính — giữ nguyên bố cục 5 tab, tối giản hóa):**
    - Bỏ toàn bộ icon Unicode/emoji, thay bằng **bộ icon SVG nét mảnh (`16×16`)** đồng bộ:
      1. `Keymap` — icon SVG bàn phím (hoặc cuốn sách)
      2. `Macro` — icon SVG nút Play trong vòng tròn
      3. `Đèn nền` — icon SVG bóng đèn (gồm Hiệu ứng, Từng phím, Nháy theo nhạc)
      4. `Test phím` — icon SVG chữ thập y tế (chẩn đoán phím)
      5. `Hệ thống` — icon SVG bánh răng
  - **Cụm phải (Trạng thái & Tiện ích):**
    - Pill trạng thái kết nối gọn (`NT75 (320F:5055)` hoặc `Chưa kết nối`) + nút `Kết nối` / `Ngắt kết nối` gọn.
    - **Bỏ nút `Chế độ Mô phỏng (Demo)` khỏi Header** (nếu cần giữ lại để test nội bộ thì chuyển vào menu phụ trong tab *Hệ thống*).
    - Nút chuyển ngôn ngữ `VI | EN`.

### 1.3. Trạng thái Phần 1
- [x] Giữ nguyên 5 tab chính, thay emoji bằng bộ icon SVG theo quy ước trên.
- [x] Bỏ nút Demo khỏi Header (có thể giấu vào menu phụ trong *Hệ thống*).

---

## Phần 2: Sân khấu bàn phím (Keyboard Stage) & Thanh thao tác chung

### 2.1. Vấn đề hiện tại
- Nhãn các nút Lưu / Đặt lại quá dài (`Hoàn tác chưa lưu`, `Lưu toàn bộ xuống phím`, `Khôi phục mặc định`, `Đặt lại Layer này`, `Lưu Keymap xuống phím`), gây rối mắt và chật chội.
- **Núm xoay (Knob):** Chưa hiển thị trực quan ở góc trên phải mô hình bàn phím NT75.
- **Màu vỏ bàn phím (Case):** Mới chỉ có 1 màu tối cố định, chưa phản ánh đúng 6 phiên bản màu vỏ của NT75.
- **Hiển thị LED trên keycap:** Dải LED ở cạnh dưới keycap quá mảnh, khó quan sát hiệu ứng/màu sắc.
- **Nhãn keycap dài (như Macro `M1↻ Del`):** Dễ bị chật/sát mép trên ô phím `1u`.

### 2.2. Thiết kế mới (Đã chốt)
- **Thanh điều khiển Stage:**
  - **Layer & Profile:** Giữ nguyên `LAYER [0] [1] [2]` và `PROFILE [1] [2] [3]`.
  - **Không hợp nhất các nút**, giữ đúng chức năng tách bạch nhưng **rút gọn text** cho gọn đẹp và đúng nghĩa:
    - `Lưu toàn bộ xuống phím` → `Lưu tất cả`
    - `Khôi phục mặc định` → `Mặc định`
    - `Lưu Keymap xuống phím` → `Lưu Keymap` (hoặc `Lưu Layer`)
    - `Đặt lại Layer này` → `Đặt lại Layer`
    - `Hoàn tác chưa lưu` → `Hoàn tác`
- **Hiển thị Núm xoay (Rotary Knob) trên mô hình:**
  - Vẽ nút núm xoay tròn trực quan ngay tại góc trên phải bàn phím NT75; nhấp vào để chọn và map trực tiếp `Xoay trái (CCW)`, `Nhấn (Press)`, `Xoay phải (CW)`.
- **Chọn màu vỏ bàn phím theo 6 màu model NT75 (Mặc định: `Milky` / Trắng mờ):**
  1. `Đen (Black)` — Đen cơ bản.
  2. `Trắng (White)` — Trắng đục tối giản.
  3. `Trắng trong / Xuyên LED (Transparent)` — Vỏ trong suốt, thấy rõ ánh sáng LED RGB tỏa bên trong.
  4. `Trắng mờ / Trắng đục (Milky / Frosted)` — **Mặc định**, bán trong suốt nhám mờ, LED tỏa dịu.
  5. `Hồng (Pink)` — Hồng pastel.
  6. `Vàng (Yellow)` — Vàng nổi bật.
- **Tăng diện tích hiển thị LED trên keycap:**
  - Mở rộng vùng phát sáng LED trên mỗi keycap (tăng kích thước thanh LED / vùng hắt sáng xung quanh keycap và nền plate dưới phím) để nhìn rõ màu từng phím, hiệu ứng nền và nháy theo nhạc. Có thể cho keycap dạng bán trong suốt. 
- **Chuẩn hóa nhãn keycap:**
  - Nhãn chính rõ ở giữa, nhãn phụ/Macro gọn ở góc để không tràn viền ô `1u`.

### 2.3. Trạng thái Phần 2
- [x] Giữ nguyên Layer/Profile; giữ các nút tách bạch nhưng rút gọn text.
- [x] Hiển thị Núm xoay trực quan trên mô hình NT75.
- [x] Hỗ trợ 6 màu vỏ model NT75 (mặc định `Milky / Frosted`).
- [x] Tăng diện tích phần LED hiển thị trên keycap.

---

## Phần 3: Tổ chức lại các Tab & Chức năng mới

### 3.1. Tab 1 — `Keymap` (Đã chốt — theo bố cục 3 cột)
- **Vấn đề hiện tại:** Thẻ *Chi tiết phím đang chọn* (`selectedKeyInfo`) nằm dưới cuối sidebar trái, bị đẩy ra ngoài khung nhìn ở màn hình `1280×820` và chữ trên nút `Đặt phím đang chọn làm Fn (Phần cứng)` bị tràn viền; nhiều vùng trống thừa ở bên phải khi chọn nhóm ít nút.
- **Bố cục 3 phần rõ ràng:**
  - **Cột trái (Danh mục keycode):** `Cơ bản`, `Đa phương tiện`, `Văn phòng`, `Macro (M1–M8)`, `Chuột`, `Hệ thống`, `Đặc biệt / Layer (TG/Fn)`, `Mã Hex thô`.
  - **Vùng giữa (Bảng chọn keycode):**
    - Thanh công cụ gọn trên cùng: Chọn nhanh **Modifier (`Ctrl / Shift / Alt / Win`)** + ô **Bắt phím nhanh** (nhấn phím thật để gán luôn).
    - Lưới nút gán phím rõ ràng, chia nhóm hợp lý.
  - **Cột phải cố định (Phím đang chọn / Inspector):**
    - Luôn nằm trong tầm mắt (không bị cuộn mất, nút bấm vừa khung không tràn chữ): Tên phím vật lý, mã hiện tại (`20 00 29`), mã mặc định, Slot MCU, nút nhanh rút gọn (`Đặt làm Fn`, `Đặt lại phím`).
    - Nếu chọn **Núm xoay (Knob)**: hiển thị trực tiếp 3 ô `Xoay trái` / `Nhấn` / `Xoay phải` để gán từng chiều.

### 3.2. Tab 2 — `Macro` (Đã chốt)
- Giữ nguyên cấu trúc và chức năng hiện tại (8 slot `M1–M8`, ghi thời gian thực, nhập chuỗi văn bản, bắt tổ hợp 1 phím, chỉnh sửa từng bước, bộ nhớ Flash). Chưa sửa gì thêm.

### 3.3. Tab 3 — `Đèn nền` (Đã chốt)
- Giữ nguyên 3 mục hiện tại (`Hiệu ứng có sẵn`, `Màu từng phím Per-Key RGB`, `Nháy theo nhạc Music LED`). Chưa sửa gì thêm.

### 3.4. Tab 4 — `Test phím` (Đã chốt)
- Giữ nguyên cấu trúc hiện tại (thống kê 1 hàng, phát hiện Double-Click/Chatter, lịch sử phím vừa nhấn, âm thanh & chặn phím hệ thống). Chưa sửa gì thêm.

### 3.5. Tab 5 — `Hệ thống` (Đã chốt)
- **Cài đặt phần cứng:**
  - **Loại bỏ các tùy chọn thử nghiệm không can thiệp được qua phần mềm** (`WinLock`, `WASD Swap`, `6KRO/NKRO`) do giới hạn firmware `Fn` cứng; **chỉ giữ lại `Polling Rate`**.
  - **Bổ sung bảng hướng dẫn tổ hợp phím `Fn` cứng** ngay trong tab này (ví dụ: `Fn + Win` = Khóa phím Windows, `Fn + W` = Đổi WASD ↔ Mũi tên, cùng các tổ hợp `Fn` chỉnh đèn/hệ thống mặc định của NT75).
- **Sao lưu / Khôi phục cấu hình:** Giữ nguyên Import / Export `.json`.
- **Chẩn đoán:** Giữ nguyên `Ma trận phím MCU` và `Log giao tiếp HID` (kèm mục *Chế độ Mô phỏng / Demo* chuyển từ Header vào đây nếu giữ lại để test).

### 3.6. Chức năng mới bổ sung (Global — Đã chốt)
- [x] **Tự động kết nối thiết bị HID đã lưu (Auto-Connect):**
  - Khi mở ứng dụng (WebHID sau khi đã cấp quyền 1 lần hoặc Electron Desktop), tự động kiểm tra danh sách thiết bị HID đã cấp quyền (`navigator.hid.getDevices()`).
  - Nếu phát hiện bàn phím NT75 (`VID 0x320F` / `0x0C45`, ưu tiên `UsagePage 0xFF1C`), tự động kết nối và đọc keymap/config/macro từ chip mà không cần bấm lại nút *Kết nối*.
  - Đồng thời hỗ trợ tự động kết nối lại khi cắm cáp lại (sự kiện `hid.connect`) nếu trước đó đã từng cấp quyền.

---

## Phần 4: Hệ thống thiết kế (Design Tokens, Icon & Quy chuẩn hiển thị)

### 4.1. Khung kích thước & Responsive
- Tối ưu mặc định cho cửa sổ Electron **`1280×820`** (không xuất hiện thanh cuộn ngang, các khu vực thao tác chính nằm gọn trong viewport).
- Font chữ hệ thống rõ nét, kích thước tối thiểu `12px` cho nhãn phụ, `13px–14px` cho điều khiển chính.

### 4.2. Bảng màu & Keycap
- Giữ tông tối trung tính kiểu VIA (nền app đậm vừa, tách biệt rõ 3 lớp: **Header → Stage bàn phím → Dock công cụ**).
- Phân màu keycap rõ ràng: phím chữ thường, phím modifier, phím điểm nhấn (`Esc`, `Enter`), phím được chọn (viền phát sáng rõ), phím **chưa lưu** (chấm cam), phím **đã lưu** (chấm xanh lá hoặc không nhiễu thị giác).
- Tránh dùng nhiều màu chói cùng lúc ở các nút hành động (chỉ giữ 1 màu nhấn chính cho nút *Lưu*).

### 4.3. Thiết kế lại Icon App & Icon System Tray / Top Bar (Đã chốt)
- **App Icon (`electron/icon.png` + favicon web):**
  - Thiết kế lại hoàn toàn bằng đồ họa sắc nét (xuất từ SVG chuẩn vector ở độ phân giải cao `512×512` và các cỡ chuẩn), mang nhận diện bàn phím `NT75` + núm xoay tối giản, bo góc hiện đại, dễ nhận biết trên cả dock tối và sáng.
- **System Tray / Top Bar Icon (Linux GNOME Top Bar & Windows Taskbar Tray):**
  - **Khắc phục lỗi bị chìm màu:** thiết kế icon riêng cho Tray với **độ tương phản cao** (nét trắng/sáng rõ hoặc khung badge sáng + điểm nhấn accent `#e05a6d`, chuẩn kích thước `22×22` / `32×32` có padding hợp lý) để nổi bật rõ ràng trên nền Top Bar/Tray tối của Ubuntu GNOME lẫn taskbar Windows.

### 4.4. Trạng thái Phần 4
- [x] Khung kích thước `1280×820` & bảng màu/keycap chuẩn VIA.
- [x] Thiết kế lại App Icon mới sắc nét.
- [x] Thiết kế riêng Tray/Top Bar Icon tương phản cao, không bị chìm vào thanh hệ thống.

---

## Phần 5: Các tinh chỉnh lặt vặt (Đã chốt)

- **Logo thương hiệu trên Header:** Thay ô chữ `NT75` bên trái thành **icon SVG bàn phím** gọn đẹp.
- **Xóa hẳn tiêu đề phụ trên Header:** Bỏ hoàn toàn dòng *"Ghi trực tiếp vào chip • 0 cổng nền • 100% Offline"* khỏi Header để tiết kiệm không gian.
- **Tên thiết bị trên Pill trạng thái kết nối:**
  - Không hiển thị mã `(320f:5055)` và không dùng tên thô từ USB descriptor (`Evision USB DEVICE`).
  - Ánh xạ sang tên bàn phím thân thiện: **`Next Time 75`** (có dây `0x320F:0x5055`) / **`Next Time 75 Wireless`** (`0x320F:0x5001`), chỉ hiện gọn `Đã kết nối: Next Time 75` (hoặc `Next Time 75` kèm chấm xanh).

---

## Tiến độ chốt Spec
- [x] **Phần 1:** Kiến trúc tổng thể & Header
- [x] **Phần 2:** Sân khấu bàn phím & Thanh thao tác chung
- [x] **Phần 3:** Tổ chức lại các Tab & Chức năng mới
- [x] **Phần 4:** Hệ thống thiết kế (Design Tokens, App Icon & Tray Icon)
- [x] **Phần 5:** Các tinh chỉnh lặt vặt (Logo SVG, bỏ subtitle, tên thiết bị thân thiện)
