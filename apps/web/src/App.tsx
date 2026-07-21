import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { AnnonceDto } from '@uplace/shared';
import { ApiError, generateAnnonce, prettifyAnnonce } from './api';
import { AnnonceForm } from './components/AnnonceForm';
import { AnnonceResult } from './components/AnnonceResult';
import { PrettyResult } from './components/PrettyResult';
import { Badge } from './components/ui/badge';
import { cn } from './lib/utils';
import { AdemeDebugPanel } from './debug/AdemeDebugPanel'; // ⚠️ TEMPORAIRE (debug)
import { DebugPanel } from './debug/DebugPanel'; // ⚠️ TEMPORAIRE (debug)
import { buildFormData, INITIAL_FORM, type FormState } from './form-state';

type Tab = 'generate' | 'debug' | 'ademe';

export function App() {
  const [tab, setTab] = useState<Tab>('generate');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [dto, setDto] = useState<AnnonceDto | null>(null);
  const [pretty, setPretty] = useState<string | null>(null);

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
        err instanceof ApiError
          ? err
          : new ApiError('Erreur réseau : API injoignable.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 pb-16">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Générateur d'annonce immobilière
        </h1>
        <p className="text-muted-foreground mt-1">
          Déposez un rapport DPE (PDF), renseignez les informations obligatoires,
          puis générez le DTO ou l'annonce prête à publier.
        </p>
      </header>

      <nav className="mb-5 flex gap-1 border-b">
        <TabButton active={tab === 'generate'} onClick={() => setTab('generate')}>
          Génération
        </TabButton>
        <TabButton active={tab === 'debug'} onClick={() => setTab('debug')}>
          Debug PDF{' '}
          <Badge variant="warning" className="ml-1">
            TEMP
          </Badge>
        </TabButton>
        <TabButton active={tab === 'ademe'} onClick={() => setTab('ademe')}>
          ADEME{' '}
          <Badge variant="warning" className="ml-1">
            TEMP
          </Badge>
        </TabButton>
      </nav>

      {tab === 'debug' ? (
        <DebugPanel />
      ) : tab === 'ademe' ? (
        <AdemeDebugPanel />
      ) : (
        <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <AnnonceForm
            state={form}
            file={file}
            loading={loading}
            onChange={change}
            onFileChange={setFile}
            onGenerate={() => void run('dto')}
            onPrettify={() => void run('pretty')}
          />

          <section className="min-h-[200px] rounded-xl border bg-card p-6 shadow-sm">
            {loading && (
              <p className="text-muted-foreground flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Traitement en cours…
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

            {!loading && !error && !dto && !pretty && (
              <p className="text-muted-foreground">Le résultat s'affichera ici.</p>
            )}

            {dto && <AnnonceResult dto={dto} />}
            {pretty && <PrettyResult text={pretty} />}
          </section>
        </main>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold text-muted-foreground transition-colors',
        active && 'border-primary text-primary',
      )}
    >
      {children}
    </button>
  );
}

function titleForError(err: ApiError): string {
  if (err.title) return err.title; // Problem Details (RFC 9457) : titre fourni par l'API
  if (err.code === 'VALIDATION_ERROR') return 'Saisie invalide';
  return 'Erreur';
}
