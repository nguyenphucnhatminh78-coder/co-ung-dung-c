# 05 — QUY ƯỚC TRIỂN KHAI WEBSITE CƠ ỨNG DỤNG C

> Đây là các quy ước triển khai website do giảng viên lựa chọn.
> Đây KHÔNG phải nội dung trích nguyên văn từ giáo trình.
> Khi có xung đột với các file 01–04, phải báo lại giảng viên,
> không tự quyết định.

Các quy ước dưới đây được giảng viên xác nhận ngày 02/10/2026.
Nguồn chuyên môn vẫn là các file `01_TINH_HOC.md`, `02_KEO_NEN.md`, `03_XOAN.md`, `04_UON_NGANG_PHANG.md`.

## A. Ký hiệu giao diện

- Phương trình cân bằng viết theo giáo trình (Chương 1, 4): `ΣX = 0`, `ΣY = 0`, `Σm_A = 0` (mômen lấy tại điểm A; hiển thị Σm<sub>A</sub>).
  Không dùng `ΣF_x`, `ΣF_y`, `ΣM_A`. (Giảng viên yêu cầu ngày 18/12/2026, mục A2.)
- Phản lực của dầm có A là gối cố định, B là gối di động: `X_A`, `Y_A`, `Y_B`.
  Phản lực gối di động ghi `Y` (giảng viên chọn, thay cho `N` của giáo trình) ở cả Tĩnh học và Uốn.
- Không dùng `Ax`, `Ay`, `By`.
- Ký hiệu hiển thị bằng chỉ số dưới (X_A → X<sub>A</sub>); không hiển thị dấu gạch dưới cho sinh viên.
- Ký hiệu đại lượng trong chữ thường của trang hiện bằng KaTeX, chữ nghiêng, không in đậm (mục B1, 18/12/2026).
  Trong HTML vẫn viết `N<sub>z</sub>`, `σ`, `ΣX`, `ΔL`, `|M<sub>x</sub>|<sub>max</sub>`, `[σ]<sub>k</sub>`, `G·J<sub>ρ</sub>`;
  `js/ky-hieu.js` (nạp cuối mỗi trang) đổi thành `<span class="sym" data-sym="...">` khi trang mở và khi công cụ ghi kết quả mới.
  - Được đổi: chữ cái có chỉ số dưới, chữ Hy Lạp đứng riêng, `ΣX`/`ΔL`, `[σ]`, giá trị tuyệt đối `|…|<sub>max</sub>`.
    Chữ cái Latinh đứng riêng (G, E, F, q, D, …) đổi trong ô "Ký hiệu cần nhớ" và khi đứng sát dấu phép tính
    (`F = …`, `E·A`, `P/F`); ngoài các chỗ đó giữ nguyên vì trùng với đơn vị (m, N, g), tên điểm, đáp án A/B/C.
  - Không đổi: công thức đã có `data-tex`, chữ trong hình SVG, ô nhập, mã, phần tử có class `no-tex`.
  - Số, đơn vị, dấu và cách làm tròn không đổi; chỉ đổi cách hiện ký hiệu.
- D7 (20/12/2026, giảng viên yêu cầu "latex hết"): đề bài tập, lời giải, kết quả công cụ, nhãn ô nhập và ô chọn
  trình bày công thức bằng LaTeX liền một khối (bước 3 của `js/ky-hieu.js`), không còn lẫn chữ thường giữa công thức.
  - Một cụm là dãy liền nhau gồm số (dấu phẩy thập phân giữ nguyên `549,36`), ký hiệu, đơn vị và dấu
    `= ≈ ≤ ≥ < > ⇒ ⇔ → + − × · / ± ( ) [ ] | ° ² ³ ⁴ √ ∛`, ví dụ `ΣY = 0: − P₁ − P₂ + Y_A = 0 ⇒ Y_A = 33 kN`,
    `q = 56·9,81 = 549,36 N/m`, `b × h`, `W_x ≈ 0,1D³(1 − η⁴)`, `F·cos α`.
  - Đơn vị viết chữ đứng (`\mathrm{kN/cm^2}`, `kN·m`, `độ/m`); ký hiệu, tên điểm (A, AB…) chữ nghiêng như giáo trình.
  - Dấu = hoặc + đứng giữa câu chữ ("Q_y = tổng đại số…", "M_x cuối đoạn = M_x đầu đoạn + diện tích Q_y"),
    "(+)", "(−)", số có dấu "+10" cũng viết LaTeX.
  - Giữ chữ thường: số đứng riêng trong câu (Bước 1, Hình 6.18a, 3 chữ số, Bài 1b), ý câu hỏi "a.", "b)",
    phương án "A." đầu dòng, tên môn "Cơ ứng dụng C", chữ trong hình SVG.
  - Phần in đậm toàn công thức giữ đậm (`\boldsymbol`); dòng kết luận in đậm cả dòng (σmax = … > [σ] = …) công thức cũng đậm.
  - Chữ gốc giữ trong `data-sym` và chữ đọc được cho trình đọc màn hình (KaTeX `aria-hidden`); lấy chữ gốc bằng `window.chuDoc(el)`.
  - Ô chọn có công thức trong các lựa chọn (dạng mặt cắt b × h, loại tải P (kN), liên kết A/B…) hiện nút và danh sách tự vẽ
    (`js/chon-dep.js`); ô `<select>` gốc vẫn ở trang (trong suốt), mã và kiểm thử dùng như cũ. Ô chọn chỉ có chữ giữ nguyên.
- Chữ trong hình không nhỏ hơn 12 px khi xem trên điện thoại rộng 390 px (mục B1, 18/12/2026).
  - Hình TikZ (`hinh/*.svg`, nguồn `web-figs-src`): mọi chữ dùng `\small` (9 pt, bằng 12 px ở cỡ gốc), không dùng `\footnotesize`, `\scriptsize`.
  - Màn hình ≤ 600 px: hình trong thẻ quy tắc và hình của công cụ tràn sát mép thẻ để không bị thu nhỏ.
  - Công cụ Kéo – nén: khi hình hẹp hơn 480 đơn vị, chữ nhỏ tăng 13 → 14 px; chế độ "Tôi tự vẽ" bỏ chỗ trống dành cho nhãn giá trị.
  - Trên máy tính, lưới 3 cột làm hình rộng thu còn khoảng 10 px; sẽ xem lại khi làm thẻ đồng đều (B3).
- Mômen phản lực tại ngàm A ký hiệu `m_A` (chữ m thường, như giáo trình: `m_B`, `m_D`).
  - Khi giải thích bằng lời, gọi là: "mômen phản lực tại ngàm A".
  - Nếu ngàm ở vị trí khác thì ký hiệu phải đổi theo vị trí tương ứng.
- Tên hình: hình dầm với gối/ngàm và tải gọi là **sơ đồ tĩnh** (giáo trình Ch.6: "vẽ sơ đồ tĩnh").
  Hình sau khi bỏ liên kết, thay bằng phản lực gọi là **sơ đồ tĩnh sau khi giải phóng liên kết**
  (giáo trình Ch.1: vật khảo sát khi đó "xem như là vật tự do"; câu này giữ ở phần lý thuyết). Không dùng "sơ đồ dầm", "sơ đồ vật tự do".
  Kéo – nén và Xoắn giữ "sơ đồ thanh", "sơ đồ trục".
- Lời giải phản lực ở Tĩnh học và Uốn: mỗi số hạng của phương trình mômen có giải thích dấu
  (cánh tay đòn, chiều lực, nằm bên nào → làm dầm quay chiều nào → dấu), mômen tập trung cộng thẳng, q thay bằng hợp lực ở giữa đoạn.
  Có bước kiểm tra bằng một phương trình chưa dùng để giải (gối: ΣY = 0; ngàm: Σm tại đầu kia), thay số đầy đủ.
  Nếu tổng các số đã làm tròn khác 0 một chút thì ghi "≈ 0" và nói rõ do làm tròn.

## B. Kéo – nén

- Phiên bản đầu chỉ hỗ trợ thanh có một đầu tự do và một đầu ngàm.
- Vẽ `N_z` từ đầu tự do đến ngàm.
- Người dùng chọn rõ tải tập trung: Kéo (+) hoặc Nén (−).
- Với tải phân bố `q`, người dùng cũng chọn dấu (+)/(−).
- Không tự suy luận dấu tải ngoài các dữ liệu người dùng nhập.
- Ô "Nhìn hình, chọn dấu" (dưới hộp "Dấu cần nhớ"): hai câu, mỗi câu hai hình thanh đứng (`hinh/kn-23.svg` kéo, `hinh/kn-24.svg` nén, ngàm ở trên).
  Bấm sai thì giải thích theo chiều mũi tên so với ngàm; bấm đúng câu 1 thì mở câu 2. Mã dùng chung: `initSignPick` trong `js/main.js`.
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
- Ô `F` ban đầu điền sẵn **2 cm²** và ô `[σ]` điền sẵn **16 kN/cm²** (số dùng trong phần lớn bài tập giáo trình mục 7.3), để sinh viên bấm tính được ngay; ghi chú dưới ô nhắc sửa lại khi đề cho số khác.
- Ô phụ **"Tính F từ d"**: thanh tròn đặc `F = π·d²/4`, giữ 4 chữ số thập phân như giáo trình (`d = 2 cm → F = 3,1416 cm²`, `d = 5 cm → 19,635 cm²`), rồi điền vào ô `F`.

### B.3. Điều kiện bền — kiểm tra bền (phiên bản hiện tại)

Đây là quy ước triển khai website do giảng viên xác nhận ngày 03/10/2026, không phải đoạn trích nguyên văn từ giáo trình.
Công thức lấy từ `02_KEO_NEN.md`, mục 7.

- Phiên bản hiện tại chỉ làm dạng 1: **kiểm tra bền**.
  Chưa làm: xác định diện tích mặt cắt, xác định tải trọng cho phép.
- Ký hiệu dùng thống nhất trên website: `|σ_z|_max ≤ [σ]`.
  Không viết `σ_max ≤ [σ]` (bỏ dấu trị tuyệt đối), vì thanh có thể có cả đoạn kéo và đoạn nén.
- Giải thích cho sinh viên:
  - `σ_z > 0`: kéo; `σ_z < 0`: nén;
  - khi kiểm tra bền, dùng trị tuyệt đối `|σ_z|`;
  - lấy giá trị lớn nhất `|σ_z|_max` để so với `[σ]`.
- Dữ liệu nhập thêm: "Ứng suất cho phép [σ] (kN/cm²)", điều kiện `[σ] > 0`.
  Không có hệ số an toàn, giới hạn chảy; không dùng MPa, N/mm², mm².
- Đơn vị: `N_z` (kN), `F` (cm²), `σ_z` (kN/cm²), `[σ]` (kN/cm²).
- Câu kết luận:
  - `|σ_z|_max ≤ [σ]`: "Thanh thỏa điều kiện bền."
  - `|σ_z|_max > [σ]`: "Thanh không thỏa điều kiện bền."
  - Trường hợp bằng nhau vẫn thỏa điều kiện bền.
- Phép so sánh dùng giá trị tính đầy đủ, không dùng số đã làm tròn để hiển thị. Không dùng dung sai kỹ thuật; chỉ bỏ sai số biểu diễn số thực của máy (tương đối 10⁻¹², hàm `leqLimit`).
  Nếu hai số làm tròn ra giống nhau nhưng thực tế khác nhau, website hiển thị thêm chữ số để thấy rõ khác biệt.
- Cách trình bày: giữ nguyên bảng ứng suất (không thêm cột so sánh từng đoạn).
  Sau bảng là khu vực "Kiểm tra bền" ghi: đoạn nguy hiểm, `|σ_z|_max`, `[σ]`, phép so sánh bằng `≤` hoặc `>`, kết luận.
- "Hướng dẫn tôi kiểm tra bền" gồm 4 bước:
  1. Tính `σ_z = N_z/F` cho từng đoạn.
  2. Lấy trị tuyệt đối `|σ_z|` và tìm giá trị lớn nhất.
  3. So sánh `|σ_z|_max` với `[σ]`.
  4. Kết luận thanh thỏa hoặc không thỏa điều kiện bền.

### B.4. Biến dạng dọc ΔL, biến dạng tương đối ε, định luật Hooke (phiên bản hiện tại)

Quy ước triển khai website; giảng viên giao Claude tự hoàn thiện ngày 15/12/2026.
Nguồn: Giáo trình 2025 mục 7.1.3.2–7.1.3.3 (cũng có trong `02_KEO_NEN.md` mục 6).

- `ΔL = Σ S_Nzi/(E·Fi)`; website chỉ có lực tập trung nên trên mỗi đoạn `Nz` không đổi: `ΔLi = Nzi·Li/(E·Fi)`; giữ dấu `Nz`.
- Đơn vị: `Nz` (kN), `Li` (m đổi sang cm), `E` (kN/cm²), `F` (cm²) → `ΔL` (cm). `E` điền sẵn 20000 kN/cm² (ví dụ thép của giáo trình `E = 2·10⁴`).
- `ε = ΔL/L` (L toàn thanh, cm). Bước 4 của hướng dẫn kiểm tra định luật Hooke trên từng đoạn: `E·ε = σz`.
- Câu kết luận theo giáo trình: "Thanh AD bị giãn ra một đoạn …" (ΔL > 0) / "bị co ngắn lại một đoạn …" (ΔL < 0).
- Số hiển thị 4 chữ số có nghĩa (giống mục C.4). Hình minh họa giãn/co là hình phóng đại, ghi rõ "(phóng đại để dễ nhìn)".
- Nút ví dụ giáo trình: Ví dụ 5 (Hình 7.6, d = 5 cm → F = 19,635 cm²) và Ví dụ 4 (Hình 7.8, d = 20 mm → F = 3,1416 cm²).
- Chưa làm: tải phân bố q (Ví dụ 6, Hình 7.9), ứng suất cho phép từ hệ số an toàn, dạng 2 và 3 của điều kiện bền.

### B.5. Bài tập tự luyện (Kéo – nén và Xoắn, dùng chung `js/luyen-tap.js`)

Quy ước triển khai website; giảng viên giao Claude tự hoàn thiện ngày 15/12/2026.

- Đề lấy từ phần **Bài tập** của giáo trình: Kéo – nén mục 7.3 Bài 1–6 (Hình 7.15–7.21); Xoắn mục 8.3 Bài 2–9, 11.
  Chưa đưa vào: bài cần tĩnh học hệ thanh (Kéo – nén Bài 7–12), bài chỉ vẽ Mz không có đáp số (Xoắn Bài 1), Xoắn Bài 10 (đáp số giáo trình không đối chiếu được).
- Chiều lực/mômen đọc từ hình của giáo trình và **đã đối chiếu với đáp số** của giáo trình.
  Kéo – nén (từ A3, 18/12/2026): đề và hình đề **không ghi** "kéo/nén" hay "(+)/(−)" cạnh lực; sinh viên đọc dấu theo chiều mũi tên
  (ra xa ngàm là kéo (+), về phía ngàm là nén (−)). Mỗi bài có thêm câu chọn dấu từng lực ("Nhìn hình: lực P₁ tại A là") đặt trước câu N_z;
  chọn sai thì báo mũi tên hướng về đâu và vì sao. "Xem đáp số" ghi dấu từng lực.
  Xoắn (từ A3, 18/12/2026, giảng viên chọn "Mẹo mũi tên hướng lên"): đề và hình đề **không ghi** "(+)/(−)" cạnh mômen; sinh viên đọc dấu
  theo mũi tên ở mặt trước trục (hướng lên ↑ là (+), hướng xuống ↓ là (−)). Mỗi bài có thêm câu chọn dấu từng mômen
  ("Nhìn hình: mômen m₁ tại A là") đặt trước câu M_z; chọn sai thì báo mũi tên hướng về đâu. "Xem đáp số" ghi dấu từng mômen.
  Hình gốc vẽ thanh thẳng đứng hoặc ngàm bên trái được đặt lại theo mô hình website (đầu tự do bên trái, ngàm bên phải).
- Đáp án chính theo công thức của giáo trình (0,1D⁴, 0,2D³, 0,1D³, xem C.6, D.3); giá trị chính xác có π là đáp án thay thế.
  Nhập sai dấu thì báo "Sai dấu". Cách chấm số từ 19/12/2026 (xem F, mục C1).
- Mỗi bài có: "Kiểm tra đáp án" (✔/✘ từng câu, điểm), "Mở đề trong công cụ" (nạp đề vào phần Tự tạo bài toán), "Xem đáp số"
  (lời giải của website + đáp số giáo trình).
- Lỗi in của giáo trình: Xoắn Bài 7 in "φAD = 0024 rad", tính lại ≈ 0,024 rad.

## C. Xoắn

- Người dùng chọn chiều mômen:
  - ↺ Ngược chiều kim đồng hồ (+)
  - ↻ Cùng chiều kim đồng hồ (−)
- Đây là dấu theo quy ước nhìn mặt cắt của `03_XOAN.md`.
- `M_z > 0` vẽ trên đường chuẩn.
- `M_z < 0` vẽ dưới đường chuẩn.
- Mômen dương tạo bước nhảy lên.
- Mômen âm tạo bước nhảy xuống.

### C.1. Mômen xoắn nội lực `M_z` và biểu đồ `M_z` — phiên bản hiện tại

Đây là quy ước triển khai website do giảng viên xác nhận ngày 03/10/2026, không phải đoạn trích nguyên văn từ giáo trình.
`03_XOAN.md` không quy định kiểu liên kết của trục; các mục dưới đây là lựa chọn của website.

- Mô hình trục: **đầu trái tự do – đầu phải ngàm**. Vẽ và xử lý từ trái sang phải.
  Đây là quy ước triển khai website, **không phải mô hình của Hình 8.7, 8.8** trong giáo trình (các hình đó là trục cân bằng, có gối đỡ).
- Tại ngàm có mômen phản lực cân bằng tổng các mômen ngoài, nên biểu đồ `M_z` trở về trục ở cuối thanh.
  - Sinh viên không cần nhập mômen phản lực tại ngàm; website tự suy ra để kiểm tra cân bằng.
  - Trên giao diện gọi bằng chữ "mômen phản lực tại ngàm", không dùng ký hiệu riêng như ký hiệu của giáo trình.
- Không bắt buộc tổng các mômen người dùng nhập bằng 0.
- Dấu tính toán chỉ lấy từ lựa chọn "(+) dương, mũi tên ↑" / "(−) âm, mũi tên ↓" trong ô nhập.
  - Ô nhập không dùng cách gọi "ngược/cùng chiều kim đồng hồ" (thay cho cách gọi ở mục C), vì hình trục là hình phối cảnh
    và cách gọi theo chiều kim đồng hồ có thể phụ thuộc hướng nhìn.
  - Tiêu đề mỗi tải trong ô nhập: "Mômen ngoài m₁", "Mômen ngoài m₂", … để phân biệt mômen ngoại lực với nội lực `M_z`.
  - **Mẹo đọc hình của website** (giảng viên chọn ngày 18/12/2026, A3): mũi tên mômen ở **mặt trước trục** hướng lên ↑ là (+),
    hướng xuống ↓ là (−). Đây là mẹo riêng của website, khớp với cách vẽ ở dưới (mômen (+) có đầu mũi tên ở đầu trên của cung),
    **không phải câu chữ của giáo trình**; quy ước dấu `M_z` của giáo trình (nhìn mặt cắt, mục C) giữ nguyên.
  - Trên trang: thêm dòng mẹo vào khung "Dấu cần nhớ ở bài này"; khung "Nhìn hình, chọn dấu" hai câu (hình `x-24` mũi tên ↑, `x-25` mũi tên ↓),
    cùng kiểu với Kéo – nén; ghi chú ô nhập: "Nhìn hình đề: mũi tên mômen ở mặt trước trục hướng lên ↑ chọn (+), hướng xuống ↓ chọn (−).
    Nếu đề đã ghi dấu thì chọn theo đề." Bước hướng dẫn ghi "mũi tên ở mặt trước trục hướng lên ↑, chọn (+)".
  - Hình đề bài tập tự luyện không ghi (+)/(−) cạnh nhãn mômen (mục B.5); hình của công cụ vẫn ghi để sinh viên đối chiếu.
  - Không thêm quy ước "nhìn từ đầu trái" hoặc "nhìn từ đầu phải".
- Cách vẽ trên hình tham chiếu Hình 8.5, 8.6, 8.7b, 8.8b của *Giáo trình Cơ học ứng dụng* 2025 (Chương 8):
  - trục vẽ bằng hai nét song song, có đường tâm nét chấm gạch, chấm nhỏ tại các điểm A, B, C…; tên điểm ở phía dưới (8.7b, 8.8b);
  - mômen xoắn ngoại lực vẽ bằng một **cung cong nhìn nghiêng quanh mặt cắt**: đường gióng thẳng đứng phía trên, đoạn xiên chéo xuống từ điểm trên trục, cung nối hai đầu, có đầu mũi tên;
  - mômen (+): đầu mũi tên ở đầu phía trên của cung (vẽ từ trái sang phải, bước nhảy lên); mômen (−): đầu mũi tên ở đầu phía dưới (bước nhảy xuống);
  - cung mặc định nằm bên phải điểm đặt (8.7b, 8.8b); khi các mômen gần nhau, cung được phép xen kẽ sang trái (8.5) và thu nhỏ vừa phải;
  - nhiều mômen tại cùng một vị trí (hoặc rất gần nhau): vẽ các cung lồng nhau tại cùng mặt cắt, bán kính tăng dần; nhãn xếp tầng; không tạo thêm điểm A, B, C;
  - nhãn ghi gần cung, ví dụ "m₁ = 20 kN·m (+)"; chữ (+)/(−) chỉ là thông tin bổ sung, cung mômen là hình cơ học chính;
  - không dùng ký hiệu chữ ↺/↻ thay cho hình mômen;
  - thẻ "Quy ước dấu" vẽ theo tinh thần Hình 8.6 (hai phần trục, mặt cắt ngang, trục x, y, z, cung mômen trên mặt cắt).
- Đơn vị của phiên bản này: `L` (m), mômen ngoài (kN·m), `M_z` (kN·m).
  Đơn vị của D, d, `Jρ`, `Wo`, τ: xem mục C.2. Đơn vị của G, φ, θ: xem mục C.4.
- Dữ liệu nhập: chiều dài trục L và các mômen ngoài (vị trí x, trị số > 0, chiều (+)/(−)).
  - Phạm vi hỗ trợ của phiên bản hiện tại: `0 ≤ x < L` (x đo từ đầu trái).
  - Tối đa 6 mômen: đây là giới hạn giao diện.
  - Cho phép hai mômen rất gần nhau và nhiều mômen tại cùng một vị trí; bước nhảy tại đó bằng tổng đại số các mômen.
- Mômen xoắn ngoại lực ký hiệu `m₁, m₂, m₃, …` (chữ m thường, đánh số; không dùng `m_A`, `m_B` vì có thể có nhiều mômen tại cùng một vị trí).
  Mômen xoắn nội lực luôn ký hiệu `M_z` (không dùng `T`, `T_z`). Ký hiệu này theo Hình 8.5 của giáo trình.
- Tên điểm `A, B, C, D, …` từ trái sang phải; các đoạn `AB, BC, CD, …` (không dùng "Đoạn 1", "Đoạn 2").
  Tên thống nhất ở hình trục, biểu đồ, bảng kết quả, hướng dẫn, chế độ tự vẽ và chẩn đoán.
- Lý thuyết trên trang: không tự viết định nghĩa "xoắn thuần túy" vì `03_XOAN.md` chưa cung cấp định nghĩa này.

### C.2. Đặc trưng tiết diện Jρ, Wo và ứng suất tiếp τ — phiên bản hiện tại

Đây là quy ước triển khai website do giảng viên xác nhận ngày 04/10/2026, không phải đoạn trích nguyên văn từ giáo trình.
Nguồn công thức: `03_XOAN_REFERENCE_GIAO_TRINH.md` (bản trích yếu Chương 8, mục 8.2 do giảng viên cung cấp).

- Phạm vi: `Jρ`, `Wo`, `τρ` (chỉ để giải thích phân bố), `τmax`; tròn đặc, tròn rỗng, trục thay đổi tiết diện; đoạn có `τmax` lớn nhất.
  Điều kiện bền `[τ]`: xem mục C.3. Góc xoắn, `G`, điều kiện cứng: xem mục C.4. Chưa cho sinh viên nhập `ρ`.
- Ký hiệu hiển thị: `Jρ` và `Wo` (chữ o thường, không phải số 0). Không hiển thị `Jo` xen kẽ trong giao diện.
- Đơn vị: `D, d` (cm), `Jρ` (cm⁴), `Wo` (cm³), `Mz` (kN·m), `τ` (kN/cm²).
  Khi tính ứng suất đổi `1 kN·m = 100 kN·cm` rồi mới dùng `τmax = |Mz| / Wo`.
- Engine dùng công thức chính xác có π: `Jρ = πD⁴/32 × (1 − η⁴)`, `Wo = πD³/16 × (1 − η⁴)` (η = d/D; tròn đặc η = 0).
  Engine không làm tròn trung gian.
- Công thức gần đúng của giáo trình `0,1D⁴` và `0,2D³` (nhân `(1 − η⁴)` với tròn rỗng) chỉ hiển thị trong thẻ lý thuyết và bước giải,
  kèm ghi chú: giáo trình dùng dạng gần đúng để tính nhanh nên đáp số tính tay có thể chênh nhẹ so với giá trị chính xác của website.
  Không đưa giá trị gần đúng thành cột riêng trong bảng.
- `Jρ`, `Wo`, `τ` hiển thị 3 chữ số thập phân.
- Mỗi đoạn được chọn tròn đặc hoặc tròn rỗng. Đây là **quy ước mở rộng của website**; không được nói rằng giáo trình có ví dụ trục bậc đặc – rỗng.
- Trục thay đổi tiết diện:
  - `Mz` không đổi tại điểm chỉ đổi tiết diện (không có bước nhảy, không có nét đứng giả trên biểu đồ `Mz`);
  - điểm đổi tiết diện là ranh giới đoạn; mỗi đoạn dùng tiết diện của đoạn đó để tính `Jρ`, `Wo`, `τmax`;
  - điểm mômen và điểm đổi tiết diện cùng vị trí x gộp thành **một** điểm A, B, C…; cho phép điểm đổi tiết diện trùng vị trí mômen;
    chỉ cấm hai điểm đổi tiết diện riêng biệt trùng x; tối đa 6 điểm đổi tiết diện (giới hạn giao diện);
  - trên hình, trục bậc thể hiện thay đổi bề dày tại vị trí đổi tiết diện, theo tinh thần Hình 8.16–8.17 của giáo trình, chỉ mang tính sơ đồ
    (không theo tỷ lệ tuyệt đối với D); đoạn rỗng phân biệt bằng nhãn và mặt cắt nhỏ, chưa vẽ hình dọc trục rỗng.
- Câu kết luận: "Đoạn có τmax lớn nhất trong bài toán hiện tại: …". Phần tính τ không dùng chữ "đoạn nguy hiểm";
  chữ này chỉ dùng trong khu "Kiểm tra bền" (mục C.3).

### C.3. Điều kiện bền khi xoắn — kiểm tra bền `[τ]` (phiên bản hiện tại)

Đây là quy ước triển khai website do giảng viên giao Claude lựa chọn ngày 15/12/2026, không phải đoạn trích nguyên văn từ giáo trình.
Nguồn công thức: Giáo trình 2025, mục 8.3.1.1, chép trong `03_XOAN_REFERENCE_GIAO_TRINH.md` mục 8–10.

- Phiên bản hiện tại chỉ làm dạng **kiểm tra bền**: `τmax = |Mz| / Wo ≤ [τ]`.
  Chưa làm: xác định tải trọng cho phép, chọn kích thước mặt cắt (thẻ lý thuyết có nêu công thức của giáo trình).
- Dữ liệu nhập thêm: "Ứng suất tiếp cho phép [τ] (kN/cm²)", điều kiện `[τ] > 0`. Không dùng MPa, N/mm².
- `τmax` của trục là giá trị lớn nhất trong các `τmax` từng đoạn (lấy từ `computeTau`, công thức chính xác có π).
  Đoạn có `τmax` lớn nhất gọi là **đoạn nguy hiểm** (như Kéo – nén mục B.3), tô đỏ trên hình và trong bảng.
- Câu kết luận (theo giáo trình "Vậy trục … thỏa điều kiện bền"):
  - `τmax ≤ [τ]`: "Trục thỏa điều kiện bền."
  - `τmax > [τ]`: "Trục không thỏa điều kiện bền."
  - Trường hợp bằng nhau vẫn thỏa điều kiện bền.
- Phép so sánh dùng giá trị tính đầy đủ, không dùng số đã làm tròn, không dùng dung sai kỹ thuật (chỉ bỏ sai số biểu diễn số thực, `leqLimit`);
  nếu hai số làm tròn ra giống nhau nhưng thực tế khác nhau thì hiển thị thêm chữ số.
- **Tính chính xác và tính gần đúng:** website kết luận theo giá trị chính xác có π. Nếu kết luận tính theo dạng gần đúng của giáo trình
  (`Wo ≈ 0,2D³(1 − η⁴)`) khác kết luận chính xác (ví dụ Ví dụ 8 của giáo trình: 11,85 ≤ 12 nhưng chính xác 12,072 > 12),
  khu kết quả hiện ghi chú màu vàng nêu cả hai kết quả. Bước 3 của hướng dẫn luôn nêu kết quả tính tay theo dạng gần đúng.
- Cách trình bày: sau bảng τ là khu "Kiểm tra bền": kết luận (biểu tượng ✔/✘), đoạn nguy hiểm, `τmax`, `[τ]`, phép so sánh `≤`/`>`,
  thanh so sánh trực quan `τmax` và `[τ]` (chỉ minh họa, số liệu đã ghi bằng chữ).
- "Hướng dẫn tôi kiểm tra bền" gồm 4 bước: (1) lấy `τmax` từng đoạn; (2) tìm `τmax` lớn nhất (đoạn nguy hiểm); (3) so sánh với `[τ]`; (4) kết luận.
- Nút "Thử nhanh với ví dụ của giáo trình": Ví dụ 4, 6, 8, đổi về mô hình đầu trái tự do – đầu phải ngàm của website
  (mômen ở đầu phải là mômen phản lực, website tự suy ra). Bấm nút thì dữ liệu đang nhập được thay bằng đề của ví dụ.
  Từ PR #8 có thêm Ví dụ 9 (tròn rỗng); Ví dụ 6, 8, 9 tự tính luôn góc xoắn, Ví dụ 8 tự kiểm tra cứng.

### C.4. Góc xoắn φ, góc xoắn tỷ đối θ và kiểm tra cứng `[θ]` (phiên bản hiện tại)

Đây là quy ước triển khai website; giảng viên giao Claude lựa chọn và quyết định cách ghi chiều quay ngày 15/12/2026.
Nguồn công thức: Giáo trình 2025, mục 8.1.3.2 và 8.3.1.2, chép trong `03_XOAN_REFERENCE_GIAO_TRINH.md` mục 8–10.

- Công thức: `φ = Mz·l / (G·Jρ)` (rad) cho từng đoạn; trục nhiều đoạn cộng φ các đoạn, **giữ dấu Mz**, mỗi đoạn dùng `Jρ` của đoạn đó.
  `θ = Mz / (G·Jρ)`; kiểm tra cứng `θmax = |Mz| / (G·Jρ) ≤ [θ]`.
- Đơn vị: `Mz` (kN·cm), `l` (cm), `G` (kN/cm²), `Jρ` (cm⁴) → `φ` (rad, kèm độ = ×180/π); `θ` hiển thị cả rad/m (= rad/cm × 100) và độ/m.
- `G` do sinh viên nhập, điền sẵn 8000 kN/cm² (các ví dụ giáo trình dùng `G = 8·10³`). `G > 0`.
- `φ` toàn trục: `φA` = tổng φ các đoạn = góc xoắn của mặt cắt đầu tự do A so với ngàm.
- **Chiều quay (giảng viên chọn ghi chiều kim đồng hồ):** theo cách ghi của giáo trình ở Ví dụ 6, 7, 8:
  `φ > 0` → "theo chiều kim đồng hồ"; `φ < 0` → "ngược chiều kim đồng hồ"; `φ = 0` → "không xoay".
  Hình nhỏ cạnh kết quả có mũi tên cung (xanh lá: theo chiều KĐH; tím: ngược chiều KĐH) chỉ để minh họa câu chữ.
- Số rất nhỏ hiển thị 4 chữ số có nghĩa; `|x| < 0,001` viết dạng `a·10⁻ⁿ` (như giáo trình `−5,5·10⁻⁴ rad`).
- Kiểm tra cứng chỉ làm dạng **kiểm tra cứng**. `[θ] > 0`, sinh viên chọn đơn vị **rad/m** hoặc **độ/m** (giáo trình dùng cả hai);
  website đổi `θmax` về đơn vị của `[θ]` rồi so sánh. Bằng nhau vẫn thỏa; không dung sai kỹ thuật (chỉ bỏ sai số biểu diễn số thực, `leqLimit`); hai số gần nhau thì hiển thị thêm chữ số.
  Câu kết luận: "Trục thỏa điều kiện cứng." / "Trục không thỏa điều kiện cứng." Đoạn có `|θ|` lớn nhất ghi là "Đoạn có |θ| lớn nhất"
  (không gọi "đoạn nguy hiểm" để khỏi lẫn với điều kiện bền).
- Giữ công thức chính xác có π. Bước giải nêu thêm kết quả tính tay với `Jρ ≈ 0,1D⁴(1 − η⁴)`; nếu kết luận cứng theo dạng gần đúng khác
  kết luận chính xác thì hiện ghi chú vàng như mục C.3.
- Hướng dẫn: "Hướng dẫn tôi tính góc xoắn" 4 bước (đổi đơn vị; φ từng đoạn giữ dấu; cộng; đọc chiều và đổi độ);
  "Hướng dẫn tôi kiểm tra cứng" 4 bước (θ từng đoạn; |θ| lớn nhất; so sánh cùng đơn vị; kết luận).
- Chưa làm: dạng "tải trọng cho phép" và "chọn kích thước" theo điều kiện cứng; biểu đồ φ dọc trục.

### C.5. Đơn vị theo giáo trình, chọn kích thước, tải trọng cho phép (Xoắn, phiên bản hiện tại)

Yêu cầu của giảng viên ngày 15/12/2026 (trích giáo trình Ch. 8, tr. 103–111). Nguồn: Giáo trình 2025 mục 8.3.1.1–8.3.1.2.

- Chọn đơn vị như đề: mômen **kN·m hoặc N·m**; đường kính **cm hoặc mm**; [τ] và G **kN/cm², MPa (N/mm²) hoặc N/m²**; [θ] **rad/m hoặc độ/m**.
  Website đổi về kN, cm trước khi tính (1 kN·m = 1000 N·m; 1 cm = 10 mm; 1 kN/cm² = 10 MPa = 10⁷ N/m²); kết quả hiển thị theo kN, cm, kN/cm².
- [θ] điền sẵn **0,15 độ/m** (giá trị thường dùng theo giáo trình); G điền sẵn 8000 kN/cm².
- Khối "Chọn kích thước · Tải trọng cho phép" (dùng [τ], G, [θ] đã nhập):
  - chọn D theo bền: `Wo ≥ |Mz|max/[τ]` ⇒ `D ≥ ∛(16·Mz/(π(1 − η⁴)[τ]))`, kèm dạng giáo trình `∛(Mz/(0,2(1 − η⁴)[τ]))`;
  - chọn D theo cứng: `Jρ ≥ |Mz|max/(G·[θ])` ⇒ `D ≥ ⁴√(32·Mz/(πG(1 − η⁴)[θ]))`, kèm `⁴√(Mz/(0,1·G(1 − η⁴)[θ]))`; [θ] đổi sang rad/cm;
  - tròn rỗng nhập η = d/D; nhắc làm tròn lên; khi cần cả bền và cứng thì lấy D lớn hơn;
  - tải trọng cho phép từng đoạn: `[Mz] = [τ]·Wo` và `[Mz] = [θ]·G·Jρ` (kN·m), so với |Mz|.
- Góc xoắn của đầu tự do gọi là **góc xoắn tuyệt đối** tại mặt cắt A (giáo trình Ví dụ 6, 7; Ví dụ 8 gọi nhầm là "biến dạng dọc trục").
- Nút ví dụ giáo trình nhập đúng đơn vị của đề: Ví dụ 4 (N·m, mm, N/m²), Ví dụ 5 (N·m, chọn d), Ví dụ 7 (N·m; ngàm A của giáo trình ở bên trái
  nên website đặt đầu tự do C bên trái, tên điểm đổi ngược; không tự kiểm tra bền vì giáo trình không cho [τ]), Ví dụ 6, 8, 9.
- Công thức `m = 9,55·N/n` (công suất – tốc độ quay) chỉ ghi trong file tham chiếu, chưa làm công cụ vì giáo trình không nêu đơn vị.

### C.6. Cơ sở tính của Xoắn: theo công thức của giáo trình (thay thế các mục C.2–C.5 về π)

Giảng viên quyết định ngày 15/12/2026 ("Làm cả hai"): sinh viên làm bài thi theo công thức của giáo trình, nên website **tính và kết luận theo
`Jρ ≈ 0,1D⁴(1 − η⁴)`, `Wo ≈ 0,2D³(1 − η⁴)`** (mục 8.2.1, 8.3.1). Quy định này **thay thế** các câu "engine dùng công thức chính xác có π",
"kết luận dựa trên giá trị chính xác" ở mục C.2, C.3, C.4, C.5 (chỉ áp dụng cho module Xoắn).

- Bảng τ, kiểm tra bền, góc xoắn φ, θ, kiểm tra cứng, chọn kích thước, tải trọng cho phép, bài tập: giá trị chính theo giáo trình.
- Giá trị chính xác có π (`πD⁴/32`, `πD³/16`) chỉ ghi chú **"Tham khảo"** / "(chính xác có π: …)". Khi hai cách cho kết luận khác nhau
  (Ví dụ 8: 11,85 ≤ 12 thỏa; π: 12,072 > 12) thì kết luận theo giáo trình, ghi chú vàng nêu kết quả có π.
- Bài tập chấm theo giáo trình, vẫn chấp nhận đáp số có π.
- Đối chiếu: Ví dụ 3 τ = 11,57 (≈ 11,6) và 23,15; Ví dụ 4 τ = 1 kN/cm²; Ví dụ 5 d ≥ 1,82; Ví dụ 6 τ = 6 và 4,63, φA = −5,5·10⁻⁴ rad;
  Ví dụ 7 τ = 8,333, φC = 0,025 rad; Ví dụ 8 τ = 11,85 thỏa, θ ≈ 0,04 rad/m thỏa, φ = 0,028 rad; Ví dụ 9 D ≥ 11,3, d ≥ 6,78, φ = 0,017 rad — đều khớp giáo trình.
- Kéo – nén (F = πd²/4 là công thức đúng của giáo trình) và Uốn không thuộc quyết định này.
- Đối chiếu lại 18/12/2026 (B6, sau đợt sửa giao diện A1–B5): các hàm tính của Xoắn, Uốn, Kéo – nén giống hệt bản `main` 03c5a5d;
  đáp số mọi bài tập tự luyện không đổi (chỉ thêm câu chọn dấu ở A3 và dung sai d<sub>min</sub> chặt hơn ở PR #17). Bài 8 (Hình 8.27): lời giải
  ghi W<sub>o</sub> ≈ 0,2·0,8³ = 0,1024 cm³ (trước ghi 0,102, làm 6 × 0,102 ≠ 0,6144); đáp số 6,144 kN·mm không đổi.

### C.7. Công suất – tốc độ quay – mômen xoắn

- `m = 9,55·N/n` (giáo trình mục 8.3.1.1). Đơn vị do giảng viên xác nhận: N (kW), n (vòng/phút) → m (kN·m); tương đương 9550·N/n (N·m).
- Mục "Từ công suất ra mômen xoắn" trên trang Xoắn: nhập N, n → m (kN·m và N·m); nút "Thêm mômen này vào công cụ Xoắn" thêm một dòng mômen
  (theo đơn vị mômen đang chọn), sinh viên tự nhập vị trí x và dấu.

## D. Uốn

- `q` phải có dấu rõ ràng khi nhập.
- Không mặc định mọi tải hướng xuống là âm nếu chưa được quy định trong dữ liệu.
- `ΔQ_y` bằng diện tích đại số của `q`.
- Trên biểu đồ `M_x`: mômen tập trung cùng chiều kim đồng hồ là dương.
- Mômen dương tạo bước nhảy lên.
- Mômen âm tạo bước nhảy xuống.

### D.1. Phản lực, Qy, Mx và vẽ nhanh biểu đồ (phiên bản hiện tại)

Quy ước triển khai website; giảng viên giao Claude tự hoàn thiện ngày 15/12/2026.
Nguồn: Giáo trình 2025 Chương 6 mục 6.1.2 (Ví dụ 1–7, Hình 6.3–6.17); `04_UON_NGANG_PHANG.md` mục 2–6, 8, 9.

- Mô hình: dầm nằm ngang; **hai gối** (gối cố định + gối di động, vị trí bất kỳ, cho phép đầu thừa) hoặc **ngàm** ở đầu trái/phải.
  Tải: lực tập trung thẳng đứng (lên/xuống), mômen tập trung (cùng/ngược chiều KĐH), lực phân bố đều q (lên/xuống) trên một đoạn. Tối đa 6 tải.
  Chưa hỗ trợ: lực xiên, q thay đổi bậc nhất (chỉ nêu trong lý thuyết).
- Tên điểm A, B, C, … từ trái sang phải tại: hai đầu dầm, gối, điểm đặt tải, hai đầu đoạn q. Đoạn AB, BC, ….
- Phản lực: gối cố định `X`, `Y`; gối di động `Y` (giảng viên chọn, giáo trình ghi `N`); ngàm `X`, `Y`, `m` (ví dụ `X_A, Y_A, Y_C`; `X_D, Y_D, m_D`),
  hiển thị bằng chỉ số dưới. Giả định `Y` hướng lên, `m` ngàm ngược chiều KĐH; phương trình mômen lấy ngược chiều KĐH dương
  (như Ví dụ 1–7). Kết quả âm thì ghi "chiều thực hướng xuống, ngược chiều giả định" (như Tĩnh học).
  Gối hai đầu: ΣX = 0, Σm tại gối cố định = 0 (tìm Y gối di động), Σm tại gối di động = 0 (tìm Y gối cố định), kiểm tra ΣY = 0 có thay số.
  Ngàm: ΣX, ΣY, Σm tại ngàm; kiểm tra Σm tại đầu kia có thay số. Mỗi phương trình mômen có mục "Vì sao mỗi số hạng mang dấu này?" (xem mục A).
- **Quy tắc vẽ nhanh (đối chiếu Ví dụ 1–7):** vẽ trái → phải; tung độ dương ở trên; khởi đầu tại trục thì kết thúc tại trục.
  Qy: bước nhảy tại lực tập trung (kể cả phản lực), **theo chiều lực** (lên → nhảy lên); biến thiên trên đoạn = diện tích q.
  Mx: bước nhảy tại mômen tập trung, **cùng chiều KĐH mang dấu (+)** (nhảy lên); biến thiên trên đoạn = diện tích Qy.
  Đoạn có q mà Qy đổi dấu: đánh dấu điểm Qy = 0 (chấm cam), Mx cực trị (đường nét đứt, số màu cam).
- `|Mx|max` và vị trí ("mặt cắt nguy hiểm", chấm đỏ trên biểu đồ Mx).
- Ba chế độ: "Vẽ biểu đồ Qy, Mx" (phản lực từng phương trình, bảng từng đoạn với dạng đường), "Hướng dẫn tôi vẽ" (5 bước: nhìn sơ đồ → phản lực →
  Qy → Mx → Qy = 0 và cực trị; hình hiện dần), "Tôi tự làm" (nhập phản lực, Qy từng đoạn, Mx tại các điểm, |Mx|max; dùng `js/luyen-tap.js`).
- Nút ví dụ: **Bài mở đầu** (không có trong giáo trình: dầm đơn giản `L = 4 m`, một lực `P = 20 kN` giữa nhịp; `Y_A = Y_C = 10 kN` (điểm đặt lực là B, gối di động ở đầu phải là C), `|Mx|max = 20 kN·m`), rồi Ví dụ 1–7 của giáo trình. Nút "Ví dụ mẫu" và lần mở trang đầu dùng Bài mở đầu.

### D.2. Ứng suất uốn, điều kiện bền, bài tập (phiên bản hiện tại)

Quy ước triển khai website; giảng viên giao Claude tự hoàn thiện ngày 15/12/2026. Nguồn: Giáo trình 2025 mục 6.2.1–6.2.4, 6.3; `04_UON_NGANG_PHANG.md` mục 7.

- Lý thuyết: lớp trung hòa (dầm võng xuống: trên nén, dưới kéo); Bernoulli `σz = Mx·y/Jx`; `Wx` của chữ nhật, tròn, vành khăn, thép định hình (bảng tra);
  mặt cắt nguy hiểm; vật liệu dẻo/giòn; ba bài toán cơ bản.
- Chế độ "Ứng suất · Bền": mặt cắt chữ nhật, chữ nhật rỗng (như Ví dụ 4: `Jx = (b₁h₁³ − b₂h₂³)/12`, `Wx = Jx/(h₁/2)`), tròn đặc, vành khăn,
  hoặc nhập `Wx` theo bảng tra. `σmax = |Mx|max·100 / Wx` (kN/cm²) so với `[σ]`; câu kết luận "Dầm thỏa / không thỏa điều kiện bền."
  (theo giáo trình "Vậy dầm AD thỏa điều kiện bền"). Bỏ qua ảnh hưởng của lực cắt như giáo trình.
  Mặt cắt tròn: tính chính xác `πD³/32`; nếu kết luận theo `0,1D³` khác thì ghi chú vàng (như mục C.3). Hướng dẫn 4 bước.
- "Chọn kích thước": `Wx ≥ |Mx|max/[σ]` ⇒ tròn đặc D, vành khăn (biết η), chữ nhật (biết h = k·b); nhắc làm tròn lên.
  Chưa làm dạng "xác định tải trọng cho phép" trong công cụ (có trong thẻ lý thuyết).
- Bài tập (mục 6.3): Bài 1a, b, d, e, f; Bài 2–10. Chiều tải đọc từ hình (ảnh phóng to) và đã đối chiếu với đáp số phản lực của giáo trình.
  Không đưa Bài 1c (hình vẽ m ngược chiều KĐH nhưng đáp số ứng với m cùng chiều KĐH). Bài 2, 3 giáo trình in `N_D` nhưng gối di động ở C.
  Bài 4: σ chính xác 20,32 > 20, gần đúng 19,95 ≤ 20 (giáo trình: thỏa) → chấp nhận cả hai. Phản lực nhập có dấu (+ hướng lên).
- Ví dụ 5 của giáo trình ghi h ≥ 15,14 cm (b ≥ 7,54 cm, h = 2b); website tính h ≥ 15,07 cm.

### D.3. Cơ sở tính của Uốn: theo công thức của giáo trình (thay thế các câu về π ở mục D.2)

Giảng viên quyết định ngày 15/12/2026 ("Uốn cũng theo giáo trình"), giống mục C.6 của Xoắn:

- Mặt cắt tròn: **Wx ≈ 0,1D³**; vành khăn: **Wx ≈ 0,1D³(1 − η⁴)** (giáo trình mục 6.2.3) là giá trị chính để tính σmax, kết luận bền,
  chọn kích thước (D ≥ ∛(Wx/0,1), ∛(Wx/(0,1(1 − η⁴)))) và chấm bài tập. Giá trị có π (πD³/32) chỉ ghi chú "Tham khảo".
- Chữ nhật (b·h²/6), chữ nhật rỗng (Jx/ymax), thép định hình (bảng tra) không đổi.
- Đối chiếu: Ví dụ 3 d ≥ 12,48 (≈ 12,5); Ví dụ 6 σ = 14,63; Ví dụ 7 Wx = 172,8, σ = 17,36; Bài 3 D ≥ 12,89 (≈ 12,9);
  Bài 4 σ = 19,95 ≤ 20 → thỏa (π: 20,32, ghi chú tham khảo); Bài 10 thỏa — đều khớp giáo trình.
- Đối chiếu lại 18/12/2026 (B6): hàm tính giống hệt bản `main` 03c5a5d, đáp số không đổi. Vị trí |M<sub>x</sub>|<sub>max</sub> ghi rõ phía khi có
  bước nhảy ("mặt cắt ngay bên trái/phải B") và ghi "mọi mặt cắt trên đoạn BC" khi Q<sub>y</sub> = 0 trên cả đoạn và M<sub>x</sub> đạt cực trị ở đó
  (biểu đồ tô đỏ cả đoạn). Ví dụ: 6.18a phải B = 30; 6.18d trái C = −45; 6.18e đoạn BC = −30; 6.21 đoạn BC = 30; 6.26 trái B = 12; 6.27 đoạn CD = 20.

### D.4. Chọn kích thước, cách chấm và cách ghi số (rà soát 23/12/2026, hiệu chỉnh D7)

Giảng viên duyệt ngày 23/12/2026 (bản yêu cầu "Hoàn thiện website" việc 2, bản "Hiệu chỉnh D7" mục II; bước làm tròn 0,1 cm chọn lúc 13:33).
Áp dụng cho Kéo – nén, Xoắn, Uốn. Công thức, hệ số, đáp số tính được và dung sai chấm giá trị tính được **không đổi**.

- Lời giải phần chọn kích thước: dòng lớn nhất **"Theo giáo trình: …"** ghi số in trong giáo trình (bỏ dòng nếu giáo trình không in);
  dòng thứ hai **"Chọn: …"** = giá trị tính được làm tròn **lên** theo bước **0,1 cm** (chữ nhật b = h/k: làm tròn h; vành khăn: d = η·D).
  Sau đó: đổi |M|max kN·m → kN·cm, điều kiện bền, giá trị tính được, kiểm tra lại với kích thước chọn.
  So sánh với công thức có π gấp trong "Mở rộng (không bắt buộc)", lời trung tính. Chỗ số giáo trình nhỏ hơn số tính được không bình luận trên web (ghi ở docs/06).
- Ba loại câu số khi chấm:
  - A. Giá trị tính được (d_min, D_min, h_min, σ, τ, ΔL, φ…): so với đáp số trong dung sai như cũ.
  - B. Kích thước chọn (`q.pick`): thay số em chọn vào điều kiện bền của giáo trình; đúng khi thỏa và bớt 0,1 cm thì không thỏa.
    Số lẻ hơn bước (ví dụ 9,09) mà đủ bền: nhắc làm tròn lên một chữ số thập phân, chưa chấm sai. Số chưa đủ bền: báo "ứng suất vẫn vượt giới hạn cho phép".
    Số nhỏ nhất theo công thức có π (ví dụ Uốn Bài 3 chọn 13,0): nhận, kèm câu "Đúng nếu em dùng công thức chính xác có π".
  - C. Tải hoặc mômen cho phép lớn nhất (`q.upper`, Xoắn Bài 8): không nhận số lớn hơn giới hạn; làm tròn xuống thì nhận.
- Kết luận luôn dùng số chưa làm tròn; chỉ làm tròn khi ghi ra. Hai số trông bằng nhau mà kết luận khác thì ghi thêm chữ số và giải thích.
- Quy tắc ghi số trên trang: |x| ≥ 0,1 ghi tối đa 3 chữ số thập phân; |x| < 0,1 ghi 3 chữ số có nghĩa (0,0173; 0,00223) hoặc a·10⁻ⁿ.
  Ngoại lệ: số liệu đề đổi đơn vị đúng (Tĩnh học Ví dụ 1: 0,54936 kN/m, 0,7848 kN); số ghi thêm chữ số có câu giải thích (ví dụ trọn vẹn Uốn, phần "Mở rộng").
- Bài khác dấu với đáp số giáo trình (10 bài Uốn): ngay dưới "Đáp số giáo trình" có đúng một câu "Giáo trình ghi độ lớn theo chiều vẽ trên hình;
  website ghi dấu theo chiều giả định hướng lên. Hai kết quả là một." (mômen ngàm: "ngược chiều kim đồng hồ").
- Ô điền sẵn ở công cụ (giống Kéo – nén điền sẵn F): Uốn tròn đặc D = 12 cm, [σ] = 20 kN/cm² theo Ví dụ 7 (Hình 6.17); Xoắn d = 7,5 cm,
  [τ] = 12 kN/cm² theo Ví dụ 8 (Hình 8.18). Sửa được.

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
- viết ΣX = 0;
- viết ΣY = 0;
- viết phương trình mômen;
- tính các phản lực;
- kiểm tra;
- kết luận.

Hai kiểu liên kết (A5):

- **Hai gối** (12 bước): ΣX = 0 → X_A; ΣY = 0 còn 2 ẩn; Σm_A = 0 → Y_B; thay vào ΣY → Y_A; kiểm tra Σm_B = 0; kết luận.
  Gối cố định A và gối di động B đặt ở vị trí bất kỳ trên dầm (cánh tay đòn tính có dấu, B có thể nằm bên trái A).
- **Ngàm** ở đầu trái hoặc đầu phải (11 bước): ΣX = 0 → X_A; ΣY = 0 → Y_A (một ẩn); Σm_A = 0 → m_A;
  kiểm tra Σm tại đầu tự do (có cả m_A); kết luận. Giả định m_A ngược chiều kim đồng hồ.

Mỗi số hạng mômen ghi cánh tay đòn, chiều lực, nằm bên trái hay phải điểm lấy mômen, dầm quay chiều nào và dấu.
Lực xiên góc α so với phương ngang: phân tích P·cosα (ngang) và P·sinα (đứng); thành phần ngang có giá trùng trục dầm nên không gây mômen.
Lực phân bố đều q thay bằng hợp lực Q = q·ℓ đặt ở giữa đoạn (tên Q<sub>tđ</sub>, nhiều đoạn thì Q₁, Q₂…).
Phản lực thẳng đứng âm: thêm ghi chú liên kết phải kéo dầm xuống; đúng với liên kết giữ hai chiều, gối tựa một phía có thể mất tiếp xúc, dây chỉ chịu kéo.

Bước kiểm tra cộng bằng đúng các số đã in. Nếu phản lực đã làm tròn khiến tổng lệch 0 một chút thì ghi
"≈ 0 ✔", nói rõ lệch do làm tròn, rồi viết lại đúng phương trình đó với phản lực dạng phân số (ví dụ `−(35/3)·6 + 10·4 + 30 = 0`).
Số liệu đề (độ dài, tải) hiển thị tới 5 chữ số thập phân (để không làm tròn số của đề, ví dụ q = 0,54936 kN/m); kết quả tính hiển thị 3 chữ số.
Số mặc định chọn để ra số tròn: "Ví dụ mẫu" `L = 6 m, gối cố định x = 0, gối di động x = 6, P = 12 kN ↓ tại x = 2, m = 6 kN·m ↺ vẽ tại x = 4`
→ `Y_B = 3 kN, Y_A = 9 kN`; ví dụ hướng dẫn (`L = 7 m, AC = 3 m`) dùng `P = 14 kN` → `Y_B = 6 kN, Y_A = 8 kN`.

Không được rút ngắn phần giải chi tiết. Trường hợp cũ (A tại đầu trái, B tại đầu phải, P thẳng đứng, một mômen) cho kết quả và các phương trình y như phiên bản đầu;
`tests/tinh-hoc.test.js` kiểm tra lại các bộ số này và các Ví dụ giáo trình.

## F. Các quy ước khác đã xác nhận

- Module "Tự tạo bài toán phản lực liên kết": mômen tập trung ký hiệu `m` (nhiều mômen: `m₁, m₂`), theo giáo trình và tập bài giảng
  (thay cho `m₀` cũ); mômen phản lực tại ngàm A ký hiệu `m_A`.
  - Mỗi dòng mômen có ô "Vị trí vẽ x (m)" chỉ để vẽ hình, kèm ghi chú "Mômen tập trung đặt ở đâu trên dầm thì phản lực vẫn như nhau: x chỉ để vẽ hình."
  - Vị trí vẽ mômen tuyệt đối không được đưa vào công thức tính phản lực.
- Phạm vi hiện tại của "Tự tạo bài toán" (A5): dầm nằm ngang; hai gối (gối cố định A, gối di động B ở vị trí bất kỳ) hoặc ngàm A ở một đầu;
  tối đa 6 tải trọng: lực tập trung P (thẳng đứng, hoặc xiên góc α với phương ngang), mômen tập trung m, lực phân bố đều q trên một đoạn.
  Tên điểm: liên kết đặt tên trước (A, B), đầu dầm còn lại lấy chữ tiếp theo; bài tập giáo trình giữ tên điểm của giáo trình (ví dụ gối C).
  Dữ liệu sai thì xóa hình cũ và hiện lại lời nhắc "Bấm Vẽ sơ đồ", không để hình của bộ số trước.
- Tĩnh học "Bài tập tự luyện" (`#tu-luyen`): Ví dụ 1, 2, 4, 5 mục 4.3.3 giáo trình (Ví dụ 3 có dây, ngoài phạm vi công cụ).
  Hình 4.4–4.8 không có trong bản chữ nên kích thước và chiều tải đọc từ phương trình trong lời giải của giáo trình, đối chiếu đáp số:
  VD1 Y_A = 2,492 kN, Y_C = 2,688 kN; VD2 X_A = −3,464 kN (âm), Y_A = 3, Y_B = 5; VD4 Y_A = 4, Y_C = 0; VD5 X_A = −10 (âm), Y_A = 37,32 kN, m_A = 65,32 kN·m.
  Giáo trình ghi N cho phản lực gối di động; website ghi Y.
- Giao diện: chỉnh màu, khoảng cách, hiệu ứng trong `css/theme.css` (nạp sau `css/style.css`); không thêm hay bỏ luật cũ trong `style.css`. Ngoại lệ (B2): giá trị màu, cỡ chữ, bo góc trong `style.css` được thay bằng biến dùng chung, luật giữ nguyên.
- Bảng màu, cỡ chữ, bo góc (B2), khai báo ở đầu `:root` của `css/theme.css`:
  - 12 màu, khớp với hình TikZ: `--c-ink` (chữ, nét hình), `--c-muted`, `--c-line`, `--c-bg`, `--c-surface`, `--c-primary` (nút, liên kết), `--c-navy` (amblue), `--c-load` (lực, tải trọng: xanh dương), `--c-react` (phản lực, câu sai: đỏ), `--c-moment` (mômen, nội lực, câu đúng: xanh lá), `--c-warn` (cảnh báo: cam), `--c-violet` (mặt cắt). Không viết mã màu ở chỗ khác; màu nhạt, màu trong suốt pha từ 12 màu này bằng `color-mix()`.
  - Màu riêng của 4 module dùng lại bảng trên: Tĩnh học `--c-primary`, Kéo – nén `--c-moment`, Xoắn `--c-violet`, Uốn `--c-warn`.
  - 6 cỡ chữ giao diện: `--fs-xs` 0,85rem, `--fs-sm` 0,95rem, `--fs-md` 1rem, `--fs-lg` 1,2rem, `--fs-xl` (tiêu đề mục), `--fs-2xl` (tiêu đề trang). Chữ trong hình vẽ tính theo đơn vị của hình (px trong viewBox, ≥ 12 px khi hiện ở 390 px, xem B1); chỉ số dưới tính theo em so với chữ chính.
  - 2 bo góc: `--radius` 14px (thẻ lớn), `--radius-sm` 8px (nút, ô nhập, khung nhỏ). 999px (viên thuốc) và 50% (hình tròn) là hình dạng, không tính là bo góc.
  - 2 kiểu khung ghi chú, cùng viền trái 4px: Ghi chú (xanh `--c-primary`: `.note-scope`, `.section-note`, `.approx-warn` "Tham khảo", `.term-note`, `.tool-howto`, `.sign-box`, `.example-continue`) và Lưu ý (cam `--c-warn`: `.card-note`, `.tip`, `.dev-notice`, `.danger-note`). Khối đề bài, lời giải (`.problem`, `.solve-step`, `.lt-solution`) là khối nội dung, không phải ghi chú.
- Hình và thẻ đồng đều (B3, 18/12/2026):
  - Thẻ liên kết (Tĩnh học): câu điều kiện phụ đặt trong khung Ghi chú `.card-note`, các thẻ cùng cỡ chữ và khoảng cách.
  - Quy ước dấu M_z (Xoắn) tách 2 hình: `hinh/x-01a.svg` (M_z > 0, quay ngược chiều kim đồng hồ) và `hinh/x-01b.svg` (M_z < 0).
  - Vòng mômen xoắn `\torque` to hơn (bán trục 0,32 × 0,78 cm), nhãn đặt ngay trên cung; công cụ Xoắn (`js/xoan.js`) vẽ cùng tỉ lệ.
  - Uốn: khi có phản lực âm, dưới hình hiện `#uon-dir-note` "Hình vẽ phản lực theo chiều thật. Phương trình cân bằng dùng chiều giả định",
    kèm ví dụ của bài (ví dụ Y_A = 30 kN hướng xuống; trong phương trình Y_A = −30 kN). Không đổi cách tính.
  - Chữ trong hình ≥ 12 px ở mọi khung từ 360 px: hình trong thẻ quy tắc tràn sát mép thẻ; lưới thẻ quy tắc 3 cột từ 1100 px,
    2 cột từ 700 đến 1099 px, 1 cột dưới 700 px.
- Bỏ lặp và gộp quy tắc (B4, 18/12/2026):
  - Không dùng hình chỉ chép lại công thức đã có ngay trong thẻ (bỏ `x-14`, `kn-20`); hình phải cho thấy điều chữ không cho thấy.
  - Kéo – nén "Quy tắc vẽ nhanh N_z": một hình `hinh/kn-25.svg` đánh số 1–7 và danh sách `ol.nz-rules-list` cùng số
    (thay 9 thẻ và các hình kn-03 … kn-09, kn-11). Nội dung 9 quy tắc cũ giữ đủ: "trị số bước nhảy = trị số lực" gộp vào quy tắc 3,
    "dương bên phải, âm bên trái" gộp vào quy tắc 4 và 5, "kết thúc tại trục" là quy tắc 7.
- Không dùng biểu tượng cảm xúc (emoji) trong tiêu đề, khung mẹo và thông báo (B5, 18/12/2026): khung mẹo nhận ra bằng viền màu cam,
  tiêu đề công cụ chỉ có chữ. Dấu ✔ / ✘ trong phần kiểm tra và chấm điểm vẫn giữ, vì đó là dấu đúng/sai chứ không phải trang trí.
- Công thức hiển thị kiểu LaTeX bằng KaTeX đặt sẵn trong `vendor/katex/` (link tương đối, không dùng CDN).
  - Thêm `data-tex="..."` vào `<p class="formula">` (công thức một dòng) hoặc `<span class="tex-inline">` (công thức trong câu);
    `js/cong-thuc.js` vẽ lại khi trang mở. Chữ HTML gốc bên trong giữ làm bản dự phòng, phải ghi đúng cùng công thức.
  - Số thập phân dùng dấu phẩy viết `0{,}1` trong TeX. Không đổi hệ số, số liệu khi chuyển sang TeX.
  - Bước giải và kết quả của công cụ (sinh bằng JS) vẫn dùng chữ HTML thường.
  - Công thức trong hình minh họa (`.rule-svg`) là SVG vẽ sẵn từ TeX (MathJax, không cần thư viện khi chạy):
    thẻ `<svg class="mj" data-mj="TeX">` lồng trong hình, màu theo `mj-red`, `mj-green`, `mj-cap`. Muốn sửa thì dựng lại từ TeX trong `data-mj`,
    không gõ tay đường vẽ.
- Font chữ: Be Vietnam Pro (chữ thường, có dấu tiếng Việt) và một phần Inter ("Inter Ky Hieu": chữ Hy Lạp, chỉ số ₁₂, ≤, →…),
  cả hai giấy phép SIL OFL 1.1, đặt trong `vendor/fonts/` và khai báo `@font-face` ở đầu `css/theme.css` (link tương đối).
  Biến `--font-sans` dùng cho cả trang và chữ trên hình SVG; `FONT_FAMILY` trong `js/keo-nen.js`, `js/xoan.js` (đo bề rộng nhãn) phải ghi cùng font.
- Hình đề bài tập tự luyện: `js/luyen-tap.js` vẽ một hình trong thẻ bài khi bài có hàm `figure(svg, W)`.
  Mỗi module dùng lại hàm `draw` của công cụ để vẽ sơ đồ đề (chưa có phản lực, chưa có biểu đồ), lấy đúng số liệu trong danh sách bài tập,
  nên hình luôn khớp với đề. Uốn dùng `compact: true` để đường kích thước nằm sát dầm.
- Trang module ngắn (A1, 18/12/2026): mỗi trang dài khoảng 8 màn hình điện thoại trở xuống khi chưa mở gì.
  - Đầu trang có nút "Làm thử 1 bài" (`a.btn-try`): nạp ví dụ có sẵn của "Tự tạo bài toán", bật "Hướng dẫn tôi vẽ" rồi cuộn tới hình
    (`data-try` = các nút bấm lần lượt, `data-try-show` = chỗ cuộn tới). Tĩnh học dẫn tới mục "Hướng dẫn từng bước".
  - Phần lý thuyết thu gọn: `section[data-fold]` chỉ hiện nhãn, tiêu đề, một dòng `data-fold-lead` và nút `data-fold-btn`
    (`initFold` trong `js/main.js`). Bấm liên kết tới một chỗ trong phần đang thu gọn (lộ trình, mục lục, địa chỉ có `#`) thì phần đó tự mở.
    Không có JS thì mọi phần vẫn hiện đầy đủ.
  - Bài tập tự luyện thu gọn: `LuyenTap.render(..., { fold: true })` chỉ hiện tên bài và nút "Làm bài"; bấm thì mở đề, hình và ô trả lời.
- Từ mới và ví dụ nghề (A6, 18/12/2026):
  - Thuật ngữ khó giải thích bằng một câu đời thường ngay chỗ xuất hiện lần đầu: `<p class="term-note"><span class="term-word">…</span> …</p>`
    (Tĩnh học: "giá của lực", "hệ lực phẳng bất kỳ"; "ngẫu lực" giải thích trong lời giải của công cụ; Xoắn: "tổng đại số", "độc cực";
    η trong Xoắn và Uốn: "đọc là êta, đường kính trong chia đường kính ngoài, luôn nhỏ hơn 1"). Chỉ thêm lời giải thích, không đổi công thức.
  - Đầu lộ trình mỗi module có thẻ `.trade-ex` "Gặp ở nghề Nhiệt lạnh": Tĩnh học giá treo dàn nóng, Kéo – nén ty treo dàn lạnh,
    Xoắn trục quạt, Uốn dầm đỡ máy nén. Hình `hinh/nl-*.svg` là hình minh họa vẽ bằng TikZ, không có số liệu, không dùng để tính.
    Chữ trên hình ≥ 12 px: hiện hình đúng cỡ gốc (`width`/`height` = pt × 4/3), không thu nhỏ.
- Cơ bản và Mở rộng (A7, 18/12/2026; sửa D4 19/12/2026): phần Cơ bản (các bước trong lộ trình) nên học trước; phần Mở rộng gập sẵn trong `details.more-box`,
  tiêu đề bắt đầu bằng "Mở rộng (có trong giáo trình)". Mọi phần Mở rộng đều là nội dung giáo trình (q trong kéo nén, uốn; tải trọng cho phép,
  chọn kích thước, m = 9,55·N/n trong xoắn), nên không ghi "không bắt buộc để thi". Nội dung, công thức, công cụ giữ nguyên, chỉ gập lại.
  - Xoắn: đổi đơn vị (N·m, mm, MPa, N/m²), công suất `m = 9,55·N/n`, chọn kích thước, tải trọng cho phép là Mở rộng.
    Công cụ có mục `#mz-ext`; khi gập, các ô chọn đơn vị và khối "Chọn kích thước · Tải trọng cho phép" (lớp `.ext-only`) bị ẩn,
    công cụ tính theo kN·m, cm, kN/cm² (nhãn ô [τ], G ghi đơn vị đang dùng). Ví dụ giáo trình dùng đơn vị khác hoặc chọn kích thước
    (Ví dụ 4, 5, 7) thì tự mở mục Mở rộng. Không có JS thì mọi ô vẫn hiện.
  - Kéo – nén: quy tắc "đoạn có q" chuyển xuống mục Mở rộng dưới các thẻ quy tắc; các quy tắc còn lại đánh số 1–9.
  - Uốn: phần lực phân bố q trong quy tắc Q<sub>y</sub> số 3 và M<sub>x</sub> số 3 nằm trong mục Mở rộng của thẻ; công cụ vẫn nhập được q
    (D4: bỏ chữ "phần Mở rộng" ở lựa chọn loại tải).
- Bảng dấu toàn môn (A8, 18/12/2026): trang chủ có mục `#bang-dau`, bảng 7 dòng (Tĩnh học phương trình cân bằng; Kéo – nén N<sub>z</sub>;
  Xoắn M<sub>z</sub>, góc xoắn φ; Uốn phương trình phản lực, Q<sub>y</sub>, M<sub>x</sub>), ba cột: bài · đại lượng, quy tắc dấu,
  "Quay ↺ ngược chiều kim đồng hồ thì". Hai dòng tô màu là chỗ ngược với Tĩnh học: φ (↺ là âm) và bước nhảy M<sub>x</sub> (↺ nhảy xuống).
  Mỗi module nhắc lại đúng dòng của mình dưới hộp "Dấu cần nhớ ở bài này" (`table.sign-table-mini`, cùng câu chữ với trang chủ);
  trên điện thoại bảng nhỏ chỉ hiện tên đại lượng và cột chiều kim đồng hồ, vì quy tắc đã có ở các gạch đầu dòng ngay trên.
  Câu chữ chỉ gom lại các quy ước đã có ở mục C, D và các trang; không thêm quy ước mới. Sửa một dòng thì sửa cả trang chủ và module.
- Lưu bài làm (A9, 18/12/2026): `localStorage` của trình duyệt, chỉ trên máy của sinh viên, không gửi đi đâu.
  - Trắc nghiệm Tĩnh học: khóa `cudc-v1:quiz:tinh-hoc` lưu câu đã chọn; tải lại trang thì điểm và lời giải thích hiện lại; "Làm lại" xóa.
  - Bài tập tự luyện 4 module (`LuyenTap.render(..., { save: true })`): khóa `cudc-v1:lt:<prefix>` lưu số đã nhập từng ô và đã bấm
    "Kiểm tra đáp án" chưa; tải lại trang thì mở lại bài, điền lại ô và chấm lại bằng chính bộ chấm (không lưu kết quả chấm).
    Đổi tên bài thì bỏ phần đã lưu của bài đó. Thanh trên danh sách ghi số bài đúng trọn và nút "Xóa bài đã làm".
  - Không lưu: công cụ "Tự tạo bài toán", bài tự kiểm tra trong công cụ Uốn, câu "Nhìn hình, chọn dấu".
  - Trình duyệt chặn lưu (chế độ riêng tư) thì mọi thứ chạy như cũ, không hiện thanh lưu.
- C1 (19/12/2026, rà soát lần 2 và lần 3) — **cách chấm bài tập tự luyện** (`js/luyen-tap.js`, mọi module):
  - Ô số chấm theo số chữ số em ghi: nhận khi lệch không quá 1 đơn vị ở chữ số cuối em ghi (hoặc 0,2 % do làm tròn giữa chừng),
    và không vượt giới hạn ngoài của câu. Ghi ít hơn 3 chữ số có nghĩa mà số gần đúng thì ô ở trạng thái **chờ** (dấu ?):
    "ghi thêm chữ số", không chấm sai. Đúng tuyệt đối (ví dụ 20, 30) thì luôn nhận.
  - Câu yêu cầu số chữ số thập phân (d<sub>min</sub> Kéo – nén, 3 chữ số): làm tròn cả hai về 3 chữ số rồi so; Hình 7.18 chỉ nhận 1,954
    (hoặc số chính xác hơn làm tròn về 1,954); 1,95 ở trạng thái chờ; 1,945 và 1,96 không nhận.
  - Ô kết luận gắn với ô số (σ, τ): ô số trống → chấm theo đáp án giáo trình, kết luận theo π vẫn được nhận kèm lời nhắc nhập số;
    ô số đang chờ (đúng bằng giới hạn, thiếu chữ số) → kết luận cũng chờ, kèm câu "Nếu ứng suất đúng bằng giới hạn thì vẫn thỏa điều kiện bền";
    ô số sai nhưng kết luận đúng với số em tính → nhận kết luận, nhắc sửa ô số.
  - Lời nhận xét khi khớp giá trị có π: "Đúng nếu em dùng công thức chính xác có π. Theo giáo trình: …" (không khẳng định em đã dùng cách nào).
  - Thêm câu hỏi số trước ô kết luận: Kéo – nén "|σ<sub>z</sub>|<sub>max</sub>" (Bài 1, 3, 5, 6, 6'), Xoắn "τ<sub>max</sub>" (Bài 3–7). Kết luận Xoắn
    không còn chấm theo ô góc xoắn φ.
  - Uốn Bài 4 (Hình 6.21): ghi chú giáo trình viết "tròn đặc" nhưng cho d = 0,6D; website hiểu là tròn rỗng, nhận thêm σ = 17,36 (tròn đặc), cùng kết luận thỏa.
  - Xoắn Bài 2–4: đề ghi mômen m<sub>D</sub> của giáo trình là mômen phản lực tại ngàm (website tự tính). Công cụ Xoắn: nhập mômen tại x = L thì báo
    "mômen ở đầu phải là mômen phản lực tại ngàm". Bỏ câu "≈ … khi làm tròn như giáo trình" ở bước tính τ<sub>max</sub> (giáo trình ghi 11,85).
  - Nhận số dạng a·10⁻ⁿ như giáo trình in (2,38.10-3; 2,38·10^-3; 2,38e-3). Số lớn gấp 1000 lần đáp án (kN) thì nhắc đổi N sang kN.
  - Tĩnh học: nhập sai phản lực đứng ở bài ngàm thì gợi ý viết ΣY = 0.
- C2 (19/12/2026, rà soát lần 2 mục 5.01 và lần 3 Tĩnh học):
  - Hình "giá treo dàn nóng" (hinh/nl-tinh.svg) bỏ hai mũi tên ngang cùng chiều (hệ lực không cân bằng được); khoanh tròn hai vít, câu hỏi:
    "Hai vít giữ giá ở đâu? Tường phải đỡ giá theo phương nào để cân bằng trọng lượng P?".
  - Thêm mục "Mômen của lực đối với một điểm và ngẫu lực" (giáo trình Ch.3: m<sub>O</sub>(F) = ±F·d, d là khoảng cách từ O đến giá lực, (+) ngược chiều
    kim đồng hồ; ngẫu lực cộng thẳng, không có trong ΣX, ΣY) theo ba tầng Em cần nhớ / Em làm theo / Vì sao đúng?, hình hinh/th-06.svg.
    "Vì sao đúng?" nêu ba dạng điều kiện cân bằng và điều kiện của Dạng 2 (AB không vuông góc Ox), Dạng 3 (A, B, C không thẳng hàng) (giáo trình 4.3.2).
  - Gối di động: "Giáo trình ký hiệu phản lực này là N. Website … ghi là Y" (giữ quy ước Y của mục A). Tựa nhẵn: tiếp xúc tại góc thì N vuông góc mặt kia.
  - Lời giải công cụ: X<sub>A</sub> = 0 khi có lực xiên triệt tiêu thì ghi "tổng thành phần ngang của các lực chủ động bằng 0"; bỏ "= 10 = 10";
    bước kiểm tra in "= 0 ✔" khi tổng làm tròn bằng 0; bỏ câu "Dây mềm chỉ chịu kéo." trong ghi chú phản lực âm.
  - Sau "Giải tiếp ví dụ này": thông báo "Đã hiện phản lực. Xem cách lập phương trình bên dưới." (rà soát lần 2 trang 3).
  - Trắc nghiệm câu ngàm: "X, Y và mômen m" (m chữ thường như giáo trình).
- C3 (19/12/2026, rà soát lần 2 mục 5.02–5.03 và lần 3 Kéo – nén):
  - Bảng dấu (trang chủ và trang Kéo – nén, sửa đồng thời): tách "N<sub>z</sub> > 0 đoạn kéo, < 0 đoạn nén" với "ngoại lực: mũi tên ra xa ngàm là
    bước nhảy (+), về phía ngàm là bước nhảy (−)" (dấu N<sub>z</sub> không suy từ một mũi tên).
  - Cách tìm N<sub>z</sub>: giữ phần có đầu tự do, tổng **đại số** (ra xa mặt cắt +, vào mặt cắt −), ví dụ +60 − 30 = +30.
  - Quy tắc vẽ nhanh 1, 2: trên website đầu tự do ở dưới, trong đề có thể ở trên; biểu đồ bắt đầu tại trục ngay tại mút tự do, có lực tại mút thì nhảy ngay.
    Mở rộng q: "tải dọc phân bố đều q (khác 0) → đường thẳng xiên". Trường hợp q biến thiên tuyến tính (N bậc hai) ngoài giáo trình, không thêm.
  - Ứng suất: định nghĩa (giáo trình 7.1.3.1), F = a × b, F = πd²/4, nhắc đổi mm → cm, ghi chú sách đôi khi lấy π ≈ 3,14.
  - Điều kiện bền: thêm ba tầng "Em cần nhớ: ba bài toán theo điều kiện bền" (giáo trình 7.2.2.2) và "Em làm theo: tìm d nhỏ nhất"; công cụ ghi
    "Áp dụng cho vật liệu dẻo".
  - Biến dạng: ΔL<sub>i</sub> dùng khi N<sub>z</sub>, E, F cùng không đổi trên đoạn; L<sub>i</sub> cho đoạn; ε = ΔL/L là trung bình cả thanh; Hooke trong miền đàn hồi
    tuyến tính, áp dụng cho từng đoạn; công cụ báo khi biến dạng lớn hơn 1 % chiều dài.
  - Công cụ: F hiển thị 4 chữ số (fmtF) ở mọi bước và bảng; bước 7 ghi trị số phản lực tại ngàm; bỏ câu lặp "Đoạn có |σ| lớn nhất".
    Ghi chú ô lực: mũi tên cho biết chiều lực đặt vào thanh, muốn biết đoạn kéo hay nén thì tính N<sub>z</sub>; hai mũi tên song song cùng biểu diễn một lực P.
  - Lời giải Bài 4 (Hình 7.18): "d<sub>min</sub> = 1,954 cm (sách làm tròn ghi 1,95 cm). Khi chọn đường kính phải làm tròn lên…".
  - Ghi chú: docs/02 mục 8 điểm 8 ghi vùng dương "phía trên trục" (thanh nằm ngang); website vẽ thanh đứng nên vùng dương ở **bên phải** trục (A8/B4).
- C4 (19/12/2026, rà soát lần 2 mục 5.04 và lần 3 Xoắn):
  - Kiểm tra bền, cứng dùng |M<sub>z</sub>| từng đoạn (giáo trình τ<sub>max</sub> = |M<sub>z</sub>|/W<sub>o</sub>); tải trọng cho phép |M<sub>z</sub>| ≤ [τ]W<sub>o</sub>, |M<sub>z</sub>| ≤ [θ]GJ<sub>ρ</sub>;
    tính góc xoắn tổng thì giữ dấu. Không đặt ký hiệu mới T (giáo trình dùng |M<sub>z</sub>|).
  - Chọn D theo điều kiện cứng: ghi rõ công thức trục đặc và trục rỗng (×(1 − η⁴)), [θ] đổi sang rad/cm khi dùng kN·cm, kN/cm².
  - "Tổng đại số": xét phần bên trái mặt cắt (đi từ đầu tự do bên trái).
  - φ = M<sub>z</sub>·l/(G·J<sub>ρ</sub>) dùng trên đoạn M<sub>z</sub>, G, J<sub>ρ</sub> không đổi (giáo trình 8.1.3.2). θ ra rad/cm; ×100 → rad/m; ×180/π → độ/m.
  - Bảng dấu φ: bỏ cụm "ngược với M<sub>z</sub>", ghi "(cách ghi của giáo trình; … cách đọc chiều xoay của kết quả)". Hướng nhìn của φ
    (từ ngàm về đầu tự do) ngoài giáo trình, chưa thêm — chờ giảng viên quyết.
  - Ví dụ 5, Ví dụ 7 (nút ví dụ giáo trình): hiện bảng đối chiếu tên điểm website ↔ giáo trình sau khi nạp.
- C5 (19/12/2026, rà soát lần 2 mục 5.05–5.06 và lần 3 Uốn):
  - Định nghĩa uốn ngang phẳng: Q<sub>y</sub>, M<sub>x</sub> nằm trong mặt phẳng đối xứng của mặt cắt (giáo trình 6.1.1).
  - Thớ kéo theo dấu M<sub>x</sub> (quy ước của bài: M<sub>x</sub> > 0 làm căng thớ dưới, < 0 làm căng thớ trên; khớp hình u-09 "dầm võng xuống: trên nén,
    dưới kéo"); σ = M<sub>x</sub>y/J<sub>x</sub> với kéo dương thì y hướng xuống; bài chỉ kiểm tra ứng suất pháp.
  - Mặt cắt nguy hiểm: W<sub>x</sub>, [σ] như nhau → |M<sub>x</sub>| lớn nhất; W<sub>x</sub> thay đổi → so sánh |M<sub>x</sub>|/W<sub>x</sub> từng đoạn.
  - Biến thiên M<sub>x</sub> = diện tích Q<sub>y</sub>, cộng bước nhảy tại mômen tập trung (Hình 6.21 tại B: 10 → 30 kN·m).
  - Công cụ Ứng suất · Bền: "chỉ kiểm tra ứng suất pháp … dầm một tiết diện, vật liệu dẻo". Chữ nhật rỗng: lỗ ở giữa, đối xứng.
  - "Tôi tự làm": không còn hỏi M<sub>x</sub> = 1·10⁻⁹ tại đầu dầm (làm tròn về 0).
  - Bài 5, 7, 9: ghi "Giáo trình không cho đáp số câu c". Hình 6.22 (Bài 5) cần giảng viên đối chiếu lại vị trí P₂, tên đầu dầm.

- C6 (rà soát lần 2, trải nghiệm sinh viên yếu; không đổi công thức hay đáp số):
  - Trang chủ: nút "Bắt đầu với Tĩnh học" trên nền xanh; bốn nhãn giống nhau thay bằng một dòng chung; chữ hiển thị dùng "chương" thay cho "module" ở cả năm trang (tên lớp CSS, `data-module` giữ nguyên).
  - "Làm thử 1 bài" (Kéo nén, Xoắn, Uốn): hiện thanh "Bài mở đầu" và nút "Đổi dữ kiện"; phần nhập chiều dài, gối, tải thu gọn đến khi bấm nút; hình giới hạn chiều cao để thấy cả hình và bước 1.
  - Uốn: câu hỏi khởi động sau "Làm thử 1 bài" (ba lựa chọn, phản hồi ngay, ô số có sẵn kN, "Vì sao?" kiểm tra bằng phương trình, bài chuyển tiếp dời lực đến cách A 1 m: Y<sub>A</sub> = 15 kN, Y<sub>C</sub> = 5 kN). Chọn sai thì tô đậm các kích thước trên hình; nhập đúng thì hình hiện hai phản lực rồi mới sang biểu đồ.
  - Bước cuối của "Hướng dẫn tôi vẽ" (Kéo nén, Xoắn, Uốn) có nút sang phần tính tiếp (ứng suất, bền), không dừng ở biểu đồ. Câu khởi động Uốn ghi "Câu khởi động 1, 2"; nhập nhầm phản lực của gối kia thì được nhắc đúng gối.
  - Bài tập: lời nhắn của từng ô đặt chung bên dưới nhóm ô (ô không còn cao theo lời nhắn dài); ô kết luận đi cặp với ô số mà nó dựa vào (ví dụ σ<sub>max</sub> và kết luận bền ở Hình 6.21).
- C7 (yêu cầu 19/12: ba tầng "Em cần nhớ / Em làm theo / Vì sao đúng?"; chỉ dùng nội dung giáo trình):
  - Kéo nén: thêm "Vì sao đúng?" ([σ] = σ<sub>o</sub>/n, giáo trình 7.2.1; σ<sub>z</sub> không đổi trên đoạn, Ví dụ 2 cách 2).
  - Xoắn: mục mới "Chọn đường kính theo điều kiện bền, rồi kiểm tra cứng" (thứ tự như Bài 2 chương 8; ví dụ θ<sub>max</sub> của Ví dụ 8 = 0,000395 rad/cm). "Vì sao đúng?" dựa trên τ<sub>ρ</sub> = M<sub>z</sub>·ρ/J<sub>ρ</sub>.
  - Uốn: mục mới "Chọn đường kính dầm tròn đặc theo điều kiện bền" (ví dụ Bài 3 Hình 6.20: |M<sub>x</sub>|<sub>max</sub> = 30 kN·m, D ≥ 12,9 cm). "Vì sao đúng?" dựa trên σ<sub>z</sub> = M<sub>x</sub>·y/J<sub>x</sub>.
- C8 (yêu cầu 19/12: giải thích khi trả lời sai):
  - Bài tập: khi sai, sau lời nhắc có "Cách sửa từng bước" (trường `fix` của từng ô). Nhận ra và gọi tên nguyên nhân thường gặp: sai dấu (kèm quy ước dấu của đại lượng), ghi dấu trừ ở ô trị tuyệt đối, quên đổi kN·m → kN·cm (σ, τ nhỏ 100 lần; D nhỏ ∛100 lần), F theo mm², dùng 0,1D³ cho xoắn hoặc 0,2D³ cho uốn. Chỉ gọi tên khi số em nhập khớp đúng hệ số đó (sai lệch ≤ 1 %); đáp án đúng không đổi.
  - Kết luận bền so |số em nhập| với giới hạn (em có thể ghi dấu trừ cho ứng suất nén). Ô số sai mà kết luận khớp đáp số nhưng ngược với số em tính: chưa chấm (dấu ?), nhắc sửa ô số trước. Phản lực sai dấu: nhắc thêm rằng đáp số giáo trình thường chỉ ghi độ lớn. Xoắn Bài 8, 9, 11 có cách sửa và nhận ra nhầm đơn vị (kN·cm/kN·mm, kN·m/kN·cm).
- C9 (thẩm mỹ, không đổi nội dung): từ 1600 px (màn hình lớn, máy chiếu) chữ lớn hơn 12,5 %, khung rộng 1280 px, hình công cụ ở chế độ "Làm thử" rộng tới 1000 px (chữ trên hình lớn theo). Nút "Tính τ · Bền · Góc xoắn · Cứng" của Xoắn không còn dính chữ "Tínhτ". Hình mômen của lực (Tĩnh học, hinh/th-06.svg): nhãn O đặt sát điểm O.
- D1 (rà soát lần 3, trang 2–3 và 5; không đổi đáp số):
  - Uốn: vẽ lại sơ đồ (đổi tải, vị trí, gối, chiều dài) thì xóa kết quả kiểm tra bền cũ, giữ tiết diện và [σ], nhắc "Đã đổi dữ kiện. Bấm Kiểm tra bền để tính lại." Kéo nén và Xoắn vốn tạo lại toàn bộ phần ứng suất khi vẽ lại.
  - So sánh với giới hạn (σ uốn, τ, θ, σ kéo nén, tải trọng cho phép xoắn) dùng `leqLimit`: 972/108 = 9,000000000000002 được coi là 9, nên thỏa tại dấu bằng; vượt thật (ví dụ 9,00001 > 9) vẫn hiện thêm chữ số. Kiểm thử ba mức ở tests/gioi-han.test.js.
  - Thước so sánh hai thanh: cột tên và cột giá trị rộng cố định, hai thanh chung một vùng vẽ.
  - Cạnh kết luận ghi rõ công thức gần đúng của giáo trình đang dùng (0,1D³ uốn, 0,2D³ và 0,1D⁴ xoắn) và giá trị nếu tính chính xác có π.
- D2 (rà soát lần 3, trang 4; không đổi đáp số):
  - Tĩnh học: một điểm một tên trong đề, hình, ô nhập và lời giải. Ví dụ 1 (Hình 4.4): A ở x = 0, B ở x = 5 m (chỗ đặt vật nặng), C ở x = 8 m (gối di động); ô nhập ghi "Gối di động C", lời giải ghi Y<sub>C</sub>. Ví dụ 2: điểm đặt P là C (x = 2 m); Ví dụ 5: điểm đặt P là B (x = 1 m).
  - Điểm giữa dầm có tên (trường `pts` của `names`) được vẽ trên hình; nhãn tự tránh mũi tên lực và nét kích thước.
  - Lời giải ghi "≈" khi số đã làm tròn 3 chữ số (ví dụ Y<sub>A</sub> ≈ 2,492 kN, đúng là 2,49174…), ghi "=" khi số đúng tuyệt đối.
- D3 (rà soát lần 3, trang 3–4; thẩm mỹ, không đổi số liệu):
  - Nhãn chữ trên hình tự tránh chồng: mỗi nhãn có vài chỗ đặt thử, chọn chỗ không chạm gối, mũi tên, cung mômen, dải q và chữ đã đặt; không có chỗ trống thì chọn chỗ chồng ít nhất. Tĩnh học dùng hàng đợi nhãn trong `js/bai-toan.js`; Uốn dùng `TikzVe.placer`.
  - Chữ vắt qua đường gióng thì có nền trắng che đường gióng (đường gióng không cắt qua chữ). Số đo góc của lực xiên đặt trong góc, không chạm mũi tên.
  - Đường kích thước (`TikzVe.dimLayout`, dùng chung Tĩnh học và Uốn): đoạn đủ chỗ ghi số ở giữa; đoạn ngắn thì mũi tên đặt ngoài, số ghi cạnh đầu mũi tên hoặc xuống dưới đường; số không chồng số, không bị đường gióng cắt.
  - Biểu đồ Uốn: Q không đổi trên một đoạn (hoặc nhiều đoạn liền nhau cùng giá trị) ghi một số ở giữa; đoạn Q bậc nhất ghi hai đầu; M ghi tại các điểm và cực trị. Nhãn chật thì dời xa trục hoặc sang bên, có đường dẫn mảnh về điểm của nó. Bỏ khoảng trắng thừa dưới biểu đồ cuối.
  - Nhiều lực P đứng sát nhau (Uốn): hình tự thêm chỗ phía trên dầm cho các hàng tên lực.
  - Nút "Phóng to" ở góc hình công cụ và hình bài tập; bấm vào hình minh họa cũng mở. Hộp thoại có "To hơn", "Nhỏ lại" (1×, 1,5×, 2×, 3×), "Đóng" (hoặc phím Esc).
  - Đã thử dữ liệu bất lợi: lực cách gối 0,1 m (L = 4 m, P = 19,44 kN), bốn tải trong 0,9 m, đoạn 0,2 m cạnh đoạn 4,5 m, ngàm có lực và mômen sát nhau.
- D4 (rà soát lần 3, trang 4; bố cục, không đổi nội dung):
  - "Làm thử 1 bài" từ 1100 px: hình bên trái, dính khi cuộn; câu hỏi khởi động (Uốn) và các bước hướng dẫn bên phải, nút Tiếp nằm trong màn hình đầu (1366×768). Câu hỏi khởi động Uốn chuyển ra ngoài khung công cụ (`#uon-warmup` đứng trước `#uon-panel`).
  - Dưới 1100 px (điện thoại, máy tính bảng): ở chế độ làm thử, ẩn các nút chọn cách học và ghi chú dấu dưới hình để câu hỏi nằm ngay dưới hình; "Đổi dữ kiện" mở lại toàn bộ công cụ.
  - Nhãn "Mở rộng (không bắt buộc để thi)" đổi thành "Mở rộng (có trong giáo trình)": các phần này đều có trong giáo trình.
- D5 (thẩm mỹ chung, không đổi nội dung):
  - Một màu nhấn cho cả 4 chương (`--mod-1` … `--mod-4` = `--c-primary`). Lý do: xanh lá, cam, tím đã mang nghĩa trên hình (mômen, cảnh báo, mặt cắt); bốn màu chương làm trang sặc sỡ và dễ nhầm nghĩa.
  - Hero các trang: nền xanh đậm phẳng (`--c-navy`), lưới giấy kỹ thuật mờ, bỏ quầng sáng và bóng chữ.
  - Trang chủ: tiêu đề "Cơ ứng dụng C" chữ thường, dòng phụ "Học từ căn bản"; hình máy nén trên dầm (hinh/nl-uon.svg) như tờ bản vẽ bên phải (ẩn dưới 560 px). Thẻ chương có hình thiết bị Nhiệt lạnh của chương (hinh/nl-*.svg), nút "Vào học" luôn ở đáy thẻ; 2 cột, 4 cột từ 1600 px.
  - Lộ trình 5 bước: thẻ không tràn khung; công thức trong thẻ nhỏ hơn một chút.
- E1 (rà soát lần 4, trang 2–6; độ chính xác khoa học, không đổi công thức, hệ số hay đáp số giáo trình):
  - Chọn kích thước (Uốn, Xoắn): kích thước tối thiểu in 6 chữ số thập phân (ví dụ D<sub>min</sub> ≈ 10,000333 cm), không in số đã làm tròn xuống như một kết luận "D ≥ …". Kích thước chọn theo bước 0,001 cm, làm tròn LÊN, rồi tính lại W (hoặc W<sub>ρ</sub>, J<sub>ρ</sub>) bằng chính công thức của bài để chắc chắn thỏa. Chữ nhật h = k·b: chọn b trước, h tính từ b đã chọn. Vành khăn: D làm tròn lên, d = η·D làm tròn xuống (ống dày hơn nên bền hơn), ghi tỉ số d/D thực tế; ghi chú "giữ D cố định mà tăng d thì thành ống mỏng đi, khả năng chịu uốn giảm".
  - Nút "Dùng kích thước này để kiểm tra" (Uốn) nhập kích thước đã chọn vào ô kiểm tra bền và chạy kiểm tra.
  - Dòng "Tham khảo – tính chính xác có π" của vành khăn có thừa số (1 − η⁴).
  - Tải [Mz] cho phép làm tròn XUỐNG khi in, để không vượt giới hạn.
  - |M<sub>x</sub>|<sub>max</sub> = 0 (tải đặt ngay tại gối): không in "D ≥ 0"; ghi "tải truyền trực tiếp vào gối, dầm không bị uốn trong mô hình này; điều kiện bền uốn chưa đủ để chọn kích thước". Thanh so sánh ở 0 %.
  - Kết luận theo công thức giáo trình ghi rõ tên công thức ("Theo công thức giáo trình (W<sub>x</sub> ≈ 0,1D³): …"). Khi công thức có π cho kết luận khác, khung màu chỉ mang kết luận theo giáo trình; bảng đối chiếu hai dòng (Giáo trình / Đối chiếu, mỗi dòng có "✔ Thỏa" hoặc "✘ Không thỏa") đứng ngay dưới, ngoài khung. Hai số đem so sánh in cùng số chữ số (0,022001 không in thành 0,022).
  - Xoắn: ô đơn vị của [θ] ghi "Đơn vị của số em nhập ở ô [θ]"; đổi đơn vị không tự đổi số đã nhập (0,022 rad/m ≈ 1,26051 độ/m).
  - Tĩnh học: tên điểm giữa dầm của đề (trường `pts`) chỉ giữ khi tại đó vẫn có tải và không trùng gối; tên đã dùng không cấp lại cho điểm khác. Dời gối A tới 1 m ở Ví dụ 1: đầu trái thành D, B vẫn ở 5 m. Dời P khỏi 5 m: bỏ nhãn B (không để nhãn ở chỗ không còn tải).
  - Ví dụ hướng dẫn từng bước: điểm đặt P = 14 kN là C (AC = 3 m). Nút "Giải tiếp ví dụ này" mở lời giải ở bước 6 "Đếm số ẩn"; nút "Xem lại 5 bước nhận dạng" mở lại các bước đã làm. Lời giới thiệu công cụ không gọi sẵn gối di động là B.
  - Kiểm thử chống tái phát: tests/gioi-han.test.js (kích thước chọn nhập lại đều thỏa cho tròn, ống η 0,5 / 0,6 / 0,75, chữ nhật k 1,5 / 2 / 3; trường hợp M = 0; bảng đối chiếu Xoắn), tests/tinh-hoc.test.js (không trùng tên khi dời gối, tải trong cả 4 ví dụ).
- E2 (trang chủ và đầu trang chương; yêu cầu 19/12 mục II–III, rà soát lần 4 trang 9; không đổi nội dung bài học):
  - Trang chủ nền trắng, chữ xanh đậm: "Cơ ứng dụng C / Học từ căn bản. Hiểu từng bước. / Một máy nén đặt giữa dầm. Mỗi gối đỡ phải chịu bao nhiêu lực?", một câu nói Tĩnh học tìm lực gối đỡ, Uốn kiểm tra dầm đủ bền. Nút chính "Bắt đầu với Tĩnh học", nút phụ "Xem 4 chương". Hình máy nén (hinh/nl-uon.svg) kèm giả thiết: hai gối ở hai đầu, máy nén là lực tập trung giữa nhịp, bỏ qua trọng lượng dầm.
  - Bỏ các câu lặp "4 chương". Mục "Chọn chương": 4 thẻ cùng khung hình (cao 200 px), cùng bố cục: số chương, tên, câu hỏi dẫn dắt, "Em trả lời bằng: …", nút "Vào học". 4 cột từ 1100 px, 2 cột từ 640 px.
  - Câu hỏi của từng chương (của thầy): 1 "Vì sao giá đỡ có thể giữ được máy nén?", 2 "Thanh treo có chịu được tải trọng hay không?", 3 "Trục truyền động chịu mômen xoắn như thế nào?", 4 "Dầm đỡ máy có đủ bền hay không?". Câu hỏi cũng đứng ở đầu trang chương.
  - "Học tiếp" chỉ hiện khi máy có bài làm đã lưu thật (khóa `cudc-v1:lt:*`, `cudc-v1:quiz:*` của A9); ghi đúng số câu trắc nghiệm đã chọn, số bài tự luyện đã bấm kiểm tra và đang làm dở. Không có dữ liệu thì không hiện.
  - Đầu trang chương nền trắng như trang chủ (thay nền xanh đậm D5); "Làm thử 1 bài" là nút xanh chính.
  - Bật "giảm chuyển động" trong hệ điều hành thì các lệnh cuộn của trang nhảy thẳng, không trượt.
  - Khoảng cách mới theo lưới 8 px.
- E3 (học từng bước; yêu cầu 19/12 mục IV, V, VIII; rà soát lần 4 trang 7–8; không đổi lời giải):
  - Ba nút cách học thống nhất ở Kéo – nén, Xoắn, Uốn, theo thứ tự: **Học từng bước** (nút chính khi chưa chọn), **Tự luyện**, **Xem lời giải đầy đủ** (thay "Hướng dẫn tôi vẽ", "Tôi tự vẽ/Tôi tự làm", "Vẽ biểu đồ …"). Nút của chế độ đang chọn thành nhãn nền xanh nhạt; ở chế độ học từng bước ghi "Đang học từng bước". Trên màn hình chỉ còn một nút xanh là nút Tiếp.
  - Câu hỏi dự đoán (khung "Em đoán trước", `window.Predict` trong js/main.js): Kéo – nén bước 1 "Biểu đồ N<sub>z</sub> bắt đầu vẽ từ đầu nào?" [Đầu trên][Đầu dưới]; mỗi đoạn ngay sau một lực "Đoạn CD chịu kéo hay nén?" [Kéo][Nén][Nội lực bằng 0]; Xoắn mỗi đoạn ngay sau một mômen "M<sub>z</sub> trên đoạn … mang dấu gì?" [Dương][Âm][Bằng 0]. Trả lời đúng: hiện phép tính (ví dụ N<sub>z</sub> = 20 − 30 = −10 kN → nén; P3 = 15 kN ở D nằm ngoài phần đang xét) và mở phần giải thích. Chưa trả lời thì hình chưa vẽ đoạn đó (không lộ đáp án). Không bắt buộc: có "Bỏ qua, xem giải thích".
  - Ba mức gợi ý cho mỗi câu: nguyên lý → làm bước nào (cắt ở đâu, phần giữ lại có những lực nào) → phép tính. Chọn sai: chỉ nói nguyên nhân khi dữ liệu xác định được (chọn 0 khi phần đang xét có lực); còn lại gợi ý tự kiểm tra dấu từng lực.
  - Thanh "Bài mở đầu": "Nhìn hình, rồi làm từng bước ở phần hướng dẫn" (trước ghi "bên dưới" trong khi hướng dẫn ở bên phải).
  - Ghi chú dưới hình Kéo – nén: hai mũi tên hai bên thanh tại một điểm là một lực P (vẽ tách đôi để không che thanh).
- E4 (hình vẽ và trình chiếu; yêu cầu 19/12 mục VI, X; không đổi số liệu):
  - Mômen tập trung sát đầu dầm (Tĩnh học, Uốn): nửa vòng không vượt ra ngoài đầu dầm. Còn chỗ thì thu nhỏ bán kính để hai chân cung nằm trên dầm; sát hẳn đầu dầm (dưới 9 px trên hình) thì vẽ nửa vòng đứng phía ngoài đầu dầm, như mômen ở ngàm, cùng chiều quay. Tên điểm ở đầu đó đặt dưới dầm phía trong.
  - Nút "Trình chiếu" trên thanh đầu trang (từ 1024 px): chữ lớn 125 %, khung rộng tới 1600 px, ẩn thanh mục lục, chân trang và đường dẫn; nhớ trong phiên làm việc của trình duyệt. Bấm lại để thoát.
  - Phím ← / → chuyển bước của khung hướng dẫn đang thấy trên màn hình (Trước / Tiếp). Không chạy khi đang gõ vào ô nhập hoặc chọn trong danh sách, khi đang mở hộp thoại phóng to, và không tự "Làm lại" ở bước cuối.
- E5 (kiểm thử 9 cỡ màn hình 320–1920 px; bố cục, không đổi nội dung): khung hướng dẫn Tĩnh học không tràn ngang ở 320 px; dưới 1100 px thanh Trước / Tiếp của khung hướng dẫn dính ở đáy màn hình; nút "Xóa" tải cao 36 px, nút "Phóng to" tối thiểu 32 px (40 px trên màn hình cảm ứng); tiêu đề hình chừa chỗ cho nút "Phóng to".
- Khung mới (nhánh `khung-moi`, 20/12/2026; giảng viên duyệt trang Uốn ngày 20/12, đã áp cho cả 4 chương và trang chủ; **chưa lên main**):
  - Trang chương có `<main class="khung">`, 3 tab **Học · Làm bài · Tra cứu** (`js/khung.js`, `css/khung.css`). Bỏ thẻ "Học theo N bước" và thanh mục lục neo.
  - Một khối công cụ duy nhất (`#uon-tool`) được chuyển giữa tab Học và tab Làm bài; dùng các nút sẵn có của công cụ nên lời giải, đáp số không đổi.
  - Tab Học: bài mở đầu (câu khởi động, rồi các bước học từng bước). Mỗi bước là một thẻ: một quy tắc ngắn và một câu hỏi bấm chọn (`stepCard` trong js/uon.js, chỉ là chữ hướng dẫn); làm đúng mới mở nút Tiếp và phần "Xem cách làm trên bài này"; gợi ý mức 3 nêu đáp án.
  - Tab Làm bài: đề mẫu vẽ sẵn kèm lời giải; phần nhập số gập vào nút "Tự tạo bài toán" (giảng viên đặt tên ngày 20/12; trước là "Đổi số liệu"); công tắc "Tự làm / Xem giải"; ô "Chọn đề khác" thay 8 nút đề; nút "Kiểm tra bền · chọn kích thước"; bài tập tự luyện hiện từng bài qua ô "Chọn bài".
  - Tab Tra cứu: 5 công thức đóng khung, dấu cần nhớ, ký hiệu, nút "Bảng dấu toàn môn" (trang riêng `bang-dau.html`), lý thuyết đầy đủ gập sẵn.
  - Cỡ chữ trong khung: 14 / 16 / 18 / 24 px; nút, ô chọn, ô nhập cao tối thiểu 44 px. Nút "Vẽ sơ đồ tĩnh" đổi thành "Vẽ sơ đồ".
  - Địa chỉ `#lam-bai`, `#tra-cuu` mở thẳng tab; địa chỉ của một mục trong tab (ví dụ `#bai-tap`) mở tab chứa mục đó.
  - Sửa lỗi chung cho mọi trang: menu điện thoại nền đặc, phần trang phía dưới tối đi; thanh mục lục vuốt ngang mờ dần ở mép và có mũi tên › khi còn mục bên phải.
  - Kéo – nén, Xoắn: giống Uốn (`#nz-tool`, `#mz-tool`). Học từng bước 8 thẻ: bước đã có câu hỏi dự đoán theo số liệu giữ câu đó, bước còn lại có câu hỏi khái niệm (`stepCard` trong js/keo-nen.js, js/xoan.js); thêm một dòng quy tắc. Ví dụ giáo trình ở phần Ứng suất / Tính τ thành ô "Chọn ví dụ giáo trình". Nút "Vẽ sơ đồ thanh", "Vẽ sơ đồ trục" đổi thành "Vẽ sơ đồ".
  - Tĩnh học: tab Học là ví dụ mẫu 5 bước nhận dạng; mỗi bước thêm quy tắc và câu hỏi (`TINH_CARDS` trong js/khung.js), giải thích của bước chỉ hiện khi chọn đúng. "Giải tiếp ví dụ này →" sang tab Làm bài, bắt đầu ở bước lập phương trình. Tab Làm bài: đề mẫu đã giải phóng liên kết; công tắc "Tự làm" (ẩn hệ phương trình viết sẵn, mở lời giải từng bước) / "Xem giải" (mở hết các bước); 5 bước nhận dạng gập sẵn, có nút xem lại; nút "Nhập lại ví dụ mẫu" đổi thành "Ví dụ mẫu"; trắc nghiệm 8 câu gập ở cuối tab (id `trac-nghiem`, mục bài tập tự luyện giờ là `#bai-tap`).
  - Tra cứu mỗi chương: công thức đóng khung lấy từ công thức đã có trong trang, dấu cần nhớ, ký hiệu, nút Bảng dấu, một dòng "Công cụ ở tab Làm bài làm được", lý thuyết đầy đủ gập sẵn.
  - Trang chủ: tiêu đề, nút "Học tiếp" (chương xa nhất đã bắt đầu; làm hết bài thì sang chương sau; chưa có gì thì "Bắt đầu học · Chương 1"), 4 thẻ chương có thanh tiến độ (số bài tự luyện đã bấm "Kiểm tra đáp án" / tổng số bài, đọc từ localStorage, `js/trang-chu.js`), nút "Bảng dấu toàn môn". Bỏ hình dầm đầu trang và bảng dấu trên trang chủ.
  - Địa chỉ cũ `#tu-tao…`, `#tu-luyen` mở tab Làm bài; `#huong-dan` mở tab Học.
  - Màu phản lực trên hình: giữ **đỏ** như tập bài giảng (giảng viên chọn ngày 20/12, "cho dễ thấy"), dù quy ước chung của khung là xanh = (+), đỏ = (−).
  - Hiệu chỉnh 20/12 (HANDOFF mục 14): câu hỏi trong thẻ học theo trình tự Quan sát → Dự đoán → Trả lời → Phản hồi → Hiện minh họa → Giải thích; quy tắc và hình của bước chỉ hiện sau khi trả lời đúng; mỗi phương án sai có nhận xét riêng; thứ tự phương án đảo theo lượt, chấm theo mã phương án. Trang chủ đầu trang navy, hình máy nén 3 cách nhìn, 4 chương lưới 2 × 2.
  - Hiệu chỉnh chuyên sâu 20/12 (HANDOFF mục 15): ở Tự làm, hình chỉ có đề (vật, liên kết, ngoại lực, kích thước); kết quả hiện theo phần em đã làm đúng hết hoặc khi bấm Xem đáp số. Không đổi ký hiệu, quy ước dấu hay phạm vi công cụ. Bảng kết quả trên điện thoại hiện thành thẻ (cùng số liệu của bảng).
  - D6 (rà soát lần 5, HANDOFF mục 16): Tự làm dùng một trạng thái lộ đáp án chung; công cụ tính phụ hỏi "Tiếp tục tự làm / Xem giải"
    trước khi hiện nội lực. Hai công thức khác kết luận thì thẻ cảnh báo hổ phách đứng đầu (kết luận bài tập vẫn theo giáo trình).
    Hình Kéo – nén ghi "Bước nhảy ±P kN" cạnh ngoại lực (dấu bước nhảy theo docs/02 mục 4: lực kéo dương, lực nén âm); ô nhập vẫn chọn
    "Kéo (+) / Nén (−)". Hình hướng nhìn M<sub>z</sub> chỉ minh họa câu "nhìn vào mặt cắt ngang" của docs/03 mục 3, không thêm quy ước
    "nhìn từ đầu trái/phải".
