# Tự động đăng bài lên Yandex Cloud

Viết bài trong `bai-viet/`, đẩy lên nhánh `main` trên GitHub. GitHub Actions dựng trang web rồi tải lên Yandex Object Storage. Không có mật khẩu hay key nào phải lưu trên GitHub.

## Kết nối (làm một lần)

### 1. Tạo repo GitHub

Tạo repo trống tại <https://github.com/new>, rồi đẩy thư mục này lên nhánh `main`.

Mở tab **Actions**, bấm vào lần chạy đầu tiên. Cuối trang có mục **Dán vào Yandex Cloud** với ba giá trị Issuer, Audience, Subject. Giữ trang này để dùng ở bước 3. Lần chạy này chỉ cảnh báo chưa cấu hình, chưa đăng gì.

### 2. Tạo bucket

Trong <https://console.yandex.cloud>, nên tạo một folder riêng cho trang web, rồi mở **Object Storage** và tạo bucket:

- **Read objects**: For all (ai cũng xem được trang).
- Không bật mã hóa (encryption), vì bucket mã hóa không làm web được.
- Vào cài đặt **Website** của bucket, bật **Hosting**, trang chủ là `index.html`.

### 3. Cho phép GitHub tải lên

Trong **Identity and Access Management** của cùng folder:

1. **Service accounts**: tạo một tài khoản, ví dụ `github-dang-bai`. Trong **Access bindings** của folder, gán cho nó vai trò `storage.editor`.
2. **Workload identity federations** > **Create federation**:
   - Issuer: giá trị Issuer ở bước 1
   - Audience: giá trị Audience ở bước 1
   - JWKS address: `https://token.actions.githubusercontent.com/.well-known/jwks`
3. Mở service account vừa tạo > **Link to federation**, chọn federation đó và dán giá trị **Subject**.

Dán đúng Subject mà GitHub in ra. Repo mới có thêm ID số trong giá trị này, nên khác với ví dụ trong tài liệu của Yandex.

### 4. Khai báo cho GitHub

Trong repo: **Settings** > **Secrets and variables** > **Actions** > tab **Variables**, thêm:

| Tên | Giá trị |
|---|---|
| `YC_SA_ID` | ID của service account |
| `YC_BUCKET` | Tên bucket |

Vào **Actions** > **Dang bai len Yandex Cloud** > **Run workflow**. Trang web nằm ở `https://<tên-bucket>.website.yandexcloud.net`.

## Đăng bài mới

1. Chép `bai-viet/_mau.md` thành `bai-viet/ten-bai.md`. Tên file là địa chỉ của bài.
2. Sửa nội dung, ảnh để trong `bai-viet/anh/`.
3. Commit và đẩy lên `main`. Cũng có thể tạo file ngay trên trang web GitHub.

- File bắt đầu bằng `_` không được đăng. Repo công khai thì người khác vẫn đọc được file đó trên GitHub.
- Đổi tên trang: `cau-hinh.json`. File trong `static/` được chép nguyên ra gốc trang web.
- Gỡ hoặc đổi tên bài: đẩy lên xong thì bấm **Run workflow** và chọn ô xóa file cũ. Ô này xóa **toàn bộ** bucket rồi tải lại, nên đừng để file khác trong bucket.
- Xem thử trên máy: `npm install`, `npm run build`, rồi mở `dist/index.html`.

## Khi bị lỗi

- `Failed to exchange token`: Issuer, Audience hoặc Subject chưa khớp, hoặc `YC_SA_ID` sai.
- `AccessDenied` khi tải lên: service account chưa có vai trò `storage.editor` ở folder chứa bucket.
- Mở trang web bị 403: bucket chưa cho đọc công khai.
