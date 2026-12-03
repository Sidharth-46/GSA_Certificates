import type { FieldConfig, FontOption, TemplateSlot } from './types';

export const REFERENCE_PAGE_WIDTH = 842; // Standard A4 landscape points

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'plus-jakarta-semibold',
    label: 'Plus Jakarta Sans (SemiBold)',
    cssFamily: 'PlusJakartaSansSemiBold',
    cssWeight: 600,
    fileUrl: '/fonts/PlusJakartaSans-SemiBold.ttf',
  },
  {
    id: 'plus-jakarta-bold',
    label: 'Plus Jakarta Sans (Bold)',
    cssFamily: 'PlusJakartaSansBold',
    cssWeight: 700,
    fileUrl: '/fonts/PlusJakartaSans-Bold.ttf',
  },
  {
    id: 'plus-jakarta-regular',
    label: 'Plus Jakarta Sans (Regular)',
    cssFamily: 'PlusJakartaSansRegular',
    cssWeight: 400,
    fileUrl: '/fonts/PlusJakartaSans-Regular.ttf',
  },
  {
    id: 'playfair-semibold',
    label: 'Playfair Display (Serif)',
    cssFamily: 'PlayfairDisplaySemiBold',
    cssWeight: 600,
    fileUrl: '/fonts/PlayfairDisplay-SemiBold.ttf',
  },
  {
    id: 'roboto-medium',
    label: 'Roboto (Medium)',
    cssFamily: 'RobotoMedium',
    cssWeight: 500,
    fileUrl: '/fonts/Roboto-Medium.ttf',
  },
];

export const FONT_MAP: Record<string, FontOption> = Object.fromEntries(
  FONT_OPTIONS.map((f) => [f.id, f])
);

export const DEFAULT_LAYOUTS: Record<TemplateSlot, FieldConfig[]> = {
  'trial-participant': [
    {
      id: 'name',
      label: 'Participant Name',
      kind: 'text',
      xPct: 50.0,
      yPct: 51.3,
      fontSize: 28,
      maxWidthPct: 54.0,
      color: '#000000',
      fontId: 'plus-jakarta-semibold',
      align: 'center',
    },
    {
      id: 'date',
      label: 'Date',
      kind: 'text',
      xPct: 18.5,
      yPct: 83.8,
      fontSize: 13.5,
      maxWidthPct: 15.0,
      color: '#000000',
      fontId: 'roboto-medium',
      align: 'center',
    },
    {
      id: 'signature',
      label: 'Signature',
      kind: 'image',
      xPct: 81.5,
      yPct: 83.8,
      widthPct: 14.5,
      heightPct: 7.5,
    },
  ],
  'trial-winner': [
    {
      id: 'name',
      label: 'Winner Name',
      kind: 'text',
      xPct: 50.0,
      yPct: 51.3,
      fontSize: 28,
      maxWidthPct: 54.0,
      color: '#000000',
      fontId: 'plus-jakarta-semibold',
      align: 'center',
    },
    {
      id: 'date',
      label: 'Date',
      kind: 'text',
      xPct: 18.5,
      yPct: 83.8,
      fontSize: 13.5,
      maxWidthPct: 15.0,
      color: '#000000',
      fontId: 'roboto-medium',
      align: 'center',
    },
    {
      id: 'signature',
      label: 'Signature',
      kind: 'image',
      xPct: 81.5,
      yPct: 83.8,
      widthPct: 14.5,
      heightPct: 7.5,
    },
  ],
  understanding: [
    {
      id: 'name',
      label: 'Participant Name',
      kind: 'text',
      xPct: 50.0,
      yPct: 42.9,
      fontSize: 28,
      maxWidthPct: 51.5,
      color: '#000000',
      fontId: 'plus-jakarta-semibold',
      align: 'center',
    },
    {
      id: 'participatedIn',
      label: 'Participated In',
      kind: 'text',
      xPct: 46.8,
      yPct: 54.6,
      fontSize: 14.5,
      maxWidthPct: 37.0,
      color: '#000000',
      fontId: 'plus-jakarta-semibold',
      align: 'center',
    },
    {
      id: 'collegeOrVenue',
      label: 'Semester 2 at (College)',
      kind: 'text',
      xPct: 77.0,
      yPct: 60.6,
      fontSize: 14.5,
      maxWidthPct: 26.5,
      color: '#000000',
      fontId: 'plus-jakarta-semibold',
      align: 'center',
    },
    {
      id: 'date',
      label: 'Date',
      kind: 'text',
      xPct: 22.8,
      yPct: 85.2,
      fontSize: 13.5,
      maxWidthPct: 18.5,
      color: '#000000',
      fontId: 'roboto-medium',
      align: 'center',
    },
    {
      id: 'initiativeName',
      label: 'Initiative Name',
      kind: 'text',
      xPct: 50.0,
      yPct: 85.2,
      fontSize: 13.5,
      maxWidthPct: 18.5,
      color: '#000000',
      fontId: 'roboto-medium',
      align: 'center',
    },
    {
      id: 'signature',
      label: 'Authorized Signature',
      kind: 'image',
      xPct: 77.2,
      yPct: 85.2,
      widthPct: 16.0,
      heightPct: 8.0,
    },
  ],
};

export function cloneDefaultLayout(slot: TemplateSlot): FieldConfig[] {
  return DEFAULT_LAYOUTS[slot].map((field) => ({ ...field }));
}

export function cloneAllDefaultLayouts(): Record<TemplateSlot, FieldConfig[]> {
  return {
    'trial-participant': cloneDefaultLayout('trial-participant'),
    'trial-winner': cloneDefaultLayout('trial-winner'),
    understanding: cloneDefaultLayout('understanding'),
  };
}
