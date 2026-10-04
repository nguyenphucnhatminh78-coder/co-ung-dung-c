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
