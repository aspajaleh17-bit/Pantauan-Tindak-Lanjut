import { useState } from 'react';
import { Search } from 'lucide-react';
import type { NarrativeDraft, StatusTindakLanjut } from '../types/narrative';
import { buildPantauanSummary } from '../utils/narrativeRules';
import { StatusLabel } from './StatusLabel';

interface PantauanViewProps {
  draft: NarrativeDraft;
}

export function PantauanView({ draft }: PantauanViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StatusTindakLanjut>('Semua');
  const [onlyAttention, setOnlyAttention] = useState(false);

  const summary = buildPantauanSummary(draft.pantauanKendala);

  const filtered = draft.pantauanKendala.filter((item) => {
    if (statusFilter !== 'Semua' && item.status !== statusFilter) return false;
    if (onlyAttention && item.perluPerhatian !== 'Ya') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.subdit.toLowerCase().includes(q) ||
        item.kendala.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-[#0F2942] tracking-tight">
          Pantauan Tindak Lanjut Kendala
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Periode: {draft.periode} · Pemantauan kendala lintas subdit hingga seluruh tindak lanjut selesai.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-4 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">Total Kendala</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.total}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Perlu Perhatian</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {summary.perluPerhatian}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Belum Ada Tindak Lanjut</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {summary.belumAdaTindakLanjut}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Dalam Proses</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {summary.dalamProses}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Selesai</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {summary.selesai}
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari subdit atau uraian kendala..."
            aria-label="Cari kendala atau subdit"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2942]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
            {(['Semua', 'Belum Ada Tindak Lanjut', 'Dalam Proses', 'Selesai'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => setOnlyAttention(!onlyAttention)}
            aria-pressed={onlyAttention}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
              onlyAttention
                ? 'bg-red-50 text-red-800 border-red-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Hanya Perlu Perhatian (Ya)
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
              <th className="py-2.5 px-3">Tindak lanjut terakhir</th>
              <th className="py-2.5 px-3">Perlu perhatian?</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                  Tidak ada kendala yang sesuai dengan kriteria pencarian atau filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-medium text-slate-900">{item.subdit}</td>
                  <td className="py-3 px-3 text-slate-800">{item.kendala}</td>
                  <td className="py-3 px-3">
                    <StatusLabel status={item.status} />
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {item.tindakLanjutTerakhir || '-'}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold ${
                        item.perluPerhatian === 'Ya' ? 'text-red-700' : 'text-slate-700'
                      }`}
                    >
                      {item.perluPerhatian}
                    </span>
                    {item.alasanPerhatian && (
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {item.alasanPerhatian}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
