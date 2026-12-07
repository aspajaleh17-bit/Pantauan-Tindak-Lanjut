import { Calendar, FolderOpen, History, Trash2 } from 'lucide-react';
import type { NarrativeDraft } from '../types/narrative';

interface HistoryViewProps {
  history: NarrativeDraft[];
  onOpenDraft: (draft: NarrativeDraft) => void;
  onUseAsPreviousMonth: (draft: NarrativeDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export function HistoryView({
  history,
  onOpenDraft,
  onUseAsPreviousMonth,
  onDeleteDraft,
}: HistoryViewProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-[#0F2942] tracking-tight">
          Riwayat Draf Bulanan
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Draf disimpan secara lokal di peramban ini. Anda dapat membuka kembali draf atau memakai daftar kendalanya sebagai acuan bulan sebelumnya.
        </p>
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center space-y-2">
          <History className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-900">Belum ada draf yang disimpan</p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Setelah menyusun draf narasi dari halaman Input Dokumen, klik tombol "Simpan Draf" pada hasil draf agar tercatat di riwayat bulanan.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-md">
          {history.map((item) => {
            const needAttention = item.pantauanKendala.filter(
              (p) => p.perluPerhatian === 'Ya'
            ).length;
            return (
              <li
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    <span className="text-base font-bold text-slate-900">{item.periode}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-mono tabular-nums">
                      {item.daftarDokumen.length} dokumen
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {item.narasiPerSubdit.length} subdit
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {needAttention} kendala perlu perhatian
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDraft(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2942] rounded-md hover:bg-[#163A5C] whitespace-nowrap"
                  >
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buka Draf</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseAsPreviousMonth(item)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                  >
                    Jadikan Acuan Bulan Lalu
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(item.id)}
                    aria-label={`Hapus riwayat draf ${item.periode}`}
                    className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
