# STARFALL — Vành đai cuối cùng

Game bắn phi thuyền 2D trong không gian. Lái tàu Nova-01, phá đàn sinh vật ngoài hành tinh, đổi bốn loại lõi vũ khí và đối đầu các boss giữa những vùng sao khác nhau. Hỗ trợ máy tính, điện thoại và máy tính bảng.

Thân tàu tự hồi **5 máu/giây** sau **6 giây không nhận sát thương**, tối đa đến giới hạn máu của tàu. Mỗi lần trúng đòn, kể cả khi khiên hấp thụ, thời gian chờ tính lại từ đầu. Tạm dừng sẽ dừng cả thời gian chờ và hồi máu; tàu đã bị phá hủy không tự hồi sinh.

## Chế độ chơi

- **Chiến tuyến Nova:** chống các đợt xâm lăng; chúa đàn xuất hiện mỗi ba đợt và có nâng cấp giữa màn.
- **Đột kích 90 giây:** săn sinh vật trong thời gian giới hạn, boss xuất hiện giữa trận.
- **Săn chúa đàn:** đánh bại ba boss liên tiếp qua các khu vực.
- **Vùng nhiễu xạ:** bắn mục tiêu và sinh vật; boss phục kích sau 20 giây.

## Cấu trúc

```text
frontend/
  index.html       Màn hình menu, HUD và hộp thoại
  style.css        Giao diện game
  responsive.css   Bố cục theo điện thoại, tablet, laptop, desktop
  device.js        Nhận diện kích thước, cảm ứng và cấu hình đồ họa
  app.js           Điều khiển, chiến đấu, nâng cấp và tiến trình màn
  renderer.js      Phi thuyền, sinh vật, boss và cảnh vũ trụ
  aliens.js        Hình vẽ, chuyển động và bộ nhớ đệm cho quái, lính ngoài hành tinh, boss
  assets/          Ảnh nền đi kèm game; phải đưa cả thư mục này lên GitHub
backend/
  server.js        Server Node.js phục vụ website
  server.test.js   Kiểm tra server và file được phục vụ
  game.test.js     Kiểm tra boss ở đợt 3/6/9, mục tiêu di chuyển và chuyển ải
package.json       Lệnh chạy và phiên bản Node
package-lock.json  Khóa cấu hình npm
render.yaml        Cấu hình triển khai Render
.node-version      Chọn Node.js 26.x cho Render
.gitignore         Loại file tạm, thư viện cài trên máy và file môi trường khỏi Git
```

Node.js **26.x**. Game không cần database, khóa API hay thư viện ngoài. Render dùng `.node-version` để chọn phiên bản Node; nếu service đã có biến `NODE_VERSION` thì đặt giá trị biến này là `26` để khớp với project.

## Chạy trên máy

Mở terminal tại thư mục chứa `package.json`:

```sh
npm ci
npm run check
npm test
npm start
```

Mở [http://localhost:3000](http://localhost:3000). Dừng server bằng `Ctrl+C`.

Điều khiển máy tính: **WASD** lái tàu, **chuột** ngắm và bắn, **1–4** đổi vũ khí, **R** nạp lõi, **Shift** lướt, **Esc** tạm dừng. Trên màn hình cảm ứng dùng hai cần điều khiển hai bên màn hình.

## Giao diện và cấu hình theo thiết bị

| Thiết bị hoặc kích thước cửa sổ | Cách bố trí |
| --- | --- |
| Desktop rộng | Menu và phần giới thiệu chia hai bên; HUD nằm ở mép, giới hạn độ rộng chữ và độ phân giải canvas. |
| Laptop / cửa sổ PC | Menu, HUD gọn hơn; khi cửa sổ hẹp, thanh đổi súng và nạp đạn nằm cạnh nhau. Cửa sổ thấp dùng HUD thu gọn. |
| Máy tính bảng | Nhiệm vụ chia hai cột khi phù hợp; có bố cục ngang/dọc và nút cảm ứng lớn. Gắn chuột sẽ chuyển sang điều khiển bằng chuột. |
| Điện thoại | Menu một cột; hai cần cảm ứng, nút lướt và nạp đạn riêng. Điện thoại ngang dùng HUD gọn và hộp thoại vừa màn hình. |

Game chọn bố cục theo diện tích hiển thị và cách nhập đang sử dụng. Có chừa khoảng cho tai thỏ, thanh điều hướng; xoay màn hình khi đang chơi sẽ tạm dừng để sắp xếp lại vùng chơi. Menu và hộp thoại dài có thể cuộn bằng cảm ứng.

Đồ họa có ba mức tự chọn: cao, vừa và thấp. Màn hình cảm ứng khởi đầu ở mức vừa; máy báo RAM hoặc số luồng thấp dùng mức thấp. Mức thấp giới hạn 30 FPS, độ phân giải, hạt và khói, đồng thời tắt làm mờ quầng sáng của đạn. Khi khung hình chậm kéo dài, game tự hạ chất lượng.

Đã kiểm tra bằng Chrome mô phỏng **17 cấu hình** từ 320px đến 2560px chiều rộng, gồm điện thoại ngang/dọc, tablet cảm ứng và dùng chuột, laptop, desktop và cửa sổ thấp. Đã kiểm tra thêm khoảng an toàn của màn hình, hai cần cảm ứng cùng lúc, xoay rồi tiếp tục chơi và ba loại hộp thoại. Đây là kiểm tra mô phỏng, không phải kết quả đo trên mọi thiết bị thật.

Ghi nhận tối ưu hiệu ứng: phép đo riêng 80 vệt đạn trên canvas 800×600, 3 lượt, mỗi lượt 28 mẫu sau khởi động, cho trung vị khoảng **1,0–1,1ms** ở mức quầng sáng cao và **0,2ms** khi tắt quầng sáng. Kết quả chỉ đo phần vẽ vệt đạn trong Chrome trên máy phát triển, không đại diện FPS toàn game hoặc điện thoại thật. Giữ hiệu ứng ở mức cao trên máy mạnh, giảm ở mức vừa và tắt ở mức thấp.

Điều khiển di chuyển nhận hướng ngay khi chạm lệch tâm cần, cập nhật vận tốc trực tiếp và dừng khi thả. Giữ hướng khi thanh địa chỉ thay đổi chiều cao màn hình; hiệu ứng khựng khi trúng đạn không khóa di chuyển. Kiểm tra Chrome mô phỏng: trước khi sửa, chạm giữ mà không kéo chưa làm tàu chạy; sau khi sửa, chạm lệch tâm 20px bắt đầu di chuyển trong khung hình kế tiếp, khoảng 16ms ở lần đo trên máy phát triển. Đã kiểm tra thêm hai cần cùng lúc, kéo ngón tay ra ngoài cần, hủy chạm và cấu hình thấp 30 FPS.

## Đưa lên GitHub

Đưa toàn bộ nội dung project này vào gốc repository bạn đang dùng, ví dụ `ThyThuc/vy-gay`. Ở gốc phải thấy `package.json`, `package-lock.json`, `render.yaml`, `.node-version`, `frontend/` và `backend/` cùng cấp. Giữ nguyên cấu trúc thư mục; không bọc thêm thư mục `vy gay/` ở bên ngoài.

Bản được sửa trên máy chỉ xuất hiện trên GitHub sau khi bạn tải hoặc đẩy các file mới lên. Nếu đang dùng Codespaces, cần chép đè nội dung project mới vào Codespaces trước khi chạy lệnh Git.

**Dùng trang GitHub:** mở repository → **Add file → Upload files**, đưa các file và thư mục của project vào, rồi **Commit changes** vào `main`. Kiểm tra cả `.node-version`, `frontend/aliens.js` và `frontend/assets/orion-nebula.jpg` đã xuất hiện.

**Dùng terminal trong repository đã clone hoặc Codespaces**, tại thư mục chứa `package.json`:

```sh
git status
npm ci
npm run check
npm test
git add .
git commit -m "Cap nhat STARFALL va cau hinh Render"
git push origin main
```

Nếu thư mục trên máy chưa có Git, clone repository bằng Git rồi chép nội dung project mới vào thư mục vừa clone trước khi chạy các lệnh trên. Nếu Git báo không có thay đổi để commit, kiểm tra bạn đã chép bản mới vào đúng repository.

## Triển khai trên Render

### Nếu đã có website trên Render

Mở service đang chạy → **Settings**, kiểm tra repository đúng và nhánh là `main`, rồi điền cấu hình trong bảng dưới. Với service tạo bằng Web Service thủ công, file `render.yaml` trong repository không tự thay đổi các ô Settings; bạn cần cập nhật chúng trên Render.

Bật **Auto-Deploy → On Commit**. Sau khi bản mới lên GitHub, Render sẽ build và triển khai. Nếu đã push trước khi bật tự động, chọn **Manual Deploy → Deploy latest commit**. Dùng lại service hiện tại để giữ địa chỉ website đang có.

### Nếu tạo website lần đầu

Cách dùng file cấu hình: chọn **New → Blueprint**, kết nối repository, chọn `main`, rồi kiểm tra service `starfall`, gói **Free**, khu vực Singapore trước khi triển khai.

Cách nhập thủ công: chọn **New → Web Service**, kết nối repository, rồi điền:

| Trường | Giá trị |
| --- | --- |
| Name | `starfall` hoặc tên bạn chọn |
| Language | Node |
| Branch | `main` |
| Region | Singapore |
| Root Directory | Để trống |
| Build Command | `npm ci --omit=dev && npm run check && npm test` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/healthz` |
| Environment | `NODE_ENV=production` |
| Auto-Deploy | On Commit |

Giữ **Root Directory trống** vì `package.json` nằm ở gốc. Server tự đọc `PORT` do Render cấp và lắng nghe trên `0.0.0.0`; không cần tự tạo biến `PORT` hay đổi mã nguồn. Nếu có biến `NODE_VERSION` cũ trong Environment, đổi thành `26`.

### Kiểm tra sau khi deploy

Khi trạng thái là **Live**, mở địa chỉ HTTPS Render cấp, ví dụ `https://ten-service.onrender.com`:

1. Mở `/healthz` trên cùng tên miền; kết quả phải là `{"status":"ok"}`.
2. Vào game, kiểm tra ảnh nền và quái hiển thị, đổi súng 1–4 để thấy băng đạn **100 / 20 / 12 / 10**.
3. Thử mở cùng đường dẫn trên điện thoại. Nếu vẫn thấy bản cũ trên PC, nhấn **Ctrl+F5** và kiểm tra mục Events trên Render đã triển khai commit mới.

Nếu deploy lỗi, mở **Logs** để xem lỗi đầu tiên. Lỗi không tìm thấy `package.json` thường do Root Directory hoặc vị trí file trong repository; lỗi thiếu quái hoặc nền cần kiểm tra `frontend/aliens.js` và `frontend/assets/` đã được đưa lên GitHub.

Nếu phiên bản mới có lỗi khi chơi, dùng **Rollback** về bản đã chạy tốt trong Render, rồi sửa và push lại.

Gói Free ngủ sau 15 phút không nhận yêu cầu, nên lượt mở tiếp theo có thể đợi khoảng một phút. Kỷ lục được lưu riêng trong trình duyệt của từng người chơi.

Tham khảo: [Node trên Render](https://render.com/docs/node-version), [cấu hình Blueprint](https://render.com/docs/blueprint-spec), [Web Services](https://render.com/docs/web-services), [gói Free](https://render.com/docs/free).

## Nguồn ảnh

Ảnh nền tinh vân Orion: [NASA Hubble](https://science.nasa.gov/asset/hubble/orion-nebula/), ghi nhận C.R. O'Dell (Rice University) và NASA.
