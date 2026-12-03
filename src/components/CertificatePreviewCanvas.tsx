import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Move, Sparkles, Upload } from 'lucide-react';
import { FONT_MAP, REFERENCE_PAGE_WIDTH } from '../defaults';
import type { FieldConfig, ImageFieldConfig, TextFieldConfig } from '../types';
import type { RenderedTemplatePreview } from '../utils/pdfEngine';

interface CertificatePreviewCanvasProps {
  preview: RenderedTemplatePreview | null;
  templateLabel: string;
  fields: FieldConfig[];
  values: Record<string, string>;
  signatureDataUrl: string | null;
  selectedFieldId: string | null;
  onSelectField: (fieldId: string | null) => void;
  onUpdateField: (fieldId: string, patch: Partial<FieldConfig>) => void;
  onQuickUpload: (file: File) => void;
  showGuides: boolean;
  snapEnabled: boolean;
}

type InteractionMode =
  | 'move'
  | 'resize-nw'
  | 'resize-ne'
  | 'resize-sw'
  | 'resize-se'
  | 'resize-w'
  | 'resize-e'
  | 'resize-n';

interface ActiveSnapGuide {
  axis: 'x' | 'y';
  pct: number;
  mirrorPct?: number;
  label: string;
}

// Reusable hidden canvas for accurate font width measurement matching pdf-lib auto-shrink
let measureCtx: CanvasRenderingContext2D | null = null;
function measureTextPx(text: string, fontFamily: string, fontSize: number): number {
  if (!measureCtx) {
    const c = document.createElement('canvas');
    measureCtx = c.getContext('2d');
  }
  if (!measureCtx) return text.length * fontSize * 0.55;
  measureCtx.font = `${fontSize}px "${fontFamily}", sans-serif`;
  return measureCtx.measureText(text).width;
}

const SNAP_THRESHOLD_PCT = 1.25;

export const CertificatePreviewCanvas: React.FC<CertificatePreviewCanvasProps> = ({
  preview,
  templateLabel,
  fields,
  values,
  signatureDataUrl,
  selectedFieldId,
  onSelectField,
  onUpdateField,
  onQuickUpload,
  showGuides,
  snapEnabled,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [liveBadge, setLiveBadge] = useState<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<ActiveSnapGuide[]>([]);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);
  const [isDragOverFile, setIsDragOverFile] = useState(false);

  // Re-measure text once bundled TTF web fonts finish loading
  useEffect(() => {
    if (document.fonts) {
      document.fonts.ready.then(() => setFontsLoadedTick((t) => t + 1));
    }
  }, []);

  const viewBoxHeight = useMemo(() => {
    const ratio = preview?.aspectRatio ?? 1.414;
    return REFERENCE_PAGE_WIDTH / ratio;
  }, [preview?.aspectRatio]);

  // Keyboard arrow-key precision nudging when a field is selected
  useEffect(() => {
    if (!selectedFieldId || !preview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (
        e.key !== 'ArrowLeft' &&
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowDown'
      ) {
        return;
      }

      const field = fields.find((f) => f.id === selectedFieldId);
      if (!field) return;

      e.preventDefault();
      const step = e.shiftKey ? 1.0 : 0.15;
      let nextX = field.xPct;
      let nextY = field.yPct;

      if (e.key === 'ArrowLeft') nextX = Math.max(1, field.xPct - step);
      if (e.key === 'ArrowRight') nextX = Math.min(99, field.xPct + step);
      if (e.key === 'ArrowUp') nextY = Math.max(1, field.yPct - step);
      if (e.key === 'ArrowDown') nextY = Math.min(99, field.yPct + step);

      onUpdateField(field.id, {
        xPct: Number(nextX.toFixed(2)),
        yPct: Number(nextY.toFixed(2)),
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFieldId, fields, onUpdateField, preview]);

  // Compute auto-shrunk font sizes in SVG reference coordinates (width = 842)
  const computedTextSizes = useMemo(() => {
    void fontsLoadedTick;
    const map: Record<string, number> = {};
    for (const f of fields) {
      if (f.kind !== 'text') continue;
      const text = (values[f.id] ?? '').trim() || `[${f.label}]`;
      const fontOpt = FONT_MAP[f.fontId] ?? FONT_MAP['plus-jakarta-semibold'];
      const maxWidthRef = (f.maxWidthPct / 100) * REFERENCE_PAGE_WIDTH;
      const measured = measureTextPx(text, fontOpt.cssFamily, f.fontSize);
      if (maxWidthRef > 0 && measured > maxWidthRef) {
        map[f.id] = Math.max(6, f.fontSize * (maxWidthRef / measured));
      } else {
        map[f.id] = f.fontSize;
      }
    }
    return map;
  }, [fields, values, fontsLoadedTick]);

  // Pointer drag / resize state
  const interactionRef = useRef<{
    mode: InteractionMode;
    fieldId: string;
    fieldKind: 'text' | 'image';
    startClientX: number;
    startClientY: number;
    boxCenterX: number;
    boxCenterY: number;
    startDistFromCenter: number;
    origXPct: number;
    origYPct: number;
    origFontSize: number;
    origMaxWidthPct: number;
    origWidthPct: number;
    origHeightPct: number;
    align: 'center' | 'left' | 'right';
  } | null>(null);

  const startInteraction = (
    e: React.PointerEvent,
    field: FieldConfig,
    mode: InteractionMode
  ) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectField(field.id);
    setActiveDragId(field.id);

    // Compute exact screen-pixel center of this field's box for rock-solid outward/inward corner scaling
    const containerRect = containerRef.current?.getBoundingClientRect();
    let boxCenterX = e.clientX;
    let boxCenterY = e.clientY;
    if (containerRect) {
      if (field.kind === 'text') {
        const leftPct =
          field.align === 'left'
            ? field.xPct
            : field.align === 'right'
            ? field.xPct - field.maxWidthPct
            : field.xPct - field.maxWidthPct / 2;
        const heightPct = Math.max(5.2, (field.fontSize / viewBoxHeight) * 140);
        const topPct = field.yPct - heightPct * 0.84;
        boxCenterX =
          containerRect.left + ((leftPct + field.maxWidthPct / 2) / 100) * containerRect.width;
        boxCenterY =
          containerRect.top + ((topPct + heightPct / 2) / 100) * containerRect.height;
      } else {
        boxCenterX = containerRect.left + (field.xPct / 100) * containerRect.width;
        boxCenterY =
          containerRect.top +
          ((field.yPct - field.heightPct / 2) / 100) * containerRect.height;
      }
    }

    const startDistFromCenter = Math.max(
      10,
      Math.hypot(e.clientX - boxCenterX, e.clientY - boxCenterY)
    );

    interactionRef.current = {
      mode,
      fieldId: field.id,
      fieldKind: field.kind,
      startClientX: e.clientX,
      startClientY: e.clientY,
      boxCenterX,
      boxCenterY,
      startDistFromCenter,
      origXPct: field.xPct,
      origYPct: field.yPct,
      origFontSize: field.kind === 'text' ? field.fontSize : 0,
      origMaxWidthPct: field.kind === 'text' ? field.maxWidthPct : 0,
      origWidthPct: field.kind === 'image' ? field.widthPct : 0,
      origHeightPct: field.kind === 'image' ? field.heightPct : 0,
      align: field.kind === 'text' ? field.align : 'center',
    };

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const st = interactionRef.current;
    const box = containerRef.current;
    if (!st || !box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dxPx = e.clientX - st.startClientX;
    const dyPx = e.clientY - st.startClientY;
    const dxPct = (dxPx / rect.width) * 100;
    const dyPct = (dyPx / rect.height) * 100;

    // 1. MOVE WITH SMART MAGNETIC SNAPPING (Center, Peer Rows/Cols, & Date <-> Signature Mirror Symmetry)
    if (st.mode === 'move') {
      let nextX = Math.max(2, Math.min(98, st.origXPct + dxPct));
      let nextY = Math.max(2, Math.min(98, st.origYPct + dyPct));
      const activeSnaps: ActiveSnapGuide[] = [];

      if (snapEnabled && !e.shiftKey) {
        const otherFields = fields.filter((f) => f.id !== st.fieldId);

        // X snap candidates:
        // 1) Page center (50%)
        // 2) Same column X as any other field
        // 3) Symmetric mirror X (100 - other.xPct) for Date <-> Signature balance
        const xTargets: { pct: number; mirrorPct?: number; label: string }[] = [
          { pct: 50, label: 'Page Center (50%)' },
        ];
        for (const other of otherFields) {
          xTargets.push({ pct: other.xPct, label: `Align X · ${other.label}` });
          // Mirror symmetry across center (50%) — especially helpful for Date & Signature!
          const mirrorX = Number((100 - other.xPct).toFixed(2));
          if (Math.abs(mirrorX - 50) > 4) {
            xTargets.push({
              pct: mirrorX,
              mirrorPct: other.xPct,
              label: `Mirror X · ${other.label}`,
            });
          }
        }

        let bestX: { pct: number; mirrorPct?: number; label: string; dist: number } | null = null;
        for (const t of xTargets) {
          const dist = Math.abs(nextX - t.pct);
          if (dist <= SNAP_THRESHOLD_PCT && (!bestX || dist < bestX.dist)) {
            bestX = { ...t, dist };
          }
        }
        if (bestX) {
          nextX = bestX.pct;
          activeSnaps.push({
            axis: 'x',
            pct: bestX.pct,
            mirrorPct: bestX.mirrorPct,
            label: bestX.label,
          });
        }

        // Y snap candidates:
        // 1) Page middle (50%)
        // 2) Exact baseline/bottom Y of any other field (e.g. Date <-> Signature <-> Initiative Name)
        const yTargets: { pct: number; label: string }[] = [
          { pct: 50, label: 'Page Middle (50%)' },
          ...otherFields.map((f) => ({
            pct: f.yPct,
            label: `Same Line · ${f.label}`,
          })),
        ];

        let bestY: { pct: number; label: string; dist: number } | null = null;
        for (const t of yTargets) {
          const dist = Math.abs(nextY - t.pct);
          if (dist <= SNAP_THRESHOLD_PCT && (!bestY || dist < bestY.dist)) {
            bestY = { ...t, dist };
          }
        }
        if (bestY) {
          nextY = bestY.pct;
          activeSnaps.push({ axis: 'y', pct: bestY.pct, label: bestY.label });
        }
      }

      setSnapGuides(activeSnaps);
      const rx = Number(nextX.toFixed(2));
      const ry = Number(nextY.toFixed(2));
      setLiveBadge(`X ${rx.toFixed(1)}% · Y ${ry.toFixed(1)}%`);
      onUpdateField(st.fieldId, { xPct: rx, yPct: ry });
      return;
    }

    // Extract handle direction cleanly (avoid substring match on the word "resize"!)
    const dir = st.mode.slice('resize-'.length); // 'nw' | 'ne' | 'sw' | 'se' | 'w' | 'e' | 'n'

    // 2. RESIZE TEXT FIELD
    if (st.fieldKind === 'text') {
      setSnapGuides([]);
      if (dir === 'w' || dir === 'e') {
        const sign = dir === 'e' ? 1 : -1;
        const factor = st.align === 'center' ? 2 : 1;
        const nextWidth = Math.max(
          8,
          Math.min(95, Number((st.origMaxWidthPct + dxPct * sign * factor).toFixed(1)))
        );
        const widthPx = Math.round((nextWidth / 100) * REFERENCE_PAGE_WIDTH);
        setLiveBadge(`Width: ${widthPx} px`);
        onUpdateField(st.fieldId, { maxWidthPct: nextWidth });
        return;
      }

      // Corner drag: distance from element center -> dragging OUT always expands, dragging IN always shrinks!
      const currDist = Math.hypot(
        e.clientX - st.boxCenterX,
        e.clientY - st.boxCenterY
      );
      const scale = currDist / st.startDistFromCenter;
      const nextFontSize = Math.max(
        6,
        Math.min(96, Math.round(st.origFontSize * scale * 2) / 2)
      );
      setLiveBadge(`Size: ${nextFontSize} px`);
      onUpdateField(st.fieldId, { fontSize: nextFontSize });
      return;
    }

    // 3. RESIZE SIGNATURE PNG FIELD
    if (st.fieldKind === 'image') {
      setSnapGuides([]);
      if (dir === 'w' || dir === 'e') {
        const sign = dir === 'e' ? 1 : -1;
        const nextW = Math.max(
          4,
          Math.min(50, Number((st.origWidthPct + dxPct * sign * 2).toFixed(2)))
        );
        const wPx = Math.round((nextW / 100) * REFERENCE_PAGE_WIDTH);
        const hPx = Math.round((st.origHeightPct / 100) * viewBoxHeight);
        setLiveBadge(`${wPx} × ${hPx} px`);
        onUpdateField(st.fieldId, { widthPct: nextW });
        return;
      }

      if (dir === 'n') {
        const nextH = Math.max(
          2,
          Math.min(35, Number((st.origHeightPct - dyPct).toFixed(2)))
        );
        const wPx = Math.round((st.origWidthPct / 100) * REFERENCE_PAGE_WIDTH);
        const hPx = Math.round((nextH / 100) * viewBoxHeight);
        setLiveBadge(`${wPx} × ${hPx} px`);
        onUpdateField(st.fieldId, { heightPct: nextH });
        return;
      }

      // Corner drag:
      // Default: radial distance from center -> drag OUT expands proportionally, drag IN shrinks proportionally!
      // Hold Shift: freeform independent X/Y corner drag.
      let nextW: number;
      let nextH: number;

      if (e.shiftKey) {
        const signX = dir.includes('e') ? 1 : -1;
        const signY = dir.includes('s') ? 1 : -1;
        nextW = Math.max(4, Math.min(50, st.origWidthPct + dxPct * signX * 2));
        nextH = Math.max(2, Math.min(35, st.origHeightPct + dyPct * signY * 2));
      } else {
        const currDist = Math.hypot(
          e.clientX - st.boxCenterX,
          e.clientY - st.boxCenterY
        );
        const scale = Math.max(0.2, Math.min(5, currDist / st.startDistFromCenter));
        nextW = Math.max(4, Math.min(50, st.origWidthPct * scale));
        nextH = Math.max(2, Math.min(35, st.origHeightPct * scale));
      }

      const rw = Number(nextW.toFixed(2));
      const rh = Number(nextH.toFixed(2));
      const wPx = Math.round((rw / 100) * REFERENCE_PAGE_WIDTH);
      const hPx = Math.round((rh / 100) * viewBoxHeight);
      setLiveBadge(`${wPx} × ${hPx} px`);
      onUpdateField(st.fieldId, { widthPct: rw, heightPct: rh });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (interactionRef.current) {
      interactionRef.current = null;
      setActiveDragId(null);
      setSnapGuides([]);
      setLiveBadge(null);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleDropFile = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onQuickUpload(file);
  };

  if (!preview) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOverFile(true);
        }}
        onDragLeave={() => setIsDragOverFile(false)}
        onDrop={handleDropFile}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative flex aspect-[1.414/1] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
          isDragOverFile
            ? 'border-blue-500 bg-blue-50/80 scale-[1.005]'
            : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50/80'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onQuickUpload(f);
            e.target.value = '';
          }}
        />
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/10 via-emerald-500/10 to-amber-500/10 text-blue-600 ring-1 ring-blue-500/20 transition-transform group-hover:scale-105">
          <Upload className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-800">
          Upload {templateLabel} Template
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-slate-500">
          Drop your monthly PDF, PNG, or JPG certificate here — or click to browse.
          Original PDF vector quality is preserved during export.
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          <Sparkles className="h-3.5 w-3.5 text-blue-500" />
          Auto-calibrated for GSA 2026 layouts
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={() => onSelectField(null)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDragOverFile(true);
        }
      }}
      onDragLeave={() => setIsDragOverFile(false)}
      onDrop={handleDropFile}
      style={{ aspectRatio: `${preview.aspectRatio}` }}
      className={`relative w-full select-none overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-slate-200/90 transition-shadow ${
        isDragOverFile ? 'ring-2 ring-blue-500' : ''
      }`}
    >
      {/* Crisp rendered PDF/image background */}
      <img
        src={preview.dataUrl}
        alt={templateLabel}
        draggable={false}
        className="pointer-events-none block h-full w-full object-contain"
      />

      {/* Exact baseline-matched SVG text, signature & smart snap guide layer */}
      <svg
        viewBox={`0 0 ${REFERENCE_PAGE_WIDTH} ${viewBoxHeight}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        {/* Subtle page center crosshair when guides are enabled */}
        {showGuides && (
          <line
            x1={REFERENCE_PAGE_WIDTH / 2}
            x2={REFERENCE_PAGE_WIDTH / 2}
            y1={0}
            y2={viewBoxHeight}
            stroke="#CBD5E1"
            strokeWidth={0.8}
            strokeDasharray="4 4"
            opacity={0.45}
          />
        )}

        {/* Active magnetic snap lines */}
        {snapGuides.map((snap, idx) =>
          snap.axis === 'x' ? (
            <g key={`snap-x-${idx}`}>
              <line
                x1={(snap.pct / 100) * REFERENCE_PAGE_WIDTH}
                x2={(snap.pct / 100) * REFERENCE_PAGE_WIDTH}
                y1={0}
                y2={viewBoxHeight}
                stroke="#EC4899"
                strokeWidth={1.4}
                strokeDasharray="5 3"
              />
              {snap.mirrorPct !== undefined && (
                <line
                  x1={(snap.mirrorPct / 100) * REFERENCE_PAGE_WIDTH}
                  x2={(snap.mirrorPct / 100) * REFERENCE_PAGE_WIDTH}
                  y1={0}
                  y2={viewBoxHeight}
                  stroke="#EC4899"
                  strokeWidth={1.1}
                  strokeDasharray="3 4"
                  opacity={0.65}
                />
              )}
            </g>
          ) : (
            <g key={`snap-y-${idx}`}>
              <line
                x1={0}
                x2={REFERENCE_PAGE_WIDTH}
                y1={(snap.pct / 100) * viewBoxHeight}
                y2={(snap.pct / 100) * viewBoxHeight}
                stroke="#EC4899"
                strokeWidth={1.4}
                strokeDasharray="5 3"
              />
            </g>
          )
        )}

        {/* Fields rendering */}
        {fields.map((field) => {
          if (field.kind === 'text') {
            const tf: TextFieldConfig = field;
            const rawVal = (values[tf.id] ?? '').trim();
            const isPlaceholder = rawVal.length === 0;
            const displayText = isPlaceholder ? `[${tf.label}]` : rawVal;
            const fontOpt = FONT_MAP[tf.fontId] ?? FONT_MAP['plus-jakarta-semibold'];
            const fontSize = computedTextSizes[tf.id] ?? tf.fontSize;
            const x = (tf.xPct / 100) * REFERENCE_PAGE_WIDTH;
            const y = (tf.yPct / 100) * viewBoxHeight;
            const textAnchor =
              tf.align === 'left' ? 'start' : tf.align === 'right' ? 'end' : 'middle';

            const isSelected = selectedFieldId === tf.id;
            const maxW = (tf.maxWidthPct / 100) * REFERENCE_PAGE_WIDTH;
            const guideX1 =
              tf.align === 'left'
                ? x
                : tf.align === 'right'
                ? x - maxW
                : x - maxW / 2;

            return (
              <g key={tf.id}>
                {(showGuides || isSelected) && (
                  <>
                    <line
                      x1={guideX1}
                      x2={guideX1 + maxW}
                      y1={y + 1.5}
                      y2={y + 1.5}
                      stroke={isSelected ? '#2563EB' : '#94A3B8'}
                      strokeWidth={isSelected ? 1.5 : 0.9}
                      strokeDasharray={isSelected ? '4 3' : '3 3'}
                      opacity={isSelected ? 0.9 : 0.55}
                    />
                    {isSelected && (
                      <line
                        x1={x}
                        x2={x}
                        y1={y - fontSize - 6}
                        y2={y + 8}
                        stroke="#2563EB"
                        strokeWidth={0.9}
                        strokeDasharray="2 2"
                        opacity={0.5}
                      />
                    )}
                  </>
                )}
                <text
                  x={x}
                  y={y}
                  textAnchor={textAnchor}
                  dominantBaseline="alphabetic"
                  fill={isPlaceholder ? '#94A3B8' : tf.color}
                  opacity={isPlaceholder ? 0.65 : 1}
                  fontFamily={fontOpt.cssFamily}
                  fontSize={fontSize}
                >
                  {displayText}
                </text>
              </g>
            );
          }

          // Image field (Signature PNG)
          const imgField: ImageFieldConfig = field;
          const boxW = (imgField.widthPct / 100) * REFERENCE_PAGE_WIDTH;
          const boxH = (imgField.heightPct / 100) * viewBoxHeight;
          const anchorX = (imgField.xPct / 100) * REFERENCE_PAGE_WIDTH;
          const bottomY = (imgField.yPct / 100) * viewBoxHeight;
          const topY = bottomY - boxH;
          const leftX = anchorX - boxW / 2;
          const isSelected = selectedFieldId === imgField.id;

          return (
            <g key={imgField.id}>
              {signatureDataUrl ? (
                <image
                  href={signatureDataUrl}
                  x={leftX}
                  y={topY}
                  width={boxW}
                  height={boxH}
                  preserveAspectRatio="xMidYMax meet"
                />
              ) : (
                (showGuides || isSelected) && (
                  <g opacity={0.75}>
                    <rect
                      x={leftX}
                      y={topY}
                      width={boxW}
                      height={boxH}
                      rx={4}
                      fill="#EFF6FF"
                      fillOpacity={0.45}
                      stroke={isSelected ? '#2563EB' : '#94A3B8'}
                      strokeWidth={1.2}
                      strokeDasharray="4 3"
                    />
                    <text
                      x={anchorX}
                      y={topY + boxH / 2 + 4}
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize={10}
                      fontFamily="PlusJakartaSansRegular"
                    >
                      Signature PNG
                    </text>
                  </g>
                )
              )}
              {(showGuides || isSelected) && signatureDataUrl && (
                <rect
                  x={leftX}
                  y={topY}
                  width={boxW}
                  height={boxH}
                  rx={3}
                  fill="none"
                  stroke={isSelected ? '#2563EB' : '#94A3B8'}
                  strokeWidth={isSelected ? 1.4 : 0.8}
                  strokeDasharray="4 3"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Active Snap Toast Badges */}
      {snapGuides.length > 0 && (
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap gap-1.5">
          {snapGuides.map((s, i) => (
            <span
              key={i}
              className="rounded-full bg-pink-600/95 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm"
            >
              Snapped: {s.label}
            </span>
          ))}
        </div>
      )}

      {/* Interactive HTML hitboxes + Corner & Edge Resize Handles */}
      {fields.map((field) => {
        const isSelected = selectedFieldId === field.id;
        const isActive = activeDragId === field.id;

        if (field.kind === 'text') {
          const leftPct =
            field.align === 'left'
              ? field.xPct
              : field.align === 'right'
              ? field.xPct - field.maxWidthPct
              : field.xPct - field.maxWidthPct / 2;
          const heightPct = Math.max(5.2, (field.fontSize / viewBoxHeight) * 140);
          const topPct = field.yPct - heightPct * 0.84;

          return (
            <div
              key={`hit-${field.id}`}
              onPointerDown={(e) => startInteraction(e, field, 'move')}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${field.maxWidthPct}%`,
                height: `${heightPct}%`,
              }}
              title={`Drag to move ${field.label} · Drag corners to resize px`}
              className={`group absolute cursor-grab rounded-md transition-colors active:cursor-grabbing ${
                isActive
                  ? 'bg-blue-500/10 ring-2 ring-blue-600'
                  : isSelected
                  ? 'bg-blue-500/6 ring-1.5 ring-blue-500'
                  : 'hover:bg-blue-500/5 hover:ring-1 hover:ring-blue-400/60'
              }`}
            >
              {/* Floating Label / Live Size Pill */}
              {(isSelected || isActive) && (
                <span className="pointer-events-none absolute -top-6 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                  <Move className="h-2.5 w-2.5" />
                  {isActive && liveBadge ? liveBadge : `${field.label} · ${field.fontSize}px`}
                </span>
              )}

              {/* 4 Corner Handles for direct Font Size (px) resizing */}
              {isSelected && (
                <>
                  {(
                    [
                      { mode: 'resize-nw', cls: '-left-1.5 -top-1.5 cursor-nwse-resize' },
                      { mode: 'resize-ne', cls: '-right-1.5 -top-1.5 cursor-nesw-resize' },
                      { mode: 'resize-sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                      { mode: 'resize-se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                    ] as const
                  ).map((h) => (
                    <div
                      key={h.mode}
                      onPointerDown={(e) => startInteraction(e, field, h.mode)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      title="Drag corner to resize font size (px)"
                      className={`absolute z-10 h-3 w-3 rounded-full border-2 border-blue-600 bg-white shadow-xs transition-transform hover:scale-125 ${h.cls}`}
                    />
                  ))}

                  {/* Left & Right Edge Handles for line max-width resizing */}
                  <div
                    onPointerDown={(e) => startInteraction(e, field, 'resize-w')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    title="Drag to adjust max line width"
                    className="absolute -left-1 top-1/2 z-10 h-4 w-2 -translate-y-1/2 cursor-ew-resize rounded-full border border-blue-600 bg-white shadow-2xs hover:scale-110"
                  />
                  <div
                    onPointerDown={(e) => startInteraction(e, field, 'resize-e')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    title="Drag to adjust max line width"
                    className="absolute -right-1 top-1/2 z-10 h-4 w-2 -translate-y-1/2 cursor-ew-resize rounded-full border border-blue-600 bg-white shadow-2xs hover:scale-110"
                  />
                </>
              )}
            </div>
          );
        }

        // Signature PNG Hitbox + 4 Corner & 3 Edge Handles
        const leftPct = field.xPct - field.widthPct / 2;
        const topPct = field.yPct - field.heightPct;
        const wPx = Math.round((field.widthPct / 100) * REFERENCE_PAGE_WIDTH);
        const hPx = Math.round((field.heightPct / 100) * viewBoxHeight);

        return (
          <div
            key={`hit-${field.id}`}
            onPointerDown={(e) => startInteraction(e, field, 'move')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${field.widthPct}%`,
              height: `${field.heightPct}%`,
            }}
            title="Drag to move Signature · Drag corners to resize"
            className={`group absolute cursor-grab rounded-md transition-colors active:cursor-grabbing ${
              isActive
                ? 'bg-blue-500/10 ring-2 ring-blue-600'
                : isSelected
                ? 'bg-blue-500/6 ring-1.5 ring-blue-500'
                : 'hover:bg-blue-500/5 hover:ring-1 hover:ring-blue-400/60'
            }`}
          >
            {(isSelected || isActive) && (
              <span className="pointer-events-none absolute -top-6 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                <Move className="h-2.5 w-2.5" />
                {isActive && liveBadge ? liveBadge : `${field.label} · ${wPx}×${hPx}px`}
              </span>
            )}

            {isSelected && (
              <>
                {(
                  [
                    { mode: 'resize-nw', cls: '-left-1.5 -top-1.5 cursor-nwse-resize' },
                    { mode: 'resize-ne', cls: '-right-1.5 -top-1.5 cursor-nesw-resize' },
                    { mode: 'resize-sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                    { mode: 'resize-se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                  ] as const
                ).map((h) => (
                  <div
                    key={h.mode}
                    onPointerDown={(e) => startInteraction(e, field, h.mode)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    title="Drag corner to resize proportionally (hold Shift for freeform)"
                    className={`absolute z-10 h-3 w-3 rounded-full border-2 border-blue-600 bg-white shadow-xs transition-transform hover:scale-125 ${h.cls}`}
                  />
                ))}

                {/* Edge handles for independent width/height tweaks */}
                <div
                  onPointerDown={(e) => startInteraction(e, field, 'resize-n')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  title="Drag to adjust signature height"
                  className="absolute -top-1 left-1/2 z-10 h-2 w-5 -translate-x-1/2 cursor-ns-resize rounded-full border border-blue-600 bg-white shadow-2xs"
                />
                <div
                  onPointerDown={(e) => startInteraction(e, field, 'resize-w')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  title="Drag to adjust signature width"
                  className="absolute -left-1 top-1/2 z-10 h-4 w-2 -translate-y-1/2 cursor-ew-resize rounded-full border border-blue-600 bg-white shadow-2xs"
                />
                <div
                  onPointerDown={(e) => startInteraction(e, field, 'resize-e')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  title="Drag to adjust signature width"
                  className="absolute -right-1 top-1/2 z-10 h-4 w-2 -translate-y-1/2 cursor-ew-resize rounded-full border border-blue-600 bg-white shadow-2xs"
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
