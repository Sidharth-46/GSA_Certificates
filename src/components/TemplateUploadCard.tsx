import React, { useRef, useState } from 'react';
import { CheckCircle2, FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import type { StoredTemplate } from '../types';

interface TemplateUploadCardProps {
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeColor?: 'blue' | 'amber' | 'emerald';
  template?: StoredTemplate;
  isActivePreview?: boolean;
  onSelectPreview?: () => void;
  onUpload: (file: File) => void;
  onClear: () => void;
}

export const TemplateUploadCard: React.FC<TemplateUploadCardProps> = ({
  title,
  subtitle,
  badgeText,
  badgeColor = 'blue',
  template,
  isActivePreview,
  onSelectPreview,
  onUpload,
  onClear,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const badgeStyles = {
    blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  }[badgeColor];

  const handleFile = (file?: File) => {
    if (!file) return;
    const valid =
      file.type === 'application/pdf' ||
      file.type === 'image/png' ||
      file.type === 'image/jpeg' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!valid) {
      alert('Please upload a PDF, PNG, or JPG certificate template.');
      return;
    }
    onUpload(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      onClick={() => {
        if (template && onSelectPreview) onSelectPreview();
      }}
      className={`group relative rounded-xl border p-3 transition-all ${
        dragOver
          ? 'border-blue-500 bg-blue-50/70'
          : isActivePreview
          ? 'border-blue-500/80 bg-blue-50/30 ring-2 ring-blue-500/15'
          : template
          ? 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
          : 'border-dashed border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/20'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,image/png,image/jpeg"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-800">{title}</span>
            {badgeText && (
              <span
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${badgeStyles}`}
              >
                {badgeText}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <Upload className="h-3.5 w-3.5" />
            {template ? 'Replace' : 'Upload'}
          </button>
          {template && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              title="Remove template"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {template && (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
          {template.mimeType === 'application/pdf' ? (
            <FileText className="h-3.5 w-3.5 shrink-0 text-red-500" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-blue-500" />
          )}
          <span className="truncate font-medium text-slate-700">{template.fileName}</span>
          <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-500" />
        </div>
      )}
    </div>
  );
};
