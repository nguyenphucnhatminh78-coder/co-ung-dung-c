# HANDOFF — Website "Cơ ứng dụng C – Học từ căn bản"

> File bàn giao cho một phiên Claude Code mới. Đọc hết file này **trước khi làm bất cứ việc gì**.
> Trạng thái ghi trong file: `main` sau khi merge PR #12 (Uốn: ứng suất, điều kiện bền, bài tập) — website đã đủ 4 module, ngày 15/12/2026.
> PR #6 merge tại `12fbf9f`, PR #7 tại `ee51455`, PR #8 tại `9c9e2a6`. PR #9 tại `5c8b655`, PR #10 tại `08a0d66`, PR #11 tại `7daee27`, PR #12 tại `00d3d17`, PR #13 tại `9bccb98`, PR #14 tại `d7dd8ec`. Sau đó: PR #15 Uốn tính theo giáo trình (xem `git log --merges`). Xem `git log --merges` để biết commit mới nhất.

---

## 1. Mục tiêu chung

- Website học tập tương tác bằng tiếng Việt cho môn **Cơ ứng dụng C**, dành cho **sinh viên nền tảng yếu**.
- Triết lý mỗi module: **Nhận dạng → Quy tắc → Làm từng bước → Tự làm → Kiểm tra**.
  Câu chữ ngắn, dễ hiểu; mỗi quy tắc có hình minh họa; có chế độ hướng dẫn từng bước và chế độ sinh viên tự làm có chẩn đoán lỗi.
- Người dùng chính là **giảng viên** (chủ repo). Mọi quyết định chuyên môn và giao diện đều do giảng viên xác nhận.

## 2. Nguồn chuyên môn (thứ tự ưu tiên)

1. **Giáo trình Cơ học ứng dụng 2025** – Trường Cao đẳng Kỹ thuật Cao Thắng, Khoa Cơ khí Động lực, Bộ môn Kỹ thuật Cơ sở. Đây là **nguồn gốc**.
   Bản gốc không nằm trong repo. Khi cần, hãy yêu cầu giảng viên gửi trang hoặc hình liên quan.
2. `docs/01_TINH_HOC.md`, `docs/02_KEO_NEN.md`, `docs/03_XOAN.md`, `docs/04_UON_NGANG_PHANG.md`, `docs/README.md`:
   bản tóm tắt do giảng viên cung cấp, **lưu nguyên văn, không được sửa**.
   - `docs/03_XOAN_REFERENCE_GIAO_TRINH.md`: **bản trích yếu Chương 8, mục 8.2** (Jρ, Wo, τρ, τmax, trục thay đổi tiết diện), giảng viên đã đối chiếu trực tiếp với giáo trình; ưu tiên hơn `docs/03` cho phần này.
3. `docs/05_QUY_UOC_WEBSITE.md`: các **quy ước triển khai website** do giảng viên xác nhận, không phải trích nguyên văn giáo trình.
   Khi có xung đột với các file 01–04, phải báo lại giảng viên, không tự quyết định.

Nguyên tắc bắt buộc:
- Không tự bổ sung kiến thức, ký hiệu hay quy ước ngoài tài liệu.
- Tài liệu chưa đủ rõ → **dừng lại và hỏi giảng viên**.
- Về **hình vẽ**: giống giáo trình trước, đẹp và responsive sau. Không được đảo thứ tự ưu tiên này.
- Không tự tạo hệ ký hiệu mới chỉ vì dễ bố trí giao diện (bài học từ PR #5, xem mục 9).

## 3. Cấu trúc repo

Website tĩnh: HTML, CSS và JavaScript thuần, không có bước build, không có thư viện ngoài.

```text
index.html                 Trang chủ: 4 thẻ module (Tĩnh học, Kéo – nén đúng tâm, Xoắn thuần túy, Uốn ngang phẳng)
tinh-hoc.html              Module 1 – Tĩnh học (đang hoạt động)
keo-nen.html               Module 2 – Kéo – nén đúng tâm
xoan.html                  Module 3 – Xoắn thuần túy
uon.html                   Module 4 – Uốn ngang phẳng (chỉ có khung "Đang phát triển")
css/style.css              CSS dùng chung cho mọi trang (chỉ thêm rule mới cho module mới; không sửa rule cũ)
js/main.js                 Dùng chung: menu điện thoại, thẻ liên kết, trắc nghiệm, stepper (Tĩnh học)
js/bai-toan.js             Tĩnh học: "Tự tạo bài toán phản lực liên kết"
js/keo-nen.js              Kéo – nén: Nz, vẽ nhanh Nz, ứng suất σz, kiểm tra bền
js/xoan.js                 Xoắn: Mz, vẽ nhanh Mz
docs/01–04_*.md, README.md Tài liệu tham chiếu chuyên môn (KHÔNG sửa)
docs/05_QUY_UOC_WEBSITE.md Quy ước website (cập nhật khi giảng viên xác nhận quy ước mới)
docs/HANDOFF_WEBSITE_CO_UNG_DUNG_C.md   File này
README.md                  Chỉ có tên dự án. Không sửa nếu không cần
```

Mỗi trang module đều có:
- khối `<svg class="svg-defs">` định nghĩa marker `arrow-red`, `arrow-blue`, mẫu gạch chéo `hatch` (và `arrow-dark` ở `xoan.html`);
- header và menu, breadcrumb, `subnav` theo các mục của module;
- các thẻ "Đang phát triển" cho phần chưa làm.

## 4. Trạng thái git

- `main` chứa PR #1–#15 (xem `git log --merges`). Working tree sạch.
- Các PR đã merge (đều từ nhánh `claude/sleepy-shannon-k4epy8`):

| PR | Commit merge | Nội dung |
|---|---|---|
| #1 | `6d52d9f` | Bản đầu: nội dung Tĩnh học (liên kết, phản lực), trắc nghiệm, hướng dẫn từng bước |
| #2 | `e20b5e8` | Tĩnh học: "Tự tạo bài toán phản lực liên kết" |
| #3 | `e3e7bbe` | Tổ chức 4 module; thêm `docs/01–05`; Tĩnh học bám docs (X_A, Y_A, Y_B; hai giai đoạn); Kéo – nén: Nz, vẽ nhanh Nz, ứng suất σz, điểm đổi tiết diện, tên điểm A/B/C và đoạn AB/BC |
| #4 | `3528a7f` | Kéo – nén: điều kiện bền, dạng **kiểm tra bền** `|σz|max ≤ [σ]` |
| #5 | `6400c49` | Xoắn: Mz và biểu đồ Mz (bộ tính riêng `buildMz`, 3 chế độ học); hình mômen theo giáo trình; ký hiệu m₁, m₂ |
| #6 | `12fbf9f` | Xoắn: đặc trưng tiết diện J<sub>ρ</sub>, W<sub>o</sub>, ứng suất tiếp τ<sub>ρ</sub>, τ<sub>max</sub>; trục bậc, tròn đặc/rỗng; `docs/03_XOAN_REFERENCE_GIAO_TRINH.md`; docs/05 mục C.2 |
| #7 | `ee51455` | Xoắn: điều kiện bền [τ] dạng kiểm tra bền; mục lý thuyết "Điều kiện bền khi xoắn"; nút ví dụ giáo trình (Ví dụ 4, 6, 8); trích yếu Giáo trình 2025 mục 8.1.3.2, 8.3.1 vào `docs/03_XOAN_REFERENCE_GIAO_TRINH.md` mục 8–10; docs/05 mục C.3 |
| #8 | `9c9e2a6` | Xoắn: góc xoắn φ (từng đoạn, toàn trục, ghi chiều kim đồng hồ theo giáo trình), θ (rad/m, độ/m), kiểm tra cứng [θ]; mục lý thuyết "Góc xoắn và điều kiện cứng"; Ví dụ 9; docs/05 mục C.4 |
| #9 | `5c8b655` | Kéo – nén: biến dạng dọc ΔL, ε, định luật Hooke (công cụ + lý thuyết 4 thẻ), ví dụ giáo trình 4, 5; docs/05 mục B.4 |
| #10 | `08a0d66` | Bài tập tự luyện Kéo – nén (Bài 1–6) và Xoắn (Bài 2–9, 11) theo giáo trình: nhập đáp số, kiểm tra, mở đề trong công cụ, xem đáp số; `js/luyen-tap.js`; docs/05 mục B.5 |
| #11 | `7daee27` | Uốn: lý thuyết (9 thẻ), công cụ phản lực + Q<sub>y</sub> + M<sub>x</sub> (hai gối / ngàm; P, m, q), vẽ biểu đồ, hướng dẫn 5 bước, tự làm, Ví dụ 1–7; `js/uon.js`; docs/05 mục D.1 |
| #12 | `00d3d17` | Uốn: lý thuyết ứng suất uốn (3 thẻ), điều kiện bền (3 thẻ); chế độ "Ứng suất · Bền" (kiểm tra bền, chọn kích thước); bài tập mục 6.3 (14 bài); docs/05 mục D.2 |
| #13 | `9bccb98` | Xoắn: chọn đơn vị như giáo trình (N·m, mm, MPa, N/m²), [θ] mặc định 0,15 độ/m, chọn D theo bền/cứng, tải trọng cho phép, "góc xoắn tuyệt đối", nút Ví dụ 4, 5, 7 đúng đơn vị đề; docs/05 mục C.5 |
| #14 | `d7dd8ec` | Xoắn: **tính và kết luận theo công thức của giáo trình** (0,1D⁴, 0,2D³), π chỉ ghi chú tham khảo; công cụ công suất m = 9,55·N/n; docs/05 mục C.6, C.7 |
| #15 | (xem `git log --merges`) | Uốn: W<sub>x</sub> tròn/vành khăn theo giáo trình (0,1D³(1 − η⁴)), π chỉ ghi chú tham khảo; docs/05 mục D.3 |

**Quy trình làm việc đã dùng (giữ nguyên):**
- Mỗi phần việc là một PR riêng từ nhánh phát triển.
- Trước khi merge luôn có một vòng "kiểm tra chốt cuối".
- **Không merge khi giảng viên chưa xác nhận.**
- Trước khi code phần mới: đọc tài liệu, báo cáo các điểm chưa rõ, chờ xác nhận.
- Sau khi code: gửi ảnh hoặc bản xem thử, báo file thay đổi, báo kết quả test, commit, push, tạo PR, rồi dừng chờ.
- Bản xem thử (Artifact riêng tư của giảng viên): https://claude.ai/artifact/6WABSeqzmsE2nXfVKwqSQS (gồm index.html và các trang module, css, js).

## 5. Quy ước ký hiệu và hiển thị

### 5.1. Chung
- Ký hiệu có chỉ số hiển thị bằng chỉ số dưới (X_A → X<sub>A</sub>); không hiện dấu gạch dưới cho sinh viên.
- Số thập phân hiển thị bằng dấu phẩy (`2,5`); dấu âm hiển thị là `−`. Ô nhập chấp nhận cả `2,5` và `2.5`.
- Không dùng "Đoạn 1", "Đoạn 2". Điểm đặt tên **A, B, C…** từ trái sang phải; đoạn đặt tên **AB, BC, CD…**.
  Tên phải thống nhất ở hình, biểu đồ, bảng, hướng dẫn, chế độ tự làm và chẩn đoán.

### 5.2. Tĩnh học (`docs/01`, `docs/05` mục A, E, F)
- Phương trình cân bằng viết theo giáo trình: ΣX = 0, ΣY = 0, Σm<sub>A</sub> = 0 (từ 18/12/2026, xem docs/05 mục A).
- Phản lực của dầm A gối cố định, B gối di động: **X<sub>A</sub>, Y<sub>A</sub>, Y<sub>B</sub>**. Không dùng Ax, Ay, By.
- Mômen phản lực tại ngàm A hiển thị M<sub>A</sub>. Đây là quy ước hiển thị của website, không ngụ ý giáo trình bắt buộc. Khi nói bằng lời: "mômen phản lực tại ngàm A".
- Dùng cụm "lực chủ động".
- Hướng dẫn chia hai giai đoạn: **Nhận dạng bài toán** (5 bước theo docs/01 mục 4) → **Lập và giải phương trình**.
- "Tự tạo bài toán phản lực":
  - dầm ngang, A gối cố định, B gối di động, lực P thẳng đứng, mômen m<sub>0</sub>;
  - ô vị trí `b` của m<sub>0</sub> chỉ để vẽ hình ("Vị trí hiển thị m₀ trên dầm (không ảnh hưởng kết quả tính)") và **tuyệt đối không đưa vào công thức**.

### 5.3. Kéo – nén (`docs/02`, `docs/05` mục B, B.1, B.2, B.3)
- Mô hình: đầu trái tự do, đầu phải ngàm. Vẽ N<sub>z</sub> từ đầu tự do đến ngàm.
- Lực tập trung P₁, P₂…: người dùng chọn **Kéo (+)** hoặc **Nén (−)**.
  - Ghi chú trên trang: "Dấu của tải dùng trong bài được xác định theo lựa chọn Kéo (+)/Nén (−)."
  - Mũi tên trên hình chỉ để minh họa.
- Câu kết thúc biểu đồ: "Tại cuối thanh, biểu đồ trở về trục theo quy tắc của phương pháp vẽ nhanh." (không nói "phản lực ngàm").
- Phạm vi nhập:
  - 0 ≤ x < L ("Phạm vi hỗ trợ của phiên bản hiện tại");
  - tối đa 6 lực ("Giới hạn giao diện");
  - cho phép nhiều lực cùng vị trí (bước nhảy = tổng đại số).
- Đơn vị: N<sub>z</sub> (kN), F (cm²), σ<sub>z</sub> (kN/cm²), [σ] (kN/cm²). **Không dùng mm², MPa, N/mm².**
- Điểm đổi tiết diện:
  - chia đoạn (AB, BC… không gộp thành AC);
  - **không** tạo bước nhảy N<sub>z</sub>, nhưng σ<sub>z</sub> có thể đổi;
  - trên hình có vạch tím đứt nét, không có cạnh đứng ở biểu đồ.
- Điều kiện bền: dùng thống nhất `|σz|max ≤ [σ]`.
  - Bằng nhau vẫn thỏa.
  - Câu kết luận: "Thanh thỏa điều kiện bền." / "Thanh không thỏa điều kiện bền."
  - So sánh bằng giá trị tính đầy đủ; tự hiển thị thêm chữ số khi hai số làm tròn ra giống nhau.
  - Không có dung sai tự đặt. Ngưỡng 10⁻⁹ trong `clean()` chỉ để bỏ sai số biểu diễn số thực.

### 5.4. Xoắn (`docs/03`, `docs/05` mục C, C.1)
- **Mômen xoắn ngoại lực: `m₁, m₂, m₃…`** (chữ m thường, đánh số, theo Hình 8.5 giáo trình).
  - Không dùng `m_A, m_B` vì có thể có nhiều mômen cùng vị trí.
  - Tiêu đề mỗi tải trong ô nhập: "Mômen ngoài m₁".
- **Mômen xoắn nội lực: luôn là `M_z`** (M<sub>z</sub>). Không dùng T, T<sub>z</sub>.
- Quy ước dấu (docs/03 mục 3): *nhìn vào mặt cắt ngang*, quay ngược chiều kim đồng hồ là M<sub>z</sub> > 0, ngược lại là M<sub>z</sub> < 0.
  Biểu đồ: dương ở trên đường chuẩn, âm ở dưới. Vẽ từ trái sang phải. Mômen dương thì bước nhảy lên, âm thì bước nhảy xuống.
- **Ô nhập dấu: "Mômen dương (+)" / "Mômen âm (−)"**. Không dùng "ngược/cùng chiều kim đồng hồ" trong ô nhập, vì hình trục là hình phối cảnh.
  - Dấu tính toán **chỉ lấy từ lựa chọn này**; không đọc ngược hình SVG để tính dấu.
  - Ghi chú trên trang: "Dấu của mômen dùng trong bài được xác định theo lựa chọn (+)/(−). Ký hiệu mũi tên trên hình chỉ để minh họa."
  - Không thêm quy ước "nhìn từ đầu trái/phải".
- Mô hình website: **đầu trái tự do – đầu phải ngàm**.
  - Đây là quy ước website, **không phải mô hình Hình 8.7/8.8** (các hình đó là trục cân bằng có gối đỡ).
  - Tại ngàm, website tự suy ra mômen phản lực = −Σ(mômen ngoài) để biểu đồ trở về trục. Sinh viên không nhập. Trên trang gọi bằng chữ "mômen phản lực tại ngàm", không dùng ký hiệu riêng.
  - Không bắt buộc tổng mômen nhập bằng 0.
- Phạm vi nhập: 0 ≤ x < L, trị số > 0, tối đa 6 mômen; cho phép mômen rất gần nhau và cùng vị trí.
- Đơn vị phiên bản hiện tại: L (m), mômen (kN·m), M<sub>z</sub> (kN·m).
  Đơn vị của D, d, J<sub>ρ</sub>, W<sub>o</sub>, τ: xem docs/05 mục C.2 (D, d: cm; J<sub>ρ</sub>: cm⁴; W<sub>o</sub>: cm³; τ: kN/cm²; đổi 1 kN·m = 100 kN·cm).
  Đơn vị của G, φ, θ, [θ]: docs/05 mục C.4 (G kN/cm², φ rad, θ rad/m và độ/m, [θ] chọn rad/m hoặc độ/m).
- **Từ PR #14 (docs/05 mục C.6): Xoắn tính và kết luận theo công thức của giáo trình (J<sub>ρ</sub> ≈ 0,1D⁴, W<sub>o</sub> ≈ 0,2D³); giá trị có π chỉ là ghi chú "Tham khảo". Các dòng nói "π chính xác" bên dưới là lịch sử PR #6–#13.**
- Ứng suất tiếp (docs/05 mục C.2, nguồn `docs/03_XOAN_REFERENCE_GIAO_TRINH.md`):
  - ký hiệu J<sub>ρ</sub>, W<sub>o</sub> (chữ o thường); không hiển thị J<sub>o</sub>, W₀;
  - engine dùng công thức chính xác có π, không làm tròn trung gian; dạng gần đúng 0,1D⁴ / 0,2D³ chỉ hiển thị trong lý thuyết và bước giải, kèm ghi chú chênh lệch; không thành cột riêng;
  - J<sub>ρ</sub>, W<sub>o</sub>, τ hiển thị 3 chữ số thập phân;
  - mỗi đoạn chọn tròn đặc hoặc tròn rỗng (quy ước mở rộng của website, không nói giáo trình có ví dụ đặc–rỗng);
  - điểm đổi tiết diện: M<sub>z</sub> không có bước nhảy; điểm mômen và điểm đổi tiết diện cùng x gộp thành một điểm; chỉ cấm hai điểm đổi tiết diện trùng x;
  - câu kết luận của phần tính τ: "Đoạn có τ<sub>max</sub> lớn nhất trong bài toán hiện tại: …".
- Kiểm tra bền [τ] (docs/05 mục C.3, nguồn Giáo trình 2025 mục 8.3.1.1):
  - τ<sub>max</sub> = |M<sub>z</sub>|/W<sub>o</sub> ≤ [τ], [τ] (kN/cm²) > 0; chỉ dạng kiểm tra bền;
  - so sánh bằng giá trị chính xác có π, bằng nhau vẫn thỏa, không dung sai; "Trục thỏa / không thỏa điều kiện bền.";
  - "đoạn nguy hiểm" chỉ dùng trong khu Kiểm tra bền;
  - khi kết luận gần đúng (0,2D³) khác kết luận chính xác (Ví dụ 8 giáo trình: 11,85 ≤ 12 nhưng 12,072 &gt; 12) thì hiện ghi chú vàng nêu cả hai.
- Góc xoắn và kiểm tra cứng (docs/05 mục C.4, nguồn Giáo trình 2025 mục 8.1.3.2, 8.3.1.2):
  - φ = M<sub>z</sub>·l/(G·J<sub>ρ</sub>) từng đoạn, giữ dấu M<sub>z</sub>; φ<sub>A</sub> = tổng = góc xoắn đầu tự do A so với ngàm;
  - **chiều quay (giảng viên chọn):** φ &gt; 0 → "theo chiều kim đồng hồ", φ &lt; 0 → "ngược chiều kim đồng hồ" (theo cách ghi của giáo trình Ví dụ 6, 7, 8);
  - G điền sẵn 8000 kN/cm²; θ hiển thị rad/m và độ/m; [θ] chọn rad/m hoặc độ/m;
  - "Trục thỏa / không thỏa điều kiện cứng."; "Đoạn có |θ| lớn nhất" (không gọi đoạn nguy hiểm).

### 5.5. Cách vẽ mômen xoắn đã chốt (theo Hình 8.5, 8.6, 8.7b, 8.8b của giáo trình)
- **Trục** (8.7b, 8.8b): hai nét song song, đường tâm nét chấm gạch, chấm nhỏ tại các điểm A, B, C…; tên điểm ở dưới.
- **Mômen ngoại lực** (8.7b, 8.8b), tại vị trí đặt gồm:
  - đường gióng thẳng đứng phía trên;
  - đoạn xiên chéo xuống từ điểm trên trục (mặc định sang phải);
  - một **cung nhìn nghiêng** nối đỉnh đường gióng với đầu dưới đoạn xiên, có đầu mũi tên lớn.
- **Chiều trên hình** (đã đối chiếu 8.5, 8.7b, 8.8b):
  - **(+): đầu mũi tên ở đầu phía trên của cung**, bước nhảy lên;
  - **(−): đầu mũi tên ở đầu phía dưới**, bước nhảy xuống.
- **Nhãn**: `m₁ = 20 kN·m (+)`, đặt phía trên, bên phải đường gióng. "(+)/(−)" màu xám, chỉ là thông tin bổ sung; cung là hình cơ học chính.
- **Mômen gần nhau:**
  - cung thu nhỏ vừa phải, có thể xen kẽ sang trái (giáo trình có cả hai cách, 8.5 và 8.7b);
  - mômen rất gần hoặc cùng vị trí: các **cung lồng nhau**, bán kính tăng dần; không tạo điểm A/B/C giả;
  - nhãn xếp nhiều tầng, không đường gióng nào cắt nhãn khác;
  - nhãn sát mép phải đặt bên trái đường gióng, có nét gạch chân nối vào đường gióng;
  - màn hình hẹp (khung SVG < 500 px) dùng chữ nhãn 12 px.
- **Tuyệt đối không dùng** ký hiệu chữ ↺/↻ thay cho hình mômen.
  (Nút "Làm lại ↺" trong hướng dẫn chỉ là biểu tượng nút bấm, dùng chung với Kéo – nén.)
- Thẻ lý thuyết "Quy ước dấu" vẽ theo **Hình 8.6**: hai phần trục quay mặt cắt vào nhau, trục x, y, z (z hướng ra khỏi mặt cắt), cung mômen trên mặt cắt; hai hàng M<sub>z</sub> > 0 và M<sub>z</sub> < 0.
  Thẻ "Nội lực trong xoắn" vẽ theo hình mặt cắt của **Hình 8.5**.
- Biểu đồ M<sub>z</sub> hiện vẫn tô màu, trị số ghi ở giữa đoạn. Giáo trình dùng sọc dọc, trị số ở hai đầu đoạn, chữ "M<sub>z</sub>" trong vòng tròn. Giảng viên chưa yêu cầu đổi phần này.

## 6. Hiện trạng từng module

### Tĩnh học — đang hoạt động
- Các mục: liên kết và phản lực (thẻ liên kết), trắc nghiệm 8 câu, hướng dẫn từng bước có sơ đồ vật tự do, "Tự tạo bài toán phản lực liên kết".
- Bộ giải: `solve(d)` trong `js/bai-toan.js` (Σm<sub>A</sub> = 0 → Y<sub>B</sub>; ΣY = 0 → Y<sub>A</sub>; X<sub>A</sub> = 0; kiểm tra bằng Σm<sub>B</sub>).
  "Thuật toán tính phản lực hiện tại không được thay đổi" (docs/05 mục E).

### Kéo – nén — đã có Nz, vẽ nhanh Nz, ứng suất σz, kiểm tra bền, biến dạng ΔL
- Lý thuyết, 9 thẻ quy tắc vẽ nhanh, 4 thẻ ứng suất, 3 thẻ điều kiện bền.
- Công cụ "Tự tạo bài toán" có 4 chế độ:
  - Vẽ biểu đồ N<sub>z</sub>;
  - Hướng dẫn tôi vẽ (8 bước);
  - Tôi tự vẽ (chẩn đoán sai chiều, sai dấu, sai trị số, sai dây chuyền);
  - Tính ứng suất từng đoạn (F ban đầu, điểm đổi tiết diện, bảng σ<sub>z</sub>, hướng dẫn 6 bước, đoạn có |σ<sub>z</sub>| lớn nhất), kèm khu vực **Kiểm tra bền** (nhập [σ], kết luận, "Hướng dẫn tôi kiểm tra bền" 4 bước).
- Biến dạng (PR #9, docs/05 mục B.4): lý thuyết 4 thẻ (ΔL, công thức, ε, Hooke); khu "Biến dạng dọc" sau Kiểm tra bền: E điền sẵn 20000, thẻ ΔL (giãn/co, hình phóng đại), ε, bảng ΔL từng đoạn, hướng dẫn 4 bước (bước 4 kiểm tra σ = E·ε); nút Ví dụ 5, Ví dụ 4 của giáo trình.
- Bài tập tự luyện (PR #10, docs/05 mục B.5): 7 bài (giáo trình mục 7.3).
- **Chưa làm:** điều kiện bền dạng 2 (xác định F) và dạng 3 (tải trọng cho phép); tải phân bố q.

### Xoắn — đã có Mz, vẽ nhanh Mz, Jρ, Wo, ứng suất tiếp τ, kiểm tra bền [τ], góc xoắn φ, θ, kiểm tra cứng [θ]
- Lý thuyết 3 thẻ: nội lực M<sub>z</sub>, quy ước dấu (Hình 8.6), ý nghĩa biểu đồ. Có 9 thẻ quy tắc vẽ nhanh.
- Lý thuyết "Ứng suất tiếp" 4 thẻ: J<sub>ρ</sub>; τ<sub>ρ</sub> (chỉ để giải thích; tròn rỗng chỉ xét vành khăn); W<sub>o</sub> và τ<sub>max</sub>; trục thay đổi tiết diện.
- Lý thuyết "Điều kiện bền khi xoắn" 4 thẻ: điều kiện bền; ba dạng bài toán; các bước kiểm tra bền; chú ý tính chính xác/gần đúng (Ví dụ 8).
- Lý thuyết "Góc xoắn và điều kiện cứng" (`#bien-dang`) 4 thẻ: góc xoắn φ; trục nhiều đoạn và chiều quay; góc xoắn tỷ đối θ; điều kiện cứng (`#dieu-kien-cung`).
- Công cụ "Tự tạo bài toán M<sub>z</sub>, ứng suất tiếp τ và kiểm tra bền" có 4 chế độ:
  - Vẽ biểu đồ (bảng AB, BC…, các bước nhảy, mômen phản lực tại ngàm);
  - Hướng dẫn tôi vẽ (8 bước);
  - Tôi tự vẽ (chẩn đoán sai dấu, sai chiều bước nhảy, sai trị số, sai dây chuyền; đoạn qua điểm đổi tiết diện có lời giải thích riêng);
  - Tính ứng suất tiếp từng đoạn: tiết diện ban đầu và tối đa 6 điểm đổi tiết diện (mỗi đoạn tròn đặc hoặc rỗng), hướng dẫn 6 bước,
    bảng M<sub>z</sub> (kN·m, kN·cm), D, d, J<sub>ρ</sub>, W<sub>o</sub>, τ<sub>max</sub>; ghi chú "Vuốt ngang…" khi bảng cần cuộn; đoạn có τ<sub>max</sub> lớn nhất tô đỏ.
    Sơ đồ trục bậc đổi bề dày tại điểm đổi tiết diện (sơ đồ), mặt cắt nhỏ đặc/rỗng kèm D, d.
    Sau bảng τ là khu **Kiểm tra bền**: nhập [τ], "Kiểm tra bền" (thẻ ✔/✘, đoạn nguy hiểm, phép so sánh, thanh so sánh τ<sub>max</sub>–[τ]),
    "Hướng dẫn tôi kiểm tra bền" 4 bước. Đầu chế độ có nút "Thử nhanh với ví dụ của giáo trình" (Ví dụ 4, 6, 8, 9).
    Tiếp theo là khu **Góc xoắn và kiểm tra cứng**: nhập G → thẻ φ<sub>A</sub> (rad, độ, chiều quay, hình mũi tên), bảng φ, θ từng đoạn,
    "Hướng dẫn tôi tính góc xoắn" 4 bước; nhập [θ] + đơn vị → "Kiểm tra cứng" / "Hướng dẫn tôi kiểm tra cứng" 4 bước.
- **Chưa làm:** dạng "tải trọng cho phép" và "chọn kích thước" (bền và cứng), biểu đồ φ dọc trục, mômen xoắn phân bố; chưa cho nhập ρ. Bài tập tự luyện: PR #10 (9 bài, giáo trình mục 8.3).

### Uốn — đã có phản lực, Qy, Mx, vẽ nhanh biểu đồ (PR #11, docs/05 mục D.1)
- Lý thuyết: khái niệm, nội lực Q<sub>y</sub>/M<sub>x</sub>, phản lực (3 thẻ); quy tắc vẽ nhanh Q<sub>y</sub> (3 thẻ), M<sub>x</sub> (3 thẻ).
- Công cụ `js/uon.js`: hai gối hoặc ngàm trái/phải; P, m, q đều; phản lực từng phương trình; biểu đồ Q<sub>y</sub>, M<sub>x</sub> (tô màu theo dấu, Q<sub>y</sub> = 0, cực trị, |M<sub>x</sub>|max);
  3 chế độ (Vẽ biểu đồ, Hướng dẫn 5 bước, Tôi tự làm); nút Ví dụ 1–7 của giáo trình (đã đối chiếu: phản lực, M<sub>x</sub> tại các điểm, 137/4 của Ví dụ 5).
- Ứng suất · Bền (PR #12, docs/05 mục D.2): Bernoulli, W<sub>x</sub> (chữ nhật, chữ nhật rỗng, tròn, vành khăn, bảng tra); kiểm tra bền σ<sub>max</sub> ≤ [σ] (ghi chú 0,1D³ khi khác kết luận);
  chọn kích thước (tròn, vành khăn, chữ nhật h = k·b); hướng dẫn 4 bước. Bài tập tự luyện 14 bài (mục 6.3).
- **Chưa làm:** dạng "tải trọng cho phép" trong công cụ; lực xiên; q bậc nhất; Bài 1c (mâu thuẫn hình – đáp số).

## 7. Các hàm quan trọng

### `js/keo-nen.js` (xuất cho Node: buildNz, validate, diagnose, buildGuide, parseNum, fmt, computeStress, validateSections, specialPoints, splitAtSections, validateAllow, checkStrength, fmtPair)

| Hàm | Vai trò | Được sửa? |
|---|---|---|
| `buildNz(model)` | Bộ tính Nz gốc: mảnh seg/jump/close; gom lực cùng vị trí; dấu chỉ từ Kéo/Nén | **KHÔNG tự sửa** |
| `specialPoints(res, changes)` | Điểm A, B, C… (đầu tự do, lực, đổi tiết diện, ngàm) | Không tự sửa |
| `splitAtSections(res, pts)` | Chia đoạn Nz tại điểm chỉ đổi tiết diện (tầng hiển thị, `viaSection`) | Không tự sửa |
| `computeStress(res, F0, changes)` | σz = Nz/F từng đoạn, đoạn có \|σz\| lớn nhất | **KHÔNG tự sửa** |
| `validateSections`, `validate` | Kiểm tra dữ liệu nhập | Không tự sửa |
| `validateAllow`, `checkStrength`, `fmtPair` | Kiểm tra bền: [σ] > 0, so sánh `maxAbs <= allow`, hiển thị thêm chữ số | Không tự sửa |
| `draw`, `buildGuide`, `diagnose` | Vẽ SVG, hướng dẫn, chẩn đoán | Chỉ sửa khi có lỗi thật và được xác nhận |

### `js/xoan.js` (xuất cho Node: buildMz, validate, diagnose, buildGuide, specialPoints, segName, parseNum, fmt, mName)

| Hàm | Vai trò | Được sửa? |
|---|---|---|
| `buildMz(model)` | Bộ tính Mz riêng (không dùng buildNz): gom mômen cùng vị trí, Mz = 0 ở đầu trái, dương cộng, âm trừ, `reaction = −ΣM` | **KHÔNG tự sửa** |
| `specialPoints(res)` | Điểm A, B, C… (đầu tự do, vị trí mômen, ngàm) | Không tự sửa |
| `validate(raw)` | 0 ≤ x < L, trị số > 0, chọn dấu, tối đa 6 | Không tự sửa |
| `mName(i)` | Tên ngoại lực `m₁, m₂…` | Không đổi ký hiệu |
| `draw(svg, res, view)` | Vẽ trục, mômen theo giáo trình, nhãn xếp tầng, biểu đồ Mz (có sửa E2) | Phần hình đã được giảng viên duyệt: **giữ nguyên** |
| `buildGuide`, `diagnose`, `jumpInfo`, `reactionText` | Hướng dẫn 8 bước, chẩn đoán, câu mômen phản lực | Giữ nguyên logic |
| `sectionProps(sec)` | J<sub>ρ</sub>, W<sub>o</sub> chính xác có π; J<sub>gần đúng</sub>, W<sub>gần đúng</sub> chỉ để hiển thị | **KHÔNG tự sửa** (đã duyệt) |
| `validateShaftSections`, `shaftPoints`, `splitMzAtSections`, `computeTau` | Kiểm tra tiết diện; điểm A, B, C… gồm điểm đổi tiết diện; chia đoạn hiển thị (không bước nhảy); τ<sub>max</sub> = \|M<sub>z</sub>\|·100/W<sub>o</sub> | **KHÔNG tự sửa** (đã duyệt) |
| `tauSteps`, `diagnoseWithSections` | Hướng dẫn 6 bước tính τ; chẩn đoán đoạn qua điểm đổi tiết diện | Giữ nguyên logic |

| `validateAllowTau`, `checkTau`, `tauCheckSteps`, `tauCheckResult` | Kiểm tra bền [τ]: so sánh τ<sub>max</sub> chính xác với [τ]; đối chiếu kết luận gần đúng 0,2D³ | **KHÔNG tự sửa** (đã duyệt) |
| `computeTwist`, `checkStiff`, `twistSteps`, `stiffSteps`, `twistResult`, `stiffResult` | φ, θ từng đoạn, φ<sub>A</sub>, chiều quay; kiểm tra cứng theo đơn vị [θ]; đối chiếu gần đúng 0,1D⁴ | **KHÔNG tự sửa** (đã duyệt) |

Các hàm xuất thêm cho Node từ PR #6: sectionProps, validateShaftSections, shaftPoints, splitMzAtSections, computeTau, tauSteps, fmt3, diagnoseWithSections.
Từ PR #7: validateAllowTau, checkTau, tauCheckSteps, tauCheckResult, fmtPair.
Từ PR #8: validateG, validateAllowTheta, computeTwist, checkStiff, twistSteps, stiffSteps, twistResult, stiffResult, fmtSig.

### `js/bai-toan.js`
`solve(d)`: thuật toán tính phản lực **không được thay đổi**.

## 8. Hệ thống test

**Lưu ý quan trọng:** các script test của các phiên trước nằm trong thư mục tạm của phiên, **không nằm trong repo**, nên sẽ mất khi phiên kết thúc. Phiên mới nên viết lại các test cần thiết. Muốn đưa thư mục test vào repo thì hỏi giảng viên trước.

**Cách chạy:**
- Máy chủ tĩnh: `python3 -m http.server 8000` ở thư mục gốc repo.
- Playwright (`playwright-core`) với Chromium có sẵn tại `/opt/pw-browsers/chromium`. Không chạy `playwright install`.
- Test logic bằng Node: `require('./js/keo-nen.js')` hoặc `require('./js/xoan.js')`. Hai file có `module.exports` khi chạy trong Node.
- Công cụ kiểm tra mã:
  - `html-validate` cho 5 trang HTML;
  - `stylelint` với cấu hình `stylelint-config-recommended` và rule `property-no-deprecated`;
  - `node --check` cho các file JS.
- Kiểm tra responsive ở **1280 / 768 / 375 px**:
  - không tràn ngang (`scrollWidth <= innerWidth`);
  - không chồng chữ (so `getBBox` các `<text>`);
  - nút luôn nằm trong màn hình ở mọi bước;
  - không có lỗi JavaScript. Lỗi 404 `favicon.ico` là bình thường: website không có favicon.

**Các bộ test đã có và đều đạt ở `6400c49`** (nên dựng lại):

| Bộ | Nội dung chính |
|---|---|
| Tĩnh học | Trắc nghiệm 8/8; tự tạo phản lực 5 ca so với tính tay (ví dụ L = 6, P = 10↓ tại a = 2, m₀ = 6↺ → Y<sub>A</sub> = 7,667, Y<sub>B</sub> = 2,333); dữ liệu sai bị chặn |
| Nz | 12 ca bằng Node, 13 ca qua giao diện (1 lực, nhiều lực, trái dấu, cùng vị trí, rất gần, Nz = 0, đổi dấu) |
| Chia đoạn | Ca A–B–C (L = 6; 12 kN Kéo tại 0; F₀ = 4, đổi tại x = 3 → F = 2): AB = BC = +12 kN, σ = 3 và 6 kN/cm², không gộp thành AC, không có nét bước nhảy tại B |
| Ứng suất | S1–S9, T10–T15 so với tính tay |
| Kiểm tra bền | B1–B8 (đạt / không đạt / bằng nhau / đoạn nén / kéo + nén / \|Nz\|max ≠ \|σ\|max / [σ] ≤ 0 / 6,004 so với 6) |
| Số thực | FP1–FP3 (0,3/0,1 = 3 và 0,9/0,03 = 30 được coi là bằng nhau; 6,000001 và 6,000000001 so với 6 là không thỏa) |
| Mz | M1–M12 so với tính tay, ví dụ mẫu L = 6: m₁ = 20(+) tại 1, m₂ = 30(−) tại 3, m₃ = 15(+) tại 5 → AB 0, BC +20, CD −10, DE +5, mômen phản lực −5 |
| Biên Xoắn | E1 (mômen tại x = 0), E2 (+30/−30 cùng vị trí), E3 (mômen phản lực), E4 (chẩn đoán +20 → −10 → +5) |
| Hình Xoắn | 11 ca × 3 chế độ × 3 cỡ màn hình: cung đúng vị trí, đúng đầu mũi tên theo dấu; nhãn m<sub>i</sub> đúng; đường gióng không cắt nhãn; không ↺/↻; trục hai nét + đường tâm |
| J<sub>ρ</sub>, W<sub>o</sub>, τ | T1 tròn đặc D = 10: J<sub>ρ</sub> = 981,748 cm⁴, W<sub>o</sub> = 196,350 cm³, τ(M<sub>z</sub> = 5 kN·m) = 2,546 kN/cm²; T2 rỗng D = 10, d = 8: τ = 4,313; T5 trục bậc (ví dụ mẫu, đổi D 10 → 6 tại x = 4): τ = 0; 10,186; 5,093; 23,579; 11,789 (lớn nhất DE); T7 rỗng D = 8, d = 4, M<sub>z</sub> = 3: τ = 3,183; **Ví dụ 3 giáo trình** D = 6, M<sub>z</sub> = 5: website 11,789; tính tay W<sub>o</sub> ≈ 0,2D³ = 43,2 cm³ → ≈ 11,574 (≈ 11,6) — chênh do xấp xỉ, không phải lỗi; T6 trùng vị trí mômen chỉ tạo một điểm; T10 dữ liệu sai bị chặn; T11 không có bước nhảy tại điểm đổi tiết diện |
| Kiểm tra bền [τ] | Ví dụ 4: τ<sub>max</sub> = 1,019 ≤ 14, thỏa (CD); Ví dụ 6 trục bậc: τ<sub>BC</sub> = 6,112, τ<sub>DE</sub> = 4,716 ≤ 10, thỏa (BC); **Ví dụ 8**: 12,072 &gt; 12 không thỏa, gần đúng 11,852 ≤ 12 → có ghi chú; bằng nhau thỏa; gần nhau hiện thêm chữ số; [τ] rỗng/chữ/0/âm bị chặn; mọi M<sub>z</sub> = 0 → không có đoạn nguy hiểm |
| Góc xoắn, kiểm tra cứng | Ví dụ 6: φ<sub>A</sub> = −5,635·10⁻⁴ rad (giáo trình −5,5·10⁻⁴), ngược chiều KĐH; Ví dụ 7 (đổi chiều trục): 0,02545 rad (0,025), theo chiều KĐH; Ví dụ 8: φ = 0,02857 rad (0,028), θ<sub>max</sub> = 0,04024 rad/m ≤ 0,1 thỏa cứng; Ví dụ 9 rỗng: 0,01693 rad (0,017); [θ] độ/m; bằng nhau thỏa; gần nhau thêm chữ số; M<sub>z</sub> = 0 → không xoay |

## 9. Lỗi đã phát hiện và đã sửa (đừng tái phạm)

1. **Nét đứng giả khi bước nhảy bằng 0 (E2, Xoắn, `4f2ddac`).**
   - Hiện tượng: nhiều mômen cùng vị trí triệt tiêu nhau (+30 và −30) thì M<sub>z</sub> không đổi, nhưng hai vùng tô liền nhau đều có viền nên hiện một nét dọc trông như bước nhảy.
   - Cách sửa: vùng tô không viền (`nz-fill`), viền vẽ riêng (`nz-edge`), bỏ cạnh đứng giữa hai đoạn liền nhau cùng giá trị (`sameLevel`).
   - **Kéo – nén có cùng nguy cơ** khi nhiều lực cùng vị trí triệt tiêu: hàm vẽ chỉ bỏ cạnh đứng tại điểm đổi tiết diện (`viaSection`). Phần này chưa sửa vì nằm ngoài phạm vi; nên báo giảng viên để làm một PR nhỏ riêng.
2. Kéo – nén, điểm chỉ đổi tiết diện có cạnh đứng trông như bước nhảy: đã sửa (viền vẽ riêng, vạch tím `.section-mark`).
3. Kéo – nén từng gộp đoạn A–B–C thành "AC": đã sửa bằng `splitAtSections`; điểm đổi tiết diện luôn là ranh giới đoạn.
4. Vòng lặp vô hạn trong `assignRows` (xếp nhãn): đã sửa bằng cách nới ràng buộc đường dẫn sau 5 hàng.
5. Tràn ngang ở 375 px tại bước 6 "Hướng dẫn tôi vẽ" (bộ đếm bước dài): đã sửa bằng CSS riêng cho từng khung (`#nz-panel .step-counter`, `#mz-panel .step-counter`).
6. Xoắn: lần vẽ đầu tiên trên điện thoại bị thu nhỏ vì khung SVG còn ẩn nên đo sai bề rộng. Đã sửa: `render()` vẽ lại theo bề rộng thật.
7. Xoắn: nhãn xếp chồng không theo thứ tự trái → phải; nhãn đoạn hẹp khó đọc. Đã sửa: xếp theo vị trí, đoạn hẹp ghi kèm tên ("BC: +10 kN·m").
8. **Sai về nguyên tắc (PR #5):** tự thiết kế ký hiệu mômen (nửa vòng ôm trục, rồi ký hiệu chữ ↺/↻). Giảng viên không chấp nhận.
   Đã thay bằng cách vẽ theo Hình 8.5–8.8b. Bài học: **luôn hỏi hình gốc trong giáo trình trước khi vẽ ký hiệu cơ học.**
9. Kéo – nén: đã bỏ mm², bỏ giới hạn L/20, bỏ mọi câu "phản lực ngàm".

## 10. Phần chưa làm

- **Xoắn:** biểu đồ φ dọc trục; mômen xoắn phân bố. (Công cụ công suất đã có từ PR #14.) Uốn cũng tính theo giáo trình từ PR #15 (docs/05 mục D.3).
- **Kéo – nén:** điều kiện bền dạng 2 và 3, tải phân bố q; có thể sửa nguy cơ nét đứng giả (mục 9.1) nếu giảng viên đồng ý.
- **Uốn:** dạng "tải trọng cho phép" trong công cụ; lực xiên, q bậc nhất.
- Chưa có favicon (không bắt buộc).

## 11. NEXT STEP

1. **Website đã đủ 4 module** (Tĩnh học, Kéo – nén, Xoắn, Uốn) theo giáo trình 2025; mọi thẻ "đang phát triển" đã được thay bằng nội dung.
   Từ 15/12/2026 giảng viên giao Claude tự hoàn thiện, không cần duyệt từng PR (PR #9–#12 đã tự merge sau khi test đạt).
2. Việc có thể làm tiếp (chưa có trong công cụ, đã ghi ở mục 10): dạng "tải trọng cho phép" và "chọn kích thước" của Kéo – nén (Xoắn đã có từ PR #13);
   "tải trọng cho phép" của Uốn; tải phân bố q của Kéo – nén; lực xiên, q bậc nhất của Uốn; biểu đồ φ dọc trục.
   Nguồn đã có: `docs/03_XOAN_REFERENCE_GIAO_TRINH.md` mục 8–10 và PDF Giáo trình 2025 giảng viên gửi.
   Giữ nguyên các bộ tính đã duyệt (`solve` Tĩnh học, `buildNz`, `computeStress`, `buildMz`, `computeTau`, `checkTau`, `computeTwist`, `checkStiff`, `solve` Uốn).
3. **Trước khi code** phần nào chưa có trong file tham chiếu, phải có nguồn giáo trình (giảng viên có thể gửi PDF như lần 15/12/2026).
4. **Không được tự suy diễn từ `docs/03`** nếu giáo trình gốc có thông tin đầy đủ hơn. Nếu docs/03 và giáo trình khác nhau, báo giảng viên.
   Tập bài giảng 2026 của giảng viên dùng ký hiệu W<sub>p</sub>, J<sub>p</sub>, d; website giữ W<sub>o</sub>, J<sub>ρ</sub>, D theo giáo trình.

Trình tự mỗi bước, giữ như các phiên trước:
1. `git checkout main && git pull`; xác nhận commit và working tree sạch.
2. Đọc tài liệu và giáo trình; báo cáo các điểm chưa rõ; **dừng chờ giảng viên xác nhận**.
3. Code trên nhánh phát triển (môi trường có thể chỉ cho phép một tên nhánh cố định; khi đó tạo lại nhánh đó từ `main`).
4. Test logic bằng Node so với tính tay; test giao diện ở 1280/768/375 px; chạy lại regression Tĩnh học, Kéo – nén, Xoắn; chạy html-validate, stylelint, node --check.
5. Gửi ảnh hoặc bản xem thử, báo file thay đổi và kết quả test; commit, push, tạo PR. **Không merge khi chưa được xác nhận.**

## 12. Vòng nâng cấp E (19/12/2026: thẩm mỹ, sư phạm, rà soát lần 4)

**Trạng thái.** `main` đang chạy cho sinh viên ở `0b8db15` (các vòng A–D). Vòng E là chuỗi 5 PR nối tiếp, mỗi PR dựa trên nhánh của PR trước, **chưa merge** (chờ giảng viên duyệt):

| PR | Nhánh | Nội dung |
|---|---|---|
| #49 | `claude/web-tham-my-ygzx7y-e1` (base `main`) | Độ chính xác khoa học theo rà soát lần 4: kích thước chọn luôn thỏa khi nhập lại; vành khăn có (1 − η⁴) cả ở dòng tham khảo; M = 0 có lời giải thích; khi công thức giáo trình và công thức có π khác kết luận thì tách bảng đối chiếu ra ngoài khung; tên điểm Tĩnh học không trùng; "Giải tiếp ví dụ này" vào thẳng bước 6 |
| #50 | `…-e2` (base e1) | Trang chủ nền trắng, câu hỏi máy nén, 4 thẻ chương cùng khung với câu hỏi dẫn dắt, "Học tiếp" chỉ khi có bài đã lưu; đầu trang chương nền trắng có câu hỏi của chương |
| #51 | `…-e3` (base e2) | Ba cách học "Học từng bước / Tự luyện / Xem lời giải đầy đủ"; nhãn "Đang học từng bước"; câu hỏi dự đoán + 3 mức gợi ý (Kéo – nén, Xoắn) |
| #52 | `…-e4` (base e3) | Mômen sát đầu dầm không vượt đầu dầm; chế độ trình chiếu; phím ← → |
| (E5) | `…-e5` (base e4) | 9 cỡ màn hình: sửa tràn 320 px, thanh Trước/Tiếp dính đáy dưới 1100 px, nút nhỏ; tài liệu này |

- Sao lưu trước vòng E: nhánh `claude/web-tham-my-ygzx7y-sao-luu-2026-12-19b` (= `0b8db15`) và bản nén `/mnt/project-files/web-tham-my/sao-luu/co-ung-dung-c-0b8db15.tar.gz` (ngoài repo).
- Ảnh trước/sau: nhánh `claude/web-tham-my-ygzx7y-anh`, thư mục `e1`–`e5`.
- Khi giảng viên đồng ý: đưa `main` tới đầu nhánh `…-e5` (fast-forward, mọi PR dồn trong đó), kiểm tra GitHub Pages build thành công.
- Mọi quy ước mới ghi ở `docs/05` mục E1–E5. Không đổi công thức, hệ số, đáp số giáo trình: so sánh lời giải 39 bài/ví dụ với `main` cho 0 khác biệt sau mỗi PR (`/tmp/gt/cmp-engine.js` trong phiên làm việc; cách làm: nạp hai bản code, giải mọi bài trong EXERCISES/TEXTBOOK, so sánh chuỗi đáp số).

**Kiểm thử đã chạy (19/12/2026).**
- `tests/cham-diem.test.js`, `tests/tinh-hoc.test.js` (thêm 29 ca tên điểm), `tests/gioi-han.test.js` (thêm 17 ca: chọn kích thước nhập lại thỏa; M = 0; bảng đối chiếu Xoắn): đạt.
- html-validate, stylelint (cấu hình chặt), không lỗi JS trên 5 trang.
- 9 cỡ màn hình (320, 360, 390, 430, 768, 1024, 1366, 1440, 1920): không tràn ngang ở cả 5 trang, kể cả sau khi bấm "Làm thử 1 bài"; không nút nào trong công cụ thấp hơn 32 px; nút Tiếp nằm trong màn hình đầu ở mọi cỡ (dưới 1100 px nhờ thanh dính đáy, trừ Tĩnh học ở 320–360 px: khung hướng dẫn bắt đầu dưới màn hình đầu).

**Còn lại (đề xuất làm tiếp).**
- Câu hỏi dự đoán cho Tĩnh học (5 bước nhận dạng) và Uốn (Uốn đã có câu khởi động); hiện mới có ở Kéo – nén và Xoắn.
- Điện thoại: khi đang ở bước có câu hỏi dự đoán, hình nằm phía trên màn hình (phải cuộn lên để nhìn). Có thể thu nhỏ hình và giữ dính phía trên khi làm thử.
- Ở 320–360 px, nhãn trên hình 5,9 m của Uốn ("F" sát cung mômen) còn chạm nhẹ.
- Bảng đối chiếu hai công thức mới áp dụng cho kiểm tra bền; dòng "Tham khảo" của chọn kích thước vẫn là một dòng chữ.
- Thẻ "Em trả lời bằng" ở trang chủ nói chương trả lời câu hỏi bằng gì; chưa có ô "Trả lời câu hỏi của chương" ở cuối mỗi chương (cần giảng viên duyệt nội dung).

## 13. Khung trang mới (nhánh `khung-moi`, 20/12/2026; đã lên main qua PR #54)

- Vòng E đã lên `main` (c4299a6) ngày 20/12. Nhánh `khung-moi` tách từ đó; **không đẩy lên main** khi giảng viên chưa đồng ý.
- 20/12: giảng viên duyệt trang Uốn; đã áp khung 3 tab cho Tĩnh học, Kéo – nén, Xoắn và làm lại trang chủ (docs/05 mục "Khung mới"). Có trang `bang-dau.html` dùng chung; sửa menu điện thoại và thanh mục lục.
- Không đổi: hàm tính, đáp số (so 39 bài với main: 0 khác), đề bài tập, hình SVG, nội dung lý thuyết (chỉ chuyển sang tab Tra cứu và gập sẵn). Có thêm chữ hướng dẫn: dòng quy tắc và câu hỏi khái niệm cho từng thẻ học.
- Đo ở 390 px khi mới mở (tab Học): Tĩnh học 2,2 màn hình (trước 8,3), Kéo – nén 2,1 (trước 8,7), Xoắn 2,1 (trước 9,6), Uốn 1,7 (trước 9), trang chủ 1,6 (trước 5,5). Chỗ bấm thấy trên màn hình mỗi tab ≤ 13 (kể cả thanh đầu trang); không chữ dưới 14 px ngoài hình và chỉ số công thức; không nút thấp hơn 44 px; không cuộn ngang; không lỗi console; 3 bộ kiểm thử đạt; html-validate, stylelint sạch.
- Ảnh trước/sau 390 và 1366 px: nhánh `claude/web-tham-my-ygzx7y-anh`, thư mục `khung`.
- Giới hạn còn lại:
  - Màu: phản lực trên hình giữ đỏ (giảng viên chọn 20/12, sau khi xem bản thử xanh dương đậm ở commit 1b8b2d1, đã hoàn lại). Mũi tên lực nén ở Kéo – nén vẫn xanh dương như mọi tải trọng.
  - Nút gập phần nhập số ở tab Làm bài tên là "Tự tạo bài toán".
  - Chữ trên hình (SVG) co theo bề rộng hình, ở 390 px khoảng 11–12 px.
  - Tab Làm bài khi mở lời giải đầy đủ còn dài (Tĩnh học khoảng 5,7 màn hình ở 390 px) vì lời giải có nhiều bước.
  - Câu khởi động của Uốn và một số giải thích trong lời giải dài hơn 2 dòng trên điện thoại.
  - Tiến độ trên trang chủ chỉ đếm bài tự luyện đã kiểm tra; số thẻ đã học ở tab Học chưa được lưu.

## 14. Hiệu chỉnh "thẩm mỹ bản cũ + sư phạm bản mới" (nhánh `khung-moi`, 20/12/2026; đã lên main qua PR #54)

- Sao lưu bản khung mới trước vòng này: nhánh `claude/web-tham-my-ygzx7y-sao-luu-khung-moi-1` (773217d). Bản xem thử cũ (công khai) giữ nguyên để đối chiếu; vòng này dùng bản xem thử mới, riêng tư.
- Trang chủ: đầu trang navy có lưới bản vẽ nhẹ, hai cột; hình SVG máy nén kín đặt giữa dầm hai gối (gối cố định A, gối di động B) với 3 cách nhìn do người học bấm: Thực tế → Sơ đồ tính (P giữa nhịp, Y<sub>A</sub>, Y<sub>B</sub> = ?) → Biến dạng (đường đàn hồi, ghi "vẽ phóng đại"). Không có chuyển động tự chạy. Nút "Bắt đầu học" (có tiến độ thì "Học tiếp · Chương N") và "Khám phá 4 chương". Bốn chương lưới 2 × 2 (điện thoại một cột), mỗi thẻ hình nl-*.svg cùng bộ, câu hỏi, thanh tiến độ, "Vào học →".
- Không lộ đáp án: trước khi trả lời, tiêu đề bước trung tính, chưa hiện dòng quy tắc, hình giữ như bước trước (Kéo – nén, Xoắn bước 1: chưa ghi "Đầu tự do", "Ngàm", chưa vẽ chiều vẽ; Tĩnh học: chưa tô sáng, chưa vẽ phản lực; Uốn: chưa hiện phản lực hay biểu đồ của bước). Trả lời đúng mới hiện quy tắc, giải thích và hình của bước.
- Câu hỏi: mỗi phương án sai có nhận xét riêng; thứ tự phương án đảo theo lượt (hạt giống ngẫu nhiên khi mở trang), giữ nguyên trong lượt; chấm theo mã phương án; không đảo phương án là số (1, 2, 3).
- Sửa lỗi mất hướng dẫn và dữ kiện: vẽ lại sơ đồ (Vẽ sơ đồ, Ví dụ mẫu, Đề ngẫu nhiên) dựng lại hướng dẫn hoặc lời giải của tab đang mở theo dữ kiện mới; chuyển tab không nạp lại ví dụ mẫu. Lực (mômen) đặt ngay tại đầu tự do: thẻ bước 3 (Xoắn bước 4) hỏi riêng tình huống này; tiêu đề bước và dòng kiểm tra trong lời giải không còn ghi "tại đầu tự do N<sub>z</sub> = 0".
- Giao diện chương: nút "Tự tạo bài toán" ở góc trên hình (bỏ dải thông báo); bớt khung lồng nhau; đầu trang chương gọn hơn; từ 1000 px hình và thẻ học hai cột; mở phần tự tạo thì công cụ dùng cả bề ngang.
- Trình chiếu: nút "Hiện đáp án" (chỉ hiện ở chế độ trình chiếu), phím Esc thoát, ← → chuyển bước kể cả khi thanh Trước/Tiếp ở ngoài màn hình; thanh Trước/Tiếp dính đáy màn hình.
- Chuyên môn: bước "Đếm số ẩn" của Tĩnh học ghi rõ ba phương trình độc lập với cách đặt liên kết của dầm; phần mở rộng nói khi nào 3 phương trình chưa đủ (phản lực song song hoặc đồng quy).
- Kiểm tra: 3 bộ kiểm thử đạt; chấm điểm 34 bài 0 lỗi; đáp số 39 bài không đổi so với main; html-validate, stylelint sạch; 7 cỡ màn hình (360, 390, 768, 1024, 1366×768, 1440×900, 1920×1080) không cuộn ngang, không lỗi console.
- Còn hạn chế: hình kỹ thuật chưa được vẽ lại toàn bộ (mục 8 của yêu cầu); chữ trên hình ở điện thoại khoảng 11–12 px; tab Làm bài Tĩnh học khi xem giải còn dài; tiến độ chỉ đếm bài tự luyện.

## 15. Hiệu chỉnh chuyên sâu (nhánh `khung-moi`, 20/12/2026; đã lên main qua PR #54)

Bắt đầu từ d3d94c8. Tám nhóm, mỗi nhóm một commit: 2b87929, 431bbc3, e1154e4, d449ed8, 456599a, 77d3d26, 0905ff6, rồi commit kiểm thử và tài liệu. Main và link sinh viên không đổi.

1. **Tự làm không lộ đáp án** (`uon.js` `selfRevealStage`, `luyen-tap.js` `opts.onCheck`/`onShow`): Uốn vẽ hình theo phần em đã làm đúng hết (1 phản lực, 2 Qy, 3 Mx, 4 mặt cắt nguy hiểm) hoặc khi bấm Xem đáp số; Kéo – nén, Xoắn vẽ hình Tự làm với `noSign` (không ghi Kéo (+)/Nén (−), (+)/(−)). Quay lại tab Làm bài giữ công tắc Tự làm / Xem giải. Kiểm thử: `tests/tu-lam.test.js` (node) và `tests/trinh-duyet/tu-lam.mjs` (Playwright).
   - Lỗi có từ trước, đã sửa: `khung.js` bị chép lặp ba lần khối `reapply` (mỗi lần đổi chế độ gắn thêm trình nghe sự kiện).
2. **Bảng thành thẻ** (`main.js` khối cuối, `khung.css` "Bảng trên điện thoại"): mọi `table.summary-table`, `table.fc-table` được gắn nhãn cột (`.cell-label`, chép tiêu đề cột) và gói nội dung ô (`.cell-val`). Container query: bảng thường thành thẻ khi khung < 520 px, bảng ≥ 6 cột (`data-cards="wide"`) khi khung < 640 px; màn hình lớn mà bảng vẫn tràn thì `.is-cards` (đo bằng ResizeObserver). Uốn thêm cột Dài và ghi chú bên trái/bên phải điểm gián đoạn. Xoắn: bấm Tính góc xoắn / Kiểm tra cứng khi chưa có kết quả ứng suất thì báo, không lỗi.
3. **Xem giải từng bước** (`khung.js` `stepify`): lời giải đầy đủ gồm `h3`, `.sol-main` (kết quả chính), các mục `h4` → mỗi mục một `details.sol-step`, nút Bước tiếp / Xem tất cả / Thu gọn lời giải. Tĩnh học: Xem giải mở từng bước (nút Thu gọn lời giải ở `bai-toan.js`), Tự làm có ô nhập phản lực (`TinhTool.self`). Ba mức gợi ý cho ô nhập (`q.hints`, nút Gợi ý trong `luyen-tap.js`): Uốn Tự làm (`reactionHints`, `qHints`, `mHints`), Tĩnh học (`reactHints`, cả bài tập). Chiều cao tab Làm bài lúc mới mở ở 390 × 844: Tĩnh học 2,97; Uốn 2,94; Xoắn 2,58; Kéo – nén 2,42 màn hình.
4. **Tab Học đến kết quả cuối**: Tĩnh học bước 6–12 (thẻ `TINH_CARDS` 6–12, hình `#fbd` có lớp `dims`, `mom-a`, `mom-b`, `val-*` theo `data-step` 6–12). Kéo – nén, Xoắn, Uốn: `#hoc-path` (lộ trình) gọi các nút sẵn có của công cụ (`PATHS` trong `khung.js`). Xoắn phần 2–4 dùng Ví dụ 8 giáo trình; Uốn phần 2–3 đưa em tới ô tiết diện, [σ] để nhập theo đề (giáo trình chương 6 không có ví dụ mẫu kèm tiết diện).
5. **Ôn kiến thức căn bản** (`#on-can-ban` trong mỗi trang chương, CSS `.on-cb*`): 18 mục, gập sẵn.
6. **Trạng thái**: câu khởi động Uốn xóa kết luận khi sửa số; Học từng bước giữ bước và câu đã trả lời khi chuyển tab (`guide.src === current`); Tự làm giữ ô đã nhập khi chuyển tab (`snapSelf`/`restoreSelf` trong `khung.js`, so theo dữ kiện của đề).
7. **Giao diện**: sơ đồ tính trang chủ sau khi giải phóng liên kết (không còn ký hiệu gối, X_A = 0 ghi trên hình); hình Uốn sát dầm khi chưa hiện phản lực (`tight`); tên chương bảng dấu 14 px; vùng bấm chân trang, tên trang 44 px; nút Hiện đáp án đổi trạng thái sau khi hiện.
8. **Kiểm thử chuyên môn mục XII**: `tests/hieu-chinh-20-12.test.js` (Tĩnh học 7 m/14 kN; Kéo – nén +20/−30/+15; Xoắn +20/−30/+15 ngàm phải; Uốn A, B, C, kể cả b = 5,646 không thỏa và 5,647 thỏa).

## 16. Hiệu chỉnh D6 theo rà soát lần 5 (nhánh `claude/web-tham-my-ygzx7y-d6`, 20/12/2026; đã lên main qua PR #55, main 0df5809)

Nhánh tạo từ main `d6ec462`; chỉ commit cục bộ, chưa đẩy lên GitHub, chưa gộp vào main. Mỗi nhóm một commit.

- **Lộ đáp số qua công cụ phụ (P0).** `js/khung.js` có một trạng thái lộ đáp án chung cho cả chương: ở tab Làm bài, công tắc
  Tự làm, bấm "Ứng suất · Bền · Biến dạng" (Kéo – nén), "Tính τ · Bền · Góc xoắn · Cứng" (Xoắn), "Kiểm tra bền · chọn kích thước"
  (Uốn) thì hiện hộp hỏi "Phần này cần sử dụng kết quả nội lực. Em muốn tiếp tục tự làm hay xem lời giải?" [Tiếp tục tự làm]
  [Xem giải]. Ở lại giữ số đã nhập và hình đề; Xem giải đổi công tắc rồi mới mở công cụ. Công cụ mở thẳng khi em đã làm đúng hết
  phần nội lực (module gắn `data-self-done="1"` lên `#<mod>-tool`; sửa ô, vẽ lại, đề mới thì bỏ). Bấm "Xem đáp án" trong Tự làm
  thì công tắc tự chuyển sang Xem giải. Tĩnh học đã kiểm: Tự làm không lộ phản lực ở mọi nút.
- **Hai công thức khác kết luận (P0).** Uốn (`warnCard`, `sizeWarn`) và Xoắn (`warnCard`, `sizeWarnX`, `loadWarn`): kiểm tra bền,
  kiểm tra cứng, chọn kích thước, tải trọng cho phép. Khi xấp xỉ của giáo trình (0,1D³, 0,2D³, 0,1D⁴) và công thức có π khác kết
  luận: thẻ đầu nền hổ phách, không có dấu tích xanh chung, hai kết quả đặt cạnh nhau, nêu nguyên nhân (xấp xỉ lớn hơn khoảng 1,9 %),
  tách "Kết luận của bài tập (theo giáo trình)" với "Khi thiết kế thật". Kết luận vẫn theo giáo trình; công thức, hệ số không đổi.
- **Dấu (P0).** Hình Kéo – nén ghi "Bước nhảy ±P kN" cạnh ngoại lực; chữ kéo/nén chỉ dùng cho nội lực đoạn. Hình con mắt "nhìn vào mặt
  cắt" khi xét dấu M<sub>z</sub> ở Tra cứu Xoắn và Bảng dấu. Hướng nhìn của φ: chưa thêm (ngoài giáo trình, chờ giảng viên).
- **Sư phạm (P1).** Câu khởi động Uốn: gợi ý ba mức theo ba lần bấm (lần 4 mới hiện đáp số), nhận xét riêng cho 10, 20, 5 kN; sửa số sau
  khi đúng thì khóa lại nút câu sau và phản lực trên hình. Tự làm Uốn: `LuyenTap` có `opts.onEdit(j, ex)`; sửa ô thì hình thôi hiện
  phần đó trở đi. Tự làm Kéo – nén, Xoắn: gợi ý ba mức theo số liệu đề. Lộ trình 4 chương cùng kiểu (Tĩnh học 5 phần đánh dấu theo thẻ;
  Xoắn 5 phần; Uốn 7 phần đánh dấu theo bước). Ví dụ Uốn trọn vẹn 7 bước `#vi-du-tron-ven` (tab Học Uốn), mỗi bước sáu câu.
- **Giao diện.** `window.fixedBarsBottom()` và biến `--bars-h` (js/main.js): đổi bước Tĩnh học thì cuộn cho hình và tiêu đề nằm dưới các
  thanh cố định + 16 px. Lời mời "Tự giải lại ví dụ này" chỉ hiện từ bước 12. `markStale` bỏ dòng "Đã vẽ…". Ký hiệu KaTeX có chữ đọc
  được cho trình đọc màn hình (`.visually-hidden` trong `.sym`). Trang chủ: câu chuyển sang Tĩnh học, 4 hình chương cùng tỉ lệ
  (`--wpt`), thẻ thẳng hàng; Sơ đồ tính dời hình lên. Trị số biểu đồ Uốn 14 px. Bớt chữ in hoa.
- **Kiểm thử mới.** `tests/d6-tinh-toan.test.js` (ca A1–A7, ví dụ trọn vẹn), `tests/d6-bien.test.js` (dữ liệu biên),
  `tests/trinh-duyet/lo-dap-an.mjs`, `goi-y-trang-thai.mjs`, `giao-dien.mjs` (12 cỡ khung nhìn, tràn ngang, lỗi JS, chiều cao Làm bài).
- **Chờ giảng viên quyết.** Hướng nhìn của φ; có thêm thẻ cảnh báo hổ phách cho mọi bài chọn D tròn (xấp xỉ luôn nhỏ hơn π khoảng 0,6 %)
  hay chỉ khi kiểm tra lại; số liệu minh họa 10 × 20 cm, [σ] = 3 của ví dụ trọn vẹn.

## 17. D7: trình bày bằng LaTeX toàn bộ đề, lời giải, kết quả (nhánh `claude/web-tham-my-ygzx7y-de-latex`, 20/12/2026; đã lên main qua PR #56, main cc17894)

Yêu cầu của giảng viên (20/12, 16:10): "bài tập, ra đề cũng phải trình bày bằng latex", "trình bày cho đẹp và cuốn hút hơn, thày bằng latex hết",
kèm ảnh: lời giải phản lực, ô chọn dạng mặt cắt, khung công thức W_x ≥ |M_x|max/[σ], khung kết quả kiểm tra bền.

- `js/ky-hieu.js` bước 3 (`mergeRuns`): gộp cụm công thức trong câu chữ thành một khối KaTeX; chạy khi trang mở và mỗi khi JS ghi nội dung mới.
  Không sửa chuỗi đề, lời giải trong các module: số liệu, đáp án, cách làm tròn giữ nguyên từng ký tự (chữ gốc ở `data-sym`).
- `js/chon-dep.js` (mới, nạp sau ky-hieu trên 4 trang chương): ô chọn có công thức hiện danh sách tự vẽ bằng LaTeX; bàn phím ↑ ↓ Home End Enter Esc;
  ô `<select>` gốc giữ nguyên dưới nút, đặt `.value`/`selectedIndex` hoặc phát `change` đều cập nhật nút.
- `css/theme.css`: `.math-run`, `.tsel*`. `js/khung.js`, `js/main.js`: tên bài, tên hình lấy chữ gốc qua `window.chuDoc`.
- Kiểm thử: `tests/trinh-duyet/goi-y-trang-thai.mjs` đọc gợi ý bằng chữ gốc (trước đọc innerText, nay KaTeX nhân đôi chữ).
- Quy ước chi tiết: docs/05 mục ký hiệu (D7).

## 18. Rà soát 23/12/2026 và hiệu chỉnh D7 trước phản biện (lên main 23/12 qua PR #57, main 9622c5f; bản cũ cc17894 ở nhánh `claude/web-tham-my-ygzx7y-sao-luu-d7`)

Hai bản yêu cầu của giảng viên ngày 23/12/2026: "Hoàn thiện website — tự kiểm tra, tự sửa đến khi đạt" (11:54) và
"Nhiệm vụ D7 – hiệu chỉnh trước phản biện và phát hành" (12:12; không merge, không phát hành, không đổi quyền truy cập). Việc 6 (trang Giới thiệu, 404) giảng viên bỏ.

- Giao diện: Lộ trình Tĩnh học thành nút; phần chưa tới của Lộ trình (Tĩnh học, Uốn) mờ đi, bấm thì báo "Em làm xong bước … trước";
  hình Xoắn "Hướng dẫn vẽ M_z" không lòi khỏi thẻ; bỏ liên kết 18 px trong Tra cứu; nút Phóng to của hình bài tập lên hàng riêng (trước đè P₂ trên 14 hình Uốn).
- Chấm và hiển thị chọn kích thước, quy tắc ghi số, câu "Hai kết quả là một", ô điền sẵn: xem docs/05 mục D.4.
- Lời ghi về giáo trình trên trang đổi sang câu trung tính; danh sách khác biệt ở `docs/06_KHAC_BIET_VOI_GIAO_TRINH.md`.
- Gợi ý câu khởi động Uốn không lộ "15 + 5"; "Cách sửa từng bước" ở Làm bài hiện thêm một bước mỗi lần kiểm tra còn sai.
- Ví dụ trọn vẹn Uốn bước 5–7: W_x = 2000/3 ≈ 666,67 (giữ phân số đến hết), chọn D = 18,9 cm; so sánh 18,820721 / 18,936641 trong "Mở rộng".
- Xoắn Bài 11: ghi rõ mô hình khi mở trong công cụ (chiều dài giả định, ngàm D thay mômen 7 kN·m, d = 9,5 cm minh họa).
- Kiểm thử mới: `tests/doi-chieu-doc-lap.test.js` (giải độc lập 34 bài), `tests/hoi-quy-d7.test.js` (25 ca), `tests/trinh-duyet/ra-soat.mjs`
  (tiêu chí a–i, VII, VIII), `tests/chay-tat-ca.mjs` (một lệnh chạy tất cả, tự bật máy chủ tĩnh). Báo cáo: `docs/BAO_CAO_RA_SOAT.md`.
- Còn chờ giảng viên: hướng nhìn φ (Xoắn), dữ liệu ví dụ 10 × 20 cm, [σ] = 3 (Uốn), các "phát hiện mới" ở docs/06 mục 6.


## 19. Sửa 24/12/2026 (lên main 24/12 qua PR #58, main 5414039; bản cũ 9622c5f ở nhánh `claude/web-tham-my-ygzx7y-sao-luu-2312`)

Chi tiết, số đo và kiểm thử: `docs/BAO_CAO_RA_SOAT.md` mục K. Tóm tắt cho người làm tiếp:
- Nút khi chưa có kết quả ứng suất (`js/xoan.js` runCheck, runTwist, #mz-dz-load; `js/keo-nen.js` runCheck, runElong): nhắn
  "Hãy bấm Tính ứng suất trước (xem lại các ô báo đỏ)." và đưa con trỏ tới ô báo đỏ (focusBadSec). Sửa tiết diện thì ẩn cả khu
  Chọn kích thước · Tải cho phép (#mz-design). `js/khung.js` Lộ trình: nút "-go" báo lỗi (ô "-msg" cùng tên có lớp is-error) thì dừng chuỗi,
  nhắn cùng câu ở Lộ trình, đưa con trỏ tới ô aria-invalid; Uốn ô dữ kiện trống thì ghi lời nhắc dưới ô.
- Ô trả lời (`js/luyen-tap.js` parseInput): số kèm chữ đơn vị báo "Chỉ nhập số, không ghi đơn vị…".
- Màu dự phòng: sửa CSS xong thì chạy `node tools/mau-du-phong.mjs` (cần máy chủ tĩnh và Playwright). Công cụ gỡ dòng dự phòng cũ, tính lại màu
  và đặt sau mỗi quy tắc có color-mix một dòng `@supports not (color: color-mix(…)) { … }` kèm chú thích "dự phòng". Không sửa tay các dòng này.
  `tests/mau-du-phong.test.js` báo sai nếu quên chạy.
- Vẽ công thức khi hiện ra (`js/ky-hieu.js`): makeSym/makeRun kiểm cú pháp bằng katex.__parse rồi để ô chờ `.kh-wait` (data-kh-tex);
  paintVisible vẽ ô chờ không nằm trong `[hidden]` hay `<details>` đang đóng; bộ theo dõi thuộc tính hidden/open vẽ khi phần đó hiện ra;
  IntersectionObserver vẽ phần hiện ra bằng lớp CSS; beforeprint vẽ hết. TeX của ký hiệu đã dựng lấy qua texIn() (ô chờ hoặc annotation).
  Thêm `?ve-ngay` vào địa chỉ để vẽ hết ngay như bản cũ (dùng so sánh). Khối đã dựng (`__kh`) chỉ dời chỗ thì không quét lại.
  `js/khung.js` gọi KyHieu.wake khi mở tab, chọn bài. `js/tikz-ve.js` typeset đọc cỡ chữ mọi nhãn trước rồi mới sửa.
- Kiểm thử mới: `tests/sua-24-12.test.js`, `tests/mau-du-phong.test.js`, `tests/trinh-duyet/nut-bao-loi.mjs`, `tests/trinh-duyet/mau-du-phong.mjs`,
  `tests/trinh-duyet/ve-khi-hien.mjs` (có đo tốc độ, CPU chậm 4 lần).

## 20. Sửa theo rà soát độc lập 24/12/2026 (lên main 24/12 qua PR #58, main 5414039)

Chi tiết từng việc, số trước → sau: `docs/BAO_CAO_RA_SOAT.md` mục L. Ghi chú kỹ thuật cho người sửa tiếp:
- `js/tikz-ve.js` `declutter(svg)`: chỉ chạy cho `svg.uon-svg`, `svg.beam-svg`; đo hộp bao thật của nhãn, nhãn đè (> 8 % nhãn nhỏ) hoặc lòi ngang thì dời
  bằng transform (lớp `tz-moved`, có nền trắng mờ ở `css/khung.css`); thứ tự giữ chỗ: tên biểu đồ, tên điểm, phản lực, tải, kích thước, trị số;
  nới viewBox theo chiều cao. Hình ẩn thì dời khi hiện ra (IntersectionObserver). Tĩnh học: nhãn góc, nhãn tải đưa lên lớp trên cùng.
- `css/khung.css` (A1): con của `.solution` có `min-width: 0`, `.eq-num`/KaTeX trong lời giải được xuống dòng, mỗi `li` phương trình cuộn ngang riêng.
- Làm tròn: mọi hàm in số dùng `rAbs(x, k)` (làm tròn trị tuyệt đối rồi gắn dấu). `fmt3` (Xoắn) không ghi số 0 thừa.
- `js/ky-hieu.js`: ô `td` chỉ chứa một số cũng viết KaTeX (mỗi bảng một kiểu chữ số); "N/m²", "N·m", "10⁷ N/m²" là đơn vị; chữ đọc được của công thức
  trong phần lý thuyết lấy từ `data-doc` (do `js/cong-thuc.js` giữ chữ gốc), không dùng mã LaTeX.
- Thành phần lực xiên ghi "P₁ cos 45°" (có khoảng trắng) để cả phương trình là một công thức.
- `js/keo-nen.js` `drawFigure`: hình hẹp đặt `min-width` = viewBox × 11/14 để chữ ≥ 11 px, khung hình cuộn ngang.
- `tools/mau-du-phong.mjs`: sinh cả dòng màu thường ngay trước mỗi dòng color-mix (chú thích "màu thường trước color-mix") và khối `@supports`
  ngay sau quy tắc (chú thích "dự phòng"). Chạy lại sau mỗi lần sửa CSS; chạy hai lần cho cùng kết quả.
- Kiểm thử mới: `tests/lam-tron-doi-xung.test.js`, `tests/de-xoan.test.js`, `tests/kiem-tra-c.test.js`, `tests/trinh-duyet/` `tinh-tran.mjs`, `nhan-hinh.mjs`,
  `dau-ngan.mjs`, `luc-xien.mjs`, `cach-ghi-so.mjs`, `don-vi.mjs`, `chu-hinh-nz.mjs`, `chu-doc.mjs`. Muốn thấy bản cũ sai: chạy kiểm thử trình duyệt với địa chỉ
  của một máy chủ đặt ở bản main 9622c5f (vd. `git worktree add /tmp/rsmain 9622c5f`), kiểm thử Node thì chép tệp kiểm thử sang thư mục đó.
