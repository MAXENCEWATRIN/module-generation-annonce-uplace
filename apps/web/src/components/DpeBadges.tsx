import type { EnergyRating } from '@uplace/shared';

/** Échelle couleur officielle du DPE (modèle ADEME 2021). */
const DPE_COLORS: Record<EnergyRating, string> = {
  A: '#319834',
  B: '#33CC32',
  C: '#CBE700',
  D: '#FBED00',
  E: '#FBBA00',
  F: '#EE7B0C',
  G: '#E40613',
};

/** Lettres claires → texte sombre pour rester lisible. */
const DARK_TEXT: ReadonlySet<EnergyRating> = new Set<EnergyRating>(['C', 'D', 'E']);

function Badge({
  caption,
  rating,
  value,
}: {
  caption: string;
  rating: EnergyRating;
  value?: string | null;
}) {
  const dark = DARK_TEXT.has(rating);
  return (
    <div
      className="flex-1 rounded-[10px] p-3.5 text-center font-semibold"
      style={{ background: DPE_COLORS[rating], color: dark ? '#1F2937' : '#fff', minWidth: 140 }}
    >
      <small className="block text-[10.5px] font-medium uppercase tracking-wide opacity-90">
        {caption}
      </small>
      <div className="text-3xl leading-none font-extrabold">{rating}</div>
      {value && <div className="mt-1 text-xs opacity-95">{value}</div>}
    </div>
  );
}

interface Props {
  energyClass: EnergyRating | null;
  gesClass: EnergyRating | null;
  consumption?: number | null;
  emissions?: number | null;
}

/** Deux pastilles colorées (énergie + GES). Rien si aucune classe connue. */
export function DpeBadges({ energyClass, gesClass, consumption, emissions }: Props) {
  if (!energyClass && !gesClass) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {energyClass && (
        <Badge
          caption="Classe énergie"
          rating={energyClass}
          value={consumption != null ? `${consumption} kWh/m²/an` : null}
        />
      )}
      {gesClass && (
        <Badge
          caption="Classe GES"
          rating={gesClass}
          value={emissions != null ? `${emissions} kg CO₂/m²/an` : null}
        />
      )}
    </div>
  );
}
