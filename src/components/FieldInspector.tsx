import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Crop,
  Link2,
  Link2Off,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { FONT_OPTIONS, REFERENCE_PAGE_WIDTH } from '../defaults';
import type { FieldConfig, FontId } from '../types';

interface FieldInspectorProps {
  fields: FieldConfig[];
  selectedFieldId: string | null;
  aspectRatio: number;
  hasSignature: boolean;
  onSelectField: (id: string) => void;
  onUpdateField: (fieldId: string, patch: Partial<FieldConfig>) => void;
  onResetLayout: () => void;
  onOpenCropSignature?: () => void;
  syncTargetLabel?: string;
  onSyncLayout?: () => void;
}

const COLOR_SWATCHES = ['#000000', '#1E293B', '#0F172A', '#1D4ED8', '#334155'];

/**
 * Clean editable numeric input that lets users freely clear & type exact px values
 * without cursor jumps, clamping cleanly on Enter or blur.
 */
const DirectNumberInput: React.FC<{
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onCommit: (val: number) => void;
  className?: string;
}> = ({ value, min, max, step = 1, suffix, onCommit, className = '' }) => {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const applyDraft = (raw: string, clampNow: boolean) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) {
      if (clampNow) setDraft(String(value));
      return;
    }
    if (clampNow) {
      const clamped = Math.max(min, Math.min(max, parsed));
      const rounded = step < 1 ? Number(clamped.toFixed(1)) : Math.round(clamped);
      onCommit(rounded);
      setDraft(String(rounded));
    } else if (parsed >= min && parsed <= max) {
      onCommit(parsed);
    }
  };

  return (
    <div
      className={`flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 focus-within:border-blue-500 focus-within:bg-white ${className}`}
    >
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          const val = e.target.value;
          setDraft(val);
          applyDraft(val, false);
        }}
        onBlur={() => {
          setFocused(false);
          applyDraft(draft, true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            applyDraft(draft, true);
            (e.currentTarget as HTMLInputElement).blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const next = Math.min(max, Number((value + step).toFixed(1)));
            onCommit(next);
            setDraft(String(next));
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = Math.max(min, Number((value - step).toFixed(1)));
            onCommit(next);
            setDraft(String(next));
          }
        }}
        className="w-full min-w-0 bg-transparent px-2 py-1.5 font-mono text-xs font-semibold text-slate-800 outline-none"
      />
      {suffix && (
        <span className="shrink-0 select-none pr-2 font-mono text-[11px] text-slate-400">
          {suffix}
        </span>
      )}
    </div>
  );
};

export const FieldInspector: React.FC<FieldInspectorProps> = ({
  fields,
  selectedFieldId,
  aspectRatio,
  hasSignature,
  onSelectField,
  onUpdateField,
  onResetLayout,
  onOpenCropSignature,
  syncTargetLabel,
  onSyncLayout,
}) => {
  const [lockSigRatio, setLockSigRatio] = useState(true);
  const selected = fields.find((f) => f.id === selectedFieldId) ?? fields[0];
  const otherFields = fields.filter((f) => f.id !== selected?.id);
  const refHeight = REFERENCE_PAGE_WIDTH / (aspectRatio || 1.414);

  const nudgeSelected = (dx: number, dy: number) => {
    if (!selected) return;
    onUpdateField(selected.id, {
      xPct: Math.max(1, Math.min(99, Number((selected.xPct + dx).toFixed(2)))),
      yPct: Math.max(1, Math.min(99, Number((selected.yPct + dy).toFixed(2)))),
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-blue-600" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Alignment & Resize Controls
          </span>
          <span className="hidden text-xs text-slate-400 xl:inline">
            — drag corners on canvas, type exact px, or use arrow keys to nudge
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {syncTargetLabel && onSyncLayout && (
            <button
              type="button"
              onClick={onSyncLayout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              <Copy className="h-3 w-3" />
              Copy to {syncTargetLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onResetLayout}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            Reset GSA Defaults
          </button>
        </div>
      </div>

      {/* Field Selector Pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {fields.map((field) => {
          const active = selected?.id === field.id;
          return (
            <button
              key={field.id}
              type="button"
              onClick={() => onSelectField(field.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              {field.label}
            </button>
          );
        })}
      </div>

      {/* Quick Alignment Assist Bar */}
      {selected && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Align Assist
          </span>

          {/* Center Horizontally */}
          <button
            type="button"
            onClick={() => onUpdateField(selected.id, { xPct: 50 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            title="Snap horizontally to exact page center (50%)"
          >
            <AlignCenterHorizontal className="h-3.5 w-3.5 text-blue-600" />
            Center Page
          </button>

          {/* Match Baseline Y with another field */}
          {otherFields.length > 0 && (
            <select
              value=""
              onChange={(e) => {
                const target = fields.find((f) => f.id === e.target.value);
                if (target) {
                  onUpdateField(selected.id, { yPct: target.yPct });
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-2xs outline-none hover:border-blue-300"
              title="Align this element's horizontal baseline (Y) with another field"
            >
              <option value="">Align Row (Y) with...</option>
              {otherFields.map((f) => (
                <option key={f.id} value={f.id}>
                  Same Row as {f.label}
                </option>
              ))}
            </select>
          )}

          {/* Match Center X with another field */}
          {otherFields.length > 0 && (
            <select
              value=""
              onChange={(e) => {
                const target = fields.find((f) => f.id === e.target.value);
                if (target) {
                  onUpdateField(selected.id, { xPct: target.xPct });
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 shadow-2xs outline-none hover:border-blue-300"
              title="Align this element's vertical axis (X) with another field"
            >
              <option value="">Align Column (X) with...</option>
              {otherFields.map((f) => (
                <option key={f.id} value={f.id}>
                  Same Column as {f.label}
                </option>
              ))}
            </select>
          )}

          {/* Micro-nudge buttons */}
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-1 hidden text-[11px] text-slate-400 sm:inline">
              Nudge:
            </span>
            <button
              type="button"
              onClick={() => nudgeSelected(-0.2, 0)}
              title="Nudge Left (0.2%)"
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:border-blue-300 hover:text-blue-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => nudgeSelected(0, -0.2)}
              title="Nudge Up (0.2%)"
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:border-blue-300 hover:text-blue-600"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => nudgeSelected(0, 0.2)}
              title="Nudge Down (0.2%)"
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:border-blue-300 hover:text-blue-600"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => nudgeSelected(0.2, 0)}
              title="Nudge Right (0.2%)"
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:border-blue-300 hover:text-blue-600"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TEXT FIELD CONTROLS */}
      {selected && selected.kind === 'text' && (
        <div className="mt-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {/* Font Family */}
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Font Style
              </label>
              <select
                value={selected.fontId}
                onChange={(e) =>
                  onUpdateField(selected.id, { fontId: e.target.value as FontId })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Direct Font Size in px + Stepper + Slider */}
            <div className="col-span-2 sm:col-span-1 lg:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Font Size (px)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateField(selected.id, {
                      fontSize: Math.max(6, Number((selected.fontSize - 1).toFixed(1))),
                    })
                  }
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-600"
                  title="Decrease 1px"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <DirectNumberInput
                  value={selected.fontSize}
                  min={6}
                  max={96}
                  step={0.5}
                  suffix="px"
                  onCommit={(val) => onUpdateField(selected.id, { fontSize: val })}
                  className="w-24 shrink-0"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateField(selected.id, {
                      fontSize: Math.min(96, Number((selected.fontSize + 1).toFixed(1))),
                    })
                  }
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-600"
                  title="Increase 1px"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <input
                  type="range"
                  min={6}
                  max={72}
                  step={0.5}
                  value={Math.min(72, selected.fontSize)}
                  onChange={(e) =>
                    onUpdateField(selected.id, { fontSize: Number(e.target.value) })
                  }
                  className="hidden min-w-0 flex-1 accent-blue-600 sm:block"
                />
              </div>
            </div>

            {/* Direct Line Width in px */}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Line Width (px)
              </label>
              <DirectNumberInput
                value={Math.round((selected.maxWidthPct / 100) * REFERENCE_PAGE_WIDTH)}
                min={60}
                max={800}
                step={5}
                suffix="px"
                onCommit={(px) =>
                  onUpdateField(selected.id, {
                    maxWidthPct: Number(((px / REFERENCE_PAGE_WIDTH) * 100).toFixed(2)),
                  })
                }
              />
            </div>

            {/* Text Alignment */}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500">
                Text Align
              </label>
              <div className="grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {(
                  [
                    { val: 'left', Icon: AlignLeft },
                    { val: 'center', Icon: AlignCenter },
                    { val: 'right', Icon: AlignRight },
                  ] as const
                ).map(({ val, Icon }) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onUpdateField(selected.id, { align: val })}
                    className={`flex items-center justify-center rounded-md py-1 transition ${
                      selected.align === val
                        ? 'bg-white text-blue-600 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title={`Align ${val}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Second Row: X%, Y%, Color Swatches */}
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">X:</span>
              <DirectNumberInput
                value={selected.xPct}
                min={1}
                max={99}
                step={0.2}
                suffix="%"
                onCommit={(val) => onUpdateField(selected.id, { xPct: val })}
                className="w-22"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Y:</span>
              <DirectNumberInput
                value={selected.yPct}
                min={1}
                max={99}
                step={0.2}
                suffix="%"
                onCommit={(val) => onUpdateField(selected.id, { yPct: val })}
                className="w-22"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Color:</span>
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => onUpdateField(selected.id, { color: swatch })}
                  style={{ backgroundColor: swatch }}
                  className={`h-5 w-5 rounded-full border transition ${
                    selected.color.toLowerCase() === swatch.toLowerCase()
                      ? 'scale-110 border-blue-500 ring-2 ring-blue-500/30'
                      : 'border-slate-300'
                  }`}
                  title={swatch}
                />
              ))}
              <input
                type="color"
                value={selected.color}
                onChange={(e) =>
                  onUpdateField(selected.id, { color: e.target.value })
                }
                className="h-6 w-7 cursor-pointer rounded border border-slate-200 bg-transparent p-0"
                title="Custom color"
              />
            </div>

            <span className="ml-auto text-[11px] text-slate-400">
              Auto-shrinks long text to fit within line width.
            </span>
          </div>
        </div>
      )}

      {/* SIGNATURE IMAGE CONTROLS */}
      {selected && selected.kind === 'image' && (() => {
        const currentWPx = Math.round((selected.widthPct / 100) * REFERENCE_PAGE_WIDTH);
        const currentHPx = Math.round((selected.heightPct / 100) * refHeight);

        const updateWidthPx = (nextWPx: number) => {
          const nextWPct = Number(((nextWPx / REFERENCE_PAGE_WIDTH) * 100).toFixed(2));
          if (lockSigRatio && currentWPx > 0) {
            const ratio = nextWPx / currentWPx;
            const nextHPct = Math.max(
              2,
              Math.min(35, Number((selected.heightPct * ratio).toFixed(2)))
            );
            onUpdateField(selected.id, { widthPct: nextWPct, heightPct: nextHPct });
          } else {
            onUpdateField(selected.id, { widthPct: nextWPct });
          }
        };

        const updateHeightPx = (nextHPx: number) => {
          const nextHPct = Number(((nextHPx / refHeight) * 100).toFixed(2));
          if (lockSigRatio && currentHPx > 0) {
            const ratio = nextHPx / currentHPx;
            const nextWPct = Math.max(
              4,
              Math.min(50, Number((selected.widthPct * ratio).toFixed(2)))
            );
            onUpdateField(selected.id, { widthPct: nextWPct, heightPct: nextHPct });
          } else {
            onUpdateField(selected.id, { heightPct: nextHPct });
          }
        };

        return (
          <div className="mt-3.5 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {/* Width in px */}
              <div className="col-span-2 sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Signature Width (px)
                </label>
                <div className="flex items-center gap-2">
                  <DirectNumberInput
                    value={currentWPx}
                    min={30}
                    max={420}
                    step={2}
                    suffix="px"
                    onCommit={updateWidthPx}
                    className="w-24 shrink-0"
                  />
                  <input
                    type="range"
                    min={30}
                    max={360}
                    step={2}
                    value={Math.min(360, currentWPx)}
                    onChange={(e) => updateWidthPx(Number(e.target.value))}
                    className="min-w-0 flex-1 accent-blue-600"
                  />
                </div>
              </div>

              {/* Lock Aspect Ratio */}
              <div className="flex items-end pb-1">
                <button
                  type="button"
                  onClick={() => setLockSigRatio((v) => !v)}
                  className={`inline-flex w-full items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                    lockSigRatio
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                  title="Lock aspect ratio when typing width/height"
                >
                  {lockSigRatio ? (
                    <>
                      <Link2 className="h-3.5 w-3.5" />
                      Locked
                    </>
                  ) : (
                    <>
                      <Link2Off className="h-3.5 w-3.5" />
                      Free
                    </>
                  )}
                </button>
              </div>

              {/* Height in px */}
              <div className="col-span-2 sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Signature Height (px)
                </label>
                <div className="flex items-center gap-2">
                  <DirectNumberInput
                    value={currentHPx}
                    min={15}
                    max={220}
                    step={2}
                    suffix="px"
                    onCommit={updateHeightPx}
                    className="w-24 shrink-0"
                  />
                  <input
                    type="range"
                    min={15}
                    max={200}
                    step={2}
                    value={Math.min(200, currentHPx)}
                    onChange={(e) => updateHeightPx(Number(e.target.value))}
                    className="min-w-0 flex-1 accent-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Center X:</span>
                <DirectNumberInput
                  value={selected.xPct}
                  min={1}
                  max={99}
                  step={0.2}
                  suffix="%"
                  onCommit={(val) => onUpdateField(selected.id, { xPct: val })}
                  className="w-22"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Bottom Y:</span>
                <DirectNumberInput
                  value={selected.yPct}
                  min={1}
                  max={99}
                  step={0.2}
                  suffix="%"
                  onCommit={(val) => onUpdateField(selected.id, { yPct: val })}
                  className="w-22"
                />
              </div>

              {hasSignature && onOpenCropSignature && (
                <button
                  type="button"
                  onClick={onOpenCropSignature}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Crop Signature PNG
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
