<p align="center">
  <img src="docs/banner.png" alt="Yanza: blokir iklan dan pelacak di Chrome">
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Versi" src="https://img.shields.io/github/v/release/Hiroyki/yanza?label=versi&color=1f6bff"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1f6bff">
  <img alt="Chrome 111+" src="https://img.shields.io/badge/Chrome-111%2B-1f6bff">
  <a href="LICENSE"><img alt="Lisensi MIT" src="https://img.shields.io/badge/lisensi-MIT-1f6bff"></a>
</p>

<p align="center">
  <b><a href="../../releases/latest">Unduh Yanza 1.0.0</a></b>
  &nbsp;·&nbsp; <a href="#pasang-dalam-1-menit">Cara pasang</a>
  &nbsp;·&nbsp; <a href="#masalah-umum">Masalah umum</a>
</p>

Yanza adalah ekstensi Chrome yang memblokir iklan dan pelacak, menyembunyikan kotak iklan yang tersisa, dan membuang iklan video YouTube sebelum diputar. Semua berjalan di browsermu: tanpa akun, tanpa langganan, tanpa server.

<p align="center">
  <img src="docs/popup-on.png" width="250" alt="Popup: pemblokiran aktif">
  &ensp;
  <img src="docs/popup-paused.png" width="250" alt="Popup: dijeda di satu situs">
  &ensp;
  <img src="docs/popup-off.png" width="250" alt="Popup: mati di semua situs">
</p>

## Fitur

| | |
| --- | --- |
| **Blokir iklan** | Sekitar 530 domain jaringan iklan diblokir sebelum permintaannya keluar dari browser. |
| **Blokir pelacak** | Sekitar 55 domain analitik dan piksel pelacak. Bisa dimatikan terpisah. |
| **Kotak iklan hilang** | Ruang kosong bekas iklan disembunyikan, termasuk aturan khusus untuk YouTube, X, Reddit, dan LinkedIn. |
| **Iklan YouTube** | Jadwal iklan dibuang dari data pemutar, jadi iklan video tidak diputar sama sekali. |
| **Scroll YouTube aman** | Pesan "Ad blockers are not allowed" ditutup lewat dialog YouTube sendiri: tidak ada layar burem, scroll tidak terkunci, video lanjut. |
| **Pilih elemen** | Klik bagian halaman yang mengganggu, langsung disembunyikan di situs itu. |
| **Jeda per situs** | Matikan Yanza di satu situs saja kalau situsnya bermasalah. |
| **Ringan** | Penghitung dan tampilan dibatasi per detik, jadi halaman dengan ribuan iklan tidak ngefreeze. |

## Pasang dalam 1 menit

1. Buka halaman [Releases](../../releases/latest), unduh **`Yanza-1.0.0.zip`**.
2. Ekstrak ke folder tetap. Jangan dipindah atau dihapus, karena Chrome membaca ekstensinya dari folder itu.
3. Buka `chrome://extensions`, nyalakan **Developer mode** di kanan atas.
4. Klik **Load unpacked**, pilih folder hasil ekstrak (yang berisi `manifest.json`).
5. Klik ikon puzzle di toolbar, lalu sematkan (pin) **Yanza** supaya ikonnya selalu kelihatan.
6. **Muat ulang tab** yang sudah terbuka. Tab lama belum ikut terlindungi sebelum dimuat ulang.

Chrome akan bilang ekstensi ini bukan dari Web Store. Itu normal untuk pemasangan manual.

Bisa juga dipakai di Edge, Brave, dan Opera (versi Chromium 111 ke atas).

### Update ke versi baru

Hapus Yanza versi lama di `chrome://extensions`, ekstrak zip baru, **Load unpacked** lagi, lalu muat ulang tab.

## Cara pakai

Klik ikon Yanza di toolbar untuk membuka popup.

| Tampilan popup | Arti |
| --- | --- |
| Biru, titik hijau **Protected** | Yanza aktif di situs ini. |
| Biru, titik kuning **Paused**, "Ads allowed on this site" | Yanza dijeda khusus di situs ini. |
| Abu-abu, **Off**, "Yanza is off" | Yanza mati di semua situs. |

- **Angka besar**: jumlah permintaan iklan yang diblokir di tab itu. Angka di ikon toolbar sama, dan kembali ke 0 setiap pindah halaman.
- **Ad blocking**: saklar utama untuk semua situs.
- **Block on (situs)**: jeda Yanza di situs yang sedang dibuka saja.
- **Block an element**: arahkan kursor ke bagian halaman, klik untuk menyembunyikannya. `Esc` untuk batal.
- **Ikon gerigi**: membuka setelan.

Setelah mengubah mode, muat ulang halamannya.

### Setelan

<img src="docs/options.png" width="600" alt="Halaman setelan Yanza">

- Nyalakan atau matikan tiap daftar: iklan, pelacak, dan jalur iklan.
- Kelola daftar situs yang dijeda.
- Tambah domain atau selector CSS sendiri untuk diblokir.
- Ekspor dan impor setelan. File impor yang rusak dibersihkan dulu, jadi tidak merusak daftar yang ada.

## Masalah umum

| Masalah | Solusi |
| --- | --- |
| Iklan masih muncul | Pastikan popup biru dan bertulisan **Protected**, lalu muat ulang halaman. Sisa iklan bisa dihapus dengan **Block an element**. |
| Iklan YouTube tetap diputar | Muat ulang YouTube sekali setelah pasang atau update. YouTube juga sering mengubah pemutarnya. |
| Layar YouTube burem atau tidak bisa scroll | Muat ulang tab YouTube. Kalau masih terjadi, buka issue dan sertakan screenshot. |
| Situs jadi rusak atau kosong | Matikan **Block on (situs)** di popup, atau matikan **Trackers** di setelan. |
| Popup bertulisan **Paused** | Nyalakan lagi **Block on (situs)**. |
| **Block an element** tidak jalan | Muat ulang tab, lalu coba lagi. |
| Ikon tidak kelihatan | Klik ikon puzzle, lalu sematkan Yanza. |
| Yanza hilang setelah Chrome dibuka ulang | Folder ekstensinya terpindah atau terhapus. Ekstrak zip lagi dan pasang ulang. |

## Cara kerja

```mermaid
flowchart LR
  A[Halaman web] -->|permintaan jaringan| B{Daftar blokir<br>rules/*.json}
  B -->|domain iklan / pelacak| X[Diblokir]
  B -->|lainnya| C[Dimuat]
  C --> D[content.js<br>sembunyikan kotak iklan]
  C -->|YouTube| E[yt-main.js<br>buang jadwal iklan<br>tutup dialog anti-adblock]
```

- **`rules/*.json`**: aturan `declarativeNetRequest`. Chrome memblokir permintaan sebelum keluar dari browser, tanpa skrip halaman.
- **`content.js`**: menyembunyikan kotak iklan lewat selector umum dan per situs, menjalankan pemilih elemen, dan menjaga pemutar YouTube.
- **`yt-main.js`**: berjalan di dalam halaman YouTube sebelum pemutar mulai. Ia menghapus `adPlacements`, `adSlots`, dan `playerAds` dari data pemutar, serta menutup dialog anti-adblock lewat API dialog YouTube supaya kunci scroll dan lapisan gelapnya ikut lepas.
- **`background.js`**: menyimpan setelan, mengubah situs yang dijeda jadi aturan izin, mengubah domain buatanmu jadi aturan blokir, dan menghitung angka di ikon.
- **`popup` dan `options`**: halaman HTML biasa di atas `chrome.storage.local`. Tanpa framework, tanpa kode dari luar.

## Privasi

Yanza tidak punya server dan tidak mengirim data ke mana pun. Setelan dan hitungan disimpan di penyimpanan lokal Chrome di perangkatmu.

## Batasan

- Yanza adalah penyaring. Situs yang menyajikan iklan dari domainnya sendiri, atau mendeteksi pemblokir iklan, kadang masih bisa menampilkan sesuatu.
- Iklan video YouTube kadang masih muncul sekejap kalau pemutarnya memaksa. Iklan Shorts baru tertangani sebagian.
- Memblokir pelacak bisa merusak statistik, uji A/B, atau widget chat di sebagian situs. Matikan **Trackers** kalau ada situs yang aneh.
- Tidak berjalan di halaman `chrome://` dan Chrome Web Store.
- Pembaruan situs bisa membuat aturan khususnya meleset sampai Yanza diperbarui.

## Struktur proyek

| Path | Isi |
| --- | --- |
| `manifest.json` | Manifest MV3, izin, pendaftaran daftar blokir |
| `rules/ads.json` | Domain jaringan iklan |
| `rules/trackers.json` | Domain pelacak |
| `rules/paths.json` | Jalur skrip iklan di situs biasa |
| `background.js` | Setelan, jeda situs, aturan buatan sendiri, penghitung |
| `content.js` | Penyembunyi kotak iklan, pemilih elemen, penjaga YouTube |
| `yt-main.js` | Pembersih data iklan dan penutup dialog di halaman YouTube |
| `popup.*` | Popup di toolbar |
| `options.*` | Halaman setelan |
| `icons/` | Logo Yanza dalam 4 ukuran |
| `docs/` | Gambar untuk README |

## Kredit

Logo Yanza milik pemilik proyek. Tampilan memakai font sistem, jadi tidak ada file font yang dibundel. Daftar domain ditulis sendiri dari pengetahuan umum tentang server iklan, tidak disalin dari pemblokir lain.

## Lisensi

Kode berlisensi MIT, lihat [LICENSE](LICENSE). Riwayat versi ada di [CHANGELOG.md](CHANGELOG.md).
