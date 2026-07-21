import { useState, type ChangeEvent } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  ApiError,
  debugExtraction,
  type DebugExtractionResult,
} from '../api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { cn } from '../lib/utils';

/**
 * ⚠️ PANNEAU TEMPORAIRE — OUTIL DE DEBUG. À SUPPRIMER AVANT PRODUCTION.
 * Affiche le texte brut du PDF (tel quel) et ce que T1 a capturé, pour diagnostiquer
 * les erreurs d'ancrage et améliorer les regex d'extraction.
 */
export function DebugPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [numeroDpe, setNumeroDpe] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DebugExtractionResult | null>(null);
  const [revealWhitespace, setRevealWhitespace] = useState(false);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
  };

  const run = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('dpe', file);
      if (numeroDpe.trim()) fd.append('numeroDpe', numeroDpe.trim());
      setResult(await debugExtraction(fd));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erreur réseau : API injoignable.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="border-amber-300 bg-amber-50 text-amber-800 flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold">
        <AlertTriangle className="size-4" />
        Outil de debug temporaire — texte brut du PDF + captures T1.
      </div>

      <Card>
        <CardContent>
          <div className="mb-3">
            <Label className="mb-1.5 block">Rapport DPE (PDF)</Label>
            <Input type="file" accept="application/pdf,.pdf" onChange={onFile} />
            {file && (
              <small className="text-muted-foreground mt-1.5 block">
                Sélectionné : {file.name}
              </small>
            )}
          </div>
          <div className="mb-3">
            <Label className="mb-1.5 block">
              N° DPE
              <em className="text-muted-foreground ml-1 font-normal not-italic">
                — facultatif (teste la source ADEME)
              </em>
            </Label>
            <Input
              type="text"
              maxLength={13}
              value={numeroDpe}
              placeholder="ex. 2287E0334980E"
              onChange={(e) => setNumeroDpe(e.target.value)}
            />
          </div>
          <Button type="button" disabled={!file || loading} onClick={run}>
            Extraire le texte brut
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <p className="text-muted-foreground flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Lecture du PDF…
        </p>
      )}
      {error && (
        <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border p-3">
          <strong>Erreur</strong>
          <p className="mt-1.5">{error}</p>
        </div>
      )}

      {result && (
        <>
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <p className="text-sm">
              <strong>{result.filename ?? 'PDF'}</strong> — {result.byteSize} o,{' '}
              {result.charCount} caractères de texte.{' '}
              {result.hasTextLayer ? (
                <span className="text-primary font-semibold">couche texte présente ✓</span>
              ) : (
                <Badge variant="warning">
                  aucune couche texte (PDF scanné ? → relève de l'OCR / T6)
                </Badge>
              )}
            </p>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-semibold">Champs capturés par T1</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-muted-foreground border-b py-1.5 pr-2 text-left text-xs font-normal uppercase tracking-wide">
                      Champ
                    </th>
                    <th className="text-muted-foreground border-b py-1.5 pr-2 text-left text-xs font-normal uppercase tracking-wide">
                      Valeur
                    </th>
                    <th className="text-muted-foreground border-b py-1.5 pr-2 text-left text-xs font-normal uppercase tracking-wide">
                      Conf.
                    </th>
                    <th className="text-muted-foreground border-b py-1.5 pr-2 text-left text-xs font-normal uppercase tracking-wide">
                      Source
                    </th>
                    <th className="text-muted-foreground border-b py-1.5 pr-2 text-left text-xs font-normal uppercase tracking-wide">
                      Fragment ancré (raw)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.extracted.map((row) => (
                    <tr
                      key={row.field}
                      className={cn(
                        row.value == null
                          ? 'text-muted-foreground bg-slate-50'
                          : row.confidence < 0.5
                            ? 'bg-amber-50'
                            : '',
                      )}
                    >
                      <td className="border-b py-1.5 pr-2 align-top">{row.field}</td>
                      <td className="border-b py-1.5 pr-2 align-top">{row.value ?? '—'}</td>
                      <td className="border-b py-1.5 pr-2 align-top">
                        {row.value == null ? '' : row.confidence.toFixed(2)}
                      </td>
                      <td className="border-b py-1.5 pr-2 align-top">{row.source ?? ''}</td>
                      <td className="max-w-[280px] border-b py-1.5 pr-2 align-top font-mono text-xs break-words">
                        {row.raw ?? ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground mt-2 text-xs">
              <span className="mr-1 inline-block size-3 rounded-sm border bg-slate-50 align-middle" />{' '}
              non trouvé&nbsp;&nbsp;
              <span className="mr-1 inline-block size-3 rounded-sm border border-amber-300 bg-amber-50 align-middle" />{' '}
              confiance &lt; 0,5 (dérivé / ancre faible)
            </p>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Texte brut (pdf-parse, non transformé)</h3>
              <label className="inline-flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={revealWhitespace}
                  onChange={(e) => setRevealWhitespace(e.target.checked)}
                />
                Révéler les espaces / sauts de ligne
              </label>
            </div>
            <pre className="mt-3 max-h-[60vh] overflow-auto rounded-md bg-slate-900 p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words text-slate-200">
              {revealWhitespace ? reveal(result.rawText) : result.rawText}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}

/** Rend visibles espaces, tabulations, sauts de ligne et sauts de page. */
function reveal(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/\t/g, '→\t')
    .replace(/\f/g, '⎚\n')
    .replace(/ /g, '·')
    .replace(/\n/g, '¶\n');
}
