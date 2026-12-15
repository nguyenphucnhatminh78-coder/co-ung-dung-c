# THAM CHIẾU GIÁO TRÌNH – CHƯƠNG 8 XOẮN THUẦN TÚY

> Bản trích yếu do **giảng viên** cung cấp, đã được giảng viên đối chiếu trực tiếp với Giáo trình Cơ học ứng dụng 2025.
> Đây **không phải** nội dung Claude tự suy luận.
> Không tự sửa công thức hoặc đổi ký hiệu trong file này nếu giảng viên chưa yêu cầu.
> Các mục 4, 6, 7 là quy ước triển khai website do giảng viên quyết định.

Nguồn: Giáo trình Cơ học ứng dụng 2025 – Cao đẳng Kỹ thuật Cao Thắng, Chương 8, mục 8.2.

## 1. Mômen quán tính độc cực

Giáo trình định nghĩa:

`Jρ = ∫ ρ² dF`

Với mặt cắt tròn đặc:

`Jρ = πD⁴/32 ≈ 0,1D⁴`

Với mặt cắt tròn rỗng:

`Jρ = πD⁴/32 × [1 − (d/D)⁴]`

đặt:

`η = d/D`

nên:

`Jρ = πD⁴/32 × (1 − η⁴) ≈ 0,1D⁴(1 − η⁴)`

Giáo trình gọi đại lượng này là mômen quán tính độc cực.

## 2. Ứng suất tiếp

Công thức tại bán kính `ρ`:

`τρ = Mz·ρ / J`

Giáo trình ghi ký hiệu mômen quán tính trong phần này là `Jo`, trong khi phần định nghĩa phía trên dùng `Jρ`.
Đây là sự không thống nhất ký hiệu trong chính giáo trình.

Website thống nhất dùng:

`Jρ`

cho cùng đại lượng.

Ứng suất lớn nhất xuất hiện tại chu vi, khi `ρ = R`:

`τmax = |Mz|·R / Jρ`

Đặt:

`Wo = Jρ/R`

giáo trình gọi `Wo` là môđun chống xoắn của mặt cắt ngang.

Suy ra:

`τmax = |Mz| / Wo`

Đơn vị của `Wo`:

`m³, cm³, mm³, ...`

## 3. Công thức suy ra cho tiết diện

Với tròn đặc:

`R = D/2`

nên:

`Wo = Jρ/R = πD³/16 ≈ 0,2D³`

Với tròn rỗng:

`Wo = πD³/16 × (1 − η⁴)`

và:

`≈ 0,2D³(1 − η⁴)`

Lưu ý:

Website phải dùng công thức chính xác có `π` để tính.
Các dạng `0,1D⁴` và `0,2D³` chỉ hiển thị như công thức gần đúng theo giáo trình.

## 4. Đơn vị dùng cho website

Quy ước website:

* `D, d`: cm
* `Jρ`: cm⁴
* `Wo`: cm³
* `Mz`: kN·m
* `τ`: kN/cm²

Khi tính ứng suất phải đổi:

`1 kN·m = 100 kN·cm`

rồi mới dùng:

`τmax = |Mz| / Wo`

vì `Wo` đang tính bằng `cm³`.

Giáo trình thực hiện đúng kiểu đổi này trong ví dụ tính ứng suất.

## 5. Trục thay đổi tiết diện

Giáo trình có ví dụ trục bậc với các đoạn có đường kính khác nhau.

Khi tiết diện thay đổi:

* `Mz` không tự thay đổi nếu tại vị trí đó không có mômen ngoài;
* nhưng phải chia đoạn để tính lại:
   * `Jρ`;
   * `Wo`;
   * `τmax`.

Mỗi đoạn dùng đúng tiết diện của đoạn đó.

## 6. Phạm vi PR tiếp theo

PR tiếp theo chỉ làm:

`Jρ + Wo + τρ + τmax`

Có:

* tròn đặc;
* tròn rỗng;
* trục thay đổi tiết diện;
* xác định đoạn có `τmax` lớn nhất.

Chưa làm:

* `[τ]`;
* điều kiện bền;
* góc xoắn;
* `G`;
* điều kiện cứng;
* Uốn.

## 7. Quy tắc triển khai

* giữ nguyên `buildMz`;
* điểm đổi tiết diện không được tạo bước nhảy giả trên biểu đồ `Mz`;
* không sửa phần `Mz` đã hoàn thành;
* không dùng `0,1` hoặc `0,2` làm công thức tính chính trong engine;
* chưa cho sinh viên nhập `ρ`;
* `τρ` chỉ dùng để giải thích phân bố ứng suất;
* công cụ tính chính tập trung vào `τmax`.

---

## 8. Bổ sung: góc xoắn, điều kiện bền, điều kiện cứng (chép từ Giáo trình 2025)

> Phần 8–10 do Claude chép từ file PDF *Giáo trình Cơ học ứng dụng 2025* (Chương 8, trang 103 và 106–116)
> mà giảng viên gửi ngày 15/12/2026. Công thức chép đúng như giáo trình (giáo trình viết `Jo` trong phần này; website thống nhất dùng `Jρ`, xem mục 2).
> Các quyết định triển khai ở mục 10 được giảng viên giao Claude lựa chọn ("cái nào tốt … là duyệt").

### 8.1. Góc xoắn (mục 8.1.3.2)

* `φ = ∫ Mz/(G·Jρ) dz`, đơn vị radian.
* Nếu trên suốt chiều dài `l` tỉ số `Mz/(G·Jρ)` không đổi: `φ = Mz·l/(G·Jρ)` (rad), hay `φ = (180°/π) × Mz·l/(G·Jρ)` (độ).
* Ghi chú của giáo trình: khi tính góc xoắn phải chú ý **dấu của Mz** và kích thước mặt cắt để tính `Jρ` trong đoạn cần tính.
* Góc xoắn tỷ đối: `θ = dφ/dz = Mz/(G·Jρ)` (radian/cm hay radian/m); đổi ra độ: `θ = (180°/π) × Mz/(G·Jρ)` (độ/m).
* `G`: môđun đàn hồi khi trượt. Tích `G·Jρ`: độ cứng xoắn.

### 8.2. Điều kiện bền (mục 8.3.1.1)

Ứng suất tiếp lớn nhất trên các mặt cắt ngang không vượt quá ứng suất cho phép.

* Kiểm tra bền: `τmax = |Mz| / Wo ≤ [τ]`.
* Xác định tải trọng cho phép: `Mz ≤ [τ]·Wo`.
* Chọn kích thước mặt cắt ngang: `Wo ≥ Mz/[τ]` ⇒ tròn đặc `D ≥ ∛(Mz / (0,2·[τ]))`; tròn rỗng `D ≥ ∛(Mz / (0,2·(1 − η⁴)·[τ]))`.
* Liên hệ công suất – tốc độ quay – mômen xoắn: `m = 9,55·N/n`.
* Câu kết luận của giáo trình: "Vậy trục AD thỏa điều kiện bền."

### 8.3. Điều kiện cứng (mục 8.3.1.2)

Góc xoắn tỷ đối lớn nhất không được vượt quá góc xoắn tỷ đối cho phép: `θmax ≤ [θ]`.
`[θ]` cho trong sổ tay kỹ thuật; thường `[θ] = 0,15 độ/m`.

* Kiểm tra cứng: `θmax = |Mz| / (G·Jρ) ≤ [θ]`.
* Xác định tải trọng cho phép: `Mz ≤ [θ]·G·Jρ`.
* Tính kích thước mặt cắt: `Jρ ≥ Mz/(G·[θ])` ⇒ tròn đặc `D ≥ ∜(Mz / (0,1·G·[θ]))`; tròn rỗng `D ≥ ∜(Mz / (0,1·G·(1 − η⁴)·[θ]))`.
* Câu kết luận của giáo trình: "Vậy trục AC thỏa điều kiện cứng."

## 9. Ví dụ của giáo trình dùng làm test

Đơn vị website: kN·m, cm, kN/cm². Cột "π chính xác" là giá trị website tính.

| Ví dụ | Dữ liệu | Giáo trình (dạng gần đúng) | π chính xác |
|---|---|---|---|
| Ví dụ 4 (Hình 8.14) | d = 50 mm; mA = 150, mB = 325, mC = 75 N·m; AB = 500, BC = 400, CD = 500 mm; [τ] = 14·10⁷ N/m² = 14 kN/cm² | τmax = τCD = 10·10⁶ N/m² (= 1 kN/cm²); thỏa | 1,019 kN/cm²; thỏa |
| Ví dụ 5 (Hình 8.15) | [τ] = 14 kN/cm²; mA = 150, mC = 280, mD = 40 N·m; tìm d | d ≥ 1,82 cm, chọn d = 2 cm | (dạng chọn kích thước) |
| Ví dụ 6 (Hình 8.16) | trục bậc ngàm tại E; m₁ = 1, m₂ = 2,5, m₃ = 3,5 kN·m; d₁ = 5 (AC), d₂ = 6 (CE); AB = BC = 0,2 m, CD = 0,1 m, DE = 0,15 m; [τ] = 10; G = 8·10³ | τBC = 6, τDE = 4,63; thỏa; φA = −5,5·10⁻⁴ rad | τBC = 6,112, τDE = 4,716; thỏa; φA = −5,635·10⁻⁴ rad |
| Ví dụ 7 (Hình 8.17) | trục bậc ngàm tại A; mB = 250, mC = 450 N·m; d₁ = 5, d₂ = 3; AB = 0,3, BC = 0,5 m; G = 1,15·10⁴ | τBC = 8,333; φC = 0,025 rad | τBC = 8,488; φC = 0,0255 rad |
| Ví dụ 8 (Hình 8.18) | d = 75 mm; mA = 7, mB = 3, mC = 10 kN·m; AB = 0,3, BC = 0,5 m; [τ] = 12; [θ] = 0,1 rad/m; G = 8·10³ | τmax = 11,85 ≤ 12 → thỏa; θmax ≈ 0,04 rad/m → thỏa cứng; φAC = 0,028 rad | **τmax = 12,072 > 12 → không thỏa bền**; θmax = 0,0402 rad/m; φAC = 0,0286 rad |
| Ví dụ 9 (Hình 8.19) | tròn rỗng d = 0,6D; mA = 40, mB = 90, mC = 20 kN·m; 60 cm mỗi đoạn; [τ] = 20; G = 8·10³ | D ≥ 11,3 cm, d ≥ 6,78 cm; chọn D = 12: φAD = 0,017 rad | D ≥ 11,352 cm; φAD = 0,0169 rad |

## 10. Quyết định triển khai (giảng viên giao Claude lựa chọn, 15/12/2026)

* **Ví dụ 8:** website giữ công thức chính xác có π (như mục 3). Khi kết luận theo dạng gần đúng `0,2D³` khác kết luận chính xác,
  website hiện ghi chú nêu cả hai kết quả và nói rõ kết luận của website dựa trên giá trị chính xác.
* **Chia PR:** PR #7 làm điều kiện bền dạng kiểm tra bền `[τ]`; PR tiếp theo làm góc xoắn `φ`, `θ` và kiểm tra cứng `[θ]`;
  dạng "tải trọng cho phép" và "chọn kích thước" làm sau.
* **Lỗi in của giáo trình được hiểu như sau:** Ví dụ 6 ghi `[τ] = 10 N/cm²`, hiểu là `10 kN/cm²`;
  Hình 8.16b ghi CD = 1 m, DE = 1,5 m, dùng theo Hình 8.16a là 0,1 m và 0,15 m.
* Ví dụ 8 gọi `φ` là "biến dạng dọc trục tuyệt đối"; website gọi là **góc xoắn**.
* **Chiều quay của φ (giảng viên chọn ghi chiều kim đồng hồ, 15/12/2026):** theo cách ghi của giáo trình ở Ví dụ 6, 7, 8 —
  φ dương → "theo chiều kim đồng hồ" (Ví dụ 7: 0,025 rad; Ví dụ 8: 0,028 rad); φ âm → "ngược chiều kim đồng hồ" (Ví dụ 6: −5,5·10⁻⁴ rad).
* PR #8 làm góc xoắn φ, θ và kiểm tra cứng `[θ]` (đơn vị `[θ]` chọn rad/m hoặc độ/m).
* **Cơ sở tính (giảng viên quyết định 15/12/2026, thay thế ý đầu mục 10):** website tính và kết luận theo công thức gần đúng của giáo trình
  (`Jρ ≈ 0,1D⁴(1 − η⁴)`, `Wo ≈ 0,2D³(1 − η⁴)`) vì sinh viên làm bài thi theo cách đó; giá trị có π chỉ ghi chú tham khảo. Ví dụ 8: τmax = 11,85 → thỏa.
* **Công suất:** `m = 9,55·N/n` với N (kW), n (vòng/phút), m (kN·m) — đơn vị do giảng viên xác nhận.
