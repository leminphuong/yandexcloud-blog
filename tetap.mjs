// Xếp các mục gợi ý theo mã tính từ trang và mục, không theo vị trí trong danh sách.
// Nhờ vậy thêm một game hay bài mới chỉ đổi vài trang, không xê dịch gợi ý của mọi trang.
export const so = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
export const tetap = (trang, list) => list.map((x) => [so(`${trang}|${x.slug}`), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
