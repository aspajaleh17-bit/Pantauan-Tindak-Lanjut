import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { StatusTindakLanjut } from '../types/narrative';

interface StatusLabelProps {
  status: StatusTindakLanjut;
}

export function StatusLabel({ status }: StatusLabelProps) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Selesai</span>
      </span>
    );
  }

  if (status === 'Dalam Proses') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Dalam Proses</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Belum Ada Tindak Lanjut</span>
    </span>
  );
}
