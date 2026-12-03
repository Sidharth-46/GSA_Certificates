import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, Maximize2, Sparkles, X } from 'lucide-react';

interface CropRect {
  /** Normalized 0..1 coordinates relative to source image */
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragHandle =
  | 'move'
  | 'nw'
  | 'ne'
  | 'sw'
  | 'se'
  | 'n'
  | 's'
  | 'e'
  | 'w';

interface SignatureCropModalProps {
  open: boolean;
  sourceFileName: string;
  sourceDataUrl: string | null;
  onCancel: () => void;
  onConfirm: (croppedBytes: ArrayBuffer, fileName: string) => void;
}

/**
 * Finds the tight bounding box around non-transparent pixels (alpha > 12)
 * with a small margin so signatures aren't clipped.
 */
function computeAutoTrimRect(img: HTMLImageElement): CropRect {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return { x: 0, y: 0, w: 1, h: 1 };

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { x: 0, y: 0, w: 1, h: 1 };

  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, w: 1, h: 1 };
  }

  // Add subtle 3% breathing padding around detected strokes
  const padX = Math.max(4, Math.round((maxX - minX) * 0.04));
  const padY = Math.max(4, Math.round((maxY - minY) * 0.06));
  const cx1 = Math.max(0, minX - padX);
  const cy1 = Math.max(0, minY - padY);
  const cx2 = Math.min(w, maxX + 1 + padX);
  const cy2 = Math.min(h, maxY + 1 + padY);

  return {
    x: cx1 / w,
    y: cy1 / h,
    w: Math.max(0.05, (cx2 - cx1) / w),
    h: Math.max(0.05, (cy2 - cy1) / h),
  };
}

export const SignatureCropModal: React.FC<SignatureCropModalProps> = ({
  open,
  sourceFileName,
  sourceDataUrl,
  onCancel,
  onConfirm,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 1, h: 1 });
  const [saving, setSaving] = useState(false);

  const dragRef = useRef<{
    handle: DragHandle;
    startClientX: number;
    startClientY: number;
    startCrop: CropRect;
  } | null>(null);

  // Load image dimensions and auto-trim transparent margins on open
  useEffect(() => {
    if (!open || !sourceDataUrl) return;
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
      setCrop(computeAutoTrimRect(img));
    };
    img.src = sourceDataUrl;
    return () => {
      active = false;
    };
  }, [open, sourceDataUrl]);

  if (!open || !sourceDataUrl) return null;

  const MIN_SIZE = 0.05;

  const onPointerDown = (e: React.PointerEvent, handle: DragHandle) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCrop: { ...crop },
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const box = stageRef.current;
    if (!drag || !box) return;
    const rect = box.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = (e.clientX - drag.startClientX) / rect.width;
    const dy = (e.clientY - drag.startClientY) / rect.height;
    const s = drag.startCrop;

    if (drag.handle === 'move') {
      const nx = Math.max(0, Math.min(1 - s.w, s.x + dx));
      const ny = Math.max(0, Math.min(1 - s.h, s.y + dy));
      setCrop({ x: nx, y: ny, w: s.w, h: s.h });
      return;
    }

    let left = s.x;
    let right = s.x + s.w;
    let top = s.y;
    let bottom = s.y + s.h;

    if (drag.handle.includes('w')) {
      left = Math.max(0, Math.min(right - MIN_SIZE, s.x + dx));
    }
    if (drag.handle.includes('e')) {
      right = Math.min(1, Math.max(left + MIN_SIZE, s.x + s.w + dx));
    }
    if (drag.handle.includes('n')) {
      top = Math.max(0, Math.min(bottom - MIN_SIZE, s.y + dy));
    }
    if (drag.handle.includes('s')) {
      bottom = Math.min(1, Math.max(top + MIN_SIZE, s.y + s.h + dy));
    }

    setCrop({
      x: left,
      y: top,
      w: right - left,
      h: bottom - top,
    });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (dragRef.current) {
      dragRef.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleAutoTrim = () => {
    if (imgRef.current) {
      setCrop(computeAutoTrimRect(imgRef.current));
    }
  };

  const handleFullImage = () => {
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img) return;
    setSaving(true);
    try {
      const sx = Math.round(crop.x * img.naturalWidth);
      const sy = Math.round(crop.y * img.naturalHeight);
      const sw = Math.max(1, Math.round(crop.w * img.naturalWidth));
      const sh = Math.max(1, Math.round(crop.h * img.naturalHeight));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = sw;
      outCanvas.height = sh;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.clearRect(0, 0, sw, sh);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob>((resolve, reject) => {
        outCanvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PNG export failed'))),
          'image/png'
        );
      });
      const bytes = await blob.arrayBuffer();
      onConfirm(bytes, sourceFileName);
    } finally {
      setSaving(false);
    }
  };

  const cropPxW = imgDims ? Math.max(1, Math.round(crop.w * imgDims.w)) : 0;
  const cropPxH = imgDims ? Math.max(1, Math.round(crop.h * imgDims.h)) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Crop className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Crop Signature PNG
              </h2>
              <p className="text-xs text-slate-500">
                Trim extra transparent margins so your signature sits neatly on the line
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick tools */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoTrim}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Trim Transparency
            </button>
            <button
              type="button"
              onClick={handleFullImage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Reset Full Image
            </button>
          </div>
          {imgDims && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
              Cropped: {cropPxW} × {cropPxH} px
            </span>
          )}
        </div>

        {/* Interactive Checkerboard Crop Stage */}
        <div className="mt-3 flex max-h-[55vh] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-4">
          <div
            ref={stageRef}
            className="relative inline-block max-h-[48vh] max-w-full select-none overflow-hidden rounded-lg shadow-inner ring-1 ring-slate-300/80"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              backgroundColor: '#ffffff',
            }}
          >
            <img
              src={sourceDataUrl}
              alt="Signature to crop"
              draggable={false}
              className="block max-h-[48vh] max-w-full object-contain pointer-events-none"
            />

            {/* Dimmed outside masks (4 regions) */}
            <div
              className="pointer-events-none absolute left-0 right-0 top-0 bg-slate-900/45"
              style={{ height: `${crop.y * 100}%` }}
            />
            <div
              className="pointer-events-none absolute bottom-0 left-0 right-0 bg-slate-900/45"
              style={{ top: `${(crop.y + crop.h) * 100}%` }}
            />
            <div
              className="pointer-events-none absolute left-0 bg-slate-900/45"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${crop.x * 100}%`,
              }}
            />
            <div
              className="pointer-events-none absolute right-0 bg-slate-900/45"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                left: `${(crop.x + crop.w) * 100}%`,
              }}
            />

            {/* Active Crop Box */}
            <div
              onPointerDown={(e) => onPointerDown(e, 'move')}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="absolute cursor-move border-2 border-blue-500 shadow-[0_0_0_1px_rgba(255,255,255,0.7)]"
            >
              {/* Rule-of-thirds subtle grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
                <div className="border-r border-b border-blue-400" />
                <div className="border-r border-b border-blue-400" />
                <div className="border-b border-blue-400" />
                <div className="border-r border-b border-blue-400" />
                <div className="border-r border-b border-blue-400" />
                <div className="border-b border-blue-400" />
                <div className="border-r border-blue-400" />
                <div className="border-r border-blue-400" />
                <div />
              </div>

              {/* 4 Corner Handles */}
              {(
                [
                  { id: 'nw', cls: '-left-2 -top-2 cursor-nwse-resize' },
                  { id: 'ne', cls: '-right-2 -top-2 cursor-nesw-resize' },
                  { id: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                  { id: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                ] as const
              ).map((h) => (
                <div
                  key={h.id}
                  onPointerDown={(e) => onPointerDown(e, h.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className={`absolute h-4 w-4 rounded-full border-2 border-blue-600 bg-white shadow-sm ${h.cls}`}
                />
              ))}

              {/* 4 Edge Handles */}
              {(
                [
                  { id: 'n', cls: 'left-1/2 -top-1.5 -translate-x-1/2 h-2.5 w-6 cursor-ns-resize' },
                  { id: 's', cls: 'left-1/2 -bottom-1.5 -translate-x-1/2 h-2.5 w-6 cursor-ns-resize' },
                  { id: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-6 cursor-ew-resize' },
                  { id: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-6 cursor-ew-resize' },
                ] as const
              ).map((h) => (
                <div
                  key={h.id}
                  onPointerDown={(e) => onPointerDown(e, h.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className={`absolute rounded-full border border-blue-600 bg-white shadow-2xs ${h.cls}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            Drag the corners or edges to refine the crop. Transparency is preserved.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyCrop}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Saving...' : 'Apply & Save Signature'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
