// Lập danh sách chủ đề từ dữ liệu game thật: node blog/chude.mjs  -> blog/data/topics.json
// Chạy lại an toàn: chủ đề đã có (theo id) giữ nguyên trạng thái, chỉ thêm chủ đề mới.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { akar, baca, muatGame } from './data.mjs';

export const T = Object.fromEntries(`warung|warung dan warteg|warung|warteg|angkringan|warkop
kopi|kopi dan kafe|\\bkopi|kafe|cafe|barista
minuman|minuman kekinian|es teh|teh tarik|\\bboba\\b|bubble tea|jus |\\bjamu
bakso|bakso dan mi|bakso|mie ayam|\\bsoto\\b|\\bmie\\b|indomie|ramen
nasi|nasi dan lauk khas|nasi goreng|nasi lemak|nasi padang|nasi katok|geprek|rendang
gorengan|gorengan dan jajanan jalanan|gorengan|tahu bulat|martabak|seblak|sate|takoyaki|cilok|batagor|pempek
kue|kue dan roti|\\bkue\\b|roti|bakery|donat|kuih
seafood|hidangan laut|seafood|ikan bakar|ikan goreng|lobster|udang|kepiting
racik|meracik ramuan|jamu|ramuan|alchemy|apotek|farmasi
kos|hidup di kos dan kontrakan|\\bkos\\b|kost|kosan|kontrakan
properti|hotel, sewa, dan properti|hotel|penginapan|homestay|sewa|apartemen|properti
toko|mengelola toko|\\btoko\\b|kelontong|minimarket|supermarket
kasir|kasir dan pelayanan loket|kasir|loket|antrean|pelanggan
pasar|pasar tradisional|\\bpasar\\b
laundry|laundry dan bersih-bersih|laundry|cuci|membersihkan|pembersih
bengkel|bengkel, parkir, dan SPBU|bengkel|montir|mekanik|parkir|spbu|bensin
ojol|ojol|ojol|ojek|driver online
kurir|kurir dan antar barang|kurir|paket|antar(an)? barang|delivery
bus|bus dan angkot|\\bbus\\b|\\bbis\\b|angkot|trayek
truk|truk dan alat berat|\\btruk\\b|lori|ekskavator|alat berat
kereta|kereta api|kereta|\\bkrl\\b|masinis|\\bmrt\\b
kapal|kapal dan pelayaran|\\bkapal\\b|perahu|pelaut
pesawat|pesawat dan penerbangan|pesawat|bandara|pilot|terbang
mobil|mobil|\\bmobil\\b
motor|motor|\\bmotor\\b
macet|macet dan lalu lintas|macet|lalu lintas|lampu merah
balap|balapan|balap
sepeda|sepeda|sepeda
lari|lari dan maraton|\\blari\\b|pelari|berlari
bola|sepak bola dan futsal|sepak bola|futsal|tarkam
raket|badminton, voli, dan takraw|badminton|bulu ?tangkis|voli|takraw
olahraga|olahraga selain sepak bola|tinju|renang|basket|golf|biliar|panahan|panjat|badminton|voli|takraw
pocong|pocong, kuntilanak, dan tuyul|pocong|kuntilanak|tuyul|genderuwo|pontianak
hantu|hantu dan tempat angker|hantu|angker|arwah
jagamalam|jaga malam dan ronda|jaga malam|satpam|ronda|shift malam
misteri|misteri dan penyelidikan|misteri|detektif|penyelidik|interogasi|investigasi|forensik
mafia|mencari pengkhianat|mafia|werewolf|pengkhianat|impostor|penyusup
politik|politik dan pemerintahan|presiden|politik|pemilu|pejabat|menteri|gubernur|lurah
birokrasi|birokrasi dan berkas|birokrasi|kelurahan|berkas|kantor desa|loket|dokumen
kantor|kehidupan kantor|\\bkantor\\b|karyawan|ngantor
gaji|mengatur gaji dan uang|gaji|tanggal tua|uang bulanan|keuangan|\\butang\\b|pinjol
saham|saham dan investasi|saham|investasi|trading|kripto
startup|membangun perusahaan|startup|perusahaan|kreator|studio game
ai|kecerdasan buatan|\\bai\\b|kecerdasan buatan
kuliah|kuliah dan skripsi|kuliah|mahasiswa|skripsi|kampus
sekolah|sekolah|\\bsekolah\\b|\\bsma\\b|\\bsmp\\b|\\bguru\\b
ujian|latihan ujian|ujian|\\butbk\\b|soal latihan|\\bcpns\\b|cerdas cermat
matematika|angka dan berhitung|matematika|berhitung|hitung cepat|\\bangka\\b
bahasabelajar|belajar bahasa dan kosakata|kosakata|aksara|belajar bahasa|tata bahasa|arti kata|sinonim
geografi|peta dan geografi|provinsi|ibu kota|geografi|tebak kota|\\bpeta\\b
sejarah|sejarah dan kerajaan|sejarah|majapahit|kerajaan|kolonial|pahlawan|kemerdekaan
budaya|budaya Nusantara|wayang|batik|budaya|gamelan|folklor|legenda|cerita rakyat
permainantrad|permainan tradisional|congklak|dakon|kelereng|layang|gasing|engklek|petak umpet|benteng|congkak|lompat tali
islami|Ramadan dan kehidupan Muslim|ramadan|islam|masjid|quran|ngaji|puasa|lebaran|halal
sains|sains dan percobaan|sains|eksperimen|laborator|kimia|fisika|luar angkasa|planet|astronot
kata|kata dan ejaan|tebak kata|susun kata|menyusun kata|teka-teki silang|mengetik|ketik|\\bkata\\b.{0,20}(huruf|rahasia)
kuis|kuis dan tebak-tebakan|\\bkuis\\b|trivia|tebak
logika|logika dan sudoku|sudoku|nonogram|logika
puzzle|puzzle|puzzle|teka-teki
merge|menggabungkan dan mencocokkan|\\b2048\\b|gabungkan|menggabungkan|merge|match-3|cocokkan|mencocokkan
memori|ingatan|ingatan|memori
catur|catur dan permainan papan|\\bcatur\\b|ludo|ular tangga|halma|monopoli|board game|gim papan|permainan papan|papan permainan
kartu|kartu|\\bkartu\\b|remi|capsa|domino|gaple
menara|pertahanan menara|tower defense|pertahanan|menara
perang|perang dan pasukan|perang|pasukan|militer|tentara
silat|silat dan petarung|silat|petarung|jurus
robot|robot|robot|mecha
bertahan|bertahan hidup|bertahan hidup|survival|zombie|zombi|kiamat
sihir|sihir, naga, dan dunia fantasi|sihir|penyihir|mantra|kutukan|\\bnaga\\b|monster|dungeon|ruang bawah tanah
cerita|cerita dengan pilihan|visual novel|cerita bercabang|menentukan akhir|alur cerita|pilihanmu|berbagai akhir
romansa|jodoh dan percintaan|jodoh|pacar|cinta|menikah|nikah
keluarga|keluarga|keluarga|\\bibu\\b|\\bayah\\b|orang tua|mengasuh|\\bbayi\\b
kucing|kucing|kucing|\\bmeong
unggas|ayam, burung, dan unggas|\\bayam\\b(?! (goreng|geprek|bakar))|burung|bebek|angsa
hewan|hewan peliharaan dan ternak|peliharaan|anjing|hewan|ternak|\\bsapi\\b|kambing
mancing|memancing dan ikan|mancing|memancing|akuarium|nelayan|kail|\\bikan\\b(?! (goreng|bakar))
laut|dunia bawah laut|bawah laut|menyelam|\\blaut\\b|terumbu
hutan|hutan dan pendakian|\\bhutan\\b|rimba|mendaki|pendaki|gunung
tani|bertani dan berkebun|tani|berkebun|kebun|sawah|panen
desa|kehidupan desa dan kampung|\\bdesa\\b|kampung
kota|membangun kota|membangun kota|bangun kota|kota kecil|wali kota|tata kota
pabrik|tambang, pabrik, dan otomatisasi|pabrik|tambang|menambang|otomatis
idle|idle dan clicker|idle|klik|clicker|ketuk
rumah|menata rumah dan dekorasi|dekorasi|menata|renovasi|merapikan
taman|taman hiburan dan pasar malam|taman hiburan|wahana|pasar malam|festival
fashion|busana, salon, dan rias|busana|fashion|salon|rias|dandan|gaun|outfit
dokter|dokter dan rumah sakit|dokter|pasien|klinik|\\bigd\\b|perawat|rumah sakit
penyelamat|pemadam dan tim penyelamat|pemadam|ambulans|penyelamat|\\bsar\\b|evakuasi|banjir|gempa|bencana
lingkungan|lingkungan dan sampah|sampah|daur ulang|lingkungan hidup|pohon|penghijauan
musik|musik dan irama|musik|\\blagu\\b|irama|gamelan|piano|karaoke|melodi
gambar|menggambar dan mewarnai|menggambar|mewarnai|melukis|\\bkanvas
multiplayer|multiplayer online|multiplayer|bersama teman|lawan teman|mabar|main bareng|online bareng|pemain lain
berdua|dua pemain|dua pemain|berdua|2 pemain|satu perangkat
pesta|main ramai-ramai|party game|kumpul|ramai-ramai|bergiliran|satu ruangan
santai|melepas penat|santai|healing|\\btenang\\b
harian|tantangan harian|setiap hari|tantangan harian|teka-teki harian|harian
skor|mengejar skor|papan peringkat|skor tertinggi|leaderboard|rekor
jakarta|berlatar Jakarta|jakarta|jaksel|tb simatupang|cakung
bandung|berlatar Bandung dan Jawa Barat|bandung|sunda|bogor|bekasi|depok
jawa|berlatar Jawa Tengah, Yogyakarta, dan Jawa Timur|semarang|jogja|yogyakarta|surabaya|\\bsolo\\b|\\bmalang\\b|jawa (tengah|timur)
sumatra|berlatar Sumatra dan Kalimantan|medan|padang|minang|palembang|aceh|sumatra|kalimantan|samarinda|balikpapan
borneo|berlatar Sabah dan Sarawak|borneo|sabah|sarawak|kinabalu
kualalumpur|berlatar Kuala Lumpur dan Johor|kuala lumpur|\\bkl\\b|penang|johor|batu pahat|kelantan|melaka
jepang|bertema Jepang|jepang|tokyo|sushi|takoyaki|mochi|ramen
korea|bertema Korea|korea
retro|bergaya retro dan pixel|retro|pixel|nostalgia|jadul|arcade
tigad|3D di browser|\\b3d\\b
fisika|fisika dan keseimbangan|fisika|keseimbangan|tumpuk|menyeimbangkan
hindari|menghindari rintangan|menghindar|hindari|melompat|rintangan
tembak|tembak-tembakan|tembak|menembak|peluru
waktu|melawan waktu|batas waktu|melawan waktu|sebelum waktu|detik
tanpaakun|tanpa akun|tanpa (akun|login|daftar|mendaftar)|sebagai tamu
offline|bisa dimainkan offline|offline|tanpa internet
musim|musim dingin dan akhir tahun|salju|musim dingin|natal|tahun baru`.split('\n').map((l) => { const [k, n, ...r] = l.split('|'); return [k, { n, r: new RegExp(r.join('|'), 'i') }]; }));

// Thời điểm đăng suy ra từ mã bài Threads (mã chứa thời điểm tạo). Chỉ dùng để gom theo tuần, không dùng làm ngày phát hành game.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const ngayThreads = (u = '') => { const c = u.match(/threads\.(?:com|net)\/@[\w.]+\/post\/([\w-]{11})/)?.[1]; if (!c) return; let n = 0n; for (const x of c) n = n * 64n + BigInt(ABC.indexOf(x)); return new Date(Number((n >> 23n) + 1314220021721n)).toISOString().slice(0, 10); };

export function lapChuDe() {
  const peta = muatGame(), G = [...peta.values()];
  const posts = new Map(baca('them/blog-id.json').map((b) => [b.game, b]));
  const likes = baca('blog/data/threads.json', { game: {} }).game; // slug -> { likes, url, collected_at }
  const populer = baca('them/populer-id.json');
  const txt = (g) => `${g.name}. ${g.excerpt} ${g.about}`;
  const kaya = new Map(G.map((g) => { const p = posts.get(g.slug); return [g.slug, `${txt(g)} ${(g.how ?? []).join(' ')} ${p ? [...p.body, ...p.faq.map((f) => f.q + f.a)].join(' ') : ''}`.split(/\s+/).length]; }));
  for (const g of G) { g.rilis = !!g.play; g.threads = likes[g.slug]?.url ?? (ngayThreads(g.sumber) ? g.sumber : undefined); g.likes = likes[g.slug]?.likes ?? 0; g.tgl = ngayThreads(g.threads); }
  const pakai = new Map(), out = [], lihat = new Set();
  const plat = (p) => (g) => g.platforms?.includes(p);
  const tema = (k) => (g) => T[k].r.test(txt(g));
  const jac = (a, b) => { const B = new Set(b), n = a.filter((x) => B.has(x)).length; return n / (a.length + b.length - n); };
  const pilih = (saring, maks, k, urut) => G.filter((g) => g.rilis && !/^(17|18|21)/.test(g.usia ?? '') && saring(g)).map((g) => ({ g, s: urut ? urut(g) : (k && T[k]?.r.test(g.name) ? 3 : 0) + (k && T[k]?.r.test(g.excerpt) ? 2 : 0) + Math.min(kaya.get(g.slug), 400) / 200 + (g.embed ? 0.7 : 0) - (pakai.get(g.slug) ?? 0) * 0.55 })).sort((a, b) => b.s - a.s).slice(0, maks).map((x) => x.g.slug);
  const them = (category, type, id, judul, sudut, games, opt = {}) => {
    const t = { id: `${category}-${id}`, category, type, title: judul, angle: sudut, focus: opt.focus ?? '', game_ids: games, missing: opt.missing ?? [], min_games: opt.min ?? 0 };
    if (lihat.has(t.id)) throw new Error('trùng id ' + t.id);
    lihat.add(t.id);
    if (!opt.missing && opt.min && games.length < opt.min) t.missing.push(`Baru ada ${games.length} game yang cocok, minimal ${opt.min}`);
    const mirip = out.find((o) => o.game_ids.length > 3 && games.length > 3 && !o.missing.length && jac(o.game_ids, games) > (o.category === category ? 0.55 : 0.7));
    if (mirip && !t.missing.length) t.missing.push(`Daftar game terlalu mirip dengan "${mirip.id}", perlu sudut atau game lain`);
    t.status = t.missing.length ? 'Needs Review' : 'Ready';
    if (t.status === 'Ready') for (const s of games) pakai.set(s, (pakai.get(s) ?? 0) + 1);
    out.push(t);
  };
  const cats = Object.entries(Object.groupBy(G, (g) => g.category)).sort((a, b) => b[1].length - a[1].length).map(([c]) => c);
  const hitung = (c) => out.filter((t) => t.category === c).length;
  const penuh = (c, n, daftar) => { for (const f of daftar) { if (hitung(c) >= n) break; f(); } if (hitung(c) !== n) throw new Error(`${c}: ${hitung(c)}/${n}`); };
  const kurang = (c, type, xs) => xs.map(([id, judul, ...m]) => () => them(c, type, id, judul, '', [], { missing: m }));
  const TH = 'Kumpulan game yang pembuatnya atau pemainnya membagikan game ini di Threads. Sebut tautan unggahan dan kapan datanya dikumpulkan. Jangan sebut "viral" tanpa angka likes.';

  // 1. Threads
  const th = (g) => g.threads;
  const minggu = [...new Set(G.filter((g) => g.tgl >= '2026-11-01').map((g) => { const d = new Date(g.tgl); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); g.pekan = d.toISOString().slice(0, 10); return g.pekan; }))].sort().reverse();
  penuh('viral-on-threads', 60, [
    () => them('viral-on-threads', 'viral', 'likes-terbanyak', 'Game Indonesia dan Malaysia dengan likes terbanyak di Threads', 'Urutkan menurut jumlah likes unggahan sumber yang tercatat. Jelaskan angka itu milik unggahan, bukan game, dan diambil pada tanggal pengumpulan data.', pilih((g) => g.likes >= 500, 12, 0, (g) => g.likes), { min: 8, focus: 'game viral di threads' }),
    () => them('viral-on-threads', 'viral', 'likes-ratusan', 'Game di Threads dengan ratusan likes yang layak dicoba', 'Kelompok kedua: unggahan dengan 100-500 likes.', pilih((g) => g.likes >= 60 && g.likes < 500, 12, 0, (g) => g.likes), { min: 7 }),
    ...cats.map((c) => () => G.filter((g) => th(g) && g.rilis && g.category === c).length >= 6 && them('viral-on-threads', 'viral', `genre-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} dari Threads`, TH, pilih((g) => th(g) && g.category === c, 11, 0), { min: 6, focus: `game ${c.toLowerCase()} threads` })),
    ...minggu.map((m) => () => G.filter((g) => g.pekan === m && g.rilis).length >= 7 && them('viral-on-threads', 'viral', `pekan-${m}`, `Game yang dibagikan di Threads pada pekan ${m}`, `Rangkuman unggahan pekan yang dimulai ${m}. Tanggal diperkirakan dari nomor unggahan, sebut "sekitar".`, pilih((g) => g.pekan === m, 12, 0), { min: 7 })),
    ...'kos,kantor,warung,desa,multiplayer,kucing,jakarta,hantu,gaji,sekolah,geografi,kereta,ojol,motor,kopi,toko,dokter,politik,puzzle,kartu,kuis,balap,tanpaakun,tani,keluarga,mancing,jawa,macet,perang,idle,santai,misteri,rumah,skor,harian,birokrasi,merge,silat,menara,sains,kuliah,kualalumpur'.split(',').map((k) => () => G.filter((g) => th(g) && g.rilis && T[k].r.test(txt(g))).length >= 7 && them('viral-on-threads', 'viral', k, `Game ${T[k].n} dari Threads`, TH, pilih((g) => th(g) && T[k].r.test(txt(g)), 10, k), { min: 6, focus: `game ${T[k].n}` })),
    ...kurang('viral-on-threads', 'viral', [...G.filter((g) => g.likes >= 300 && g.rilis).sort((a, b) => b.likes - a.likes).map((g) => [`kisah-${g.slug}`, `${g.name} di Threads: kisah di balik unggahannya`, 'Wawancara atau pernyataan pembuat game', 'Isi unggahan Threads yang sudah diperiksa manusia', 'Jumlah komentar dan repost pada tanggal yang dicatat']), ...['malaysia', 'solo-dev', 'pembuat-perempuan', 'buatan-pelajar', 'dibuat-dengan-ai', 'komentar-pemain', 'update-januari', 'paling-banyak-repost'].map((x) => [`khusus-${x}`, `Game Threads: ${x.replaceAll('-', ' ')}`, 'Sumber Threads terverifikasi untuk sudut ini', 'Tanggal dan angka unggahan'])]),
  ]);

  // 2. Viral: chỉ dựa vào thứ hạng lượt mở trên chính trang này, không nói con số
  const rank = new Map(populer.map((s, i) => [s, i])), pop = (g) => rank.has(g.slug), VU = 'Dasarnya urutan game yang paling sering dibuka di situs ini (data Analytics situs, tanpa menyebut angka). Jangan klaim viral secara nasional.';
  penuh('viral-games', 40, [
    () => them('viral-games', 'viral', 'paling-sering-dibuka', 'Game yang paling sering dibuka di situs ini', VU, pilih(pop, 12, 0, (g) => -rank.get(g.slug)), { min: 10, focus: 'game yang lagi ramai dimainkan' }),
    () => them('viral-games', 'viral', 'peringkat-13-24', 'Game ramai di luar 12 besar', VU, populer.slice(12, 24).filter((s) => peta.get(s)?.rilis), { min: 8 }),
    () => them('viral-games', 'viral', 'peringkat-25-40', 'Game populer yang jarang masuk daftar', VU, populer.slice(24, 37).filter((s) => peta.get(s)?.rilis), { min: 8 }),
    () => them('viral-games', 'viral', 'dua-sinyal', 'Game yang ramai di Threads sekaligus di situs ini', VU + ' Gabungkan dengan unggahan Threads yang tercatat.', pilih((g) => pop(g) && g.threads, 11, 0, (g) => -rank.get(g.slug)), { min: 6 }),
    ...cats.map((c) => () => G.filter((g) => pop(g) && g.rilis && g.category === c).length >= 6 && them('viral-games', 'viral', `genre-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} yang paling ramai dibuka`, VU, pilih((g) => pop(g) && g.category === c, 10, 0, (g) => -rank.get(g.slug)), { min: 6 })),
    ...'gorengan,nasi,warung,kos,jepang,malaysiaSaja,hantu,desa,motor,jakarta,toko,kantor,gaji,multiplayer,tigad,kualalumpur,keluarga,bus,tanpaakun,hutan,santai,dokter,bola,pasar,kopi,sekolah'.split(',').map((k) => () => { const f = k === 'malaysiaSaja' ? (g) => /malaysia/i.test(txt(g)) : tema(k); if (G.filter((g) => pop(g) && g.rilis && f(g)).length >= 6) them('viral-games', 'viral', k.toLowerCase(), `Game ${T[k]?.n ?? 'Malaysia'} yang ramai dibuka`, VU, pilih((g) => pop(g) && f(g), 10, T[k] ? k : 0), { min: 6 }); }),
    ...kurang('viral-games', 'viral', [['tiktok', 'Game Indonesia yang viral di TikTok'], ['youtube', 'Game Indonesia yang ramai di YouTube'], ['play-store', 'Game Indonesia di tangga lagu Play Store'], ['steam', 'Game Indonesia yang ramai di Steam'], ['roblox', 'Map Roblox Indonesia paling ramai'], ['streamer', 'Game lokal yang dimainkan streamer'], ['x', 'Game lokal yang ramai di X'], ['instagram', 'Game lokal di Instagram Reels'], ['facebook', 'Game lokal di grup Facebook'], ['discord', 'Game lokal dengan komunitas Discord besar'], ['januari', 'Game viral Januari 2027'], ['februari', 'Game viral Februari 2027'], ['ramadan', 'Game viral menjelang Ramadan 2027'], ['sekolah-lagi', 'Game viral awal semester'], ['kuartal', 'Game viral kuartal pertama 2027'], ['luar-negeri', 'Game lokal yang viral di luar negeri'], ['kembali-ramai', 'Game lama yang ramai lagi'], ['meme', 'Game lokal yang lahir dari meme'], ['media', 'Game lokal yang diliput media'], ['penghargaan', 'Game lokal peraih penghargaan'], ['google-trends', 'Game lokal di Google Trends'], ['unduhan', 'Game lokal dengan unduhan terbanyak'], ['pemain-serentak', 'Game lokal dengan pemain serentak terbanyak']].map(([a, b]) => [a, b, 'Angka resmi dari platform terkait beserta tautan', 'Tanggal pengambilan data'])),
  ]);

  // 3. Best
  const K = 'Pilihan editor dengan kriteria yang ditulis jelas di awal. ', em = (g) => g.embed, muda = (g) => /^(semua|7|3)/i.test(g.usia ?? '');
  const dev = Object.entries(Object.groupBy(G.filter((g) => g.developer && g.rilis), (g) => g.developer)).filter(([, l]) => l.length >= 5).sort((a, b) => b[1].length - a[1].length);
  penuh('best-games', 75, [
    ...cats.slice(0, 16).map((c) => () => them('best-games', 'best', `langsung-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} terbaik yang bisa dimainkan langsung di browser`, K + 'Kriteria utama: bisa dimainkan langsung di halaman situs ini tanpa pindah tab.', pilih((g) => em(g) && g.category === c, 13, 0), { min: 7, focus: `game ${c.toLowerCase()} terbaik` })),
    ...['Simulasi', 'Memasak', 'Strategi', 'Asah Otak', 'Santai', 'Kasual', 'Edukasi', 'Olahraga', 'Petualangan', 'Aksi', 'Tycoon'].map((c) => () => them('best-games', 'best', `ramah-anak-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} terbaik untuk anak dan keluarga`, K + 'Kriteria: perkiraan usia 7+ atau semua umur di data kami (tulis bahwa usia itu perkiraan, orang tua tetap perlu mendampingi).', pilih((g) => muda(g) && g.category === c, 12, 0), { min: 7 })),
    ...dev.map(([d, l]) => () => them('best-games', 'best', `karya-${d.toLowerCase().replace(/\W+/g, '-')}`, `Game buatan ${d} yang layak dicoba`, `Kenali karya ${d} dari gamenya. Jangan mengarang profil pembuat.`, pilih((g) => g.developer === d, 13, 0), { min: 5, focus: `game ${d}` })),
    ...'multiplayer,berdua,pesta,tanpaakun,santai,harian,skor,tigad,warung,toko,desa,tani,hantu,balap,puzzle,kuis,kartu,kucing,kantor,keluarga,dokter,idle,kopi,sejarah,jakarta,geografi,kereta,bola,retro,perang,gorengan,musik,mancing,matematika,gambar,pasar,laut,kue,hewan,bus,sains,motor,rumah'.split(',').map((k) => () => them('best-games', 'best', k, `Game ${T[k].n} terbaik`, K + 'Pilih kriteria yang cocok dengan tema, misalnya mudah dimulai, latar yang khas, atau variasi tugas.', pilih(tema(k), 13, k), { min: 8, focus: `game ${T[k].n} terbaik` })),
  ]);

  // 4. Thể loại và chủ đề
  const GS = 'Jelaskan apa isi genre atau tema ini, ragamnya, dan perbedaan antar gamenya. Bantu pembaca memilih menurut selera, bukan memeringkat.';
  penuh('genres', 100, [
    ...Object.keys(T).map((k) => () => G.filter((g) => g.rilis && T[k].r.test(txt(g))).length >= 7 && them('genres', 'genre', k, `Game ${T[k].n}: ragam dan cara memilihnya`, GS, pilih(tema(k), 11, k), { min: 6, focus: `game ${T[k].n}` })),
    ...cats.map((c) => () => them('genres', 'genre', `kategori-${c.toLowerCase().replace(/\W+/g, '-')}`, `Mengenal game ${c}`, GS, pilih((g) => g.category === c, 11, 0), { min: 6, focus: `game ${c.toLowerCase()}` })),
  ]);

  // 5. Thiết bị
  const DW = 'Dasarnya data platform dari pembuat dan uji muat kami di Chrome desktop (ukuran layar laptop dan ukuran layar HP yang disimulasikan, 1 Januari 2027). Tulis jelas bahwa kami belum menguji di HP fisik. Jangan klaim ringan, FPS, atau RAM.';
  penuh('devices', 40, [
    ...['Simulasi', 'Memasak', 'Strategi', 'Asah Otak', 'Santai', 'Tycoon', 'Aksi', 'Horor', 'Balapan', 'Kasual', 'Edukasi', 'Olahraga', 'Petualangan'].map((c) => () => them('devices', 'device', `hp-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} untuk HP`, DW, pilih((g) => plat('Mobile')(g) && g.category === c, 11, 0), { min: 6, focus: `game ${c.toLowerCase()} hp` })),
    ...['Simulasi', 'Strategi', 'Aksi', 'Horor', 'Tycoon', 'Balapan', 'Petualangan', 'RPG'].map((c) => () => them('devices', 'device', `pc-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} untuk PC dan laptop`, DW, pilih((g) => plat('PC')(g) && g.category === c, 11, 0), { min: 6, focus: `game ${c.toLowerCase()} laptop` })),
    () => them('devices', 'device', 'play-store', 'Game lokal di Google Play', DW, pilih((g) => /play\.google/.test(g.play), 12, 0), { min: 7 }),
    () => them('devices', 'device', 'hp-dan-laptop', 'Game yang tercatat jalan di HP dan laptop', DW, pilih((g) => plat('Mobile')(g) && plat('PC')(g) && plat('Web')(g), 12, 0), { min: 8 }),
    () => them('devices', 'device', 'tanpa-instal', 'Game browser tanpa instalasi dan tanpa akun', DW, pilih((g) => em(g) && T.tanpaakun.r.test(txt(g)), 12, 'tanpaakun'), { min: 8 }),
    () => them('devices', 'device', 'layar-sentuh', 'Game dengan kontrol ketuk dan geser', DW, pilih((g) => /ketuk|geser|sentuh/i.test((g.how ?? []).join(' ')) && plat('Mobile')(g), 12, 0), { min: 8 }),
    () => them('devices', 'device', 'keyboard', 'Game browser yang dimainkan dengan keyboard', DW, pilih((g) => /wasd|keyboard|spasi|tombol panah/i.test((g.how ?? []).join(' ')), 12, 0), { min: 8 }),
    ...kurang('devices', 'device', [['roblox', 'Game Roblox Indonesia dan Malaysia', 'Baru ada 4 game Roblox, minimal 6'], ...['ram-2gb|HP RAM 2 GB', 'ram-4gb|HP RAM 4 GB', 'iphone|iPhone', 'tablet|tablet Android', 'ipad|iPad', 'chromebook|Chromebook', 'laptop-lama|laptop lama', 'steam-deck|Steam Deck', 'smart-tv|Smart TV', 'kuota-hemat|paket data terbatas', 'gamepad|gamepad', 'baterai|HP dengan baterai kecil', 'vr|perangkat VR', 'mac|Mac', 'linux|Linux'].map((x) => { const [a, b] = x.split('|'); return [a, `Game browser untuk ${b}`, `Uji langsung di ${b}`, 'Catatan hasil uji: perangkat, browser, tanggal']; })]),
  ]);

  // 6. Hướng dẫn: game đủ dữ kiện viết riêng, còn lại là hướng dẫn theo nhóm
  const PD = 'Panduan pemula untuk satu jenis game, dengan contoh langkah nyata dari tiap game. Susun: apa tujuannya, cara mulai, kontrol, urutan langkah, kesalahan pemula, FAQ.';
  const kayaraya = G.filter((g) => g.rilis && kaya.get(g.slug) >= 430).sort((a, b) => kaya.get(b.slug) - kaya.get(a.slug));
  penuh('guides', 60, [
    ...kayaraya.slice(0, 14).map((g) => () => them('guides', 'guide', g.slug, `Cara main ${g.name}`, `Panduan lengkap satu game. Ini memperbarui artikel lama /artikel/cara-main-${g.slug}/, jadi jangan membuat halaman dengan maksud yang sama.`, [g.slug], { focus: `cara main ${g.name}` })),
    ...'warung,toko,ojol,kereta,hantu,mafia,idle,menara,balap,tani,gaji,kuis,kata,catur,kartu,misteri,dokter,mancing,multiplayer,kos,politik,merge,logika,bola,bus,kopi,geografi,kota,saham,cerita,hutan,sihir,birokrasi,bertahan,racik,memori,musik,pabrik,bakso,kurir,silat,fisika,raket,laundry,startup,sejarah'.split(',').map((k) => () => them('guides', 'guide', `pemula-${k}`, `Panduan pemula game ${T[k].n}`, PD, pilih(tema(k), 7, k), { min: 4, focus: `cara main game ${T[k].n}` })),
  ]);

  // 7. Tổng quan và so sánh. Chưa ai chơi thử nên gọi là "ulasan data"/"gambaran", không gọi là review.
  const BD = 'Perbandingan berdasarkan halaman resmi dan data kami, BUKAN hasil main. Tulis itu di awal. Bedakan latar, tujuan, cara main, platform, usia. Tanpa nilai atau bintang.';
  const tigaan = 'warung,kos,toko,ojol,kereta,hantu,pocong,mafia,menara,balap,tani,kucing,gaji,kopi,laundry,dokter,politik,catur,merge,kota,bola,raket,bus,mancing,kantor,jagamalam,kuliah,cerita,racik,sihir,properti,bengkel,pesawat,kapal,penyelamat'.split(',');
  penuh('reviews', 40, [
    ...kayaraya.slice(14, 24).map((g) => () => them('reviews', 'overview', g.slug, `Mengenal ${g.name}: gambaran sebelum main`, 'Game Overview, BUKAN review: belum dimainkan tim. Tulis itu di awal.', [g.slug], { focus: g.name })),
    ...tigaan.map((k) => () => them('reviews', 'overview', `banding-${k}`, `Membandingkan game ${T[k].n}`, BD, pilih(tema(k), 4, k), { min: 3, focus: `perbandingan game ${T[k].n}` })),
  ]);

  // 8. Mẹo
  const TP = 'Tiap tips: penjelasan, kapan dipakai, dan manfaatnya, dengan contoh dari game yang disediakan. Tandai mana yang umum dan mana yang berasal dari data game. Jangan menjanjikan hasil.';
  const tips = `mulai-tanpa-akun|Main tanpa akun: kapan cukup sebagai tamu, kapan perlu masuk|tanpaakun
simpan-progres|Menjaga progres game browser agar tidak hilang|idle
layar-penuh|Main nyaman di HP: layar penuh, posisi layar, dan gangguan notifikasi|hindari
pilih-genre|Cara memilih game yang cocok dengan waktu luangmu|santai
main-aman-anak|Mendampingi anak bermain game browser|keluarga
privasi|Menjaga data pribadi saat main game browser|multiplayer
cek-situs-resmi|Memastikan kamu membuka situs resmi sebuah game|tigad
layani-pelanggan|Melayani pelanggan lebih rapi di game warung|warung
atur-stok|Mengatur stok dan modal di game toko|toko
modal-awal|Memakai modal awal di game tycoon|startup
atur-uang-bulanan|Bertahan sampai gajian di simulator keuangan|gaji
simulator-masak|Menghafal resep dan urutan di game masak|gorengan
horor-pemula|Main game horor untuk yang gampang kaget|hantu
cari-petunjuk|Membaca petunjuk di game misteri|misteri
deduksi-sosial|Berbicara dan membaca gerak-gerik di game deduksi sosial|mafia
balapan-tikungan|Mengambil tikungan dan menjaga laju di game balapan|balap
hindari-rintangan|Melatih refleks di game menghindari rintangan|hindari
macet|Membaca celah di game lalu lintas|macet
susun-menara|Menempatkan pertahanan di game menara|menara
kartu-dasar|Mengelola kartu di tangan|kartu
catur-papan|Berpikir beberapa langkah di game papan|catur
2048|Menjaga papan tetap lega di game gabung angka dan benda|merge
logika|Mulai dari yang pasti di puzzle logika|logika
kuis|Mengingat jawaban kuis lebih lama|kuis
geografi|Belajar peta lewat game|geografi
kosakata|Menambah kosakata lewat game kata|kata
hitung|Berlatih berhitung tanpa bosan|matematika
ingatan|Melatih ingatan dengan game singkat|memori
idle|Kapan harus mengulang dari awal di game idle|idle
tambang|Menyusun alur produksi di game pabrik|pabrik
bertani|Mengatur lahan dan waktu panen|tani
memancing|Sabar dan tepat waktu di game memancing|mancing
kota|Membangun kota tanpa kehabisan uang|kota
politik|Mengambil keputusan di game pemerintahan|politik
birokrasi|Memeriksa berkas lebih teliti|birokrasi
dokter|Menentukan prioritas pasien|dokter
kereta|Menepati jadwal di game kereta|kereta
bus|Menaikkan penumpang dan menjaga rute|bus
ojol|Memilih order di game ojol|ojol
mabar|Menyiapkan main bareng teman|multiplayer
satu-hp|Main berdua dengan satu perangkat|berdua
kumpul|Memilih game untuk kumpul ramai-ramai|pesta
bertahan|Mengatur bekal di game bertahan hidup|bertahan
fantasi|Membangun karakter di game fantasi|sihir
cerita|Menikmati game cerita dan akhir yang berbeda|cerita
ritme|Menjaga ketukan di game musik|musik
sepakbola|Mengoper dan bertahan di game sepak bola|bola
pertarungan|Mengatur jarak di game pertarungan|silat
saham|Memahami risiko di game saham, dan kenapa itu bukan nasihat investasi|saham
harian|Membangun kebiasaan main teka-teki harian tanpa berlebihan|harian`.split('\n');
  penuh('tips-and-tricks', 50, tips.map((l) => { const [id, j, k] = l.split('|'); return () => them('tips-and-tricks', 'tips', id, j, TP, pilih(tema(k), 7, k), { min: 4 }); }));

  // 9. Tin: chỉ những gì kiểm chứng được từ chính dữ liệu của trang
  const B = 'Berita situs: fakta hanya dari data kami (tanggal ditambahkan ke situs atau tanggal unggahan Threads). Sebut tanggalnya. Jangan sebut sebagai tanggal rilis game.';
  const baru = (c) => pilih((g) => g.addedAt?.startsWith('2027-01-01') && g.category === c, 12, 0);
  penuh('news', 35, [
    () => them('news', 'news', 'katalog-824', 'Katalog bertambah 435 game pada 1 Januari 2027', B + ' Total katalog 824 game, 416 bisa dimainkan langsung di situs.', pilih((g) => g.addedAt?.startsWith('2027-01-01') && em(g), 9, 0), { min: 6 }),
    () => them('news', 'news', 'belum-rilis', 'Game lokal yang sudah diumumkan tetapi belum rilis', B + ' Semua game di daftar ini belum bisa dimainkan; arahkan ke halaman info. Jangan menebak tanggal rilis.', G.filter((g) => !g.rilis).map((g) => g.slug), { min: 5 }),
    () => them('news', 'news', 'threads-tahun-baru', 'Game yang dibagikan di Threads sekitar pergantian tahun', B, pilih((g) => g.tgl >= '2026-12-30', 10, 0), { min: 5 }),
    ...cats.slice(0, 17).map((c) => () => baru(c).length >= 7 && them('news', 'news', `baru-${c.toLowerCase().replace(/\W+/g, '-')}`, `Game ${c} yang baru masuk katalog Januari 2027`, B, baru(c).slice(0, 9), { min: 6 })),
    ...kurang('news', 'news', ['rilis-steam|Rilis game Indonesia di Steam', 'pameran|Jadwal pameran game Indonesia 2027', 'igdx|Kabar program pengembang game Indonesia', 'pendanaan|Pendanaan studio game lokal', 'penghargaan|Nominasi penghargaan game Asia Tenggara', 'igrs|Aturan klasifikasi usia game di Indonesia', 'roblox|Perubahan kebijakan Roblox di Indonesia', 'esports|Jadwal esports Indonesia 2027', 'malaysia-dana|Dukungan pemerintah Malaysia untuk game', 'play-store|Perubahan kebijakan Google Play', 'mobile-legends|Pembaruan Mobile Legends', 'free-fire|Pembaruan Free Fire', 'gta|Kabar GTA VI', 'switch|Kabar konsol Nintendo', 'game-jam|Jadwal game jam Indonesia', 'studio-baru|Studio game baru di Indonesia', 'kampus|Lomba game antar kampus', 'bakso-2|Pembaruan Bakso Simulator', 'server|Penutupan server game', 'kolaborasi|Kolaborasi game lokal dan merek', 'bahasa|Game luar yang mendapat bahasa Indonesia'].map((x) => { const [a, b] = x.split('|'); return [a, b, 'Sumber berita resmi beserta tautan', 'Tanggal kejadian dan tanggal verifikasi']; })),
  ]);
  return { topics: out, kaya };
}

if (process.argv[1]?.endsWith('chude.mjs')) {
  const { topics } = lapChuDe(), f = path.join(akar, 'blog/data/topics.json');
  const cu = new Map((existsSync(f) ? baca(f) : []).map((t) => [t.id, t]));
  const moi = [...[...cu.values()], ...topics.filter((t) => !cu.has(t.id))];
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, `[\n${moi.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`);
  const d = {}; for (const t of moi) { d[t.category] ??= [0, 0]; d[t.category][t.status === 'Needs Review' ? 1 : 0]++; }
  console.log(moi.length, 'chủ đề. [đủ dữ liệu, thiếu]:', JSON.stringify(d));
}
