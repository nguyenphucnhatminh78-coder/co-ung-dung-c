# TÀI LIỆU THAM CHIẾU CHO WEBSITE CƠ ỨNG DỤNG C

**Nguồn duy nhất:** *Giáo trình Cơ học ứng dụng*, Trường Cao đẳng Kỹ thuật Cao Thắng, Khoa Cơ khí Động lực, Bộ môn Kỹ thuật Cơ sở, 2025.

> File này được rút gọn từ giáo trình để Claude Code dùng làm nguồn chuyên môn khi phát triển website.  
> Không tự bổ sung, sửa, đổi ký hiệu hoặc thay quy ước bằng kiến thức ngoài giáo trình nếu chưa được giảng viên xác nhận.  
> Khi nội dung cần làm không có trong file này, phải hỏi lại giảng viên hoặc đối chiếu trực tiếp giáo trình gốc.


# 03 — XOẮN THUẦN TÚY

## 1. Phạm vi nguồn
- Chương 8 — Xoắn thuần túy, PDF trang 98–116.
- Trọng tâm cho website: mômen xoắn nội lực \(M_z\), biểu đồ \(M_z\), biến dạng xoắn, ứng suất tiếp, điều kiện bền và điều kiện cứng.

## 2. Nội lực trong xoắn
Nội lực đặc trưng là **mômen xoắn \(M_z\)**.

Theo giáo trình, mômen xoắn nội lực tại một mặt cắt bằng tổng đại số các mômen xoắn tác dụng lên phần thanh đang xét.

## 3. Quy ước dấu \(M_z\)
Nếu nhìn vào mặt cắt ngang:
- mômen xoắn quay **ngược chiều kim đồng hồ**: \(M_z>0\);
- ngược lại: \(M_z<0\).

## 4. Biểu đồ mômen xoắn \(M_z\)

### 4.1. Ý nghĩa
Biểu đồ \(M_z\) là đồ thị biểu diễn sự biến thiên mômen xoắn nội lực dọc theo trục thanh.

### 4.2. Cách dựng theo giáo trình
- Xác định \(M_z\) trong mỗi đoạn.
- Trên mỗi đoạn giữa các vị trí đặt mômen tập trung, \(M_z\) có giá trị không đổi.
- Đặt đường chuẩn song song và dài bằng trục thanh.
- \(M_z>0\): nằm trên đường chuẩn.
- \(M_z<0\): nằm dưới đường chuẩn.

### 4.3. Phương pháp vẽ nhanh
1. Biểu đồ khởi đầu tại trục thì kết thúc tại trục.
2. Tại vị trí có mômen ngoại lực tập trung:
   - biểu đồ có bước nhảy;
   - trị số bước nhảy bằng trị số mômen ngoại lực tập trung;
   - nếu vẽ từ trái sang phải, bước nhảy theo chiều của mômen ngoại lực tập trung.
3. Đoạn không có mômen tập trung ở giữa thì \(M_z\) không đổi.

## 5. Góc xoắn

Tổng quát:
\[
\varphi=\int \frac{M_z}{GJ_\rho}\,dz
\]

Nếu \(M_z/(GJ_\rho)\) không đổi trên đoạn:
\[
\varphi=\frac{M_z l}{GJ_\rho}
\]

Góc xoắn tỷ đối:
\[
\theta=\frac{d\varphi}{dz}
=
\frac{M_z}{GJ_\rho}
\]

Trong đó:
- \(G\): môđun đàn hồi trượt;
- \(GJ_\rho\): độ cứng xoắn.

## 6. Mômen quán tính độc cực

### 6.1. Tròn đặc
\[
J_\rho = \frac{\pi D^4}{32}\approx 0.1D^4
\]

### 6.2. Tròn rỗng
\[
J_\rho
=
\frac{\pi D^4}{32}
\left[1-\left(\frac{d}{D}\right)^4\right]
\]

Đặt:
\[
\eta=\frac{d}{D}
\]

## 7. Ứng suất tiếp khi xoắn
Tại bán kính \(\rho\):

\[
\tau_\rho=\frac{M_z}{J_\rho}\rho
\]

Ứng suất tiếp lớn nhất ở chu vi mặt cắt:

\[
\tau_{\max}
=
\frac{|M_z|}{W_o}
\]

với:
\[
W_o=\frac{J_\rho}{R}
\]

## 8. Điều kiện bền
\[
\tau_{\max}
=
\frac{|M_z|}{W_o}
\le[\tau]
\]

Các bài toán giáo trình dùng:
- kiểm tra bền;
- xác định tải trọng/mômen cho phép;
- chọn kích thước mặt cắt.

## 9. Điều kiện cứng
\[
\theta_{\max}
=
\frac{|M_z|}{GJ_\rho}
\le[\theta]
\]

## 10. Yêu cầu cho engine “Vẽ nhanh \(M_z\)”
1. Nhận các mômen ngoại lực tại các vị trí dọc trục.
2. Giữ nguyên chiều quay từng mômen.
3. Vẽ từ trái sang phải như ví dụ của giáo trình.
4. Mỗi mômen tập trung tạo một bước nhảy.
5. Trị số bước nhảy bằng mômen ngoại lực.
6. Trên từng đoạn giữa hai vị trí đặt mômen, \(M_z\) là hằng số.
7. Dương nằm trên trục chuẩn; âm nằm dưới.
8. Phải kiểm tra biểu đồ khởi đầu/kết thúc tại trục theo quy tắc giáo trình.
9. Khi giải thích dấu, dùng đúng quy ước nhìn vào mặt cắt ngang của giáo trình.
