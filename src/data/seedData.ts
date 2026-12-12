import type { Article, Category } from '../types/news';

export const COVER_PRESETS = [
  {
    label: 'Arsitektur Data Center',
    url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'AI & Neural Computing',
    url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Gadget & Hardware',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Startup & Ruang Kerja',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Keamanan Siber',
    url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Ekonomi & Pasar Global',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
  },
];

export function createSeedCategories(): Category[] {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      name: 'AI & Cloud',
      slug: 'ai-cloud',
      color: '#2563EB',
      description: 'Kecerdasan buatan generatif, komputasi awan, dan infrastruktur data.',
      created_at: now,
    },
    {
      id: crypto.randomUUID(),
      name: 'Bisnis',
      slug: 'bisnis',
      color: '#0F766E',
      description: 'Ekonomi digital, pasar modal teknologi, dan strategi korporasi.',
      created_at: now,
    },
    {
      id: crypto.randomUUID(),
      name: 'Gadget',
      slug: 'gadget',
      color: '#7C3AED',
      description: 'Ulasan perangkat terbaru, chip mobile, dan inovasi perangkat keras.',
      created_at: now,
    },
    {
      id: crypto.randomUUID(),
      name: 'Startup',
      slug: 'startup',
      color: '#EA580C',
      description: 'Pendanaan, ekspansi regional, dan ekosistem founder Asia Tenggara.',
      created_at: now,
    },
    {
      id: crypto.randomUUID(),
      name: 'Keamanan',
      slug: 'keamanan',
      color: '#DC2626',
      description: 'Keamanan siber, privasi data, dan regulasi infrastruktur digital.',
      created_at: now,
    },
  ];
}

export function createSeedArticles(): Article[] {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  return [
    {
      id: crypto.randomUUID(),
      title: 'Infrastruktur AI Nasional Mulai Beroperasi di Batam, Targetkan Efisiensi Komputasi 40%',
      slug: 'infrastruktur-ai-nasional-batam-efisiensi-komputasi',
      excerpt:
        'Pusat data berpendingin cairan generasi baru di kawasan ekonomi khusus Batam resmi membuka kapasitas awal untuk riset AI dan korporasi Asia Tenggara.',
      content: `Konsorsium teknologi regional resmi mengoperasikan klaster komputasi kecerdasan buatan berpendingin cairan (liquid-cooled) pertama berskala besar di Batam, Kepulauan Riau. Fasilitas ini dirancang untuk menjawab lonjakan kebutuhan pelatihan model bahasa besar serta inferensi real-time di Asia Tenggara.

Menurut laporan teknis yang dirilis saat peresmian, arsitektur pendinginan langsung ke chip mampu menekan rasio efektivitas penggunaan daya (PUE) hingga mendekati angka 1,18—jauh lebih hemat dibanding pusat data konvensional di iklim tropis.

"Indonesia tidak boleh hanya menjadi pasar pengguna AI. Kehadiran kapasitas GPU berlatensi rendah di dalam negeri memungkinkan startup, perbankan, hingga instansi riset melatih model lokal tanpa ketergantungan penuh pada server lintas benua," ujar Direktur Infrastruktur Digital dalam sesi konferensi pers.

Selain mengandalkan pasokan energi surya terintegrasi, pengelola fasilitas juga membuka skema kredit komputasi khusus bagi tim riset universitas dan pengembang lokal. Tahap kedua ekspansi dijadwalkan rampung pada kuartal ketiga tahun depan dengan tambahan kapasitas 45 megawatt.`,
      category_slug: 'ai-cloud',
      cover_image:
        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Raka Pratama',
      author_role: 'Editor Teknologi & Cloud',
      source_name: 'TeknoNews Desk',
      read_time_minutes: 5,
      views_count: 4280,
      likes_count: 612,
      is_featured: true,
      is_breaking: true,
      status: 'published',
      tags: ['AI', 'Data Center', 'Cloud', 'Batam'],
      published_at: hoursAgo(2),
      created_at: hoursAgo(3),
      updated_at: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      title: 'Era Chip 2 Nanometer Dimulai: Bagaimana Dampaknya ke Baterai Smartphone Flagship?',
      slug: 'era-chip-2-nanometer-dampak-baterai-smartphone',
      excerpt:
        'Transisi fabrikasi semikonduktor ke node 2nm menjanjikan lonjakan efisiensi daya hingga 28% sekaligus mempercepat pemrosesan AI langsung di perangkat.',
      content: `Industri semikonduktor global memasuki babak baru dengan dimulainya produksi massal chip berarsitektur Gate-All-Around (GAA) pada fabrikasi 2 nanometer. Perubahan desain transistor ini bukan sekadar mengejar skor benchmark sintetis, melainkan menyelesaikan hambatan klasik smartphone modern: panas dan daya tahan baterai.

Pengujian awal pada sampel rekayasa menunjukkan bahwa beban kerja AI on-device—seperti penerjemahan suara instan dan pengeditan foto generatif—kini dapat berjalan secara lokal dengan konsumsi daya nyaris sepertiga lebih rendah dibanding generasi 3nm.

Bagi produsen smartphone, efisiensi termal ini memberi ruang lebih lega untuk menanamkan sensor kamera yang lebih besar tanpa mengorbankan ketipisan bodi perangkat. Namun, analis rantai pasok mengingatkan bahwa biaya wafer yang tinggi berpotensi mendorong kenaikan harga lini flagship pada paruh awal peluncuran.`,
      category_slug: 'gadget',
      cover_image:
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Nadia Kusuma',
      author_role: 'Analis Hardware',
      source_name: 'TeknoNews Lab',
      read_time_minutes: 4,
      views_count: 3150,
      likes_count: 428,
      is_featured: true,
      is_breaking: false,
      status: 'published',
      tags: ['Semikonduktor', 'Chip 2nm', 'Smartphone', 'Hardware'],
      published_at: hoursAgo(5),
      created_at: hoursAgo(6),
      updated_at: hoursAgo(5),
    },
    {
      id: crypto.randomUUID(),
      title: 'Arus Pendanaan Startup B2B SaaS Asia Tenggara Kembali Menguat di Kuartal Ini',
      slug: 'pendanaan-startup-b2b-saas-asia-tenggara-menguat',
      excerpt:
        'Investor modal ventura kini memprioritaskan perusahaan perangkat lunak dengan arus kas positif dan retensi pelanggan korporasi di atas 110%.',
      content: `Setelah dua tahun pasar modal ventura berada dalam fase selektif, sektor B2B SaaS di Asia Tenggara mencatat pemulihan signifikan dengan total komitmen pendanaan melampaui 680 juta dolar AS dalam tiga bulan terakhir.

Berbeda dengan gelombang ekspansi sebelumnya yang bertumpu pada akuisisi pengguna konsumen bersubsidi, para investor kini memfokuskan alokasi modal pada solusi otomasi rantai pasok, kepatuhan keuangan, serta platform analitik industri.

Di Indonesia, tiga startup perangkat lunak manajemen logistik dan kasir korporasi berhasil menutup putaran Seri B dengan valuasi yang stabil. Kunci keberhasilan mereka terletak pada disiplin rasio bakar uang (burn multiple) serta ekspansi terukur ke pasar Singapura dan Malaysia.`,
      category_slug: 'startup',
      cover_image:
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Dimas Santoso',
      author_role: 'Koresponden Ekonomi Digital',
      source_name: 'TeknoNews Bisnis',
      read_time_minutes: 6,
      views_count: 2540,
      likes_count: 315,
      is_featured: true,
      is_breaking: false,
      status: 'published',
      tags: ['Startup', 'Venture Capital', 'SaaS', 'Asia Tenggara'],
      published_at: hoursAgo(8),
      created_at: hoursAgo(9),
      updated_at: hoursAgo(8),
    },
    {
      id: crypto.randomUUID(),
      title: 'Bank Digital Perketat Verifikasi Biometrik untuk Tangkal Penipuan Deepfake',
      slug: 'bank-digital-perketat-biometrik-tangkal-deepfake',
      excerpt:
        'Lapisan deteksi keaktifan (liveness detection) berbasis perilaku mulai diterapkan secara luas guna membendung serangan rekayasa wajah AI.',
      content: `Meningkatnya kualitas rekayasa video dan suara berbasis kecerdasan buatan mendorong sejumlah bank digital dan penyelenggara dompet elektronik memperbarui protokol verifikasi identitas mereka.

Metode pengenalan wajah statis dinilai tidak lagi memadai untuk mencegah pembajakan akun. Sebagai gantinya, sistem deteksi keaktifan generasi terbaru kini menganalisis tekstur mikro kulit, pantulan cahaya layar pada pupil, hingga pola interaksi sentuhan pengguna saat melakukan transaksi bernilai tinggi.

Otoritas pengawas jasa keuangan menyambut baik pembaruan standar ini dan mendorong kolaborasi berbagi intelijen ancaman antar-lembaga keuangan agar celah keamanan dapat ditutup lebih cepat.`,
      category_slug: 'keamanan',
      cover_image:
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Ayu Lestari',
      author_role: 'Jurnalis Keamanan Siber',
      source_name: 'TeknoNews Security',
      read_time_minutes: 4,
      views_count: 1980,
      likes_count: 264,
      is_featured: false,
      is_breaking: true,
      status: 'published',
      tags: ['Keamanan Siber', 'Deepfake', 'Fintech', 'Biometrik'],
      published_at: hoursAgo(11),
      created_at: hoursAgo(12),
      updated_at: hoursAgo(11),
    },
    {
      id: crypto.randomUUID(),
      title: 'Transformasi Bursa Karbon Digital: Peran Blockchain dalam Audit Emisi Korporasi',
      slug: 'transformasi-bursa-karbon-digital-blockchain-audit',
      excerpt:
        'Transparansi pencatatan kredit karbon menjadi sorotan utama pelaku industri energi dan manufaktur yang mengejar target net-zero.',
      content: `Penerapan buku besar terdistribusi (distributed ledger) mulai diadopsi oleh operator bursa karbon untuk memastikan setiap sertifikat pengurangan emisi tidak mengalami penghitungan ganda.

Dengan integrasi sensor IoT di lokasi proyek konservasi dan pembangkit energi terbarukan, data serapan karbon kini dapat diverifikasi secara berkala dan diaudit secara terbuka oleh pembeli korporasi maupun regulator.

Langkah ini diharapkan meningkatkan kepercayaan investor internasional terhadap kualitas kredit karbon asal kawasan tropis sekaligus mempercepat pembiayaan proyek transisi energi.`,
      category_slug: 'bisnis',
      cover_image:
        'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Fajar Nugroho',
      author_role: 'Editor Bisnis & Kebijakan',
      source_name: 'TeknoNews Bisnis',
      read_time_minutes: 5,
      views_count: 1420,
      likes_count: 189,
      is_featured: false,
      is_breaking: false,
      status: 'published',
      tags: ['Bisnis', 'ESG', 'Blockchain', 'Energi'],
      published_at: hoursAgo(18),
      created_at: hoursAgo(19),
      updated_at: hoursAgo(18),
    },
    {
      id: crypto.randomUUID(),
      title: 'Model AI Agentik Mulai Mengambil Alih Alur Kerja Layanan Pelanggan Korporasi',
      slug: 'model-ai-agentik-ambil-alih-layanan-pelanggan',
      excerpt:
        'Berbeda dari chatbot berbasis aturan lama, agen AI modern mampu mengeksekusi pengembalian dana, penjadwalan ulang, hingga eskalasi tiket secara mandiri.',
      content: `Perusahaan ritel dan telekomunikasi besar mulai meninggalkan chatbot berbasis skrip kaku dan beralih ke arsitektur AI agentik yang terhubung langsung dengan sistem ERP dan CRM internal.

Dengan pengawasan pagar pengaman (guardrails) yang ketat, agen AI mampu menyelesaikan hingga 65% permintaan rutin—mulai dari pelacakan pengiriman hingga penyesuaian tagihan—dalam waktu rata-rata di bawah 40 detik.

Tim layanan pelanggan manusia kini difokuskan pada penanganan kasus kompleks yang membutuhkan empati dan negosiasi tingkat lanjut, sehingga kepuasan pelanggan tetap terjaga.`,
      category_slug: 'ai-cloud',
      cover_image:
        'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Raka Pratama',
      author_role: 'Editor Teknologi & Cloud',
      source_name: 'TeknoNews Desk',
      read_time_minutes: 5,
      views_count: 2890,
      likes_count: 376,
      is_featured: false,
      is_breaking: false,
      status: 'published',
      tags: ['AI Agent', 'Enterprise', 'Otomasi'],
      published_at: hoursAgo(26),
      created_at: hoursAgo(27),
      updated_at: hoursAgo(26),
    },
    {
      id: crypto.randomUUID(),
      title: 'Draft Laporan Khusus: Peta Persaingan Laptop ARM di Pasar Profesional 2026',
      slug: 'peta-persaingan-laptop-arm-pasar-profesional-2026',
      excerpt:
        'Daya tahan baterai 20 jam dan kompatibilitas aplikasi native mendorong adopsi laptop berbasis ARM di kalangan developer dan desainer.',
      content: `Catatan redaksi untuk edisi khusus akhir pekan: perbandingan mendalam efisiensi daya, performa kompilasi kode, serta dukungan aplikasi kreatif lintas sistem operasi pada generasi terbaru laptop berbasis ARM.

Tim lab sedang menyelesaikan pengujian akhir pada tiga perangkat flagship sebelum naskah diterbitkan secara resmi.`,
      category_slug: 'gadget',
      cover_image:
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=85',
      author_name: 'Nadia Kusuma',
      author_role: 'Analis Hardware',
      source_name: 'TeknoNews Lab',
      read_time_minutes: 7,
      views_count: 0,
      likes_count: 0,
      is_featured: false,
      is_breaking: false,
      status: 'draft',
      tags: ['Laptop', 'ARM', 'Review'],
      published_at: hoursAgo(1),
      created_at: hoursAgo(1),
      updated_at: hoursAgo(1),
    },
  ];
}
