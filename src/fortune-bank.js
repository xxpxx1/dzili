const SEEN_KEY = "dzili_fortune_seen_v2";
const LEGACY_DECK_KEY = "dzili_fortune_deck_v1";

export const EXTRA_FORTUNES = [
  // Fakta Matematika
  { tag: "Fakta Matematika", text: "111.111.111 × 111.111.111 hasilnya palindrom sempurna: 12.345.678.987.654.321." },
  { tag: "Fakta Matematika", text: "2520 adalah bilangan bulat positif terkecil yang habis dibagi semua angka dari 1 sampai 10." },
  { tag: "Fakta Matematika", text: "Di antara 23 orang acak, peluang ada dua orang berulang tahun di tanggal yang sama sudah lebih dari 50% (Paradoks Ulang Tahun)." },
  { tag: "Fakta Matematika", text: "Aturan hitung sistematis untuk angka 0 baru dirumuskan pada abad ke-7 M oleh matematikawan India Brahmagupta." },
  { tag: "Fakta Matematika", text: "Dari 1 sampai 1000, digit 9 muncul tepat 300 kali (100 di satuan, 100 di puluhan, dan 100 di ratusan)." },
  { tag: "Fakta Matematika", text: "Jumlah semua bilangan bulat dari 1 sampai 100 adalah 5050, hasil dari rumus cepat n(n+1)/2." },
  { tag: "Fakta Matematika", text: "Banyaknya diagonal segi-n adalah n(n-3)/2; itulah sebabnya segitiga punya 0 diagonal dan segilima punya 5 diagonal." },
  { tag: "Fakta Matematika", text: "Satu juta detik hanya sekitar 11,6 hari, sedangkan satu miliar detik setara dengan hampir 31,7 tahun." },
  { tag: "Fakta Matematika", text: "Setiap bilangan prima di atas 3 selalu berada tepat di sebelah kelipatan 6 (berbentuk 6k ± 1)." },
  { tag: "Fakta Matematika", text: "Perbandingan dua suku berurutan pada deret Fibonacci semakin mendekati rasio emas sekitar 1,618." },
  { tag: "Fakta Matematika", text: "Trik 1089: ambil 3 digit berbeda (awal dan akhir selisih ≥ 2), balik lalu kurangi, lalu balik hasilnya dan jumlahkan — selalu jadi 1089." },
  { tag: "Fakta Matematika", text: "Angka 142.857 bersifat siklik: saat dikali 2, 3, 4, 5, atau 6, hasilnya tetap memakai urutan digit yang sama hanya bergeser posisinya." },

  // Fakta Sains
  { tag: "Fakta Sains", text: "Madu murni yang tertutup rapat hampir tidak pernah basi karena kadar airnya rendah dan sifatnya asam." },
  { tag: "Fakta Sains", text: "Gurita punya tiga jantung dan darah berwarna biru karena protein pengikat oksigennya mengandung tembaga (hemosianin)." },
  { tag: "Fakta Sains", text: "Cahaya matahari butuh sekitar 8 menit 20 detik untuk sampai ke Bumi." },
  { tag: "Fakta Sains", text: "Pada kondisi tertentu, air bersuhu lebih hangat dapat membeku lebih cepat daripada air dingin (efek Mpemba), meski mekanismenya masih diteliti." },
  { tag: "Fakta Sains", text: "Satu sendok teh materi bintang neutron sangat padat sehingga bermassa ratusan juta hingga miliaran ton." },
  { tag: "Fakta Sains", text: "Suara merambat sekitar 4 kali lebih cepat di dalam air dibanding di udara karena partikel air lebih rapat." },
  { tag: "Fakta Sains", text: "Venus berputar berlawanan arah dibanding sebagian besar planet di tata surya, sehingga Matahari tampak terbit dari barat di sana." },
  { tag: "Fakta Sains", text: "Sidik jari koala sangat mirip dengan sidik jari manusia hingga sulit dibedakan bahkan di bawah mikroskop tanpa pemeriksaan khusus." },
  { tag: "Fakta Sains", text: "Pisang mengandung sedikit kalium alami sehingga punya jejak radioaktif alami sangat rendah dan tetap aman dikonsumsi." },
  { tag: "Fakta Sains", text: "Udara di sekitar jalur petir memanas dan memuai secara mendadak — proses itulah yang menghasilkan bunyi guntur." },

  // Tips Belajar
  { tag: "Tips Belajar", text: "Teknik Feynman: coba jelaskan satu rumus memakai bahasa sederhana. Bagian yang terasa macet itulah yang perlu diulang." },
  { tag: "Tips Belajar", text: "Menutup buku lalu menuliskan ulang poin yang diingat (active recall) biasanya jauh lebih efektif daripada sekadar membaca ulang." },
  { tag: "Tips Belajar", text: "Jeda 5 menit setelah fokus 25 menit membantu otak menata ulang informasi sebelum masuk ke bab berikutnya." },
  { tag: "Tips Belajar", text: "Mulai dari satu contoh soal paling mudah dulu supaya alur berpikir langsung jalan tanpa terasa berat." },
  { tag: "Tips Belajar", text: "Beri kata kunci singkat di samping langkah penyelesaian agar lebih cepat dipindai saat belajar ulang." },
  { tag: "Tips Belajar", text: "Tidur yang cukup membantu otak memindahkan materi pelajaran hari ini ke ingatan jangka panjang." },
  { tag: "Tips Belajar", text: "Kalau satu soal buntu lebih dari 10 menit, tandai dulu lalu pindah ke soal lain agar waktu tidak habis di satu tempat." },
  { tag: "Tips Belajar", text: "Sesi belajar pendek yang disebar dalam beberapa hari (spaced repetition) biasanya lebih awet dibanding belajar kebut semalam." },
  { tag: "Tips Belajar", text: "Menggambar sketsa atau diagram sederhana membantu otak memahami soal cerita geometri dan kalkulus lebih cepat." },
  { tag: "Tips Belajar", text: "Siapkan air minum di meja belajar; kekurangan cairan ringan saja bisa menurunkan konsentrasi." },
  { tag: "Tips Belajar", text: "Saat menemui definisi panjang, pecah jadi tiga bagian: syaratnya, rumusnya, dan satu contoh paling sederhana." },
  { tag: "Tips Belajar", text: "Matikan notifikasi ponsel sementara ketika mengerjakan hitungan panjang supaya fokus tidak terputus di tengah langkah." },

  // Humor Kuliah
  { tag: "Humor Kuliah", text: "Hukum klasik tugas kelompok: yang paling sering bilang 'siap menyimak' biasanya baru aktif pas slide kesimpulan jadi." },
  { tag: "Humor Kuliah", text: "Momen paling menegangkan di matematika bukan saat ujian, tapi saat hasil hitunganmu beda sendiri padahal caranya terlihat paling rapi." },
  { tag: "Humor Kuliah", text: "Energi belajar sering 100% pas beli alat tulis baru, lalu tiba-tiba tinggal 12% pas lihat kata 'buktikan bahwa...'." },
  { tag: "Humor Kuliah", text: "Plot twist favorit: soal yang bikin pusing berjam-jam ternyata cuma kurang tanda minus di baris kedua." },
  { tag: "Humor Kuliah", text: "Dua tipe saat kuliah pagi: yang mencatat rapi 4 warna pena, dan yang memotret papan sambil berharap nanti sempat dibaca." },
  { tag: "Humor Kuliah", text: "Tiap kali muncul kalimat 'ini cuma materi pengantar', biasanya lima menit kemudian papan sudah penuh huruf Yunani." },
  { tag: "Humor Kuliah", text: "Kalkulator itu jujur: kalau hasilnya aneh, coba cek dulu apakah mode derajat dan radiannya tertukar." },
  { tag: "Humor Kuliah", text: "Rumus yang dicari seharian kadang justru muncul sendiri pas sedang merapikan meja." },
  { tag: "Humor Kuliah", text: "Salah satu momen paling lega: menekan simpan setelah menulis rumus panjang, baru sadar baterai tinggal 2%." },
  { tag: "Humor Kuliah", text: "Rasanya seperti detektif saat mencari angka hilang di catatan sendiri yang tulisan 4 dan 9-nya mirip sekali." },
  { tag: "Humor Kuliah", text: "Niat awal cuma 'lihat satu soal sebelum tidur', tahu-tahu masih penasaran kenapa ruas kanan tidak sama dengan ruas kiri." },
  { tag: "Humor Kuliah", text: "Kalimat paling bikin tenang saat latihan: 'oh, ternyata bentuknya tinggal disederhanakan saja.'" },

  // Celetukan Santai
  { tag: "Celetukan Santai", text: "Edisi kue iseng: semoga hari ini ketemu satu jalan pintas kecil yang bikin catatanmu makin rapi." },
  { tag: "Celetukan Santai", text: "Pesan balik kue: progres setengah halaman hari ini tetap jauh lebih maju daripada nol halaman." },
  { tag: "Celetukan Santai", text: "Pengingat singkat: gerakkan bahu dan leher sebentar sebelum lanjut ke layar berikutnya." },
  { tag: "Celetukan Santai", text: "Kue ini tidak meramal soal ujian, tapi mengingatkanmu buat mulai dari bagian yang paling ringan dulu." },
  { tag: "Celetukan Santai", text: "Hal kecil yang layak diapresiasi: berhasil merapikan satu bab catatan yang sebelumnya terasa berantakan." },
  { tag: "Celetukan Santai", text: "Kalau mata mulai lelah menatap layar, alihkan pandangan ke titik jauh sekitar 20 detik (aturan 20-20-20)." },
  { tag: "Celetukan Santai", text: "Ide jeda: selesaikan satu hal kecil berdurasi 5 menit saja agar pikiran terasa lebih lapang." },
  { tag: "Celetukan Santai", text: "Tidak semua catatan harus sempurna di draf pertama; yang penting inti idenya sudah tertangkap." },
  { tag: "Celetukan Santai", text: "Cek meja belajar sebentar: kadang isi ulang gelas minum lebih mendesak daripada buka tab browser baru." },
  { tag: "Celetukan Santai", text: "Berhenti sejenak saat kepala penuh itu wajar; istirahat juga bagian dari ritme belajar." },

  // Teka-Teki Mini
  { tag: "Teka-Teki Mini", text: "Aku punya banyak angka tapi tidak bisa menghitung, berputar terus tapi tidak pernah pusing. Siapakah aku? (Jawab: Jam dinding)" },
  { tag: "Teka-Teki Mini", text: "Semakin banyak yang diambil, semakin besar jadinya. Apa itu? (Jawab: Lubang)" },
  { tag: "Teka-Teki Mini", text: "Kalau ada 3 apel dan kamu mengambil 2, sekarang kamu punya berapa apel? (Jawab: 2 apel, karena itu yang kamu ambil)" },
  { tag: "Teka-Teki Mini", text: "Bulan apa saja yang memiliki 28 hari? (Jawab: Semua bulan, karena setiap bulan pasti melewati tanggal 28)" },
  { tag: "Teka-Teki Mini", text: "Apa yang selalu naik tapi tidak pernah turun? (Jawab: Usia)" },
  { tag: "Teka-Teki Mini", text: "Satu keluarga punya 7 anak perempuan, dan tiap anak perempuan punya 1 saudara laki-laki. Berapa total anaknya? (Jawab: 8 anak)" },
  { tag: "Teka-Teki Mini", text: "Berapa hasil dari 30 dibagi setengah (0,5) lalu ditambah 10? (Jawab: 70, karena 30 ÷ 0,5 = 60, lalu + 10)" },
  { tag: "Teka-Teki Mini", text: "Punya kota tanpa rumah, hutan tanpa pohon, dan sungai tanpa air. Apa itu? (Jawab: Peta)" }
];

function normalizeKey(item) {
  const tag = String(item?.tag || "Pesan").trim().toLowerCase().replace(/\s+/g, " ");
  const text = String(item?.text || "").trim().toLowerCase().replace(/\s+/g, " ");
  return `${tag}|${text}`;
}

function hashId(str) {
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 = ((h2 << 5) + h2) ^ c;
  }
  return `${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}_${str.length}`;
}

function readSeenState() {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") {
        return {
          seen: Array.isArray(p.seen) ? p.seen.filter((x) => typeof x === "string") : [],
          recent: Array.isArray(p.recent) ? p.recent.filter((x) => typeof x === "string") : [],
          migrated: Boolean(p.migrated)
        };
      }
    }
  } catch {}
  return { seen: [], recent: [], migrated: false };
}

function writeSeenState(st) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(st));
  } catch {}
}

export function createFortuneBank(baseItems = []) {
  const rawAll = [
    ...(Array.isArray(baseItems) ? baseItems : []),
    ...EXTRA_FORTUNES
  ];

  // Deduplikasi otomatis berdasarkan isi tag + teks
  const uniqueMap = new Map();
  const baseIds = [];
  rawAll.forEach((item, idx) => {
    if (!item || typeof item.text !== "string" || !item.text.trim()) return;
    const tag = String(item.tag || "Catatan Kue").trim();
    const text = item.text.trim();
    const id = hashId(normalizeKey({ tag, text }));
    if (!uniqueMap.has(id)) {
      uniqueMap.set(id, { id, tag, text });
    }
    if (idx < (Array.isArray(baseItems) ? baseItems.length : 0)) {
      baseIds.push(id);
    } else {
      baseIds.push(null);
    }
  });

  const allItems = [...uniqueMap.values()];
  const allIdSet = new Set(allItems.map((x) => x.id));

  const ensureState = () => {
    const st = readSeenState();
    if (!st.migrated) {
      // Migrasi progres lama dari dzili_fortune_deck_v1 agar yang sudah terbuka tidak langsung muncul lagi
      try {
        const legacyRaw = localStorage.getItem(LEGACY_DECK_KEY);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          const order = Array.isArray(legacy?.order) ? legacy.order : [];
          const cursor = Number.isInteger(legacy?.cursor) ? legacy.cursor : 0;
          const seenSet = new Set(st.seen);
          order.slice(0, Math.max(0, cursor)).forEach((i) => {
            if (Number.isInteger(i) && i >= 0 && i < baseIds.length && baseIds[i]) {
              seenSet.add(baseIds[i]);
              st.recent.push(baseIds[i]);
            }
          });
          st.seen = [...seenSet];
          st.recent = st.recent.slice(-20);
        }
      } catch {}
      st.migrated = true;
      writeSeenState(st);
    }
    return st;
  };

  function getProgress() {
    const st = ensureState();
    const seenSet = new Set(st.seen);
    let opened = 0;
    allIdSet.forEach((id) => {
      if (seenSet.has(id)) opened += 1;
    });
    return { opened, total: allItems.length };
  }

  function next() {
    if (!allItems.length) return null;
    const st = ensureState();
    const seenSet = new Set(st.seen);
    let unseen = allItems.filter((it) => !seenSet.has(it.id));
    let cycleReset = false;

    if (unseen.length === 0) {
      // Semua koleksi sudah pernah dibuka -> mulai siklus baru dengan jeda dari item terakhir
      cycleReset = true;
      st.seen = [];
      seenSet.clear();
      const recentSet = new Set(st.recent);
      const cooled = allItems.filter((it) => !recentSet.has(it.id));
      unseen = cooled.length > 0 ? cooled : [...allItems];
    }

    const recentSet = new Set(st.recent);
    const preferred = unseen.filter((it) => !recentSet.has(it.id));
    const pool = preferred.length > 0 ? preferred : unseen;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    seenSet.add(chosen.id);
    st.seen = [...seenSet];
    const maxRecent = Math.min(20, Math.max(1, Math.floor(allItems.length / 2)));
    st.recent = [...st.recent.filter((id) => id !== chosen.id), chosen.id].slice(-maxRecent);
    writeSeenState(st);

    const prog = getProgress();
    return {
      tag: chosen.tag,
      text: chosen.text,
      opened: prog.opened,
      total: prog.total,
      cycleReset
    };
  }

  function reset() {
    writeSeenState({ seen: [], recent: [], migrated: true });
    return getProgress();
  }

  return { next, getProgress, reset, total: allItems.length };
}
