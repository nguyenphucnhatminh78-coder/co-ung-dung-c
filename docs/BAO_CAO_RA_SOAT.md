# Báo cáo rà soát và hiệu chỉnh D7 — 23/12/2026

**Trạng thái (cập nhật 24/12/2026):** đợt 23/12 **đã gộp main** ngày 23/12/2026 lúc 15:19 UTC qua PR #57 (main `9622c5f`), GitHub dựng trang thành công,
theo lệnh "Đưa lên" của giảng viên lúc 15:17 UTC. Bản trước đó (main `cc17894`) sao lưu ở nhánh `claude/web-tham-my-ygzx7y-sao-luu-d7`.
Đợt sửa 24/12 sáng (mục K) và đợt sửa theo rà soát độc lập 24/12 (mục L) **đã gộp main** ngày 24/12/2026 lúc 09:53 UTC qua PR #58
(main `5414039`), GitHub dựng trang thành công, theo lệnh "Đưa lên" của giảng viên lúc 09:52 UTC. Bản trước đó (main `9622c5f`) sao lưu ở nhánh
`claude/web-tham-my-ygzx7y-sao-luu-2312`.

Đợt 23/12 làm trên nhánh `khung-moi`, tính từ main `cc17894`.
Theo hai bản yêu cầu của giảng viên ngày 23/12/2026: "Hoàn thiện website — tự kiểm tra, tự sửa đến khi đạt" (11:54, việc 6 đã bỏ lúc 12:03)
và "Nhiệm vụ D7 – hiệu chỉnh trước phản biện và phát hành" (12:12). Bước làm tròn ô "Chọn kích thước": 0,1 cm (giảng viên chọn 13:33).

---

## A. Lỗi tìm thấy và nguyên nhân

| # | Lỗi | Nguyên nhân |
|---|---|---|
| 1 | **Xoắn Bài 11 (Hình 8.30):** nhập d = 9,08 cm được chấm đúng, nhưng τ = 1200/(0,2·9,08³) ≈ 8,015 > [τ] = 8. | Ô d<sub>min</sub> chấm theo dung sai 2 % quanh giá trị tính được, không thay kích thước vào điều kiện bền. |
| 2 | **Uốn Bài 3 (Hình 6.20):** 12,88; 12,89 được chấm đúng, nhưng σ ≈ 14,040 và 14,008 > [σ] = 14. | Như trên. |
| 3 | Xoắn Bài 8: M<sub>z,max</sub> cho phép nhận cả số lớn hơn 6,144 kN·mm (đến +2 %). | Câu "tải cho phép lớn nhất" chấm như giá trị tính được. |
| 4 | Số in quá nhiều chữ số (12,89232; 156,312271; 0,009549…), "chọn theo bước 0,001 cm", thẻ "Kích thước theo giáo trình chưa đủ…". | Hàm in giữ 6 chữ số; chọn kích thước theo bước 0,001 cm. |
| 5 | Lời bình về giáo trình trên trang ("giáo trình in thiếu dấu phẩy", "lại cho d = 0,6D", "sách làm tròn ghi 1,59 cm" — sách in 1,6). | Ghi chú cũ đặt trong đề, đáp số. |
| 6 | 10 bài Uốn: website ghi phản lực âm, giáo trình ghi độ lớn, không có câu giải thích. | Chưa có. |
| 7 | Lộ trình: Uốn mục 2–4 bấm không phản hồi; Tĩnh học trông như nút nhưng không bấm được. | Mục chưa tới bị bỏ qua lặng lẽ; Tĩnh học dùng thẻ tĩnh. |
| 8 | Hình "Hướng dẫn vẽ M<sub>z</sub>" (Xoắn) lòi 15 px khỏi thẻ ở 390 px; nút Tiếp (Tĩnh học) tràn ở 320 px; liên kết "Bảng dấu toàn môn" cao 18 px. | Luật CSS cho hình tràn mép dùng cho mọi `svg.nz-svg`; khoảng cách nút cố định. |
| 9 | **Nút "Phóng to" đè nhãn P₂** trên 14 hình bài tập Uốn (ảnh `docs/anh-ra-soat/truoc-1366-uon-bai1a-hinh.jpg`). | Nút đặt tuyệt đối ở góc trên phải hình. |
| 10 | Gợi ý câu khởi động Uốn khi nhập 10 lộ "15 + 5". | Lời nhận xét viết sẵn chứa đáp số. |
| 11 | Ví dụ trọn vẹn Uốn ghi "W<sub>x</sub> = 666,67" (số đã làm tròn mà dùng "="). | Chép số làm tròn vào bước sau. |
| 12 | Công cụ Uốn, Xoắn: ô mặt cắt, [σ], [τ] để trống, Lộ trình Uốn phần 5–7 dừng ở ô trống. | Chưa có số điền sẵn. |
| 13 | (Lượt phản biện) nút "Dùng kích thước này để kiểm tra" làm tròn b, d theo hướng yếu đi; "Tính F" điền F 3 chữ số; Xoắn \|M<sub>z</sub>\|<sub>max</sub> = 0 ra "D = 0", NaN; tổng ΔL, φ ghi "=" với các số hạng đã làm tròn. | Làm tròn gần nhất thay vì lên/xuống; thiếu nhánh M = 0. |

## B. Đã sửa (8 nhóm commit trên `khung-moi`)

1. `fa0d084` Lộ trình bấm được và có báo; hình Xoắn trong thẻ; nút Tiếp ở 320 px; bỏ liên kết 18 px; HANDOFF mục 13–17 ghi đúng đã lên main.
2. `ebba4c2` Câu "Hai kết quả là một" dưới 10 bài Uốn khác dấu; lời ghi trung tính; gợi ý không lộ đáp số (dùng đúng câu giảng viên đưa); nút Phóng to lên hàng riêng; docs/06; kiểm thử đối chiếu độc lập.
3. `8a7f840` **Ba loại câu số** (giá trị tính được / kích thước chọn / tải cho phép); lời giải "Theo giáo trình" → "Chọn" → đổi kN·m sang kN·cm → kiểm tra lại; so sánh có π gấp vào "Mở rộng (không bắt buộc)"; quy tắc ghi số; Xoắn Bài 11 ghi rõ mô hình trong công cụ.
4. `1b0e362` Điền sẵn: Uốn tròn đặc D = 12 cm, [σ] = 20 kN/cm² (Ví dụ 7, Hình 6.17); Xoắn d = 7,5 cm, [τ] = 12 kN/cm² (Ví dụ 8, Hình 8.18).
5. `cf23682` Ví dụ trọn vẹn Uốn bước 5–7; "Cách sửa từng bước" hiện dần ở Làm bài cả 4 chương (điểm → cánh tay đòn → phương trình → tự giải).
6. `adaf0ae` Bước 0,1 cm cho ô Chọn; `tests/trinh-duyet/ra-soat.mjs`; `tests/chay-tat-ca.mjs`.
7. `baa5169` Sửa theo vòng chạy 1 (chỉ số KaTeX dưới 12 px trong chữ mới; Lộ trình Uốn phần 5, 6 sau khi đã chọn kích thước); docs/06 cập nhật.
8. `306f024` Sửa 9 chỗ của lượt phản biện; docs/05 mục D.4; HANDOFF mục 18; `tests/hoi-quy-d7.test.js` (25 ca).

## C. Thay đổi liên quan công thức, kết quả số, nội dung giáo trình (để giảng viên duyệt)

**Không đổi công thức, hệ số, đáp số tính được, quy ước dấu, ký hiệu, dung sai chấm giá trị tính được.** Đối chiếu độc lập vẫn khớp 100 % (mục D).

| Thay đổi | Căn cứ |
|---|---|
| Ô mới "Chọn D / d / h, làm tròn lên" ở Uốn Bài 2, 3, 6; Kéo – nén Bài 2, 4; Xoắn Bài 11. Đáp án: 11,3; 12,9; 11,6; 1,6; 2; 9,1 cm. Chấm bằng điều kiện bền của giáo trình, nhỏ nhất theo bước 0,1 cm. | Yêu cầu D7 mục II (ba loại câu); bước 0,1 cm giảng viên chọn 13:33. |
| Số lẻ hơn bước mà đủ bền (ví dụ 9,09; 12,90 coi là 12,9) → nhắc làm tròn lên, chưa chấm sai. Số đủ bền theo công thức có π (Uốn Bài 3: 13,0; Xoắn Bài 11: 9,2) → nhận, kèm câu "Đúng nếu em dùng công thức chính xác có π". | Giữ cách nhận đáp số có π đã có từ 15/12/2026. **Xin thầy xác nhận** có giữ cách nhận này cho ô Chọn không. |
| Xoắn Bài 8: M<sub>z,max</sub> cho phép > 6,144 kN·mm không còn được nhận (6,14 vẫn nhận). | Yêu cầu D7 mục II, loại C. |
| Chữ nhật b = h/k (Uốn Bài 2): chọn h trước (h = 11,3 cm, b ≈ 7,533 cm) thay cho chọn b trước. | Yêu cầu 11:54 việc 2 ghi "Chọn: h = 11,3 cm". |
| Kéo – nén "Tính F" hiện F ≈ 3,142 cm² nhưng vẫn điền 3,1416 để tính. Đề Tĩnh học Ví dụ 1 giữ số đúng 0,54936 kN/m, 0,7848 kN (đổi N → kN, không làm tròn). | Không đổi số liệu đề. |
| Ví dụ trọn vẹn Uốn: chọn D = 18,9 cm (trước: 18,821 cm). Dữ liệu 10 × 20 cm, [σ] = 3 kN/cm² giữ nguyên, ghi là số liệu minh họa. | Yêu cầu D7 mục IV; bước 0,1 cm. Dữ liệu chờ thầy quyết (yêu cầu 11:54). |

## D. Bảng đối chiếu độc lập 34 bài

`tests/doi-chieu-doc-lap.test.js` tự giải lại 34 bài bằng phương trình cân bằng, Nz/Mz/Qy/Mx, công thức giáo trình (không gọi hàm giải của website),
so với đáp án website chấm và với đáp số in trong giáo trình. Kết quả: **Tĩnh học 12/12, Kéo – nén 63/63, Xoắn 75/75, Uốn 66/66 khớp (217/217).**
Dấu và kết luận bền khớp hết. Hai chỗ lệch 2,3·10⁻⁶ tương đối (Kéo – nén Bài 2b, 4b: website dùng F = 3,1416 cm², bản độc lập dùng π·d²/4) nằm trong dung sai so sánh 10⁻⁵, nhỏ hơn rất nhiều dung sai chấm 4 %.
Câu chọn kích thước: hàm chấm nhận số độc lập và loại số nhỏ hơn 0,1 cm ở cả 6 bài.
Bảng đầy đủ: [`docs/BANG_DOI_CHIEU_34_BAI.md`](BANG_DOI_CHIEU_34_BAI.md).

| Ca giảng viên nêu | Giá trị | Kết quả chấm mới |
|---|---|---|
| Xoắn Bài 11, d = 9,08 | τ ≈ 8,0148 > 8 | Không đúng: "ứng suất vẫn vượt giới hạn cho phép" |
| Xoắn Bài 11, d = 9,09 | τ ≈ 7,988 ≤ 8 | Nhắc làm tròn lên theo bước 0,1 cm |
| Xoắn Bài 11, d = 9,1 | τ ≈ 7,962 ≤ 8 | Đúng |
| Uốn Bài 3, D = 12,88 / 12,89 | σ ≈ 14,040 / 14,008 > 14 | Không đúng |
| Uốn Bài 3, D = 12,90 | σ ≈ 13,975 ≤ 14 | Đúng |
| Uốn Bài 3 với π, D = 13,0 | σ ≈ 13,906 ≤ 14 | Đúng, kèm câu về công thức có π |

## E. Ảnh trước / sau (390 px và 1366 px)

Thư mục `docs/anh-ra-soat/` (trước = main cc17894, sau = khung-moi):

| Cảnh | Trước | Sau |
|---|---|---|
| Uốn Bài 3: lời giải chọn kích thước, 390 px | `truoc-390-uon-bai3-loigiai.jpg` (thẻ "chưa đủ", 12,89232) | `sau-390-uon-bai3-loigiai.jpg` ("Theo giáo trình / Chọn") |
| Uốn Bài 3: nhập 12,88, 390 px | `truoc-390-uon-bai3-cham-12-88.jpg` (✔ xanh) | `sau-390-uon-bai3-cham-12-88.jpg` (✘, σ ≈ 14,04 > 14) |
| Xoắn Bài 11: lời giải, 390 px | `truoc-390-xoan-bai11-loigiai.jpg` | `sau-390-xoan-bai11-loigiai.jpg` |
| Ví dụ trọn vẹn Uốn bước 7, 390 px | `truoc-390-uon-vidu-buoc7.jpg` | `sau-390-uon-vidu-buoc7.jpg` |
| Tĩnh học: Lộ trình, 390 px | `truoc-390-tinh-hoc-lotrinh.jpg` | `sau-390-tinh-hoc-lotrinh.jpg` (báo "Em làm xong bước 1 … trước") |
| Uốn Bài 1a: hình, 390 px và 1366 px | `truoc-390-…`, `truoc-1366-uon-bai1a-hinh.jpg` (Phóng to đè P₂) | `sau-390-…`, `sau-1366-uon-bai1a-hinh.jpg` |
| Uốn Bài 3: lời giải, 1366 px | `truoc-1366-uon-bai3-loigiai.jpg` | `sau-1366-uon-bai3-loigiai.jpg` |

## F. Kết quả kiểm thử

Một lệnh: `node tests/chay-tat-ca.mjs` (tự bật máy chủ tĩnh; cần Playwright cho phần trình duyệt). Gồm 9 bộ Node và 5 bộ trình duyệt.

Hai lần chạy liên tiếp trên mã cuối (sau lượt phản biện), ngày 23/12/2026: **14/14 bộ đạt cả hai lần.**

| Bộ | Lần 2 | Lần 3 |
|---|---|---|
| 9 bộ Node: cham-diem, d6-bien, d6-tinh-toan, doi-chieu-doc-lap, gioi-han, hieu-chinh-20-12, hoi-quy-d7, tinh-hoc, tu-lam | đạt | đạt |
| trinh-duyet/giao-dien.mjs | đạt (194 s) | đạt (187 s) |
| trinh-duyet/goi-y-trang-thai.mjs | đạt | đạt |
| trinh-duyet/lo-dap-an.mjs | đạt | đạt |
| trinh-duyet/ra-soat.mjs | đạt (437 s) | đạt (412 s) |
| trinh-duyet/tu-lam.mjs | đạt | đạt |

Tiêu chí của `tests/trinh-duyet/ra-soat.mjs` (lần chạy cuối, có so với bản trước bằng `--so-voi`):

| Tiêu chí | Nội dung | Kết quả |
|---|---|---|
| a | 14 trang × 320/390/1280: lỗi JS, tràn ngang, ảnh hỏng, phần tử lòi khỏi thẻ, NaN/undefined/null/LaTeX thô | 210 kiểm tra, 0 sai |
| b | Đi hết các bước Học 4 chương (trả lời câu đoán), mọi mục Lộ trình có phản hồi, mở mọi lời giải | 63 kiểm tra, 0 sai |
| c | 34 bài: nhập đúng → đúng hết; đổi dấu → "Sai dấu"; chữ, ô trống, số âm, 1e400 không hỏng; sửa rồi chấm lại | 331 kiểm tra, 0 sai |
| d | Phản lực, đáp số khớp bảng giáo trình | `doi-chieu-doc-lap.test.js` 217/217 |
| e | Quy tắc ghi số trên trang và trong mọi đề, lời giải | 80 kiểm tra, 0 sai |
| f | Câu "Hai kết quả là một" đúng 10 bài, đúng một lần | 15 kiểm tra, 0 sai |
| h | Chuỗi Xem giải → Tự làm → Đổi đề → Phóng to → Thu nhỏ → Kiểm tra → Sửa → Xem giải → Tự làm không lộ đáp án | 26 kiểm tra, 0 sai (thêm `tu-lam.mjs`, `lo-dap-an.mjs`) |
| i | Chiều cao tab ở 390 × 844 (Học ≤ 2,5; Làm bài ≤ 3; Tra cứu ≤ 4 màn hình); cỡ chữ, vùng bấm ≥ 44 px, một nút chính mỗi màn hình, ghi chú ≤ 2 dòng không tệ hơn bản trước | 68 kiểm tra, 0 sai |
| j | Mọi kiểm thử cũ | đạt (bảng trên) |
| VII | 10 cỡ màn hình 320×568 … 1920×1080: không lỗi, không tràn; trình chiếu 1366×768 giữ bước đang học | 98 kiểm tra, 0 sai |
| VIII | 25 ca hồi quy (`hoi-quy-d7.test.js`); nút, ô nhập không đè chữ hay nét vẽ trong hình; điều hướng tab | 25/25; 20 kiểm tra, 0 sai |

Vòng sửa – chạy: vòng 1 tìm 101 chỗ sai ở bài thử (phần lớn do bài thử đọc sai khung lời nhắn, 1 lỗi Lộ trình Uốn, 1 cỡ chữ), sửa xong vòng 2;
lượt phản biện tìm thêm 9 chỗ, sửa xong; sau đó lệnh chạy tất cả đạt hai lần liên tiếp.

## G. Chưa kiểm được

- Hình 1c (Uốn Bài 1c) và số liệu chỉ có trên hình: bản chữ của giáo trình không có hình; chiều tải đọc từ ảnh và đối chiếu bằng đáp số phản lực.
- Trình duyệt thật trên điện thoại (Safari iOS, Chrome Android): bài thử chạy Chromium giả lập khổ màn hình, chưa chạy trên máy thật.
- Thu phóng bằng hai ngón và bàn phím ảo che ô nhập: chưa đo tự động.
- Sơ đồ Xoắn Bài 8, 9, 11 (yêu cầu D7 mục VI): giáo trình không có đủ số liệu trên bản chữ (chiều dài, vị trí) nên chưa vẽ thêm.

## H. Việc cần giảng viên quyết

1. Ô "Chọn kích thước": có tiếp tục nhận số nhỏ nhất theo công thức có π (Uốn Bài 3 chọn 13,0; Xoắn Bài 11 chọn 9,2) không.
2. Ví dụ trọn vẹn Uốn (10 × 20 cm, [σ] = 3 kN/cm², số liệu minh họa): giữ, đổi sang một ví dụ giáo trình, hay bỏ.
3. Hướng nhìn φ ở Xoắn (đề xuất trước: biểu tượng mắt chỉ hướng nhìn).
4. Các "phát hiện mới" ở `docs/06_KHAC_BIET_VOI_GIAO_TRINH.md` mục 6 (33 dòng), trong đó: Uốn Bài 10 hỏi "tại A và E" nhưng đáp số là X<sub>B</sub>, Y<sub>B</sub>;
   Xoắn Bài 2 hỏi "Tính D" nhưng đáp số ghi d; Kéo – nén hai bài cùng số "Bài 6"; Xoắn Ví dụ 6 in [τ] = 10 N/cm².
5. Hai số giáo trình in nhỏ hơn số tính được (đã ghi ở docs/06, không bình luận trên trang): Uốn Bài 2 h ≥ 11,2 cm, tính được 11,2035 cm
   (với h = 11,2 cm, σ ≈ 16,02 > 16); Kéo – nén Bài 4 d ≥ 1,95 cm, tính được 1,95441 cm (với d = 1,95 cm, σ ≈ 16,07 > 16). Ô Chọn của website chấm 11,3 và 2 cm.

## I. Commit và tệp

Commit trên `khung-moi`: `fa0d084`, `ebba4c2`, `8a7f840`, `1b0e362`, `cf23682`, `adaf0ae`, `baa5169`, `306f024`, `d714c56`; gộp main thành một commit `9622c5f` (PR #57, 23/12).

Tệp đổi: `css/khung.css`, `js/bai-toan.js`, `js/keo-nen.js`, `js/khung.js`, `js/luyen-tap.js`, `js/uon.js`, `js/xoan.js`, `keo-nen.html`, `tinh-hoc.html`, `uon.html`.
Tài liệu: `docs/05_QUY_UOC_WEBSITE.md` (mục D.4), `docs/06_KHAC_BIET_VOI_GIAO_TRINH.md` (mới), `docs/HANDOFF_WEBSITE_CO_UNG_DUNG_C.md` (mục 13–18),
`docs/BANG_DOI_CHIEU_34_BAI.md` (mới), `docs/BAO_CAO_RA_SOAT.md` (tệp này), `docs/anh-ra-soat/` (16 ảnh).
Kiểm thử: `tests/doi-chieu-doc-lap.test.js`, `tests/hoi-quy-d7.test.js`, `tests/trinh-duyet/ra-soat.mjs`, `tests/chay-tat-ca.mjs` (mới); `tests/cham-diem.test.js`,
`tests/d6-tinh-toan.test.js`, `tests/gioi-han.test.js` (cập nhật theo cách hiển thị mới).

## J. Mức sẵn sàng

Đợt 23/12: đã gộp main và đang chạy cho sinh viên (PR #57). Các mục H vẫn chờ giảng viên quyết; website giữ nguyên hiện trạng ở các mục đó.
Đợt 24/12 (mục K, L): đã gộp main qua PR #58 (main `5414039`) theo lệnh "Đưa lên" của giảng viên.

## K. Đợt sửa 24/12/2026 (từ main `9622c5f`; đã gộp main qua PR #58, main `5414039`)

Theo tin giảng viên lúc 00:13 UTC ngày 24/12 (4 việc, không đổi nội dung chuyên môn, không đổi ký hiệu). Lỗi việc 1 và 3 đã dựng lại được trên main `9622c5f` trước khi sửa.

1. **Nút báo lỗi khi chưa có kết quả ứng suất.** Trước: Xoắn Kiểm tra bền, Tải trọng cho phép từng đoạn; Kéo – nén Kiểm tra bền, Biến dạng dài ΔL
   ném lỗi "Cannot read properties of null" (maxTau, maxAbs, rows) và không báo gì; Lộ trình bấm tiếp dù nút "-go" trước đó không ra kết quả.
   Sau: dừng, hiện "Hãy bấm Tính ứng suất trước (xem lại các ô báo đỏ).", đưa con trỏ tới ô báo đỏ (hoặc nút Tính ứng suất).
   Sửa tiết diện thì khu Chọn kích thước · Tải trọng cho phép ẩn theo như Kiểm tra bền. Uốn: ô dữ kiện trống ở Lộ trình phần 5–7 có lời nhắc dưới ô.
   Kiểm thử `tests/trinh-duyet/nut-bao-loi.mjs`: (a) Xoắn/Học: Lộ trình 2 → D = 0 (và để trống, "abc") → Lộ trình 3, 4, 5;
   (b) Kéo – nén/Học: Lộ trình 2 → F = 0 → Lộ trình 3 và 4; (c) Xoắn/Làm bài: Tính ứng suất tiếp → đổi D = 9 (và D = 0) → Tải trọng cho phép từng đoạn.
   Bản cũ sai 29 kiểm tra, bản mới đạt hết.
2. **Màu dự phòng.** 294 dòng có color-mix() đều có màu thường. Vì các dòng này đều có var(), trình duyệt cũ coi dòng là hợp lệ lúc đọc rồi bỏ trống
   lúc tính, nên một dòng màu đặt ngay trước trong cùng quy tắc sẽ bị xóa mất. Vì vậy màu thường được đặt ngay sau mỗi quy tắc, trong khối
   `@supports not (color: color-mix(…))` cùng bộ chọn: giữ đúng thứ tự ưu tiên CSS, trình duyệt mới bỏ qua. Màu tính bằng trình duyệt từ biến ở :root
   (`tools/mau-du-phong.mjs`, chạy lại sau mỗi lần sửa CSS). Kiểm thử: `tests/mau-du-phong.test.js` (mọi dòng có dự phòng) và
   `tests/trinh-duyet/mau-du-phong.mjs` (giả lập trình duyệt chưa có color-mix: nền thanh tiêu đề, chữ thương hiệu, nút menu và mọi phần tử của 6 trang
   cùng màu với trình duyệt mới; bỏ khối dự phòng thì sai hàng nghìn chỗ). Đợt rà soát độc lập (mục L, B8) thêm cả dòng màu thường ngay trước.
3. **Lời nhắn đơn vị.** "2,492 kN", "12 kN", "3,5cm"… báo "Chỉ nhập số, không ghi đơn vị (đơn vị đã ghi sẵn ở đề và bên cạnh ô)."; "1 0" vẫn báo khoảng trắng.
   `tests/sua-24-12.test.js` (19 ca).
4. **Độ nặng.** Cách chọn và gộp cụm công thức giữ nguyên; chỉ phần vẽ KaTeX được để tới khi phần đó hiện ra (tab chưa mở, bài chưa chọn, bước chưa tới,
   lời giải chưa xem, mục gập đang đóng), vẽ ngay trước khi trình duyệt vẽ trang; khi in trang thì vẽ hết. Công cụ chuyển giữa tab Học và Làm bài
   không bị quét lại. Nhãn hình và độ đậm công thức đọc một lượt rồi mới sửa, để trình duyệt không phải tính lại kiểu chữ nhiều lần.

   | Trang (CPU chậm 4 lần, 390 px) | Phần tử DOM trước → sau | Bấm Làm bài lần đầu trước → sau | Tải trang trước → sau |
   |---|---|---|---|
   | Uốn | 36.188 → 7.907 | 1.088 ms → khoảng 400 ms | 6,4 s → 1,9–2,1 s |
   | Xoắn | 29.238 → 8.415 | 885 ms → khoảng 330 ms | 4,2 s → 1,7 s |
   | Kéo – nén | 23.405 → 6.060 | 886 ms → khoảng 290 ms | 3,6 s → 1,4 s |
   | Tĩnh học | 12.407 → 6.709 | 623 ms → khoảng 420 ms | 1,9 s → 1,3–1,4 s |

   Kiểm thử `tests/trinh-duyet/ve-khi-hien.mjs`: cùng số công thức và cùng chữ của từng công thức như vẽ ngay (`?ve-ngay`) ở 6 trang;
   đi qua 3 tab, cuộn hết trang, chọn từng bài, mở đáp số, mở mọi mục gập: không chỗ nào hiện chữ thường thay cho công thức;
   bấm Làm bài lần đầu dưới 0,5 s ở 4 chương (trung vị 3 lần tải).

Kết quả chạy `node tests/chay-tat-ca.mjs` sau đợt 24/12: **19/19 bộ kiểm thử đạt** (12 bộ Node, 7 bộ trình duyệt).

Chưa kiểm được: trình duyệt cũ thật (đã giả lập), điện thoại thật; tốc độ đo trên máy chạy thử, máy của sinh viên có thể khác.

## L. Sửa theo kết quả rà soát độc lập 24/12/2026 (gốc main `9622c5f`; đã gộp main qua PR #58, main `5414039`)

Theo tin giảng viên lúc 07:52 UTC ngày 24/12. Không đổi nội dung chuyên môn, công thức, đáp số, ký hiệu, quy ước dấu.
Mỗi việc có ít nhất một kiểm thử mới: chạy trên main `9622c5f` thì SAI, trên nhánh thì ĐẠT (số "trước → sau" dưới đây là kết quả của chính kiểm thử đó).
Đáp số 34 bài không đổi; đối chiếu độc lập vẫn 217/217 khớp (`tests/doi-chieu-doc-lap.test.js`). Hai câu hỏi còn mở (ô "Chọn" nhận
kích thước tính theo π; số liệu ví dụ trọn vẹn Uốn) giữ nguyên như cũ.

| Việc | Trạng thái | Trước (main `9622c5f`) → sau | Kiểm thử mới |
|---|---|---|---|
| A1 Tĩnh học tràn ngang trên điện thoại | đã sửa | 60 đề ngẫu nhiên 3–6 tải, mở "Giải phóng liên kết" và "Xem tất cả", đo `documentElement.scrollWidth` so với bề rộng khung: 390 px tràn 52/60 đề (rộng nhất 578 px), 320 px tràn 59/60 → 0/60 ở cả hai. Phương trình dài xuống dòng tại dấu +, −, =, ⇔; dòng không xuống được thì cuộn ngang trong ô phương trình. Tiêu chí tràn của `ra-soat.mjs` đổi sang đo theo bề rộng khung (cả 4 chương). | `tests/trinh-duyet/tinh-tran.mjs` |
| A2 Nút im lặng (tình huống a, b, c) | đã sửa | Bấm Kiểm tra bền, Biến dạng, Tải trọng cho phép, Lộ trình khi chưa có ứng suất (D = 0, trống, "abc"; F = 0; đổi D sau khi tính): 48 kiểm tra sai → 0. Lộ trình dừng, hiện "Hãy bấm Tính ứng suất trước (xem lại các ô báo đỏ).", con trỏ tới ô báo đỏ. | `tests/trinh-duyet/nut-bao-loi.mjs` |
| A3 Nhãn trên hình đè nhau, bị cắt | đã sửa | 100 đề mỗi chương (1–6 tải, có tải trùng điểm và đoạn 0,1 m), nhãn đè > 18 % diện tích nhãn nhỏ hoặc ra ngoài khung. 390 px: Uốn 30/68 đề 1–4 tải và 24/32 đề 5–6 tải, Tĩnh học 5/68 và 17/32 → 0 ở mọi nhóm; 1280 px cũng 0. Đề 5–6 tải: không còn trường hợp sót. Cách sửa: đo hộp bao thật, dời nhãn tới chỗ trống gần nhất (so le theo chiều cao hoặc sang ngang), trị số biểu đồ và nhãn được dời có nền trắng mờ, nới khung hình theo chiều cao (Mx dưới không bị cắt); Tĩnh học: nhãn góc (45°) và nhãn tải lên lớp trên cùng nên mũi tên không đè. Hình bài tập giáo trình không dời nhãn nào. | `tests/trinh-duyet/nhan-hinh.mjs` |
| B1 "·" làm dấu ngăn trong công thức | đã sửa | 11 chỗ ở Kéo – nén, 10 ở Xoắn, 1 ở Uốn → 0. Ngăn bằng ";" hoặc dấu chấm, nằm ngoài công thức. | `tests/trinh-duyet/dau-ngan.mjs` |
| B2 Làm tròn số âm | đã sửa | fmt(0,0015) = 0,002 nhưng fmt(−0,0015) = −0,001 (4 chương) → làm tròn trị tuyệt đối rồi gắn dấu: fmt, fmtS, fmtD, fmtSig, fmt3, fmtIn. 312 số, kể cả số ở đúng ranh giới. | `tests/lam-tron-doi-xung.test.js` |
| B3 Phương trình lực xiên | đã sửa | ΣX, ΣY có lực xiên bị cắt 2–3 mảnh, chữ "·cos45°" nằm ngoài công thức → một công thức KaTeX: X_A + P_1 cos 45° − P_2 cos 30° = 0, dấu trừ của KaTeX. | `tests/trinh-duyet/luc-xien.mjs` |
| B4 Cách ghi số ở Xoắn | đã sửa | Số 0 thừa: 38,400; 8,110 → 38,4; 8,11. Bảng trộn chữ số KaTeX và chữ số font thường: 6/6 bảng Xoắn, 4/4 bảng Kéo – nén → 0 (ô số viết bằng KaTeX như ô có dấu). "0,022 rad/m ≈ 1,26051 độ/m" → "≈ 1,3 độ/m" (2 chữ số có nghĩa như số gốc). | `tests/trinh-duyet/cach-ghi-so.mjs` |
| B5 Đơn vị | đã sửa | "14·10⁷ N/m²", "N·m" in nghiêng N, m: 5 công thức → 0 (\mathrm{N}). Dòng "Đơn vị: N_z kN, L_i cm…" (Kéo – nén 2 dòng, Xoắn 1 dòng) → "N_z (kN), L_i (cm), …". | `tests/trinh-duyet/don-vi.mjs` |
| B6 Đề Xoắn tự tạo | đã sửa | Chỉ đổi khoảng mômen ngẫu nhiên 5–30 → 3–8 kN·m. Với tiết diện điền sẵn D = 7,5 cm, [τ] = 12 kN/cm² (4000 đề): τ_max trong 3–15 kN/cm² 16,4 % → 84,9 %; đạt bền 16,4 % → 76,3 %, không đạt 23,7 %. | `tests/de-xoan.test.js` |
| B7 Chữ hình Kéo – nén ở 320 px | đã sửa | Chữ nhỏ nhất trên #nz-svg 6,7 px (320 px), 8,4 px (390 px) → 11,0 px ở cả hai. Chọn cách cuộn ngang trong khung hình (hình không thu nhỏ dưới mức chữ 11 px; 390 px cuộn khoảng 40 px, 320 px khoảng 110 px), vì tăng cỡ chữ lên 16 thì nhãn đè nhau và ra ngoài hình. Chỉ số dưới (N_z, P_1) nhỏ hơn 11 px như chỉ số dưới của KaTeX. | `tests/trinh-duyet/chu-hinh-nz.mjs` |
| B8 Màu dự phòng color-mix() | đã sửa (cách làm khác chữ yêu cầu ở một điểm, xem dưới) | Dòng màu thường ngay trước dòng color-mix: 0/294 → 294/294. | `tests/mau-du-phong.test.js`, `tests/trinh-duyet/mau-du-phong.mjs` |
| C1 "= 0 ✔" với số đã làm tròn | đã sửa | Tĩnh học: 221/400 đề ghi "= 0 ✔" khi phản lực hoặc thành phần lực xiên đã làm tròn; Uốn: 55/300 → 0 (ghi "≈ 0 ✔"). Kéo – nén: "ε = ΔL / L = 0,258 / 500 = 5,17·10⁻⁴" → "≈ 5,17·10⁻⁴". | `tests/kiem-tra-c.test.js` |
| C2 Số hạng nhân 0 | đã sửa | Tĩnh học Ví dụ 4: "Y_A = 16 − 12 − 0 = 4 kN" → "Y_A = 16 − 12 = 4 kN (Y_C = 0 nên số hạng này bằng 0)"; Uốn: kiểm tra có phản lực bằng 0, đoạn có Q_y = 0 ("diện tích Q_y = 0 · 2") → bỏ số hạng, ghi lý do. | `tests/kiem-tra-c.test.js` |
| C3 "2,492 kN" | đã sửa (từ sáng 24/12) | Báo "khoảng trắng" → "Chỉ nhập số, không ghi đơn vị (đơn vị đã ghi sẵn ở đề và bên cạnh ô)."; 10/19 ca sai → 0. | `tests/sua-24-12.test.js` |
| C4 Chữ cho trình đọc màn hình | đã sửa | Chữ ẩn ở phần lý thuyết là mã LaTeX ("\boldsymbol{J_\rho = \dfrac{…}}"): 23 chỗ (Tĩnh học 1, Kéo – nén 4, Xoắn 12, Uốn 6) → 0, đọc bằng chữ gốc ("Jρ = πD⁴/32"). | `tests/trinh-duyet/chu-doc.mjs` |

**B8 — điểm khác chữ yêu cầu, xin thầy quyết.** Yêu cầu ghi "mỗi chỗ color-mix() có một dòng màu thường đặt ngay trước". Đã thêm đúng dòng đó
cho cả 294 chỗ. Nhưng dòng đặt trước một mình không đủ: mọi dòng color-mix của website đều có var(), nên trình duyệt chưa hiểu color-mix vẫn nhận
dòng đó lúc đọc rồi bỏ trống lúc tính, xóa luôn dòng màu thường phía trước. Giả lập trình duyệt cũ (`tests/trinh-duyet/mau-du-phong.mjs`): chỉ có
dòng đặt trước thì sai màu ở 5.762 phần tử của 6 trang (Trang chủ 63, Tĩnh học 592, Kéo – nén 1.604, Xoắn 2.113, Uốn 1.139, Bảng dấu 251); giữ thêm
khối `@supports not (color: color-mix(…))` ngay sau quy tắc (đã có từ sáng) thì 0 phần tử sai. Vì vậy giữ cả hai. Trình duyệt mới không đổi gì.

Kết quả chạy `node tests/chay-tat-ca.mjs` sau đợt này: **29/30 bộ kiểm thử đạt** (15 bộ Node, 15/16 bộ trình duyệt; có 217/217 đối chiếu độc lập,
34 bài nhập đúng chấm đúng). Bộ còn lại là phép đo tốc độ `ve-khi-hien.mjs`: khi chạy chung cả bộ (máy đang bận), bấm Làm bài lần đầu ở Tĩnh học
509 ms, Uốn 531 ms (ngưỡng 500 ms, CPU chậm 4 lần); chạy riêng thì đạt (Tĩnh học 470 ms, Uốn 464 ms). Đo cùng lúc, bản sáng 24/12 (`b5c0856`)
cũng ra 400–520 ms, nên đây là phép đo sát ngưỡng, không phải chậm đi do đợt này; việc dàn nhãn đã dời sang lúc trình duyệt rảnh để bớt 20–40 ms.

Chưa kiểm được: điện thoại thật, trình duyệt cũ thật (đã giả lập), trình đọc màn hình thật (đã kiểm chữ ẩn).

