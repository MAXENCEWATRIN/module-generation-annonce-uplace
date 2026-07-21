import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';

export function PrettyResult({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Annonce rédigée</h3>
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? (
            <>
              <Check className="size-4" />
              Copié
            </>
          ) : (
            <>
              <Copy className="size-4" />
              Copier
            </>
          )}
        </Button>
      </div>
      <Textarea className="mt-3 resize-y bg-slate-50" readOnly value={text} rows={16} />
    </div>
  );
}
