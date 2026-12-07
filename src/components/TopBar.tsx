import { Menu } from 'lucide-react';

export type WorkspaceTab = 'input' | 'draft' | 'pantauan' | 'riwayat';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  primaryActionDisabled?: boolean;
  hasDraft: boolean;
  onToggleMobileMenu: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onPrimaryAction,
  primaryActionLabel,
  primaryActionDisabled = false,
  hasDraft,
  onToggleMobileMenu,
}: TopBarProps) {
  const navItems: Array<{ id: WorkspaceTab; label: string; disabled?: boolean }> = [
    { id: 'input', label: 'Input Dokumen' },
    { id: 'draft', label: 'Hasil Draf', disabled: !hasDraft },
    { id: 'pantauan', label: 'Pantauan Kendala', disabled: !hasDraft },
    { id: 'riwayat', label: 'Riwayat' },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Buka panel informasi"
          className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-700"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <span className="font-display text-base font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 truncate">
          Subbag TU · Dit. Sarana
        </span>
      </div>

      <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              disabled={item.disabled}
              aria-current={isActive ? 'page' : undefined}
              className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 ${
                isActive
                  ? 'border-[#0F2942] text-[#0F2942]'
                  : item.disabled
                  ? 'border-transparent text-slate-300 cursor-not-allowed'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={primaryActionDisabled}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2942] rounded-md hover:bg-[#163A5C] disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
        >
          {primaryActionLabel}
        </button>
      </div>
    </header>
  );
}
