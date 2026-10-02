# 05 — QUY ƯỚC TRIỂN KHAI WEBSITE CƠ ỨNG DỤNG C

> Đây là các quy ước triển khai website do giảng viên lựa chọn.
> Đây KHÔNG phải nội dung trích nguyên văn từ giáo trình.
> Khi có xung đột với các file 01–04, phải báo lại giảng viên,
> không tự quyết định.

Các quy ước dưới đây được giảng viên xác nhận ngày 02/10/2026.
Nguồn chuyên môn vẫn là các file `01_TINH_HOC.md`, `02_KEO_NEN.md`, `03_XOAN.md`, `04_UON_NGANG_PHANG.md`.

## A. Ký hiệu giao diện

- Giữ cách trình bày phương trình cân bằng:
  - ΣF_x = 0
  - ΣF_y = 0
  - ΣM_A = 0
- Phản lực của dầm có A là gối cố định, B là gối di động: `X_A`, `Y_A`, `Y_B`.
- Không dùng `Ax`, `Ay`, `By`.
- Ký hiệu hiển thị bằng chỉ số dưới (X_A → X<sub>A</sub>); không hiển thị dấu gạch dưới cho sinh viên.
- Mômen phản lực tại ngàm A hiển thị `M_A`.
  - Đây là quy ước hiển thị của website để sinh viên dễ phân biệt vị trí A.
  - Không được ghi hoặc ngụ ý rằng giáo trình bắt buộc dùng ký hiệu `M_A`.
  - Khi giải thích bằng lời, gọi là: "mômen phản lực tại ngàm A".
  - Nếu ngàm ở vị trí khác thì ký hiệu phải đổi theo vị trí tương ứng.

## B. Kéo – nén

- Phiên bản đầu chỉ hỗ trợ thanh có một đầu tự do và một đầu ngàm.
- Vẽ `N_z` từ đầu tự do đến ngàm.
- Người dùng chọn rõ tải tập trung: Kéo (+) hoặc Nén (−).
- Với tải phân bố `q`, người dùng cũng chọn dấu (+)/(−).
- Không tự suy luận dấu tải ngoài các dữ liệu người dùng nhập.
- Chưa hỗ trợ cấu hình khác cho đến khi được xác nhận.

### B.1. Công cụ "Tự tạo bài toán N_z" — phiên bản hiện tại

Đây là quy ước triển khai website do giảng viên xác nhận, không phải trích nguyên văn từ giáo trình.

- Phạm vi hỗ trợ của phiên bản hiện tại: vị trí lực `0 ≤ x < L` (x đo từ đầu tự do).
  Đây là phạm vi hỗ trợ của phiên bản, không phải quy luật cơ học.
- Tối đa 6 lực tập trung: đây là giới hạn giao diện.
- Cho phép nhiều lực tại cùng một vị trí x; bước nhảy tại vị trí đó bằng tổng đại số các bước nhảy.
- Dấu dùng trong tính toán chỉ lấy từ lựa chọn Kéo (+)/Nén (−) của người dùng.
- Biểu đồ kết thúc tại trục: "Tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh."

### B.2. Ứng suất σ_z, tên điểm và điểm đổi tiết diện — phiên bản hiện tại

Đây là quy ước triển khai website do giảng viên xác nhận, không phải đoạn trích nguyên văn từ giáo trình.

- Đơn vị dùng trong phiên bản Kéo – nén hiện tại:
  - `N_z`: kN
  - `F`: cm²
  - `σ_z`: kN/cm²
- Các điểm đặc biệt trên thanh được đặt tên `A, B, C, D, …` theo thứ tự từ đầu tự do đến ngàm.
- Các khoảng giữa hai điểm liên tiếp luôn gọi là `AB, BC, CD, …`.
- Điểm đổi tiết diện tạo ranh giới đoạn, kể cả khi `N_z` không thay đổi tại điểm đó.
- Điểm đổi tiết diện không tạo bước nhảy `N_z`.
- Nếu `N_z` không đổi nhưng `F` đổi thì `σ_z` có thể đổi.
- Cho phép điểm đặt lực và điểm đổi tiết diện trùng vị trí.

## C. Xoắn

- Người dùng chọn chiều mômen:
  - ↺ Ngược chiều kim đồng hồ (+)
  - ↻ Cùng chiều kim đồng hồ (−)
- Đây là dấu theo quy ước nhìn mặt cắt của `03_XOAN.md`.
- `M_z > 0` vẽ trên đường chuẩn.
- `M_z < 0` vẽ dưới đường chuẩn.
- Mômen dương tạo bước nhảy lên.
- Mômen âm tạo bước nhảy xuống.

## D. Uốn

- `q` phải có dấu rõ ràng khi nhập.
- Không mặc định mọi tải hướng xuống là âm nếu chưa được quy định trong dữ liệu.
- `ΔQ_y` bằng diện tích đại số của `q`.
- Trên biểu đồ `M_x`: mômen tập trung cùng chiều kim đồng hồ là dương.
- Mômen dương tạo bước nhảy lên.
- Mômen âm tạo bước nhảy xuống.

## E. Trình tự hướng dẫn Tĩnh học

Lời giải được chia thành hai giai đoạn để sinh viên nhìn rõ:
**NHẬN DẠNG BÀI TOÁN → LẬP VÀ GIẢI PHƯƠNG TRÌNH**.

Giai đoạn 1 — Nhận dạng bài toán (theo `01_TINH_HOC.md`, mục 4):

1. Chọn vật khảo sát.
2. Xác định lực chủ động.
3. Xác định các liên kết.
4. Giải phóng liên kết và thay liên kết bằng phản lực tương ứng.
5. Lập hệ lực tác dụng lên vật khảo sát.

Giai đoạn 2 — Lập và giải phương trình:

- đếm số ẩn;
- viết ΣF_x = 0;
- viết ΣF_y = 0;
- viết phương trình mômen;
- tính các phản lực;
- kiểm tra;
- kết luận.

Không được rút ngắn phần giải chi tiết. Thuật toán tính phản lực hiện tại không được thay đổi.

## F. Các quy ước khác đã xác nhận

- Module "Tự tạo bài toán phản lực liên kết": giữ ô vị trí `b` của mômen `m_0` để phục vụ vẽ hình.
  - Nhãn: "Vị trí hiển thị m₀ trên dầm (không ảnh hưởng kết quả tính)".
  - `b` tuyệt đối không được đưa vào công thức tính phản lực.
- Phạm vi hiện tại của "Tự tạo bài toán": dầm nằm ngang, A là gối cố định, B là gối di động, tải trọng thẳng đứng.
