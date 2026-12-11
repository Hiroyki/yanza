<p align="center">
  <a href="https://github.com/Hiroyki/yanza/releases/latest"><img src="docs/banner.svg" width="100%" alt="Yanza: blokir iklan dan pelacak di Chrome"></a>
</p>

<p align="center">
  <a href="https://github.com/Hiroyki/yanza/releases/latest"><img alt="Versi" src="https://img.shields.io/github/v/release/Hiroyki/yanza?label=versi&color=1f6bff"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1f6bff">
  <img alt="Chrome 111+" src="https://img.shields.io/badge/Chrome-111%2B-1f6bff">
  <a href="LICENSE"><img alt="Lisensi MIT" src="https://img.shields.io/badge/lisensi-MIT-1f6bff"></a>
  <a href="https://github.com/Hiroyki/yanza/commits/main"><img alt="Commit terakhir" src="https://img.shields.io/github/last-commit/Hiroyki/yanza?label=update&color=6a4bff"></a>
  <img alt="Ukuran kode" src="https://img.shields.io/github/languages/code-size/Hiroyki/yanza?label=ukuran&color=6a4bff">
  <img alt="Tidak mengirim data" src="https://img.shields.io/badge/kirim%20data-tidak%20ada-16a34a">
  <img alt="Buatan Indonesia" src="https://img.shields.io/badge/buatan-Indonesia-e11d48">
</p>

<p align="center">
  <a href="https://github.com/Hiroyki/yanza/releases/latest"><img alt="Unduh Yanza" src="https://img.shields.io/badge/Unduh-Yanza%201.0.0-1f6bff?style=for-the-badge"></a>
</p>

<p align="center">
  Ekstensi Chrome yang memblokir iklan dan pelacak, menghapus kotak iklan kosong,<br>
  dan membuang iklan video YouTube. Tanpa akun, tanpa langganan, tanpa server.
</p>

<p align="center">
  <a href="#pasang-dalam-1-menit">Cara pasang</a> ·
  <a href="#youtube-tetap-mulus">YouTube</a> ·
  <a href="#cara-pakai">Cara pakai</a> ·
  <a href="#masalah-umum">Masalah umum</a> ·
  <a href="CHANGELOG.md">Riwayat versi</a>
</p>

<br>

<p align="center">
  <img src="docs/stats.svg" width="100%" alt="530+ domain iklan, 55+ pelacak, 0 akun dan server, 100% data tetap di browser">
</p>

<p align="center">
  <img src="docs/demo.gif" width="760" alt="Animasi: halaman Liputan6 tanpa Yanza penuh banner iklan, lalu bersih setelah Yanza aktif">
</p>
<p align="center"><sub>Halaman depan Liputan6 di hari yang sama. Label biru: dengan Yanza. Label merah: tanpa Yanza.</sub></p>

## Fitur

<p align="center">
  <img src="docs/features.svg" width="100%" alt="Fitur Yanza: blokir iklan, blokir pelacak, kotak iklan hilang, iklan YouTube, YouTube mulus, pilih elemen, jeda per situs, ringan">
</p>

<details>
<summary><b>Penjelasan tiap fitur</b></summary>
<br>

| | |
| --- | --- |
| **Blokir iklan** | Sekitar 530 domain jaringan iklan diblokir sebelum permintaannya keluar dari browser. |
| **Blokir pelacak** | Sekitar 55 domain analitik dan piksel pelacak. Bisa dimatikan terpisah. |
| **Kotak iklan hilang** | Ruang kosong bekas iklan disembunyikan, plus aturan khusus untuk YouTube, X, Reddit, dan LinkedIn. |
| **Iklan YouTube** | Jadwal iklan dibuang dari data pemutar, jadi iklan video tidak diputar. |
| **YouTube tetap mulus** | Pesan "Ad blockers are not allowed" ditutup otomatis: layar tidak burem, scroll tidak terkunci, video lanjut. |
| **Pilih elemen** | Klik bagian halaman yang mengganggu, langsung disembunyikan di situs itu. |
| **Jeda per situs** | Matikan Yanza di satu situs saja kalau situsnya bermasalah. |
| **Ringan** | Halaman dengan ribuan iklan tetap lancar, tidak ngefreeze. |

</details>

## Pasang dalam 1 menit

<p align="center">
  <img src="docs/install.svg" width="100%" alt="Lima langkah pasang: unduh zip, ekstrak, Developer mode, Load unpacked, muat ulang tab">
</p>

1. Buka [Releases](https://github.com/Hiroyki/yanza/releases/latest), unduh **`Yanza-1.0.0.zip`**.
2. Ekstrak ke folder tetap. Jangan dipindah atau dihapus, karena Chrome membaca ekstensinya dari folder itu.
3. Buka `chrome://extensions`, nyalakan **Developer mode** di kanan atas.
4. Klik **Load unpacked**, pilih folder hasil ekstrak (yang berisi `manifest.json`).
5. Klik ikon puzzle di toolbar, lalu sematkan (pin) **Yanza**.
6. **Muat ulang tab** yang sudah terbuka. Tab lama belum terlindungi sebelum dimuat ulang.

> [!NOTE]
> Chrome akan bilang ekstensi ini bukan dari Web Store. Itu normal untuk pemasangan manual. Yanza juga jalan di Edge, Brave, dan Opera (Chromium 111 ke atas).

**Update ke versi baru:** hapus Yanza lama di `chrome://extensions`, ekstrak zip baru, **Load unpacked** lagi, lalu muat ulang tab.

## YouTube tetap mulus

YouTube kadang memunculkan pesan **"Ad blockers are not allowed"** yang bikin layar burem, video berhenti, dan halaman tidak bisa di-scroll. Yanza menutup pesan itu lewat dialog YouTube sendiri, jadi semuanya langsung normal lagi.

<p align="center">
  <img src="docs/youtube.svg" width="760" alt="Animasi: pesan anti-adblock muncul dan mengunci scroll, lalu Yanza menutupnya dan video lanjut">
</p>
<p align="center"><sub>Ilustrasi alur, bukan rekaman layar YouTube.</sub></p>

## Cara pakai

Klik ikon Yanza di toolbar untuk membuka popup.

<p align="center">
  <img src="docs/popups.gif" width="300" alt="Animasi popup Yanza berganti dari aktif, dijeda di satu situs, sampai mati">
</p>

<details>
<summary><b>Lihat ketiga tampilan sekaligus</b></summary>
<br>
<p align="center">
  <img src="docs/popups.png" width="760" alt="Popup Yanza: aktif, dijeda di satu situs, dan mati">
</p>
</details>

| Tampilan | Arti |
| --- | --- |
| Biru, titik hijau **Protected** | Yanza aktif di situs ini. Angka besar = iklan yang diblokir di tab ini. |
| Biru, titik kuning **Paused** | Yanza dijeda khusus di situs ini. |
| Abu-abu, **Off** | Yanza mati di semua situs. |

- **Ad blocking**: saklar utama untuk semua situs.
- **Block on (situs)**: jeda Yanza di situs yang sedang dibuka.
- **Block an element**: arahkan kursor ke bagian halaman, klik untuk menyembunyikannya. `Esc` untuk batal.
- **Ikon gerigi**: membuka setelan.

Setelah mengubah mode, muat ulang halamannya.

<details>
<summary><b>Isi halaman setelan</b></summary>
<br>

<img src="docs/options.png" width="600" alt="Halaman setelan Yanza">

- Nyalakan atau matikan tiap daftar: iklan, pelacak, dan jalur iklan.
- Kelola daftar situs yang dijeda.
- Tambah domain atau selector CSS sendiri untuk diblokir.
- Ekspor dan impor setelan. File impor yang rusak dibersihkan dulu, jadi tidak merusak daftar yang ada.

</details>

## Masalah umum

| Masalah | Solusi |
| --- | --- |
| Iklan masih muncul | Pastikan popup biru dan bertulisan **Protected**, lalu muat ulang halaman. Sisa iklan bisa dihapus dengan **Block an element**. |
| Iklan YouTube tetap diputar | Muat ulang YouTube sekali setelah pasang atau update. |
| Layar YouTube burem atau tidak bisa scroll | Muat ulang tab YouTube. Kalau masih terjadi, [laporkan di sini](https://github.com/Hiroyki/yanza/issues/new/choose). |
| Situs rusak atau kosong | Matikan **Block on (situs)** di popup, atau matikan **Trackers** di setelan. |
| Popup bertulisan **Paused** | Nyalakan lagi **Block on (situs)**. |
| **Block an element** tidak jalan | Muat ulang tab, lalu coba lagi. |
| Ikon tidak kelihatan | Klik ikon puzzle, lalu sematkan Yanza. |
| Yanza hilang setelah Chrome dibuka ulang | Folder ekstensinya terpindah atau terhapus. Ekstrak zip lagi dan pasang ulang. |

Masalah lain? [Buka laporan bug](https://github.com/Hiroyki/yanza/issues/new/choose) dan sertakan screenshot.

## Privasi

Yanza tidak punya server dan tidak mengirim data ke mana pun. Setelan dan hitungan disimpan di penyimpanan lokal Chrome di perangkatmu.

<details>
<summary><b>Batasan</b></summary>
<br>

- Yanza adalah penyaring. Situs yang menyajikan iklan dari domainnya sendiri, atau mendeteksi pemblokir iklan, kadang masih bisa menampilkan sesuatu.
- Iklan video YouTube kadang masih muncul sekejap kalau pemutarnya memaksa. Iklan Shorts baru tertangani sebagian.
- Memblokir pelacak bisa merusak statistik, uji A/B, atau widget chat di sebagian situs. Matikan **Trackers** kalau ada situs yang aneh.
- Tidak berjalan di halaman `chrome://` dan Chrome Web Store.
- Pembaruan situs bisa membuat aturan khususnya meleset sampai Yanza diperbarui.

</details>

<details>
<summary><b>Cara kerja</b></summary>
<br>

```mermaid
flowchart LR
  A[Halaman web] -->|permintaan jaringan| B{Daftar blokir}
  B -->|iklan / pelacak| X[Diblokir]
  B -->|lainnya| C[Dimuat]
  C --> D[content.js<br>sembunyikan kotak iklan]
  C -->|YouTube| E[yt-main.js<br>buang jadwal iklan,<br>tutup dialog anti-adblock]
```

- **`rules/*.json`**: aturan `declarativeNetRequest`. Chrome memblokir permintaan sebelum keluar dari browser.
- **`content.js`**: menyembunyikan kotak iklan lewat selector umum dan per situs, menjalankan pemilih elemen, dan menjaga pemutar YouTube.
- **`yt-main.js`**: berjalan di halaman YouTube sebelum pemutar mulai. Menghapus `adPlacements`, `adSlots`, dan `playerAds` dari data pemutar, lalu menutup dialog anti-adblock lewat API dialog YouTube supaya kunci scroll dan lapisan gelapnya ikut lepas.
- **`background.js`**: menyimpan setelan, mengubah situs yang dijeda jadi aturan izin, mengubah domain buatanmu jadi aturan blokir, dan menghitung angka di ikon.
- **`popup` dan `options`**: halaman HTML biasa di atas `chrome.storage.local`. Tanpa framework, tanpa kode dari luar.

</details>

<details>
<summary><b>Struktur proyek</b></summary>
<br>

| Path | Isi |
| --- | --- |
| `manifest.json` | Manifest MV3, izin, pendaftaran daftar blokir |
| `rules/` | Domain iklan, domain pelacak, dan jalur skrip iklan |
| `background.js` | Setelan, jeda situs, aturan buatan sendiri, penghitung |
| `content.js` | Penyembunyi kotak iklan, pemilih elemen, penjaga YouTube |
| `yt-main.js` | Pembersih data iklan dan penutup dialog di halaman YouTube |
| `popup.*` | Popup di toolbar |
| `options.*` | Halaman setelan |
| `icons/` | Logo Yanza dalam 4 ukuran |
| `docs/` | Gambar untuk README |

</details>

## Kredit dan lisensi

Logo Yanza milik pemilik proyek. Daftar domain ditulis sendiri dari pengetahuan umum tentang server iklan, tidak disalin dari pemblokir lain. Tampilan memakai font sistem.

Kode berlisensi [MIT](LICENSE).

<br>

<p align="center">
  <a href="https://github.com/Hiroyki/yanza/releases/latest"><img alt="Unduh Yanza" src="https://img.shields.io/badge/Unduh-Yanza%201.0.0-1f6bff?style=for-the-badge"></a>
  <a href="https://github.com/Hiroyki/yanza/stargazers"><img alt="Kasih bintang" src="https://img.shields.io/github/stars/Hiroyki/yanza?style=for-the-badge&label=kasih%20bintang&color=f59e0b"></a>
</p>
<p align="center"><sub>Kalau Yanza bikin browsing lebih tenang, kasih bintang biar makin banyak yang tahu.</sub></p>
