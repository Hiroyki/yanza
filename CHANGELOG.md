# Riwayat versi

## 1.0.0

Rilis publik pertama.

- Blokir sekitar 530 domain iklan dan 55 domain pelacak lewat `declarativeNetRequest`.
- Sembunyikan kotak iklan, dengan aturan khusus untuk YouTube, X, Reddit, dan LinkedIn.
- YouTube: jadwal iklan dibuang dari data pemutar sebelum diputar.
- YouTube: dialog "Ad blockers are not allowed" ditutup lewat API dialog YouTube, jadi tidak ada layar burem, scroll tidak terkunci, dan video yang dipause oleh dialog itu lanjut lagi. Menu Share dan dialog lain yang kamu buka tetap normal.
- Pemilih elemen, jeda per situs, domain dan selector buatan sendiri, ekspor dan impor setelan.
- Satu selector rusak tidak lagi mematikan filter lain, dan file impor yang rusak dibersihkan dulu.
- Hitungan iklan tetap ada saat service worker Chrome tidur.
- Ringan: penyimpanan dan badge dibatasi per detik, jadi halaman dengan ribuan iklan tidak ngefreeze.
- `cloudfront.net` tidak diblokir, supaya situs seperti Duolingo tidak kosong.
