import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FolderArchive,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { CertificateMode } from '../types';

interface TutorialSectionProps {
  onStartMode: (mode: CertificateMode) => void;
}

/* -------------------------------------------------------------------------- */
/* Custom Vector SVG Illustrations (Crisp, Zero External Dependencies)        */
/* -------------------------------------------------------------------------- */

const Step1UploadIllustration: React.FC = () => (
  <svg
    viewBox="0 0 360 190"
    className="h-auto w-full rounded-xl bg-gradient-to-br from-slate-50 to-blue-50/60"
    role="img"
    aria-label="Illustration showing monthly PDF template upload and signature PNG cropper"
  >
    {/* Subtle dot grid */}
    <defs>
      <pattern id="tut-dots-1" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="0.9" fill="#CBD5E1" opacity="0.6" />
      </pattern>
      <pattern id="tut-checker" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="5" height="5" fill="#E2E8F0" />
        <rect x="5" y="5" width="5" height="5" fill="#E2E8F0" />
      </pattern>
    </defs>
    <rect width="360" height="190" fill="url(#tut-dots-1)" />

    {/* Participant PDF Card */}
    <g transform="translate(18, 22)">
      <rect width="148" height="66" rx="10" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="1.5" />
      <rect x="10" y="12" width="28" height="36" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
      <text x="24" y="34" textAnchor="middle" fill="#2563EB" fontSize="9" fontWeight="700" fontFamily="sans-serif">
        PDF
      </text>
      <text x="46" y="25" fill="#0F172A" fontSize="10" fontWeight="700" fontFamily="sans-serif">
        Participant
      </text>
      <rect x="108" y="14" width="22" height="15" rx="4" fill="#DBEAFE" />
      <text x="119" y="24.5" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontWeight="700" fontFamily="sans-serif">
        P
      </text>
      <text x="46" y="40" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
        Participation.pdf
      </text>
      <circle cx="132" cy="50" r="6" fill="#10B981" />
      <path d="M129 50 l2 2 l4 -4" fill="none" stroke="#FFF" strokeWidth="1.6" strokeLinecap="round" />
    </g>

    {/* Winner PDF Card */}
    <g transform="translate(18, 100)">
      <rect width="148" height="66" rx="10" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
      <rect x="10" y="12" width="28" height="36" rx="4" fill="#FFFBEB" stroke="#FCD34D" />
      <text x="24" y="34" textAnchor="middle" fill="#D97706" fontSize="9" fontWeight="700" fontFamily="sans-serif">
        PDF
      </text>
      <text x="46" y="25" fill="#0F172A" fontSize="10" fontWeight="700" fontFamily="sans-serif">
        Winner
      </text>
      <rect x="108" y="14" width="22" height="15" rx="4" fill="#FEF3C7" />
      <text x="119" y="24.5" textAnchor="middle" fill="#B45309" fontSize="9" fontWeight="700" fontFamily="sans-serif">
        W
      </text>
      <text x="46" y="40" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
        Top_Creator.pdf
      </text>
      <circle cx="132" cy="50" r="6" fill="#10B981" />
      <path d="M129 50 l2 2 l4 -4" fill="none" stroke="#FFF" strokeWidth="1.6" strokeLinecap="round" />
    </g>

    {/* Signature PNG Auto-Crop Modal Mini Illustration */}
    <g transform="translate(184, 22)">
      <rect width="158" height="144" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <text x="12" y="20" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
        Crop Signature PNG
      </text>
      <rect x="92" y="9" width="56" height="15" rx="7.5" fill="#EFF6FF" />
      <text x="120" y="19" textAnchor="middle" fill="#2563EB" fontSize="7.5" fontWeight="600" fontFamily="sans-serif">
        Auto-Trim
      </text>

      {/* Transparency checkerboard stage */}
      <rect x="12" y="30" width="134" height="82" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />
      <rect x="12" y="30" width="134" height="82" rx="6" fill="url(#tut-checker)" opacity="0.6" />

      {/* Dimmed margins outside crop box */}
      <rect x="12" y="30" width="134" height="18" fill="#0F172A" opacity="0.18" />
      <rect x="12" y="94" width="134" height="18" fill="#0F172A" opacity="0.18" />
      <rect x="12" y="48" width="16" height="46" fill="#0F172A" opacity="0.18" />
      <rect x="130" y="48" width="16" height="46" fill="#0F172A" opacity="0.18" />

      {/* Crop Box tightly hugging signature ink */}
      <rect x="28" y="48" width="102" height="46" fill="none" stroke="#2563EB" strokeWidth="1.8" />
      {/* Cursive signature stroke */}
      <path
        d="M39 78 C46 56, 56 56, 54 75 C52 84, 65 62, 74 68 C80 72, 82 80, 92 70 C100 62, 108 75, 120 68"
        fill="none"
        stroke="#0F172A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 4 Crop Corner Handles */}
      <circle cx="28" cy="48" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="130" cy="48" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="28" cy="94" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="130" cy="94" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />

      {/* Apply button */}
      <rect x="74" y="119" width="72" height="17" rx="6" fill="#2563EB" />
      <text x="110" y="130.5" textAnchor="middle" fill="#FFF" fontSize="8" fontWeight="600" fontFamily="sans-serif">
        Apply & Save
      </text>
    </g>
  </svg>
);

const Step2NamesIllustration: React.FC = () => (
  <svg
    viewBox="0 0 360 190"
    className="h-auto w-full rounded-xl bg-gradient-to-br from-slate-50 to-amber-50/40"
    role="img"
    aria-label="Illustration showing how Kumar, W routes to Winner certificate and Suresh, P routes to Participant certificate"
  >
    {/* Input Textarea Card */}
    <g transform="translate(16, 24)">
      <rect width="150" height="142" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <text x="12" y="20" fill="#0F172A" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
        Paste Names & Type
      </text>
      <rect x="10" y="29" width="130" height="102" rx="8" fill="#F8FAFC" stroke="#E2E8F0" />

      {/* Row 1: Kumar, W */}
      <rect x="16" y="38" width="118" height="22" rx="5" fill="#FFFBEB" stroke="#FDE68A" />
      <text x="23" y="52.5" fill="#0F172A" fontSize="9.5" fontFamily="monospace" fontWeight="600">
        Kumar,
      </text>
      <rect x="104" y="42" width="24" height="14" rx="4" fill="#F59E0B" />
      <text x="116" y="52" textAnchor="middle" fill="#FFF" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
        W
      </text>

      {/* Row 2: Suresh, P */}
      <rect x="16" y="68" width="118" height="22" rx="5" fill="#EFF6FF" stroke="#BFDBFE" />
      <text x="23" y="82.5" fill="#0F172A" fontSize="9.5" fontFamily="monospace" fontWeight="600">
        Suresh,
      </text>
      <rect x="104" y="72" width="24" height="14" rx="4" fill="#2563EB" />
      <text x="116" y="82" textAnchor="middle" fill="#FFF" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
        P
      </text>

      {/* Row 3: Ananya, W */}
      <rect x="16" y="98" width="118" height="22" rx="5" fill="#FFFBEB" stroke="#FDE68A" />
      <text x="23" y="112.5" fill="#0F172A" fontSize="9.5" fontFamily="monospace" fontWeight="600">
        Ananya,
      </text>
      <rect x="104" y="102" width="24" height="14" rx="4" fill="#F59E0B" />
      <text x="116" y="112" textAnchor="middle" fill="#FFF" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
        W
      </text>
    </g>

    {/* Connecting routing arrows */}
    <path
      d="M168 72 C190 72, 188 55, 210 55"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeDasharray="4 3"
    />
    <polygon points="210,51 217,55 210,59" fill="#F59E0B" />

    <path
      d="M168 103 C190 103, 188 130, 210 130"
      fill="none"
      stroke="#2563EB"
      strokeWidth="2"
      strokeDasharray="4 3"
    />
    <polygon points="210,126 217,130 210,134" fill="#2563EB" />

    {/* Winner Mini Certificate Output */}
    <g transform="translate(220, 22)">
      <rect width="124" height="68" rx="8" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.6" />
      <rect x="24" y="10" width="76" height="16" rx="4" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1" />
      <text x="62" y="21" textAnchor="middle" fill="#B45309" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
        TOP CREATOR (W)
      </text>
      <text x="62" y="42" textAnchor="middle" fill="#000000" fontSize="11" fontWeight="700" fontFamily="sans-serif">
        Kumar
      </text>
      <line x1="22" y1="45" x2="102" y2="45" stroke="#94A3B8" strokeWidth="0.9" />
      <line x1="14" y1="59" x2="40" y2="59" stroke="#CBD5E1" strokeWidth="0.9" />
      <line x1="84" y1="59" x2="110" y2="59" stroke="#CBD5E1" strokeWidth="0.9" />
    </g>

    {/* Participant Mini Certificate Output */}
    <g transform="translate(220, 100)">
      <rect width="124" height="68" rx="8" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="1.6" />
      <rect x="20" y="10" width="84" height="16" rx="4" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1" />
      <text x="62" y="21" textAnchor="middle" fill="#1D4ED8" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
        PARTICIPATION (P)
      </text>
      <text x="62" y="42" textAnchor="middle" fill="#000000" fontSize="11" fontWeight="700" fontFamily="sans-serif">
        Suresh
      </text>
      <line x1="22" y1="45" x2="102" y2="45" stroke="#94A3B8" strokeWidth="0.9" />
      <line x1="14" y1="59" x2="40" y2="59" stroke="#CBD5E1" strokeWidth="0.9" />
      <line x1="84" y1="59" x2="110" y2="59" stroke="#CBD5E1" strokeWidth="0.9" />
    </g>
  </svg>
);

const Step3AlignResizeIllustration: React.FC = () => (
  <svg
    viewBox="0 0 360 190"
    className="h-auto w-full rounded-xl bg-gradient-to-br from-slate-50 to-pink-50/40"
    role="img"
    aria-label="Illustration showing drag corner resize handles, magnetic pink snap guides, and direct pixel input"
  >
    {/* Mini Certificate Canvas */}
    <g transform="translate(24, 16)">
      <rect width="234" height="158" rx="10" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="3" />

      {/* Center Magnetic Snap Line (Pink) */}
      <line x1="117" y1="4" x2="117" y2="154" stroke="#EC4899" strokeWidth="1.2" strokeDasharray="4 3" />
      {/* Bottom Date <-> Signature Horizontal Snap Line (Pink) */}
      <line x1="4" y1="132" x2="230" y2="132" stroke="#EC4899" strokeWidth="1.2" strokeDasharray="4 3" />
      {/* Symmetric Mirror X Snap Lines for Date & Signature */}
      <line x1="48" y1="100" x2="48" y2="152" stroke="#EC4899" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
      <line x1="186" y1="100" x2="186" y2="152" stroke="#EC4899" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />

      {/* Snap badge */}
      <rect x="8" y="8" width="76" height="14" rx="7" fill="#DB2777" />
      <text x="46" y="17.5" textAnchor="middle" fill="#FFF" fontSize="7" fontWeight="700" fontFamily="sans-serif">
        Snapped: Center
      </text>

      {/* Selected Name Box with 4 Corner Resize Handles */}
      <rect
        x="48"
        y="56"
        width="138"
        height="34"
        rx="4"
        fill="#3B82F6"
        fillOpacity="0.08"
        stroke="#2563EB"
        strokeWidth="1.5"
      />
      <text x="117" y="79" textAnchor="middle" fill="#000000" fontSize="16" fontWeight="700" fontFamily="sans-serif">
        Ananya Sharma
      </text>
      {/* Floating Size Pill */}
      <rect x="85" y="42" width="64" height="14" rx="7" fill="#2563EB" />
      <text x="117" y="51.5" textAnchor="middle" fill="#FFF" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
        Size: 28 px
      </text>

      {/* 4 Corner Handles */}
      <circle cx="48" cy="56" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="186" cy="56" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="48" cy="90" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />
      <circle cx="186" cy="90" r="3.5" fill="#FFF" stroke="#2563EB" strokeWidth="1.8" />

      {/* Diagonal outward arrow cue */}
      <path d="M192 50 l9 -9 m-6 0 h6 v6" fill="none" stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round" />

      {/* Date & Signature snapped on same bottom line */}
      <text x="48" y="130" textAnchor="middle" fill="#000000" fontSize="8.5" fontWeight="600" fontFamily="sans-serif">
        03 Dec 2026
      </text>
      <line x1="22" y1="135" x2="74" y2="135" stroke="#94A3B8" strokeWidth="0.9" />
      <text x="48" y="144" textAnchor="middle" fill="#64748B" fontSize="7" fontFamily="sans-serif">
        Date
      </text>

      <path
        d="M168 128 C173 118, 180 120, 184 127 C189 121, 196 128, 203 122"
        fill="none"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line x1="160" y1="135" x2="212" y2="135" stroke="#94A3B8" strokeWidth="0.9" />
      <text x="186" y="144" textAnchor="middle" fill="#64748B" fontSize="7" fontFamily="sans-serif">
        Signature
      </text>
    </g>

    {/* Right-side mini Direct PX & Nudge Card */}
    <g transform="translate(270, 26)">
      <rect width="74" height="62" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <text x="37" y="18" textAnchor="middle" fill="#64748B" fontSize="7.5" fontWeight="600" fontFamily="sans-serif">
        Direct Size
      </text>
      <rect x="10" y="25" width="54" height="24" rx="6" fill="#F8FAFC" stroke="#2563EB" strokeWidth="1.4" />
      <text x="30" y="40.5" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="700" fontFamily="monospace">
        28
      </text>
      <text x="53" y="40.5" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="monospace">
        px
      </text>
    </g>

    <g transform="translate(270, 100)">
      <rect width="74" height="62" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      <text x="37" y="17" textAnchor="middle" fill="#64748B" fontSize="7.5" fontWeight="600" fontFamily="sans-serif">
        Arrow Nudge
      </text>
      <rect x="28" y="23" width="18" height="14" rx="3" fill="#F1F5F9" stroke="#CBD5E1" />
      <text x="37" y="33" textAnchor="middle" fill="#334155" fontSize="9" fontFamily="sans-serif">
        ↑
      </text>
      <rect x="8" y="40" width="18" height="14" rx="3" fill="#F1F5F9" stroke="#CBD5E1" />
      <text x="17" y="50" textAnchor="middle" fill="#334155" fontSize="9" fontFamily="sans-serif">
        ←
      </text>
      <rect x="28" y="40" width="18" height="14" rx="3" fill="#F1F5F9" stroke="#CBD5E1" />
      <text x="37" y="50" textAnchor="middle" fill="#334155" fontSize="9" fontFamily="sans-serif">
        ↓
      </text>
      <rect x="48" y="40" width="18" height="14" rx="3" fill="#F1F5F9" stroke="#CBD5E1" />
      <text x="57" y="50" textAnchor="middle" fill="#334155" fontSize="9" fontFamily="sans-serif">
        →
      </text>
    </g>
  </svg>
);

const Step4ExportIllustration: React.FC = () => (
  <svg
    viewBox="0 0 360 190"
    className="h-auto w-full rounded-xl bg-gradient-to-br from-slate-50 to-emerald-50/50"
    role="img"
    aria-label="Illustration showing Test 1 PDF button and Download ZIP folder output with Winners and Participants folders"
  >
    {/* Left action buttons */}
    <g transform="translate(18, 36)">
      <rect width="114" height="34" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
      <text x="57" y="20.5" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="700" fontFamily="sans-serif">
        Test 1 PDF
      </text>
      <text x="57" y="48" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
        Spot-check alignment first
      </text>

      <rect y="68" width="114" height="38" rx="10" fill="#2563EB" />
      <text x="57" y="90.5" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700" fontFamily="sans-serif">
        Download ZIP
      </text>
      <text x="57" y="120" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
        Bulk vector PDFs
      </text>
    </g>

    {/* Arrow to ZIP archive */}
    <path d="M138 122 H166" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
    <polygon points="164,117 173,122 164,127" fill="#10B981" />

    {/* ZIP Output Tree Card */}
    <g transform="translate(178, 18)">
      <rect width="164" height="154" rx="12" fill="#FFFFFF" stroke="#10B981" strokeWidth="1.5" />
      <rect width="164" height="30" rx="12" fill="#ECFDF5" />
      <rect y="18" width="164" height="12" fill="#ECFDF5" />
      <text x="12" y="19" fill="#065F46" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
        GSA_Certificates.zip
      </text>

      {/* Folder: Winners */}
      <g transform="translate(12, 42)">
        <rect width="12" height="9" rx="2" fill="#F59E0B" />
        <text x="18" y="8" fill="#0F172A" fontSize="9" fontWeight="700" fontFamily="sans-serif">
          Winners/
        </text>
        <text x="18" y="23" fill="#475569" fontSize="8.2" fontFamily="monospace">
          Kumar - Winner.pdf
        </text>
        <text x="18" y="36" fill="#475569" fontSize="8.2" fontFamily="monospace">
          Ananya - Winner.pdf
        </text>
      </g>

      {/* Folder: Participants */}
      <g transform="translate(12, 96)">
        <rect width="12" height="9" rx="2" fill="#3B82F6" />
        <text x="18" y="8" fill="#0F172A" fontSize="9" fontWeight="700" fontFamily="sans-serif">
          Participants/
        </text>
        <text x="18" y="23" fill="#475569" fontSize="8.2" fontFamily="monospace">
          Suresh - Participant.pdf
        </text>
        <text x="18" y="36" fill="#475569" fontSize="8.2" fontFamily="monospace">
          Rohan - Participant.pdf
        </text>
      </g>
    </g>
  </svg>
);

const ProductUnderstandingMapIllustration: React.FC = () => (
  <svg
    viewBox="0 0 460 220"
    className="h-auto w-full rounded-xl bg-white"
    role="img"
    aria-label="Annotated map showing where every Product Understanding input appears on the certificate"
  >
    {/* Certificate border */}
    <rect x="8" y="8" width="444" height="204" rx="10" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="5" />
    {/* Title box */}
    <rect x="132" y="22" width="196" height="36" rx="8" fill="#F8FAFC" stroke="#3B82F6" strokeWidth="1.5" />
    <text x="230" y="37" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="600" fontFamily="sans-serif">
      Certificate of
    </text>
    <text x="230" y="51" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="sans-serif">
      Participation
    </text>

    {/* 1. Participant Name */}
    <rect x="116" y="70" width="228" height="20" rx="5" fill="#EFF6FF" stroke="#3B82F6" strokeDasharray="3 2" />
    <text x="230" y="83" textAnchor="middle" fill="#1D4ED8" fontSize="10.5" fontWeight="700" fontFamily="sans-serif">
      1. Participant Name(s)
    </text>
    <text x="230" y="102" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
      This is to certify that the above-mentioned participant has actively
    </text>

    {/* 2. Participated In */}
    <text x="116" y="122" textAnchor="end" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
      participated in
    </text>
    <rect x="122" y="110" width="176" height="17" rx="4" fill="#ECFDF5" stroke="#10B981" strokeDasharray="3 2" />
    <text x="210" y="121.5" textAnchor="middle" fill="#047857" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      2. Participated In (Event / Workshop)
    </text>
    <text x="304" y="122" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
      conducted under the
    </text>

    {/* 3. Semester 2 at */}
    <text x="278" y="145" textAnchor="end" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
      Google Student Ambassador Program 2026 – Semester 2 at
    </text>
    <rect x="284" y="133" width="144" height="17" rx="4" fill="#FFFBEB" stroke="#F59E0B" strokeDasharray="3 2" />
    <text x="356" y="144.5" textAnchor="middle" fill="#B45309" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      3. College / Venue
    </text>

    {/* Bottom row: 4 Date, 5 Initiative Name, 6 Authorized Signature */}
    <rect x="44" y="168" width="96" height="18" rx="4" fill="#F1F5F9" stroke="#64748B" strokeDasharray="3 2" />
    <text x="92" y="180" textAnchor="middle" fill="#0F172A" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      4. Date
    </text>
    <text x="92" y="198" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
      Date
    </text>

    <rect x="180" y="168" width="100" height="18" rx="4" fill="#F5F3FF" stroke="#8B5CF6" strokeDasharray="3 2" />
    <text x="230" y="180" textAnchor="middle" fill="#6D28D9" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      5. Initiative Name
    </text>
    <text x="230" y="198" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
      Initiative Name
    </text>

    <rect x="318" y="164" width="98" height="22" rx="4" fill="#FDF2F8" stroke="#EC4899" strokeDasharray="3 2" />
    <text x="367" y="178" textAnchor="middle" fill="#BE185D" fontSize="8" fontWeight="700" fontFamily="sans-serif">
      6. Signature PNG
    </text>
    <text x="367" y="198" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
      Authorized Signature
    </text>
  </svg>
);

const ProductTrialsMapIllustration: React.FC = () => (
  <svg
    viewBox="0 0 460 220"
    className="h-auto w-full rounded-xl bg-white"
    role="img"
    aria-label="Annotated map showing where every Product Trials input appears on Participant and Winner certificates"
  >
    <rect x="8" y="8" width="444" height="204" rx="10" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="5" />
    <rect x="118" y="24" width="224" height="42" rx="8" fill="#F8FAFC" stroke="#3B82F6" strokeWidth="1.5" />
    <text x="230" y="41" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="600" fontFamily="sans-serif">
      Certificate of Participation / Top Creator
    </text>
    <text x="230" y="56" textAnchor="middle" fill="#2563EB" fontSize="11" fontWeight="700" fontFamily="sans-serif">
      Monthly Product Trial Challenge
    </text>

    <text x="230" y="83" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="sans-serif">
      This is to certify that / Awarded to
    </text>

    {/* 1. Name from "Name, W" or "Name, P" */}
    <rect x="104" y="92" width="252" height="24" rx="5" fill="#EFF6FF" stroke="#3B82F6" strokeDasharray="3 2" />
    <text x="230" y="107.5" textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="700" fontFamily="sans-serif">
      1. Name (auto-routed by , W or , P)
    </text>

    {/* Body placeholder lines */}
    <rect x="96" y="128" width="268" height="6" rx="3" fill="#E2E8F0" />
    <rect x="128" y="140" width="204" height="6" rx="3" fill="#E2E8F0" />

    {/* Bottom row: 2 Date, 3 Signature */}
    <rect x="44" y="166" width="102" height="20" rx="4" fill="#F1F5F9" stroke="#64748B" strokeDasharray="3 2" />
    <text x="95" y="179" textAnchor="middle" fill="#0F172A" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      2. Certificate Date
    </text>
    <text x="95" y="198" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
      Date
    </text>

    <rect x="314" y="163" width="102" height="23" rx="4" fill="#FDF2F8" stroke="#EC4899" strokeDasharray="3 2" />
    <text x="365" y="178" textAnchor="middle" fill="#BE185D" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
      3. Signature PNG
    </text>
    <text x="365" y="198" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="sans-serif">
      Signature
    </text>
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Main Tutorial Section Component                                            */
/* -------------------------------------------------------------------------- */

export const TutorialSection: React.FC<TutorialSectionProps> = ({ onStartMode }) => {
  const steps = [
    {
      num: 1,
      title: 'Upload Monthly Templates & Crop Signature',
      accent: 'bg-blue-600',
      illustration: <Step1UploadIllustration />,
      bullets: [
        'Upload your monthly PDF, PNG, or JPG templates (PDFs stay 100% lossless vector quality).',
        'Upload a transparent PNG signature — the built-in cropper automatically trims empty margins around your signature ink.',
        'Everything is auto-saved in your browser so you don’t have to re-upload every session.',
      ],
    },
    {
      num: 2,
      title: 'Enter Details & Paste Participant Names',
      accent: 'bg-amber-500',
      illustration: <Step2NamesIllustration />,
      bullets: [
        'For Product Trials, enter the Date and paste names as "Kumar, W" (Winner) or "Suresh, P" (Participant) — one per line, comma-separated, or imported from CSV.',
        'For Product Understanding, fill in Participated In, College/Venue, Initiative Name, Date, and paste 1 or 100+ names.',
        'Click any name in the parsed list to preview that person’s exact certificate.',
      ],
    },
    {
      num: 3,
      title: 'Align & Resize Visually on the Preview',
      accent: 'bg-pink-600',
      illustration: <Step3AlignResizeIllustration />,
      bullets: [
        'Default positions are pre-calibrated for GSA 2026 templates. If a new month shifts a line, just drag any field right on the certificate.',
        'Pink magnetic snap guides automatically align elements to Center (50%), match row baselines, and mirror Date ↔ Signature symmetrically.',
        'Drag any of the 4 blue corner handles outward to expand or inward to shrink — or type exact px values directly in the calibration bar.',
      ],
    },
    {
      num: 4,
      title: 'Spot-Check 1 PDF & Download Full ZIP',
      accent: 'bg-emerald-600',
      illustration: <Step4ExportIllustration />,
      bullets: [
        'Click "Test 1 PDF" first to download a single certificate and verify font size and alignment.',
        'Long names and college names automatically shrink to stay inside their printed line.',
        'Click "Download ZIP" to export every participant’s individual PDF bundled cleanly into Winners/ and Participants/ folders.',
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-6 sm:px-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-blue-500/10 via-amber-400/10 to-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/15">
              <Sparkles className="h-3.5 w-3.5" />
              First-Time Visual Guide
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How to Generate GSA Certificates in 4 Simple Steps
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Never used this tool before? Follow the illustrated walkthrough below.
              You can generate dozens of crisp, ready-to-share Winner and Participant
              PDFs in under a minute — right inside your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onStartMode('product-trials')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <Trophy className="h-4 w-4" />
              Start Product Trials
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onStartMode('product-understanding')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              <BookOpen className="h-4 w-4" />
              Start Product Understanding
            </button>
          </div>
        </div>
      </div>

      {/* 4 Illustrated Step Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {steps.map((step) => (
          <div
            key={step.num}
            className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-blue-200 hover:shadow-sm"
          >
            <div className="mb-4 flex items-center gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs ${step.accent}`}
              >
                {step.num}
              </span>
              <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
            </div>

            <div className="mb-4 overflow-hidden rounded-xl border border-slate-100">
              {step.illustration}
            </div>

            <ul className="mt-auto space-y-2 text-xs leading-relaxed text-slate-600">
              {step.bullets.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Visual Field Maps: Where Every Input Goes */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Where Each Input Goes on Your Certificates
            </h3>
            <p className="text-xs text-slate-500">
              Visual cheat sheet comparing the two GSA certificate types
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Product Trials Map */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <h4 className="text-sm font-bold text-slate-900">
                  Product Trials (Participant & Winner)
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onStartMode('product-trials')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open Tab →
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-2">
              <ProductTrialsMapIllustration />
            </div>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <strong className="text-slate-800">Format example:</strong>{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-amber-700 ring-1 ring-amber-200">
                Kumar, W
              </code>{' '}
              uses the Winner template, while{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-blue-700 ring-1 ring-blue-200">
                Suresh, P
              </code>{' '}
              uses the Participant template.
            </div>
          </div>

          {/* Product Understanding Map */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Product Understanding (6 Fields)
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onStartMode('product-understanding')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open Tab →
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-2">
              <ProductUnderstandingMapIllustration />
            </div>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <strong className="text-slate-800">Bulk tip:</strong> Fill fields 2–6 once,
              then paste all participant names (one per line or comma-separated) to
              generate the entire batch in one ZIP.
            </div>
          </div>
        </div>
      </div>

      {/* Handy Shortcuts & Pro Tips Footer Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
            <Keyboard className="h-4 w-4 text-blue-600" />
            Keyboard & Mouse Tips
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            <li>
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                ← ↑ ↓ →
              </kbd>{' '}
              Micro-nudge selected field (0.15%)
            </li>
            <li>
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                Shift + Arrows
              </kbd>{' '}
              Faster 1% nudge
            </li>
            <li>
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                Shift + Drag
              </kbd>{' '}
              Temporarily bypass magnetic snap
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
            <FolderArchive className="h-4 w-4 text-amber-600" />
            Save Monthly Sets
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Click <strong>Monthly Sets</strong> in the top-right bar to save each
            month’s templates and calibrated positions (e.g.,{' '}
            <em>“March 2026 — Game On”</em>) so you can switch back anytime with 1 click.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            100% Private & Local
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Your certificate templates, participant names, and signature PNG never leave
            your computer — all PDF rendering and ZIP packaging happens directly inside
            your browser.
          </p>
        </div>
      </div>
    </div>
  );
};
