import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ApiError, debugAdeme, type AdemeRawResult } from '../api';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

/**
 * ⚠️ PANNEAU TEMPORAIRE — OUTIL DE DEBUG. À SUPPRIMER AVANT PRODUCTION.
 * Affiche la réponse BRUTE et complète de l'ADEME pour un n° DPE (tous les champs),
 * pour découvrir/affiner les champs exploitables.
 */
export function AdemeDebugPanel() {
  const [numeroDpe, setNumeroDpe] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AdemeRawResult | null>(null);

  const run = async () => {
    if (!numeroDpe.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await debugAdeme(numeroDpe.trim()));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erreur réseau : API injoignable.',
      );
    } finally {
      setLoading(false);
    }
  };

  const entries = result?.record
    ? Object.entries(result.record).sort((a, b) => a[0].localeCompare(b[0]))
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="border-amber-300 bg-amber-50 text-amber-800 flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold">
        <AlertTriangle className="size-4" />
        Outil de debug temporaire — réponse brute de l'API ADEME.
      </div>

      <Card>
        <CardContent>
          <div className="mb-3">
            <Label className="mb-1.5 block">N° DPE (13 caractères)</Label>
            <Input
              type="text"
              maxLength={13}
              value={numeroDpe}
              placeholder="ex. 2611E0031228S"
              onChange={(e) => setNumeroDpe(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void run()}
            />
          </div>
          <Button type="button" disabled={!numeroDpe.trim() || loading} onClick={() => void run()}>
            Interroger l'ADEME
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <p className="text-muted-foreground flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          Appel ADEME…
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
              dataset <strong>{result.dataset}</strong> · ADEME{' '}
              {result.enabled ? (
                <span className="text-primary font-semibold">activée</span>
              ) : (
                <span className="text-muted-foreground font-semibold">désactivée</span>
              )}
              {result.httpStatus != null && <> · HTTP {result.httpStatus}</>}
              {result.total != null && <> · {result.total} résultat(s)</>}
            </p>

            {/* Erreur réseau / timeout */}
            {result.error && (
              <div className="border-destructive/30 bg-destructive/10 text-destructive mt-3 rounded-md border p-3">
                <strong>Appel impossible</strong>
                <p className="mt-1.5">{result.error}</p>
              </div>
            )}

            {/* Réponse HTTP non-2xx (ex. 429 quota, 5xx serveur) */}
            {result.httpStatus != null && result.httpStatus >= 300 && (
              <div className="border-destructive/30 bg-destructive/10 text-destructive mt-3 rounded-md border p-3">
                <strong>HTTP {result.httpStatus}</strong>
                <p className="mt-1.5">{result.message}</p>
                {result.ademeError && (
                  <pre className="mt-2 max-h-[60vh] overflow-auto rounded-md bg-slate-900 p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words text-slate-200">
                    {result.ademeError}
                  </pre>
                )}
              </div>
            )}

            {/* Réponse OK mais aucun résultat */}
            {result.httpStatus != null &&
              result.httpStatus < 300 &&
              result.total === 0 &&
              !result.error && (
                <p className="text-muted-foreground mt-3">
                  Aucun DPE trouvé pour ce numéro dans la base ADEME.
                </p>
              )}
          </div>

          {entries.length > 0 && (
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <h3 className="mb-3 text-lg font-semibold">Champs ADEME ({entries.length})</h3>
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
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(([key, value]) => (
                      <tr key={key}>
                        <td className="border-b py-1.5 pr-2 align-top">{key}</td>
                        <td className="max-w-[280px] border-b py-1.5 pr-2 align-top font-mono text-xs break-words">
                          {renderValue(value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result.record && (
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <details open>
                <summary className="cursor-pointer text-sm font-medium">JSON brut</summary>
                <pre className="mt-2 overflow-auto rounded-md bg-slate-900 p-3 text-xs text-slate-200">
                  {JSON.stringify(result.record, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function renderValue(value: unknown): string {
  if (value == null) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
