import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPantauanSummary,
  detectNormativePhrases,
  evaluateDraftQuality,
  formatDraftAsPlainText,
  hasCitation,
  redactSensitiveData,
  scanSensitiveData,
  splitSentences,
} from './narrativeRules';
import type { NarrativeDraft } from '../types/narrative';

test('scanSensitiveData detects NIK, OTP, and password patterns and redacts cleanly', () => {
  const sample = 'Pegawai NIK 3171041205880002 mengirimkan kode OTP: 882190 dan password=rahasia.';
  const scan = scanSensitiveData(sample);
  assert.equal(scan.hasSensitive, true);
  assert.equal(scan.findings.length >= 3, true);

  const redacted = redactSensitiveData(sample);
  assert.equal(redacted.includes('3171041205880002'), false);
  assert.equal(redacted.includes('882190'), false);
  assert.equal(redacted.includes('rahasia'), false);
  assert.equal(redacted.includes('[DATA PRIBADI DISENSOR]'), true);
});

test('hasCitation verifies bracketed citations and ignores empty strings', () => {
  assert.equal(
    hasCitation('Verifikasi gambar teknis tertunda 5 hari [Nota Dinas, ND-12/SP/2026, 04 Nov 2026, Verifikasi].'),
    true
  );
  assert.equal(hasCitation('Nomor surat belum terbaca jelas [rujukan tidak terbaca].'), true);
  assert.equal(hasCitation('Verifikasi gambar teknis tertunda 5 hari.'), false);
});

test('splitSentences preserves periods inside bracketed citations', () => {
  const text =
    'Verifikasi bogie tertunda [Nota Dinas, No. 12/SP.1/2026, 04 Nov 2026, Verifikasi]. Tim teknis melakukan rapat [Notulen, No. 05/2026, 12 Nov 2026, Rapat Bogie].';
  const parts = splitSentences(text);
  assert.equal(parts.length, 2);
});

test('detectNormativePhrases catches banned normative fillers', () => {
  const flagged = detectNormativePhrases('Koordinasi terus dilakukan dan diharapkan dapat segera selesai.');
  assert.deepEqual(flagged.sort(), ['diharapkan dapat segera', 'koordinasi terus dilakukan'].sort());
});

test('evaluateDraftQuality audits missing citations, normative phrases, <2 citations, and unresolved conflicts', () => {
  const draft: NarrativeDraft = {
    id: 'd1',
    periode: 'November 2026',
    createdAt: '2026-11-30T10:00:00Z',
    isDraft: true,
    peringatanDataPribadi: [],
    pertanyaanKlarifikasi: [],
    daftarDokumen: [],
    narasiPerSubdit: [
      {
        id: 'n1',
        subdit: 'Subdit Pengawasan',
        indikatorKinerja: 'Inspeksi Berkala',
        kendala: 'Laporan inspeksi terlambat masuk tanpa bukti tertulis.',
        tindakLanjut: 'Koordinasi terus dilakukan oleh staf.',
        status: 'Belum Ada Tindak Lanjut',
        rekomendasi: 'Minta laporan inspeksi resmi.',
        jumlahRujukan: 1,
        rujukanKurangDariDua: true,
        dataDukungKurang: false,
        rujukanList: ['[Disposisi, 01/2026, 05 Nov 2026, Inspeksi]'],
        konflikList: [
          {
            id: 'k1',
            subdit: 'Subdit Pengawasan',
            topik: 'Jumlah unit selesai',
            versiA: { pernyataan: '14 unit selesai', rujukan: '[Laporan, 01, 10 Nov 2026, Uji]' },
            versiB: { pernyataan: '12 unit selesai', rujukan: '[Surat, 02, 18 Nov 2026, Uji]' },
            pilihanPengguna: null,
          },
        ],
      },
    ],
    pantauanKendala: [
      {
        id: 'p1',
        subdit: 'Subdit Pengawasan',
        kendala: 'Keterlambatan inspeksi Divre III',
        status: 'Belum Ada Tindak Lanjut',
        tindakLanjutTerakhir: '-',
        perluPerhatian: 'Ya',
        alasanPerhatian: 'Belum ada tindak lanjut',
      },
    ],
    dataDukungKurang: [],
    checklist: {
      semuaKalimatPunyaRujukan: false,
      tidakAdaFaktaLuarDokumen: false,
      minimalDuaRujukan: false,
      tidakAdaKalimatNormatif: false,
      penggunaSudahMemeriksa: false,
    },
  };

  const report = evaluateDraftQuality(draft);
  assert.equal(report.kalimatTanpaRujukan.length, 2);
  assert.equal(report.kalimatNormatif.length, 1);
  assert.deepEqual(report.subditKurangRujukan, ['Subdit Pengawasan']);
  assert.equal(report.konflikBelumDipilih, 1);
  assert.equal(report.checklistLengkap, false);

  const summary = buildPantauanSummary(draft.pantauanKendala);
  assert.equal(summary.total, 1);
  assert.equal(summary.perluPerhatian, 1);
  assert.equal(summary.belumAdaTindakLanjut, 1);

  const exported = formatDraftAsPlainText(draft);
  assert.equal(exported.includes('A. DAFTAR DOKUMEN YANG DIBACA'), true);
  assert.equal(exported.includes('B. NARASI PER SUBDIT'), true);
  assert.equal(exported.includes('C. PANTAUAN KENDALA'), true);
  assert.equal(exported.includes('D. DATA DUKUNG KURANG'), true);
  assert.equal(exported.includes('E. DAFTAR CEK AKHIR'), true);
  assert.equal(exported.includes('⚠️ RUJUKAN KURANG DARI 2'), true);
});
