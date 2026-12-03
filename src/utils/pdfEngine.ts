import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import { FONT_MAP, REFERENCE_PAGE_WIDTH } from '../defaults';
import type {
  FieldConfig,
  FontId,
  ImageFieldConfig,
  StoredSignature,
  StoredTemplate,
  TextFieldConfig,
} from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface RenderedTemplatePreview {
  dataUrl: string;
  widthPt: number;
  heightPt: number;
  aspectRatio: number;
}

const fontBytesCache = new Map<FontId, ArrayBuffer>();

async function getFontBytes(fontId: FontId): Promise<ArrayBuffer> {
  const cached = fontBytesCache.get(fontId);
  if (cached) return cached;
  const option = FONT_MAP[fontId] ?? FONT_MAP['plus-jakarta-semibold'];
  const resp = await fetch(option.fileUrl);
  if (!resp.ok) {
    throw new Error(`Failed to load font ${option.label}`);
  }
  const buf = await resp.arrayBuffer();
  fontBytesCache.set(fontId, buf);
  return buf;
}

function hexToRgb(hex: string) {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.12, 0.16, 0.23);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

/**
 * Renders an uploaded PDF, PNG, or JPG template into a crisp preview image
 * along with its exact aspect ratio & PDF dimensions.
 */
export async function renderTemplateToPreview(
  template: StoredTemplate
): Promise<RenderedTemplatePreview> {
  if (template.mimeType === 'application/pdf') {
    // Always slice so pdfjs worker transfer does not detach stored buffer
    const dataCopy = new Uint8Array(template.bytes.slice(0));
    const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    const unscaledViewport = page.getViewport({ scale: 1 });
    const targetWidth = 1800;
    const scale = Math.min(3, Math.max(1.5, targetWidth / unscaledViewport.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL('image/png');
    await pdf.destroy();

    return {
      dataUrl,
      widthPt: unscaledViewport.width,
      heightPt: unscaledViewport.height,
      aspectRatio: unscaledViewport.width / unscaledViewport.height,
    };
  }

  // Image template (PNG / JPEG)
  const blob = new Blob([template.bytes.slice(0)], { type: template.mimeType });
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image template'));
    reader.readAsDataURL(blob);
  });

  const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error('Invalid image template'));
    img.src = dataUrl;
  });

  const aspectRatio = dims.w / dims.h;
  const widthPt = REFERENCE_PAGE_WIDTH;
  const heightPt = REFERENCE_PAGE_WIDTH / aspectRatio;

  return {
    dataUrl,
    widthPt,
    heightPt,
    aspectRatio,
  };
}

/**
 * Generates a single vector-sharp PDF certificate with embedded custom TTF fonts
 * and optional transparent PNG signature.
 */
export async function generateCertificatePdf(params: {
  template: StoredTemplate;
  fields: FieldConfig[];
  values: Record<string, string>;
  signature?: StoredSignature;
}): Promise<Uint8Array> {
  const { template, fields, values, signature } = params;

  let pdfDoc: PDFDocument;
  let page;

  if (template.mimeType === 'application/pdf') {
    pdfDoc = await PDFDocument.load(template.bytes.slice(0));
    page = pdfDoc.getPages()[0];
  } else {
    pdfDoc = await PDFDocument.create();
    const imgBytes = template.bytes.slice(0);
    const embeddedBg =
      template.mimeType === 'image/png'
        ? await pdfDoc.embedPng(imgBytes)
        : await pdfDoc.embedJpg(imgBytes);
    const aspect = embeddedBg.width / embeddedBg.height;
    const width = REFERENCE_PAGE_WIDTH;
    const height = REFERENCE_PAGE_WIDTH / aspect;
    page = pdfDoc.addPage([width, height]);
    page.drawImage(embeddedBg, { x: 0, y: 0, width, height });
  }

  pdfDoc.registerFontkit(fontkit);
  const { width, height } = page.getSize();
  const scale = width / REFERENCE_PAGE_WIDTH;

  const embeddedFonts = new Map<FontId, Awaited<ReturnType<PDFDocument['embedFont']>>>();

  async function getEmbeddedFont(fontId: FontId) {
    const existing = embeddedFonts.get(fontId);
    if (existing) return existing;
    const bytes = await getFontBytes(fontId);
    const embedded = await pdfDoc.embedFont(bytes, { subset: true });
    embeddedFonts.set(fontId, embedded);
    return embedded;
  }

  // Draw text fields
  for (const field of fields) {
    if (field.kind !== 'text') continue;
    const textField: TextFieldConfig = field;
    const text = (values[textField.id] ?? '').trim();
    if (!text) continue;

    const font = await getEmbeddedFont(textField.fontId);
    let fontSizePt = textField.fontSize * scale;
    const maxWidthPt = (textField.maxWidthPct / 100) * width;

    let textWidth = font.widthOfTextAtSize(text, fontSizePt);
    if (maxWidthPt > 0 && textWidth > maxWidthPt) {
      fontSizePt = Math.max(6 * scale, fontSizePt * (maxWidthPt / textWidth));
      textWidth = font.widthOfTextAtSize(text, fontSizePt);
    }

    const anchorX = (textField.xPct / 100) * width;
    let drawX = anchorX;
    if (textField.align === 'center') {
      drawX = anchorX - textWidth / 2;
    } else if (textField.align === 'right') {
      drawX = anchorX - textWidth;
    }

    // PDF y=0 is bottom; yPct is baseline distance from top
    const drawY = height * (1 - textField.yPct / 100);

    page.drawText(text, {
      x: drawX,
      y: drawY,
      size: fontSizePt,
      font,
      color: hexToRgb(textField.color),
    });
  }

  // Draw signature PNG if uploaded
  const sigField = fields.find((f): f is ImageFieldConfig => f.kind === 'image');
  if (sigField && signature) {
    const sigBytes = signature.bytes.slice(0);
    const embeddedSig =
      signature.mimeType === 'image/jpeg' || signature.mimeType === 'image/jpg'
        ? await pdfDoc.embedJpg(sigBytes)
        : await pdfDoc.embedPng(sigBytes);

    const boxW = (sigField.widthPct / 100) * width;
    const boxH = (sigField.heightPct / 100) * height;
    const imgScale = Math.min(boxW / embeddedSig.width, boxH / embeddedSig.height);
    const drawW = embeddedSig.width * imgScale;
    const drawH = embeddedSig.height * imgScale;

    const anchorX = (sigField.xPct / 100) * width;
    const drawX = anchorX - drawW / 2;
    const drawY = height * (1 - sigField.yPct / 100);

    page.drawImage(embeddedSig, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return pdfDoc.save();
}

export interface BatchCertificateJob {
  fileName: string; // without .pdf extension, may include subfolder like "Winners/Kumar - Winner"
  template: StoredTemplate;
  fields: FieldConfig[];
  values: Record<string, string>;
  signature?: StoredSignature;
}

export async function generateBatchZip(
  jobs: BatchCertificateJob[],
  onProgress?: (completed: number, total: number, currentName: string) => void
): Promise<Blob> {
  const zip = new JSZip();
  const usedPaths = new Map<string, number>();

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const pdfBytes = await generateCertificatePdf({
      template: job.template,
      fields: job.fields,
      values: job.values,
      signature: job.signature,
    });

    // Deduplicate identical names cleanly
    const baseKey = job.fileName.toLowerCase();
    const count = (usedPaths.get(baseKey) ?? 0) + 1;
    usedPaths.set(baseKey, count);
    const finalPath = count === 1 ? `${job.fileName}.pdf` : `${job.fileName} (${count}).pdf`;

    zip.file(finalPath, pdfBytes);

    onProgress?.(i + 1, jobs.length, job.fileName);

    // Yield periodically to keep progress bar & UI smooth
    if (i % 4 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return zip.generateAsync({ type: 'blob' });
}

export function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
