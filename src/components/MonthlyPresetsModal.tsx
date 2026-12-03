import React, { useState } from 'react';
import { Calendar, FolderArchive, Plus, Trash2, X } from 'lucide-react';
import type { MonthlyPreset } from '../types';

interface MonthlyPresetsModalProps {
  open: boolean;
  onClose: () => void;
  presets: MonthlyPreset[];
  onSaveCurrent: (name: string) => void;
  onLoadPreset: (preset: MonthlyPreset) => void;
  onDeletePreset: (id: string) => void;
}

export const MonthlyPresetsModal: React.FC<MonthlyPresetsModalProps> = ({
  open,
  onClose,
  presets,
  onSaveCurrent,
  onLoadPreset,
  onDeletePreset,
}) => {
  const defaultMonthName = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const [name, setName] = useState(defaultMonthName);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveCurrent(name.trim());
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FolderArchive className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Monthly Template Library
              </h2>
              <p className="text-xs text-slate-500">
                Save or switch between monthly certificate templates & field layouts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., December 2026 — Game On"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Save Current
          </button>
        </form>

        <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
          {presets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-8 text-center text-xs text-slate-500">
              No saved monthly sets yet. Upload your templates and click{' '}
              <strong className="text-slate-700">Save Current</strong> to archive a month.
            </div>
          ) : (
            presets.map((preset) => {
              const tplCount = Object.keys(preset.templates).length;
              return (
                <div
                  key={preset.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-blue-300"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <Calendar className="h-3.5 w-3.5 text-blue-500" />
                      <span className="truncate">{preset.name}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {tplCount} template{tplCount === 1 ? '' : 's'} saved ·{' '}
                      {new Date(preset.savedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadPreset(preset);
                        onClose();
                      }}
                      className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(preset.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      title="Delete preset"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
