# Bộ đề ngẫu nhiên: kết quả chạy hằng đêm

Tệp này do GitHub Actions (`.github/workflows/ngau-nhien-dem.yml`) tự cập nhật mỗi đêm. Đừng sửa tay phần bảng.
Cách dùng bộ đề, các tầng kiểm tra và cách chạy lại một đề: xem `tests/ngau-nhien/README.md`.

## Số đề đã chạy theo ngày

Mỗi ô: số đề tầng tính toán / số lượt tầng trình duyệt (đề × cỡ màn). Cột lỗi đếm lỗi tính đỏ; đề 5–6 tải chỉ có lỗi thẩm mỹ thì liệt kê riêng.

| Ngày | Tĩnh học | Uốn | Kéo – nén | Xoắn | Lỗi | Liệt kê (5–6 tải) |
|---|---|---|---|---|---|---|
| 2026-12-27 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | **81** | 42 |
| 2026-12-29 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | **68** | 26 |
| 2026-12-31 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | **69** | 47 |
| 2027-01-02 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | 250.000 / 10.000 | **73** | 10 |
| **Cộng dồn** | 1.000.000 / 40.000 | 1.000.000 / 40.000 | 1.000.000 / 40.000 | 1.000.000 / 40.000 | 291 | 125 |

## Số lỗi theo loại (cộng dồn)

| Chương · loại lỗi | Số lỗi |
|---|---|
| Uốn · số học sai | 184 |
| Kéo – nén · số quá 4 chữ số thập phân | 52 |
| Uốn · công thức vượt khung lời giải | 22 |
| Tĩnh học · nét gạch qua chữ | 12 |
| Kéo – nén · nét gạch qua chữ | 8 |
| Tĩnh học · số học sai | 8 |
| Uốn · nét gạch qua chữ | 3 |
| Xoắn · nét gạch qua chữ | 2 |

<!-- DU-LIEU
{"dem":[{"ngay":"2026-12-27","so_de":{"keo-nen · tính toán":250000,"tinh-hoc · tính toán":250000,"uon · tính toán":250000,"xoan · tính toán":250000,"keo-nen · trình duyệt":10000,"tinh-hoc · trình duyệt":10000,"uon · trình duyệt":10000,"xoan · trình duyệt":10000},"loi":{"keo-nen · số quá 4 chữ số thập phân":20,"keo-nen · nét gạch qua chữ":4,"tinh-hoc · nét gạch qua chữ":2,"uon · số học sai":48,"uon · công thức vượt khung lời giải":7},"de_loi":{"keo-nen · số quá 4 chữ số thập phân":5,"keo-nen · nét gạch qua chữ":2,"tinh-hoc · nét gạch qua chữ":1,"uon · số học sai":12,"uon · công thức vượt khung lời giải":7},"liet_ke_5_6_tai":42},{"ngay":"2026-12-29","so_de":{"keo-nen · tính toán":250000,"tinh-hoc · tính toán":250000,"uon · tính toán":250000,"xoan · tính toán":250000,"keo-nen · trình duyệt":10000,"tinh-hoc · trình duyệt":10000,"uon · trình duyệt":10000,"xoan · trình duyệt":10000},"loi":{"keo-nen · số quá 4 chữ số thập phân":8,"keo-nen · nét gạch qua chữ":2,"tinh-hoc · số học sai":4,"uon · số học sai":44,"uon · công thức vượt khung lời giải":9,"uon · nét gạch qua chữ":1},"de_loi":{"keo-nen · số quá 4 chữ số thập phân":2,"keo-nen · nét gạch qua chữ":1,"tinh-hoc · số học sai":1,"uon · số học sai":11,"uon · công thức vượt khung lời giải":9,"uon · nét gạch qua chữ":1},"liet_ke_5_6_tai":26},{"ngay":"2026-12-31","so_de":{"keo-nen · tính toán":250000,"tinh-hoc · tính toán":250000,"uon · tính toán":250000,"xoan · tính toán":250000,"keo-nen · trình duyệt":10000,"tinh-hoc · trình duyệt":10000,"uon · trình duyệt":10000,"xoan · trình duyệt":10000},"loi":{"keo-nen · số quá 4 chữ số thập phân":20,"tinh-hoc · số học sai":4,"tinh-hoc · nét gạch qua chữ":2,"uon · số học sai":40,"uon · công thức vượt khung lời giải":3},"de_loi":{"keo-nen · số quá 4 chữ số thập phân":5,"tinh-hoc · số học sai":1,"tinh-hoc · nét gạch qua chữ":1,"uon · số học sai":10,"uon · công thức vượt khung lời giải":3},"liet_ke_5_6_tai":47},{"ngay":"2027-01-02","so_de":{"keo-nen · tính toán":250000,"tinh-hoc · tính toán":250000,"uon · tính toán":250000,"xoan · tính toán":250000,"keo-nen · trình duyệt":10000,"tinh-hoc · trình duyệt":10000,"uon · trình duyệt":10000,"xoan · trình duyệt":10000},"loi":{"keo-nen · số quá 4 chữ số thập phân":4,"keo-nen · nét gạch qua chữ":2,"tinh-hoc · nét gạch qua chữ":8,"uon · số học sai":52,"uon · công thức vượt khung lời giải":3,"uon · nét gạch qua chữ":2,"xoan · nét gạch qua chữ":2},"de_loi":{"keo-nen · số quá 4 chữ số thập phân":1,"keo-nen · nét gạch qua chữ":1,"tinh-hoc · nét gạch qua chữ":3,"uon · số học sai":13,"uon · công thức vượt khung lời giải":3,"uon · nét gạch qua chữ":1,"xoan · nét gạch qua chữ":1},"liet_ke_5_6_tai":10}]}
-->
