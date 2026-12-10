/**
 * Jenis "bagian" halaman website dan isiannya. Admin mengisi formulir (tanpa kode),
 * website (apps/web/src/components/sections) merender sesuai jenis.
 */
export type FieldKind = 'text' | 'textarea' | 'rich' | 'image' | 'switch' | 'icon' | 'list';

export interface BlockField {
  key: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  placeholder?: string;
  /** untuk kind 'list': isian tiap item */
  fields?: BlockField[];
  /** untuk kind 'list': nama satu item, mis. "Slide" */
  item?: string;
  /** untuk kind 'list': key yang dipakai sebagai judul ringkas item */
  titleKey?: string;
  max?: number;
}

export interface BlockDef {
  type: string;
  label: string;
  hint: string;
  icon: string;
  fields: BlockField[];
  defaults: Record<string, unknown>;
  /** isian diambil otomatis dari menu lain */
  auto?: string;
  /** hanya untuk superadmin (kode HTML) */
  advanced?: boolean;
}

const eyebrow: BlockField = { key: 'eyebrow', label: 'Teks kecil di atas judul', kind: 'text', placeholder: 'mis. // Layanan Kami //' };
const title: BlockField = { key: 'title', label: 'Judul', kind: 'text' };
const intro: BlockField = { key: 'intro', label: 'Pengantar', kind: 'textarea' };
const icon: BlockField = { key: 'icon', label: 'Ikon', kind: 'icon' };

export const BLOCKS: BlockDef[] = [
  {
    type: 'page_header',
    label: 'Header halaman',
    hint: 'Judul besar dengan gambar latar di atas halaman',
    icon: 'picture',
    fields: [title, { key: 'subtitle', label: 'Sub judul', kind: 'text' }, { key: 'image', label: 'Gambar latar', kind: 'image', hint: 'Ideal 1920×600 px' }],
    defaults: { title: '', subtitle: 'PT Remora Era Mandiri | Non Asbestos Brake', image: '/img/carousel-bg-7.jpg' },
  },
  {
    type: 'slider',
    label: 'Slider gambar',
    hint: 'Gambar besar yang bergeser otomatis (biasanya paling atas beranda)',
    icon: 'picture',
    fields: [
      {
        key: 'slides',
        label: 'Slide',
        kind: 'list',
        item: 'Slide',
        titleKey: 'alt',
        max: 12,
        fields: [
          { key: 'image', label: 'Gambar', kind: 'image', hint: 'Ideal 1920×800 px' },
          { key: 'alt', label: 'Keterangan gambar', kind: 'text', hint: 'Untuk Google dan pembaca layar' },
          { key: 'link', label: 'Link saat diklik (opsional)', kind: 'text', placeholder: '/product' },
        ],
      },
    ],
    defaults: { slides: [] },
  },
  {
    type: 'features',
    label: 'Daftar keunggulan',
    hint: 'Beberapa kotak berisi ikon, judul, dan penjelasan',
    icon: 'appstore',
    fields: [
      eyebrow,
      title,
      {
        key: 'items',
        label: 'Kotak',
        kind: 'list',
        item: 'Kotak',
        titleKey: 'title',
        max: 8,
        fields: [
          icon,
          title,
          { key: 'summary', label: 'Ringkasan', kind: 'textarea' },
          { key: 'detail', label: 'Penjelasan lengkap (muncul saat klik "Selengkapnya")', kind: 'rich' },
          { key: 'link', label: 'Link "Lebih lanjut" (opsional)', kind: 'text', placeholder: '/about' },
        ],
      },
    ],
    defaults: { title: 'Apa Kelebihan Kami?', items: [] },
  },
  {
    type: 'image_banner',
    label: 'Gambar lebar',
    hint: 'Satu gambar selebar halaman',
    icon: 'picture',
    fields: [{ key: 'image', label: 'Gambar', kind: 'image', hint: 'Ideal 1920 px lebar' }, { key: 'alt', label: 'Keterangan gambar', kind: 'text' }],
    defaults: { image: '', alt: '' },
  },
  {
    type: 'about',
    label: 'Tentang kami',
    hint: 'Gambar di kiri, judul dan poin-poin di kanan',
    icon: 'team',
    fields: [
      eyebrow,
      title,
      { key: 'body', label: 'Paragraf', kind: 'rich' },
      { key: 'image', label: 'Gambar', kind: 'image' },
      { key: 'badge_title', label: 'Tulisan di atas gambar', kind: 'text', placeholder: 'TOP Quality' },
      { key: 'badge_sub', label: 'Tulisan kecil di atas gambar', kind: 'text', placeholder: 'Best R&D' },
      {
        key: 'points',
        label: 'Poin bernomor',
        kind: 'list',
        item: 'Poin',
        titleKey: 'title',
        max: 6,
        fields: [title, { key: 'text', label: 'Keterangan', kind: 'text' }],
      },
    ],
    defaults: { eyebrow: '// Tentang Kami //', points: [] },
  },
  {
    type: 'columns',
    label: 'Kolom berpoin (mis. Visi & Misi)',
    hint: 'Judul lalu beberapa kolom berisi daftar poin, latar gelap',
    icon: 'ordered-list',
    fields: [
      title,
      {
        key: 'columns',
        label: 'Kolom',
        kind: 'list',
        item: 'Kolom',
        titleKey: 'title',
        max: 4,
        fields: [title, { key: 'points', label: 'Poin', kind: 'list', item: 'Poin', titleKey: 'text', fields: [{ key: 'text', label: 'Isi poin', kind: 'textarea' }] }],
      },
    ],
    defaults: { title: 'Visi & Misi', columns: [] },
  },
  {
    type: 'service_tabs',
    label: 'Tab layanan bergambar',
    hint: 'Tombol di kiri, gambar berganti di kanan saat tombol diklik',
    icon: 'layout',
    fields: [
      eyebrow,
      {
        key: 'items',
        label: 'Tab',
        kind: 'list',
        item: 'Tab',
        titleKey: 'title',
        max: 6,
        fields: [icon, title, { key: 'image', label: 'Gambar', kind: 'image', hint: 'Ideal 1200×700 px' }],
      },
    ],
    defaults: { eyebrow: '// Service Kami //', items: [] },
  },
  {
    type: 'partner_form',
    label: 'Profil + formulir Gabung Mitra',
    hint: 'Teks profil di kiri, formulir permintaan mitra di kanan',
    icon: 'solution',
    fields: [
      title,
      { key: 'body', label: 'Paragraf', kind: 'rich' },
      { key: 'form_title', label: 'Judul formulir', kind: 'text' },
      { key: 'button', label: 'Tulisan tombol', kind: 'text' },
    ],
    defaults: { title: 'Produsen Kampas Rem Terpercaya', form_title: 'Gabung Mitra', button: 'Kirim Permintaan' },
  },
  {
    type: 'contact',
    label: 'Kontak & peta',
    hint: 'WhatsApp, email, alamat, dan peta Google',
    icon: 'phone',
    fields: [
      eyebrow,
      title,
      { key: 'whatsapp', label: 'Nomor WhatsApp', kind: 'list', item: 'Nomor', titleKey: 'text', fields: [{ key: 'text', label: 'Nomor + nama', kind: 'text', placeholder: '0812-0000-0000 (Nama)' }] },
      { key: 'emails', label: 'Email', kind: 'list', item: 'Email', titleKey: 'text', fields: [{ key: 'text', label: 'Alamat email', kind: 'text' }] },
      { key: 'address', label: 'Alamat pabrik', kind: 'rich' },
      { key: 'address2', label: 'Alamat lain (opsional)', kind: 'rich' },
      { key: 'map_query', label: 'Lokasi di peta', kind: 'text', hint: 'Kata kunci Google Maps, mis. "pt remora era mandiri"' },
    ],
    defaults: { eyebrow: '// Hubungi Kami //', title: 'Pelayanan 24 Jam', whatsapp: [], emails: [], map_query: 'pt remora era mandiri' },
  },
  {
    type: 'faq',
    label: 'Tanya jawab (FAQ)',
    hint: 'Pertanyaan yang bisa dibuka-tutup',
    icon: 'question-circle',
    fields: [
      title,
      intro,
      { key: 'items', label: 'Pertanyaan', kind: 'list', item: 'Pertanyaan', titleKey: 'q', fields: [{ key: 'q', label: 'Pertanyaan', kind: 'text' }, { key: 'a', label: 'Jawaban', kind: 'rich' }] },
    ],
    defaults: { title: 'Pertanyaan yang Sering Diajukan', items: [] },
  },
  {
    type: 'cards',
    label: 'Kartu informasi',
    hint: 'Beberapa kartu berisi ikon, judul, teks, dan tombol',
    icon: 'credit-card',
    fields: [
      title,
      intro,
      {
        key: 'items',
        label: 'Kartu',
        kind: 'list',
        item: 'Kartu',
        titleKey: 'title',
        max: 8,
        fields: [
          icon,
          title,
          { key: 'body', label: 'Isi', kind: 'rich' },
          { key: 'button_label', label: 'Tulisan tombol (opsional)', kind: 'text' },
          { key: 'button_link', label: 'Link tombol', kind: 'text', placeholder: '/faq' },
        ],
      },
    ],
    defaults: { items: [] },
  },
  {
    type: 'text',
    label: 'Teks / artikel',
    hint: 'Judul dan isi teks biasa (bisa tebal, daftar, link)',
    icon: 'file-text',
    fields: [title, intro, { key: 'body', label: 'Isi', kind: 'rich' }],
    defaults: {},
  },
  {
    type: 'message',
    label: 'Pesan besar di tengah',
    hint: 'Mis. halaman 404: angka besar, kalimat, dan tombol',
    icon: 'notification',
    fields: [
      { key: 'big', label: 'Teks besar', kind: 'text', placeholder: '404' },
      title,
      { key: 'button_label', label: 'Tulisan tombol', kind: 'text' },
      { key: 'button_link', label: 'Link tombol', kind: 'text', placeholder: '/' },
    ],
    defaults: { big: '404', title: 'Halaman tidak ditemukan', button_label: 'Kembali ke Beranda', button_link: '/' },
  },
  {
    type: 'superior_products',
    label: 'Produk unggulan',
    hint: 'Carousel produk yang ditandai unggulan di menu Produk',
    icon: 'star',
    fields: [eyebrow, title],
    defaults: { eyebrow: '// Produk //', title: 'Beberapa Produk Unggulan!' },
    auto: 'Produk yang tampil adalah produk bertanda Unggulan di menu Produk.',
  },
  {
    type: 'galery',
    label: 'Galeri foto & video',
    hint: 'Isi diambil dari menu Galeri',
    icon: 'appstore',
    fields: [],
    defaults: {},
    auto: 'Bagian ini menampilkan foto dan video dari menu Galeri.',
  },
  {
    type: 'career_list',
    label: 'Daftar lowongan',
    hint: 'Isi diambil dari data karier',
    icon: 'solution',
    fields: [title, intro],
    defaults: { title: 'Peluang Karir', intro: '' },
    auto: 'Daftar lowongan diambil dari data karier.',
  },
  {
    type: 'html',
    label: 'Kode HTML (lanjutan)',
    hint: 'Hanya untuk yang paham HTML',
    icon: 'code',
    fields: [],
    defaults: { html: '<div class="container py-5">\n  <p>Isi…</p>\n</div>' },
    advanced: true,
  },
];

export const blockDef = (type: string) => BLOCKS.find((b) => b.type === type);

/** Pilihan ikon (Font Awesome 6, sama dengan website). */
export const ICON_CHOICES: Array<{ value: string; label: string }> = [
  { value: 'fa-certificate', label: 'Sertifikat' },
  { value: 'fa-star', label: 'Bintang' },
  { value: 'fa-shopping-bag', label: 'Tas belanja' },
  { value: 'fa-cart-shopping', label: 'Keranjang' },
  { value: 'fa-users-cog', label: 'Tim / R&D' },
  { value: 'fa-users', label: 'Orang' },
  { value: 'fa-car', label: 'Mobil' },
  { value: 'fa-car-side', label: 'Mobil samping' },
  { value: 'fa-motorcycle', label: 'Motor' },
  { value: 'fa-truck', label: 'Truk' },
  { value: 'fa-train', label: 'Kereta' },
  { value: 'fa-cog', label: 'Gir' },
  { value: 'fa-gears', label: 'Gir ganda' },
  { value: 'fa-oil-can', label: 'Oli' },
  { value: 'fa-industry', label: 'Pabrik' },
  { value: 'fa-flask', label: 'Laboratorium' },
  { value: 'fa-shield-halved', label: 'Perisai' },
  { value: 'fa-award', label: 'Penghargaan' },
  { value: 'fa-handshake', label: 'Kemitraan' },
  { value: 'fa-leaf', label: 'Ramah lingkungan' },
  { value: 'fa-circle-question', label: 'Tanya' },
  { value: 'fa-cart-arrow-down', label: 'Pemesanan' },
  { value: 'fa-location-dot', label: 'Lokasi' },
  { value: 'fa-phone', label: 'Telepon' },
  { value: 'fa-envelope', label: 'Email' },
  { value: 'fa-whatsapp fab', label: 'WhatsApp' },
  { value: 'fa-clock', label: 'Jam' },
  { value: 'fa-truck-fast', label: 'Pengiriman' },
  { value: 'fa-headset', label: 'Layanan pelanggan' },
  { value: 'fa-file-lines', label: 'Dokumen' },
];
