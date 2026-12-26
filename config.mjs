// Bốn trang, mỗi trang một bucket Yandex Object Storage.
// name, tagline: bỏ trống thì lấy theo lapakgim. analyticsId: mã Google Analytics, để trống để tắt.
const trang = (bucket) => ({ bucket, siteUrl: `https://${bucket}.website.yandexcloud.net`, name: '', tagline: '', analyticsId: '' });

// SEO của trang Đài Loan: tiêu đề, mô tả, trang thể loại /category/<slug>/, dữ liệu có cấu trúc.
// Thể loại cần ít nhất 3 game mới có trang riêng. Muốn bật cho trang khác thì viết một khối như vầy bằng tiếng nước đó.
const seoTw = {
  locale: 'zh_TW',
  currency: 'TWD',
  homeTitle: '網頁遊戲線上玩：模擬、料理、競速小遊戲免下載 | Simulator',
  homeH1: '網頁遊戲與模擬遊戲，免下載直接玩',
  homeDesc: '精選 {n} 款台灣製作與支援繁體中文的網頁遊戲，有料理、模擬經營、競速、運動和動作遊戲。免下載、免安裝，打開瀏覽器就能玩，還有食譜與攻略文章。',
  introTitle: '免下載的繁體中文網頁遊戲',
  intro: [
    'Simulator 收錄 {n} 款台灣製作或支援繁體中文的網頁遊戲。不用下載，也不用安裝，選一款遊戲，打開瀏覽器就能開始。',
    '想經營小吃攤，可以從料理遊戲挑起；喜歡體驗不同工作，就看模擬遊戲；想來點刺激的，還有競速、運動和動作遊戲。每款遊戲的頁面都有玩法說明，部分遊戲另有食譜和攻略文章。',
  ],
  listTitle: '網頁遊戲攻略、食譜與遊戲推薦',
  listH1: '遊戲攻略與最新文章',
  listDesc: '繁體中文網頁遊戲攻略：料理模擬器的完整食譜、火候與五星技巧、隱藏配方解鎖條件，還有免下載遊戲推薦與台灣遊戲消息。',
  aboutDesc: '關於 {name}：整理台灣製作或支援繁體中文的網頁遊戲與模擬遊戲，提供玩法說明、攻略文章，以及遊戲開發者的官方連結。',
  freeTitle: '{name} 線上玩｜免費{cat}網頁遊戲',
  gameTitle: '{name} 線上玩｜{cat}網頁遊戲',
  coverAlt: '{name} 遊戲封面',
  cats: {
    料理: { slug: 'cooking', title: '料理遊戲線上玩：煮飯、小吃攤模擬器免下載', h1: '料理網頁遊戲', desc: '{n} 款料理網頁遊戲免下載直接玩：章魚燒、牛排、鐵板燒、珍珠奶茶、印尼炒飯等煮飯與小吃攤模擬器，附玩法說明與食譜攻略。', text: '從台灣夜市牛排、珍珠奶茶，到章魚燒、鐵板燒和印尼街頭小吃，這裡的料理遊戲都能在瀏覽器裡玩。備料、控制火候、調味，再把餐點端給客人。' },
    模擬: { slug: 'simulation', title: '模擬遊戲線上玩：職業體驗與經營網頁遊戲', h1: '模擬網頁遊戲', desc: '{n} 款模擬網頁遊戲免下載直接玩：手搖飲店員、護理師、牙醫、晶圓廠、夜市經營與魔法藥水，體驗不同工作與生活，附玩法說明。', text: '當一天手搖飲店員、護理師或晶圓廠工程師，也可以經營夜市小吃店，或調製魔法藥水。這些模擬遊戲免下載，打開瀏覽器就能玩。' },
    競速: { slug: 'racing', title: '競速遊戲線上玩：賽車、機車網頁遊戲免下載', h1: '競速網頁遊戲', desc: '{n} 款競速網頁遊戲免下載直接玩：台灣卡丁車、北宜公路騎速克達、世界夜騎，用瀏覽器就能上路，附操作方式與玩法說明。', text: '開卡丁車環島、騎速克達跑北宜公路，或在夜裡騎車看世界。這些競速遊戲免下載，打開瀏覽器就能上路。' },
    運動: { slug: 'sports', title: '運動遊戲線上玩：羽球、棒球網頁遊戲免下載', h1: '運動網頁遊戲', desc: '{n} 款運動網頁遊戲免下載直接玩：羽球對決、棒球人生養成、肥貓殺球，打開瀏覽器就能上場，附操作方式與玩法說明。', text: '打一場羽球、養成一位棒球員，或跟肥貓一起殺球。這些運動遊戲免下載，打開瀏覽器就能上場。' },
    動作: { slug: 'action', title: '動作遊戲線上玩：閃避、反應網頁遊戲免下載', h1: '動作網頁遊戲', desc: '{n} 款動作網頁遊戲免下載直接玩：從 101 一路往下跳、操控颱風閃避台灣，或用鏡頭比手勢施法，附操作方式與玩法說明。', text: '從 101 樓往下跳、操控颱風在海上閃避，或用網路攝影機比手勢施法。這些動作遊戲考驗反應，打開瀏覽器就能玩。' },
  },
};

export default {
  id: { ...trang('crazygames-id'), analyticsId: 'G-3GTJB17WLG' },
  jp: { ...trang('crazygames-jp'), analyticsId: 'G-ELTHX0JWKM' },
  th: { ...trang('crazygames-th'), analyticsId: 'G-PY0SJ9H2QT' },
  tw: { ...trang('crazygames-tw'), analyticsId: 'G-JC51L33386', seo: seoTw },
};

// Chữ mà giao diện này có thêm so với locales.mjs của lapakgim.
export const chu = {
  id: { fresh2: 'Game terbaru', recent: 'Terakhir dimainkan', more: 'Tampilkan semua {n} game', go: 'Main', searchTab: 'Cari' },
  jp: { fresh2: '新着ゲーム', recent: '最近遊んだゲーム', more: '全{n}本を表示', go: '遊ぶ', searchTab: '検索' },
  th: { fresh2: 'เกมมาใหม่', recent: 'เล่นล่าสุด', more: 'แสดงทั้งหมด {n} เกม', go: 'เล่น', searchTab: 'ค้นหา' },
  tw: { fresh2: '最新遊戲', recent: '最近玩過', more: '顯示全部 {n} 款遊戲', go: '開始玩', searchTab: '搜尋' },
};
