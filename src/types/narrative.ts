export type StatusTindakLanjut = 'Selesai' | 'Dalam Proses' | 'Belum Ada Tindak Lanjut';

export interface UploadedDoc {
  id: string;
  name: string;
  inputType: 'text' | 'file';
  mimeType: string;
  textContent?: string;
  base64Data?: string;
  subditHint?: string;
  jenisHint?: string;
  addedAt: string;
}

export interface DaftarDokumenItem {
  no: number;
  subdit: string;
  jenis: string;
  nomor: string;
  tanggal: string;
  perihalSingkat: string;
}

export interface KonflikDokumen {
  id: string;
  subdit: string;
  topik: string;
  versiA: {
    pernyataan: string;
    rujukan: string;
  };
  versiB: {
    pernyataan: string;
    rujukan: string;
  };
  pilihanPengguna?: 'A' | 'B' | 'keduanya' | null;
}

export interface NarasiSubditItem {
  id: string;
  subdit: string;
  indikatorKinerja: string;
  kendala: string;
  tindakLanjut: string;
  status: StatusTindakLanjut;
  rekomendasi: string;
  jumlahRujukan: number;
  rujukanKurangDariDua: boolean;
  dataDukungKurang: boolean;
  rujukanList: string[];
  konflikList: KonflikDokumen[];
}

export interface PantauanKendalaItem {
  id: string;
  subdit: string;
  kendala: string;
  status: StatusTindakLanjut;
  tindakLanjutTerakhir: string;
  perluPerhatian: 'Ya' | 'Tidak';
  alasanPerhatian?: string;
}

export interface DataDukungKurangItem {
  id: string;
  subdit: string;
  dokumenDiminta: string;
  alasan: string;
}

export interface KlarifikasiItem {
  id: string;
  pertanyaan: string;
  alasan: string;
  jawaban?: string;
}

export interface ChecklistState {
  semuaKalimatPunyaRujukan: boolean;
  tidakAdaFaktaLuarDokumen: boolean;
  minimalDuaRujukan: boolean;
  tidakAdaKalimatNormatif: boolean;
  penggunaSudahMemeriksa: boolean;
}

export interface NarrativeDraft {
  id: string;
  periode: string;
  createdAt: string;
  isDraft: true;
  peringatanDataPribadi: string[];
  pertanyaanKlarifikasi: KlarifikasiItem[];
  daftarDokumen: DaftarDokumenItem[];
  narasiPerSubdit: NarasiSubditItem[];
  pantauanKendala: PantauanKendalaItem[];
  dataDukungKurang: DataDukungKurangItem[];
  checklist: ChecklistState;
}

export interface PreviousObstacleInput {
  rawText: string;
}

export interface DraftQualityReport {
  kalimatTanpaRujukan: Array<{ subdit: string; bagian: string; kalimat: string }>;
  kalimatNormatif: Array<{ subdit: string; bagian: string; frasa: string; kalimat: string }>;
  subditKurangRujukan: string[];
  konflikBelumDipilih: number;
  checklistLengkap: boolean;
  totalPeringatan: number;
}
