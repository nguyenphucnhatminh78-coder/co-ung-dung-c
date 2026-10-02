# TÀI LIỆU THAM CHIẾU CHO WEBSITE CƠ ỨNG DỤNG C

**Nguồn duy nhất:** *Giáo trình Cơ học ứng dụng*, Trường Cao đẳng Kỹ thuật Cao Thắng, Khoa Cơ khí Động lực, Bộ môn Kỹ thuật Cơ sở, 2025.

> File này được rút gọn từ giáo trình để Claude Code dùng làm nguồn chuyên môn khi phát triển website.  
> Không tự bổ sung, sửa, đổi ký hiệu hoặc thay quy ước bằng kiến thức ngoài giáo trình nếu chưa được giảng viên xác nhận.  
> Khi nội dung cần làm không có trong file này, phải hỏi lại giảng viên hoặc đối chiếu trực tiếp giáo trình gốc.


# 02 — KÉO (NÉN) ĐÚNG TÂM

## 1. Phạm vi nguồn
- Chương 7 — Kéo (Nén) đúng tâm, PDF trang 81–97.
- Trọng tâm cho website: khái niệm, lực dọc \(N_z\), phương pháp vẽ nhanh biểu đồ \(N_z\), ứng suất, biến dạng, định luật Hooke và điều kiện bền.

## 2. Khái niệm
Thanh chịu kéo (nén) đúng tâm là thanh chịu tác dụng của lực có phương trùng với phương trục thanh.

Một thanh chịu kéo (nén) đúng tâm khi trên mặt cắt ngang chỉ tồn tại duy nhất một thành phần nội lực là **lực dọc \(N_z\)**.

## 3. Quy ước dấu lực dọc \(N_z\)
Theo giáo trình:
- tại mặt cắt, nội lực hướng **ra khỏi mặt cắt**: dương;
- ngược lại: âm;
- \(N_z > 0\): đoạn thanh chịu **kéo**;
- \(N_z < 0\): đoạn thanh chịu **nén**.

## 4. Biểu đồ nội lực \(N_z\)

### 4.1. Ý nghĩa
Biểu đồ \(N_z\) là đồ thị biểu diễn sự biến thiên lực dọc \(N_z\) dọc theo trục thanh.

Giáo trình nêu hai cách: phương pháp mặt cắt và phương pháp vẽ nhanh; phần trình bày chính của giáo trình dùng **phương pháp vẽ nhanh**.

### 4.2. Phương pháp vẽ nhanh — giữ đúng các quy tắc này
1. Biểu đồ khởi đầu tại trục thì kết thúc tại trục.
2. Vẽ **từ đầu tự do đến đầu cố định (ngàm)**.
3. Tại vị trí có **ngoại lực tập trung**, biểu đồ \(N_z\) có **bước nhảy**.
4. Trị số bước nhảy bằng trị số ngoại lực tập trung.
5. Chiều bước nhảy:
   - lực kéo: dấu dương;
   - lực nén: dấu âm.
6. Đoạn **không có lực phân bố \(q\)**:
   - \(N_z\) là đoạn thẳng song song với trục thanh.
7. Đoạn **có lực phân bố \(q\)**:
   - \(N_z\) là đường thẳng xiên, hàm bậc nhất.

## 5. Ứng suất trong kéo (nén) đúng tâm
Ứng suất trên mặt cắt ngang là ứng suất pháp \(\sigma_z\):

\[
\sigma_z = \frac{N_z}{F}
\]

Trong đó:
- \(N_z\): lực dọc;
- \(F\): diện tích mặt cắt ngang.

## 6. Biến dạng

### 6.1. Biến dạng dọc tuyệt đối
Giáo trình dùng:

\[
\Delta L = \sum_{i=1}^{n}\frac{S_{N_zi}}{E F_i}
\]

Trong đó:
- \(S_{N_zi}\): diện tích biểu đồ \(N_z\) trên đoạn đang xét;
- \(E\): môđun đàn hồi;
- \(F_i\): diện tích mặt cắt ngang đoạn đó.

Với đoạn có \(N_z\) không đổi, biểu đồ \(N_z\) là hình chữ nhật và có thể tính theo từng đoạn.

### 6.2. Biến dạng dọc tương đối
\[
\varepsilon = \frac{\Delta L}{L}
\]

### 6.3. Định luật Hooke
\[
\sigma_z = E\varepsilon_z
\]

## 7. Điều kiện bền
Với vật liệu dẻo, giáo trình dùng:

\[
|\sigma|_{\max}
=
\left|\frac{N_z}{F}\right|_{\max}
\le [\sigma]
\]

Ba dạng bài toán cơ bản:
1. **Kiểm tra bền**
\[
\sigma_{\max}\le[\sigma]
\]

2. **Xác định kích thước/diện tích mặt cắt**
\[
F\ge \frac{|N_z|_{\max}}{[\sigma]}
\]

3. **Xác định tải trọng cho phép**
- Suy ra từ điều kiện bền; khi code phải giữ đúng quan hệ của giáo trình, không tự đổi quy ước.

## 8. Yêu cầu cho engine “Vẽ nhanh \(N_z\)”
Engine phải làm theo đúng trình tự:
1. Nhận trục thanh và các điểm đặt lực.
2. Nhận chiều lực theo trục.
3. Xác định đầu tự do và đầu cố định.
4. Vẽ từ đầu tự do đến đầu cố định.
5. Mỗi lực tập trung tạo một bước nhảy.
6. Nếu không có \(q\), giá trị \(N_z\) giữ không đổi trên đoạn.
7. Nếu có \(q\), \(N_z\) biến thiên tuyến tính.
8. Hiển thị vùng dương phía trên trục, vùng âm phía dưới trục.
9. Chú thích rõ:
   - \(N_z>0\): kéo;
   - \(N_z<0\): nén.
10. Khi sinh viên chọn sai chiều bước nhảy hoặc dấu, phải giải thích theo quy ước của giáo trình.
