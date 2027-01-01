// Quy tắc chung của mỗi loại bài: dùng cho người viết, bộ tạo bài AI và kiểm tra chất lượng.
// kata: [tối thiểu, tối đa] số từ của cả bài khi hiện ra; tulis: số từ tối thiểu do người viết (không tính dữ liệu tự chèn).
export const JENIS = {
  viral: { kata: [1000, 2000], tulis: 660, kartu: 6 },
  best: { kata: [1500, 3500], tulis: 900, kartu: 7 },
  genre: { kata: [1200, 2500], tulis: 740, kartu: 6 },
  device: { kata: [1000, 2000], tulis: 660, kartu: 6 },
  guide: { kata: [1000, 2500], tulis: 680, kartu: 1 },
  overview: { kata: [800, 2000], tulis: 560, kartu: 1 },
  tips: { kata: [800, 1800], tulis: 600, kartu: 3 },
  news: { kata: [400, 1000], tulis: 280, kartu: 4 },
};
export const STATUS = ['Draft', 'Needs Review', 'Scheduled', 'Published', 'Archived'];
export const TERLARANG = [
  [/[—–]|[\u0400-\u04ff]|[\u4e00-\u9fff]/, 'gạch dài hoặc ký tự lạ'],
  [/kamus ?game/i, 'nhắc trang khác'],
  [/seru banget|wajib (coba|main)|dijamin|pasti menang|terbaik di dunia|nomor (1|satu)\b/i, 'quảng cáo quá lời'],
  [/\b(kami|saya|tim kami|penulis) (sudah |telah |sempat |pernah |baru saja )(mencoba|memainkan|main|menamatkan|menguji coba)/i, 'nhận đã chơi thử'],
  [/(saat|ketika|setelah|waktu) (kami|saya) (coba|mencoba|main|memainkan)/i, 'nhận đã chơi thử'],
  [/\b(skor|nilai|rating) (kami|akhir)\b|\d(,\d)? ?\/ ?(5|10)\b|\bbintang (4|5|lima|empat)\b/i, 'chấm điểm'],
];
// Con số trong bài phải có trong dữ kiện. Bỏ qua số nhỏ vì thường là đếm trong câu.
export const angka = (s) => [...String(s).matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0].replace(/[.,](?=\d{3}\b)/g, '')).filter((x) => parseFloat(x) > 12);
