import { FileText, ShieldAlert, X } from 'lucide-react';
import type { NarrativeDraft, UploadedDoc } from '../types/narrative';
import type { WorkspaceTab } from './TopBar';

interface SidebarProps {
  periode: string;
  documents: UploadedDoc[];
  draft: NarrativeDraft | null;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onJumpToSection: (sectionId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  periode,
  documents,
  draft,
  activeTab,
  onSelectTab,
  onJumpToSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sectionLinks = [
    { id: 'bagian-a', label: 'A. Daftar Dokumen' },
    { id: 'bagian-b', label: 'B. Narasi per Subdit' },
    { id: 'bagian-c', label: 'C. Pantauan Kendala' },
    { id: 'bagian-d', label: 'D. Data Dukung Kurang' },
    { id: 'bagian-e', label: 'E. Daftar Cek Akhir' },
  ];

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px]">
      <div className="px-5 py-5 border-b border-slate-200 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-[#0F2942]"
            >
              <rect x="3" y="4" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
              <path d="M3 12H21" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 18L6 21M16 18L18 21" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="7.5" cy="15" r="1" fill="currentColor" />
              <circle cx="16.5" cy="15" r="1" fill="currentColor" />
            </svg>
            <span className="font-display text-sm font-bold text-[#0F2942] leading-tight">
              Direktorat Sarana Perkeretaapian
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Sub Bagian Tata Usaha · Penyusun Draf Capaian Kinerja
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup panel samping"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-slate-200 space-y-2 text-xs">
        <div className="flex items-center justify-between text-slate-600">
          <span>Periode Laporan</span>
          <span className="font-medium text-slate-900">{periode || 'Belum diisi'}</span>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>Dokumen Masuk</span>
          <span className="font-mono tabular-nums font-medium text-slate-900">
            {documents.length} berkas
          </span>
        </div>
        {draft && (
          <div className="flex items-center justify-between text-slate-600">
            <span>Subdit Teranalisis</span>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {draft.narasiPerSubdit.length} unit
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        <div className="md:hidden space-y-1">
          <p className="px-2 text-xs font-semibold text-slate-500 mb-1.5">Menu Utama</p>
          {(
            [
              { id: 'input', label: 'Input Dokumen', disabled: false },
              { id: 'draft', label: 'Hasil Draf', disabled: !draft },
              { id: 'pantauan', label: 'Pantauan Kendala', disabled: !draft },
              { id: 'riwayat', label: 'Riwayat', disabled: false },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full text-left px-2.5 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-slate-100 text-[#0F2942]'
                  : item.disabled
                  ? 'text-slate-300 cursor-not-allowed'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {draft && (
          <div>
            <p className="px-2 text-xs font-semibold text-slate-500 mb-2">Urutan Format Draf</p>
            <ul className="space-y-1">
              {sectionLinks.map((sec) => (
                <li key={sec.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('draft');
                      onJumpToSection(sec.id);
                      onCloseMobile();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:text-[#0F2942] hover:bg-slate-100 transition-colors flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{sec.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-slate-200 pt-4 px-2 space-y-2.5">
          <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
            <span>Prinsip Penyusunan</span>
          </p>
          <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <li>1. Hanya berdasarkan isi dokumen resmi yang diunggah.</li>
            <li>2. Setiap kalimat fakta wajib punya rujukan [Jenis, Nomor, Tanggal, Perihal].</li>
            <li>3. Minimal 2 dokumen rujukan per narasi subdit.</li>
            <li>4. Dilarang memasukkan kata sandi, OTP, atau data pribadi.</li>
            <li>5. Seluruh hasil berupa DRAF untuk diperiksa sebelum dikirim.</li>
          </ul>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen shrink-0 no-print">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
