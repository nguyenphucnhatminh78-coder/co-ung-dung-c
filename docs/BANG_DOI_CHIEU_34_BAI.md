# Đối chiếu độc lập đáp án bài tập website Cơ ứng dụng C

Tạo bởi `node tests/doi-chieu-doc-lap.test.js --md …` ngày 2026-12-23. Cột **Độc lập** do file kiểm thử tự giải bằng phương trình cơ học (không gọi hàm giải của website). Cột **Website** là `answer` (hoặc `alt`) mà website đang chấm. Cột **Giáo trình** là đáp số in trong giáo trình (đã làm tròn). Dung sai website ↔ độc lập: 1e-5 tương đối (Kéo – nén Bài 2b, 4b: website dùng F = 3,1416 cm²).

| Chương | Bài | Câu hỏi | Độc lập | Website | Giáo trình | So với giáo trình | Trạng thái |
|---|---|---|---|---|---|---|---|
| Tĩnh học | Ví dụ 1 (Hình 4.4) | XA | 0 | 0 | 0 | khớp | KHỚP |
| Tĩnh học | Ví dụ 1 (Hình 4.4) | YA | 2,49174 | 2,49174 | 2,492 | khớp sau làm tròn | KHỚP |
| Tĩnh học | Ví dụ 1 (Hình 4.4) | YC | 2,68794 | 2,68794 | 2,688 | khớp sau làm tròn | KHỚP |
| Tĩnh học | Ví dụ 2 (Hình 4.5) | XA | -3,464101615 | -3,464101615 | -3,46410161514 | khớp | KHỚP |
| Tĩnh học | Ví dụ 2 (Hình 4.5) | YA | 3 | 3 | 3 | khớp | KHỚP |
| Tĩnh học | Ví dụ 2 (Hình 4.5) | YB | 5 | 5 | 5 | khớp | KHỚP |
| Tĩnh học | Ví dụ 4 (Hình 4.7) | XA | 0 | 0 | 0 | khớp | KHỚP |
| Tĩnh học | Ví dụ 4 (Hình 4.7) | YA | 4 | 4 | 4 | khớp | KHỚP |
| Tĩnh học | Ví dụ 4 (Hình 4.7) | YC | 0 | 0 | 0 | khớp | KHỚP |
| Tĩnh học | Ví dụ 5 (Hình 4.8) | XA | -10 | -10 | -10 | khớp | KHỚP |
| Tĩnh học | Ví dụ 5 (Hình 4.8) | YA | 37,32050808 | 37,32050808 | 37,32 | khớp sau làm tròn | KHỚP |
| Tĩnh học | Ví dụ 5 (Hình 4.8) | mA | 65,32050808 | 65,32050808 | 65,32 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | Nhìn hình: lực P₁ tại A là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 1 (Hình 7.15) | Nhìn hình: lực P₂ tại B là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 1 (Hình 7.15) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 1 (Hình 7.15) | Nz đoạn AB | -30 | -30 | — |  | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | Nz đoạn BC | 30 | 30 | — |  | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | Nz đoạn CD | 50 | 50 | — |  | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | \|σz\|max = \|Nz/F\| lớn nhất | 8,333333333 | 8,333333333 | — |  | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Kéo – nén | Bài 1 (Hình 7.15) | ΔLAD | 0,03083333333 | 0,03083333333 | 0,03 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 2 (Hình 7.16) | Nhìn hình: lực P₁ tại A là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 2 (Hình 7.16) | Nhìn hình: lực P₂ tại B là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 2 (Hình 7.16) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 2 (Hình 7.16) | Nz đoạn AB | -12 | -12 | — |  | KHỚP |
| Kéo – nén | Bài 2 (Hình 7.16) | Nz đoạn BC | -28 | -28 | — |  | KHỚP |
| Kéo – nén | Bài 2 (Hình 7.16) | Nz đoạn CD | 32 | 32 | — |  | KHỚP |
| Kéo – nén | Bài 2 (Hình 7.16) | Đường kính nhỏ nhất dmin = √(4·\|Nz\|max / (π·[σ])) | 1,595769122 | 1,595769122 | 1,6 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 2 (Hình 7.16) | Chọn d, làm tròn lên | 1,6 | 1,6 | — |  | KHỚP — chấm nhận 1,6, loại 1,5 |
| Kéo – nén | Bài 2 (Hình 7.16) | ΔLAD khi chọn d = 2 cm | 0,008276057041 | 0,008276037688 | 0,0083 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | Nhìn hình: lực P₁ tại A là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 3 (Hình 7.17) | Nhìn hình: lực P₂ tại B là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 3 (Hình 7.17) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 3 (Hình 7.17) | Nz đoạn AB | 20 | 20 | — |  | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | Nz đoạn BC | -12 | -12 | — |  | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | Nz đoạn CD | 28 | 28 | — |  | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | \|σz\|max = \|Nz/F\| lớn nhất | 3,961180432 | 3,961180432 | — |  | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Kéo – nén | Bài 3 (Hình 7.17) | ΔLAD | 0,01725942902 | 0,01725942902 | 0,0173 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 4 (Hình 7.18) | Nhìn hình: lực P₁ tại A là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 4 (Hình 7.18) | Nhìn hình: lực P₂ tại B là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 4 (Hình 7.18) | Nhìn hình: lực P₃ tại C là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 4 (Hình 7.18) | Nz đoạn AB | 8 | 8 | — |  | KHỚP |
| Kéo – nén | Bài 4 (Hình 7.18) | Nz đoạn BC | 23 | 23 | — |  | KHỚP |
| Kéo – nén | Bài 4 (Hình 7.18) | Nz đoạn CD | -48 | -48 | — |  | KHỚP |
| Kéo – nén | Bài 4 (Hình 7.18) | Đường kính nhỏ nhất dmin = √(4·\|Nz\|max / (π·[σ])) | 1,954410048 | 1,954410048 | 1,95 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 4 (Hình 7.18) | Chọn d, làm tròn lên | 2 | 2 | — |  | KHỚP — chấm nhận 2, loại 1,9 |
| Kéo – nén | Bài 4 (Hình 7.18) | ΔLAD khi chọn d = 2 cm | -0,002228169203 | -0,002228163993 | -0,00223 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | Nhìn hình: lực P₁ tại A là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 5 (Hình 7.19) | Nhìn hình: lực P₂ tại B là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 5 (Hình 7.19) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 5 (Hình 7.19) | Nz đoạn AB | 30 | 30 | — |  | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | Nz đoạn BC | -46 | -46 | — |  | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | Nz đoạn CD | 52 | 52 | — |  | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | \|σz\|max = \|Nz/F\| lớn nhất | 6,507653566 | 6,507653566 | — |  | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Kéo – nén | Bài 5 (Hình 7.19) | ΔLAD | 0,002286166992 | 0,002286166992 | 0,0023 | khớp sau làm tròn | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | Nhìn hình: lực P₁ tại A là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6 (Hình 7.20) | Nhìn hình: lực P₂ tại B là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6 (Hình 7.20) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6 (Hình 7.20) | Nz đoạn AB | 28 | 28 | — |  | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | Nz đoạn BC | -32 | -32 | — |  | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | Nz đoạn CD | 40 | 40 | — |  | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | \|σz\|max = \|Nz/F\| lớn nhất | 8 | 8 | — |  | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Kéo – nén | Bài 6 (Hình 7.20) | ΔLAD | 0,0175 | 0,0175 | 0,0175 | khớp | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | Nhìn hình: lực P₁ tại A là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6' (Hình 7.21) | Nhìn hình: lực P₂ tại B là | nén (−) | nén (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6' (Hình 7.21) | Nhìn hình: lực P₃ tại C là | kéo (+) | kéo (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Kéo – nén | Bài 6' (Hình 7.21) | Nz đoạn AB | 16 | 16 | — |  | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | Nz đoạn BC | -52 | -52 | — |  | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | Nz đoạn CD | 20 | 20 | — |  | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | \|σz\|max = \|Nz/F\| lớn nhất | 16,55207538 | 16,55207538 | — |  | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | Kết luận kiểm tra bền | không thỏa | không thỏa | không thỏa | khớp | KHỚP |
| Kéo – nén | Bài 6' (Hình 7.21) | ΔLAD | -0,01584472173 | -0,01584472173 | -0,016 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | Nhìn hình: mômen m₁ tại A là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 2 (Hình 8.21) | Nhìn hình: mômen m₂ tại B là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 2 (Hình 8.21) | Nhìn hình: mômen m₃ tại C là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 2 (Hình 8.21) | Mz đoạn AB | 6 | 6 | — |  | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | Mz đoạn BC | 20 | 20 | — |  | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | Mz đoạn CD | 8 | 8 | — |  | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | θmax = \|Mz\|max / (G·Jρ) | 0,03069344158 | 0,03069344158 | 0,03 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | θmax = \|Mz\|max / (G·Jρ) [đáp án chấp nhận thêm 1: có π] | 0,03126408287 | 0,03126408287 | — |  | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | Kết luận kiểm tra cứng | thỏa | thỏa | thỏa | khớp | KHỚP |
| Xoắn | Bài 2 (Hình 8.21) | dmin = ∛(\|Mz\|max/(0,2[τ])) (website không hỏi) | 9,410360289 | — | 9,41 | khớp sau làm tròn | THÔNG TIN |
| Xoắn | Bài 3 (Hình 8.22) | Nhìn hình: mômen m₁ tại A là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 3 (Hình 8.22) | Nhìn hình: mômen m₂ tại B là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 3 (Hình 8.22) | Nhìn hình: mômen m₃ tại C là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 3 (Hình 8.22) | Mz đoạn AB | -5 | -5 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Mz đoạn BC | 9 | 9 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Mz đoạn CD | -8 | -8 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | τmax = \|Mz\|max / Wo | 9,375 | 9,375 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | τmax = \|Mz\|max / Wo [đáp án chấp nhận thêm 1: có π] | 9,549296586 | 9,549296586 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Kết luận kiểm tra bền | thỏa | thỏa | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Góc xoắn φA (đầu tự do so với ngàm) | -0,008463541667 | -0,008463541667 | -0,0084 | sách cắt bớt chữ số (không làm tròn) | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Góc xoắn φA (đầu tự do so với ngàm) [đáp án chấp nhận thêm 1: có π] | -0,008620892751 | -0,008620892751 | — |  | KHỚP |
| Xoắn | Bài 3 (Hình 8.22) | Dmin (D = 2d, η = 0,5) (website không hỏi) | 7,829735282 | — | 7,83 | khớp sau làm tròn | THÔNG TIN |
| Xoắn | Bài 3 (Hình 8.22) | dmin = Dmin/2 (website không hỏi) | 3,914867641 | — | 3,914 | sách cắt bớt chữ số (không làm tròn) | THÔNG TIN |
| Xoắn | Bài 4 (Hình 8.23) | Nhìn hình: mômen m₁ tại A là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 4 (Hình 8.23) | Nhìn hình: mômen m₂ tại B là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 4 (Hình 8.23) | Nhìn hình: mômen m₃ tại C là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 4 (Hình 8.23) | Mz đoạn AB | 8 | 8 | — |  | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | Mz đoạn BC | 20 | 20 | — |  | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | Mz đoạn CD | -25 | -25 | — |  | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | τmax = \|Mz\|max / Wo | 17,14677641 | 17,14677641 | — |  | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | τmax = \|Mz\|max / Wo [đáp án chấp nhận thêm 1: có π] | 17,46556303 | 17,46556303 | — |  | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | Góc xoắn φA (đầu tự do so với ngàm) | -0,003048315806 | -0,003048315806 | -0,003 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 4 (Hình 8.23) | Góc xoắn φA (đầu tự do so với ngàm) [đáp án chấp nhận thêm 1: có π] | -0,003104988983 | -0,003104988983 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Nhìn hình: mômen m₁ tại A là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 5 (Hình 8.24) | Nhìn hình: mômen m₂ tại B là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 5 (Hình 8.24) | Nhìn hình: mômen m₃ tại C là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 5 (Hình 8.24) | Mz đoạn AB | 15 | 15 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Mz đoạn BC | -7 | -7 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Mz đoạn CD | -26 | -26 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | τmax = \|Mz\|max / Wo | 14,93566176 | 14,93566176 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | τmax = \|Mz\|max / Wo [đáp án chấp nhận thêm 1: có π] | 15,21334015 | 15,21334015 | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Kết luận kiểm tra bền [đáp án chấp nhận thêm 1] | không thỏa | không thỏa | — |  | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Góc xoắn φA (đầu tự do so với ngàm) | -0,01091452206 | -0,01091452206 | -0,0109 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 5 (Hình 8.24) | Góc xoắn φA (đầu tự do so với ngàm) [đáp án chấp nhận thêm 1: có π] | -0,01111744088 | -0,01111744088 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Nhìn hình: mômen m₁ tại A là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 6 (Hình 8.25) | Nhìn hình: mômen m₂ tại B là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 6 (Hình 8.25) | Nhìn hình: mômen m₃ tại C là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 6 (Hình 8.25) | Mz đoạn AB | 9 | 9 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Mz đoạn BC | -6 | -6 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Mz đoạn CD | -2 | -2 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | τmax = \|Mz\|max / Wo | 8,7890625 | 8,7890625 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | τmax = \|Mz\|max / Wo [đáp án chấp nhận thêm 1: có π] | 8,952465549 | 8,952465549 | — |  | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Góc xoắn φA (đầu tự do so với ngàm) | 0,002384892216 | 0,002384892216 | 0,00238 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 6 (Hình 8.25) | Góc xoắn φA (đầu tự do so với ngàm) [đáp án chấp nhận thêm 1: có π] | 0,002429231264 | 0,002429231264 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Nhìn hình: mômen m₁ tại A là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 7 (Hình 8.26) | Nhìn hình: mômen m₂ tại B là | (+) | (+) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 7 (Hình 8.26) | Nhìn hình: mômen m₃ tại C là | (−) | (−) | — |  | KHỚP — dữ liệu đề (đọc hình) |
| Xoắn | Bài 7 (Hình 8.26) | Mz đoạn AB | -20 | -20 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Mz đoạn BC | 52 | 52 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Mz đoạn CD | 27 | 27 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | τmax = \|Mz\|max / Wo | 26 | 26 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | τmax = \|Mz\|max / Wo [đáp án chấp nhận thêm 1: có π] | 26,48338253 | 26,48338253 | — |  | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Góc xoắn φA (đầu tự do so với ngàm) | 0,02402083333 | 0,02402083333 | 0,024 [giáo trình in “0024 rad”] | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 7 (Hình 8.26) | Góc xoắn φA (đầu tự do so với ngàm) [đáp án chấp nhận thêm 1: có π] | 0,02446741992 | 0,02446741992 | — |  | KHỚP |
| Xoắn | Bài 8 (Hình 8.27) | Mz,max cho phép | 6,144 | 6,144 | 6,144 | khớp | KHỚP |
| Xoắn | Bài 8 (Hình 8.27) | Mz,max cho phép [đáp án chấp nhận thêm 1: có π] | 6,031857895 | 6,031857895 | — |  | KHỚP |
| Xoắn | Bài 8 (Hình 8.27) | φAB | 0,0375 | 0,0375 | 0,0375 | khớp | KHỚP — chính xác có π cũng ra cùng số: φ = [τ]·L/(G·R) |
| Xoắn | Bài 9 (Hình 8.28) | Mz = W·b | 120 | 120 | — |  | KHỚP |
| Xoắn | Bài 9 (Hình 8.28) | τmax | 38,4 | 38,4 | 38,4 | khớp | KHỚP |
| Xoắn | Bài 9 (Hình 8.28) | τmax [đáp án chấp nhận thêm 1: có π] | 39,11391881 | 39,11391881 | — |  | KHỚP |
| Xoắn | Bài 11 (Hình 8.30) | \|Mz\|max | 12 | 12 | — |  | KHỚP |
| Xoắn | Bài 11 (Hình 8.30) | dmin = ∛(\|Mz\|max / (0,2[τ])) (tính được) | 9,085602964 | 9,085602964 | 9,09 | khớp sau làm tròn | KHỚP |
| Xoắn | Bài 11 (Hình 8.30) | dmin = ∛(\|Mz\|max / (0,2[τ])) (tính được) [đáp án chấp nhận thêm 1: có π] | 9,141562995 | 9,141562995 | — |  | KHỚP |
| Xoắn | Bài 11 (Hình 8.30) | Chọn d, làm tròn lên | 9,1 | 9,1 | — |  | KHỚP — chấm nhận 9,1, loại 9 |
| Uốn | Bài 1a (Hình 6.18a) | YA | 10 | 10 | 10 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 1a (Hình 6.18a) | YC | -20 | -20 | 20 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 1a (Hình 6.18a) | \|Mx\|max | 30 | 30 | — |  | KHỚP |
| Uốn | Bài 1b (Hình 6.18b) | YA | -13,33333333 | -13,33333333 | 13,3 (độ lớn) | khớp sau làm tròn (sách ghi độ lớn) | KHỚP |
| Uốn | Bài 1b (Hình 6.18b) | YC | 23,33333333 | 23,33333333 | 23,3 (độ lớn) | khớp sau làm tròn | KHỚP |
| Uốn | Bài 1b (Hình 6.18b) | \|Mx\|max | 40 | 40 | — |  | KHỚP |
| Uốn | Bài 1d (Hình 6.18d) | YA | -30 | -30 | 30 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 1d (Hình 6.18d) | YC | 40 | 40 | 40 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 1d (Hình 6.18d) | \|Mx\|max | 45 | 45 | — |  | KHỚP |
| Uốn | Bài 1e (Hình 6.18e) | YB | 15 | 15 | 15 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 1e (Hình 6.18e) | YD | -25 | -25 | 25 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 1e (Hình 6.18e) | \|Mx\|max | 30 | 30 | — |  | KHỚP |
| Uốn | Bài 1f (Hình 6.18f) | YB | -75 | -75 | 75 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 1f (Hình 6.18f) | YC | 85 | 85 | 85 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 1f (Hình 6.18f) | \|Mx\|max | 35 | 35 | — |  | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | YA | 5 | 5 | 5 | khớp | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | YC | 35 | 35 | 35 | khớp | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | \|Mx\|max | 25 | 25 | — |  | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | hmin (tính được) | 11,20351187 | 11,20351187 | 11,2 | khớp sau làm tròn | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | bmin (tính được) | 7,469007911 | 7,469007911 | 7,5 | khớp sau làm tròn | KHỚP |
| Uốn | Bài 2 (Hình 6.19) | Chọn h (b = h/1,5), làm tròn lên | 11,3 | 11,3 | — |  | KHỚP — chấm nhận 11,3, loại 11,2 |
| Uốn | Bài 3 (Hình 6.20) | YA | -31 | -31 | 31 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 3 (Hình 6.20) | YC | 49 | 49 | 49 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 3 (Hình 6.20) | \|Mx\|max | 30 | 30 | — |  | KHỚP |
| Uốn | Bài 3 (Hình 6.20) | Dmin (tính được) | 12,89231989 | 12,89231989 | 12,9 (độ lớn) | khớp sau làm tròn | KHỚP |
| Uốn | Bài 3 (Hình 6.20) | Dmin (tính được) [đáp án chấp nhận thêm 1: có π] | 12,97172625 | 12,97172625 | — |  | KHỚP |
| Uốn | Bài 3 (Hình 6.20) | Chọn D, làm tròn lên | 12,9 | 12,9 | — |  | KHỚP — chấm nhận 12,9, loại 12,8 |
| Uốn | Bài 4 (Hình 6.21) | YA | 10 | 10 | 10 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | YC | -30 | -30 | 30 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | \|Mx\|max | 30 | 30 | — |  | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | σmax = \|Mx\|max / Wx | 19,94612949 | 19,94612949 | — |  | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | σmax = \|Mx\|max / Wx [đáp án chấp nhận thêm 1: có π] | 20,31696067 | 20,31696067 | — |  | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | σmax = \|Mx\|max / Wx [đáp án chấp nhận thêm 2: tròn đặc] | 17,36111111 | 17,36111111 | — |  | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |
| Uốn | Bài 4 (Hình 6.21) | Kết luận kiểm tra bền [đáp án chấp nhận thêm 1] | không thỏa | không thỏa | — |  | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | YA | 5 | 5 | 5 | khớp | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | YD | 35 | 35 | 35 | khớp | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | \|Mx\|max | 28 | 28 | — |  | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | σmax = \|Mx\|max / Wx | 38,40877915 | 38,40877915 | — |  | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | σmax = \|Mx\|max / Wx [đáp án chấp nhận thêm 1: có π] | 39,12286118 | 39,12286118 | — |  | KHỚP |
| Uốn | Bài 5 (Hình 6.22) | Kết luận kiểm tra bền | không thỏa | không thỏa | — |  | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | YA | 13 | 13 | 13 | khớp | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | YC | 21 | 21 | 21 | khớp | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | \|Mx\|max | 16 | 16 | — |  | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | Dmin (tính được) | 11,52762795 | 11,52762795 | — |  | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | Dmin (tính được) [đáp án chấp nhận thêm 1: có π] | 11,5986289 | 11,5986289 | — |  | KHỚP |
| Uốn | Bài 6 (Hình 6.23) | Chọn D, làm tròn lên | 11,6 | 11,6 | — |  | KHỚP — chấm nhận 11,6, loại 11,5 |
| Uốn | Bài 7 (Hình 6.24) | YD | 18 | 18 | 18 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 7 (Hình 6.24) | mD | -63 | -63 | 63 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 7 (Hình 6.24) | \|Mx\|max | 63 | 63 | — |  | KHỚP |
| Uốn | Bài 7 (Hình 6.24) | σmax = \|Mx\|max / Wx | 154,2857143 | 154,2857143 | — |  | KHỚP |
| Uốn | Bài 7 (Hình 6.24) | Kết luận kiểm tra bền | không thỏa | không thỏa | — |  | KHỚP |
| Uốn | Bài 8 (Hình 6.25) | YB | 32 | 32 | 32 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 8 (Hình 6.25) | YD | -4 | -4 | 4 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 8 (Hình 6.25) | \|Mx\|max | 20 | 20 | — |  | KHỚP |
| Uốn | Bài 9 (Hình 6.26) | YC | 10 | 10 | 10 (độ lớn) | khớp | KHỚP |
| Uốn | Bài 9 (Hình 6.26) | mC | -6 | -6 | 6 (độ lớn) | khớp (sách ghi độ lớn; dấu − là ngược chiều giả định) | KHỚP |
| Uốn | Bài 9 (Hình 6.26) | \|Mx\|max | 12 | 12 | — |  | KHỚP |
| Uốn | Bài 9 (Hình 6.26) | σmax = \|Mx\|max / Wx | 21,62162162 | 21,62162162 | — |  | KHỚP |
| Uốn | Bài 9 (Hình 6.26) | Kết luận kiểm tra bền | không thỏa | không thỏa | — |  | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | YB | 30 | 30 | 30 | khớp | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | YE | 20 | 20 | 20 | khớp | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | \|Mx\|max | 20 | 20 | — |  | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | σmax = \|Mx\|max / Wx | 11,57407407 | 11,57407407 | — |  | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | σmax = \|Mx\|max / Wx [đáp án chấp nhận thêm 1: có π] | 11,78925504 | 11,78925504 | — |  | KHỚP |
| Uốn | Bài 10 (Hình 6.27) | Kết luận kiểm tra bền | thỏa | thỏa | thỏa | khớp | KHỚP |

## Tổng hợp

- Tĩnh học: 12 câu khớp, 0 câu lệch
- Kéo – nén: 63 câu khớp, 0 câu lệch
- Xoắn: 75 câu khớp, 0 câu lệch
- Uốn: 66 câu khớp, 0 câu lệch

## Các chỗ lệch (website ↔ độc lập)

- Không có.

## Các chỗ khác giáo trình (ngoài làm tròn)

- Xoắn · Bài 3 (Hình 8.22) · Góc xoắn φA (đầu tự do so với ngàm): độc lập -0,008463541667, giáo trình -0,0084 → sách cắt bớt chữ số (không làm tròn)
- Xoắn · Bài 3 (Hình 8.22) · dmin = Dmin/2 (website không hỏi): độc lập 3,914867641, giáo trình 3,914 → sách cắt bớt chữ số (không làm tròn)

## Tính bổ sung

### Xoắn Bài 11 (Hình 8.30): |Mz|max = 12 kN·m = 1200 kN·cm, [τ] = 8 kN/cm²

- d_min theo W_o ≈ 0,2d³: ∛(1200/(0,2·8)) = ∛750 = 9,08560 cm
- d_min theo W_o = πd³/16: ∛(16·1200/(π·8)) = 9,14156 cm

| d (cm) | τmax ≈ 1200/(0,2d³) | so với [τ] = 8 | τmax có π = 16·1200/(πd³) | so với [τ] |
|---|---|---|---|---|
| 9,08 | 8,0148 | **không thỏa** | 8,1638 | không thỏa |
| 9,09 | 7,9884 | thỏa | 8,1369 | không thỏa |
| 9,10 | 7,9621 | thỏa | 8,1101 | không thỏa |

### Uốn Bài 3 (Hình 6.20): |Mx|max = 30,000 kN·m, [σ] = 14 kN/cm², W_x,min = 214,2857 cm³

- D_min theo W_x ≈ 0,1D³: 12,89232 cm
- D_min theo W_x = πD³/32: 12,97173 cm

| D (cm) | σmax ≈ M/(0,1D³) | so với [σ] = 14 | σmax có π | so với [σ] |
|---|---|---|---|---|
| 12,88 | 14,0402 | **không thỏa** | 14,3012 | không thỏa |
| 12,89 | 14,0076 | **không thỏa** | 14,2680 | không thỏa |
| 12,90 | 13,9750 | thỏa | 14,2348 | không thỏa |

### Uốn Bài 2 (Hình 6.19): chữ nhật h = 1,5b, |Mx|max = 25,000 kN·m, [σ] = 16 kN/cm², W_x,min = 156,2500 cm³

- Cách hiểu: h = 1,5·b (website: k = 1,5, h = k·b) ⇒ W_x = b·h²/6 = h³/9 = 0,375·b³.
- b_min = ∛(6·W/2,25) = 7,46901 cm; h_min = 1,5·b_min = ∛(9·W) = 11,20351 cm (sách: h ≥ 11,2, b ≥ 7,5).

| Cách chọn | h (cm) | b (cm) | W_x = b·h²/6 (cm³) | σmax (kN/cm²) | so với [σ] = 16 |
|---|---|---|---|---|---|
| b = h/1,5 | 11,200 | 7,4667 | 156,1031 | 16,0151 | **không thỏa** |
| b = h/1,5 | 11,300 | 7,5333 | 160,3219 | 15,5936 | thỏa |
| b cố định = 7,5 (số sách) | 11,200 | 7,5000 | 156,8000 | 15,9439 | thỏa |
| b cố định = 7,5 (số sách) | 11,300 | 7,5000 | 159,6125 | 15,6629 | thỏa |
| b cố định = b_min = 7,469 | 11,200 | 7,4690 | 156,1521 | 16,0100 | **không thỏa** |
| b cố định = b_min = 7,469 | 11,300 | 7,4690 | 158,9529 | 15,7279 | thỏa |

### Kéo – nén Bài 2 (Hình 7.16): |Nz|max = 32 kN, [σ] = 16 kN/cm²

- d_min = √(4·|Nz|max/(π[σ])) = 1,59577 cm

| d (cm) | F = πd²/4 (cm²) | σ = |Nz|max/F (kN/cm²) | so với [σ] |
|---|---|---|---|
| 1,59 | 1,9856 | 16,1163 | **không thỏa** |
| 1,60 | 2,0106 | 15,9155 | thỏa |

### Kéo – nén Bài 4 (Hình 7.18): |Nz|max = 48 kN, [σ] = 16 kN/cm²

- d_min = √(4·|Nz|max/(π[σ])) = 1,95441 cm

| d (cm) | F = πd²/4 (cm²) | σ = |Nz|max/F (kN/cm²) | so với [σ] |
|---|---|---|---|
| 1,95 | 2,9865 | 16,0725 | **không thỏa** |
| 1,96 | 3,0172 | 15,9089 | thỏa |

### Kéo – nén: ảnh hưởng của diện tích F làm tròn trong dữ liệu đề

| Bài | F trong dữ liệu website | F = πd²/4 chính xác | ΔL theo F dữ liệu | ΔL theo F chính xác | lệch tương đối |
|---|---|---|---|---|---|
| Bài 2 (Hình 7.16) | 3,1416 | 3,141593 | 0.0082760377 | 0.0082760570 | -2.34e-6 |
| Bài 3 (Hình 7.17) | 7,0686 | 7,068583 | 0.017259429 | 0.017259469 | -2.34e-6 |
| Bài 4 (Hình 7.18) | 3,1416 | 3,141593 | -0.0022281640 | -0.0022281692 | -2.34e-6 |
| Bài 5 (Hình 7.19) | 7,0686 / 19,635 | 7,068583 / 19,634954 | 0.0022861670 | 0.0022861723 | -2.34e-6 |
| Bài 6' (Hình 7.21) | 3,1416 / 7,0686 | 3,141593 / 7,068583 | -0.015844722 | -0.015844759 | -2.34e-6 |

### Uốn: Qy, Mx độc lập tại các điểm đặc biệt (kN, kN·m)

| Bài | Giá trị (x m, bên: Qy / Mx) | |Mx|max |
|---|---|---|
| Bài 1a (Hình 6.18a) | A phải: 10 / 0; B trái: 10 / 10; B phải: -5 / 30; C trái: -5 / 25; C phải: -25 / 25; D trái: -25 / 0 | 30 |
| Bài 1b (Hình 6.18b) | A phải: -13,33333333 / -20; B trái: -13,33333333 / -40; B phải: 1,666666667 / -40; C trái: 1,666666667 / -37,5; C phải: 25 / -37,5; D trái: 25 / 0 | 40 |
| Bài 1d (Hình 6.18d) | A phải: -30 / 0; B trái: -30 / -30; B phải: -15 / -30; C trái: -15 / -45; C phải: 25 / -25; D trái: 25 / 0 | 45 |
| Bài 1e (Hình 6.18e) | A phải: -15 / 0; B trái: -15 / -30; B phải: 0 / -30; C trái: 0 / -30; C phải: 25 / -30; D trái: 25 / 20 | 30 |
| Bài 1f (Hình 6.18f) | A phải: 15 / 0; B trái: 15 / 15; B phải: -60 / 35; C trái: -60 / -25; C phải: 25 / -25; D trái: 25 / 0 | 35 |
| Bài 2 (Hình 6.19) | A phải: 5 / 0; B trái: 5 / 5; B phải: -10 / -15; C trái: -10 / -25; C phải: 25 / -25; D trái: 25 / 0 | 25 |
| Bài 3 (Hình 6.20) | A phải: -31 / 20; B trái: -31 / -11; B phải: -19 / -11; C trái: -19 / -30; C phải: 30 / -30; D trái: 30 / 0 | 30 |
| Bài 4 (Hình 6.21) | A phải: 10 / 0; B trái: 10 / 10; B phải: 0 / 30; C trái: 0 / 30; C phải: -30 / 30; D trái: -30 / 0 | 30 |
| Bài 5 (Hình 6.22) | A phải: 5 / 0; B trái: 5 / 5; B phải: -7 / 5; C trái: -7 / -2; C phải: -7 / -21; D trái: -7 / -28; D phải: 28 / -28; E trái: 28 / 0 | 28 |
| Bài 6 (Hình 6.23) | A phải: 13 / 0; B trái: 3 / 16; B phải: -7 / 16; C trái: -17 / -8; C phải: 4 / -8; D trái: 4 / 0 | 16 |
| Bài 7 (Hình 6.24) | A phải: 0 / 0; B trái: -12 / -18; B phải: -12 / -18; C trái: -12 / -36; C phải: -18 / -36; D trái: -18 / -63 | 63 |
| Bài 8 (Hình 6.25) | A phải: 0 / 0; B trái: -20 / -20; B phải: 12 / -20; C trái: 12 / 4; C phải: 4 / 4; D trái: 4 / 12 | 20 |
| Bài 9 (Hình 6.26) | A phải: 6 / 0; B trái: 6 / 12; B phải: 6 / 2; cực trị x = 3,500: 0 / 6,5; C trái: -10 / -6 | 12 |
| Bài 10 (Hình 6.27) | A phải: 0 / 0; B trái: -20 / -10; B phải: 10 / -10; cực trị x = 1,500: 0 / -7,5; C trái: -10 / -10; C phải: 0 / 20; D trái: 0 / 20; D phải: -20 / 20; E trái: -20 / 0 | 20 |

