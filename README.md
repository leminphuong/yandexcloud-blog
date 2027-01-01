# Trang game trên Yandex Cloud

Hai trang tĩnh, mỗi trang một bucket Yandex Object Storage:

| Mã | Bucket | Địa chỉ |
|---|---|---|
| `id` | `crazygames-id` | <https://crazygames-id.website.yandexcloud.net> |
| `tw` | `crazygames-tw` | <https://crazygames-tw.website.yandexcloud.net> |

Repo này chỉ giữ giao diện. Game, bài viết, ảnh và bản dịch lấy từ [lapakgim](https://github.com/leminphuong/lapakgim).

## Đăng game và bài viết

Thêm vào lapakgim như bình thường rồi đẩy lên GitHub. Mỗi giờ, workflow ở đây kiểm tra lapakgim; có gì mới thì dựng lại và tải lên. Muốn đăng ngay: tab **Actions** > **Dang bai len Yandex Cloud** > **Run workflow**.

### Thêm nhanh game của mình bằng link

```
node them.mjs https://ten-game.pages.dev/
```

Lệnh này đọc hai bản ngôn ngữ của trang game (`/`, `/zh-tw/`), tự lấy tên, mô tả, cách chơi, ghép bìa, rồi ghi vào `them/`. Thêm `--simulasi` nếu không phải game nấu ăn. Xong thì commit và đẩy lên. Game thêm kiểu này chỉ có ở hai trang Yandex; lapakgim có cùng game thì bản của lapakgim được dùng.

Bài viết chỉ dành cho trang Yandex nằm trong `them/articles.json`, chia theo mã trang. `body` là mảng đoạn văn: `## ` và `### ` là tiêu đề, các dòng `1. `, `2. ` liền nhau thành danh sách. Link đầu tiên trong `links` trỏ tới `/game/<slug>/` để bài gắn với game. Lapakgim có bài cùng slug thì bản của lapakgim được dùng.

### Tự thêm game từ 6767games.com

Workflow **Them game moi tu 6767games** chạy mỗi 6 giờ: đọc <https://6767games.com/sitemap.xml>, chọn tối đa 4 game chưa có (mới nhất trước), nhờ Claude viết trang game và bài hướng dẫn tiếng Trung, rồi commit và đăng lên trang Đài Loan. Bìa lấy từ ảnh chia sẻ của game. Game chặn nhúng hoặc dùng camera thì mở ở tab mới. Bài chép nguyên văn trang gốc bị loại.

Cần một secret trong **Settings** > **Secrets and variables** > **Actions**, chọn một trong hai:

- `CLAUDE_CODE_OAUTH_TOKEN`: chạy `claude setup-token` trên máy rồi dán token. Dùng hạn mức gói Claude đang có.
- `ANTHROPIC_API_KEY`: trả tiền theo lượng dùng.

Chưa có secret thì workflow chỉ báo còn bao nhiêu game chưa thêm. Chạy trên máy: `node 6767.mjs`, hoặc `node 6767.mjs peel egg` để chọn game. Muốn thay bìa thì ghi đè ảnh `them/anh/6767-*`. Muốn bỏ hẳn một game thì thêm mã của nó vào `skip` trong `6767.mjs`, vì chỉ xóa khỏi `them/games.json` thì lần sau nó được thêm lại.

Khi gỡ game hoặc bài, trang cũ vẫn còn trong bucket. Bấm **Run workflow** và chọn ô xóa file cũ. Ô này xóa **toàn bộ** hai bucket rồi tải lại, nên đừng để file khác trong đó.

GitHub tự tắt lịch hằng giờ nếu repo này không có commit nào trong 60 ngày. Khi đó vào tab Actions bật lại.

## Kết nối Yandex Cloud (làm một lần)

### 1. Hai bucket

Trong từng bucket trên <https://console.yandex.cloud>:

- **Settings** > **General**: **Read objects** và **Read object list** chọn **For all**.
- **Settings** > **Website**: chọn **Hosting**, trang chủ `index.html`, trang lỗi `404.html`.
- Không bật mã hóa (encryption).

### 2. Cho phép GitHub tải lên

Mở lần chạy mới nhất trong tab **Actions**, cuối trang có mục **Dán vào Yandex Cloud** với Issuer, Audience và Subject. Sau đó trong **Identity and Access Management** của folder chứa hai bucket:

1. **Service accounts**: tạo `github-dang-bai`. Trong **Access bindings** của folder, gán cho nó vai trò `storage.editor`.
2. **Workload identity federations** > **Create federation**: dán Issuer, Audience. JWKS address là `https://token.actions.githubusercontent.com/.well-known/jwks`.
3. Mở service account > **Link to federation**, chọn federation vừa tạo và dán Subject. Dán đúng giá trị GitHub in ra, vì repo mới có thêm ID số, khác ví dụ trong tài liệu của Yandex.

### 3. Khai báo cho GitHub

**Settings** > **Secrets and variables** > **Actions** > tab **Variables**: thêm `YC_SA_ID` là ID của service account. Rồi bấm **Run workflow**.

## Sửa giao diện

- Tên trang, bucket, mã Google Analytics: `config.mjs`. Tên và khẩu hiệu bỏ trống thì lấy theo lapakgim.
- Màu và bố cục: `static/style.css`. Thao tác: `static/app.js`. Khung HTML: `build.mjs`.
- SEO: khối `seo` trong `config.mjs` (tiêu đề, mô tả, trang thể loại và chủ đề `/category/...`; game mới có 雙人, 台灣 hay 夜市 thì thêm slug vào `topics`). Hiện chỉ trang `tw` bật; trang không có khối này giữ khung cơ bản.
- Thứ tự game ở trang chủ Indonesia: `them/populer-id.json`, xếp theo số người vào trong Google Analytics (báo cáo Trang và màn hình), nhiều nhất đứng đầu. Game không có trong danh sách xếp sau theo ngày thêm.
- `check.mjs` chạy trước mỗi lần đăng. Có link hỏng hoặc dữ liệu lỗi thì trang đó không được đăng, bản cũ giữ nguyên.

## Chạy thử trên máy

Cần Node 20.9 trở lên. Chép lapakgim vào `nguon/` rồi dựng:

```
git clone https://github.com/leminphuong/lapakgim nguon
npm install
npm run build
npm run check
npx serve dist/id
```

## Khi bị lỗi

- `Failed to exchange token`: Issuer, Audience hoặc Subject chưa khớp, hoặc `YC_SA_ID` sai.
- `AccessDenied` khi tải lên: service account chưa có vai trò `storage.editor` ở folder chứa bucket.
- `NoSuchWebsiteConfiguration`: bucket chưa bật Hosting. Lỗi 403: bucket chưa cho đọc công khai.

## Giao diện riêng của trang Indonesia

Trang `id` dùng giao diện poster: `poster.mjs` (khung trang), `static/poster.css`, `static/poster.js`. Bật bằng `poster` trong `config.mjs`; `pilihan` là các game trong băng chuyền đầu trang. Trang `tw` vẫn dùng giao diện cũ.

Game Malaysia lấy từ localgames.duabitstudio.com, lưu ở `them/localgames.json` và `them/lg/`. Muốn cập nhật thì chạy `node localgames.mjs`, rồi đẩy lên.

Game web khác của trang Indonesia nằm ở `them/web-id.json`, nhập tay: nút chơi mở trang của tác giả, ảnh ở `them/anh/<slug>.webp` (bìa 4:5) và `-1`, `-2` (ảnh ngang).

Bài viết theo từng game nằm ở `them/blog-id.json`: `{ game, title, excerpt, body, faq, date }`, địa chỉ là `/artikel/cara-main-<slug game>/`. Ảnh, link và nút chơi tự lấy theo game; xóa game thì bài cũng ẩn.

SEO của trang Indonesia nằm ở `seo-id.mjs`: tiêu đề, mô tả, câu hỏi thường gặp, trang thể loại (`cats`) và trang chủ đề (`topics`). Trang nào có dưới 3 game thì không dựng.

Game chưa có `play` hiện nhãn "Belum rilis", không có nút chơi; `info` là link theo dõi.

### Chơi ngay trong trang hay mở tab mới

Game có `embed` thì chơi ngay trong trang (iframe chỉ tải khi bấm nút). Không có thì nút chơi mở trang của tác giả ở tab mới. Chữ, ảnh và dữ liệu SEO của trang giống nhau ở cả hai kiểu. Game nào bị tác giả chặn nhúng về sau thì xóa `embed` của nó.

### Bổ sung cho game cũ

`them/lengkap-id.json`: `{ "<slug>": { about, how, developer, usia, sumber, embed, shots } }`. Chỉ điền vào chỗ game còn trống, không ghi đè và không đổi địa chỉ trang. `usia` là độ tuổi ước lượng, `sumber` là bài Threads giới thiệu game.

### Bình luận

Khách viết bình luận không cần đăng nhập, tên được chọn ngẫu nhiên. Trang tĩnh không lưu được nên cần một Cloud Function:

1. Yandex Cloud > **Cloud Functions** > **Create function**, đặt tên `komentar`. Runtime **Node.js 22**, dán `komentar/index.js` vào file `index.js`, entrypoint `index.handler`, timeout 10 giây, service account là tài khoản đang dùng để tải trang lên (có `storage.editor`).
2. Ở trang của function, bật **Public function** rồi chép **Link to invoke**.
3. GitHub > **Settings** > **Secrets and variables** > **Actions** > **Variables**: tạo `KOMENTAR_URL` với link đó, rồi chạy lại workflow.

Chưa có `KOMENTAR_URL` thì trang ẩn phần bình luận. Bình luận nằm trong bucket riêng `crazygames-id-komentar`, mỗi game một file; muốn xóa bình luận thì sửa file của game đó.
