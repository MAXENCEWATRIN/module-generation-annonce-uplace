import type {
  ChargeSettlementMode,
  FurnishingType,
  TransactionType,
} from '@uplace/shared';
import {
  CHARGE_MODE_LABELS,
  CHARGE_MODES,
  FURNISHING_LABELS,
  TRANSACTION_LABELS,
} from '../labels';
import type { FormState } from '../form-state';
import { StepCard } from './StepCard';
import { Dropzone } from './Dropzone';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { PillGroup, type PillOption } from './ui/pill-group';

interface Props {
  state: FormState;
  file: File | null;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  onFileChange: (file: File | null) => void;
}

const TRANSACTION_OPTIONS = (
  Object.keys(TRANSACTION_LABELS) as TransactionType[]
).map<PillOption<TransactionType>>((v) => ({ value: v, label: TRANSACTION_LABELS[v] }));

const FURNISHING_OPTIONS = (
  Object.keys(FURNISHING_LABELS) as FurnishingType[]
).map<PillOption<FurnishingType>>((v) => ({ value: v, label: FURNISHING_LABELS[v] }));

const CHARGE_MODE_OPTIONS = CHARGE_MODES.map<PillOption<ChargeSettlementMode>>((v) => ({
  value: v,
  label: CHARGE_MODE_LABELS[v],
}));

export function AnnonceForm({ state, file, onChange, onFileChange }: Props) {
  const isRental = state.transactionType === 'RENTAL';
  const presStep = isRental ? 4 : 3;

  return (
    <>
      <StepCard step={1} title="Type d'opération">
        <PillGroup
          name="Type d'opération"
          value={state.transactionType}
          options={TRANSACTION_OPTIONS}
          onChange={(v) => onChange('transactionType', v)}
        />
      </StepCard>

      <StepCard
        step={2}
        title="Rapport DPE"
        description="Déposez le PDF du diagnostic de performance énergétique. Les données sont extraites côté serveur (ADEME puis PDF)."
      >
        <Dropzone file={file} onFileChange={onFileChange} />
        <div className="mt-4">
          <FieldLabel
            htmlFor="numeroDpe"
            label="N° DPE"
            hint="facultatif (13 caractères — accélère et fiabilise via l'ADEME)"
          />
          <Input
            id="numeroDpe"
            type="text"
            maxLength={13}
            value={state.numeroDpe}
            placeholder="ex. 2287E0334980E"
            onChange={(e) => onChange('numeroDpe', e.target.value)}
          />
        </div>
      </StepCard>

      {isRental && (
        <StepCard
          step={3}
          title="Conditions de location"
          description="Mentions légalement obligatoires (loi n° 89-462)."
        >
          <div className="mb-4">
            <FieldLabel label="Logement" />
            <PillGroup
              name="Logement"
              value={state.furnishing}
              options={FURNISHING_OPTIONS}
              onChange={(v) => onChange('furnishing', v)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <MoneyField
              id="loyer"
              label="Loyer mensuel (hors charges)"
              value={state.monthlyRentExcludingCharges}
              onChange={(v) => onChange('monthlyRentExcludingCharges', v)}
            />
            <MoneyField
              id="charges"
              label="Charges locatives (par mois)"
              value={state.chargesAmount}
              onChange={(v) => onChange('chargesAmount', v)}
            />
            <MoneyField
              id="agencyFees"
              label="Honoraires TTC agence (à charge locataire)"
              value={state.agencyFeesTtc}
              onChange={(v) => onChange('agencyFeesTtc', v)}
            />
            <MoneyField
              id="deposit"
              label="Dépôt de garantie"
              value={state.securityDeposit}
              onChange={(v) => onChange('securityDeposit', v)}
              optional
            />
            <MoneyField
              id="inventoryFees"
              label="Honoraires TTC état des lieux d'entrée"
              value={state.inventoryFeesEntry}
              onChange={(v) => onChange('inventoryFeesEntry', v)}
              optional
            />
            <div>
              <FieldLabel label="Mode de règlement des charges" />
              <PillGroup
                name="Mode de règlement des charges"
                value={state.chargesSettlementMode}
                options={CHARGE_MODE_OPTIONS}
                onChange={(v) => onChange('chargesSettlementMode', v)}
              />
            </div>
          </div>
        </StepCard>
      )}

      <StepCard
        step={presStep}
        title="Présentation"
        description="Facultatif — utilisé uniquement pour le texte de l'annonce."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel
              htmlFor="agentName"
              label="Votre nom"
              hint="sinon laissé en [NOM prénom]"
            />
            <Input
              id="agentName"
              type="text"
              value={state.agentName}
              placeholder="ex. Julie Martin"
              onChange={(e) => onChange('agentName', e.target.value)}
            />
          </div>
          <div>
            <FieldLabel
              htmlFor="agencyName"
              label="Nom de l'agence"
              hint="sinon laissé en [agence]"
            />
            <Input
              id="agencyName"
              type="text"
              value={state.agencyName}
              placeholder="ex. Immo Soleil"
              onChange={(e) => onChange('agencyName', e.target.value)}
            />
          </div>
        </div>
      </StepCard>
    </>
  );
}

function FieldLabel({
  label,
  hint,
  htmlFor,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <Label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-medium text-[#374151]">
      {label}
      {hint && <em className="text-muted-foreground ml-1 font-normal not-italic">— {hint}</em>}
    </Label>
  );
}

function MoneyField({
  id,
  label,
  value,
  onChange,
  optional,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} hint={optional ? 'facultatif' : undefined} />
      <div className="relative flex items-center">
        <Input
          id={id}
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
    </div>
  );
}
