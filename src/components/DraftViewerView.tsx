import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Edit3,
  HelpCircle,
  Printer,
  Save,
  ShieldAlert,
} from 'lucide-react';
import type {
  ChecklistState,
  KlarifikasiItem,
  NarrativeDraft,
  NarasiSubditItem,
} from '../types/narrative';
import { evaluateDraftQuality, formatDraftAsPlainText } from '../utils/narrativeRules';
import { StatusLabel } from './StatusLabel';

interface DraftViewerViewProps {
  draft: NarrativeDraft;
  onUpdateDraft: (updated: NarrativeDraft) => void;
  onRefineWithAnswers: (answers: KlarifikasiItem[]) => void;
  isGenerating: boolean;
  onSaveToHistory: (draft: NarrativeDraft) => void;
  savedConfirmation: boolean;
}

export function DraftLoadingSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-8 animate-pulse" aria-busy="true">
      <div className="h-14 bg-amber-100/70 border border-amber-200 rounded-md" />
      <div className="space-y-3">
        <div className="h-6 w-64 bg-slate-200 rounded" />
        <div className="h-44 bg-white border border-slate-200 rounded-md" />
      </div>
      <div className="space-y-3">
        <div className="h-6 w-56 bg-slate-200 rounded" />
        <div className="h-56 bg-white border border-slate-200 rounded-md" />
      </div>
      <div className="space-y-3">
        <div className="h-6 w-48 bg-slate-200 rounded" />
        <div className="h-40 bg-white border border-slate-200 rounded-md" />
      </div>
    </div>
  );
}

export function DraftViewerView({
  draft,
  onUpdateDraft,
  onRefineWithAnswers,
  isGenerating,
  onSaveToHistory,
  savedConfirmation,
}: DraftViewerViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [checklistWarning, setChecklistWarning] = useState(false);
  const [pantauanFilter, setPantauanFilter] = useState<'semua' | 'perhatian'>('semua');

  const quality = evaluateDraftQuality(draft);

  const handleChecklistToggle = (key: keyof ChecklistState) => {
    setChecklistWarning(false);
    onUpdateDraft({
      ...draft,
      checklist: {
        ...draft.checklist,
        [key]: !draft.checklist[key],
      },
    });
  };

  const handleKonflikChoice = (
    narasiId: string,
    konflikId: string,
    choice: 'A' | 'B' | 'keduanya'
  ) => {
    const updatedNarasi = draft.narasiPerSubdit.map((item) => {
      if (item.id !== narasiId) return item;
      return {
        ...item,
        konflikList: item.konflikList.map((k) =>
          k.id === konflikId ? { ...k, pilihanPengguna: choice } : k
        ),
      };
    });
    onUpdateDraft({ ...draft, narasiPerSubdit: updatedNarasi });
  };

  const handleNarasiFieldChange = (
    narasiId: string,
    field: keyof Pick<NarasiSubditItem, 'kendala' | 'tindakLanjut' | 'rekomendasi' | 'status'>,
    value: string
  ) => {
    const updatedNarasi = draft.narasiPerSubdit.map((item) =>
      item.id === narasiId ? { ...item, [field]: value } : item
    );
    onUpdateDraft({ ...draft, narasiPerSubdit: updatedNarasi });
  };

  const handleClarificationChange = (id: string, answer: string) => {
    const updated = draft.pertanyaanKlarifikasi.map((q) =>
      q.id === id ? { ...q, jawaban: answer } : q
    );
    onUpdateDraft({ ...draft, pertanyaanKlarifikasi: updated });
  };

  const handleCopyAll = async () => {
    if (!quality.checklistLengkap) {
      setChecklistWarning(true);
    }
    const text = formatDraftAsPlainText(draft);
    await navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 3000);
  };

  const handleDownloadTxt = () => {
    if (!quality.checklistLengkap) {
      setChecklistWarning(true);
    }
    const text = formatDraftAsPlainText(draft);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safePeriode = draft.periode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `draf-capaian-kinerja-${safePeriode}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredPantauan =
    pantauanFilter === 'perhatian'
      ? draft.pantauanKendala.filter((p) => p.perluPerhatian === 'Ya')
      : draft.pantauanKendala;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-10">
      {/* Banner Draf Wajib Diperiksa (Aturan 9) */}
      <div className="p-4 bg-amber-50 border border-amber-300 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-amber-950">
              DRAF LAPORAN — PERIKSA SEBELUM DIKIRIM
            </p>
            <p className="text-xs text-amber-900">
              Periode: {draft.periode} · Pastikan seluruh angka, tanggal, nomor surat, dan tindak lanjut sesuai dengan dokumen asli sebelum disalin ke laporan resmi.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => onSaveToHistory(draft)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            {savedConfirmation ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Tersimpan</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simpan Draf</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Peringatan Data Pribadi (Aturan 7) */}
      {draft.peringatanDataPribadi.length > 0 && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-md space-y-1.5 text-xs text-red-900"
        >
          <p className="font-bold flex items-center gap-1.5 text-sm">
            <ShieldAlert className="w-4 h-4 text-red-700" aria-hidden="true" />
            <span>Peringatan Data Pribadi / Rahasia</span>
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {draft.peringatanDataPribadi.map((warn, i) => (
              <li key={i}>{warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Pertanyaan Klarifikasi (Aturan 8 - Maks 3) */}
      {draft.pertanyaanKlarifikasi.length > 0 && (
        <section
          aria-labelledby="heading-klarifikasi"
          className="bg-white border border-sky-200 rounded-md p-5 space-y-4 no-print"
        >
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 id="heading-klarifikasi" className="text-base font-semibold text-slate-900">
                Pertanyaan Klarifikasi ({draft.pertanyaanKlarifikasi.length}/3)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Terdapat informasi penting yang belum terbaca di dokumen. Jawab pertanyaan berikut agar draf lebih akurat tanpa menebak.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {draft.pertanyaanKlarifikasi.map((q, idx) => (
              <div key={q.id} className="space-y-1.5">
                <label
                  htmlFor={`klarifikasi-${q.id}`}
                  className="block text-xs font-semibold text-slate-900"
                >
                  {idx + 1}. {q.pertanyaan}
                </label>
                <p className="text-xs text-slate-500">Alasan: {q.alasan}</p>
                <input
                  id={`klarifikasi-${q.id}`}
                  type="text"
                  value={q.jawaban || ''}
                  onChange={(e) => handleClarificationChange(q.id, e.target.value)}
                  placeholder="Tulis jawaban berdasarkan informasi resmi..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onRefineWithAnswers(draft.pertanyaanKlarifikasi)}
              disabled={isGenerating}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2942] rounded-md hover:bg-[#163A5C] disabled:bg-slate-300 transition-colors"
            >
              {isGenerating ? 'Memperbarui Draf...' : 'Perbarui Draf dengan Jawaban'}
            </button>
          </div>
        </section>
      )}

      {/* Ringkasan Audit Kualitas Otomatis */}
      <section aria-label="Ringkasan pemeriksaan otomatis" className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-200 py-4 no-print">
        <div>
          <p className="text-xs text-slate-500">Dokumen Terbaca</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {draft.daftarDokumen.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Rujukan Kurang dari 2</p>
          <p
            className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
              quality.subditKurangRujukan.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {quality.subditKurangRujukan.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Perbedaan Dokumen</p>
          <p
            className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
              quality.konflikBelumDipilih > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {quality.konflikBelumDipilih} belum dipilih
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Kalimat Tanpa Rujukan / Normatif</p>
          <p
            className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
              quality.kalimatTanpaRujukan.length + quality.kalimatNormatif.length > 0
                ? 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            {quality.kalimatTanpaRujukan.length + quality.kalimatNormatif.length}
          </p>
        </div>
      </section>

      {/* BAGIAN A: Daftar Dokumen yang Dibaca */}
      <section id="bagian-a" aria-labelledby="heading-bagian-a" className="space-y-4">
        <div className="space-y-1">
          <h2 id="heading-bagian-a" className="text-lg font-bold text-[#0F2942]">
            A. Daftar Dokumen yang Dibaca
          </h2>
          <p className="text-xs text-slate-600">
            Seluruh rujukan yang digunakan dalam penyusunan draf narasi periode {draft.periode}.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-3 w-12">No</th>
                <th className="py-2.5 px-3">Subdit</th>
                <th className="py-2.5 px-3">Jenis</th>
                <th className="py-2.5 px-3">Nomor</th>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Perihal singkat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {draft.daftarDokumen.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-slate-500">
                    Tidak ada daftar dokumen yang terbaca.
                  </td>
                </tr>
              ) : (
                draft.daftarDokumen.map((doc, idx) => (
                  <tr key={`${doc.nomor}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">
                      {doc.no || idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{doc.subdit}</td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{doc.jenis}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                      {doc.nomor}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {doc.tanggal}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{doc.perihalSingkat}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN B: Narasi per Subdit */}
      <section id="bagian-b" aria-labelledby="heading-bagian-b" className="space-y-4">
        <div className="space-y-1">
          <h2 id="heading-bagian-b" className="text-lg font-bold text-[#0F2942]">
            B. Narasi per Subdit
          </h2>
          <p className="text-xs text-slate-600">
            Disusun berbasis aksi dan reaksi nyata (siapa melakukan apa, kapan, dan hasilnya apa) beserta rujukan dokumen.
          </p>
        </div>

        <div className="space-y-5">
          {draft.narasiPerSubdit.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-md p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{item.subdit}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {item.indikatorKinerja || 'Indikator Kinerja Bulanan'} ·{' '}
                      <span className="font-mono tabular-nums">
                        {item.jumlahRujukan} dokumen rujukan
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusLabel status={item.status} />
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : item.id)}
                      className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEditing ? 'Selesai Ubah' : 'Sunting Teks'}</span>
                    </button>
                  </div>
                </div>

                {/* Peringatan Aturan Wajib 3 & 6 */}
                {(item.dataDukungKurang || item.rujukanKurangDariDua) && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-950 space-y-1">
                    {item.dataDukungKurang && (
                      <p className="font-semibold">
                        ⚠️ DATA DUKUNG KURANG — Sebagian informasi tidak memiliki bukti tertulis pada dokumen yang diberikan.
                      </p>
                    )}
                    {item.rujukanKurangDariDua && (
                      <p className="font-semibold">
                        ⚠️ RUJUKAN KURANG DARI 2 — Baru tersedia {item.jumlahRujukan} dokumen rujukan. Minta dokumen pendukung tambahan dari {item.subdit}.
                      </p>
                    )}
                  </div>
                )}

                {/* Kontradiksi Dokumen (Aturan 5) */}
                {item.konflikList.length > 0 && (
                  <div className="p-4 bg-red-50/70 border border-red-200 rounded-md space-y-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-bold text-red-950">
                          Ditemukan Informasi Bertentangan Antar-Dokumen — Pilih Versi yang Dipakai
                        </p>
                        <p className="text-xs text-red-800">
                          Sesuai aturan, sistem tidak memilih sendiri. Tentukan versi mana yang akan digunakan pada draf final.
                        </p>
                      </div>
                    </div>

                    {item.konflikList.map((k) => (
                      <div key={k.id} className="bg-white border border-red-200 rounded p-3.5 space-y-3">
                        <p className="text-xs font-semibold text-slate-900">Topik: {k.topik}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 border border-slate-200 rounded bg-slate-50/60 space-y-1.5">
                            <p className="font-semibold text-slate-900">Versi A</p>
                            <p className="text-slate-800 leading-relaxed">{k.versiA.pernyataan}</p>
                            <p className="font-mono text-slate-600">{k.versiA.rujukan}</p>
                          </div>
                          <div className="p-3 border border-slate-200 rounded bg-slate-50/60 space-y-1.5">
                            <p className="font-semibold text-slate-900">Versi B</p>
                            <p className="text-slate-800 leading-relaxed">{k.versiB.pernyataan}</p>
                            <p className="font-mono text-slate-600">{k.versiB.rujukan}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1 no-print">
                          <span className="text-xs font-medium text-slate-700 mr-1">Pilihan Anda:</span>
                          {(
                            [
                              { val: 'A', label: 'Gunakan Versi A' },
                              { val: 'B', label: 'Gunakan Versi B' },
                              { val: 'keduanya', label: 'Tampilkan Keduanya' },
                            ] as const
                          ).map((opt) => {
                            const selected = k.pilihanPengguna === opt.val;
                            return (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => handleKonflikChoice(item.id, k.id, opt.val)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded border transition-colors ${
                                  selected
                                    ? 'bg-[#0F2942] text-white border-[#0F2942]'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Isi Terstruktur: Kendala, Tindak Lanjut, Status, Rekomendasi */}
                {isEditing ? (
                  <div className="space-y-3 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Kendala</label>
                      <textarea
                        rows={2}
                        value={item.kendala}
                        onChange={(e) => handleNarasiFieldChange(item.id, 'kendala', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tindak Lanjut</label>
                      <textarea
                        rows={2}
                        value={item.tindakLanjut}
                        onChange={(e) => handleNarasiFieldChange(item.id, 'tindakLanjut', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                        <select
                          value={item.status}
                          onChange={(e) => handleNarasiFieldChange(item.id, 'status', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          <option value="Selesai">Selesai</option>
                          <option value="Dalam Proses">Dalam Proses</option>
                          <option value="Belum Ada Tindak Lanjut">Belum Ada Tindak Lanjut</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Rekomendasi</label>
                        <input
                          type="text"
                          value={item.rekomendasi}
                          onChange={(e) => handleNarasiFieldChange(item.id, 'rekomendasi', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <dl className="space-y-3 text-sm leading-relaxed">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                      <dt className="sm:col-span-3 text-xs font-semibold text-slate-600 uppercase tracking-wide pt-0.5">
                        Kendala
                      </dt>
                      <dd className="sm:col-span-9 text-slate-900">{item.kendala}</dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 border-t border-slate-100 pt-2.5">
                      <dt className="sm:col-span-3 text-xs font-semibold text-slate-600 uppercase tracking-wide pt-0.5">
                        Tindak Lanjut
                      </dt>
                      <dd className="sm:col-span-9 text-slate-900">{item.tindakLanjut}</dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 border-t border-slate-100 pt-2.5">
                      <dt className="sm:col-span-3 text-xs font-semibold text-slate-600 uppercase tracking-wide pt-0.5">
                        Status
                      </dt>
                      <dd className="sm:col-span-9">
                        <StatusLabel status={item.status} />
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 border-t border-slate-100 pt-2.5">
                      <dt className="sm:col-span-3 text-xs font-semibold text-slate-600 uppercase tracking-wide pt-0.5">
                        Rekomendasi
                      </dt>
                      <dd className="sm:col-span-9 text-slate-900">{item.rekomendasi}</dd>
                    </div>
                  </dl>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* BAGIAN C: Pantauan Kendala */}
      <section id="bagian-c" aria-labelledby="heading-bagian-c" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="heading-bagian-c" className="text-lg font-bold text-[#0F2942]">
              C. Pantauan Kendala
            </h2>
            <p className="text-xs text-slate-600">
              Kendala ditandai "Ya" jika belum ada tindak lanjut atau berulang dari bulan sebelumnya.
            </p>
          </div>
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md no-print self-start">
            <button
              type="button"
              onClick={() => setPantauanFilter('semua')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                pantauanFilter === 'semua'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({draft.pantauanKendala.length})
            </button>
            <button
              type="button"
              onClick={() => setPantauanFilter('perhatian')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                pantauanFilter === 'perhatian'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Perlu Perhatian ({draft.pantauanKendala.filter((p) => p.perluPerhatian === 'Ya').length})
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-3">Subdit</th>
                <th className="py-2.5 px-3">Kendala</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Tindak lanjut terakhir (tanggal)</th>
                <th className="py-2.5 px-3">Perlu perhatian?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {filteredPantauan.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                    Tidak ada kendala yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredPantauan.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-medium text-slate-900">{p.subdit}</td>
                    <td className="py-2.5 px-3 text-slate-800">{p.kendala}</td>
                    <td className="py-2.5 px-3">
                      <StatusLabel status={p.status} />
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {p.tindakLanjutTerakhir || '-'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold ${
                          p.perluPerhatian === 'Ya' ? 'text-red-700' : 'text-slate-700'
                        }`}
                      >
                        {p.perluPerhatian}
                      </span>
                      {p.alasanPerhatian && (
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {p.alasanPerhatian}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN D: Data Dukung Kurang */}
      <section id="bagian-d" aria-labelledby="heading-bagian-d" className="space-y-4">
        <div className="space-y-1">
          <h2 id="heading-bagian-d" className="text-lg font-bold text-[#0F2942]">
            D. Data Dukung Kurang
          </h2>
          <p className="text-xs text-slate-600">
            Daftar dokumen resmi yang perlu dimintakan ke masing-masing subdit untuk melengkapi bukti narasi.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-3">Subdit</th>
                <th className="py-2.5 px-3">Dokumen yang perlu diminta</th>
                <th className="py-2.5 px-3">Alasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {draft.dataDukungKurang.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 px-4 text-center text-slate-600">
                    Seluruh narasi telah memiliki dokumen pendukung yang memadai.
                  </td>
                </tr>
              ) : (
                draft.dataDukungKurang.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{d.subdit}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{d.dokumenDiminta}</td>
                    <td className="py-2.5 px-3 text-slate-600">{d.alasan}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN E: Daftar Cek Akhir & Ekspor */}
      <section id="bagian-e" aria-labelledby="heading-bagian-e" className="space-y-4 pb-8">
        <div className="space-y-1">
          <h2 id="heading-bagian-e" className="text-lg font-bold text-[#0F2942]">
            E. Daftar Cek Akhir
          </h2>
          <p className="text-xs text-slate-600">
            Periksa dan centang seluruh butir verifikasi sebelum menyalin atau mengunduh draf laporan.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
          <div className="space-y-3">
            {(
              [
                {
                  key: 'semuaKalimatPunyaRujukan',
                  label: 'Semua kalimat fakta punya rujukan [Jenis surat, Nomor, Tanggal, Perihal singkat]',
                },
                {
                  key: 'tidakAdaFaktaLuarDokumen',
                  label: 'Tidak ada fakta, angka, tanggal, atau nama di luar dokumen yang diberikan',
                },
                {
                  key: 'minimalDuaRujukan',
                  label: 'Tiap narasi punya minimal 2 rujukan (atau sudah diberi tanda kekurangan)',
                },
                {
                  key: 'tidakAdaKalimatNormatif',
                  label: 'Tidak ada kalimat normatif tanpa aksi nyata (siapa, kapan, hasilnya apa)',
                },
                {
                  key: 'penggunaSudahMemeriksa',
                  label: 'Pengguna sudah memeriksa seluruh isi draf sebelum dikirim',
                },
              ] as Array<{ key: keyof ChecklistState; label: string }>
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 cursor-pointer text-sm text-slate-800 select-none"
              >
                <input
                  type="checkbox"
                  checked={draft.checklist[item.key]}
                  onChange={() => handleChecklistToggle(item.key)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0F2942] focus:ring-[#0F2942]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          {checklistWarning && !quality.checklistLengkap && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
              Catatan: Masih ada butir Daftar Cek Akhir yang belum dicentang. Pastikan Anda memeriksa seluruh butir di atas sebelum mengirim draf secara resmi.
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
            <span className="text-xs text-slate-600">
              {quality.checklistLengkap
                ? 'Semua butir daftar cek telah terverifikasi.'
                : 'Centang ke-5 butir di atas untuk verifikasi akhir.'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2942] rounded-md hover:bg-[#163A5C] transition-colors whitespace-nowrap"
              >
                {copiedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Teks Draf Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin Seluruh Draf</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh (.txt)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cetak / PDF</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
