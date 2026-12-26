// Bốn trang, mỗi trang một bucket Yandex Object Storage.
// name, tagline: bỏ trống thì lấy theo lapakgim. analyticsId: mã Google Analytics, để trống để tắt.
const trang = (bucket) => ({ bucket, siteUrl: `https://${bucket}.website.yandexcloud.net`, name: '', tagline: '', analyticsId: '' });

export default {
  id: { ...trang('crazygames-id'), analyticsId: 'G-3GTJB17WLG' },
  jp: { ...trang('crazygames-jp'), analyticsId: 'G-ELTHX0JWKM' },
  th: { ...trang('crazygames-th'), analyticsId: 'G-PY0SJ9H2QT' },
  tw: { ...trang('crazygames-tw'), analyticsId: 'G-JC51L33386' },
};

// Chữ mà giao diện này có thêm so với locales.mjs của lapakgim.
export const chu = {
  id: { fresh2: 'Game terbaru', recent: 'Terakhir dimainkan', more: 'Tampilkan semua {n} game', go: 'Main', searchTab: 'Cari' },
  jp: { fresh2: '新着ゲーム', recent: '最近遊んだゲーム', more: '全{n}本を表示', go: '遊ぶ', searchTab: '検索' },
  th: { fresh2: 'เกมมาใหม่', recent: 'เล่นล่าสุด', more: 'แสดงทั้งหมด {n} เกม', go: 'เล่น', searchTab: 'ค้นหา' },
  tw: { fresh2: '最新遊戲', recent: '最近玩過', more: '顯示全部 {n} 款遊戲', go: '開始玩', searchTab: '搜尋' },
};
