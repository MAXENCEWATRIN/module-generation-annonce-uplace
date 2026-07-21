import type { ChangeEvent } from 'react';
import type { FurnishingType, TransactionType } from '@uplace/shared';
import {
  CHARGE_MODE_LABELS,
  CHARGE_MODES,
  FURNISHING_LABELS,
  TRANSACTION_LABELS,
} from '../labels';
import type { FormState } from '../form-state';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select } from './ui/select';

interface Props {
  state: FormState;
  file: File | null;
  loading: boolean;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onFileChange: (file: File | null) => void;
  onGenerate: () => void;
  onPrettify: () => void;
}

export function AnnonceForm({
  state,
  file,
  loading,
  onChange,
  onFileChange,
  onGenerate,
  onPrettify,
}: Props) {
  const isRental = state.transactionType === 'RENTAL';

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    onFileChange(e.target.files?.[0] ?? null);
  };

  const canSubmit = file !== null && !loading;

  return (
    <Card>
      <CardContent>
        <form className="flex flex-col" onSubmit={(e) => e.preventDefault()}>
          <SectionTitle first>1. Le bien</SectionTitle>

          <Field label="Type de transaction">
            <div className="flex gap-4">
              {(Object.keys(TRANSACTION_LABELS) as TransactionType[]).map((t) => (
                <RadioLabel key={t}>
                  <input
                    type="radio"
                    name="transactionType"
                    className="accent-primary"
                    checked={state.transactionType === t}
                    onChange={() => onChange('transactionType', t)}
                  />
                  {TRANSACTION_LABELS[t]}
                </RadioLabel>
              ))}
            </div>
          </Field>

          {isRental && (
            <fieldset className="my-2 rounded-md border p-3.5">
              <legend className="px-1.5 font-semibold">
                2. Informations locatives (obligatoires)
              </legend>

              <Field label="Logement">
                <div className="flex gap-4">
                  {(Object.keys(FURNISHING_LABELS) as FurnishingType[]).map((f) => (
                    <RadioLabel key={f}>
                      <input
                        type="radio"
                        name="furnishing"
                        className="accent-primary"
                        checked={state.furnishing === f}
                        onChange={() => onChange('furnishing', f)}
                      />
                      {FURNISHING_LABELS[f]}
                    </RadioLabel>
                  ))}
                </div>
              </Field>

              <MoneyField
                label="Loyer mensuel (hors charges)"
                value={state.monthlyRentExcludingCharges}
                onChange={(v) => onChange('monthlyRentExcludingCharges', v)}
              />
              <MoneyField
                label="Charges locatives (par mois)"
                value={state.chargesAmount}
                onChange={(v) => onChange('chargesAmount', v)}
              />

              <Field label="Mode de règlement des charges">
                <Select
                  value={state.chargesSettlementMode}
                  onChange={(e) =>
                    onChange(
                      'chargesSettlementMode',
                      e.target.value as FormState['chargesSettlementMode'],
                    )
                  }
                >
                  {CHARGE_MODES.map((m) => (
                    <option key={m} value={m}>
                      {CHARGE_MODE_LABELS[m]}
                    </option>
                  ))}
                </Select>
              </Field>

              <MoneyField
                label="Honoraires TTC agence (à la charge du locataire)"
                value={state.agencyFeesTtc}
                onChange={(v) => onChange('agencyFeesTtc', v)}
              />
              <MoneyField
                label="Dépôt de garantie (si applicable)"
                value={state.securityDeposit}
                onChange={(v) => onChange('securityDeposit', v)}
                optional
              />
              <MoneyField
                label="Honoraires TTC état des lieux d'entrée (si applicable)"
                value={state.inventoryFeesEntry}
                onChange={(v) => onChange('inventoryFeesEntry', v)}
                optional
              />
            </fieldset>
          )}

          <SectionTitle>{isRental ? '3.' : '2.'} Rapport DPE (PDF)</SectionTitle>
          <Field label="Fichier du DPE">
            <Input type="file" accept="application/pdf,.pdf" onChange={handleFile} />
            {file && (
              <small className="text-muted-foreground mt-1.5 block">
                Sélectionné : {file.name}
              </small>
            )}
          </Field>
          <Field
            label="N° DPE"
            hint="facultatif (13 caractères, accélère et fiabilise via l'ADEME)"
          >
            <Input
              type="text"
              maxLength={13}
              value={state.numeroDpe}
              placeholder="ex. 2287E0334980E"
              onChange={(e) => onChange('numeroDpe', e.target.value)}
            />
          </Field>

          <SectionTitle>{isRental ? '4.' : '3.'} Présentation (texte uniquement)</SectionTitle>
          <Field label="Votre nom" hint="facultatif, sinon laissé en [NOM prénom] à compléter">
            <Input
              type="text"
              value={state.agentName}
              placeholder="ex. Julie Martin"
              onChange={(e) => onChange('agentName', e.target.value)}
            />
          </Field>
          <Field
            label="Nom de l'agence"
            hint="facultatif, sinon laissé en [agence] à compléter"
          >
            <Input
              type="text"
              value={state.agencyName}
              placeholder="ex. Immo Soleil"
              onChange={(e) => onChange('agencyName', e.target.value)}
            />
          </Field>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" variant="outline" disabled={!canSubmit} onClick={onGenerate}>
              Générer le DTO (JSON)
            </Button>
            <Button type="button" disabled={!canSubmit} onClick={onPrettify}>
              Générer l'annonce (texte)
            </Button>
          </div>
          {!file && (
            <small className="text-muted-foreground mt-1.5 block">
              Un fichier PDF est requis.
            </small>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function SectionTitle({
  children,
  first,
}: {
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <h2 className={`mb-2.5 border-b pb-1.5 text-base font-semibold ${first ? 'mt-0' : 'mt-4'}`}>
      {children}
    </h2>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-3">
      <Label className="mb-1.5 block">
        {label}
        {hint && <em className="text-muted-foreground ml-1 font-normal not-italic">— {hint}</em>}
      </Label>
      {children}
    </div>
  );
}

function RadioLabel({ children }: { children: React.ReactNode }) {
  return <label className="inline-flex items-center gap-1.5 text-sm font-normal">{children}</label>;
}

function MoneyField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  return (
    <Field label={label} hint={optional ? 'facultatif' : undefined}>
      <div className="relative flex items-center">
        <Input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={value}
          placeholder="0,00"
          className="pr-8"
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="text-muted-foreground pointer-events-none absolute right-3 text-sm">
          €
        </span>
      </div>
    </Field>
  );
}
