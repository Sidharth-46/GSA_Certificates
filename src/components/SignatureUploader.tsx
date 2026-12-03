import React, { useRef, useState } from 'react';
import { Crop, PenTool, Trash2, Upload } from 'lucide-react';
import type { StoredSignature } from '../types';

interface SignatureUploaderProps {
  signature?: StoredSignature;
  signatureDataUrl: string | null;
  onUpload: (file: File) => void;
  onCropExisting: () => void;
  onClear: () => void;
}

export const SignatureUploader: React.FC<SignatureUploaderProps> = ({
  signature,
  signatureDataUrl,
  onUpload,
  onCropExisting,
  onClear,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) {
      alert('Please upload a transparent PNG image for the signature.');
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
      className={`rounded-xl border p-3 transition-all ${
        dragOver ? 'border-blue-500 bg-blue-50/70' : 'border-slate-200 bg-white'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <PenTool className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-800">
              Signature Image (PNG)
            </div>
            <div className="text-[11px] text-slate-500">
              Crop on upload · Transparent PNG saved locally
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <Upload className="h-3.5 w-3.5" />
            {signature ? 'Replace' : 'Upload PNG'}
          </button>
          {signature && (
            <>
              <button
                type="button"
                onClick={onCropExisting}
                title="Crop signature"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
              >
                <Crop className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onClear}
                title="Remove signature"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {signature && signatureDataUrl && (
        <div
          className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-3 py-2"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
            backgroundSize: '12px 12px',
            backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
            backgroundColor: '#ffffff',
          }}
        >
          <img
            src={signatureDataUrl}
            alt="Uploaded signature"
            className="max-h-10 max-w-[150px] object-contain"
          />
          <span className="truncate text-[11px] font-medium text-slate-500">
            {signature.fileName}
          </span>
        </div>
      )}
    </div>
  );
};
