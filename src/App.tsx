import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileSpreadsheet,
  FolderArchive,
  GraduationCap,
  Loader2,
  Magnet,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { CertificatePreviewCanvas } from './components/CertificatePreviewCanvas';
import { FieldInspector } from './components/FieldInspector';
import { MonthlyPresetsModal } from './components/MonthlyPresetsModal';
import { SignatureCropModal } from './components/SignatureCropModal';
import { SignatureUploader } from './components/SignatureUploader';
import { TemplateUploadCard } from './components/TemplateUploadCard';
import { TutorialSection } from './components/TutorialSection';
import { cloneAllDefaultLayouts, cloneDefaultLayout } from './defaults';
import type {
  CertificateMode,
  FieldConfig,
  MonthlyPreset,
  StoredSignature,
  StoredTemplate,
  TemplateSlot,
  UnderstandingDetails,
} from './types';
import {
  formatTodayLabel,
  parseTrialEntries,
  parseUnderstandingNames,
  sanitizeFileName,
} from './utils/parser';
import {
  generateBatchZip,
  generateCertificatePdf,
  renderTemplateToPreview,
  triggerDownload,
  type BatchCertificateJob,
  type RenderedTemplatePreview,
} from './utils/pdfEngine';
import {
  deleteSignature,
  deleteTemplate,
  loadAllTemplates,
  loadLayouts,
  loadMonthlyPresets,
  loadSignature,
  saveLayouts,
  saveMonthlyPresets,
  saveSignature,
  saveTemplate,
} from './utils/storage';

const LS_FORM_KEY = 'gsa-cert-studio:form:v1';

interface SavedFormState {
  mode: CertificateMode;
  trialDate: string;
  trialInput: string;
  understandingDetails: UnderstandingDetails;
  understandingNamesInput: string;
  groupByFolder: boolean;
}

function loadSavedForm(): SavedFormState {
  const today = formatTodayLabel();
  const fallback: SavedFormState = {
    mode: 'product-trials',
    trialDate: today,
    trialInput: '',
    understandingDetails: {
      participatedIn: '',
      collegeOrVenue: '',
      initiativeName: '',
      date: today,
    },
    understandingNamesInput: '',
    groupByFolder: true,
  };
  try {
    const raw = localStorage.getItem(LS_FORM_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedFormState>;
    return {
      ...fallback,
      ...parsed,
      understandingDetails: {
        ...fallback.understandingDetails,
        ...(parsed.understandingDetails ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

function formatDateFromPicker(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function App() {
  const initialForm = useMemo(() => loadSavedForm(), []);

  // Mode & UI state
  const [mode, setMode] = useState<CertificateMode>(initialForm.mode);
  const [activeView, setActiveView] = useState<'studio' | 'tutorial'>('studio');
  const [trialPreviewSlot, setTrialPreviewSlot] = useState<
    'trial-participant' | 'trial-winner'
  >('trial-participant');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>('name');
  const [showGuides, setShowGuides] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [presetsOpen, setPresetsOpen] = useState(false);

  // Pending signature crop modal state
  const [cropModalState, setCropModalState] = useState<{
    open: boolean;
    fileName: string;
    dataUrl: string | null;
    isTempObjectUrl: boolean;
  }>({ open: false, fileName: '', dataUrl: null, isTempObjectUrl: false });

  // Persistent templates, signature, layouts & presets
  const [templates, setTemplates] = useState<
    Partial<Record<TemplateSlot, StoredTemplate>>
  >({});
  const [previews, setPreviews] = useState<
    Partial<Record<TemplateSlot, RenderedTemplatePreview>>
  >({});
  const [signature, setSignature] = useState<StoredSignature | undefined>(undefined);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [layouts, setLayouts] = useState<Record<TemplateSlot, FieldConfig[]>>(() =>
    cloneAllDefaultLayouts()
  );
  const [presets, setPresets] = useState<MonthlyPreset[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Product Trials inputs
  const [trialDate, setTrialDate] = useState(initialForm.trialDate);
  const [trialInput, setTrialInput] = useState(initialForm.trialInput);
  const [groupByFolder, setGroupByFolder] = useState(initialForm.groupByFolder);
  const [trialPreviewIdx, setTrialPreviewIdx] = useState(0);

  // Product Understanding inputs
  const [understandingDetails, setUnderstandingDetails] =
    useState<UnderstandingDetails>(initialForm.understandingDetails);
  const [understandingNamesInput, setUnderstandingNamesInput] = useState(
    initialForm.understandingNamesInput
  );
  const [understandingPreviewIdx, setUnderstandingPreviewIdx] = useState(0);

  // Export progress & toast
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{
    done: number;
    total: number;
    current: string;
  } | null>(null);
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'err' } | null>(
    null
  );

  const trialCsvRef = useRef<HTMLInputElement>(null);
  const understandingCsvRef = useRef<HTMLInputElement>(null);
  const trialDatePickerRef = useRef<HTMLInputElement>(null);
  const understandingDatePickerRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  // Hydrate persisted IndexedDB state on startup
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storedTpls, storedSig, storedLayouts, storedPresets] =
          await Promise.all([
            loadAllTemplates(),
            loadSignature(),
            loadLayouts(),
            loadMonthlyPresets(),
          ]);

        if (!active) return;

        setTemplates(storedTpls);
        if (storedSig) setSignature(storedSig);
        if (storedLayouts) {
          // Merge defaults for any missing slots
          setLayouts({
            ...cloneAllDefaultLayouts(),
            ...storedLayouts,
          });
        }
        setPresets(storedPresets);

        // Render previews for any loaded templates
        const slots = Object.keys(storedTpls) as TemplateSlot[];
        for (const slot of slots) {
          const tpl = storedTpls[slot];
          if (!tpl) continue;
          try {
            const rendered = await renderTemplateToPreview(tpl);
            if (active) {
              setPreviews((prev) => ({ ...prev, [slot]: rendered }));
            }
          } catch (err) {
            console.error(`Failed rendering cached template ${slot}:`, err);
          }
        }
      } catch (err) {
        console.error('Failed loading stored workspace:', err);
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Convert signature bytes to Data URL for preview
  useEffect(() => {
    if (!signature) {
      setSignatureDataUrl(null);
      return;
    }
    const blob = new Blob([signature.bytes.slice(0)], { type: signature.mimeType });
    const url = URL.createObjectURL(blob);
    setSignatureDataUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [signature]);

  // Persist form inputs to localStorage
  useEffect(() => {
    const payload: SavedFormState = {
      mode,
      trialDate,
      trialInput,
      understandingDetails,
      understandingNamesInput,
      groupByFolder,
    };
    try {
      localStorage.setItem(LS_FORM_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota
    }
  }, [
    mode,
    trialDate,
    trialInput,
    understandingDetails,
    understandingNamesInput,
    groupByFolder,
  ]);

  // Persist layouts to IndexedDB after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveLayouts(layouts).catch(console.error);
  }, [layouts, hydrated]);

  // Parsed rosters
  const trialParsed = useMemo(() => parseTrialEntries(trialInput), [trialInput]);
  const winnerEntries = useMemo(
    () => trialParsed.entries.filter((e) => e.role === 'W'),
    [trialParsed.entries]
  );
  const participantEntries = useMemo(
    () => trialParsed.entries.filter((e) => e.role === 'P'),
    [trialParsed.entries]
  );
  const understandingNames = useMemo(
    () => parseUnderstandingNames(understandingNamesInput),
    [understandingNamesInput]
  );

  // Active slot & preview data
  const activeSlot: TemplateSlot =
    mode === 'product-trials' ? trialPreviewSlot : 'understanding';
  const activeTemplate = templates[activeSlot];
  const activePreview = previews[activeSlot] ?? null;
  const activeFields = layouts[activeSlot];

  // Entries matching the active preview slot (for cycling prev/next)
  const previewListForTrials = useMemo(() => {
    if (trialPreviewSlot === 'trial-winner') return winnerEntries;
    return participantEntries;
  }, [trialPreviewSlot, winnerEntries, participantEntries]);

  useEffect(() => {
    setTrialPreviewIdx(0);
  }, [trialPreviewSlot, previewListForTrials.length]);

  useEffect(() => {
    setUnderstandingPreviewIdx(0);
  }, [understandingNames.length]);

  const currentPreviewValues = useMemo((): Record<string, string> => {
    if (mode === 'product-trials') {
      const entry = previewListForTrials[trialPreviewIdx];
      return {
        name:
          entry?.name ??
          (trialPreviewSlot === 'trial-winner' ? 'Kumar' : 'Suresh'),
        date: trialDate || formatTodayLabel(),
      };
    }

    const name = understandingNames[understandingPreviewIdx] ?? 'Ananya Sharma';
    return {
      name,
      participatedIn:
        understandingDetails.participatedIn || 'Gemini Campus Workshop',
      collegeOrVenue:
        understandingDetails.collegeOrVenue || 'Your College Name',
      date: understandingDetails.date || formatTodayLabel(),
      initiativeName:
        understandingDetails.initiativeName || 'Product Understanding',
    };
  }, [
    mode,
    previewListForTrials,
    trialPreviewIdx,
    trialPreviewSlot,
    trialDate,
    understandingNames,
    understandingPreviewIdx,
    understandingDetails,
  ]);

  // Upload handlers
  const handleUploadTemplate = async (slot: TemplateSlot, file: File) => {
    try {
      const bytes = await file.arrayBuffer();
      const mimeType =
        file.type ||
        (file.name.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : file.name.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg');

      const stored: StoredTemplate = {
        slot,
        fileName: file.name,
        mimeType,
        bytes,
        uploadedAt: Date.now(),
      };

      const rendered = await renderTemplateToPreview(stored);
      await saveTemplate(stored);

      setTemplates((prev) => ({ ...prev, [slot]: stored }));
      setPreviews((prev) => ({ ...prev, [slot]: rendered }));

      if (slot === 'trial-participant' || slot === 'trial-winner') {
        setTrialPreviewSlot(slot);
      }
      showToast(`Uploaded "${file.name}"`);
    } catch (err) {
      console.error(err);
      showToast('Could not read template file. Try a valid PDF, PNG, or JPG.', 'err');
    }
  };

  const handleClearTemplate = async (slot: TemplateSlot) => {
    await deleteTemplate(slot);
    setTemplates((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });
    setPreviews((prev) => {
      const copy = { ...prev };
      delete copy[slot];
      return copy;
    });
    showToast('Template removed');
  };

  const handleUploadSignature = (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setCropModalState({
      open: true,
      fileName: file.name,
      dataUrl: objectUrl,
      isTempObjectUrl: true,
    });
  };

  const handleOpenCropExistingSignature = () => {
    if (!signature || !signatureDataUrl) return;
    setCropModalState({
      open: true,
      fileName: signature.fileName,
      dataUrl: signatureDataUrl,
      isTempObjectUrl: false,
    });
  };

  const handleCloseCropModal = () => {
    if (cropModalState.isTempObjectUrl && cropModalState.dataUrl) {
      URL.revokeObjectURL(cropModalState.dataUrl);
    }
    setCropModalState({
      open: false,
      fileName: '',
      dataUrl: null,
      isTempObjectUrl: false,
    });
  };

  const handleConfirmCroppedSignature = async (
    croppedBytes: ArrayBuffer,
    fileName: string
  ) => {
    try {
      const sig: StoredSignature = {
        fileName,
        mimeType: 'image/png',
        bytes: croppedBytes,
        uploadedAt: Date.now(),
      };
      await saveSignature(sig);
      setSignature(sig);
      handleCloseCropModal();
      setSelectedFieldId('signature');
      showToast('Cropped signature PNG saved');
    } catch (err) {
      console.error(err);
      showToast('Could not save cropped signature PNG.', 'err');
    }
  };

  const handleClearSignature = async () => {
    await deleteSignature();
    setSignature(undefined);
    showToast('Signature removed');
  };

  // Layout editing
  const handleUpdateField = useCallback(
    (fieldId: string, patch: Partial<FieldConfig>) => {
      setLayouts((prev) => {
        const current = prev[activeSlot];
        const next = current.map((f) =>
          f.id === fieldId ? ({ ...f, ...patch } as FieldConfig) : f
        );
        return { ...prev, [activeSlot]: next };
      });
    },
    [activeSlot]
  );

  const handleResetLayout = () => {
    setLayouts((prev) => ({
      ...prev,
      [activeSlot]: cloneDefaultLayout(activeSlot),
    }));
    showToast('Reset field positions to GSA defaults');
  };

  const handleSyncTrialLayout = () => {
    const target: TemplateSlot =
      trialPreviewSlot === 'trial-participant'
        ? 'trial-winner'
        : 'trial-participant';
    setLayouts((prev) => ({
      ...prev,
      [target]: prev[trialPreviewSlot].map((f) => ({
        ...f,
        label:
          f.id === 'name'
            ? target === 'trial-winner'
              ? 'Winner Name'
              : 'Participant Name'
            : f.label,
      })),
    }));
    showToast(
      `Copied layout to ${
        target === 'trial-winner' ? 'Winner' : 'Participant'
      } template`
    );
  };

  // Monthly presets
  const handleSavePreset = async (name: string) => {
    const newPreset: MonthlyPreset = {
      id: `preset-${Date.now()}`,
      name,
      savedAt: Date.now(),
      templates: { ...templates },
      layouts: {
        'trial-participant': layouts['trial-participant'].map((f) => ({ ...f })),
        'trial-winner': layouts['trial-winner'].map((f) => ({ ...f })),
        understanding: layouts.understanding.map((f) => ({ ...f })),
      },
    };
    const updated = [newPreset, ...presets];
    setPresets(updated);
    await saveMonthlyPresets(updated);
    showToast(`Saved monthly set "${name}"`);
  };

  const handleLoadPreset = async (preset: MonthlyPreset) => {
    try {
      const slots: TemplateSlot[] = [
        'trial-participant',
        'trial-winner',
        'understanding',
      ];
      const nextPreviews: Partial<Record<TemplateSlot, RenderedTemplatePreview>> =
        {};
      for (const slot of slots) {
        const tpl = preset.templates[slot];
        if (tpl) {
          await saveTemplate(tpl);
          nextPreviews[slot] = await renderTemplateToPreview(tpl);
        } else {
          await deleteTemplate(slot);
        }
      }
      setTemplates(preset.templates);
      setPreviews(nextPreviews);
      setLayouts({
        ...cloneAllDefaultLayouts(),
        ...preset.layouts,
      });
      showToast(`Loaded "${preset.name}"`);
    } catch (err) {
      console.error(err);
      showToast('Failed to load monthly preset.', 'err');
    }
  };

  const handleDeletePreset = async (id: string) => {
    const updated = presets.filter((p) => p.id !== id);
    setPresets(updated);
    await saveMonthlyPresets(updated);
    showToast('Deleted monthly preset');
  };

  // CSV/TXT import helper
  const handleImportTextFile = (
    file: File | undefined,
    setter: (text: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setter(String(reader.result ?? ''));
      showToast(`Imported ${file.name}`);
    };
    reader.readAsText(file);
  };

  // Single PDF spot-check download
  const handleDownloadSinglePdf = async () => {
    if (!activeTemplate) {
      showToast('Upload a template first to export a PDF.', 'err');
      return;
    }
    try {
      const pdfBytes = await generateCertificatePdf({
        template: activeTemplate,
        fields: activeFields,
        values: currentPreviewValues,
        signature,
      });
      const who = sanitizeFileName(currentPreviewValues.name || 'Sample');
      const suffix =
        mode === 'product-trials'
          ? trialPreviewSlot === 'trial-winner'
            ? 'Winner'
            : 'Participant'
          : 'Certificate';
      const blob = new Blob([pdfBytes.slice().buffer], { type: 'application/pdf' });
      triggerDownload(blob, `${who} - ${suffix}.pdf`);
      showToast(`Downloaded "${who} - ${suffix}.pdf"`);
    } catch (err) {
      console.error(err);
      showToast('Failed to generate sample PDF.', 'err');
    }
  };

  // Batch ZIP export
  const missingTrialParticipantTemplate =
    mode === 'product-trials' &&
    participantEntries.length > 0 &&
    !templates['trial-participant'];
  const missingTrialWinnerTemplate =
    mode === 'product-trials' &&
    winnerEntries.length > 0 &&
    !templates['trial-winner'];
  const missingUnderstandingTemplate =
    mode === 'product-understanding' && !templates.understanding;

  const totalToGenerate =
    mode === 'product-trials'
      ? trialParsed.entries.length
      : understandingNames.length;

  const canExportZip =
    totalToGenerate > 0 &&
    !isExporting &&
    !missingTrialParticipantTemplate &&
    !missingTrialWinnerTemplate &&
    !missingUnderstandingTemplate;

  const handleGenerateZip = async () => {
    if (!canExportZip) return;
    setIsExporting(true);
    setExportProgress({ done: 0, total: totalToGenerate, current: '' });

    try {
      const jobs: BatchCertificateJob[] = [];

      if (mode === 'product-trials') {
        for (const entry of trialParsed.entries) {
          const isWinner = entry.role === 'W';
          const slot: TemplateSlot = isWinner
            ? 'trial-winner'
            : 'trial-participant';
          const tpl = templates[slot];
          if (!tpl) continue;

          const safeName = sanitizeFileName(entry.name);
          const roleLabel = isWinner ? 'Winner' : 'Participant';
          const prefix = groupByFolder
            ? isWinner
              ? 'Winners/'
              : 'Participants/'
            : '';

          jobs.push({
            fileName: `${prefix}${safeName} - ${roleLabel}`,
            template: tpl,
            fields: layouts[slot],
            values: {
              name: entry.name,
              date: trialDate.trim(),
            },
            signature,
          });
        }
      } else {
        const tpl = templates.understanding;
        if (!tpl) return;
        for (const participantName of understandingNames) {
          const safeName = sanitizeFileName(participantName);
          jobs.push({
            fileName: `${safeName} - Certificate`,
            template: tpl,
            fields: layouts.understanding,
            values: {
              name: participantName,
              participatedIn: understandingDetails.participatedIn.trim(),
              collegeOrVenue: understandingDetails.collegeOrVenue.trim(),
              date: understandingDetails.date.trim(),
              initiativeName: understandingDetails.initiativeName.trim(),
            },
            signature,
          });
        }
      }

      const zipBlob = await generateBatchZip(jobs, (done, total, current) => {
        setExportProgress({ done, total, current });
      });

      const dateSlug = new Date().toISOString().slice(0, 10);
      const zipFileName =
        mode === 'product-trials'
          ? `GSA_Product_Trials_Certificates_${dateSlug}.zip`
          : `GSA_${sanitizeFileName(
              understandingDetails.initiativeName || 'Product_Understanding'
            )}_${dateSlug}.zip`;

      triggerDownload(zipBlob, zipFileName);
      showToast(`Exported ${jobs.length} PDF certificates in ${zipFileName}`);
    } catch (err) {
      console.error(err);
      showToast('Error while generating ZIP archive.', 'err');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  // Preview list count & navigation
  const activePreviewCount =
    mode === 'product-trials'
      ? previewListForTrials.length
      : understandingNames.length;
  const activePreviewIndex =
    mode === 'product-trials' ? trialPreviewIdx : understandingPreviewIdx;

  const stepPreview = (delta: number) => {
    if (activePreviewCount <= 1) return;
    if (mode === 'product-trials') {
      setTrialPreviewIdx(
        (i) => (i + delta + previewListForTrials.length) % previewListForTrials.length
      );
    } else {
      setUnderstandingPreviewIdx(
        (i) => (i + delta + understandingNames.length) % understandingNames.length
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Subtle Google 4-color accent ribbon */}
      <div className="h-1 w-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-60% via-[#FBBC05] to-[#34A853]" />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4285F4] to-[#2563EB] text-white shadow-sm">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                GSA Certificate Studio
              </h1>
              <p className="text-xs text-slate-500">
                Google Student Ambassador Program · Bulk PDF Generator
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setMode('product-trials');
                setActiveView('studio');
                setSelectedFieldId('name');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                activeView === 'studio' && mode === 'product-trials'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trophy className="h-4 w-4" />
              Product Trials
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('product-understanding');
                setActiveView('studio');
                setSelectedFieldId('name');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                activeView === 'studio' && mode === 'product-understanding'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Product Understanding
            </button>
            <button
              type="button"
              onClick={() => setActiveView('tutorial')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                activeView === 'tutorial'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Tutorial
            </button>
          </div>

          {/* Monthly Library */}
          <button
            type="button"
            onClick={() => setPresetsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <FolderArchive className="h-4 w-4 text-blue-600" />
            Monthly Sets
            {presets.length > 0 && (
              <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                {presets.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content: Illustrated Tutorial OR Two-Column Studio */}
      {activeView === 'tutorial' ? (
        <TutorialSection
          onStartMode={(targetMode) => {
            setMode(targetMode);
            setActiveView('studio');
            setSelectedFieldId('name');
          }}
        />
      ) : (
      <main className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Controls & Inputs */}
        <section className="space-y-5 lg:col-span-5 xl:col-span-4">
          {/* Card 1: Monthly Templates & Signature */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                  1
                </span>
                <h2 className="text-sm font-bold text-slate-800">
                  Monthly Templates & Signature
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                Auto-saved locally
              </span>
            </div>

            <div className="space-y-2.5">
              {mode === 'product-trials' ? (
                <>
                  <TemplateUploadCard
                    title="Participant Template"
                    subtitle="Certificate of Participation (PDF / PNG / JPG)"
                    badgeText="P"
                    badgeColor="blue"
                    template={templates['trial-participant']}
                    isActivePreview={trialPreviewSlot === 'trial-participant'}
                    onSelectPreview={() => setTrialPreviewSlot('trial-participant')}
                    onUpload={(f) => handleUploadTemplate('trial-participant', f)}
                    onClear={() => handleClearTemplate('trial-participant')}
                  />
                  <TemplateUploadCard
                    title="Winner Template"
                    subtitle="Top Creator / Winner Certificate (PDF / PNG / JPG)"
                    badgeText="W"
                    badgeColor="amber"
                    template={templates['trial-winner']}
                    isActivePreview={trialPreviewSlot === 'trial-winner'}
                    onSelectPreview={() => setTrialPreviewSlot('trial-winner')}
                    onUpload={(f) => handleUploadTemplate('trial-winner', f)}
                    onClear={() => handleClearTemplate('trial-winner')}
                  />
                </>
              ) : (
                <TemplateUploadCard
                  title="Product Understanding Template"
                  subtitle="Monthly Certificate of Participation (PDF / PNG / JPG)"
                  badgeText="PU"
                  badgeColor="emerald"
                  template={templates.understanding}
                  isActivePreview
                  onUpload={(f) => handleUploadTemplate('understanding', f)}
                  onClear={() => handleClearTemplate('understanding')}
                />
              )}

              <SignatureUploader
                signature={signature}
                signatureDataUrl={signatureDataUrl}
                onUpload={handleUploadSignature}
                onCropExisting={handleOpenCropExistingSignature}
                onClear={handleClearSignature}
              />
            </div>
          </div>

          {/* Card 2: Details & Names */}
          {mode === 'product-trials' ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    2
                  </span>
                  <h2 className="text-sm font-bold text-slate-800">
                    Date & Participant List
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={trialCsvRef}
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      handleImportTextFile(e.target.files?.[0], setTrialInput);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => trialCsvRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTrialInput(
                        'Kumar, W\nSuresh, P\nAnanya Sharma, W\nRohan Verma, P'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200"
                  >
                    <Sparkles className="h-3 w-3 text-blue-500" />
                    Example
                  </button>
                </div>
              </div>

              {/* Certificate Date */}
              <div className="mb-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Date of Certificate
                </label>
                <div className="relative flex items-center gap-2">
                  <input
                    type="text"
                    value={trialDate}
                    onChange={(e) => setTrialDate(e.target.value)}
                    placeholder="e.g., 03 December 2026"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => trialDatePickerRef.current?.showPicker?.()}
                    title="Pick date from calendar"
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:text-blue-600"
                  >
                    <Calendar className="h-4 w-4" />
                    <input
                      ref={trialDatePickerRef}
                      type="date"
                      onChange={(e) => {
                        if (e.target.value) {
                          setTrialDate(formatDateFromPicker(e.target.value));
                        }
                      }}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </button>
                </div>
              </div>

              {/* Names + Role Input */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Names & Type{' '}
                    <span className="font-normal text-slate-400">
                      (Name, W or Name, P)
                    </span>
                  </label>
                  {trialInput && (
                    <button
                      type="button"
                      onClick={() => setTrialInput('')}
                      className="text-[11px] font-medium text-slate-400 hover:text-red-500"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  rows={6}
                  value={trialInput}
                  onChange={(e) => setTrialInput(e.target.value)}
                  placeholder={`Kumar, W\nSuresh, P\nAnanya Sharma, W\n\n(Also accepts single-line: Kumar, W, Suresh, P)`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Parse Summary & Warnings */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-slate-500" />
                  {trialParsed.entries.length} Total
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/15">
                  <Trophy className="h-3 w-3" />
                  {winnerEntries.length} Winner{winnerEntries.length === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/15">
                  <Award className="h-3 w-3" />
                  {participantEntries.length} Participant
                  {participantEntries.length === 1 ? '' : 's'}
                </span>
              </div>

              {trialParsed.warnings.length > 0 && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-amber-800">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {trialParsed.warnings.length} line
                    {trialParsed.warnings.length === 1 ? '' : 's'} skipped
                  </div>
                  <ul className="mt-1 space-y-0.5 pl-5 text-[11px] list-disc">
                    {trialParsed.warnings.slice(0, 4).map((w, i) => (
                      <li key={i}>
                        Line {w.lineNumber} ({w.raw}): {w.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Clickable parsed roster */}
              {trialParsed.entries.length > 0 && (
                <div className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/50 divide-y divide-slate-100">
                  {trialParsed.entries.map((entry, idx) => {
                    const isWinner = entry.role === 'W';
                    const matchingIdx = isWinner
                      ? winnerEntries.findIndex((e) => e.id === entry.id)
                      : participantEntries.findIndex((e) => e.id === entry.id);
                    const isPreviewingThis =
                      ((isWinner && trialPreviewSlot === 'trial-winner') ||
                        (!isWinner && trialPreviewSlot === 'trial-participant')) &&
                      matchingIdx === trialPreviewIdx;

                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setTrialPreviewSlot(
                            isWinner ? 'trial-winner' : 'trial-participant'
                          );
                          setTrialPreviewIdx(Math.max(0, matchingIdx));
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                          isPreviewingThis
                            ? 'bg-blue-50/90 font-semibold text-blue-800'
                            : 'hover:bg-white'
                        }`}
                      >
                        <span className="truncate">
                          <span className="mr-2 font-mono text-[10px] text-slate-400">
                            {idx + 1}.
                          </span>
                          {entry.name}
                        </span>
                        <span
                          className={`ml-2 shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            isWinner
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {isWinner ? 'W · Winner' : 'P · Participant'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Folder grouping toggle */}
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={groupByFolder}
                  onChange={(e) => setGroupByFolder(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600"
                />
                Organize ZIP into <code className="font-mono text-slate-800">Winners/</code> and{' '}
                <code className="font-mono text-slate-800">Participants/</code> folders
              </label>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    2
                  </span>
                  <h2 className="text-sm font-bold text-slate-800">
                    Certificate Details & Names
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={understandingCsvRef}
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      handleImportTextFile(
                        e.target.files?.[0],
                        setUnderstandingNamesInput
                      );
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => understandingCsvRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    Import CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUnderstandingDetails({
                        participatedIn: 'Gemini AI Workshop',
                        collegeOrVenue: 'IIT Madras',
                        initiativeName: 'Product Understanding',
                        date: formatTodayLabel(),
                      });
                      setUnderstandingNamesInput(
                        'Ananya Sharma\nKumar\nSuresh\nPriya Nair'
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200"
                  >
                    <Sparkles className="h-3 w-3 text-blue-500" />
                    Example
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {/* Participated In */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Participated In{' '}
                    <span className="font-normal text-slate-400">
                      (Event / Session / Workshop)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={understandingDetails.participatedIn}
                    onChange={(e) =>
                      setUnderstandingDetails((d) => ({
                        ...d,
                        participatedIn: e.target.value,
                      }))
                    }
                    placeholder="e.g., Gemini AI Campus Session"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {/* Semester 2 at (College / Venue) */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Semester 2 at{' '}
                    <span className="font-normal text-slate-400">
                      (College / Institution / Venue)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={understandingDetails.collegeOrVenue}
                    onChange={(e) =>
                      setUnderstandingDetails((d) => ({
                        ...d,
                        collegeOrVenue: e.target.value,
                      }))
                    }
                    placeholder="e.g., SRM Institute of Science & Tech"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {/* Initiative Name & Date row */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Initiative Name
                    </label>
                    <input
                      type="text"
                      value={understandingDetails.initiativeName}
                      onChange={(e) =>
                        setUnderstandingDetails((d) => ({
                          ...d,
                          initiativeName: e.target.value,
                        }))
                      }
                      placeholder="e.g., Product Understanding"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Date
                    </label>
                    <div className="relative flex items-center gap-1.5">
                      <input
                        type="text"
                        value={understandingDetails.date}
                        onChange={(e) =>
                          setUnderstandingDetails((d) => ({
                            ...d,
                            date: e.target.value,
                          }))
                        }
                        placeholder="03 December 2026"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          understandingDatePickerRef.current?.showPicker?.()
                        }
                        title="Pick date"
                        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:text-blue-600"
                      >
                        <Calendar className="h-4 w-4" />
                        <input
                          ref={understandingDatePickerRef}
                          type="date"
                          onChange={(e) => {
                            if (e.target.value) {
                              setUnderstandingDetails((d) => ({
                                ...d,
                                date: formatDateFromPicker(e.target.value),
                              }));
                            }
                          }}
                          className="absolute inset-0 cursor-pointer opacity-0"
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Participant Names */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Participant Name(s){' '}
                      <span className="font-normal text-slate-400">
                        (one per line or comma-separated)
                      </span>
                    </label>
                    {understandingNamesInput && (
                      <button
                        type="button"
                        onClick={() => setUnderstandingNamesInput('')}
                        className="text-[11px] font-medium text-slate-400 hover:text-red-500"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={understandingNamesInput}
                    onChange={(e) => setUnderstandingNamesInput(e.target.value)}
                    placeholder={`Ananya Sharma\nKumar\nSuresh\n\n(Enter 1 name or paste an entire batch)`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {/* Parsed list */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
                    <Users className="h-3.5 w-3.5" />
                    {understandingNames.length} Participant
                    {understandingNames.length === 1 ? '' : 's'}
                  </span>
                </div>

                {understandingNames.length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/50 divide-y divide-slate-100">
                    {understandingNames.map((name, idx) => (
                      <button
                        key={`${name}-${idx}`}
                        type="button"
                        onClick={() => setUnderstandingPreviewIdx(idx)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                          idx === understandingPreviewIdx
                            ? 'bg-blue-50/90 font-semibold text-blue-800'
                            : 'hover:bg-white'
                        }`}
                      >
                        <span className="truncate">
                          <span className="mr-2 font-mono text-[10px] text-slate-400">
                            {idx + 1}.
                          </span>
                          {name}
                        </span>
                        {idx === understandingPreviewIdx && (
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                            Previewing
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Live Preview, Export Bar & Field Calibration */}
        <section className="space-y-4 lg:col-span-7 xl:col-span-8">
          {/* Preview Toolbar & Export Actions */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left side: Template switch & participant pager */}
              <div className="flex flex-wrap items-center gap-2">
                {mode === 'product-trials' && (
                  <div className="flex items-center rounded-xl bg-slate-100 p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setTrialPreviewSlot('trial-participant')}
                      className={`rounded-lg px-2.5 py-1.5 transition ${
                        trialPreviewSlot === 'trial-participant'
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Participant (P)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrialPreviewSlot('trial-winner')}
                      className={`rounded-lg px-2.5 py-1.5 transition ${
                        trialPreviewSlot === 'trial-winner'
                          ? 'bg-white text-amber-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Winner (W)
                    </button>
                  </div>
                )}

                {activePreviewCount > 0 && (
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => stepPreview(-1)}
                      disabled={activePreviewCount <= 1}
                      className="rounded-lg p-1 text-slate-600 transition hover:bg-white disabled:opacity-35"
                      title="Previous certificate"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="max-w-[160px] truncate px-1 font-medium text-slate-700">
                      {activePreviewIndex + 1}/{activePreviewCount} ·{' '}
                      {currentPreviewValues.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepPreview(1)}
                      disabled={activePreviewCount <= 1}
                      className="rounded-lg p-1 text-slate-600 transition hover:bg-white disabled:opacity-35"
                      title="Next certificate"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowGuides((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                    showGuides
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Toggle alignment guides"
                >
                  {showGuides ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  Guides
                </button>

                <button
                  type="button"
                  onClick={() => setSnapEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                    snapEnabled
                      ? 'border-pink-200 bg-pink-50 text-pink-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Toggle magnetic alignment snap (hold Shift while dragging to temporarily bypass)"
                >
                  <Magnet className="h-3.5 w-3.5" />
                  Snap
                </button>
              </div>

              {/* Right side: Export actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSinglePdf}
                  disabled={!activeTemplate || isExporting}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Test 1 PDF
                </button>

                <button
                  type="button"
                  onClick={handleGenerateZip}
                  disabled={!canExportZip}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Download ZIP ({totalToGenerate} PDF
                      {totalToGenerate === 1 ? '' : 's'})
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Missing template warnings */}
            {(missingTrialParticipantTemplate ||
              missingTrialWinnerTemplate ||
              missingUnderstandingTemplate) && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  {missingTrialParticipantTemplate &&
                    'Upload the Participant (P) template to generate participant certificates. '}
                  {missingTrialWinnerTemplate &&
                    'Upload the Winner (W) template to generate winner certificates. '}
                  {missingUnderstandingTemplate &&
                    'Upload the Product Understanding template to generate certificates.'}
                </span>
              </div>
            )}

            {/* Progress bar during ZIP generation */}
            {exportProgress && (
              <div className="mt-3 rounded-xl bg-blue-50/80 p-2.5">
                <div className="mb-1 flex items-center justify-between text-xs font-medium text-blue-800">
                  <span className="truncate">
                    Generating: {exportProgress.current || 'Preparing...'}
                  </span>
                  <span className="font-mono">
                    {exportProgress.done} / {exportProgress.total}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200/70">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (exportProgress.done / Math.max(1, exportProgress.total)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Live Certificate Canvas */}
          <CertificatePreviewCanvas
            preview={activePreview}
            templateLabel={
              activeSlot === 'trial-winner'
                ? 'Winner (W)'
                : activeSlot === 'trial-participant'
                ? 'Participant (P)'
                : 'Product Understanding'
            }
            fields={activeFields}
            values={currentPreviewValues}
            signatureDataUrl={signatureDataUrl}
            selectedFieldId={selectedFieldId}
            onSelectField={setSelectedFieldId}
            onUpdateField={handleUpdateField}
            onQuickUpload={(file) => handleUploadTemplate(activeSlot, file)}
            showGuides={showGuides}
            snapEnabled={snapEnabled}
          />

          {/* Field Calibration Bar */}
          <FieldInspector
            fields={activeFields}
            selectedFieldId={selectedFieldId}
            aspectRatio={activePreview?.aspectRatio ?? 1.414}
            hasSignature={Boolean(signature)}
            onSelectField={setSelectedFieldId}
            onUpdateField={handleUpdateField}
            onResetLayout={handleResetLayout}
            onOpenCropSignature={handleOpenCropExistingSignature}
            syncTargetLabel={
              mode === 'product-trials'
                ? trialPreviewSlot === 'trial-participant'
                  ? 'Winner'
                  : 'Participant'
                : undefined
            }
            onSyncLayout={
              mode === 'product-trials' ? handleSyncTrialLayout : undefined
            }
          />
        </section>
      </main>
      )}

      {/* Signature Crop Modal */}
      <SignatureCropModal
        open={cropModalState.open}
        sourceFileName={cropModalState.fileName}
        sourceDataUrl={cropModalState.dataUrl}
        onCancel={handleCloseCropModal}
        onConfirm={handleConfirmCroppedSignature}
      />

      {/* Monthly Template Presets Modal */}
      <MonthlyPresetsModal
        open={presetsOpen}
        onClose={() => setPresetsOpen(false)}
        presets={presets}
        onSaveCurrent={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg ring-1 ${
              toast.kind === 'err'
                ? 'bg-red-600 text-white ring-red-700'
                : 'bg-slate-900 text-white ring-slate-800'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}
    </div>
  );
}
