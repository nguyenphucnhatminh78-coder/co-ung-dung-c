# TÀI LIỆU THAM CHIẾU CHO WEBSITE CƠ ỨNG DỤNG C

**Nguồn duy nhất:** *Giáo trình Cơ học ứng dụng*, Trường Cao đẳng Kỹ thuật Cao Thắng, Khoa Cơ khí Động lực, Bộ môn Kỹ thuật Cơ sở, 2025.

> File này được rút gọn từ giáo trình để Claude Code dùng làm nguồn chuyên môn khi phát triển website.  
> Không tự bổ sung, sửa, đổi ký hiệu hoặc thay quy ước bằng kiến thức ngoài giáo trình nếu chưa được giảng viên xác nhận.  
> Khi nội dung cần làm không có trong file này, phải hỏi lại giảng viên hoặc đối chiếu trực tiếp giáo trình gốc.


# 01 — TĨNH HỌC: LIÊN KẾT, PHẢN LỰC VÀ HỆ LỰC PHẲNG BẤT KỲ

## 1. Phạm vi nguồn
- Liên kết và phản lực liên kết: Chương 1, mục 1.3, PDF trang 13–18.
- Hệ lực phẳng bất kỳ: Chương 4, PDF trang 45–52.
- Quy ước dấu mômen/ngẫu lực: Chương 3, PDF trang 35–38.

## 2. Vật rắn tự do, liên kết, phản lực liên kết
Theo giáo trình:
- **Vật rắn tự do** là vật rắn không bị cản trở bởi bất kỳ vật nào khác, có thể di chuyển tùy ý theo mọi phương.
- **Liên kết** là vật cản trở tự do di chuyển của vật khảo sát.
- **Phản lực liên kết** là lực của liên kết tác dụng lên vật khảo sát.

Các yếu tố của phản lực liên kết:
- Điểm đặt: vị trí tiếp xúc giữa hai vật.
- Phương, chiều: cùng phương và ngược chiều chuyển động mà liên kết cản trở vật.
- Trị số: phụ thuộc vào lực tác dụng lên vật khảo sát.

## 3. Các liên kết thường gặp

### 3.1. Liên kết tựa nhẵn
Phản lực `N`:
- đặt tại điểm tiếp xúc;
- giá vuông góc với mặt tiếp xúc chung;
- chiều từ tiếp điểm vào vật khảo sát;
- trị số chưa biết.

### 3.2. Liên kết dây mềm
Phản lực/lực căng `T`:
- đặt tại điểm dây buộc vào vật;
- giá trùng với dây treo;
- chiều từ vật khảo sát đến điểm treo;
- trị số chưa biết.

### 3.3. Liên kết thanh
Phản lực `S`:
- đặt tại tâm bản lề gắn với vật;
- giá là đường nối hai tâm bản lề ở hai đầu thanh;
- chiều phụ thuộc thanh chịu kéo hay nén;
- trị số chưa biết.

### 3.4. Bản lề di động
Phản lực `N`:
- đặt tại tâm chốt;
- giá vuông góc với mặt tựa;
- chiều chưa biết;
- trị số chưa biết.

### 3.5. Bản lề cố định
Phản lực tổng hợp có phương bất kỳ, được phân tích thành hai thành phần vuông góc:
- `X_A`
- `Y_A`

Quy ước website: hiển thị dạng chỉ số dưới `X_A`, `Y_A` → \(X_A\), \(Y_A\), không đổi thành `Ax`, `Ay`.

### 3.6. Ngàm
Phản lực ngàm gồm:
- thành phần `X_A`;
- thành phần `Y_A`;
- mômen tập trung tại ngàm.

## 4. Giải phóng liên kết
Giáo trình định nghĩa:
- tách riêng vật khảo sát khỏi liên kết;
- thay các liên kết bằng các phản lực liên kết tương ứng;
- sau giải phóng liên kết, vật khảo sát được xem là vật tự do cân bằng dưới tác dụng của lực chủ động và phản lực liên kết.

Trình tự nên dùng trong website:
1. Chọn vật khảo sát.
2. Xác định lực chủ động.
3. Xác định liên kết.
4. Bỏ liên kết và thay bằng phản lực tương ứng.
5. Lập hệ lực tác dụng lên vật khảo sát.

## 5. Mômen và ngẫu lực — quy ước cần giữ
Theo Chương 3:
- mômen/ngẫu lực quay **cùng chiều kim đồng hồ**: dấu âm;
- mômen/ngẫu lực quay **ngược chiều kim đồng hồ**: dấu dương.
- mômen ngẫu lực có thể dời đến vị trí bất kỳ trong mặt phẳng tác dụng mà không làm thay đổi tác dụng lên vật.
- khi viết phương trình mômen, mômen ngẫu lực được cộng trực tiếp, không nhân thêm cánh tay đòn.

## 6. Chương 4 — Hệ lực phẳng bất kỳ

### 6.1. Định nghĩa
Hệ lực phẳng bất kỳ là hệ các lực và các ngẫu lực nằm trong cùng một mặt phẳng.

### 6.2. Điều kiện cân bằng tổng quát
Điều kiện cần và đủ để hệ lực phẳng cân bằng:
- véctơ chính bằng 0;
- mômen chính bằng 0.

### 6.3. Ba dạng cơ bản của điều kiện cân bằng

#### Dạng 1 — dạng cơ bản nhất
\[
\sum X_i = 0
\]

\[
\sum Y_i = 0
\]

\[
\sum m_A(F_i) + \sum m_j = 0
\]

Giáo trình lưu ý: dạng 1 là dạng cơ bản nhất vì không bị giới hạn khi chọn tâm mômen như dạng 2 và 3.

#### Dạng 2
\[
\sum X_i = 0
\]

\[
\sum m_A(F_i) + \sum m_j = 0
\]

\[
\sum m_B(F_i) + \sum m_j = 0
\]

Điều kiện hình học của A, B phải tuân theo giáo trình.

#### Dạng 3
\[
\sum m_A(F_i) + \sum m_j = 0
\]

\[
\sum m_B(F_i) + \sum m_j = 0
\]

\[
\sum m_C(F_i) + \sum m_j = 0
\]

A, B, C thuộc mặt phẳng khảo sát và không thẳng hàng.

### 6.4. Chú ý quan trọng
- Ngẫu lực **không xuất hiện trong phương trình hình chiếu**, vì tổng hình chiếu của ngẫu lực bằng 0.
- Ngẫu lực **có xuất hiện trong phương trình mômen**.

## 7. Quy tắc bắt buộc khi code module Tĩnh học
- Giữ ký hiệu \(X_A, Y_A, Y_B\) theo dạng chỉ số dưới.
- Không đổi sang `Ax`, `Ay`, `By`.
- Với gối cố định A + gối di động B trên mặt ngang:
  - tại A: \(X_A, Y_A\);
  - tại B: \(Y_B\).
- Khi kết quả phản lực âm: phải giải thích chiều thực ngược chiều giả định.
- Không gọi toàn bộ phần “giải phóng liên kết” là “Chương 4”. Chương 4 trong giáo trình là **Hệ lực phẳng bất kỳ**.
