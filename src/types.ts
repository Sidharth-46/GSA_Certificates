export type CertificateMode = 'product-trials' | 'product-understanding';

export type TemplateSlot =
  | 'trial-participant'
  | 'trial-winner'
  | 'understanding';

export type FontId =
  | 'plus-jakarta-semibold'
  | 'plus-jakarta-bold'
  | 'plus-jakarta-regular'
  | 'playfair-semibold'
  | 'roboto-medium';

export interface FontOption {
  id: FontId;
  label: string;
  cssFamily: string;
  cssWeight: number;
  fileUrl: string;
}

export interface TextFieldConfig {
  id: string;
  label: string;
  kind: 'text';
  /** Horizontal anchor in % of page width (0-100) */
  xPct: number;
  /** Baseline vertical position in % of page height from TOP (0-100) */
  yPct: number;
  /** Font size in reference points (calibrated to an 842pt wide landscape page) */
  fontSize: number;
  /** Maximum width in % of page width before auto-shrinking font */
  maxWidthPct: number;
  color: string;
  fontId: FontId;
  align: 'center' | 'left' | 'right';
}

export interface ImageFieldConfig {
  id: 'signature';
  label: string;
  kind: 'image';
  /** Center X in % of page width (0-100) */
  xPct: number;
  /** Bottom edge Y in % of page height from TOP (0-100), sits right on the signature line */
  yPct: number;
  /** Max bounding box width in % of page width */
  widthPct: number;
  /** Max bounding box height in % of page height */
  heightPct: number;
}

export type FieldConfig = TextFieldConfig | ImageFieldConfig;

export interface StoredTemplate {
  slot: TemplateSlot;
  fileName: string;
  mimeType: string; // 'application/pdf' | 'image/png' | 'image/jpeg'
  bytes: ArrayBuffer;
  uploadedAt: number;
}

export interface StoredSignature {
  fileName: string;
  mimeType: string;
  bytes: ArrayBuffer;
  uploadedAt: number;
}

export type TrialRole = 'W' | 'P';

export interface TrialEntry {
  id: string;
  name: string;
  role: TrialRole;
  rawLine?: string;
}

export interface ParseWarning {
  lineNumber: number;
  raw: string;
  reason: string;
}

export interface TrialParseResult {
  entries: TrialEntry[];
  warnings: ParseWarning[];
}

export interface UnderstandingDetails {
  participatedIn: string;
  collegeOrVenue: string;
  initiativeName: string;
  date: string;
}

export interface MonthlyPreset {
  id: string;
  name: string; // e.g., "December 2026 — Game On"
  savedAt: number;
  templates: Partial<Record<TemplateSlot, StoredTemplate>>;
  layouts: Record<TemplateSlot, FieldConfig[]>;
}
