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

Khi gỡ game hoặc bài, trang cũ vẫn còn trong bucket. Bấm **Run workflow** và chọn ô xóa file cũ. Ô này xóa mọi file trong hai bucket không thuộc website, nên đừng để file khác trong đó.

### Tải lên và cache

`tai-len.mjs` lấy danh sách file trong bucket (1000 file mỗi lượt, kèm mã MD5), so với bản vừa dựng và chỉ gửi file mới hoặc đã đổi. Nó không gửi HEAD cho từng file. Ảnh, CSS, JS lên trước, HTML lên sau.

| File | Trình duyệt giữ |
| --- | --- |
| Ảnh, CSS, JS, font có mã nội dung trong tên | 1 năm |
| Icon và ảnh chia sẻ có tên cố định | 1 ngày |
| HTML, sitemap, RSS, dữ liệu tìm kiếm | 10 phút |

Sửa luật trong `luatCache`; lần đăng kế tiếp tự gửi lại đúng các file bị ảnh hưởng. Thêm một game thường chỉ đổi vài chục file. Sửa CSS hoặc JS thì mọi trang HTML đổi theo, vì tên file mới nằm trong từng trang. Số game và ngày cập nhật ở chân trang chỉ ghi trên trang chủ, cũng vì lý do này.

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

## Blog (`/blog/`, trang Indonesia)

Blog đang bật. Đổi `publik` trong `blog/settings.json` thành `false` là tắt: website không còn trang `/blog/` nào, dữ liệu vẫn giữ.

### Dùng hằng ngày

```
npm run blog          # trang quản trị: http://127.0.0.1:4790 (chỉ mở được trên máy này)
npm run blog:cek      # kiểm tra chất lượng toàn bộ bài
npm run blog:ekspor   # xuất 7 file JSON vào blog/ekspor/
npm test              # kiểm thử tự động
```

Trong trang quản trị: viết, sửa (Markdown hoặc trực quan), xem trước, đăng, hẹn giờ, sửa hàng loạt, nhập/xuất, quản lý chuyên mục, nhãn, tác giả, nguồn. Nút Đăng luôn chạy kiểm tra trước; bài có lỗi bị chặn và chuyển sang "Needs Review". Thay đổi chỉ lên website sau khi commit và push.

Xem thử cả website kèm bản nháp (mọi trang Blog đều `noindex`): `BLOG_PRATINJAU=1 node build.mjs id` (PowerShell: `$env:BLOG_PRATINJAU='1'; node build.mjs id`). Đừng tải bản này lên.

### Đăng bài

Chọn bài trong trang quản trị rồi bấm Đăng (chỉ bài qua kiểm tra mới được đăng), sau đó commit và push. Muốn hẹn giờ dần thì dùng `node blog/lich.mjs --so 10 --mulai <ngày> --pasang`.
Workflow hằng giờ tự nhận ra bài hẹn giờ vừa tới hạn và dựng lại trang.

### Dữ liệu

| Chỗ | Nội dung |
| --- | --- |
| `blog/posts/<id>.json` | Mỗi bài một file. `content` là Markdown; HTML, mục lục, số từ và thời gian đọc tự tính |
| `blog/data/topics.json` | Chủ đề; `missing` ghi rõ thông tin còn thiếu |
| `blog/data/categories.json`, `authors.json` | Chuyên mục, tác giả |
| `blog/data/calendar.json` | Lịch đăng |
| `blog/data/threads.json` | Link, số likes của bài Threads và ngày thu thập |
| `blog/data/proposals.json`, `task-log.json` | Đề xuất và nhật ký của việc định kỳ |
| `blog/settings.json` | Bật/tắt Blog, từng việc định kỳ, mặc định của AI |
| `blog/HUONG-DAN-VIET.md`, `blog/aturan.mjs` | Quy tắc viết, cũng là hướng dẫn cho AI |

Website là trang tĩnh nên không có máy chủ cơ sở dữ liệu: kho là các file JSON trên. Thêm trường mới thì sửa `KOSONG` trong `blog/kho.mjs`, bài cũ tự được điền khi đọc. Trang tĩnh cũng không đếm lượt xem, nên `views` để trống.

Cú pháp riêng trong bài: `::game slug` … `Sorotan: a; b` … `::`, `::tabel`, `::video <mã YouTube> | tên`, `::html` … `::`.

### Tạo bài bằng AI

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
node blog/ai.mjs viet --so 5 --loai best      # viết 5 chủ đề chưa có bài
node blog/ai.mjs tiep                         # chạy tiếp đợt bị dừng, thử lại bài lỗi
```

- Mặc định dùng `claude-opus-5-6`, đổi được trong trang quản trị. Mô hình này yêu cầu tổ chức cho lưu dữ liệu 30 ngày. Khi bộ lọc an toàn từ chối, API tự chuyển sang mô hình dự phòng (trừ Haiku và chế độ batch).
- `--batch` rẻ bằng nửa nhưng có thể chờ tới 24 giờ. Mỗi đợt dừng khi chạm `batas_biaya_usd`; các bài đang viết dở lúc đó vẫn tính tiền.
- Bài đã có không bị tạo lại trừ khi chọn "Tạo lại". Chủ đề thiếu dữ liệu không được viết.
- Khóa chỉ nằm trong biến môi trường; không bao giờ ghi vào file hay gửi ra trình duyệt.

### Việc định kỳ

Workflow `blog-dinh-ky.yml` chỉ chạy khi bấm tay trong tab Actions; muốn tự chạy thì thêm `schedule`. Nó chỉ ghi đề xuất, không tự đăng bài. Chạy tay: `node blog/otomatis.mjs harian`. Viết bài tự động (`tulis_dengan_ai`) mặc định tắt; muốn bật cần secret `ANTHROPIC_API_KEY` trên GitHub. Nguồn RSS theo dõi khai báo trong mục Tự động.
