import seoId from './seo-id.mjs';
// Hai trang, mỗi trang một bucket Yandex Object Storage.
// name, tagline: bỏ trống thì lấy theo lapakgim. analyticsId: mã Google Analytics, để trống để tắt.
const trang = (bucket) => ({ bucket, siteUrl: `https://${bucket}.website.yandexcloud.net`, name: '', tagline: '', analyticsId: '' });

// SEO của trang Đài Loan, viết theo cách người Đài Loan tìm game: 小遊戲, 免費小遊戲線上玩, 雙人小遊戲...
// "CrazyGames" là thương hiệu của công ty khác, nên trang dùng tên riêng và không tự nhận là CrazyGames.
// text: thay chữ của lapakgim. cats, topics: trang /category/<slug>/, cần ít nhất 3 game mới hiện. topics chọn game theo slug.
const seoTw = {
  locale: 'zh_TW',
  currency: 'TWD',
  og: '/anh/share-tw.jpg',
  kw: '小遊戲',
  homeTitle: '免費小遊戲線上玩｜網頁遊戲免下載、免安裝',
  freeTitle: '{name}｜免費{kw}線上玩',
  gameTitle: '{name}｜{kw}線上玩',
  longTitle: '{name}｜{kw}',
  coverAlt: '{name} 小遊戲封面',
  moreTitle: '更多同類小遊戲',
  text: {
    search: '搜尋小遊戲',
    games: '小遊戲',
    articles: '攻略',
    hero: '免費小遊戲線上玩，打開網頁就開始',
    homeDesc: '{n} 款網頁小遊戲線上玩，免下載、免安裝。料理、模擬、賽車、動作、雙人和台灣夜市小遊戲一次找齊，手機、電腦打開瀏覽器就能開始，還有中文玩法與攻略。',
    allGames: '全部小遊戲',
    count: '{n} 款小遊戲',
    more: '顯示全部 {n} 款小遊戲',
    none: '找不到符合的小遊戲。換個關鍵字，或選「全部」。',
    latest: '小遊戲攻略與推薦',
    allArticles: '所有攻略',
    listTitle: '小遊戲攻略與網頁遊戲推薦',
    listDesc: '網頁小遊戲中文攻略：完整食譜、隱藏配方、過關與五星技巧，還有免下載小遊戲推薦和台灣遊戲消息，玩之前先看這裡。',
    similar: '類似小遊戲',
    seeGames: '看全部小遊戲',
    otherArticles: '其他攻略',
    readAlso: '攻略與延伸閱讀',
    category: '小遊戲分類',
    footer: '{name} 是給台灣玩家的小遊戲網站，收錄免下載的網頁小遊戲和中文攻略。',
    copy: '更新日期：{date}。所有遊戲名稱與商標均屬各自權利人所有。本站為獨立網站，與 CrazyGames.com 無關。',
    aboutNav: '關於本站',
    aboutTitle: '關於{name}',
    aboutDesc: '{name}是給台灣玩家的免下載小遊戲網站，收錄台灣製作與支援繁體中文的網頁遊戲，提供玩法說明、攻略和開發者官方連結。',
    aboutText: [
      '{name}是給台灣玩家的小遊戲網站，收錄台灣製作或支援繁體中文的網頁遊戲，並撰寫玩法說明和攻略。',
      '每款小遊戲都不用下載或安裝。有些可以直接在本站玩，其他會開啟開發者的官方頁面。',
      '本站為獨立網站，與 CrazyGames.com 沒有任何關係。遊戲名稱、標誌與商標均屬各自權利人所有。',
    ],
  },
  introTitle: '不用下載的線上小遊戲網站',
  intro: ['瘋玩小遊戲收錄 {n} 款網頁小遊戲，有台灣開發者的作品，也有支援繁體中文的海外遊戲。通勤、午休或無聊的時候，選一款就能開始。'],
  faq: [
    ['玩小遊戲需要下載或安裝嗎？', '不用。所有小遊戲都在瀏覽器裡執行，點「開始玩」就會載入。部分遊戲會開啟開發者的官方網頁。'],
    ['手機可以玩嗎？', '大部分小遊戲支援手機和電腦。少數遊戲需要較新的瀏覽器、網路攝影機或橫向畫面，遊戲頁面會說明。'],
    ['有可以兩個人一起玩的小遊戲嗎？', '有。雙人小遊戲分類裡有同機對戰、雙人合作，也有開房間或傳連結跟朋友比的遊戲。'],
  ],
  cats: {
    料理: { slug: 'cooking', title: '料理小遊戲線上玩｜煮飯、做菜遊戲免下載', h1: '料理小遊戲', desc: '{n} 款料理小遊戲線上玩，免下載：煎牛排、烤章魚燒、煮珍珠奶茶、炒飯、炸雞，還能經營自己的小吃攤，附中文玩法與食譜攻略。', text: '想煮飯、做菜或開小吃攤，都可以從這裡挑。牛排、章魚燒、珍珠奶茶、炒飯和炸雞，備料、顧火、調味全部自己來，再端給客人評分。' },
    模擬: { slug: 'simulation', title: '模擬小遊戲線上玩｜經營、職業體驗網頁遊戲', h1: '模擬小遊戲', desc: '{n} 款模擬小遊戲線上玩，免下載：手搖飲店員、護理師、牙醫、收銀員、晶圓廠工程師，還有夜市經營和魔法藥水，附中文玩法說明。', text: '到手搖飲店上班、當一天護理師、替客人結帳，或經營自己的夜市小吃店。這些模擬小遊戲打開網頁就能體驗。' },
    競速: { slug: 'racing', title: '賽車小遊戲線上玩｜機車、卡丁車網頁遊戲', h1: '賽車小遊戲', desc: '{n} 款賽車、機車小遊戲線上玩，免下載：開卡丁車環島、騎速克達跑北宜公路、重機夜騎台北，附操作方式與中文玩法說明。', text: '開卡丁車環島、騎速克達挑戰九彎十八拐，或跨上重機夜騎台北。賽車和機車小遊戲打開網頁就能上路。' },
    運動: { slug: 'sports', title: '運動小遊戲線上玩｜羽球、棒球網頁遊戲', h1: '運動小遊戲', desc: '{n} 款運動小遊戲線上玩，免下載：羽球單打雙打、動物羽球大亂鬥、台灣棒球員養成，附操作方式與中文玩法說明，打開網頁就能上場。', text: '想打羽球，可以認真對決，也可以看肥貓亂殺一通；喜歡棒球，就從高中球員一路打到職業。' },
    動作: { slug: 'action', title: '動作小遊戲線上玩｜格鬥、闖關網頁遊戲免下載', h1: '動作小遊戲', desc: '{n} 款動作小遊戲線上玩，免下載：街貓格鬥、下樓梯挑戰、操控颱風閃避，還有對著鏡頭比手勢施法，附操作方式與中文玩法說明。', text: '跟街貓打架、從 101 樓一路往下跳，或化身颱風到處閃避。這些動作小遊戲規則簡單，考驗的是反應。' },
    益智: { slug: 'puzzle', title: '益智小遊戲線上玩｜解謎、測驗網頁遊戲免下載', h1: '益智小遊戲', desc: '{n} 款益智小遊戲線上玩，免下載：每日迷宮、數字連線、密室文字解謎、熱量二選一和記憶測驗，附操作方式與中文玩法說明。', text: '想動動腦的時候可以來這裡。有走迷宮、算數連線、文字解謎，也有考記憶和常識的小測驗，每一局都不用花太多時間。' },
  },
  topics: [
    { slug: 'two-player', title: '雙人小遊戲線上玩｜跟朋友對戰、合作免下載', h1: '雙人小遊戲', desc: '{n} 款雙人小遊戲線上玩，免下載：同機對戰、雙人合作划船、開房間打羽球，或傳連結跟朋友比分數，附操作方式與中文玩法說明。', text: '跟朋友、情侶或家人一起玩的小遊戲。有的兩個人共用一台裝置，有的開房間或傳連結就能對戰，玩法寫在各遊戲頁面。', games: ['animalsmash', 'badminton-duel-25d', 'singking', 'bloodmoon-jelly', 'alchemy-simulator-3d'] },
    { slug: 'taiwan', title: '台灣小遊戲線上玩｜台灣主題網頁遊戲推薦', h1: '台灣小遊戲', desc: '{n} 款台灣主題小遊戲線上玩，免下載：逛夜市、跑北宜公路、猜北捷站名、在基隆當街貓老大，都是台灣玩家一看就懂的網頁遊戲。', text: '夜市、手搖飲、機車、捷運和颱風，全都變成小遊戲。這裡整理以台灣為舞台或主題的網頁遊戲，打開就能玩。', games: ['taiwan-kart', 'taipei-rush', 'sunset-moto', 'keelung-planet', 'hachimi-fight', 'taipei-metro-quiz', 'taistorm', 'kids-down-101', 'night-market-snack-king', 'taiwan-night-market-park', 'night-market-steak', 'taiwanese-rice-roll', 'zhennai-bubble-tea', 'sweet-potato-balls', 'yakyolife-baseball', '55-nan-shouyaoyin', 'yaqilai-dental', 'fab24hr', 'busy-nurse', 'pos-cashier-simulator'] },
    { slug: 'night-market', title: '夜市小遊戲線上玩｜撈金魚、套圈圈、小吃攤', h1: '夜市小遊戲', desc: '{n} 款夜市小遊戲線上玩，免下載：撈金魚、套圈圈、釣蝦、棒球九宮格，還能煎夜市牛排、炸地瓜球、顧炒飯攤，附中文玩法說明。', text: '撈金魚、釣蝦、套圈圈，再去煎牛排、炸地瓜球。不用出門，打開網頁就能逛夜市，也能自己擺攤當老闆。', games: ['taiwan-night-market-park', 'night-market-snack-king', 'night-market-steak', 'sweet-potato-balls', 'mie-goreng-simulator-3d', 'nasi-goreng-simulator-3d'] },
  ],
};

// Giao diện poster của trang Indonesia. populer: slug xếp theo số người vào (nhiều nhất trước), 5 game đầu lên băng chuyền; kanan: game có ảnh chia sẻ đặt logo bên trái.
// tambahan: web-id.json là game mở ở trang của tác giả, nhập tay; localgames.json là game Malaysia, cập nhật bằng node localgames.mjs.
const posterId = {
  populer: 'them/populer-id.json',
  kanan: ['tumbuk-mochi-simulator-3d', 'ramuan-ajaib-simulator', 'lobster-simulator-3d'],
  tambahan: ['them/web-id.json', 'them/localgames.json'],
  lengkap: 'them/lengkap-id.json', // { slug: { about, how, usia, sumber, embed, shots } } bổ sung cho game đã có, chỉ điền chỗ còn trống
  komentar: process.env.KOMENTAR_URL || '', // địa chỉ hàm lưu bình luận (komentar/index.js), lấy từ biến KOMENTAR_URL trên GitHub; trống thì ẩn phần bình luận
  blog: 'them/blog-id.json', // mỗi game một bài: { game, title, excerpt, body, faq, date }
};

// ganti: đổi link hay thông tin của game có sẵn trong lapakgim, theo slug.
const gantiId = {
  'loket-2': { play: 'https://loket-2-indo.balancedtuna20.chatgpt.site/', embed: 'https://loket-2-indo.balancedtuna20.chatgpt.site/', developer: 'Syech Pranata' },
  'ronda-sabah': { shots: ['/anh/ronda-sabah-1.webp', '/anh/ronda-sabah-2.webp', '/anh/ronda-sabah-3.webp'] },
};

export default {
  id: { ...trang('crazygames-id'), analyticsId: 'G-3GTJB17WLG', poster: posterId, seo: seoId, ganti: gantiId },
  tw: { ...trang('crazygames-tw'), name: '瘋玩小遊戲', tagline: '免費小遊戲線上玩', analyticsId: 'G-JC51L33386', seo: seoTw },
};

// Chữ mà giao diện này có thêm so với locales.mjs của lapakgim.
export const chu = {
  id: { fresh2: 'Game terbaru', recent: 'Terakhir dimainkan', more: 'Tampilkan semua {n} game', go: 'Main', searchTab: 'Cari',
    homeDesc: '{n} game browser, HP, dan PC dari Indonesia dan Malaysia. Cari menurut genre, platform, atau pembuatnya, lalu langsung main.',
    footer: '{name} merangkum game Indonesia dan Malaysia, plus artikel game, di satu tempat.',
    gameDesc: '{name}, game {cat}.' },
  tw: { fresh2: '最新遊戲', recent: '最近玩過', more: '顯示全部 {n} 款遊戲', go: '開始玩', searchTab: '搜尋' },
};
