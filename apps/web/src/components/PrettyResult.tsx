import { Copy } from 'lucide-react';
import { Button } from './ui/button';

interface Props {
  text: string;
  onCopied?: () => void;
}

export function PrettyResult({ text, onCopied }: Props) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onCopied?.();
    } catch {
      /* clipboard indisponible — silencieux */
    }
  };

  return (
    <div>
      <div className="border-input max-h-[600px] overflow-y-auto rounded-[10px] border bg-muted/40 p-5.5 text-[14.5px] leading-[1.75] whitespace-pre-wrap">
        {text}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          <Copy className="size-4" />
          Copier l'annonce
        </Button>
      </div>
    </div>
  );
}
