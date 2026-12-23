# Bảo mật STARFALL

## Đã có trong project

- Server chỉ phát tệp game trong danh sách cho phép, không có API ghi dữ liệu, từ chối phương thức ngoài GET/HEAD và không phát `backend/`, `.env`, `.git`.
- HTTP dùng CSP không cho chạy script hoặc CSS viết trực tiếp trong HTML, Trusted Types trên trình duyệt hỗ trợ, HSTS trên Render, `nosniff`, chống nhúng khung, chính sách quyền trình duyệt và giới hạn URL/header/thời gian yêu cầu.
- Game kiểm tra dữ liệu kỷ lục từ `localStorage` và tạo bảng giao diện bằng DOM thay vì ghép chuỗi HTML. Kỷ lục chỉ nằm trong trình duyệt và không phải dữ liệu đáng tin để trao thưởng.
- Bản lưu offline chỉ nhận tệp game có phản hồi HTTP 200 và loại nội dung phù hợp, từ chối tệp lỗi hoặc chuyển hướng, và dùng một khóa bộ nhớ đệm cố định cho mỗi tệp để URL có tham số không làm phình bộ nhớ đệm.
- CI trong `.github/workflows/ci.yml` dùng GitHub Actions ghim theo commit SHA, quyền đọc tối thiểu, `npm ci --ignore-scripts`, kiểm tra cú pháp, test và `npm audit`. Dependabot theo dõi npm và GitHub Actions.
- `render.yaml` và `render-cdn.yaml` đặt `autoDeployTrigger: checksPass`; bản Web Service có `/healthz`. Static Site CDN là lựa chọn khi có nhiều lượt truy cập.

## Chủ tài khoản cần bật trên GitHub

1. Bật xác thực hai bước cho tài khoản GitHub và bảo vệ email khôi phục.
2. Trong repository → **Settings → Branches/Rulesets**, bảo vệ `main`: yêu cầu Pull Request, yêu cầu check `verify` của workflow **Check game and security** đạt, cấm force push và cấm xóa nhánh. Chỉ bật yêu cầu review nếu có người khác thực sự có thể duyệt, để tránh tự khóa việc cập nhật.
3. Trong **Settings → Security & analysis**, bật secret scanning, push protection và Dependabot alerts nếu các tùy chọn có sẵn. Nếu repository đủ điều kiện, bật CodeQL default setup.
4. Rà soát người có quyền ghi, GitHub Apps, OAuth Apps và token; thu hồi quyền không dùng.

Tham khảo: [bảo vệ nhánh](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection).

## Chủ tài khoản cần bật trên Render

1. Bật 2FA và rà soát quyền quản trị, API key và Deploy Hook URL.
2. Với Web Service tạo thủ công, vào **Settings → Auto-Deploy → After CI Checks Pass**. `render.yaml` trong GitHub không tự thay đổi Settings của service thủ công.
3. Kiểm tra Build Command là `npm ci --ignore-scripts --omit=dev && npm run check && npm test`, Start Command là `npm start`, Health Check Path là `/healthz` và Root Directory để trống.
4. Nếu chuyển game sang Static Site CDN, chỉ phát thư mục `frontend/`; cấu hình `render-cdn.yaml` chỉ áp dụng khi tạo bằng Blueprint. Theo dõi Logs, Events, Metrics khi có 429/502.

Tham khảo: [triển khai sau khi CI đạt](https://render.com/docs/deploys), [cấu hình Static Site](https://render.com/docs/static-sites).

## Giới hạn của việc mã hóa mã nguồn

Trình duyệt phải nhận HTML/CSS/JS để chạy game. Vì vậy không thể mã hóa toàn bộ mã frontend để người chơi vẫn chạy được nhưng không thể đọc hoặc sao chép. Làm rối hay nén mã không phải lớp chống xâm nhập. Có thể đặt repository ở chế độ riêng tư để hạn chế người xem mã gốc trên GitHub; mã frontend phát tới trình duyệt vẫn công khai. Không đặt mật khẩu, API key hoặc dữ liệu riêng trong frontend. Backend hiện không được phát qua website.

`tools/source-vault.js` tạo bản sao mã nguồn mã hóa AES-256-GCM ở thư mục cha của project và khóa riêng trong thư mục người dùng. Bản `.enc` dùng để lưu trữ và khôi phục, không thay thế các tệp mà Render cần để chạy website. Không đưa tệp `.key` lên GitHub hoặc Render.
