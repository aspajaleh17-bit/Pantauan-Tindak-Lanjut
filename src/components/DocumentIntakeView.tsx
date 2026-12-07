import { useRef, useState } from 'react';
import {
  AlertTriangle,
  FilePlus2,
  FileText,
  FolderInput,
  History,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { UploadedDoc } from '../types/narrative';
import { redactSensitiveData, scanSensitiveData } from '../utils/narrativeRules';

interface DocumentIntakeViewProps {
  periode: string;
  onChangePeriode: (value: string) => void;
  previousObstacles: string;
  onChangePreviousObstacles: (value: string) => void;
  documents: UploadedDoc[];
  onAddDocument: (doc: UploadedDoc) => void;
  onRemoveDocument: (id: string) => void;
  onLoadSample: () => void;
  onClearDocuments: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
  errorMessage: string | null;
  hasSavedHistory: boolean;
  onImportPreviousFromHistory: () => void;
}

const SUBDIT_OPTIONS = [
  'Baca otomatis dari dokumen',
  'Subdit Rekayasa dan Peningkatan Sarana',
  'Subdit Kelaikan dan Sertifikasi Sarana',
  'Subdit Pengawasan dan Pengendalian Sarana',
  'Subdit Perawatan dan Pengoperasian Sarana',
  'Sub Bagian Tata Usaha',
];

const JENIS_OPTIONS = [
  'Baca otomatis dari dokumen',
  'Surat Dinas',
  'Nota Dinas',
  'Lembar Disposisi',
  'Notulen Rapat',
  'Laporan Bulanan',
  'Berita Acara',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Gagal membaca berkas ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function DocumentIntakeView({
  periode,
  onChangePeriode,
  previousObstacles,
  onChangePreviousObstacles,
  documents,
  onAddDocument,
  onRemoveDocument,
  onLoadSample,
  onClearDocuments,
  onGenerate,
  isGenerating,
  errorMessage,
  hasSavedHistory,
  onImportPreviousFromHistory,
}: DocumentIntakeViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [docTitle, setDocTitle] = useState('');
  const [subditHint, setSubditHint] = useState('Baca otomatis dari dokumen');
  const [jenisHint, setJenisHint] = useState('Baca otomatis dari dokumen');
  const [rawText, setRawText] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const piiScan = scanSensitiveData(rawText);
  const prevPiiScan = scanSensitiveData(previousObstacles);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFileError(null);
    setIsReadingFile(true);

    try {
      for (const file of Array.from(files)) {
        const lowerName = file.name.toLowerCase();

        if (lowerName.endsWith('.txt') || lowerName.endsWith('.csv') || lowerName.endsWith('.md')) {
          const text = await file.text();
          onAddDocument({
            id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            inputType: 'file',
            mimeType: 'text/plain',
            textContent: text,
            subditHint: subditHint === 'Baca otomatis dari dokumen' ? undefined : subditHint,
            jenisHint: jenisHint === 'Baca otomatis dari dokumen' ? undefined : jenisHint,
            addedAt: new Date().toISOString(),
          });
        } else if (lowerName.endsWith('.docx')) {
          const base64Data = await fileToBase64(file);
          const resp = await fetch('/api/extract-docx', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ base64Data }),
          });
          const data = await resp.json();
          if (!resp.ok) {
            throw new Error(data.error || `Gagal membaca ${file.name}`);
          }
          onAddDocument({
            id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            inputType: 'file',
            mimeType: 'text/plain',
            textContent: data.text,
            subditHint: subditHint === 'Baca otomatis dari dokumen' ? undefined : subditHint,
            jenisHint: jenisHint === 'Baca otomatis dari dokumen' ? undefined : jenisHint,
            addedAt: new Date().toISOString(),
          });
        } else if (
          lowerName.endsWith('.pdf') ||
          lowerName.endsWith('.png') ||
          lowerName.endsWith('.jpg') ||
          lowerName.endsWith('.jpeg') ||
          lowerName.endsWith('.webp')
        ) {
          const base64Data = await fileToBase64(file);
          const mimeType =
            file.type ||
            (lowerName.endsWith('.pdf')
              ? 'application/pdf'
              : lowerName.endsWith('.png')
              ? 'image/png'
              : 'image/jpeg');
          onAddDocument({
            id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            inputType: 'file',
            mimeType,
            base64Data,
            subditHint: subditHint === 'Baca otomatis dari dokumen' ? undefined : subditHint,
            jenisHint: jenisHint === 'Baca otomatis dari dokumen' ? undefined : jenisHint,
            addedAt: new Date().toISOString(),
          });
        } else {
          setFileError(
            `Format berkas "${file.name}" belum didukung. Gunakan PDF, Word (.docx), Teks (.txt), atau gambar pindaian (JPG/PNG).`
          );
        }
      }
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Gagal membaca berkas yang dipilih.');
    } finally {
      setIsReadingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddManualText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;

    const cleanTitle =
      docTitle.trim() || `Dokumen Tempelan #${documents.length + 1}`;
    onAddDocument({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanTitle,
      inputType: 'text',
      mimeType: 'text/plain',
      textContent: rawText.trim(),
      subditHint: subditHint === 'Baca otomatis dari dokumen' ? undefined : subditHint,
      jenisHint: jenisHint === 'Baca otomatis dari dokumen' ? undefined : jenisHint,
      addedAt: new Date().toISOString(),
    });
    setDocTitle('');
    setRawText('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-10">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight text-balance">
            Penyusunan Draf Narasi Capaian Kinerja
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
            Unggah surat dinas, nota dinas, disposisi, notulen rapat, atau laporan bulanan untuk menyusun draf kendala dan tindak lanjut berbasis bukti tertulis.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="px-3.5 py-2 text-xs font-semibold text-[#0F2942] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <FolderInput className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Muat Contoh Dokumen</span>
          </button>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3 text-sm text-red-900"
        >
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Proses penyusunan belum dapat dilanjutkan</p>
            <p className="text-red-800 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Langkah 1: Periode & Kendala Bulan Sebelumnya */}
      <section aria-labelledby="heading-periode" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-1">
          <h2 id="heading-periode" className="text-base font-semibold text-slate-900">
            01. Periode & Riwayat Bulan Lalu
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tentukan bulan laporan agar sistem dapat menandai kendala yang berulang dari bulan sebelumnya.
          </p>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-md p-5 space-y-4">
          <div>
            <label htmlFor="periode-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Periode Laporan Bulanan
            </label>
            <input
              id="periode-input"
              type="text"
              value={periode}
              onChange={(e) => onChangePeriode(e.target.value)}
              placeholder="Contoh: November 2026"
              className="w-full sm:max-w-xs px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="prev-obstacles" className="block text-xs font-semibold text-slate-700">
                Daftar Kendala Bulan Sebelumnya (Opsional)
              </label>
              {hasSavedHistory && (
                <button
                  type="button"
                  onClick={onImportPreviousFromHistory}
                  className="text-xs font-medium text-sky-700 hover:text-sky-900 underline underline-offset-2 flex items-center gap-1"
                >
                  <History className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ambil dari riwayat tersimpan</span>
                </button>
              )}
            </div>
            <textarea
              id="prev-obstacles"
              rows={3}
              value={previousObstacles}
              onChange={(e) => onChangePreviousObstacles(e.target.value)}
              placeholder="Tempel ringkasan kendala bulan lalu (jika ada) agar kendala yang belum selesai otomatis ditandai Perlu Perhatian."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942] focus:ring-1 focus:ring-[#0F2942]"
            />
            {prevPiiScan.hasSensitive && (
              <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-md flex items-center justify-between gap-3 text-xs text-amber-900">
                <span>
                  Terdeteksi data pribadi/rahasia ({prevPiiScan.findings.map((f) => f.type).join(', ')}). Jangan masukkan kata sandi, OTP, atau NIK.
                </span>
                <button
                  type="button"
                  onClick={() => onChangePreviousObstacles(redactSensitiveData(previousObstacles))}
                  className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold rounded whitespace-nowrap shrink-0"
                >
                  Sensor Otomatis
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Langkah 2: Unggah atau Tempel Dokumen */}
      <section aria-labelledby="heading-upload" className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-slate-200 pt-8">
        <div className="lg:col-span-4 space-y-1">
          <h2 id="heading-upload" className="text-base font-semibold text-slate-900">
            02. Tambah Dokumen Sumber
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Unggah berkas PDF, Word (.docx), pindaian surat (JPG/PNG), teks (.txt), atau tempel langsung isi surat dinas. Minimal 2 dokumen per subdit disarankan.
          </p>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="subdit-hint" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subdit (Petunjuk Opsional)
                </label>
                <select
                  id="subdit-hint"
                  value={subditHint}
                  onChange={(e) => setSubditHint(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942]"
                >
                  {SUBDIT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="jenis-hint" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jenis Dokumen (Petunjuk Opsional)
                </label>
                <select
                  id="jenis-hint"
                  value={jenisHint}
                  onChange={(e) => setJenisHint(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942]"
                >
                  {JENIS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border border-dashed border-slate-300 rounded-md p-5 bg-slate-50/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Unggah Berkas Surat / Laporan
                </p>
                <p className="text-xs text-slate-600">
                  Mendukung PDF, Word (.docx), Teks (.txt/.csv), dan foto pindaian surat (PNG/JPG).
                </p>
              </div>
              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  id="file-upload-input"
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.csv,.md,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isReadingFile}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isReadingFile ? 'Membaca berkas...' : 'Pilih Berkas'}</span>
                </button>
              </div>
            </div>

            {fileError && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {fileError}
              </div>
            )}

            <form onSubmit={handleAddManualText} className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="doc-title-input" className="text-xs font-semibold text-slate-700">
                  Atau Tempel Isi Teks Dokumen Secara Langsung
                </label>
              </div>
              <input
                id="doc-title-input"
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Nama berkas / perihal singkat (contoh: Nota Dinas Verifikasi Bogie)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942]"
              />
              <textarea
                id="doc-text-input"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Salin dan tempel isi surat dinas, nota dinas, disposisi, atau notulen rapat di sini..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-[#0F2942]"
              />

              {piiScan.hasSensitive && (
                <div
                  role="alert"
                  className="p-3 bg-amber-50 border border-amber-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900"
                >
                  <div>
                    <span className="font-semibold">Peringatan Data Pribadi: </span>
                    Terdeteksi {piiScan.findings.map((f) => f.type).join(', ')}. Jangan sertakan kata sandi, kode OTP, atau NIK.
                  </div>
                  <button
                    type="button"
                    onClick={() => setRawText(redactSensitiveData(rawText))}
                    className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold rounded whitespace-nowrap shrink-0"
                  >
                    Sensor Data Pribadi
                  </button>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!rawText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-800 rounded-md hover:bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambahkan ke Daftar Dokumen</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Langkah 3: Daftar Dokumen Siap Diproses */}
      <section aria-labelledby="heading-list" className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-slate-200 pt-8">
        <div className="lg:col-span-4 space-y-1">
          <h2 id="heading-list" className="text-base font-semibold text-slate-900">
            03. Daftar Dokumen Terkumpul
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Periksa kembali dokumen yang akan dibaca asisten sebelum menyusun draf narasi capaian kinerja.
          </p>
        </div>

        <div className="lg:col-span-8">
          {documents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-md p-8 text-center space-y-3">
              <FilePlus2 className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Belum ada dokumen yang ditambahkan
                </p>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Unggah berkas surat/laporan di atas atau muat contoh 5 dokumen resmi Direktorat Sarana Perkeretaapian untuk melihat cara kerja asisten.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2 text-xs font-semibold text-[#0F2942] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                >
                  Muat Contoh Dokumen
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
                <span className="text-xs font-semibold text-slate-700 font-mono tabular-nums">
                  {documents.length} Dokumen Siap Dianalisis
                </span>
                <button
                  type="button"
                  onClick={onClearDocuments}
                  className="text-xs font-medium text-red-700 hover:text-red-900 transition-colors"
                >
                  Kosongkan Daftar
                </button>
              </div>

              <ul className="divide-y divide-slate-200" data-testid="document-list">
                {documents.map((doc, idx) => {
                  const isExpanded = expandedDocId === doc.id;
                  return (
                    <li key={doc.id} className="px-4 py-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono tabular-nums text-slate-500">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            <FileText className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {doc.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pl-6">
                            <span>{doc.jenisHint || 'Jenis dibaca otomatis'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{doc.subditHint || 'Subdit dibaca otomatis'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {doc.textContent ? `${doc.textContent.length} karakter` : doc.mimeType}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {doc.textContent && (
                            <button
                              type="button"
                              onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-200 rounded hover:bg-slate-50"
                            >
                              {isExpanded ? 'Tutup isi' : 'Lihat isi'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveDocument(doc.id)}
                            aria-label={`Hapus dokumen ${doc.name}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && doc.textContent && (
                        <pre className="ml-6 p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto">
                          {doc.textContent}
                        </pre>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="px-4 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>Semua fakta akan dirujuk langsung ke dokumen di atas tanpa tambahan asumsi.</span>
                </div>
                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={isGenerating || documents.length === 0}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2942] rounded-md hover:bg-[#163A5C] disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  {isGenerating ? 'Menyusun Draf Narasi...' : 'Susun Draf Narasi'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
