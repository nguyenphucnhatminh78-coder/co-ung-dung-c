# TÀI LIỆU THAM CHIẾU CHO WEBSITE CƠ ỨNG DỤNG C

**Nguồn duy nhất:** *Giáo trình Cơ học ứng dụng*, Trường Cao đẳng Kỹ thuật Cao Thắng, Khoa Cơ khí Động lực, Bộ môn Kỹ thuật Cơ sở, 2025.

> File này được rút gọn từ giáo trình để Claude Code dùng làm nguồn chuyên môn khi phát triển website.  
> Không tự bổ sung, sửa, đổi ký hiệu hoặc thay quy ước bằng kiến thức ngoài giáo trình nếu chưa được giảng viên xác nhận.  
> Khi nội dung cần làm không có trong file này, phải hỏi lại giảng viên hoặc đối chiếu trực tiếp giáo trình gốc.


# 04 — UỐN NGANG PHẲNG

## 1. Phạm vi nguồn
- Chương 6 — Uốn ngang phẳng, PDF trang 62–78.
- Trọng tâm cho website: phản lực gối, lực cắt \(Q_y\), mômen uốn \(M_x\), phương pháp vẽ nhanh biểu đồ và điều kiện bền.

## 2. Khái niệm nội lực
Thanh chịu uốn ngang phẳng là thanh mà trên mặt cắt ngang có hai thành phần nội lực:
- lực cắt \(Q_y\);
- mômen uốn \(M_x\).

Trước khi vẽ biểu đồ phải:
1. vẽ sơ đồ tĩnh;
2. xác định phản lực liên kết tại gối hoặc ngàm.

## 3. Quy ước chung khi vẽ nhanh
Theo giáo trình:
- trục hoành của biểu đồ song song và dài bằng trục dầm;
- tung độ dương của \(Q_y\), \(M_x\): phía trên;
- tung độ âm: phía dưới;
- vẽ từ trái qua phải;
- biểu đồ khởi đầu tại trục thì kết thúc tại trục.

## 4. Biểu đồ lực cắt \(Q_y\)

### 4.1. Lực tập trung
Tại vị trí có ngoại lực tập trung:
- biểu đồ \(Q_y\) có bước nhảy;
- trị số bước nhảy bằng trị số ngoại lực tập trung;
- chiều bước nhảy theo chiều ngoại lực.

### 4.2. Lực phân bố
Độ biến thiên \(Q_y\) trên một đoạn bằng **diện tích đại số của biểu đồ tải phân bố** trên đoạn đó.

## 5. Biểu đồ mômen uốn \(M_x\)

### 5.1. Mômen tập trung
Tại vị trí có mômen ngoại lực tập trung:
- biểu đồ \(M_x\) có bước nhảy;
- trị số bước nhảy bằng trị số mômen ngoại lực tập trung.

**Quy ước riêng của giáo trình khi vẽ biểu đồ \(M_x\):**
- mômen uốn cùng chiều kim đồng hồ mang dấu dương.

### 5.2. Quan hệ với \(Q_y\)
Độ biến thiên \(M_x\) trên một đoạn bằng **diện tích đại số của biểu đồ \(Q_y\)** trên đoạn đó.

## 6. Các dạng đường biểu đồ — phải giữ đúng

### 6.1. Đoạn không có lực phân bố \(q=0\)
- \(Q_y\): đoạn thẳng song song với trục dầm.
- \(M_x\): đoạn thẳng xiên bậc nhất.

### 6.2. Đoạn có \(Q_y=0\)
- \(M_x\): đoạn song song với trục dầm.

### 6.3. Đoạn có lực phân bố đều \(q=\text{const}\)
- \(Q_y\): đoạn thẳng xiên, hàm bậc nhất.
- \(M_x\): cung parabol, hàm bậc hai.
- vị trí \(Q_y=0\): \(M_x\) đạt cực trị.

### 6.4. Đoạn có lực phân bố thay đổi đều \(q\) là hàm bậc nhất
- \(Q_y\): parabol, hàm bậc hai.
- \(M_x\): hàm bậc ba.

## 7. Điều kiện bền uốn
Mặt cắt nguy hiểm là mặt cắt có trị số ứng suất tuyệt đối lớn nhất.

\[
\sigma_{\max}
=
\frac{M_{x,\max}}{W_x}
\]

Điều kiện kiểm tra bền:

\[
\sigma_{\max}
\le[\sigma]
\]

hay:

\[
\frac{M_{x,\max}}{W_x}
\le[\sigma]
\]

Chọn mặt cắt:

\[
W_x
\ge
\frac{M_{x,\max}}{[\sigma]}
\]

Xác định tải trọng cho phép:

\[
M_{x,\max}\le W_x[\sigma]
\]

## 8. Yêu cầu cho engine “Vẽ nhanh \(Q_y, M_x\)”
Engine phải làm theo đúng thứ tự:
1. Nhập hình học dầm.
2. Nhập loại liên kết.
3. Nhập lực tập trung, tải phân bố và mômen tập trung.
4. Giải phản lực liên kết trước.
5. Chia dầm thành các đoạn theo các điểm thay đổi tải.
6. Vẽ \(Q_y\):
   - bước nhảy tại lực tập trung;
   - biến thiên theo diện tích tải phân bố.
7. Vẽ \(M_x\):
   - bước nhảy tại mômen tập trung;
   - biến thiên theo diện tích biểu đồ \(Q_y\).
8. Tự nhận dạng hình dạng từng đoạn theo mục 6.
9. Đánh dấu vị trí \(Q_y=0\) và giải thích đây là vị trí \(M_x\) cực trị khi áp dụng trường hợp tải phân bố đều.
10. Không được áp quy ước dấu của mômen tĩnh học cho biểu đồ \(M_x\) nếu trái với quy ước riêng mà giáo trình nêu cho biểu đồ này.

## 9. Chế độ học dành cho sinh viên yếu
Khi code, nên trình bày từng bước nhưng không thêm quy tắc ngoài giáo trình:
- “Nhìn tải gì?”
- “\(Q_y\) nhảy hay xiên?”
- “\(M_x\) thẳng hay cong?”
- “Giá trị đầu đoạn/cuối đoạn?”
- “Có điểm \(Q_y=0\) không?”
- “Vị trí nào \(M_x\) cực trị?”

Các câu giải thích phải bám các quy tắc ở mục 3–6 của file này.
