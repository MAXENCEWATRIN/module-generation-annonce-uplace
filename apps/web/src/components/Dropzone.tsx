import { useRef, useState, type DragEvent } from 'react';
import { FileText, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Zone de dépôt du PDF (drag & drop + clic), style maquette.
 * PDF uniquement (contrairement à la maquette qui acceptait aussi JPG/PNG) :
 * l'extraction back attend un rapport DPE au format PDF.
 */
export function Dropzone({ file, onFileChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = (f: File | undefined | null) => {
    if (!f) return;
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Format non supporté : déposez un PDF.');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('Fichier trop volumineux (max 10 Mo).');
      return;
    }
    setError(null);
    onFileChange(f);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    accept(e.dataTransfer.files?.[0]);
  };

  if (file) {
    return (
      <div className="border-primary bg-primary-soft flex items-center justify-between rounded-[10px] border px-4 py-3.5">
        <div className="flex items-center gap-2.5 text-[13.5px] font-medium">
          <FileText className="text-primary size-[18px]" />
          {file.name}
          <span className="text-muted-foreground font-normal">
            · {(file.size / 1024).toFixed(0)} Ko
          </span>
        </div>
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground cursor-pointer text-xs underline"
          onClick={() => {
            onFileChange(null);
            if (inputRef.current) inputRef.current.value = '';
          }}
        >
          Changer
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-5 py-9 text-center transition-colors',
          drag
            ? 'border-primary bg-primary-soft'
            : 'border-input bg-muted/40 hover:border-primary hover:bg-primary-soft',
        )}
      >
        <UploadCloud className="text-primary mb-2.5 size-8" />
        <strong className="text-[14.5px] font-semibold">Glissez votre DPE ici</strong>
        <p className="text-muted-foreground text-[13px]">PDF · jusqu'à 10 Mo</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => accept(e.target.files?.[0])}
        />
      </div>
      {error && (
        <p className="border-destructive/30 bg-destructive/10 text-destructive mt-2.5 rounded-md border px-3 py-2 text-[13px]">
          {error}
        </p>
      )}
    </>
  );
}
