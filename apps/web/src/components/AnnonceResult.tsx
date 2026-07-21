import type { AnnonceDto, MoneyDto } from '@uplace/shared';
import {
  CHARGE_MODE_LABELS,
  FURNISHING_LABELS,
  PLACEHOLDER,
  PROPERTY_LABELS,
  TRANSACTION_LABELS,
} from '../labels';
import { Badge } from './ui/badge';
import { DpeBadges } from './DpeBadges';

const euro = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});

const money = (m: MoneyDto | null): string =>
  m == null ? PLACEHOLDER : euro.format(m.amount);

/** Affiche une valeur ; null => badge [À COMPLÉTER]. */
function Value({ children }: { children: string | number | null }) {
  if (children == null) return <Badge variant="warning">{PLACEHOLDER}</Badge>;
  return <span>{children}</span>;
}

function Row({
  label,
  children,
}: {
  label: string;
  children: string | number | null;
}) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Value>{children}</Value>
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h4 className="text-primary mt-4.5 mb-1.5 text-sm font-semibold">{children}</h4>;
}

export function AnnonceResult({ dto }: { dto: AnnonceDto }) {
  const { property: p, energyPerformance: e, rental: r } = dto;

  return (
    <div>
      <div className="mb-4">
        <DpeBadges
          energyClass={e.energyClass}
          gesClass={e.gesClass}
          consumption={e.energyConsumptionKwhM2Year}
          emissions={e.gesEmissionsKgCo2M2Year}
        />
      </div>

      <Row label="Transaction">{TRANSACTION_LABELS[dto.transactionType]}</Row>

      <SubHeading>Bien</SubHeading>
      <Row label="Type">{p.propertyType ? PROPERTY_LABELS[p.propertyType] : null}</Row>
      <Row label="Surface habitable">
        {p.livableSurfaceM2 != null ? `${p.livableSurfaceM2} m²` : null}
      </Row>
      <Row label="Commune">{p.municipality}</Row>
      <Row label="Énergie de chauffe principale">{p.mainEnergy}</Row>
      <Row label="Installation principale">{p.mainHeatingDescription}</Row>
      <Row label="Énergie de chauffe secondaire">{p.secondaryEnergy}</Row>
      <Row label="Installation secondaire">{p.secondaryHeatingDescription}</Row>

      <SubHeading>Performance énergétique</SubHeading>
      <Row label="N° DPE">{e.dpeNumber}</Row>
      <Row label="Date de réalisation">{e.issueDate}</Row>
      <Row label="Classe énergie">{e.energyClass}</Row>
      <Row label="Consommation">
        {e.energyConsumptionKwhM2Year != null
          ? `${e.energyConsumptionKwhM2Year} kWh/m²/an`
          : null}
      </Row>
      <Row label="Classe GES">{e.gesClass}</Row>
      <Row label="Émissions">
        {e.gesEmissionsKgCo2M2Year != null
          ? `${e.gesEmissionsKgCo2M2Year} kg CO₂/m²/an`
          : null}
      </Row>
      <Row label="Coût annuel estimé">
        {e.annualEnergyCostMinEur != null && e.annualEnergyCostMaxEur != null
          ? `${e.annualEnergyCostMinEur} € – ${e.annualEnergyCostMaxEur} €`
          : null}
      </Row>
      <Row label="Année de référence prix">{e.energyPriceReferenceYear}</Row>
      <Row label="Passoire thermique">
        {e.isEnergySieve == null ? null : e.isEnergySieve ? 'Oui (F/G)' : 'Non'}
      </Row>

      {r && (
        <>
          <SubHeading>Conditions locatives</SubHeading>
          <Row label="Logement">{FURNISHING_LABELS[r.furnishing]}</Row>
          <Row label="Loyer mensuel (HC)">{money(r.monthlyRentExcludingCharges)}</Row>
          <Row label="Charges">{money(r.charges.amount)}</Row>
          <Row label="Mode de règlement">{CHARGE_MODE_LABELS[r.charges.settlementMode]}</Row>
          <Row label="Dépôt de garantie">{money(r.securityDeposit)}</Row>
          <Row label="Honoraires agence TTC">{money(r.agencyFeesTtc)}</Row>
          <Row label="Honoraires état des lieux TTC">{money(r.inventoryFeesTtc)}</Row>
        </>
      )}

      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium">JSON brut</summary>
        <pre className="mt-2 overflow-auto rounded-md bg-slate-900 p-3 text-xs text-slate-200">
          {JSON.stringify(dto, null, 2)}
        </pre>
      </details>
    </div>
  );
}
