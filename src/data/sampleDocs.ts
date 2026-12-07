import type { UploadedDoc } from '../types/narrative';

export const SAMPLE_PERIODE = 'November 2026';

export const SAMPLE_PREVIOUS_OBSTACLES = `Data Kendala Bulan Sebelumnya (Oktober 2026):
1. Subdit Pengawasan dan Pengendalian Sarana: Keterlambatan penyampaian laporan hasil inspeksi berkala sarana di wilayah Divre III Sumatera Selatan (Status Oktober: Belum Ada Tindak Lanjut).
2. Subdit Rekayasa dan Peningkatan Sarana: Penyesuaian gambar teknis bogie lokomotif seri CC 206 masih menunggu verifikasi tim teknis (Status Oktober: Dalam Proses).`;

export const SAMPLE_DOCUMENTS: UploadedDoc[] = [
  {
    id: 'sample-doc-1',
    name: 'ND-142_Rekayasa_Bogie_CC206.txt',
    inputType: 'text',
    mimeType: 'text/plain',
    subditHint: 'Subdit Rekayasa dan Peningkatan Sarana',
    jenisHint: 'Nota Dinas',
    addedAt: '2026-11-04T09:00:00Z',
    textContent: `KEMENTERIAN PERHUBUNGAN
DIREKTORAT JENDERAL PERKERETAAPIAN
DIREKTORAT SARANA PERKERETAAPIAN

NOTA DINAS
Nomor: ND-142/SP.1/XI/2026
Tanggal: 4 November 2026
Dari: Kepala Subdirektorat Rekayasa dan Peningkatan Sarana
Kepada: Direktur Sarana Perkeretaapian
Perihal: Laporan Kendala Verifikasi Gambar Teknis Modifikasi Bogie Lokomotif CC 206

1. Sehubungan dengan pelaksanaan kegiatan pengawasan rekayasa sarana periode November 2026, disampaikan bahwa proses verifikasi gambar teknis modifikasi bogie lokomotif CC 206 tertunda 6 hari kerja karena terdapat perbedaan ukuran jarak sumbu roda pada dokumen usulan operator dengan standar spesifikasi teknis PM 175 Tahun 2015.
2. Diperlukan pembahasan teknis bersama pihak operator dan tim pemeriksa gambar untuk menyelaraskan 4 poin revisi dimensi.`,
  },
  {
    id: 'sample-doc-2',
    name: 'Notulen_Rapat_Teknis_Rekayasa.txt',
    inputType: 'text',
    mimeType: 'text/plain',
    subditHint: 'Subdit Rekayasa dan Peningkatan Sarana',
    jenisHint: 'Notulen Rapat',
    addedAt: '2026-11-12T14:30:00Z',
    textContent: `NOTULEN RAPAT PEMBAHASAN TEKNIS REVISI GAMBAR BOGIE CC 206
Nomor: BA-028/REK/XI/2026
Tanggal: 12 November 2026
Pemimpin Rapat: Kepala Subdirektorat Rekayasa dan Peningkatan Sarana (Ir. Hendra Wijaya)
Peserta: Tim Pemeriksa Gambar Subdit Rekayasa dan Perwakilan PT KAI

Hasil Rapat:
- Tim Pemeriksa Gambar Subdit Rekayasa bersama perwakilan operator telah melakukan verifikasi ulang gambar kerja pada tanggal 12 November 2026.
- Hasilnya: 3 dari 4 poin revisi dimensi telah disetujui dan ditandatangani dalam berita acara pemeriksaan teknis, sedangkan 1 poin terkait sertifikat material baja pegas masih menunggu lampiran uji laboratorium dari operator paling lambat 2 Desember 2026.`,
  },
  {
    id: 'sample-doc-3',
    name: 'Laporan_Tim_Uji_Kelaikan_K1.txt',
    inputType: 'text',
    mimeType: 'text/plain',
    subditHint: 'Subdit Kelaikan dan Sertifikasi Sarana',
    jenisHint: 'Laporan Bulanan',
    addedAt: '2026-11-10T10:15:00Z',
    textContent: `LAPORAN MINGGUAN TIM PENGUJI KELAIKAN SARANA
Nomor: LAP-09/KEL/XI/2026
Tanggal: 10 November 2026
Subdirektorat: Subdit Kelaikan dan Sertifikasi Sarana
Perihal: Rekapitulasi Pengujian Statis 14 Unit Kereta Penumpang K1

Ringkasan Pelaksanaan:
- Kendala awal pengujian pada minggu pertama disebabkan keterlambatan jadwal langsir rangkaian di Depo Manggarai selama 2 hari pada 3-4 November 2026.
- Ketua Tim Uji Pertama Subdit Kelaikan telah berkoordinasi dengan Kepala Depo Manggarai pada tanggal 5 November 2026 untuk penjadwalan ulang jalur uji.
- Hasilnya: seluruh 14 unit kereta penumpang K1 telah selesai menjalani uji statis dan dinyatakan lulus 100% per tanggal 10 November 2026.`,
  },
  {
    id: 'sample-doc-4',
    name: 'Surat_Balai_Pengujian_Pengereman_K1.txt',
    inputType: 'text',
    mimeType: 'text/plain',
    subditHint: 'Subdit Kelaikan dan Sertifikasi Sarana',
    jenisHint: 'Surat Dinas',
    addedAt: '2026-11-18T16:00:00Z',
    textContent: `SURAT DINAS BALAI PENGUJIAN PERKERETAAPIAN
Nomor: B-311/BPP/XI/2026
Tanggal: 18 November 2026
Kepada: Kepala Subdirektorat Kelaikan dan Sertifikasi Sarana
Perihal: Penundaan Pengujian Pengereman 2 Unit Kereta Penumpang K1

Dengan hormat,
Menindaklanjuti pengujian lanjutan terhadap 14 unit kereta penumpang K1 di Depo Manggarai, bersama ini kami sampaikan bahwa 2 dari 14 unit kereta penumpang K1 (nomor K1 0 24 07 dan K1 0 24 09) belum lulus pengujian sistem pengereman karena ditemukan kebocoran tekanan udara pada selang rem saat uji statis ulang pada tanggal 17 November 2026.
Tim Balai Pengujian dan penguji Subdit Kelaikan telah mencatat temuan tersebut dan meminta pihak pabrikan mengganti komponen selang rem sebelum dilakukan uji ulang.`,
  },
  {
    id: 'sample-doc-5',
    name: 'Disposisi_Inspeksi_Divre_III.txt',
    inputType: 'text',
    mimeType: 'text/plain',
    subditHint: 'Subdit Pengawasan dan Pengendalian Sarana',
    jenisHint: 'Disposisi',
    addedAt: '2026-11-05T08:45:00Z',
    textContent: `LEMBAR DISPOSISI DIREKTUR SARANA PERKERETAAPIAN
Nomor Agenda: DISP-205/TU/XI/2026
Tanggal: 5 November 2026
Tujuan Disposisi: Kepala Subdirektorat Pengawasan dan Pengendalian Sarana
Perihal: Keterlambatan Laporan Hasil Inspeksi Berkala Sarana Divre III

Isi Disposisi:
"Segera lakukan pemantauan atas keterlambatan pengiriman laporan hasil inspeksi berkala sarana di wilayah Divre III Sumatera Selatan yang belum diterima Subbag Tata Usaha hingga minggu pertama November 2026, dan laporkan tindak lanjutnya paling lambat 20 November 2026."

(Catatan: Hingga akhir periode penyusunan draf, belum ada surat balasan atau laporan hasil tindak lanjut yang diterima dari Subdit Pengawasan dan Pengendalian Sarana.)`,
  },
];
