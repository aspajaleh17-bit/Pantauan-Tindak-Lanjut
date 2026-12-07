import type {
  DraftQualityReport,
  NarrativeDraft,
  PantauanKendalaItem,
} from '../types/narrative';

export interface SensitiveFinding {
  type: string;
  match: string;
}

export interface SensitiveScanResult {
  hasSensitive: boolean;
  findings: SensitiveFinding[];
}

const SENSITIVE_PATTERNS: Array<{ type: string; regex: RegExp }> = [
  {
    type: 'NIK (16 digit)',
    regex: /\b\d{16}\b/g,
  },
  {
    type: 'NPWP',
    regex: /\b\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}\b/g,
  },
  {
    type: 'Kata sandi / OTP / PIN',
    regex: /(?:kata\s*sandi|password|kode\s*otp|otp|pin)\s*[:=]\s*[^\s,;]+/gi,
  },
  {
    type: 'Nomor Rekening Pribadi',
    regex: /(?:no\.?\s*rekening|norek|rekening)\s*[:=]?\s*\d{8,16}/gi,
  },
];

export const NORMATIVE_PHRASES: string[] = [
  'akan terus ditingkatkan',
  'diharapkan dapat segera',
  'koordinasi terus dilakukan',
  'terus diupayakan',
  'perlu ditingkatkan',
  'akan segera ditindaklanjuti',
  'diharapkan ke depannya',
  'terus berkoordinasi',
];

export function scanSensitiveData(text: string): SensitiveScanResult {
  if (!text) {
    return { hasSensitive: false, findings: [] };
  }

  const findings: SensitiveFinding[] = [];
  for (const { type, regex } of SENSITIVE_PATTERNS) {
    const freshRegex = new RegExp(regex.source, regex.flags);
    const matches = text.match(freshRegex);
    if (matches) {
      for (const m of matches) {
        findings.push({ type, match: m });
      }
    }
  }

  return {
    hasSensitive: findings.length > 0,
    findings,
  };
}

export function redactSensitiveData(text: string): string {
  if (!text) return text;
  let result = text;
  for (const { regex } of SENSITIVE_PATTERNS) {
    const freshRegex = new RegExp(regex.source, regex.flags);
    result = result.replace(freshRegex, '[DATA PRIBADI DISENSOR]');
  }
  return result;
}

export function detectNormativePhrases(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  return NORMATIVE_PHRASES.filter((phrase) => lower.includes(phrase));
}

export function hasCitation(sentence: string): boolean {
  const trimmed = sentence.trim();
  if (!trimmed) return true;
  // Every factual sentence should contain [Jenis, Nomor, Tanggal, Perihal] or [rujukan tidak terbaca]
  return /\[[^\]]{4,}\]/.test(trimmed);
}

export function splitSentences(text: string): string[] {
  if (!text) return [];
  // Split on sentence-ending punctuation followed by whitespace or end, ignoring periods inside brackets
  const sentences: string[] = [];
  let current = '';
  let bracketDepth = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '[') bracketDepth++;
    if (ch === ']' && bracketDepth > 0) bracketDepth--;
    current += ch;

    if (
      bracketDepth === 0 &&
      (ch === '.' || ch === '!' || ch === '?') &&
      (i === text.length - 1 || /\s/.test(text[i + 1]))
    ) {
      const cleaned = current.trim();
      if (cleaned.length > 0) {
        sentences.push(cleaned);
      }
      current = '';
    }
  }

  const tail = current.trim();
  if (tail.length > 0) {
    sentences.push(tail);
  }
  return sentences;
}

export function evaluateDraftQuality(draft: NarrativeDraft): DraftQualityReport {
  const kalimatTanpaRujukan: DraftQualityReport['kalimatTanpaRujukan'] = [];
  const kalimatNormatif: DraftQualityReport['kalimatNormatif'] = [];
  const subditKurangRujukan: string[] = [];
  let konflikBelumDipilih = 0;

  for (const item of draft.narasiPerSubdit) {
    if (item.rujukanKurangDariDua || item.jumlahRujukan < 2) {
      subditKurangRujukan.push(item.subdit);
    }

    for (const konflik of item.konflikList) {
      if (!konflik.pilihanPengguna) {
        konflikBelumDipilih++;
      }
    }

    const checks: Array<{ bagian: string; text: string }> = [
      { bagian: 'Kendala', text: item.kendala },
      { bagian: 'Tindak Lanjut', text: item.tindakLanjut },
    ];

    for (const c of checks) {
      if (!c.text || c.text.includes('DATA DUKUNG KURANG')) continue;

      const sentences = splitSentences(c.text);
      for (const s of sentences) {
        if (s.length > 15 && !hasCitation(s)) {
          kalimatTanpaRujukan.push({
            subdit: item.subdit,
            bagian: c.bagian,
            kalimat: s,
          });
        }

        const matchedNormative = detectNormativePhrases(s);
        for (const frasa of matchedNormative) {
          kalimatNormatif.push({
            subdit: item.subdit,
            bagian: c.bagian,
            frasa,
            kalimat: s,
          });
        }
      }
    }
  }

  const c = draft.checklist;
  const checklistLengkap =
    c.semuaKalimatPunyaRujukan &&
    c.tidakAdaFaktaLuarDokumen &&
    c.minimalDuaRujukan &&
    c.tidakAdaKalimatNormatif &&
    c.penggunaSudahMemeriksa;

  const totalPeringatan =
    kalimatTanpaRujukan.length +
    kalimatNormatif.length +
    subditKurangRujukan.length +
    konflikBelumDipilih;

  return {
    kalimatTanpaRujukan,
    kalimatNormatif,
    subditKurangRujukan,
    konflikBelumDipilih,
    checklistLengkap,
    totalPeringatan,
  };
}

export function buildPantauanSummary(items: PantauanKendalaItem[]) {
  return {
    total: items.length,
    selesai: items.filter((i) => i.status === 'Selesai').length,
    dalamProses: items.filter((i) => i.status === 'Dalam Proses').length,
    belumAdaTindakLanjut: items.filter((i) => i.status === 'Belum Ada Tindak Lanjut').length,
    perluPerhatian: items.filter((i) => i.perluPerhatian === 'Ya').length,
  };
}

export function formatDraftAsPlainText(draft: NarrativeDraft): string {
  const lines: string[] = [];
  lines.push('====================================================================');
  lines.push('DRAF NARASI CAPAIAN KINERJA BULANAN (PERIKSA SEBELUM DIKIRIM)');
  lines.push('Sub Bagian Tata Usaha · Direktorat Sarana Perkeretaapian');
  lines.push(`Periode Laporan: ${draft.periode}`);
  lines.push('====================================================================');
  lines.push('');

  // A. Daftar Dokumen yang Dibaca
  lines.push('A. DAFTAR DOKUMEN YANG DIBACA');
  lines.push('--------------------------------------------------------------------');
  if (draft.daftarDokumen.length === 0) {
    lines.push('Belum ada dokumen yang tercatat.');
  } else {
    lines.push('| No | Subdit | Jenis | Nomor | Tanggal | Perihal singkat |');
    lines.push('|---|---|---|---|---|---|');
    for (const doc of draft.daftarDokumen) {
      lines.push(
        `| ${doc.no} | ${doc.subdit} | ${doc.jenis} | ${doc.nomor} | ${doc.tanggal} | ${doc.perihalSingkat} |`
      );
    }
  }
  lines.push('');

  // B. Narasi per Subdit
  lines.push('B. NARASI PER SUBDIT');
  lines.push('--------------------------------------------------------------------');
  if (draft.narasiPerSubdit.length === 0) {
    lines.push('Belum ada narasi subdit.');
  } else {
    for (const item of draft.narasiPerSubdit) {
      lines.push(`Subdit: ${item.subdit}${item.indikatorKinerja ? ` (${item.indikatorKinerja})` : ''}`);
      if (item.dataDukungKurang) {
        lines.push('⚠️ DATA DUKUNG KURANG');
      }
      if (item.rujukanKurangDariDua) {
        lines.push(`⚠️ RUJUKAN KURANG DARI 2 (Tercatat: ${item.jumlahRujukan} dokumen)`);
      }
      lines.push(`- Kendala: ${item.kendala}`);
      lines.push(`- Tindak Lanjut: ${item.tindakLanjut}`);
      lines.push(`- Status: ${item.status}`);
      lines.push(`- Rekomendasi: ${item.rekomendasi}`);

      if (item.konflikList.length > 0) {
        for (const k of item.konflikList) {
          lines.push(`  [Perbedaan Dokumen - ${k.topik}]`);
          if (k.pilihanPengguna === 'A') {
            lines.push(`  Pilihan Pengguna (Versi A): ${k.versiA.pernyataan} ${k.versiA.rujukan}`);
          } else if (k.pilihanPengguna === 'B') {
            lines.push(`  Pilihan Pengguna (Versi B): ${k.versiB.pernyataan} ${k.versiB.rujukan}`);
          } else {
            lines.push(`  - Versi A: ${k.versiA.pernyataan} ${k.versiA.rujukan}`);
            lines.push(`  - Versi B: ${k.versiB.pernyataan} ${k.versiB.rujukan}`);
            lines.push('  (Belum dipilih oleh pengguna)');
          }
        }
      }
      lines.push('');
    }
  }

  // C. Pantauan Kendala
  lines.push('C. PANTAUAN KENDALA');
  lines.push('--------------------------------------------------------------------');
  if (draft.pantauanKendala.length === 0) {
    lines.push('Tidak ada kendala yang dipantau.');
  } else {
    lines.push('| Subdit | Kendala | Status | Tindak lanjut terakhir (tanggal) | Perlu perhatian? |');
    lines.push('|---|---|---|---|---|');
    for (const p of draft.pantauanKendala) {
      lines.push(
        `| ${p.subdit} | ${p.kendala} | ${p.status} | ${p.tindakLanjutTerakhir} | ${p.perluPerhatian}${p.alasanPerhatian ? ` (${p.alasanPerhatian})` : ''} |`
      );
    }
  }
  lines.push('');

  // D. Data Dukung Kurang
  lines.push('D. DATA DUKUNG KURANG');
  lines.push('--------------------------------------------------------------------');
  if (draft.dataDukungKurang.length === 0) {
    lines.push('Tidak ada kekurangan data dukung.');
  } else {
    for (const d of draft.dataDukungKurang) {
      lines.push(`- ${d.subdit} | Dokumen diminta: ${d.dokumenDiminta} | Alasan: ${d.alasan}`);
    }
  }
  lines.push('');

  // E. Daftar Cek Akhir
  lines.push('E. DAFTAR CEK AKHIR');
  lines.push('--------------------------------------------------------------------');
  const mark = (v: boolean) => (v ? '[x]' : '[ ]');
  lines.push(`${mark(draft.checklist.semuaKalimatPunyaRujukan)} Semua kalimat fakta punya rujukan`);
  lines.push(`${mark(draft.checklist.tidakAdaFaktaLuarDokumen)} Tidak ada fakta di luar dokumen`);
  lines.push(`${mark(draft.checklist.minimalDuaRujukan)} Tiap narasi punya minimal 2 rujukan`);
  lines.push(`${mark(draft.checklist.tidakAdaKalimatNormatif)} Tidak ada kalimat normatif tanpa aksi nyata`);
  lines.push(`${mark(draft.checklist.penggunaSudahMemeriksa)} Pengguna sudah memeriksa sebelum dikirim`);

  return lines.join('\n');
}
