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
  offline.js       Đăng ký bản lưu dự phòng trong trình duyệt
  sw.js            Phát bản game đã lưu khi website tạm thời trả lỗi
  renderer.js      Phi thuyền, sinh vật, boss và cảnh vũ trụ
  aliens.js        Hình vẽ, chuyển động và bộ nhớ đệm cho quái, lính ngoài hành tinh, boss
  assets/          Ảnh nền đi kèm game; phải đưa cả thư mục này lên GitHub
backend/
  server.js        Server Node.js phục vụ website
  server.test.js   Kiểm tra server và file được phục vụ
  game.test.js     Kiểm tra boss ở đợt 3/6/9, mục tiêu di chuyển và chuyển ải
  sw.test.js       Kiểm tra bản lưu offline không nhận tệp sai loại hoặc URL lạ
  source-vault.test.js  Kiểm tra khóa và tính toàn vẹn bản mã hóa
tools/
  source-vault.js  Mã hóa, kiểm tra và khôi phục bản sao mã nguồn
package.json       Lệnh chạy và phiên bản Node
package-lock.json  Khóa cấu hình npm
render.yaml        Cấu hình Web Service Render hiện tại
render-cdn.yaml    Cấu hình tùy chọn cho Static Site trên CDN của Render
.github/           Kiểm tra CI và cập nhật dependency tự động
SECURITY.md        Trạng thái bảo vệ và các cài đặt GitHub/Render cần bật
.node-version      Chọn Node.js 26.x cho Render
.gitignore         Loại file tạm, thư viện cài trên máy và file môi trường khỏi Git
```

Node.js **26.x**. Game không cần database, khóa API hay thư viện ngoài. Render dùng `.node-version` để chọn phiên bản Node; nếu service đã có biến `NODE_VERSION` thì đặt giá trị biến này là `26` để khớp với project.

## Chạy trên máy

Mở terminal tại thư mục chứa `package.json`:

```sh
npm ci --ignore-scripts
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
npm ci --ignore-scripts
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

Bật **Auto-Deploy → After CI Checks Pass** sau khi `.github/workflows/ci.yml` đã có trên GitHub. Sau khi bản mới lên GitHub và CI đạt, Render sẽ build và triển khai. Nếu đã push trước khi bật tự động, chọn **Manual Deploy → Deploy latest commit**. Dùng lại service hiện tại để giữ địa chỉ website đang có.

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
| Build Command | `npm ci --ignore-scripts --omit=dev && npm run check && npm test` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/healthz` |
| Environment | `NODE_ENV=production` |
| Auto-Deploy | After CI Checks Pass |

Giữ **Root Directory trống** vì `package.json` nằm ở gốc. Server tự đọc `PORT` do Render cấp và lắng nghe trên `0.0.0.0`; không cần tự tạo biến `PORT` hay đổi mã nguồn. Nếu có biến `NODE_VERSION` cũ trong Environment, đổi thành `26`.

### Kiểm tra sau khi deploy

Khi trạng thái là **Live**, mở địa chỉ HTTPS Render cấp, ví dụ `https://ten-service.onrender.com`:

1. Mở `/healthz` trên cùng tên miền; kết quả phải là `{"status":"ok"}`.
2. Vào game, kiểm tra ảnh nền và quái hiển thị, đổi súng 1–4 để thấy băng đạn **100 / 20 / 12 / 10**.
3. Thử mở cùng đường dẫn trên điện thoại. Nếu vẫn thấy bản cũ trên PC, nhấn **Ctrl+F5** và kiểm tra mục Events trên Render đã triển khai commit mới.

Nếu deploy lỗi, mở **Logs** để xem lỗi đầu tiên. Lỗi không tìm thấy `package.json` thường do Root Directory hoặc vị trí file trong repository; lỗi thiếu quái hoặc nền cần kiểm tra `frontend/aliens.js` và `frontend/assets/` đã được đưa lên GitHub.

Nếu phiên bản mới có lỗi khi chơi, dùng **Rollback** về bản đã chạy tốt trong Render, rồi sửa và push lại.

Web Service gói Free ngủ sau 15 phút không nhận yêu cầu, nên lượt mở tiếp theo có thể đợi khoảng một phút. Kỷ lục được lưu riêng trong trình duyệt của từng người chơi.

Tham khảo: [Node trên Render](https://render.com/docs/node-version), [cấu hình Blueprint](https://render.com/docs/blueprint-spec), [Web Services](https://render.com/docs/web-services), [gói Free](https://render.com/docs/free).

## Bảo vệ website

Render tự lọc các đợt DDoS ở tầng mạng. Server game chỉ phục vụ các tệp cần thiết trong `frontend/`, không có đường dẫn ghi dữ liệu hoặc API quản trị. Bộ giới hạn 180 yêu cầu/phút/IP đã được gỡ vì có thể chặn nhầm nhiều người dùng chung một mạng. `/healthz` vẫn luôn khả dụng ở tầng ứng dụng để Render kiểm tra tình trạng server. Tệp game được giữ trong bộ nhớ sau khi khởi động, có ETag để giảm việc truyền lại; ảnh nền được trình duyệt lưu trong 24 giờ.

Server giới hạn kích thước URL/header, thời gian nhận yêu cầu, chặn phương thức ghi và đường dẫn ngoài danh sách công khai. CSP, HSTS khi chạy trên Render và các header khác giúp giảm nguy cơ chèn mã hoặc nhúng website vào trang khác. Không đặt mật khẩu, token hoặc dữ liệu riêng trong `frontend/` hay repository công khai. Chỉ người có quyền ghi GitHub/Render mới được sửa bản triển khai; nên bật xác thực hai bước cho các tài khoản đó.

Game kiểm tra kiểu và giới hạn kỷ lục đọc từ `localStorage`, tạo các bảng trong giao diện bằng phần tử DOM thay vì ghép `innerHTML`, và dùng CSP Trusted Types trên trình duyệt hỗ trợ. GitHub Actions chạy `npm ci --ignore-scripts`, kiểm tra cú pháp, bài test và `npm audit`; Dependabot theo dõi npm và GitHub Actions. Các GitHub Action được ghim theo commit SHA. Sau khi đẩy tệp mới lên GitHub, bật bảo vệ nhánh `main`, secret scanning/push protection và xác thực hai bước cho GitHub/Render trong phần cài đặt tài khoản. Các cài đặt này không thể bật chỉ bằng tệp trong repository.

HTML/CSS/JS gửi cho người chơi không thể mã hóa để trình duyệt chạy mà người nhận không xem được. Nén hoặc làm rối mã cũng không ngăn người có ý định sao chép hay sửa bản chạy trong trình duyệt; không đặt bí mật trong đó. Nếu muốn che mã gốc trên GitHub, có thể để repository ở chế độ riêng tư và kết nối Render với repository đó, nhưng mã frontend được phát ra vẫn là công khai.

### Mã hóa bản sao mã nguồn

Chạy `npm run encrypt-source` tại thư mục project. Lệnh tạo `STARFALL-source.enc` ở **thư mục cha của project** và khóa `.starfall-source.key` trong **thư mục người dùng**, đều nằm ngoài phần bạn đưa lên GitHub. Bản sao được mã hóa bằng AES-256-GCM với khóa ngẫu nhiên 256 bit. Chạy `npm run verify-encrypted-source` để giải mã trong bộ nhớ và đối chiếu toàn bộ tệp với project hiện tại. Nếu cần khôi phục, chạy `node tools/source-vault.js restore ../STARFALL-restored`; thư mục đích phải chưa tồn tại. Lệnh mã hóa sẽ từ chối ghi đè bản mã và khóa đã có.

Giữ `STARFALL-source.key` riêng tư và tách khỏi bản `.enc`; mất khóa thì không thể khôi phục bản sao. Các tệp đang chạy của website vẫn phải ở dạng trình duyệt đọc được, nên bản sao mã hóa này chỉ bảo vệ bản lưu trữ, không ngăn người chơi xem mã frontend hoặc thay thế bảo vệ GitHub/Render.

Không thể chặn hoàn toàn F12, mở DevTools ở tab khác, xem Network hay sao chép HTML/CSS/JS đã gửi tới trình duyệt. Các phím tắt bị chặn bằng JavaScript không tạo ra lớp bảo mật. Người chơi có thể sửa bản game trong trình duyệt của họ, nhưng việc đó không sửa tệp trên server. Kỷ lục hiện chỉ lưu trong trình duyệt, không phải dữ liệu tin cậy trên server.

Web Service giữ kết nối HTTP nhàn rỗi với proxy tối đa 120 giây, nhưng giới hạn thời gian nhận header ở 30 giây và toàn bộ yêu cầu ở 60 giây để giảm nguy cơ giữ kết nối quá lâu. Server vẫn nghe trên `0.0.0.0:$PORT`, trả `/healthz` nhanh và kiểm tra toàn bộ tệp công khai trước khi mở cổng. Sau một lần tải thành công, trình duyệt lưu các tệp game; bản lưu chỉ nhận đúng tệp và loại nội dung, không tạo thêm bản sao khi URL có tham số khác nhau. Nếu lần sau Render trả 502/429 hoặc mất kết nối, người chơi vẫn có thể mở bản đã lưu. Lượt truy cập đầu tiên vẫn cần tải từ website. Các điều chỉnh này giảm một số trường hợp gián đoạn; chúng không ngăn được lỗi hạ tầng, giới hạn gói Free hoặc lúc service chưa sẵn sàng.

Nếu gặp HTTP 502, xem **Render → service → Logs, Events, Metrics** để tìm lỗi khởi động, health check, `ECONNRESET`, CPU/RAM hoặc lưu lượng truy cập. 502 riêng lẻ không chứng minh có tấn công. Nếu muốn tránh việc Web Service Free ngủ và khởi động lại khi ít người truy cập, dùng Static Site CDN ở phần dưới. Tham khảo: [DDoS trên Render](https://render.com/docs/ddos-protection), [xử lý lỗi 502](https://render.com/docs/troubleshooting-deploys#502-bad-gateway).

### Khi có nhiều người truy cập hoặc gặp HTTP 429

Game chỉ chạy trong trình duyệt và không gọi API, vì vậy cách phù hợp nhất để phục vụ nhiều người là **Render Static Site**: các tệp `frontend/` được phát từ CDN toàn cầu, không cần một tiến trình Node duy nhất phục vụ mọi lượt tải. File `render-cdn.yaml` đã chuẩn bị cấu hình Static Site và các header bảo mật. Tạo **New → Static Site** trong Render từ cùng repository và nhánh `main`; đặt **Build Command** là `npm ci --ignore-scripts --omit=dev && npm run check && npm test`, **Publish Directory** là `frontend`. Nếu tạo bằng Blueprint, chọn đường dẫn `render-cdn.yaml` khi thiết lập. Static Site mới sẽ có URL Render mới; `vutru.onrender.com` của Web Service hiện tại không tự chuyển sang Static Site. Sau khi kiểm tra site mới, mới dùng URL đó hoặc chuyển tên miền riêng sang.

Static Site không có `/healthz` hay server Node chạy thường trực; các tệp trong `backend/` vẫn dùng để chạy và kiểm tra trên máy. Static Site không ngủ sau 15 phút như Web Service Free. Tuy nhiên, không thể cam kết 1.000 hay 100.000 người cùng lúc chỉ bằng mã nguồn: Render vẫn áp dụng giới hạn lưu lượng/băng thông của gói và cơ chế chống tấn công ở lớp mạng. Nếu HTTP 429 đến từ Cloudflare/Render, khởi động lại Web Service hoặc bỏ giới hạn trong Node không xóa được giới hạn đó. Xem **Metrics/Logs** của service và [tài liệu 429 của Render](https://render.com/docs/troubleshooting-deploys#429-too-many-requests) để phân biệt giới hạn gói với lưu lượng bị chặn do nghi tấn công.

## Nguồn ảnh

Ảnh nền tinh vân Orion: [NASA Hubble](https://science.nasa.gov/asset/hubble/orion-nebula/), ghi nhận C.R. O'Dell (Rice University) và NASA.
