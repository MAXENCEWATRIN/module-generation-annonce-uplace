import { useState } from 'react';
import { AlertTriangle, ArrowLeft, FileJson, Sparkles } from 'lucide-react';
import type { AnnonceDto } from '@uplace/shared';
import { ApiError, generateAnnonce, prettifyAnnonce } from './api';
import { AnnonceForm } from './components/AnnonceForm';
import { AnnonceResult } from './components/AnnonceResult';
import { PrettyResult } from './components/PrettyResult';
import { StepCard } from './components/StepCard';
import { Toast, useToast } from './components/Toast';
import { Button } from './components/ui/button';
import { Switch } from './components/ui/switch';
import { Textarea } from './components/ui/textarea';
import { Label } from './components/ui/label';
import { UPLACE_LOGO_DATA_URI } from './logo';
import { AdemeDebugPanel } from './debug/AdemeDebugPanel'; // ⚠️ TEMPORAIRE (debug)
import { DebugPanel } from './debug/DebugPanel'; // ⚠️ TEMPORAIRE (debug)
import { buildFormData, INITIAL_FORM, type FormState } from './form-state';

type View = 'main' | 'debug' | 'ademe';

/**
 * ⚠️ TEMPORAIRE (debug) — les panneaux de diagnostic ne sont rendus que si le build les
 * active. Ils appellent /api/debug/*, fermé par défaut en production côté API : sans ce
 * garde, un déploiement en ligne afficherait des onglets systématiquement en erreur.
 */
const DEBUG_PANELS_ENABLED = import.meta.env.VITE_ENABLE_DEBUG === 'true';

export function App() {
  const [view, setView] = useState<View>('main');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [dto, setDto] = useState<AnnonceDto | null>(null);
  const [pretty, setPretty] = useState<string | null>(null);
  const { message: toast, show: showToast } = useToast();

  const change = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const run = async (mode: 'dto' | 'pretty') => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setDto(null);
    setPretty(null);
    try {
      const fd = buildFormData(form, file);
      if (mode === 'dto') {
        setDto(await generateAnnonce(fd));
      } else {
        setPretty(await prettifyAnnonce(fd));
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err : new ApiError('Erreur réseau : API injoignable.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const resultStep = form.transactionType === 'RENTAL' ? 5 : 4;
  const canSubmit = file !== null && !loading;

  return (
    <div className="min-h-screen">
      <header className="bg-card flex items-center justify-between border-b px-7 py-3.5">
        <img src={UPLACE_LOGO_DATA_URI} alt="uplace" className="block h-8" />
      </header>

      {view === 'main' || !DEBUG_PANELS_ENABLED ? (
        <main className="mx-auto max-w-[880px] px-5 pt-8 pb-20">
          <div className="mb-6 text-center">
            <h1 className="text-[30px] font-bold tracking-tight">
              Créez votre annonce{' '}
              <span className="text-primary">à partir de votre DPE</span>
            </h1>
            <p className="text-muted-foreground mx-auto mt-2 max-w-[520px] text-[14.5px]">
              Déposez votre DPE, complétez les informations obligatoires, et l'annonce se
              rédige dans le respect de la réglementation française.
            </p>
          </div>

          <AnnonceForm state={form} file={file} onChange={change} onFileChange={setFile} />

          <StepCard step={resultStep} title="Votre annonce">
            <div className="border-input mb-4 rounded-[10px] border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="useAssistant" className="cursor-pointer text-sm font-medium">
                  Utiliser l'assistant d'annonce
                  <span className="text-muted-foreground ml-1 font-normal">
                    — accroche rédigée par l'IA
                  </span>
                </Label>
                <Switch
                  id="useAssistant"
                  checked={form.useAssistant}
                  onCheckedChange={(v) => change('useAssistant', v)}
                  aria-label="Utiliser l'assistant d'annonce"
                />
              </div>
              {form.useAssistant && (
                <div className="mt-3">
                  <Textarea
                    rows={3}
                    value={form.assistantBrief}
                    placeholder="Consigne pour l'assistant : ambiance, points forts à valoriser, ton souhaité… (facultatif)"
                    onChange={(e) => change('assistantBrief', e.target.value)}
                  />
                  <p className="text-muted-foreground mt-1.5 text-xs">
                    Seule l'accroche est générée ; les mentions légales et les infos
                    locatives restent inchangées. Repli automatique si l'IA est indisponible.
                  </p>
                </div>
              )}
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              <Button type="button" disabled={!canSubmit} onClick={() => void run('pretty')}>
                <Sparkles className="size-4" />
                Générer l'annonce
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!canSubmit}
                onClick={() => void run('dto')}
              >
                <FileJson className="size-4" />
                Voir le DTO (JSON)
              </Button>
            </div>

            {!file && (
              <p className="text-muted-foreground text-[13px]">
                Déposez d'abord le PDF du DPE (étape 2) pour activer la génération.
              </p>
            )}

            {loading && (
              <p className="text-muted-foreground flex items-center gap-2 text-[13.5px]">
                <span className="bg-primary size-2 animate-pulse rounded-full" />
                Génération en cours…
              </p>
            )}

            {error && (
              <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border p-3">
                <strong className="flex items-center gap-2">
                  <AlertTriangle className="size-4" />
                  {titleForError(error)}
                </strong>
                <p className="mt-1.5">{error.message}</p>
                {error.details.length > 1 && (
                  <ul className="mt-2 list-disc pl-5">
                    {error.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {!loading && !error && !dto && !pretty && file && (
              <p className="text-muted-foreground text-[13px] italic">
                L'annonce apparaîtra ici une fois générée.
              </p>
            )}

            {pretty && (
              <PrettyResult text={pretty} onCopied={() => showToast('Annonce copiée ✓')} />
            )}
            {dto && <AnnonceResult dto={dto} />}
          </StepCard>

          {DEBUG_PANELS_ENABLED && <DebugLinks onOpen={setView} />}
        </main>
      ) : (
        <main className="mx-auto max-w-[980px] px-5 pt-8 pb-20">
          <button
            type="button"
            onClick={() => setView('main')}
            className="text-muted-foreground hover:text-foreground mb-4 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium"
          >
            <ArrowLeft className="size-4" />
            Retour au générateur
          </button>
          {view === 'debug' ? <DebugPanel /> : <AdemeDebugPanel />}
        </main>
      )}

      <Toast message={toast} />
    </div>
  );
}

// ⚠️ TEMPORAIRE (debug) — liens vers les outils de diagnostic, à retirer avant fusion uplace-app.
function DebugLinks({ onOpen }: { onOpen: (v: View) => void }) {
  return (
    <footer className="text-muted-foreground mt-10 border-t pt-5 text-center text-xs">
      <span className="mr-2">Outils de diagnostic (temporaires) :</span>
      <button
        type="button"
        onClick={() => onOpen('debug')}
        className="hover:text-foreground cursor-pointer underline"
      >
        Debug PDF
      </button>
      <span className="mx-1.5">·</span>
      <button
        type="button"
        onClick={() => onOpen('ademe')}
        className="hover:text-foreground cursor-pointer underline"
      >
        ADEME
      </button>
    </footer>
  );
}

function titleForError(err: ApiError): string {
  if (err.title) return err.title; // Problem Details (RFC 9457) : titre fourni par l'API
  if (err.code === 'VALIDATION_ERROR') return 'Saisie invalide';
  return 'Erreur';
}
