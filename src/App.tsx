import { useEffect, useState } from 'react';
import { DocumentIntakeView } from './components/DocumentIntakeView';
import { DraftLoadingSkeleton, DraftViewerView } from './components/DraftViewerView';
import { HistoryView } from './components/HistoryView';
import { PantauanView } from './components/PantauanView';
import { Sidebar } from './components/Sidebar';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import {
  SAMPLE_DOCUMENTS,
  SAMPLE_PERIODE,
  SAMPLE_PREVIOUS_OBSTACLES,
} from './data/sampleDocs';
import type { KlarifikasiItem, NarrativeDraft, UploadedDoc } from './types/narrative';

const HISTORY_STORAGE_KEY = 'tu_ditsarana_draft_history_v1';

function loadHistory(): NarrativeDraft[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('input');
  const [periode, setPeriode] = useState('November 2026');
  const [previousObstacles, setPreviousObstacles] = useState('');
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [draft, setDraft] = useState<NarrativeDraft | null>(null);
  const [history, setHistory] = useState<NarrativeDraft[]>(() => loadHistory());
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedConfirmation, setSavedConfirmation] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  const handleLoadSample = () => {
    setPeriode(SAMPLE_PERIODE);
    setPreviousObstacles(SAMPLE_PREVIOUS_OBSTACLES);
    setDocuments(SAMPLE_DOCUMENTS);
    setErrorMessage(null);
  };

  const handleAddDocument = (doc: UploadedDoc) => {
    setDocuments((prev) => [...prev, doc]);
    setErrorMessage(null);
  };

  const handleRemoveDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleGenerate = async (clarificationAnswers?: KlarifikasiItem[]) => {
    if (documents.length === 0) {
      setErrorMessage('Mohon tambahkan minimal 1 dokumen sebelum menyusun draf narasi.');
      setActiveTab('input');
      return;
    }

    setErrorMessage(null);
    setIsGenerating(true);
    setActiveTab('draft');

    try {
      const response = await fetch('/api/generate-narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          periode,
          documents,
          previousObstacles,
          clarificationAnswers: clarificationAnswers?.map((q) => ({
            pertanyaan: q.pertanyaan,
            jawaban: q.jawaban || '',
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal menyusun draf narasi.');
      }

      setDraft(data.draft as NarrativeDraft);
      setSavedConfirmation(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi server.';
      setErrorMessage(msg);
      if (!draft) {
        setActiveTab('input');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToHistory = (draftToSave: NarrativeDraft) => {
    setHistory((prev) => {
      const existsIdx = prev.findIndex((h) => h.id === draftToSave.id);
      if (existsIdx >= 0) {
        const next = [...prev];
        next[existsIdx] = draftToSave;
        return next;
      }
      return [draftToSave, ...prev];
    });
    setSavedConfirmation(true);
    setTimeout(() => setSavedConfirmation(false), 3000);
  };

  const handleUseAsPreviousMonth = (item: NarrativeDraft) => {
    const lines = item.pantauanKendala.map(
      (p, i) =>
        `${i + 1}. ${p.subdit}: ${p.kendala} (Status ${item.periode}: ${p.status})`
    );
    setPreviousObstacles(
      `Data Kendala Bulan Sebelumnya (${item.periode}):\n${lines.join('\n')}`
    );
    setActiveTab('input');
  };

  const handleImportLatestFromHistory = () => {
    if (history.length > 0) {
      handleUseAsPreviousMonth(history[0]);
    }
  };

  const handleJumpToSection = (sectionId: string) => {
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const topBarPrimaryAction = () => {
    if (activeTab === 'input') {
      handleGenerate();
    } else if (activeTab === 'draft' && draft) {
      handleSaveToHistory(draft);
    } else {
      setActiveTab('input');
    }
  };

  const topBarPrimaryLabel =
    activeTab === 'input'
      ? isGenerating
        ? 'Menyusun...'
        : 'Susun Draf Narasi'
      : activeTab === 'draft' && draft
      ? savedConfirmation
        ? 'Draf Tersimpan'
        : 'Simpan Draf'
      : 'Input Dokumen';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        periode={periode}
        documents={documents}
        draft={draft}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onJumpToSection={handleJumpToSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onPrimaryAction={topBarPrimaryAction}
          primaryActionLabel={topBarPrimaryLabel}
          primaryActionDisabled={activeTab === 'input' && (isGenerating || documents.length === 0)}
          hasDraft={Boolean(draft)}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1">
          {activeTab === 'input' && (
            <DocumentIntakeView
              periode={periode}
              onChangePeriode={setPeriode}
              previousObstacles={previousObstacles}
              onChangePreviousObstacles={setPreviousObstacles}
              documents={documents}
              onAddDocument={handleAddDocument}
              onRemoveDocument={handleRemoveDocument}
              onLoadSample={handleLoadSample}
              onClearDocuments={() => setDocuments([])}
              onGenerate={() => handleGenerate()}
              isGenerating={isGenerating}
              errorMessage={errorMessage}
              hasSavedHistory={history.length > 0}
              onImportPreviousFromHistory={handleImportLatestFromHistory}
            />
          )}

          {activeTab === 'draft' && (
            <>
              {isGenerating ? (
                <DraftLoadingSkeleton />
              ) : draft ? (
                <DraftViewerView
                  draft={draft}
                  onUpdateDraft={setDraft}
                  onRefineWithAnswers={(answers) => handleGenerate(answers)}
                  isGenerating={isGenerating}
                  onSaveToHistory={handleSaveToHistory}
                  savedConfirmation={savedConfirmation}
                />
              ) : null}
            </>
          )}

          {activeTab === 'pantauan' && draft && <PantauanView draft={draft} />}

          {activeTab === 'riwayat' && (
            <HistoryView
              history={history}
              onOpenDraft={(selected) => {
                setDraft(selected);
                setActiveTab('draft');
              }}
              onUseAsPreviousMonth={handleUseAsPreviousMonth}
              onDeleteDraft={(id) =>
                setHistory((prev) => prev.filter((item) => item.id !== id))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
