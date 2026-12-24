# Bộ đề ngẫu nhiên vô hạn

Kiểm tra website bằng đề sinh ngẫu nhiên có hạt giống (seed): cùng chương, cùng seed thì luôn ra cùng một đề.
Không đổi chuyên môn, công thức, đáp số, ký hiệu, quy ước dấu của website: bộ đề chỉ đọc và so sánh.

## Các tệp

| Tệp | Việc |
|---|---|
| `sinh-de.mjs` | Bộ sinh đề. Dầm (Tĩnh học, Uốn): L trong danh sách số đẹp hoặc số lẻ 1 chữ số thập phân; hai gối, gối có đầu thừa, ngàm trái, ngàm phải; 1–6 tải P, m, q (Tĩnh học có lực xiên 15°–75°); 70 % số đẹp, 30 % số lẻ; ca khó (hai tải trùng điểm, tải tại gối, đoạn 0,03–0,1 m, lực 0,05 kN và 250,5 kN, phản lực âm). Kéo – nén, Xoắn: theo nút "Đề ngẫu nhiên" của trang, 40 % đề sửa thêm vài ô thành số lẻ; Xoắn đổi trục đặc/rỗng, kN·m/N·m, cm/mm. Đề mẫu cố định (seed `mau-1`…) trong `de-mau.json`. |
| `doi-chung.mjs` | Lời giải đối chứng viết độc lập, không gọi hàm nào trong `js/`. |
| `tinh-toan.mjs` | Tầng tính toán (Node): validate + solve của website so với đối chứng, sai số tương đối ≤ 1e-6. |
| `trong-trang.js` | Chạy trong trang: nạp đề (`TinhTool.load`, `UonTool.load`, nút ngẫu nhiên), mở "Xem tất cả", chạy hết chuỗi ứng suất → bền → biến dạng → cứng → chọn kích thước, đo hình. |
| `kiem-so.mjs` | Đọc số đang in trên trang so với đối chứng (nửa đơn vị chữ số cuối); số học trong lời giải (mã LaTeX của KaTeX); cách viết. |
| `trinh-duyet.mjs` | Tầng trình duyệt (Playwright) ở 320×568, 390×844, 768×1024, 1280×800 (điện thoại bật chế độ di động); `320-cu`, `390-cu` giả lập trình duyệt chưa có `:has()`. |
| `chay.mjs` | Lệnh chạy. |
| `tong-hop-dem.mjs` | Gộp kết quả một đêm, cập nhật `docs/NGAU-NHIEN.md` và `seed-hoi-quy.json`, soạn nội dung Issue. |
| `seed-hoi-quy.json` | Seed từng lỗi; chạy ở mọi lần đẩy mã. |

## Chạy

Cần một máy chủ tĩnh ở thư mục gốc (ví dụ `python3 -m http.server 8080`) và Playwright (`npm i playwright`, `npx playwright install chromium`).

```
node tests/ngau-nhien/chay.mjs --chuong uon --seed 1689
```
chạy lại đúng một đề (cả hai tầng, 4 cỡ màn).

```
node tests/ngau-nhien/chay.mjs --tang tinh-toan --so 250000
node tests/ngau-nhien/chay.mjs --tang trinh-duyet --chuong tinh-hoc --so 200 --man 320,390,768,1280 --anh
node tests/ngau-nhien/chay.mjs --hoi-quy --mau
```

Tùy chọn: `--tu` (seed đầu), `--so` (số đề), `--man`, `--base` (địa chỉ trang), `--ra` (thư mục ghi lỗi, mặc định `tests/ngau-nhien/ket-qua/`), `--ten`, `--anh` (chụp ảnh đề lỗi đầu tiên của mỗi loại).

Mỗi lỗi ghi một dòng `{chương, seed, cỡ màn, loại lỗi, chi tiết, dữ liệu đề}` vào `ket-qua/<chương>.jsonl`. Mã thoát 1 khi có lỗi.
Đề 5–6 tải chỉ có lỗi thẩm mỹ thì ghi riêng vào `de-5-6-tai.jsonl`, không tính đỏ.

## Chạy tự động

- `.github/workflows/kiem-thu.yml`: mỗi lần đẩy mã hoặc mở PR, toàn bộ kiểm thử hiện có + 200 đề mỗi chương (seed 0–199) + seed hồi quy + đề mẫu.
- `.github/workflows/ngau-nhien-dem.yml`: mỗi đêm 02:00 giờ Việt Nam, 250.000 đề tính toán và 2.500 đề trình duyệt mỗi chương, seed theo ngày.
  Có lỗi thì mở Issue, thêm seed vào `seed-hoi-quy.json`, cập nhật `docs/NGAU-NHIEN.md`.

## "Đỏ thì không được gộp": bảo vệ nhánh main (thầy tự bật)

Việc này là cài đặt của kho, chỉ chủ kho bật được; bộ đề không tự đổi.

1. Trên GitHub, mở kho → **Settings** → **Branches** → **Add branch ruleset** (hoặc **Add classic branch protection rule**).
2. Nhánh áp dụng: `main`.
3. Bật **Require a pull request before merging** và **Require status checks to pass**.
4. Trong ô tìm kiểm tra, gõ và chọn **Tất cả kiểm thử** (tên việc cuối của `.github/workflows/kiem-thu.yml`; nó đỏ khi bất kỳ việc nào khác đỏ). Ô này chỉ hiện sau khi tệp kiểm thử đã chạy ít nhất một lần trên kho.
5. Lưu.

Lượt chạy hằng đêm đẩy `docs/NGAU-NHIEN.md` và `seed-hoi-quy.json` thẳng lên main. Khi main có bảo vệ chặn đẩy thẳng,
nó đẩy hai tệp đó sang nhánh `ket-qua-ngau-nhien` thay vào (gộp vào main bằng PR khi cần); Issue vẫn được mở.
